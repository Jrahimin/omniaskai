import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { AssistantTurn } from "./conversation";
import {
  emptyWorkspaceSession,
  workspaceSessionReducer,
} from "./conversation-session-reducer";
import { loadSession, saveSession } from "./conversation-session-storage";

const pending = workspaceSessionReducer(emptyWorkspaceSession, {
  type: "submit",
  operationId: "1",
  conversationId: "c1",
  title: "What is taxable?",
  happenedAtLabel: "10:15",
  userTurn: { id: "u1", role: "user", text: "What is taxable?", createdAtLabel: "10:15" },
  pendingTurn: { id: "a1", role: "assistant", status: "pending", blocks: [], sourceIds: [] },
});
const answered = workspaceSessionReducer(
  workspaceSessionReducer(pending, {
    type: "conversation",
    operationId: "1",
    continuationToken: "sealed-token",
  }),
  {
    type: "final",
    operationId: "1",
    payload: {
      status: "grounded",
      blocks: [{ type: "paragraph", text: "Salary is taxable.", citationIds: ["s1"] }],
      sources: [{ id: "s1", index: 1, title: "Act", kind: "knowledge" }],
      sourceIds: ["s1"],
      notices: [],
      operationId: "op-1",
    },
  },
);

function reload(slug = "tax") {
  const session = loadSession(slug);
  return session
    ? workspaceSessionReducer(emptyWorkspaceSession, { type: "restore", session })
    : undefined;
}

describe("conversation session storage", () => {
  let stored: Map<string, string>;

  beforeEach(() => {
    stored = new Map();
    vi.stubGlobal("window", {
      sessionStorage: {
        getItem: (key: string) => stored.get(key) ?? null,
        setItem: (key: string, value: string) => stored.set(key, value),
      },
    });
  });

  afterEach(() => vi.unstubAllGlobals());

  it("brings back an answered chat, its sources and its follow-up token", () => {
    saveSession("tax", answered);

    expect(reload()).toEqual(answered);
    expect(reload("history")).toBeUndefined();
  });

  it("offers a retry for a question that was still being answered", () => {
    saveSession("tax", pending);
    const restored = reload();

    expect(restored?.conversations[0]?.turns[1] as AssistantTurn).toMatchObject({
      status: "error",
      retryable: true,
    });
    expect(restored?.operationId).toBeNull();
  });

  it("does not replace a saved chat with the untouched first state", () => {
    saveSession("tax", answered);
    saveSession("tax", emptyWorkspaceSession);

    expect(reload()).toEqual(answered);
  });

  it("starts fresh when storage is unreadable or unavailable", () => {
    stored.set("omniaskai:chat:v1:tax", "{broken");
    expect(loadSession("tax")).toBeUndefined();

    vi.stubGlobal("window", {
      get sessionStorage() {
        throw new Error("denied");
      },
    });
    expect(loadSession("tax")).toBeUndefined();
    expect(() => saveSession("tax", answered)).not.toThrow();
  });
});
