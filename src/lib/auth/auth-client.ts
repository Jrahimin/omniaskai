"use client";

import { createAuthClient } from "better-auth/react";

export const authClient = createAuthClient();

/** Google returns to this page. False when sign-in could not be started. */
export async function signInWithGoogle(): Promise<boolean> {
  const page = window.location.pathname;

  try {
    const { error } = await authClient.signIn.social({
      provider: "google",
      callbackURL: page,
      errorCallbackURL: page,
    });
    return !error;
  } catch {
    return false;
  }
}

export async function signOut(): Promise<void> {
  await authClient.signOut().catch(() => undefined);
  window.location.reload();
}
