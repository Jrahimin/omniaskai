# Conversations

The topic **knowledge workspace**: ask, read a clear answer, see why to trust it, inspect a source when you want, continue. It is not a generic chatbot screen.

```text
published topic
 → user question
 → Next.js BFF
 → reserve conversation_reference / turn_operation
 → APE stream
 → persist turn state
 → editorial answer
 → source / citation proof
 → follow-up
```

History remains **page-session** in the browser. PostgreSQL stores only lightweight references needed for continuation safety.

## Live turn

The browser POSTs `{ question, continuationToken? }` to `/api/topics/[slug]/conversation-turns`. SSE event names are `conversation` / `progress` / `final` / `error`.

1. Resolve the published topic and APE mapping from PostgreSQL
2. Open a v2 token to a local `conversation_reference` (legacy v1 tokens are rejected)
3. Reserve the reference and a running operation **before** calling APE
4. Persist a newly created APE conversation id before the first message
5. Relay `progress` steps (`understanding`, `searching`, `writing`, `checking`), then send the finished answer once in `final`, which may include a public `operationId`
6. Errors carry `{ retryable, code }` (`retryable` | `start_new` | `daily_limit` | `unavailable`)

APE project and conversation UUIDs never appear in public payloads. The sealed token contains the local conversation-reference ID, topic ID, and expiry.

Content-only publication preserves continuation. Remap or unpublish increments `conversation_epoch` and blocks the old token.

If PostgreSQL fails before APE, the turn is retryable and APE is not called. If final persistence fails, the answer is still delivered without `operationId` and the failure is logged.

## Daily questions

A guest gets 5 answered questions a day and a signed-in visitor 20 (`server/question-quota.server.ts`). The day starts at midnight in Bangladesh. Each `conversation_turn_operation` stores `asker_id`: `user:<id>`, or `guest:<id>` from the `omniaskai_guest` cookie, which ends with the day. Only answered questions, and ones still being answered, are counted; failed and stopped ones are free. Clearing the cookie gives a guest a new day's questions, which the hourly limit below caps.

The check runs in the reservation, under the topic lock. A refused question streams `error` with code `daily_limit` before any APE call. The thread then offers Google sign-in to a guest, or says to come back after midnight. Google returns to the same page, where the tab still holds the chat, and the refused question can be sent with one tap. `final.questionsLeft` drives the "questions left" line, shown from 2 left.

Sign-in needs `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`, with `<APP_ORIGIN>/api/auth/callback/google` as the redirect URI. Without them the guest limit still applies and no sign-in is offered. A **Sign in with Google** button at the top right of the home and topic pages (`features/account/account-menu.tsx`) goes straight to Google; narrow screens shorten the label to **Sign in**. Once signed in it shows the visitor's initial, with their name and **Sign out**.

`/privacy` and `/terms` describe what is kept; update `src/features/legal/legal-language.ts` when that changes.

## Hourly limit

Against abuse, one guest address or one account can send 30 questions an hour (`server/question-limit.server.ts`). The next one gets HTTP 429 before any APE call, and the thread says to wait. Guests are told apart by `X-Real-IP`, which nginx sets from Cloudflare's header; `deploy/omniaskai.nginx.conf` must be installed, or visitors would be counted by Cloudflare address instead. IPv6 is counted per /64. The count is kept under a keyed hash in the `rate_limit` table and deleted after the hour. Without the header (local development) there is no limit.

A stopped or failed turn is recorded as `failed` or `unknown` and the conversation stays usable. The thread offers **Try again** for a failed turn; Stop returns the question to the composer. An expired running operation (beyond the 150s turn limit) becomes `unknown` and the next turn proceeds. Concurrent running operations are rejected.

A conversation ends only when the platform returns 404 for it, or the topic is unpublished or remapped.

APE stores the question before it starts work, so a retried or stopped question can appear twice in the APE transcript.

## Classification

| APE outcome | UI |
| --- | --- |
| `insufficient_evidence_reason` present and no citations | insufficient; no “Based on …” cue |
| `grounded === null` (clarifying question) | completed; shown as an ordinary reply the user can answer |
| `grounded === true` | grounded; “Based on N sources · M references” only when citations exist |
| otherwise | completed; never the “Based on …” cue, even if web citations exist |
| stream / upstream failure | bounded error with **Try again**; **New conversation** only when the conversation has ended |

Citations are placed from the platform's `[n]` markers, which give the position in its `citations` list. A partial answer that carries a reason keeps its sources. Only the assistant message id is required of the `done` event; a detail that cannot be read is left out rather than failing the answer.

The browser never receives unformatted text. The platform releases the answer only after checking it, so the thread shows the current step and elapsed seconds, then reveals the formatted answer from its first line. The question stays at the top of the view.

`final.notices` carries the platform's own warnings and `final.partial` marks an answer that covers only part of the question. Both appear under the answer.

Sources show edition, publication date, page and whether the document is retired. Passages keep their lines and tables, and end with `…` when the platform cut them short. There is no link when we have none.

Starter and **Explore next** questions are sent with one tap.

Feedback is a page-session capability: `POST /api/conversation-turns/[operationId]/feedback` with `{ continuationToken, rating: "up" | "down" | null }`. The token’s conversation must own the completed operation. `null` removes the rating. Failed final persistence omits `operationId`, so those answers are not feedback-eligible.

Admin transcript inspection is on-demand from the captured APE project/conversation. Local references/feedback and APE transcripts have separate retention; no automatic deletion in Phase 2.

## Files

```text
src/features/conversations/
  conversation.ts
  conversation-session-reducer.ts
  conversation-stream-client.ts
  conversation-sse.ts
  get-topic-identity.ts
  get-topic-workspace.ts
  server/                    # APE client, v2 token, runner, persistence
src/app/api/topics/[slug]/conversation-turns/route.ts
```

## Verification

- Token v2 round-trip; reject v1, tamper, expiry, and topic mismatch
- Create failure is retryable; persist-created failure does not stream and is retryable
- Ambiguous transport, malformed SSE, and interruption are recorded and leave the conversation usable
- Concurrent running operations are rejected; an expired one commits `unknown`, the next turn proceeds, and late completion is rejected
- Continuation accepts a failed or unknown last operation while the conversation is open
- Reservation re-reads publication, mapping, and epoch under lock; a stale snapshot after unpublish/remap cannot start APE work
- Persist-created fails closed when the reference is already blocked
- Admin APE reads and answer streams share a 150-second limit, longer than the platform's own 120 seconds. Admin reads surface unavailable on timeout
- Content-only publish preserves continuation; remap/unpublish invalidates it
- Network payloads contain no APE key, project id, or raw APE conversation id
