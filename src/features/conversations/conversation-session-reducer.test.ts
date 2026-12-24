import { describe, expect, it } from "vitest";

import {
  emptyWorkspaceSession,
  workspaceSessionReducer,
  type WorkspaceSessionState,
} from "./conversation-session-reducer";
import type { AssistantTurn } from "./conversation";

function submitState(): WorkspaceSessionState {
  return workspaceSessionReducer(emptyWorkspaceSession, {
    type: "submit",
    operationId: "1",
    conversationId: "c1",
    title: "What is taxable?",
    happenedAtLabel: "10:15",
    userTurn: {
      id: "u1",
      role: "user",
      text: "What is taxable?",
      createdAtLabel: "10:15",
    },
    pendingTurn: {
      id: "a1",
      role: "assistant",
      status: "pending",
      blocks: [],
      sourceIds: [],
    },
  });
}

describe("workspaceSessionReducer", () => {
  it("ignores progress from a previous operation", () => {
    const stale = workspaceSessionReducer(submitState(), {
      type: "progress",
      operationId: "0",
      step: "checking",
    });
    const live = workspaceSessionReducer(stale, {
      type: "progress",
      operationId: "1",
      step: "searching",
    });

    expect(stale.conversations[0]?.turns[1]).not.toHaveProperty("step");
    expect(live.conversations[0]?.turns[1]).toMatchObject({
      status: "pending",
      step: "searching",
    });
  });

  it("blocks resubmission after create-success then error", () => {
    const afterCreate = workspaceSessionReducer(submitState(), {
      type: "conversation",
      operationId: "1",
      continuationToken: "sealed-token",
    });
    const afterError = workspaceSessionReducer(afterCreate, {
      type: "error",
      operationId: "1",
      retryable: false,
    });
    const assistant = afterError.conversations[0]?.turns[1] as AssistantTurn;
    const attemptedResubmit = workspaceSessionReducer(afterError, {
      type: "submit",
      operationId: "2",
      conversationId: "c1",
      title: "Try again",
      happenedAtLabel: "10:16",
      userTurn: {
        id: "u2",
        role: "user",
        text: "Try again",
        createdAtLabel: "10:16",
      },
      pendingTurn: {
        id: "a2",
        role: "assistant",
        status: "pending",
        blocks: [],
        sourceIds: [],
      },
    });

    expect(afterError.blockedConversationIds.c1).toBe(true);
    expect(afterError.continuationTokens.c1).toBe("sealed-token");
    expect(afterError.operationId).toBeNull();
    expect(assistant.status).toBe("error");
    expect(assistant.retryable).toBe(false);
    expect(attemptedResubmit).toBe(afterError);
  });

  it("allows a retry after a retryable failure", () => {
    const afterError = workspaceSessionReducer(submitState(), {
      type: "error",
      operationId: "1",
      retryable: true,
    });
    const retried = workspaceSessionReducer(afterError, {
      type: "submit",
      operationId: "2",
      conversationId: "c1",
      title: "What is taxable?",
      happenedAtLabel: "10:16",
      userTurn: {
        id: "u2",
        role: "user",
        text: "What is taxable?",
        createdAtLabel: "10:16",
      },
      pendingTurn: {
        id: "a2",
        role: "assistant",
        status: "pending",
        blocks: [],
        sourceIds: [],
      },
    });

    expect(afterError.blockedConversationIds.c1).toBeUndefined();
    expect(retried.operationId).toBe("2");
    // The same question again replaces the failed attempt.
    expect(retried.conversations[0]?.turns.map((turn) => turn.id)).toEqual([
      "u2",
      "a2",
    ]);
  });

  it("does not block a conversation left while its answer was pending", () => {
    const left = workspaceSessionReducer(submitState(), {
      type: "new-conversation",
    });
    const assistant = left.conversations[0]?.turns[1] as AssistantTurn;

    expect(assistant.status).toBe("error");
    expect(assistant.retryable).toBe(true);
    expect(left.blockedConversationIds).toEqual({});
  });

  it("applies a final mapped answer onto the in-flight turn", () => {
    const final = workspaceSessionReducer(submitState(), {
      type: "final",
      operationId: "1",
      payload: {
        status: "grounded",
        blocks: [{ type: "paragraph", text: "Hello — ask whenever you are ready." }],
        sources: [],
        sourceIds: [],
        notices: [],
        partial: false,
        sourceProvenance: "none",
        operationId: "op-1",
      },
    });
    const assistant = final.conversations[0]?.turns[1] as AssistantTurn;

    expect(assistant.status).toBe("grounded");
    expect(assistant.sourceProvenance).toBe("none");
    expect(assistant.publicOperationId).toBe("op-1");
    expect(final.operationId).toBeNull();
  });

  it("keeps a completed answer without treating it as grounded", () => {
    const final = workspaceSessionReducer(submitState(), {
      type: "final",
      operationId: "1",
      payload: {
        status: "completed",
        blocks: [{ type: "paragraph", text: "Hello — ask whenever you are ready." }],
        sources: [],
        sourceIds: [],
        notices: [],
        partial: false,
        sourceProvenance: "none",
      },
    });
    const assistant = final.conversations[0]?.turns[1] as AssistantTurn;

    expect(assistant.status).toBe("completed");
    expect(assistant.sourceIds).toEqual([]);
  });

  it("removes an in-flight exchange when the user stops", () => {
    const stopped = workspaceSessionReducer(submitState(), { type: "stop" });

    expect(stopped.operationId).toBeNull();
    expect(stopped.activeConversationId).toBeNull();
    expect(stopped.conversations).toEqual([]);
  });
});
