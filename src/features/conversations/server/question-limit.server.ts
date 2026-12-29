import "server-only";

import { createHmac } from "node:crypto";
import { isIPv6 } from "node:net";
import { and, like, lt, sql } from "drizzle-orm";

import { newId } from "@/features/topics/server/topic-catalog-read";
import { getBetterAuthSecret } from "@/lib/auth/auth-env";
import { getDatabase } from "@/lib/db/database";
import { authRateLimit } from "@/lib/db/schema";

// Mobile networks share one address between many people, so keep this generous.
export const QUESTIONS_PER_HOUR = 30;
const WINDOW_MS = 60 * 60 * 1000;
const KEY_PREFIX = "question:";

/**
 * Counts this question and says whether the visitor may still ask it. This only
 * stops abuse; the daily allowance is in question-quota.server.ts.
 */
export async function takeQuestionAllowance(
  request: Request,
  userId?: string,
  now = Date.now(),
): Promise<boolean> {
  // Guests are told apart by address. nginx overwrites this header, so a
  // visitor cannot choose it.
  const address = request.headers.get("x-real-ip")?.trim();
  const visitor = userId ? `user:${userId}` : address && networkOf(address);

  // Only local development has no nginx in front.
  if (!visitor) {
    return true;
  }

  // Shares Better Auth's table. A row starts with the first question and is
  // deleted once its hour has passed; the address itself is never stored.
  const db = getDatabase();
  await db
    .delete(authRateLimit)
    .where(
      and(
        like(authRateLimit.key, `${KEY_PREFIX}%`),
        lt(authRateLimit.lastRequest, now - WINDOW_MS),
      ),
    );
  const [row] = await db
    .insert(authRateLimit)
    .values({ id: newId(), key: visitorKey(visitor), count: 1, lastRequest: now })
    .onConflictDoUpdate({
      target: authRateLimit.key,
      set: { count: sql`${authRateLimit.count} + 1` },
    })
    .returning({ count: authRateLimit.count });

  return row.count <= QUESTIONS_PER_HOUR;
}

function networkOf(address: string): string {
  return isIPv6(address) ? ipv6Network(address) : address;
}

function visitorKey(visitor: string): string {
  return (
    KEY_PREFIX +
    createHmac("sha256", getBetterAuthSecret()).update(visitor).digest("hex")
  );
}

// One IPv6 connection owns a whole /64, so its addresses count together.
function ipv6Network(address: string): string {
  const [head, tail] = address.toLowerCase().split("::");
  const start = head ? head.split(":") : [];
  const end = tail ? tail.split(":") : [];
  const groups =
    tail === undefined
      ? start
      : [...start, ...Array(8 - start.length - end.length).fill("0"), ...end];

  return groups
    .slice(0, 4)
    .map((group) => parseInt(group, 16).toString(16))
    .join(":");
}
