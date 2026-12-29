import { describe, expect, it, vi } from "vitest";

import { encodeSseEvent } from "./conversation-sse";
import { readConversationTurnStream } from "./conversation-stream-client";

function responseFrom(events: string[]): Response {
  return new Response(events.join(""), {
    headers: { "Content-Type": "text/event-stream" },
  });
}

function handlers() {
  return {
    onConversation: vi.fn(),
    onProgress: vi.fn(),
    onFinal: vi.fn(),
    onError: vi.fn(),
  };
}

describe("readConversationTurnStream", () => {
  it("passes on known steps and ignores unknown ones", async () => {
    const callbacks = handlers();

    await readConversationTurnStream(
      responseFrom([
        encodeSseEvent("progress", { step: "searching" }),
        encodeSseEvent("progress", { step: "something_new" }),
      ]),
      callbacks,
    );

    expect(callbacks.onProgress.mock.calls).toEqual([["searching"]]);
  });

  it("marks an explicit error before conversation creation as retryable", async () => {
    const callbacks = handlers();

    await readConversationTurnStream(
      responseFrom([encodeSseEvent("error", {})]),
      callbacks,
    );

    expect(callbacks.onError).toHaveBeenCalledOnce();
    expect(callbacks.onError).toHaveBeenCalledWith(true, undefined);
  });

  it("keeps the conversation usable after an error that follows a continuation token", async () => {
    const callbacks = handlers();

    await readConversationTurnStream(
      responseFrom([
        encodeSseEvent("conversation", { continuationToken: "sealed" }),
        encodeSseEvent("error", {}),
      ]),
      callbacks,
    );

    expect(callbacks.onConversation).toHaveBeenCalledWith("sealed");
    expect(callbacks.onError).toHaveBeenCalledWith(true, undefined);
  });

  it("says when today's questions are used up", async () => {
    const callbacks = handlers();

    await readConversationTurnStream(
      responseFrom([
        encodeSseEvent("error", { retryable: true, code: "daily_limit" }),
      ]),
      callbacks,
    );

    expect(callbacks.onError).toHaveBeenCalledWith(true, "day");
  });

  it("honors an explicit non-retryable error from the server", async () => {
    const callbacks = handlers();

    await readConversationTurnStream(
      responseFrom([
        encodeSseEvent("error", { retryable: false, code: "start_new" }),
      ]),
      callbacks,
    );

    expect(callbacks.onError).toHaveBeenCalledWith(false, undefined);
  });

  it("allows a retry after an abruptly ended stream", async () => {
    const callbacks = handlers();

    await readConversationTurnStream(responseFrom([]), callbacks);

    expect(callbacks.onError).toHaveBeenCalledWith(true);
  });
});
