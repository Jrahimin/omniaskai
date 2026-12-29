"use client";

import { useEffect, useId, useReducer, useRef, useState } from "react";

import type { TopicPresentation } from "@/features/topics/topic-presentation";
import { authClient } from "@/lib/auth/auth-client";
import type { Locale } from "@/lib/locale/locale";

import type {
  AssistantTurn,
  ConversationTurn,
  TopicWorkspace,
  VisitorAccess,
} from "./conversation";
import {
  collectAnswerText,
  getActiveAssistantTurn,
  getConversationSourceIds,
  isUserTurn,
  sourcesForIds,
} from "./conversation";
import { ConversationComposer } from "./conversation-composer";
import {
  formatEvidenceCounts,
  formatLocalizedCount,
  resolveWorkspaceGuide,
} from "./conversation-guide";
import { ConversationHistorySidebar } from "./conversation-history-sidebar";
import type { ConversationCopy, TopicIdentityCopy } from "./conversation-language";
import { CloseIcon } from "./conversation-icons";
import {
  emptyWorkspaceSession,
  workspaceSessionReducer,
} from "./conversation-session-reducer";
import { loadSession, saveSession } from "./conversation-session-storage";
import { ConversationSourcePanel } from "./conversation-source-panel";
import { readConversationTurnStream } from "./conversation-stream-client";
import { ConversationThread } from "./conversation-thread";
import { ConversationTopicGuideDialog } from "./conversation-topic-guide-dialog";
import { ConversationTopicHeader } from "./conversation-topic-header";
import { groupSourcesByDocument } from "./group-conversation-sources";
import { resolveTopicOpening } from "./topic-opening";

const CRAMPED_QUERY = "(max-width: 899px)";
const SHEET_QUERY = "(max-width: 639px)";
// Say nothing about limits until they are close.
const QUESTIONS_LEFT_NOTICE = 2;
const EMPTY_TURNS: ConversationTurn[] = [];

type ConversationWorkspaceIslandProps = {
  locale: Locale;
  copy: ConversationCopy;
  identity: TopicIdentityCopy;
  presentation: TopicPresentation;
  workspace: TopicWorkspace;
  conversationEnabled?: boolean;
  /** Left out in the admin preview. */
  visitor?: VisitorAccess;
  signInFailed?: boolean;
};

export function ConversationWorkspaceIsland({
  locale,
  copy,
  identity,
  presentation,
  workspace,
  conversationEnabled = true,
  visitor: initialVisitor,
  signInFailed: initialSignInFailed = false,
}: ConversationWorkspaceIslandProps) {
  const guideTitleId = useId();
  const railSearchId = useId();
  const drawerSearchId = useId();
  const historyDialogRef = useRef<HTMLDialogElement>(null);
  const sourcesDialogRef = useRef<HTMLDialogElement>(null);
  const guideDialogRef = useRef<HTMLDialogElement>(null);
  const readingRef = useRef<HTMLElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const operationSeq = useRef(0);

  const [cramped, setCramped] = useState(false);
  const [useSheet, setUseSheet] = useState(false);
  const [historyCollapsed, setHistoryCollapsed] = useState(true);
  const [session, dispatch] = useReducer(
    workspaceSessionReducer,
    emptyWorkspaceSession,
  );
  const [questionsLeft, setQuestionsLeft] = useState(
    initialVisitor?.questionsLeft ?? 0,
  );
  const [signInFailed, setSignInFailed] = useState(initialSignInFailed);
  const visitor = initialVisitor && { ...initialVisitor, questionsLeft };
  const [draft, setDraft] = useState("");
  const [search, setSearch] = useState("");
  const [sourceTab, setSourceTab] = useState<"answer" | "conversation">(
    "answer",
  );
  const [activeAnswerId, setActiveAnswerId] = useState<string | null>(null);
  const [selectedSourceId, setSelectedSourceId] = useState<string | null>(null);
  const [flashingSourceId, setFlashingSourceId] = useState<string | null>(null);
  const [helpfulByAnswer, setHelpfulByAnswer] = useState<
    Record<string, "up" | "down" | null>
  >({});
  const [helpfulPendingId, setHelpfulPendingId] = useState<string | null>(null);
  const [helpfulErrorByAnswer, setHelpfulErrorByAnswer] = useState<
    Record<string, true>
  >({});
  const [copiedAnswerId, setCopiedAnswerId] = useState<string | null>(null);

  const opening = resolveTopicOpening({
    slug: workspace.topicSlug,
    locale,
    identity,
    copy,
    starters: workspace.starterQuestions,
  });
  const guide = resolveWorkspaceGuide(
    copy,
    opening.guideQuestions,
    identity.aboutBody,
  );
  const pending = session.operationId !== null;
  const activeConversationBlocked = session.activeConversationId
    ? session.blockedConversationIds[session.activeConversationId] === true
    : false;

  useEffect(() => {
    const crampedMedia = window.matchMedia(CRAMPED_QUERY);
    const sheetMedia = window.matchMedia(SHEET_QUERY);
    const sync = () => {
      setCramped(crampedMedia.matches);
      setUseSheet(sheetMedia.matches);
    };

    sync();
    crampedMedia.addEventListener("change", sync);
    sheetMedia.addEventListener("change", sync);

    return () => {
      crampedMedia.removeEventListener("change", sync);
      sheetMedia.removeEventListener("change", sync);
    };
  }, []);

  // Read after the first paint, because the server cannot see the tab's storage.
  useEffect(() => {
    const saved = conversationEnabled
      ? loadSession(workspace.topicSlug)
      : undefined;

    if (saved) {
      dispatch({ type: "restore", session: saved });
    }
  }, [conversationEnabled, workspace.topicSlug]);

  useEffect(() => {
    if (conversationEnabled) {
      saveSession(workspace.topicSlug, session);
    }
  }, [conversationEnabled, session, workspace.topicSlug]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const selectedConversation = session.conversations.find(
    (item) => item.id === session.activeConversationId,
  );
  const turns = selectedConversation?.turns ?? EMPTY_TURNS;

  const latestQuestionId = turns.filter(isUserTurn).at(-1)?.id;

  // Keep the question at the top, so reading starts at the answer's first line.
  useEffect(() => {
    const reading = readingRef.current;
    const question = latestQuestionId
      ? reading?.querySelector(`[data-turn="${latestQuestionId}"]`)
      : null;

    reading?.scrollTo({
      top: question
        ? reading.scrollTop +
          question.getBoundingClientRect().top -
          reading.getBoundingClientRect().top -
          12
        : 0,
    });
  }, [latestQuestionId]);

  const activeAnswer = getActiveAssistantTurn(turns, activeAnswerId);
  const answerSources = sourcesForIds(
    session.sources,
    activeAnswer?.sourceIds ?? [],
  );
  const conversationSources = sourcesForIds(
    session.sources,
    getConversationSourceIds(turns),
  );
  const visibleSources =
    sourceTab === "answer" ? answerSources : conversationSources;
  const groupedSourceCount = groupSourcesByDocument(visibleSources).length;
  const sourcesHeading =
    visibleSources.length > 0
      ? formatEvidenceCounts(
          groupedSourceCount,
          visibleSources.length,
          copy.evidenceCounts,
          groupedSourceCount === 1 ? copy.sourceCountOne : copy.sourcesCount,
          visibleSources.length === 1
            ? copy.referenceCountOne
            : copy.referencesCount,
          locale,
        )
      : copy.sources;

  function closeDialog(ref: { current: HTMLDialogElement | null }) {
    ref.current?.close();
  }

  function isCrampedViewport() {
    return window.matchMedia(CRAMPED_QUERY).matches;
  }

  function openHistory() {
    historyDialogRef.current?.showModal();
  }

  function openSourcesPanel() {
    if (isCrampedViewport()) {
      sourcesDialogRef.current?.showModal();
    }
  }

  function flashSource(sourceId: string) {
    setFlashingSourceId(sourceId);
    window.setTimeout(() => {
      setFlashingSourceId((current) => (current === sourceId ? null : current));
    }, 520);
  }

  function revealSourceCard(sourceId: string) {
    const cards = document.querySelectorAll<HTMLElement>(
      `[data-source-card="${sourceId}"]`,
    );

    for (const card of cards) {
      if (card.getClientRects().length > 0) {
        card.scrollIntoView({
          block: "nearest",
          behavior: window.matchMedia("(prefers-reduced-motion: reduce)")
            .matches
            ? "auto"
            : "smooth",
        });
        return;
      }
    }
  }

  function abortActive() {
    abortRef.current?.abort();
    abortRef.current = null;
  }

  function selectConversation(id: string) {
    abortActive();
    dispatch({ type: "select-conversation", conversationId: id });
    setActiveAnswerId(null);
    setSelectedSourceId(null);
    setSourceTab("answer");
    setDraft("");
    closeDialog(historyDialogRef);
  }

  function startNewConversation() {
    abortActive();
    dispatch({ type: "new-conversation" });
    setActiveAnswerId(null);
    setSelectedSourceId(null);
    setSourceTab("answer");
    setDraft("");
    closeDialog(historyDialogRef);
  }

  function handleCitation(answerId: string, sourceId: string) {
    setActiveAnswerId(answerId);
    setSelectedSourceId(sourceId);
    setSourceTab("answer");
    openSourcesPanel();
    flashSource(sourceId);

    window.requestAnimationFrame(() => {
      revealSourceCard(sourceId);
    });
  }

  function handleOpenSources(answerId: string) {
    setActiveAnswerId(answerId);
    setSourceTab("answer");
    openSourcesPanel();
  }

  // Focusing on a phone would open the keyboard over the answer.
  function focusComposer() {
    if (window.matchMedia("(pointer: fine)").matches) {
      document.getElementById("workspace-composer")?.focus();
    }
  }

  async function handleHelpful(answerId: string, value: "up" | "down") {
    const conversationId = session.activeConversationId;
    const conversation = session.conversations.find(
      (item) => item.id === conversationId,
    );
    const turn = conversation?.turns.find(
      (item) => item.id === answerId && item.role === "assistant",
    );
    const operationId =
      turn && turn.role === "assistant" ? turn.publicOperationId : undefined;
    const continuationToken = conversationId
      ? session.continuationTokens[conversationId]
      : undefined;

    if (!operationId || !continuationToken) {
      setHelpfulErrorByAnswer((current) => ({ ...current, [answerId]: true }));
      return;
    }

    const previous = helpfulByAnswer[answerId] ?? null;
    const next = previous === value ? null : value;
    setHelpfulPendingId(answerId);
    setHelpfulErrorByAnswer((current) => {
      const nextErrors = { ...current };
      delete nextErrors[answerId];
      return nextErrors;
    });
    setHelpfulByAnswer((current) => ({ ...current, [answerId]: next }));

    try {
      const response = await fetch(
        `/api/conversation-turns/${operationId}/feedback`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            continuationToken,
            rating: next,
          }),
        },
      );

      if (!response.ok) {
        throw new Error("feedback");
      }
    } catch {
      setHelpfulByAnswer((current) => ({ ...current, [answerId]: previous }));
      setHelpfulErrorByAnswer((current) => ({ ...current, [answerId]: true }));
    } finally {
      setHelpfulPendingId((current) => (current === answerId ? null : current));
    }
  }

  function handleGuideExample(question: string) {
    closeDialog(guideDialogRef);
    handleSubmit(question);
  }

  function handleCopy(turn: AssistantTurn) {
    const text = collectAnswerText(turn);

    void navigator.clipboard.writeText(text).then(() => {
      setCopiedAnswerId(turn.id);
      window.setTimeout(() => {
        setCopiedAnswerId((current) => (current === turn.id ? null : current));
      }, 1600);
    });
  }

  function handleShare(turn: AssistantTurn) {
    const titles = groupSourcesByDocument(
      sourcesForIds(session.sources, turn.sourceIds),
    ).map((group) => group.title);
    const text = [
      collectAnswerText(turn),
      titles.length > 0 ? `${copy.sources}: ${titles.join("; ")}` : "",
    ]
      .filter(Boolean)
      .join("\n\n");

    // Rejects when the reader closes the share menu, which needs no message.
    navigator
      .share({ title: identity.title, text, url: window.location.href })
      .catch(() => undefined);
  }

  // Google returns to this page, where the tab still holds the chat.
  async function handleSignIn() {
    const page = window.location.pathname;

    try {
      const { error } = await authClient.signIn.social({
        provider: "google",
        callbackURL: page,
        errorCallbackURL: page,
      });
      setSignInFailed(Boolean(error));
    } catch {
      setSignInFailed(true);
    }
  }

  async function handleSignOut() {
    await authClient.signOut().catch(() => undefined);
    window.location.reload();
  }

  function handleStop() {
    const conversation = session.conversations.find(
      (item) => item.id === session.activeConversationId,
    );
    const assistantId = session.inFlightAssistantId;
    const userTurn = conversation?.turns.find((turn, index, all) => {
      const next = all[index + 1];
      return (
        isUserTurn(turn) &&
        next &&
        next.role === "assistant" &&
        next.id === assistantId
      );
    });

    abortActive();
    dispatch({ type: "stop" });

    if (!draft.trim() && userTurn && isUserTurn(userTurn)) {
      setDraft(userTurn.text);
    }

    focusComposer();
  }

  function handleSubmit(question?: string) {
    const text = question ?? draft;

    if (
      !conversationEnabled ||
      !text.trim() ||
      pending ||
      activeConversationBlocked
    ) {
      return;
    }

    abortActive();
    operationSeq.current += 1;
    const operationId = String(operationSeq.current);
    const abort = new AbortController();
    abortRef.current = abort;

    const conversationId = session.activeConversationId ?? crypto.randomUUID();
    const userId = crypto.randomUUID();
    const assistantId = crypto.randomUUID();
    const nowLabel = formatClock(locale);
    const continuationToken = session.activeConversationId
      ? session.continuationTokens[session.activeConversationId]
      : undefined;
    const userTurn: ConversationTurn = {
      id: userId,
      role: "user",
      text,
      createdAtLabel: nowLabel,
    };
    const pendingTurn: AssistantTurn = {
      id: assistantId,
      role: "assistant",
      status: "pending",
      blocks: [],
      sourceIds: [],
    };

    if (question === undefined) {
      setDraft("");
    }

    focusComposer();
    setActiveAnswerId(assistantId);
    dispatch({
      type: "submit",
      operationId,
      conversationId,
      title: text,
      happenedAtLabel: nowLabel,
      userTurn,
      pendingTurn,
    });

    void (async () => {
      try {
        const response = await fetch(
          `/api/topics/${workspace.topicSlug}/conversation-turns`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Accept: "text/event-stream",
            },
            body: JSON.stringify({
              question: text,
              continuationToken,
            }),
            signal: abort.signal,
          },
        );

        if (!response.ok) {
          // 404 means the topic is no longer published.
          dispatch({
            type: "error",
            operationId,
            retryable: response.status !== 404,
            limit: response.status === 429 ? "hour" : undefined,
          });
          return;
        }

        await readConversationTurnStream(
          response,
          {
            onConversation: (token) => {
              dispatch({
                type: "conversation",
                operationId,
                continuationToken: token,
              });
            },
            onProgress: (step) => {
              dispatch({ type: "progress", operationId, step });
            },
            onFinal: (payload) => {
              dispatch({ type: "final", operationId, payload });

              if (payload.questionsLeft !== undefined) {
                setQuestionsLeft(payload.questionsLeft);
              }
            },
            onError: (retryable, limit) => {
              dispatch({ type: "error", operationId, retryable, limit });

              if (limit === "day") {
                setQuestionsLeft(0);
              }
            },
          },
          abort.signal,
        );
      } catch (error) {
        if (abort.signal.aborted || isAbortError(error)) {
          return;
        }

        dispatch({ type: "error", operationId, retryable: true });
      }
    })();
  }

  function renderHistory(
    showCollapse: boolean,
    searchInputId: string,
    collapsed: boolean,
  ) {
    return (
      <ConversationHistorySidebar
        copy={copy}
        searchInputId={searchInputId}
        conversations={session.conversations}
        activeConversationId={session.activeConversationId}
        search={search}
        onSearchChange={setSearch}
        onSelectConversation={selectConversation}
        onNewConversation={startNewConversation}
        onCollapse={() => setHistoryCollapsed(true)}
        onExpand={() => setHistoryCollapsed(false)}
        showCollapse={showCollapse}
        collapsed={collapsed}
        visitor={visitor}
        onSignIn={handleSignIn}
        onSignOut={handleSignOut}
      />
    );
  }

  function renderSources(showClose: boolean) {
    return (
      <ConversationSourcePanel
        locale={locale}
        copy={copy}
        tab={sourceTab}
        onTabChange={setSourceTab}
        answerSources={answerSources}
        conversationSources={conversationSources}
        selectedSourceId={selectedSourceId}
        flashingSourceId={flashingSourceId}
        heading={sourcesHeading}
        onSelectSource={(id) => {
          setSelectedSourceId(id);
          setActiveAnswerId(activeAnswer?.id ?? null);
          flashSource(id);
        }}
        onClose={() => closeDialog(sourcesDialogRef)}
        showClose={showClose}
      />
    );
  }

  function renderComposerNote() {
    if (signInFailed) {
      return copy.signInFailed;
    }

    if (
      !visitor ||
      visitor.questionsLeft === 0 ||
      visitor.questionsLeft > QUESTIONS_LEFT_NOTICE
    ) {
      return null;
    }

    return (
      <>
        {(visitor.questionsLeft === 1
          ? copy.questionLeftOne
          : copy.questionsLeft
        ).replace("{n}", formatLocalizedCount(visitor.questionsLeft, locale))}
        {visitor.canSignIn ? (
          <>
            {" · "}
            <button
              type="button"
              onClick={handleSignIn}
              className="text-foreground cursor-pointer font-medium underline"
            >
              {copy.signInForMore}
            </button>
          </>
        ) : null}
      </>
    );
  }

  function renderComposer() {
    return (
      <ConversationComposer
        copy={copy}
        placeholder={identity.composerPlaceholder}
        disclaimer={opening.disclaimer}
        note={renderComposerNote()}
        value={draft}
        disabled={!conversationEnabled || activeConversationBlocked}
        busy={pending}
        onChange={setDraft}
        onSubmit={() => handleSubmit()}
        onStop={handleStop}
      />
    );
  }

  return (
    <div
      className="workspace-canvas"
      data-mood={presentation.mood}
      data-cramped={cramped ? "true" : "false"}
      data-history-collapsed={historyCollapsed && !cramped ? "true" : "false"}
    >
      <div className="workspace-grid">
        <aside className="workspace-history">
          {renderHistory(true, railSearchId, historyCollapsed && !cramped)}
        </aside>

        <ConversationTopicHeader
          locale={locale}
          copy={copy}
          identity={identity}
          presentation={presentation}
          opening={opening}
          showIntro={turns.length === 0}
          onOpenHistory={openHistory}
          onNewConversation={startNewConversation}
          onOpenGuide={() => guideDialogRef.current?.showModal()}
        />

        <div className="workspace-body">
          <div className="workspace-thread flex min-h-0 flex-col">
            <main
              id="main"
              ref={readingRef}
              tabIndex={-1}
              className="workspace-reading min-h-0 flex-1 overflow-x-hidden overflow-y-auto px-4 pt-3 pb-6 min-[1024px]:px-6"
            >
              <ConversationThread
                locale={locale}
                copy={copy}
                turns={turns}
                catalog={session.sources}
                opening={opening}
                visitor={visitor}
                onSignIn={handleSignIn}
                activeAnswerId={activeAnswer?.id ?? null}
                selectedSourceId={selectedSourceId}
                helpfulByAnswer={helpfulByAnswer}
                helpfulPendingId={helpfulPendingId}
                helpfulErrorByAnswer={helpfulErrorByAnswer}
                copiedAnswerId={copiedAnswerId}
                onAsk={handleSubmit}
                onNewConversation={startNewConversation}
                onCitation={handleCitation}
                onOpenSources={handleOpenSources}
                onCopy={handleCopy}
                onShare={handleShare}
                onHelpful={handleHelpful}
              />
            </main>
            {renderComposer()}
          </div>
          <aside
            className="workspace-sources workspace-sources-rail"
            aria-label={copy.sources}
          >
            {renderSources(false)}
          </aside>
        </div>
      </div>

      <dialog
        ref={historyDialogRef}
        className="workspace-drawer"
        data-side="left"
        aria-label={copy.searchLabel}
      >
        <div className="flex h-full min-h-0 flex-col">
          <div className="flex justify-end px-2 pt-2">
            <button
              type="button"
              onClick={() => closeDialog(historyDialogRef)}
              className="text-muted hover:text-foreground inline-flex size-8 cursor-pointer items-center justify-center rounded-full"
              aria-label={copy.closeHistory}
            >
              <CloseIcon className="size-3.5" />
            </button>
          </div>
          <div className="min-h-0 flex-1">
            {renderHistory(false, drawerSearchId, false)}
          </div>
        </div>
      </dialog>

      <dialog
        ref={sourcesDialogRef}
        className={useSheet ? "workspace-sheet" : "workspace-drawer"}
        data-side="right"
        aria-label={copy.sources}
      >
        {renderSources(true)}
      </dialog>

      <dialog
        ref={guideDialogRef}
        className="workspace-about p-0"
        aria-labelledby={guideTitleId}
      >
        <ConversationTopicGuideDialog
          guide={guide}
          closeLabel={copy.close}
          titleId={guideTitleId}
          onClose={() => closeDialog(guideDialogRef)}
          onExample={handleGuideExample}
        />
      </dialog>
    </div>
  );
}

function isAbortError(error: unknown): boolean {
  return error instanceof DOMException
    ? error.name === "AbortError"
    : error instanceof Error && error.name === "AbortError";
}

function formatClock(locale: Locale): string {
  return new Intl.DateTimeFormat(locale === "bn" ? "bn-BD" : "en-GB", {
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date());
}
