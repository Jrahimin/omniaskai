import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import { getDatabase } from "@/lib/db/database";
import {
  closePostgresForIntegrationTests,
  preparePostgresForIntegrationTests,
  resetProductTables,
} from "@/lib/db/postgres-test-database";
import { authRateLimit } from "@/lib/db/schema";
import { QUESTIONS_PER_HOUR, takeQuestionAllowance } from "./question-limit.server";

const HOUR = 60 * 60 * 1000;
const START = 1_800_000_000_000;

function from(address?: string) {
  return new Request("http://localhost:3011", {
    headers: address ? { "x-real-ip": address } : {},
  });
}

async function useAll(address: string) {
  for (let i = 0; i < QUESTIONS_PER_HOUR; i += 1) {
    expect(await takeQuestionAllowance(from(address), undefined, START + i)).toBe(true);
  }
}

describe("question limit", () => {
  beforeAll(preparePostgresForIntegrationTests);
  beforeEach(resetProductTables);
  afterAll(closePostgresForIntegrationTests);

  it("stops one visitor at the limit without affecting another", async () => {
    await useAll("203.0.113.5");

    expect(await takeQuestionAllowance(from("203.0.113.5"), undefined, START + 100)).toBe(false);
    expect(await takeQuestionAllowance(from("203.0.113.6"), undefined, START + 100)).toBe(true);
  });

  it("opens again an hour after the first question, even if refused meanwhile", async () => {
    await useAll("203.0.113.5");
    expect(await takeQuestionAllowance(from("203.0.113.5"), undefined, START + HOUR - 1)).toBe(false);

    expect(await takeQuestionAllowance(from("203.0.113.5"), undefined, START + HOUR + 1)).toBe(true);
    expect(await getDatabase().select().from(authRateLimit)).toHaveLength(1);
  });

  it("counts questions sent at the same moment", async () => {
    const results = await Promise.all(
      Array.from({ length: QUESTIONS_PER_HOUR + 5 }, () =>
        takeQuestionAllowance(from("203.0.113.5"), undefined, START),
      ),
    );

    expect(results.filter(Boolean)).toHaveLength(QUESTIONS_PER_HOUR);
  });

  it("counts one IPv6 connection together", async () => {
    await useAll("2001:db8:1:2::1");

    expect(
      await takeQuestionAllowance(from("2001:0db8:1:2:aaaa:bbbb:cccc:dddd"), undefined, START + 100),
    ).toBe(false);
    expect(await takeQuestionAllowance(from("2001:db8:1:3::1"), undefined, START + 100)).toBe(true);
  });

  it("stores no address and leaves sign-in limits alone", async () => {
    await getDatabase()
      .insert(authRateLimit)
      .values({ id: "sign-in", key: "203.0.113.5|/sign-in/email", count: 2, lastRequest: 1 });
    await takeQuestionAllowance(from("203.0.113.5"), undefined, START);

    const keys = (await getDatabase().select().from(authRateLimit)).map((row) => row.key);
    expect(keys).toHaveLength(2);
    expect(keys.find((key) => key.startsWith("question:"))).not.toContain("203.0.113.5");
  });

  it("counts a signed-in visitor by account, not by address", async () => {
    await useAll("203.0.113.5");

    expect(
      await takeQuestionAllowance(from("203.0.113.5"), "user-1", START + 100),
    ).toBe(true);
  });

  it("does not limit local development, which has no nginx", async () => {
    expect(await takeQuestionAllowance(from(), undefined, START)).toBe(true);
    expect(await getDatabase().select().from(authRateLimit)).toHaveLength(0);
  });
});
