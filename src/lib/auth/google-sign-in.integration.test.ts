import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { createAdminAccount } from "@/features/admin/create-admin-account";
import {
  closePostgresForIntegrationTests,
  preparePostgresForIntegrationTests,
  resetProductTables,
} from "@/lib/db/postgres-test-database";
import { getAuth } from "./auth.server";

const ORIGIN = "http://localhost:3011";
const encode = (value: object) =>
  Buffer.from(JSON.stringify(value)).toString("base64url");

/** Walks through sign-in with Google's own replies faked. */
async function signInAs(email: string) {
  const start = await getAuth().handler(
    new Request(`${ORIGIN}/api/auth/sign-in/social`, {
      method: "POST",
      headers: { "Content-Type": "application/json", origin: ORIGIN },
      body: JSON.stringify({
        provider: "google",
        callbackURL: "/topics/income-tax",
        errorCallbackURL: "/topics/income-tax",
      }),
    }),
  );
  const google = new URL((await start.json()).url);
  expect(google.origin).toBe("https://accounts.google.com");
  expect(google.searchParams.get("redirect_uri")).toBe(
    `${ORIGIN}/api/auth/callback/google`,
  );
  expect(google.searchParams.get("scope")?.split(" ").sort()).toEqual([
    "email",
    "openid",
    "profile",
  ]);

  const now = Math.floor(Date.now() / 1000);
  const idToken = [
    encode({ alg: "RS256", typ: "JWT" }),
    encode({
      iss: "https://accounts.google.com",
      aud: "test-client",
      sub: `google-${email}`,
      email,
      email_verified: true,
      name: "Reader",
      nonce: google.searchParams.get("nonce") ?? undefined,
      iat: now,
      exp: now + 3600,
    }),
    "signature",
  ].join(".");
  vi.stubGlobal(
    "fetch",
    vi.fn(async () =>
      Response.json({ access_token: "token", id_token: idToken, expires_in: 3600, token_type: "Bearer" }),
    ),
  );

  const finish = await getAuth().handler(
    new Request(
      `${ORIGIN}/api/auth/callback/google?code=code&state=${google.searchParams.get("state")}`,
      { headers: { cookie: cookiesFrom(start) } },
    ),
  );

  return {
    location: finish.headers.get("location"),
    session: await getAuth().api.getSession({
      headers: new Headers({ cookie: cookiesFrom(finish) }),
    }),
  };
}

function cookiesFrom(response: Response) {
  return response.headers
    .getSetCookie()
    .map((cookie) => cookie.split(";")[0])
    .join("; ");
}

describe("Google sign-in", () => {
  beforeAll(async () => {
    process.env.GOOGLE_CLIENT_ID = "test-client";
    process.env.GOOGLE_CLIENT_SECRET = "test-secret";
    await preparePostgresForIntegrationTests();
  });
  beforeEach(resetProductTables);
  afterEach(() => vi.unstubAllGlobals());
  afterAll(closePostgresForIntegrationTests);

  it("creates an ordinary account and returns to the chat", async () => {
    const { location, session } = await signInAs("reader@example.com");

    expect(location).toBe("/topics/income-tax");
    expect(session?.user).toMatchObject({ email: "reader@example.com", role: "user" });
  });

  it("limits sign-in attempts per visitor, not for everyone together", async () => {
    const attempt = async (address: string) =>
      (
        await getAuth().handler(
          new Request(`${ORIGIN}/api/auth/sign-in/social`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              origin: ORIGIN,
              // What Cloudflare and nginx send: a chain, plus the real address.
              "x-forwarded-for": `${address}, 172.64.0.1`,
              "x-real-ip": address,
            },
            body: JSON.stringify({ provider: "google", callbackURL: "/" }),
          }),
        )
      ).status;

    const statuses = [];
    for (let i = 0; i < 6; i += 1) {
      statuses.push(await attempt("203.0.113.5"));
    }

    expect(statuses).toContain(429);
    expect(await attempt("203.0.113.6")).toBe(200);
  });

  it("never opens an admin account that has the same email", async () => {
    await createAdminAccount({ email: "ops@example.com", password: "correct-horse" });
    const { location, session } = await signInAs("ops@example.com");

    expect(location).toContain("/topics/income-tax?error=");
    expect(session).toBeNull();
  });
});
