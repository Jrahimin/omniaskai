import { describe, expect, it } from "vitest";

import { mapApeDoneToFinal } from "./ape-to-omni-mapper";
import { asApeDoneEvent, type ApeDoneEvent } from "./ape-stream-events";

const ASSISTANT_MESSAGE_ID = "aa0e8400-e29b-41d4-a716-446655440005";

const knowledgeCitation = {
  chunk_id: "770e8400-e29b-41d4-a716-446655440002",
  filename: "policy-handbook.pdf",
  source_title: "Income Tax Ordinance, 1984",
  source_kind: "knowledge" as const,
  excerpt: "Refunds are available within 30 days of purchase.",
  page_number: 4,
};

const webCitation = {
  filename: "",
  source_kind: "web" as const,
  web_title: "NBR briefing",
  web_url: "https://nbr.gov.bd/guide",
  web_retrieved_at: "2026-04-02T10:00:00Z",
  web_provider: "example-search",
  excerpt: "A resident is taxed on total income.",
};

function done(overrides: Partial<ApeDoneEvent> = {}): ApeDoneEvent {
  return {
    event: "done",
    assistant_message_id: ASSISTANT_MESSAGE_ID,
    citations: [],
    grounded: true,
    insufficient_evidence_reason: null,
    ...overrides,
  };
}

describe("mapApeDoneToFinal", () => {
  it("maps live knowledge and web fields", () => {
    const mapped = mapApeDoneToFinal(
      "Refunds are available within 30 days of purchase. [1]\n\nSee the briefing for residency.",
      done({
        citations: [knowledgeCitation, webCitation],
      }),
      "answer-1",
    );

    expect(mapped.status).toBe("grounded");
    expect(mapped.sources).toHaveLength(2);
    expect(mapped.sources[0]?.kind).toBe("knowledge");
    expect(mapped.sources[0]?.href).toBeUndefined();
    expect(mapped.sources[1]).toMatchObject({
      id: "source:answer-1:2",
      href: "https://nbr.gov.bd/guide",
      kind: "web",
      publisher: "nbr.gov.bd",
    });
    expect(mapped.sources[1]?.publisher).not.toBe("example-search");
    expect(webCitation).not.toHaveProperty("chunk_id");
    expect(webCitation).not.toHaveProperty("document_id");
    expect(webCitation).not.toHaveProperty("project_id");
    expect(mapped.blocks[0]).toMatchObject({
      type: "paragraph",
      citationIds: ["source:answer-1:1"],
    });
  });

  it("does not invent knowledge metadata", () => {
    const mapped = mapApeDoneToFinal(
      "A short note.",
      done({
        citations: [
          {
            chunk_id: "770e8400-e29b-41d4-a716-446655440002",
            filename: "note.pdf",
            source_kind: "knowledge",
          },
        ],
      }),
      "answer-1",
    );

    expect(mapped.sources[0]?.publisher).toBeUndefined();
    expect(mapped.sources[0]?.edition).toBeUndefined();
    expect(mapped.sources[0]?.page).toBeUndefined();
    expect(mapped.sources[0]?.excerpt).toBeUndefined();
    expect(mapped.sources[0]?.href).toBeUndefined();
  });

  it("carries edition, date, page and status, but not our collection note", () => {
    const mapped = mapApeDoneToFinal(
      "A short note.",
      done({
        citations: [
          {
            ...knowledgeCitation,
            source_revision_label: "Finance Act 2025",
            source_published_date: "2025-06-30",
            source_lifecycle_status: "retired",
          },
          {
            ...knowledgeCitation,
            source_revision_label: "Captured 2026-12-13",
            source_lifecycle_status: "active",
          },
        ],
      }),
      "answer-1",
    );

    expect(mapped.sources[0]).toMatchObject({
      edition: "Finance Act 2025",
      publishedDate: "2025-06-30",
      page: 4,
      retired: true,
    });
    expect(mapped.sources[1]?.edition).toBeUndefined();
    expect(mapped.sources[1]?.retired).toBeUndefined();
  });

  it("passes on platform warnings once and marks a partial answer", () => {
    const mapped = mapApeDoneToFinal(
      "The rate is 10%. Check the year.",
      done({
        notices: [
          { text: "No 2026 source was found." },
          { text: "No 2026 source was found." },
          { text: "Check the year." },
        ],
        terminal_outcome: { outcome: "partial" },
      }),
      "answer-1",
    );

    expect(mapped.notices).toEqual(["No 2026 source was found."]);
    expect(mapped.partial).toBe(true);
  });

  it("classifies insufficient evidence from the reason field", () => {
    const mapped = mapApeDoneToFinal(
      "This library does not cover that film.",
      done({
        grounded: false,
        insufficient_evidence_reason: "no_retrieval_results",
      }),
      "answer-1",
    );

    expect(mapped.status).toBe("insufficient");
    expect(mapped.blocks[0]).toMatchObject({
      type: "insufficient",
      title: "This library does not cover that film.",
    });
    expect(mapped.sourceIds).toEqual([]);
  });

  it("keeps conversational replies as completed answers", () => {
    const mapped = mapApeDoneToFinal(
      "Hello — ask whenever you are ready.",
      done({ grounded: false }),
      "answer-1",
    );

    expect(mapped.status).toBe("completed");
    expect(mapped.sourceIds).toEqual([]);
    expect(mapped.blocks[0]).toMatchObject({
      type: "paragraph",
      text: "Hello — ask whenever you are ready.",
    });
  });

  it("places each citation where the platform marked it", () => {
    const mapped = mapApeDoneToFinal(
      "The rate is 10%. [1]\n\nWho gets more:\n\n- Women\n- Disabled [2][1]\n\nThe rate is 10%. [2]",
      done({ citations: [knowledgeCitation, webCitation] }),
      "a",
    );

    expect(
      mapped.blocks.map((block) => block.type === "paragraph" && block.citationIds),
    ).toEqual([
      ["source:a:1"],
      undefined,
      ["source:a:2", "source:a:1"],
      ["source:a:2"],
    ]);
  });

  it("keeps the sources of a partial answer that carries a reason", () => {
    const mapped = mapApeDoneToFinal(
      "The rate is 10%. [1]",
      done({
        citations: [knowledgeCitation],
        insufficient_evidence_reason: "request_deadline_exceeded",
        terminal_outcome: { outcome: "partial" },
      }),
      "a",
    );

    expect(mapped.status).toBe("grounded");
    expect(mapped.partial).toBe(true);
    expect(mapped.sourceIds).toEqual(["source:a:1"]);
  });

  it("keeps an answer with unreadable or unfamiliar details", () => {
    const event = asApeDoneEvent({
      assistant_message_id: ASSISTANT_MESSAGE_ID,
      citations: [null, { ...knowledgeCitation, page_number: "4" }],
      claims: [{ grounded: null }],
      grounded: null,
      source_provenance: "something_new",
    });
    const mapped = mapApeDoneToFinal("Which year? [1][2]", event!, "a");

    expect(mapped.status).toBe("completed");
    expect(mapped.sourceIds).toEqual(["source:a:2"]);
    expect(mapped.sources[0]?.page).toBeUndefined();
    expect(mapped.blocks[0]).toMatchObject({ citationIds: ["source:a:2"] });
    expect(asApeDoneEvent({ citations: [] })).toBeUndefined();
  });

  it("scopes identical citation URLs to their answer snapshots", () => {
    const first = mapApeDoneToFinal(
      "First answer.",
      done({ citations: [webCitation] }),
      "answer-1",
    );
    const second = mapApeDoneToFinal(
      "Second answer.",
      done({
        citations: [{ ...webCitation, excerpt: "A newer snapshot." }],
      }),
      "answer-2",
    );

    expect(first.sources[0]?.id).toBe("source:answer-1:1");
    expect(second.sources[0]?.id).toBe("source:answer-2:1");
    expect(second.sources[0]?.excerpt).toBe("A newer snapshot.");
  });

  it("classifies grounded vs completed from APE grounded", () => {
    const grounded = mapApeDoneToFinal(
      "A resident is taxed on total income.",
      done({
        grounded: true,
        citations: [knowledgeCitation],
      }),
      "answer-1",
    );
    const completed = mapApeDoneToFinal(
      "A resident is taxed on total income.",
      done({
        grounded: false,
        citations: [webCitation],
      }),
      "answer-2",
    );
    const insufficientWins = mapApeDoneToFinal(
      "This library does not cover that film.",
      done({
        grounded: true,
        insufficient_evidence_reason: "no_retrieval_results",
      }),
      "answer-3",
    );

    expect(grounded.status).toBe("grounded");
    expect(completed.status).toBe("completed");
    expect(completed.sources[0]?.publisher).toBe("nbr.gov.bd");
    expect(insufficientWins.status).toBe("insufficient");
  });

  it("accepts web citations that only carry web_* fields plus required filename", () => {
    expect("chunk_id" in webCitation).toBe(false);
    expect("document_id" in webCitation).toBe(false);
    expect("project_id" in webCitation).toBe(false);
    expect(
      asApeDoneEvent(
        done({
          citations: [webCitation],
          grounded: false,
        }),
      )?.citations[0],
    ).toEqual(webCitation);
  });

  it("strips citation markers from displayed text and places the citation where it was", () => {
    const mapped = mapApeDoneToFinal(
      "Refunds are available within 30 days of purchase.[1]",
      done({
        citations: [knowledgeCitation],
      }),
      "answer-1",
    );

    expect(mapped.blocks[0]).toMatchObject({
      type: "paragraph",
      text: "Refunds are available within 30 days of purchase.",
      citationIds: ["source:answer-1:1"],
    });
    expect(mapped.blocks[0]?.type === "paragraph" && mapped.blocks[0].text).not.toContain("[1]");
  });
});
