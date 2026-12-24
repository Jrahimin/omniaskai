import { stripCitationMarkers } from "../citation-markers";
import type {
  AnswerBlock,
  ConversationSource,
  ConversationTurnFinal,
} from "../conversation";
import { isRecord, type ApeCitationSnapshot, type ApeDoneEvent } from "./ape-stream-events";

export function mapApeDoneToFinal(
  content: string,
  done: ApeDoneEvent,
  sourceScope: string,
): ConversationTurnFinal {
  const notices = [
    ...new Set((done.notices ?? []).map((notice) => present(notice?.text))),
  ].filter((text): text is string => Boolean(text) && !content.includes(text!));
  const partial = done.terminal_outcome?.outcome === "partial";

  // A partial answer can carry a reason too; only one with nothing to cite is a refusal.
  if (done.insufficient_evidence_reason && done.citations.length === 0) {
    const trimmed = stripCitationMarkers(content);
    const breakIndex = trimmed.indexOf("\n");
    const title =
      breakIndex === -1 ? trimmed : trimmed.slice(0, breakIndex).trim();
    const body = breakIndex === -1 ? "" : trimmed.slice(breakIndex + 1).trim();

    return {
      status: "insufficient",
      blocks: [
        {
          type: "insufficient",
          title: title || trimmed,
          body,
        },
      ],
      sources: [],
      sourceIds: [],
      notices,
      partial,
    };
  }

  const { sources, sourceByCitationIndex } = mapCitations(
    done.citations,
    sourceScope,
  );

  return {
    status: done.grounded === true ? "grounded" : "completed",
    blocks: mapContentBlocks(content, sourceByCitationIndex),
    sources,
    sourceIds: sources.map((source) => source.id),
    notices,
    partial,
  };
}

function mapCitations(
  citations: ApeCitationSnapshot[],
  sourceScope: string,
): {
  sources: ConversationSource[];
  sourceByCitationIndex: (string | undefined)[];
} {
  const sources: ConversationSource[] = [];
  const sourceByCitationIndex: (string | undefined)[] = [];

  for (const [offset, citation] of citations.entries()) {
    const index = offset + 1;
    // An unreadable entry is skipped but keeps its number for the markers.
    const mapped = isRecord(citation)
      ? mapCitation(citation, index, `source:${sourceScope}:${index}`)
      : undefined;

    sourceByCitationIndex.push(mapped?.id);

    if (!mapped) {
      continue;
    }

    sources.push(mapped);
  }

  return { sources, sourceByCitationIndex };
}

function mapCitation(
  citation: ApeCitationSnapshot,
  index: number,
  id: string,
): ConversationSource | undefined {
  if (citation.source_kind === "web") {
    const href = safeHttpUrl(citation.web_url);
    const title =
      present(citation.web_title) ??
      hostnameOf(href) ??
      present(citation.source_title) ??
      present(citation.filename);

    if (!title && !href) {
      return undefined;
    }

    const hostname = hostnameOf(href);

    return {
      id,
      index,
      title: title ?? href ?? "Web source",
      publisher: hostname,
      excerpt: present(citation.excerpt),
      href,
      kind: "web",
    };
  }

  const title =
    present(citation.source_title) ??
    present(citation.filename);

  if (!title && !citation.chunk_id) {
    return undefined;
  }

  return {
    id,
    index,
    title: title ?? "Source",
    edition: editionLabel(citation.source_revision_label),
    publishedDate: present(citation.source_published_date),
    page: typeof citation.page_number === "number" ? citation.page_number : undefined,
    retired: citation.source_lifecycle_status === "retired" || undefined,
    excerpt: present(citation.excerpt),
    kind: "knowledge",
  };
}

// The platform marks each statement with [n], the position of its citation.
function mapContentBlocks(
  content: string,
  sourceByCitationIndex: (string | undefined)[],
): AnswerBlock[] {
  return content
    .split(/\n{2,}/)
    .map((part) => part.trim())
    .filter(Boolean)
    .map((paragraph) => {
      const citationIds = [
        ...new Set(
          [...paragraph.matchAll(/\[(\d+)\]/g)].flatMap(
            (match) => sourceByCitationIndex[Number(match[1]) - 1] ?? [],
          ),
        ),
      ];

      return {
        type: "paragraph" as const,
        text: stripCitationMarkers(paragraph),
        citationIds: citationIds.length > 0 ? citationIds : undefined,
      };
    });
}

function present(value: unknown): string | undefined {
  const trimmed = typeof value === "string" ? value.trim() : undefined;
  return trimmed ? trimmed : undefined;
}

// "Captured 2026-12-13" records when we collected a file, not its edition.
function editionLabel(value: unknown): string | undefined {
  const label = present(value);
  return label && !/^captured\b/i.test(label) ? label : undefined;
}

function safeHttpUrl(value: unknown): string | undefined {
  const raw = present(value);

  if (!raw) {
    return undefined;
  }

  try {
    const url = new URL(raw);
    if (url.protocol === "http:" || url.protocol === "https:") {
      return url.toString();
    }
  } catch {
    return undefined;
  }

  return undefined;
}

function hostnameOf(href: string | undefined): string | undefined {
  if (!href) {
    return undefined;
  }

  try {
    return new URL(href).hostname;
  } catch {
    return undefined;
  }
}
