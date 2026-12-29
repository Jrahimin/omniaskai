import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import { loadPublishedTopicExecution } from "@/features/topics/server/topic-catalog-read";
import type { PublishedTopicExecution } from "@/features/topics/server/topic-catalog-read";
import { createTopic, publishTopic } from "@/features/topics/server/topic-operations";
import { getAuth } from "@/lib/auth/auth.server";
import { getDatabase } from "@/lib/db/database";
import {
  closePostgresForIntegrationTests,
  preparePostgresForIntegrationTests,
  resetProductTables,
} from "@/lib/db/postgres-test-database";
import { conversationTurnOperation } from "@/lib/db/schema";
import {
  DailyQuotaReachedError,
  completeTurnOperation,
  failTurnOperation,
  reserveConversationTurn,
} from "./conversation-turn-persistence";
import {
  GUEST_QUESTIONS_PER_DAY,
  MEMBER_QUESTIONS_PER_DAY,
  type Asker,
  countQuestionsLeft,
  identifyAsker,
  startOfDhakaDay,
} from "./question-quota.server";

const PROJECT = "660e8400-e29b-41d4-a716-446655440001";
let topic: PublishedTopicExecution;

const guest = () => identifyAsker(new Headers(), undefined);

async function ask(asker: Asker, outcome: "answered" | "failed" = "answered") {
  const turn = await reserveConversationTurn({ topic, asker });
  const { conversationReferenceId, operationId } = turn;

  if (outcome === "answered") {
    await completeTurnOperation({
      conversationReferenceId,
      operationId,
      classification: "grounded",
      apeAssistantMessageId: null,
    });
  } else {
    await failTurnOperation({
      conversationReferenceId,
      operationId,
      state: "unknown",
      blockConversation: false,
    });
  }

  return turn;
}

describe("daily question quota", () => {
  beforeAll(preparePostgresForIntegrationTests);
  afterAll(closePostgresForIntegrationTests);
  beforeEach(async () => {
    await resetProductTables();
    const words = "Income Tax";
    await createTopic({
      id: "topic_income_tax",
      slug: "income-tax",
      themeKey: "tax",
      apeProjectId: PROJECT,
      translations: {
        en: {
          title: words,
          landingDescription: words,
          workspaceSubtitle: words,
          aboutDescription: words,
          sourceDescription: words,
          artworkAlt: words,
          composerPlaceholder: words,
          starterQuestions: [words],
        },
      },
    });
    await publishTopic({
      topicId: "topic_income_tax",
      expectedVersion: 1,
      readProject: async (id) => ({
        status: "ok",
        project: { id, name: words, description: null, isActive: true, deletedAt: null },
      }),
    });
    topic = (await loadPublishedTopicExecution("income-tax"))!;
  });

  it("answers a guest's five questions, then refuses the sixth", async () => {
    const asker = await guest();
    const left = [];

    for (let i = 0; i < GUEST_QUESTIONS_PER_DAY; i += 1) {
      left.push((await ask(asker)).questionsLeft);
    }

    expect(left).toEqual([4, 3, 2, 1, 0]);
    await expect(ask(asker)).rejects.toBeInstanceOf(DailyQuotaReachedError);
    await expect(ask(await guest())).resolves.toMatchObject({ questionsLeft: 4 });
  });

  it("does not count failed or stopped questions", async () => {
    const asker = await guest();
    await ask(asker, "failed");
    await ask(asker, "failed");

    expect(await countQuestionsLeft(getDatabase(), asker)).toBe(5);
  });

  it("counts questions that are still being answered", async () => {
    const asker = await guest();
    const results = await Promise.allSettled(
      Array.from({ length: 8 }, () => reserveConversationTurn({ topic, asker })),
    );

    expect(results.filter((item) => item.status === "fulfilled")).toHaveLength(5);
  });

  it("starts again at midnight in Bangladesh", async () => {
    expect(startOfDhakaDay(new Date("2026-12-30T17:59:59Z")).toISOString()).toBe(
      "2026-12-29T18:00:00.000Z",
    );
    expect(startOfDhakaDay(new Date("2026-12-30T18:00:00Z")).toISOString()).toBe(
      "2026-12-30T18:00:00.000Z",
    );

    const asker = await guest();
    const { operationId } = await ask(asker);
    await getDatabase()
      .update(conversationTurnOperation)
      .set({ startedAt: new Date(startOfDhakaDay(new Date()).getTime() - 1) })
      .where(eq(conversationTurnOperation.id, operationId));

    expect(await countQuestionsLeft(getDatabase(), asker)).toBe(5);
  });

  it("keeps a guest's cookie id, but not an invented one", async () => {
    const { guestId } = await guest();

    expect((await identifyAsker(new Headers(), guestId)).id).toBe(`guest:${guestId}`);
    expect((await identifyAsker(new Headers(), "user:someone")).id).not.toContain(
      "someone",
    );
  });

  it("gives a signed-in visitor their own larger allowance", async () => {
    const auth = getAuth();
    const context = await auth.$context;
    const user = await context.internalAdapter.createUser(
      { email: "reader@example.com", name: "Reader", emailVerified: true },
      { method: "admin" },
    );
    await context.internalAdapter.createAccount({
      userId: user.id,
      providerId: "credential",
      accountId: user.id,
      password: await context.password.hash("correct-horse"),
    });
    const signIn = await auth.api.signInEmail({
      body: { email: "reader@example.com", password: "correct-horse" },
      asResponse: true,
    });
    const asker = await identifyAsker(
      new Headers({ cookie: signIn.headers.get("set-cookie") ?? "" }),
      undefined,
    );

    expect(asker).toEqual({
      id: `user:${user.id}`,
      dailyLimit: MEMBER_QUESTIONS_PER_DAY,
      user: { id: user.id, name: "Reader" },
    });
    expect((await ask(asker)).questionsLeft).toBe(19);
  });
});
