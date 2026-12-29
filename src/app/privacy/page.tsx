import type { Metadata } from "next";

import { legalLanguage } from "@/features/legal/legal-language";
import { LegalPage } from "@/features/legal/legal-page";
import { getRequestLocale } from "@/lib/locale/get-request-locale";

export async function generateMetadata(): Promise<Metadata> {
  return { title: legalLanguage[await getRequestLocale()].privacy.title };
}

export default function PrivacyPage() {
  return <LegalPage page="privacy" />;
}
