import Image from "next/image";
import Link from "next/link";

import { getRequestLocale } from "@/lib/locale/get-request-locale";
import { LanguageSwitch } from "@/lib/locale/language-switch";

import { legalLanguage } from "./legal-language";

export async function LegalPage({ page }: { page: "privacy" | "terms" }) {
  const locale = await getRequestLocale();
  const copy = legalLanguage[locale];
  const { title, intro, sections } = copy[page];

  return (
    <div className="mx-auto max-w-[46rem] px-5 pt-5 pb-16">
      <header className="flex items-center justify-between gap-3">
        <Link
          href="/"
          aria-label={copy.home}
          className="flex items-center gap-2.5 text-[0.95rem] font-semibold tracking-tight"
        >
          <Image src="/brand/omniaskai-logo.png" alt="" width={36} height={36} className="size-9" />
          OmniAskAI
        </Link>
        <LanguageSwitch locale={locale} ariaLabel={copy.languageSwitchAria} />
      </header>
      <main id="main" tabIndex={-1} className="mt-10">
        <h1 className="text-3xl font-bold tracking-tight">{title}</h1>
        <p className="text-muted mt-2 text-[0.84rem]">{copy.updated}</p>
        <p className="mt-5 leading-relaxed">{intro}</p>
        {sections.map((section) => (
          <section key={section.heading} className="mt-8">
            <h2 className="text-lg font-semibold tracking-tight">{section.heading}</h2>
            <ul className="text-muted mt-2.5 list-disc space-y-2 pl-5 leading-relaxed">
              {section.points.map((point) => (
                <li key={point}>{point}</li>
              ))}
            </ul>
          </section>
        ))}
        <p className="mt-10 leading-relaxed">
          {copy.contactLead}{" "}
          <a href="https://junayedrahimin.com" className="text-brand font-medium underline">
            junayedrahimin.com
          </a>
        </p>
      </main>
    </div>
  );
}
