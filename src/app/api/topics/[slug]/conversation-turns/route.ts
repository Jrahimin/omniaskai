import { NextRequest, NextResponse } from "next/server";

import { loadPublishedTopicExecution } from "@/features/topics/server/topic-catalog-read";
import { TopicCatalogUnavailableError } from "@/features/topics/server/topic-errors";
import { takeQuestionAllowance } from "@/features/conversations/server/question-limit.server";
import {
  GUEST_COOKIE,
  endOfDhakaDay,
  identifyAsker,
} from "@/features/conversations/server/question-quota.server";
import {
  isSameOriginRequest,
  readJsonBodyWithinLimit,
  streamTopicConversationTurn,
  validateConversationTurnRequest,
} from "@/features/conversations/server/stream-conversation-turn.server";

export const maxDuration = 150;
export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ slug: string }>;
};

export async function POST(request: NextRequest, context: RouteContext) {
  if (!isSameOriginRequest(request)) {
    return Response.json({ error: true }, { status: 403 });
  }

  const { slug } = await context.params;

  let topic;

  try {
    topic = await loadPublishedTopicExecution(slug);

    if (!topic) {
      return Response.json({ error: true }, { status: 404 });
    }
  } catch (error) {
    if (error instanceof TopicCatalogUnavailableError) {
      return Response.json({ error: true }, { status: 503 });
    }

    throw error;
  }

  const bodyResult = await readJsonBodyWithinLimit(request);

  if (!bodyResult.ok) {
    return Response.json({ error: true }, { status: 400 });
  }

  const parsed = validateConversationTurnRequest(bodyResult.value);

  if (!parsed) {
    return Response.json({ error: true }, { status: 400 });
  }

  let asker: Awaited<ReturnType<typeof identifyAsker>>;

  try {
    asker = await identifyAsker(
      request.headers,
      request.cookies.get(GUEST_COOKIE)?.value,
    );

    if (!(await takeQuestionAllowance(request, asker.user?.id))) {
      return Response.json({ error: true }, { status: 429 });
    }
  } catch {
    return Response.json({ error: true }, { status: 503 });
  }

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const enqueue = (chunk: string) => {
        controller.enqueue(encoder.encode(chunk));
      };

      try {
        await streamTopicConversationTurn({
          topic,
          asker,
          question: parsed.question,
          continuationToken: parsed.continuationToken,
          signal: request.signal,
          enqueue,
        });
      } catch {
        enqueue(
          'event: error\ndata: {"retryable":true,"code":"unavailable"}\n\n',
        );
      } finally {
        controller.close();
      }
    },
  });

  const response = new NextResponse(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-store, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });

  if (asker.guestId) {
    response.cookies.set(GUEST_COOKIE, asker.guestId, {
      path: "/",
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      expires: endOfDhakaDay(new Date()),
    });
  }

  return response;
}
