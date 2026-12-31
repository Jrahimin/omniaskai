"use client";

import { useId, useState } from "react";

import type { VisitorAccess } from "@/features/conversations/conversation";
import { GoogleIcon } from "@/features/conversations/conversation-icons";
import type { ConversationCopy } from "@/features/conversations/conversation-language";
import { signInWithGoogle, signOut } from "@/lib/auth/auth-client";

export type Account = Pick<VisitorAccess, "signedIn" | "name" | "canSignIn">;

type AccountMenuProps = {
  account: Account;
  copy: ConversationCopy;
  /** Styles the signed-in initial to match where it sits. */
  buttonClassName: string;
};

/** "Sign in with Google" in a page header, or the signed-in visitor's menu. */
export function AccountMenu({
  account,
  copy,
  buttonClassName,
}: AccountMenuProps) {
  const menuId = useId();
  const [failed, setFailed] = useState(false);

  if (account.signedIn) {
    return (
      <>
        <button
          type="button"
          popoverTarget={menuId}
          aria-label={copy.accountMenu}
          className={`inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-[0.8rem] font-semibold ${buttonClassName}`}
        >
          {account.name?.trim().charAt(0).toUpperCase()}
        </button>
        <div
          id={menuId}
          popover="auto"
          className="text-foreground fixed inset-auto top-16 right-3 m-0 w-[min(16rem,calc(100vw-1.5rem))] rounded-2xl border border-[#dfe4ef] bg-white p-4 text-left text-[0.84rem] shadow-xl"
        >
          <p className="truncate font-semibold">{account.name}</p>
          <button
            type="button"
            onClick={() => void signOut()}
            className="text-muted hover:text-foreground mt-2 cursor-pointer underline"
          >
            {copy.signOut}
          </button>
        </div>
      </>
    );
  }

  if (!account.canSignIn) {
    return null;
  }

  return (
    <>
      <button
        type="button"
        onClick={async () => setFailed(!(await signInWithGoogle()))}
        aria-label={copy.signInWithGoogle}
        className="inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-full border border-[#c9cedb] bg-white px-3 text-[0.8rem] font-semibold whitespace-nowrap text-[#1f1f1f] hover:bg-[#f6f7fb]"
      >
        <GoogleIcon className="size-4" />
        <span className="sm:hidden">{copy.signIn}</span>
        <span className="hidden sm:inline">{copy.signInWithGoogle}</span>
      </button>
      {failed ? (
        <p
          role="alert"
          className="text-foreground fixed top-16 right-3 z-50 max-w-[16rem] rounded-xl border border-[#dfe4ef] bg-white px-3 py-2 text-[0.78rem] shadow-lg"
        >
          {copy.signInFailed}
        </p>
      ) : null}
    </>
  );
}
