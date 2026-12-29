"use client";

import { useEffect, useState } from "react";

import type { Locale } from "@/lib/locale/locale";

import { AnswerRichText } from "./conversation-answer-text";
import type {
  AnswerStep,
  AssistantTurn,
  ConversationSource,
  VisitorAccess,
} from "./conversation";
import {
  ANSWER_STEPS,
  citationDisplayById,
  sourceById,
  sourcesForIds,
} from "./conversation";
import { ConversationDailyLimit } from "./conversation-daily-limit";
import {
  formatEvidenceCounts,
  formatLocalizedCount,
} from "./conversation-guide";
import type { ConversationCopy } from "./conversation-language";
import { ConversationMascot } from "./conversation-mascot";
import {
  CheckSmallIcon,
  CopyIcon,
  InfoCircleIcon,
  ShareIcon,
  ShieldIcon,
  SourcesMarkIcon,
  ThumbDownIcon,
  ThumbUpIcon,
} from "./conversation-icons";
import { groupSourcesByDocument } from "./group-conversation-sources";
import { presentConversationSource } from "./present-conversation-source";

type ConversationAssistantAnswerProps = {
  locale: Locale;
  copy: ConversationCopy;
  turn: AssistantTurn;
  catalog: ConversationSource[];
  createdAtLabel?: string;
  selectedSourceId: string | null;
  isActiveEvidence: boolean;
  helpful: "up" | "down" | null;
  helpfulPending?: boolean;
  helpfulError?: boolean;
  copied: boolean;
  onCitation: (sourceId: string) => void;
  onOpenSources: () => void;
  /** Set only on the latest turn, so an older failure cannot be replayed. */
  onRetry?: () => void;
  visitor?: VisitorAccess;
  onSignIn: () => void;
  onNewConversation: () => void;
  onCopy: () => void;
  onShare: () => void;
  onHelpful: (value: "up" | "down") => void;
};

export function ConversationAssistantAnswer({
  locale,
  copy,
  turn,
  catalog,
  createdAtLabel,
  selectedSourceId,
  isActiveEvidence,
  helpful,
  helpfulPending = false,
  helpfulError = false,
  copied,
  onCitation,
  onOpenSources,
  onRetry,
  visitor,
  onSignIn,
  onNewConversation,
  onCopy,
  onShare,
  onHelpful,
}: ConversationAssistantAnswerProps) {
  // Only an answer the reader waited for is revealed; reopened ones are not.
  const [waitedFor] = useState(turn.status === "pending");

  if (turn.status === "pending") {
    return (
      <PendingAnswer
        locale={locale}
        copy={copy}
        createdAtLabel={createdAtLabel}
        step={turn.step ?? "understanding"}
      />
    );
  }

  if (turn.status === "error" && turn.limit === "day" && visitor) {
    return (
      <article className="workspace-answer-card">
        <AnswerIdentity createdAtLabel={createdAtLabel} />
        <ConversationDailyLimit
          locale={locale}
          copy={copy}
          visitor={visitor}
          onSignIn={onSignIn}
          onRetry={onRetry}
        />
      </article>
    );
  }

  if (turn.status === "error") {
    return (
      <article className="workspace-answer-card workspace-answer-error">
        <AnswerIdentity createdAtLabel={createdAtLabel} />
        <h2 className="mt-4 text-[1.02rem] font-semibold">
          {turn.limit ? copy.limitTitle : copy.errorTitle}
        </h2>
        <p className="text-muted mt-1.5 text-[0.9rem] leading-relaxed">
          {turn.limit
            ? copy.limitBody
            : turn.retryable
              ? copy.retryableErrorBody
              : copy.errorBody}
        </p>
        {!turn.retryable || onRetry ? (
          <button
            type="button"
            onClick={turn.retryable ? onRetry : onNewConversation}
            className="workspace-answer-retry"
          >
            {turn.retryable ? copy.tryAgain : copy.newConversation}
          </button>
        ) : null}
      </article>
    );
  }

  const cited = sourcesForIds(catalog, turn.sourceIds);
  const displayById = citationDisplayById(turn.sourceIds);
  const showCue = turn.status === "grounded" && cited.length > 0;
  const sourceCount = groupSourcesByDocument(cited).length;
  const evidenceLabel = showCue
    ? formatEvidenceCounts(
        sourceCount,
        cited.length,
        copy.basedOnEvidence,
        sourceCount === 1 ? copy.sourceCountOne : copy.sourcesCount,
        cited.length === 1 ? copy.referenceCountOne : copy.referencesCount,
        locale,
      )
    : undefined;
  const notices = turn.notices ?? [];

  return (
    <article
      className={`workspace-answer-card ${
        isActiveEvidence ? "workspace-answer-active" : ""
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <AnswerIdentity
          createdAtLabel={createdAtLabel}
          evidenceLabel={evidenceLabel}
        />
        <div className="flex shrink-0 items-center gap-0.5">
          <button type="button" onClick={onCopy} className="workspace-answer-action">
            <CopyIcon className="size-3.5" />
            {copied ? copy.copied : copy.copyAnswer}
          </button>
          {"share" in navigator ? (
            <button type="button" onClick={onShare} className="workspace-answer-action">
              <ShareIcon className="size-3.5" />
              <span className="max-[480px]:sr-only">{copy.share}</span>
            </button>
          ) : null}
        </div>
      </div>

      <div
        className={`workspace-answer-body mt-4 ${
          waitedFor ? "workspace-answer-reveal" : ""
        }`}
      >
        {turn.blocks.map((block, index) =>
          block.type === "paragraph" ? (
            <AnswerRichText
              key={index}
              text={block.text}
              leadLabel={
                index === 0 && turn.status === "grounded" ? (
                  <>
                    <CheckSmallIcon className="size-3.5" />
                    {copy.quickAnswer}
                  </>
                ) : undefined
              }
              after={
                <CitationRow
                  locale={locale}
                  copy={copy}
                  ids={block.citationIds}
                  catalog={catalog}
                  displayById={displayById}
                  selectedSourceId={selectedSourceId}
                  onCitation={onCitation}
                />
              }
            />
          ) : (
            <div key={index}>
              <p className="workspace-answer-copy font-semibold">{block.title}</p>
              {block.body ? <AnswerRichText text={block.body} /> : null}
            </div>
          ),
        )}
        {notices.length > 0 ? (
          <aside className="workspace-answer-note">
            <InfoCircleIcon className="mt-0.5 size-4 shrink-0 text-[#9a6420]" />
            <div className="flex flex-col gap-1.5 text-[0.86rem] leading-relaxed text-[#3a3328]">
              {notices.map((notice) => (
                <p key={notice}>{notice}</p>
              ))}
            </div>
          </aside>
        ) : null}
      </div>

      <div className="workspace-answer-footer mt-5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 flex-col gap-1">
          <div className="flex items-center gap-1">
            <p className="text-muted mr-1 text-[0.72rem]">{copy.wasThisHelpful}</p>
            <button
              type="button"
              onClick={() => onHelpful("up")}
              disabled={helpfulPending || !turn.publicOperationId}
              aria-pressed={helpful === "up"}
              aria-busy={helpfulPending}
              aria-label={copy.helpful}
              className={`inline-flex size-8 items-center justify-center rounded-full ${
                helpfulPending || !turn.publicOperationId
                  ? "cursor-not-allowed opacity-50"
                  : "cursor-pointer"
              } ${
                helpful === "up"
                  ? "bg-[var(--workspace-accent-soft)] text-[var(--workspace-accent-ink)]"
                  : "text-muted hover:text-foreground"
              }`}
            >
              <ThumbUpIcon className="size-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onHelpful("down")}
              disabled={helpfulPending || !turn.publicOperationId}
              aria-pressed={helpful === "down"}
              aria-busy={helpfulPending}
              aria-label={copy.notHelpful}
              className={`inline-flex size-8 items-center justify-center rounded-full ${
                helpfulPending || !turn.publicOperationId
                  ? "cursor-not-allowed opacity-50"
                  : "cursor-pointer"
              } ${
                helpful === "down"
                  ? "bg-[#f8ece9] text-[#8a3a30]"
                  : "text-muted hover:text-foreground"
              }`}
            >
              <ThumbDownIcon className="size-3.5" />
            </button>
          </div>
          {helpfulError ? (
            <p className="text-[0.72rem] text-[#8a3a30]">{copy.helpfulError}</p>
          ) : !turn.publicOperationId ? (
            <p className="text-muted text-[0.72rem]">{copy.helpfulUnavailable}</p>
          ) : null}
        </div>
        {cited.length > 0 ? (
          <button
            type="button"
            onClick={onOpenSources}
            className="workspace-answer-sources-action inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full px-3 text-[0.78rem] font-semibold"
          >
            <SourcesMarkIcon className="size-3.5" />
            {copy.sources}
          </button>
        ) : null}
      </div>
    </article>
  );
}

function PendingAnswer({
  locale,
  copy,
  createdAtLabel,
  step,
}: {
  locale: Locale;
  copy: ConversationCopy;
  createdAtLabel?: string;
  step: AnswerStep;
}) {
  const [startedAt] = useState(() => Date.now());
  const [seconds, setSeconds] = useState(0);
  const stepIndex = ANSWER_STEPS.indexOf(step);

  useEffect(() => {
    const timer = window.setInterval(
      () => setSeconds(Math.floor((Date.now() - startedAt) / 1000)),
      1000,
    );
    return () => window.clearInterval(timer);
  }, [startedAt]);

  return (
    <article className="workspace-answer-card workspace-answer-pending">
      <AnswerIdentity createdAtLabel={createdAtLabel} />
      <p className="mt-4 flex items-baseline justify-between gap-3 text-[0.95rem]">
        <span key={step} className="workspace-step-label">
          {copy.answerSteps[step]}
        </span>
        {seconds >= 5 ? (
          <span className="text-muted shrink-0 text-[0.78rem] tabular-nums">
            {copy.elapsedSeconds.replace(
              "{n}",
              formatLocalizedCount(seconds, locale),
            )}
          </span>
        ) : null}
      </p>
      <div className="workspace-steps" aria-hidden="true">
        {ANSWER_STEPS.map((item, index) => (
          <i
            key={item}
            data-state={
              index < stepIndex ? "done" : index === stepIndex ? "current" : "next"
            }
          />
        ))}
      </div>
    </article>
  );
}

function AnswerIdentity({
  createdAtLabel,
  evidenceLabel,
}: {
  createdAtLabel?: string;
  evidenceLabel?: string;
}) {
  return (
    <div className="workspace-answer-identity flex min-w-0 items-start">
      <ConversationMascot />
      <div className="min-w-0">
        <p className="text-[0.86rem] font-semibold tracking-tight">
          OmniAskAI
          {createdAtLabel ? (
            <span className="text-muted font-normal">
              {" "}
              · {createdAtLabel}
            </span>
          ) : null}
        </p>
        {evidenceLabel ? (
          <p className="text-[var(--workspace-accent-ink)] mt-0.5 inline-flex items-center gap-1 text-[0.7rem] font-medium">
            <ShieldIcon className="size-3.5 shrink-0" />
            {evidenceLabel}
          </p>
        ) : null}
      </div>
    </div>
  );
}

function CitationRow({
  locale,
  copy,
  ids,
  catalog,
  displayById,
  selectedSourceId,
  onCitation,
}: {
  locale: Locale;
  copy: ConversationCopy;
  ids?: string[];
  catalog: ConversationSource[];
  displayById: Map<string, number>;
  selectedSourceId: string | null;
  onCitation: (sourceId: string) => void;
}) {
  if (!ids || ids.length === 0) {
    return null;
  }

  return (
    <span className="ml-0.5 inline-flex flex-wrap gap-0.5 align-middle">
      {ids.map((id) => {
        const source = sourceById(catalog, id);
        const display = displayById.get(id);

        if (!source || display === undefined) {
          return null;
        }

        const sourceTitle = presentConversationSource({
          title: source.title,
          href: source.href,
          fallbackTitle: copy.sourceFallbackTitle,
        }).title;

        return (
          <button
            key={id}
            type="button"
            className="citation-chip"
            aria-label={copy.citationLabel
              .replace("{n}", formatLocalizedCount(display, locale))
              .replace("{title}", sourceTitle)}
            aria-pressed={selectedSourceId === id}
            onClick={() => onCitation(id)}
          >
            {formatLocalizedCount(display, locale)}
          </button>
        );
      })}
    </span>
  );
}
