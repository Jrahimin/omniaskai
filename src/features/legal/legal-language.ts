import type { Locale } from "@/lib/locale/locale";

export type LegalDocument = {
  title: string;
  intro: string;
  sections: { heading: string; points: string[] }[];
};

type LegalCopy = {
  updated: string;
  home: string;
  contactLead: string;
  languageSwitchAria: string;
  privacy: LegalDocument;
  terms: LegalDocument;
};

// Keep these in step with what the app really stores and sends.
export const legalLanguage: Record<Locale, LegalCopy> = {
  en: {
    updated: "Last updated: 30 December 2026",
    home: "Back to OmniAskAI",
    contactLead: "Questions, or a request about your data? Contact the operator:",
    languageSwitchAria: "Language",
    privacy: {
      title: "Privacy",
      intro:
        "OmniAskAI answers questions from selected documents. This page says what we keep, why, and who else handles it.",
      sections: [
        {
          heading: "What we keep",
          points: [
            "Your questions and the answers. We may read them to fix problems and improve answers. They are not deleted automatically.",
            "Your ratings, if you mark an answer helpful or not helpful.",
            "If you sign in: your name, email address and profile picture link from Google, sign-in records from Google, and the address and browser type of the device you signed in on. We never see your Google password, and we do not ask for access to your email, files or contacts.",
            "How many questions you asked today, to apply the daily limit. While you are signed in, your questions are linked to your account.",
            "Ordinary server logs, which include internet addresses. They are kept for about two weeks.",
          ],
        },
        {
          heading: "Please do not send",
          points: [
            "Do not type your TIN, national ID, bank details, passwords or other private information. You do not need them to ask a question.",
          ],
        },
        {
          heading: "Who else handles it",
          points: [
            "OpenAI and Cohere process your question, and parts of the conversation, to find passages and write the answer.",
            "Google handles sign-in, if you choose it. Cloudflare protects and delivers the website.",
            "These companies may process data outside Bangladesh. We do not sell your data or show advertising.",
          ],
        },
        {
          heading: "In your browser",
          points: [
            "Cookies remember your language, your daily question count and your sign-in. The question-count cookie ends at midnight, Bangladesh time. A sign-in lasts up to 30 days.",
            "Your visible chat is kept in this browser tab only. Closing the tab clears it from your browser, but not the copy described above.",
            "We use no advertising or tracking cookies.",
          ],
        },
        {
          heading: "Your choices",
          points: [
            "You can ask a limited number of questions without signing in, and sign out at any time.",
            "You can ask us to show you or delete your account and the questions linked to it. Questions asked without signing in are not linked to a name, so we may be unable to find them.",
          ],
        },
      ],
    },
    terms: {
      title: "Terms of use",
      intro: "By using OmniAskAI, you agree to these terms.",
      sections: [
        {
          heading: "Information, not professional advice",
          points: [
            "Answers are written by AI from selected documents. They can be wrong, incomplete or out of date.",
            "OmniAskAI is not a government service, a law firm or a tax adviser. Check the source, and ask a qualified professional before you file a return, pay tax or make a business or legal decision.",
          ],
        },
        {
          heading: "Fair use",
          points: [
            "The service is free. Daily question limits apply and may change.",
            "Do not try to get around the limits, send automated questions, disrupt the service, or use it for anything unlawful.",
            "We may block access that harms the service or other people.",
          ],
        },
        {
          heading: "Your questions and our content",
          points: [
            "Your questions stay yours. You allow us to process and store them as described on the Privacy page.",
            "Laws and official documents belong to their publishers. You may use the answers you receive, at your own responsibility.",
          ],
        },
        {
          heading: "Availability",
          points: [
            "The service may change, stop or be unavailable at any time.",
            "As far as the law allows, we are not responsible for losses caused by relying on an answer or by the service being unavailable.",
          ],
        },
        {
          heading: "Changes and law",
          points: [
            "We may update these terms. The date above shows the latest version.",
            "The laws of Bangladesh apply.",
          ],
        },
      ],
    },
  },
  bn: {
    updated: "সর্বশেষ হালনাগাদ: ৩০ ডিসেম্বর ২০২৬",
    home: "OmniAskAI-তে ফিরে যান",
    contactLead: "কোনো প্রশ্ন, বা আপনার তথ্য নিয়ে অনুরোধ আছে? পরিচালকের সঙ্গে যোগাযোগ করুন:",
    languageSwitchAria: "ভাষা",
    privacy: {
      title: "গোপনীয়তা নীতি",
      intro:
        "OmniAskAI নির্বাচিত দলিল থেকে প্রশ্নের উত্তর দেয়। আমরা কী তথ্য রাখি, কেন রাখি এবং আর কারা তা ব্যবহার করে, এই পাতায় তা বলা আছে।",
      sections: [
        {
          heading: "আমরা যা রাখি",
          points: [
            "আপনার প্রশ্ন ও উত্তর। সমস্যা ঠিক করতে ও উত্তরের মান বাড়াতে আমরা এগুলো পড়তে পারি। এগুলো নিজে থেকে মুছে যায় না।",
            "কোনো উত্তর কাজে লেগেছে বা লাগেনি জানালে, আপনার সেই মতামত।",
            "সাইন ইন করলে: Google থেকে পাওয়া আপনার নাম, ইমেইল ঠিকানা, প্রোফাইল ছবির লিংক ও সাইন ইনের রেকর্ড, এবং যে ডিভাইস থেকে সাইন ইন করেছেন তার ইন্টারনেট ঠিকানা ও ব্রাউজারের ধরন। আমরা কখনও আপনার Google পাসওয়ার্ড দেখি না। আপনার ইমেইল, ফাইল বা কন্টাক্ট দেখার অনুমতিও চাই না।",
            "দৈনিক সীমা মানতে, আজ আপনি কতটি প্রশ্ন করেছেন। সাইন ইন করা থাকলে প্রশ্নগুলো আপনার অ্যাকাউন্টের সঙ্গে যুক্ত থাকে।",
            "সার্ভারের সাধারণ লগ, যাতে ইন্টারনেট ঠিকানা থাকে। এগুলো প্রায় দুই সপ্তাহ রাখা হয়।",
          ],
        },
        {
          heading: "যা লিখবেন না",
          points: [
            "টিআইএন, জাতীয় পরিচয়পত্রের নম্বর, ব্যাংকের তথ্য, পাসওয়ার্ড বা অন্য ব্যক্তিগত তথ্য লিখবেন না। প্রশ্ন করতে এগুলোর দরকার নেই।",
          ],
        },
        {
          heading: "আর কারা এই তথ্য ব্যবহার করে",
          points: [
            "প্রাসঙ্গিক অংশ খুঁজতে ও উত্তর লিখতে OpenAI ও Cohere আপনার প্রশ্ন এবং আলোচনার কিছু অংশ ব্যবহার করে।",
            "আপনি চাইলে সাইন ইনের কাজটি Google করে। Cloudflare ওয়েবসাইটকে সুরক্ষা দেয় ও আপনার কাছে পৌঁছে দেয়।",
            "এই প্রতিষ্ঠানগুলো বাংলাদেশের বাইরে তথ্য ব্যবহার করতে পারে। আমরা আপনার তথ্য বিক্রি করি না, বিজ্ঞাপনও দেখাই না।",
          ],
        },
        {
          heading: "আপনার ব্রাউজারে",
          points: [
            "আপনার ভাষা, দৈনিক প্রশ্নের হিসাব ও সাইন ইন মনে রাখতে কুকি ব্যবহার করা হয়। প্রশ্নের হিসাবের কুকি বাংলাদেশ সময় রাত ১২টায় শেষ হয়। সাইন ইন সর্বোচ্চ ৩০ দিন থাকে।",
            "পর্দায় দেখা আলোচনা শুধু এই ব্রাউজার ট্যাবে থাকে। ট্যাব বন্ধ করলে তা ব্রাউজার থেকে মুছে যায়, তবে ওপরে বলা আমাদের কপিটি থাকে।",
            "আমরা বিজ্ঞাপন বা অনুসরণের জন্য কোনো কুকি ব্যবহার করি না।",
          ],
        },
        {
          heading: "আপনার সুযোগ",
          points: [
            "সাইন ইন না করেও সীমিত সংখ্যক প্রশ্ন করা যায়। যেকোনো সময় সাইন আউট করা যায়।",
            "আপনার অ্যাকাউন্ট ও তার সঙ্গে যুক্ত প্রশ্ন দেখতে বা মুছে ফেলতে আমাদের অনুরোধ করতে পারেন। সাইন ইন ছাড়া করা প্রশ্নের সঙ্গে কোনো নাম থাকে না, তাই সেগুলো খুঁজে পাওয়া সম্ভব নাও হতে পারে।",
          ],
        },
      ],
    },
    terms: {
      title: "ব্যবহারের শর্ত",
      intro: "OmniAskAI ব্যবহার করলে আপনি এই শর্তগুলোতে সম্মত হচ্ছেন।",
      sections: [
        {
          heading: "তথ্য, পেশাদার পরামর্শ নয়",
          points: [
            "নির্বাচিত দলিল থেকে AI উত্তর লেখে। উত্তর ভুল, অসম্পূর্ণ বা পুরোনো হতে পারে।",
            "OmniAskAI কোনো সরকারি সেবা, আইনি প্রতিষ্ঠান বা কর পরামর্শক নয়। রিটার্ন দাখিল, কর পরিশোধ কিংবা ব্যবসা বা আইন বিষয়ে সিদ্ধান্তের আগে উৎস মিলিয়ে নিন এবং যোগ্য পেশাজীবীর পরামর্শ নিন।",
          ],
        },
        {
          heading: "ন্যায্য ব্যবহার",
          points: [
            "এই সেবা বিনামূল্যে। প্রতিদিন প্রশ্নের একটি সীমা আছে, যা বদলাতে পারে।",
            "সীমা এড়ানোর চেষ্টা, স্বয়ংক্রিয়ভাবে প্রশ্ন পাঠানো, সেবায় বাধা দেওয়া বা বেআইনি কাজে ব্যবহার করা যাবে না।",
            "সেবা বা অন্য কারও ক্ষতি হলে আমরা ব্যবহার বন্ধ করে দিতে পারি।",
          ],
        },
        {
          heading: "আপনার প্রশ্ন ও আমাদের বিষয়বস্তু",
          points: [
            "আপনার প্রশ্ন আপনারই থাকে। গোপনীয়তা নীতিতে যেভাবে বলা আছে, সেভাবে তা ব্যবহার ও সংরক্ষণের অনুমতি আপনি আমাদের দিচ্ছেন।",
            "আইন ও সরকারি দলিলের মালিক তাদের প্রকাশক। পাওয়া উত্তর আপনি নিজের দায়িত্বে ব্যবহার করতে পারেন।",
          ],
        },
        {
          heading: "সেবা চালু থাকা",
          points: [
            "এই সেবা যেকোনো সময় বদলাতে, বন্ধ হতে বা সাময়িকভাবে অচল থাকতে পারে।",
            "আইন যতটা অনুমতি দেয়, কোনো উত্তরের ওপর নির্ভর করা বা সেবা বন্ধ থাকার কারণে হওয়া ক্ষতির দায় আমরা নিই না।",
          ],
        },
        {
          heading: "পরিবর্তন ও আইন",
          points: [
            "আমরা এই শর্ত হালনাগাদ করতে পারি। ওপরের তারিখটি সর্বশেষ সংস্করণের।",
            "বাংলাদেশের আইন প্রযোজ্য হবে।",
          ],
        },
      ],
    },
  },
};
