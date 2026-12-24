import type { AnswerStep } from "../conversation";

export type ApeCitationSnapshot = {
  chunk_id?: string | null;
  document_id?: string | null;
  filename: string;
  excerpt?: string | null;
  page_number?: number | null;
  chunk_index?: number | null;
  source_title?: string | null;
  source_type?: string | null;
  source_published_date?: string | null;
  source_revision_label?: string | null;
  source_lifecycle_status?: string | null;
  source_kind?: "knowledge" | "web";
  web_title?: string | null;
  web_url?: string | null;
  web_retrieved_at?: string | null;
  web_provider?: string | null;
};

export type ApeDoneEvent = {
  event?: "done";
  assistant_message_id: string;
  citations: ApeCitationSnapshot[];
  /** `null` when the platform asks a clarifying question. */
  grounded: boolean | null;
  insufficient_evidence_reason: string | null;
  /** Limitations the platform words in the language of the question. */
  notices?: { text: string }[] | null;
  terminal_outcome?: { outcome: string } | null;
};

export type ApeTokenEvent = {
  event?: string;
  delta?: string;
};

export type ApeErrorEvent = {
  event?: string;
  message?: string;
};

export type ApeEnvelope<T> = {
  success?: boolean;
  data?: T | null;
  error?: { code?: string; message?: string; request_id?: string };
};

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

// Only the message id is required; anything else unreadable is left out, so a
// checked answer is never thrown away over one odd field.
export function asApeDoneEvent(data: unknown): ApeDoneEvent | undefined {
  if (
    !isRecord(data) ||
    typeof data.assistant_message_id !== "string" ||
    !UUID_PATTERN.test(data.assistant_message_id)
  ) {
    return undefined;
  }

  return {
    ...(data as ApeDoneEvent),
    citations: Array.isArray(data.citations) ? data.citations : [],
    notices: Array.isArray(data.notices) ? data.notices : [],
    insufficient_evidence_reason:
      typeof data.insufficient_evidence_reason === "string"
        ? data.insufficient_evidence_reason
        : null,
  };
}

const STEP_BY_STAGE: Record<string, AnswerStep> = {
  understanding_request: "understanding",
  finding_relevant_sources: "searching",
  finding_cited_passages: "searching",
  checking_source_versions: "searching",
  checking_source_applicability: "searching",
  checking_missing_details: "searching",
  generating_answer: "writing",
  verifying_citations: "checking",
};

export function answerStepFrom(data: unknown): AnswerStep | undefined {
  return isRecord(data) && typeof data.stage === "string"
    ? STEP_BY_STAGE[data.stage]
    : undefined;
}

export function tokenDeltaFrom(data: unknown): string | undefined {
  if (!isRecord(data) || typeof data.delta !== "string") {
    return undefined;
  }

  return data.delta;
}

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
