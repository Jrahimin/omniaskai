"use client";

import Link from "next/link";
import { useId, useState } from "react";

import type { VisitorAccess } from "@/features/conversations/conversation";
import { formatLocalizedCount } from "@/features/conversations/conversation-guide";
import { GoogleIcon } from "@/features/conversations/conversation-icons";
import type { ConversationCopy } from "@/features/conversations/conversation-language";
import { signInWithGoogle, signOut } from "@/lib/auth/auth-client";
import type { Locale } from "@/lib/locale/locale";

export type Account = Pick<
  VisitorAccess,
  "signedIn" | "name" | "canSignIn" | "memberQuestionsPerDay"
>;

type AccountMenuProps = {
  account: Account;
  locale: Locale;
  copy: ConversationCopy;
  /** Styles the header button to match where it sits. */
  buttonClassName: string;
};

/** The sign-in button in a page header, or the signed-in visitor's menu. */
export function AccountMenu({
  account,
  locale,
  copy,
  buttonClassName,
}: AccountMenuProps) {
  const menuId = useId();
  const [failed, setFailed] = useState(false);

  if (!account.signedIn && !account.canSignIn) {
    return null;
  }

  return (
    <>
      <button
        type="button"
        popoverTarget={menuId}
        aria-label={account.signedIn ? copy.accountMenu : undefined}
        className={`inline-flex h-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-[0.8rem] font-semibold whitespace-nowrap ${account.signedIn ? "w-8" : "px-3"} ${buttonClassName}`}
      >
        {account.signedIn
          ? (account.name?.trim().charAt(0).toUpperCase() ?? "")
          : copy.signIn}
      </button>
      <div
        id={menuId}
        popover="auto"
        className="text-foreground fixed inset-auto top-16 right-3 m-0 w-[min(18rem,calc(100vw-1.5rem))] rounded-2xl border border-[#dfe4ef] bg-white p-4 text-left text-[0.84rem] leading-relaxed shadow-xl"
      >
        {account.signedIn ? (
          <>
            <p className="truncate font-semibold">{account.name}</p>
            <button
              type="button"
              onClick={() => void signOut()}
              className="text-muted hover:text-foreground mt-2 cursor-pointer underline"
            >
              {copy.signOut}
            </button>
          </>
        ) : (
          <>
            <p className="text-muted">
              {copy.signInBenefit.replace(
                "{n}",
                formatLocalizedCount(account.memberQuestionsPerDay, locale),
              )}
            </p>
            <button
              type="button"
              onClick={async () => setFailed(!(await signInWithGoogle()))}
              className="workspace-google-button w-full justify-center"
            >
              <GoogleIcon className="size-4.5" />
              {copy.continueWithGoogle}
            </button>
            {failed ? (
              <p role="alert" className="mt-2 text-[0.78rem]">
                {copy.signInFailed}
              </p>
            ) : null}
            <p className="text-muted mt-2.5 text-[0.76rem]">
              {copy.signInAgreement}{" "}
              <Link href="/terms" target="_blank" className="underline">
                {copy.termsLink}
              </Link>
              {" · "}
              <Link href="/privacy" target="_blank" className="underline">
                {copy.privacyLink}
              </Link>
            </p>
          </>
        )}
      </div>
    </>
  );
}
