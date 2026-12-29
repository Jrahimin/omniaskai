import "server-only";

import { randomUUID } from "node:crypto";
import { and, count, eq, gte, or } from "drizzle-orm";

import { getAuth } from "@/lib/auth/auth.server";
import { isGoogleSignInConfigured } from "@/lib/auth/auth-env";
import type { getDatabase } from "@/lib/db/database";
import { conversationTurnOperation } from "@/lib/db/schema";
import type { VisitorAccess } from "../conversation";
import { APE_REQUEST_TIMEOUT_MS } from "./ape-api-client.server";

export const GUEST_QUESTIONS_PER_DAY = 5;
export const MEMBER_QUESTIONS_PER_DAY = 20;
export const GUEST_COOKIE = "omniaskai_guest";

const DAY_MS = 24 * 60 * 60 * 1000;
// Bangladesh is UTC+6 all year.
const DHAKA_OFFSET_MS = 6 * 60 * 60 * 1000;
const UUID_PATTERN = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

export type Asker = {
  /** Stored with each question. */
  id: string;
  dailyLimit: number;
  /** Set for a signed-in visitor. */
  user?: { id: string; name: string };
  /** Set for a guest, to be kept in the guest cookie. */
  guestId?: string;
};

export async function identifyAsker(
  headers: Headers,
  guestCookie: string | undefined,
): Promise<Asker> {
  const session = await getAuth().api.getSession({ headers });

  if (session?.user && !session.user.banned) {
    const { id, name } = session.user;
    return {
      id: `user:${id}`,
      dailyLimit: MEMBER_QUESTIONS_PER_DAY,
      user: { id, name },
    };
  }

  const guestId =
    guestCookie && UUID_PATTERN.test(guestCookie) ? guestCookie : randomUUID();

  return {
    id: `guest:${guestId}`,
    dailyLimit: GUEST_QUESTIONS_PER_DAY,
    guestId,
  };
}

/** Midnight in Bangladesh, when the day's questions start again. */
export function startOfDhakaDay(now: Date): Date {
  const local = now.getTime() + DHAKA_OFFSET_MS;
  return new Date(local - (local % DAY_MS) - DHAKA_OFFSET_MS);
}

export function endOfDhakaDay(now: Date): Date {
  return new Date(startOfDhakaDay(now).getTime() + DAY_MS);
}

/** Failed and stopped questions are free; one still being answered counts. */
export async function countQuestionsLeft(
  db: Pick<ReturnType<typeof getDatabase>, "select">,
  asker: Asker,
  now = new Date(),
): Promise<number> {
  const [row] = await db
    .select({ used: count() })
    .from(conversationTurnOperation)
    .where(
      and(
        eq(conversationTurnOperation.askerId, asker.id),
        gte(conversationTurnOperation.startedAt, startOfDhakaDay(now)),
        or(
          eq(conversationTurnOperation.state, "succeeded"),
          and(
            eq(conversationTurnOperation.state, "running"),
            gte(
              conversationTurnOperation.startedAt,
              new Date(now.getTime() - APE_REQUEST_TIMEOUT_MS),
            ),
          ),
        ),
      ),
    );

  return Math.max(0, asker.dailyLimit - (row?.used ?? 0));
}

/** Who the home page header is for. Undefined if it cannot be told. */
export async function describeAccount(
  headers: Headers,
): Promise<Omit<VisitorAccess, "questionsLeft"> | undefined> {
  try {
    const { user } = await identifyAsker(headers, undefined);
    return {
      name: user?.name,
      signedIn: Boolean(user),
      canSignIn: !user && isGoogleSignInConfigured(),
      memberQuestionsPerDay: MEMBER_QUESTIONS_PER_DAY,
    };
  } catch {
    return undefined;
  }
}

export async function describeVisitor(
  db: Pick<ReturnType<typeof getDatabase>, "select">,
  asker: Asker,
): Promise<VisitorAccess> {
  return {
    name: asker.user?.name,
    signedIn: Boolean(asker.user),
    canSignIn: !asker.user && isGoogleSignInConfigured(),
    questionsLeft: await countQuestionsLeft(db, asker),
    memberQuestionsPerDay: MEMBER_QUESTIONS_PER_DAY,
  };
}
