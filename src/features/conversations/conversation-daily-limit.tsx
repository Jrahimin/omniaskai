import Link from "next/link";

import type { Locale } from "@/lib/locale/locale";

import type { VisitorAccess } from "./conversation";
import { formatLocalizedCount } from "./conversation-guide";
import { GoogleIcon } from "./conversation-icons";
import type { ConversationCopy } from "./conversation-language";

type ConversationDailyLimitProps = {
  locale: Locale;
  copy: ConversationCopy;
  visitor: VisitorAccess;
  onSignIn: () => void;
  /** Set only on the latest turn. */
  onRetry?: () => void;
};

/** Shown in place of an answer once today's questions are used up. */
export function ConversationDailyLimit({
  locale,
  copy,
  visitor,
  onSignIn,
  onRetry,
}: ConversationDailyLimitProps) {
  // The visitor signed in, or a new day began, since the question was refused.
  if (visitor.questionsLeft > 0) {
    return (
      <>
        <h2 className="mt-4 text-[1.02rem] font-semibold">{copy.dayReadyTitle}</h2>
        <p className="text-muted mt-1.5 text-[0.9rem] leading-relaxed">
          {copy.dayReadyBody}
        </p>
        {onRetry ? (
          <button type="button" onClick={onRetry} className="workspace-answer-retry">
            {copy.sendQuestion}
          </button>
        ) : null}
      </>
    );
  }

  return (
    <>
      <h2 className="mt-4 text-[1.02rem] font-semibold">
        {visitor.signedIn ? copy.dayLimitTitle : copy.guestLimitTitle}
      </h2>
      <p className="text-muted mt-1.5 text-[0.9rem] leading-relaxed">
        {visitor.canSignIn
          ? copy.guestLimitBody.replace(
              "{n}",
              formatLocalizedCount(visitor.memberQuestionsPerDay, locale),
            )
          : copy.dayLimitBody}
      </p>
      {visitor.canSignIn ? (
        <>
          <button type="button" onClick={onSignIn} className="workspace-google-button">
            <GoogleIcon className="size-4.5" />
            {copy.continueWithGoogle}
          </button>
          <p className="text-muted mt-2.5 text-[0.76rem] leading-relaxed">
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
      ) : null}
    </>
  );
}
