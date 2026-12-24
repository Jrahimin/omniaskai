import {
  ANSWER_STEPS,
  type AnswerStep,
  type ConversationTurnFinal,
} from "./conversation";
import { readDecodedSse } from "./conversation-sse";

export type BrowserTurnHandlers = {
  onConversation: (continuationToken: string) => void;
  onProgress: (step: AnswerStep) => void;
  onFinal: (payload: ConversationTurnFinal) => void;
  onError: (retryable: boolean) => void;
};

export async function readConversationTurnStream(
  response: Response,
  handlers: BrowserTurnHandlers,
  signal?: AbortSignal,
): Promise<void> {
  if (!response.body) {
    handlers.onError(true);
    return;
  }

  let settled = false;

  await readDecodedSse(
    response.body,
    (frame) => {
      if (settled) {
        return;
      }

      if (frame.event === "conversation") {
        const token =
          isRecord(frame.data) && typeof frame.data.continuationToken === "string"
            ? frame.data.continuationToken
            : undefined;

        if (token) {
          handlers.onConversation(token);
        } else {
          settled = true;
          handlers.onError(true);
        }

        return;
      }

      if (frame.event === "progress") {
        const data = frame.data;
        const step = isRecord(data)
          ? ANSWER_STEPS.find((item) => item === data.step)
          : undefined;

        if (step) {
          handlers.onProgress(step);
        }

        return;
      }

      if (frame.event === "final") {
        settled = true;

        if (isMappedFinal(frame.data)) {
          handlers.onFinal(frame.data);
        } else {
          handlers.onError(true);
        }

        return;
      }

      if (frame.event === "error") {
        settled = true;
        // Only an explicit server answer ends the conversation.
        handlers.onError(
          !(isRecord(frame.data) && frame.data.retryable === false),
        );
      }
    },
    signal,
  );

  if (!settled && !signal?.aborted) {
    handlers.onError(true);
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isMappedFinal(value: unknown): value is ConversationTurnFinal {
  return (
    isRecord(value) &&
    (value.status === "grounded" ||
      value.status === "completed" ||
      value.status === "insufficient") &&
    Array.isArray(value.blocks) &&
    Array.isArray(value.sources) &&
    Array.isArray(value.sourceIds)
  );
}
