import type { Topic } from "@/features/topics/topic";
import type { Locale } from "@/lib/locale/locale";

import { getLandingCopy } from "./get-landing-copy";
import { LandingCoverage } from "./landing-coverage";
import { LandingFeatureRow } from "./landing-feature-row";
import { LandingFinalCta } from "./landing-final-cta";
import { LandingHero } from "./landing-hero";
import { LandingHowItWorks } from "./landing-how-it-works";
import { LandingTopicGrid } from "./landing-topic-grid";
import { SiteFooter } from "./site-footer";
import type { Account } from "@/features/account/account-menu";

import { SiteHeader } from "./site-header";

type LandingPageProps = {
  locale: Locale;
  account?: Account;
  topics: Topic[];
  unavailable?: boolean;
};

export function LandingPage({
  locale,
  account,
  topics,
  unavailable = false,
}: LandingPageProps) {
  const copy = getLandingCopy(locale);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "OmniAskAI",
    description: copy.meta.description,
    publisher: {
      "@type": "Organization",
      name: "OmniAskAI",
    },
  };

  return (
    <div className="landing-canvas">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <SiteHeader locale={locale} copy={copy} account={account} />
      <main id="main" tabIndex={-1} className="overflow-x-clip">
        <LandingHero copy={copy} />
        {unavailable ? (
          <section id="topics" className="relative pt-6 pb-8">
            <div className="landing-wide">
              <h2 className="text-foreground text-center text-[1.55rem] font-bold tracking-tight">
                {copy.topics.heading}
              </h2>
              <p className="text-muted mx-auto mt-8 max-w-lg text-center text-sm leading-relaxed">
                {copy.topics.unavailable}
              </p>
            </div>
          </section>
        ) : (
          <LandingTopicGrid locale={locale} copy={copy} topics={topics} />
        )}
        <LandingFeatureRow copy={copy} />
        <LandingHowItWorks copy={copy} />
        <LandingCoverage copy={copy} />
        <LandingFinalCta copy={copy} />
      </main>
      <SiteFooter copy={copy} />
    </div>
  );
}
