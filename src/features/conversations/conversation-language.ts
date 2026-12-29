import type { Locale } from "@/lib/locale/locale";

import type { AnswerStep } from "./conversation";

export type TopicIdentityCopy = {
  title: string;
  subtitle: string;
  badge?: string;
  sourceDescription: string;
  knowledgeReviewDateLabel?: string;
  composerPlaceholder: string;
  artworkAlt: string;
  aboutBody: string;
};

export type WorkspaceGuideStep = {
  title: string;
  body: string;
};

export type WorkspaceGuideCopy = {
  shortHint: string;
  openLabel: string;
  title: string;
  intro: string;
  exampleHeading: string;
  steps: WorkspaceGuideStep[];
};

export type WorkspaceGuide = WorkspaceGuideCopy & {
  exampleQuestions: string[];
};

export type ConversationCopy = {
  languageSwitchAria: string;
  newConversation: string;
  searchConversations: string;
  searchLabel: string;
  today: string;
  previous7Days: string;
  sessionNote: string;
  collapseSidebar: string;
  expandSidebar: string;
  openHistory: string;
  closeHistory: string;
  topicsCrumb: string;
  aboutThisTopic: string;
  basedOnEvidence: string;
  sources: string;
  inThisAnswer: string;
  conversationSources: string;
  sourceCountOne: string;
  referenceCountOne: string;
  referencesCount: string;
  evidenceCounts: string;
  referencedIn: string;
  evidenceNote: string;
  quickAnswer: string;
  viewSource: string;
    wasThisHelpful: string;
  helpful: string;
  notHelpful: string;
  helpfulError: string;
  helpfulUnavailable: string;
  copyAnswer: string;
  copied: string;
  emptyTitle: string;
  emptyBody: string;
  taxOpeningTitle: string;
  taxOpeningBody: string;
  starterHint: string;
  coverageTitle: string;
  coverageNote: string;
  answerSteps: Record<AnswerStep, string>;
  elapsedSeconds: string;
  answerReady: string;
  share: string;
  pageLabel: string;
  sourceRetired: string;
  taxDisclaimer: string;
  stop: string;
  errorTitle: string;
  errorBody: string;
  retryableErrorBody: string;
  limitTitle: string;
  limitBody: string;
  guestLimitTitle: string;
  guestLimitBody: string;
  dayLimitTitle: string;
  dayLimitBody: string;
  dayReadyTitle: string;
  dayReadyBody: string;
  sendQuestion: string;
  questionsLeft: string;
  questionLeftOne: string;
  signInForMore: string;
  continueWithGoogle: string;
  signInAgreement: string;
  termsLink: string;
  privacyLink: string;
  signInFailed: string;
  signOut: string;
  signIn: string;
  signInBenefit: string;
  accountMenu: string;
  tryAgain: string;
  closeSources: string;
  citationLabel: string;
  excerptUnclear: string;
  sourceFallbackTitle: string;
  send: string;
  disclaimer: string;
  you: string;
  close: string;
  startersLabel: string;
  noMatchingConversations: string;
  noSourcesInAnswer: string;
  noSourcesInConversation: string;
  sourcesCount: string;
  catalogUnavailableTitle: string;
  catalogUnavailableBody: string;
  reviewedOn: string;
  guide: WorkspaceGuideCopy;
};

export const conversationLanguage: Record<Locale, ConversationCopy> = {
  en: {
    languageSwitchAria: "Language",
    newConversation: "New conversation",
    searchConversations: "Search conversations…",
    searchLabel: "Search conversations",
    today: "Today",
    previous7Days: "Previous 7 days",
    sessionNote: "Temporary conversation. Closing this tab starts fresh.",
    collapseSidebar: "Collapse sidebar",
    expandSidebar: "Expand sidebar",
    openHistory: "Open conversations",
    closeHistory: "Close conversations",
    topicsCrumb: "Topics",
    aboutThisTopic: "Explore this space",
    basedOnEvidence: "Based on {sources} · {references}",
    sources: "Sources",
    inThisAnswer: "In this answer",
    conversationSources: "Conversation sources",
    sourceCountOne: "{n} source",
    referenceCountOne: "{n} reference",
    referencesCount: "{n} references",
    evidenceCounts: "{sources} · {references}",
    referencedIn: "Referenced in",
    evidenceNote:
      "Sources are selected automatically to support this answer.",
    quickAnswer: "Quick answer",
    viewSource: "View source",
    wasThisHelpful: "Was this helpful?",
    helpful: "Helpful",
    notHelpful: "Not helpful",
    helpfulError: "Could not save that rating. Try again.",
    helpfulUnavailable: "Feedback is not available for this answer.",
    copyAnswer: "Copy",
    copied: "Copied",
    emptyTitle: "Ask about this topic",
    emptyBody:
      "Start with a question below. The answer stays next to the sources you can open.",
    taxOpeningTitle: "Understand the rule. See the source.",
    taxOpeningBody:
      "Ask about Bangladesh income tax in your own words. Get a clear explanation, then open the passage behind a cited claim.",
    starterHint: "Tap one to ask it, or write your own below.",
    coverageTitle: "What this topic covers",
    coverageNote:
      "The review date is when this material was checked for OmniAskAI. It is not the year a rule applies. If the sources do not cover a year or a document, the answer should say so.",
    answerSteps: {
      understanding: "Understanding your question",
      searching: "Finding the right passages",
      writing: "Writing the answer",
      checking: "Checking it against the sources",
    },
    elapsedSeconds: "{n}s",
    answerReady: "Your answer is ready.",
    share: "Share",
    pageLabel: "Page\u00a0{n}",
    sourceRetired: "This document is no longer current",
    taxDisclaimer:
      "Not professional tax advice. Check the source before filing.",
    stop: "Stop",
    errorTitle: "This answer could not be shown",
    errorBody:
      "Something went wrong while preparing this reply. Start a new conversation, then ask again.",
    retryableErrorBody:
      "Something went wrong before the answer arrived. Try again, or start a new conversation.",
    limitTitle: "You have reached the hourly question limit",
    limitBody: "Please wait up to an hour, then try again. Your chat is still here.",
    guestLimitTitle: "You have used today's free questions",
    guestLimitBody:
      "Sign in to get {n} questions a day, free. Your chat and this question will still be here.",
    dayLimitTitle: "You have used today's questions",
    dayLimitBody:
      "You can ask again after midnight, Bangladesh time. Keep this tab open to keep your chat.",
    dayReadyTitle: "You can continue now",
    dayReadyBody: "Your question is ready to send.",
    sendQuestion: "Send my question",
    questionsLeft: "{n} questions left today",
    questionLeftOne: "{n} question left today",
    signInForMore: "Sign in for more",
    continueWithGoogle: "Continue with Google",
    signInAgreement: "By continuing, you agree to our",
    termsLink: "Terms",
    privacyLink: "Privacy",
    signInFailed: "Google sign-in was not completed. You can try again.",
    signOut: "Sign out",
    signIn: "Sign in",
    signInBenefit: "Sign in to get {n} questions a day, free.",
    accountMenu: "Your account",
    tryAgain: "Try again",
    closeSources: "Close sources",
    citationLabel: "Source {n}: {title}",
    excerptUnclear:
      "This passage could not be displayed clearly.",
    sourceFallbackTitle: "Source document",
    send: "Send",
    disclaimer:
      "OmniAskAI can make mistakes. Please verify important information.",
    you: "You",
    close: "Close",
    startersLabel: "Try asking",
    noMatchingConversations: "No conversations match that search.",
    noSourcesInAnswer: "This answer does not cite a source yet.",
    noSourcesInConversation:
      "Your sources will appear here after your first answer.",
    sourcesCount: "{n} sources",
    catalogUnavailableTitle: "This knowledge space is unavailable",
    catalogUnavailableBody:
      "The topic catalog could not be loaded. Please try again shortly.",
    reviewedOn: "Editorial review {date}",
    guide: {
      shortHint:
        "Ask naturally → read the answer → check the sources → keep exploring",
      openLabel: "How to use this topic",
      title: "How to use this topic",
      intro:
        "This is a curated knowledge space, not a generic chat. Ask in your own words, then read the answer and open a source whenever you want to check.",
      exampleHeading: "Try asking",
      steps: [
        {
          title: "Ask naturally",
          body: "Write your question in Bangla, English or Banglish.",
        },
        {
          title: "Read the answer",
          body: "Important information is organized for easy reading.",
        },
        {
          title: "Check the sources",
          body: "Open citations whenever you want to verify or understand more.",
        },
        {
          title: "Keep exploring",
          body: "Ask your next question in this conversation.",
        },
      ],
    },
  },
  bn: {
    languageSwitchAria: "ভাষা",
    newConversation: "নতুন আলোচনা",
    searchConversations: "আলোচনা খুঁজুন…",
    searchLabel: "আলোচনা খুঁজুন",
    today: "আজ",
    previous7Days: "গত ৭ দিন",
    sessionNote: "অস্থায়ী আলোচনা। এই ট্যাব বন্ধ করলে নতুন করে শুরু হয়।",
    collapseSidebar: "সাইডবার গুটিয়ে নিন",
    expandSidebar: "সাইডবার খুলুন",
    openHistory: "আলোচনা খুলুন",
    closeHistory: "আলোচনা বন্ধ করুন",
    topicsCrumb: "বিষয়",
    aboutThisTopic: "জ্ঞান-পরিসর দেখুন",
    basedOnEvidence: "{sources} · {references} ভিত্তিতে",
    sources: "উৎস",
    inThisAnswer: "এই উত্তরের উৎস",
    conversationSources: "আলোচনার উৎস",
    sourceCountOne: "{n}টি উৎস",
    referenceCountOne: "{n}টি রেফারেন্স",
    referencesCount: "{n}টি রেফারেন্স",
    evidenceCounts: "{sources} · {references}",
    referencedIn: "রেফারেন্স",
    evidenceNote: "উত্তরকে সমর্থন করতে উৎস স্বয়ংক্রিয়ভাবে বেছে নেওয়া হয়।",
    quickAnswer: "সংক্ষিপ্ত উত্তর",
    viewSource: "উৎস দেখুন",
    wasThisHelpful: "এটি কি কাজে লেগেছে?",
    helpful: "কাজে লেগেছে",
    notHelpful: "কাজে লাগেনি",
    helpfulError: "রেটিং সংরক্ষণ করা যায়নি। আবার চেষ্টা করুন।",
    helpfulUnavailable: "এই উত্তরে মতামত দেওয়া যাচ্ছে না।",
    copyAnswer: "কপি",
    copied: "কপি হয়েছে",
    emptyTitle: "এই বিষয়ে জিজ্ঞাসা করুন",
    emptyBody:
      "নিচের একটি প্রশ্ন দিয়ে শুরু করুন। উত্তরের পাশে খোলা যায় এমন উৎস থাকবে।",
    taxOpeningTitle: "নিয়ম বুঝুন। উৎস নিজেই দেখুন।",
    taxOpeningBody:
      "বাংলাদেশের আয়কর নিয়ে নিজের ভাষায় জিজ্ঞাসা করুন। সহজ উত্তর পড়ুন, তারপর উদ্ধৃত দাবির পেছনের অংশ খুলে দেখুন।",
    starterHint: "একটিতে চাপলেই প্রশ্নটি যাবে, অথবা নিচে নিজেরটি লিখুন।",
    coverageTitle: "এই বিষয় কী কভার করে",
    coverageNote:
      "পর্যালোচনার তারিখ মানে উপাদান কবে দেখা হয়েছে। সেটা নিয়ম যে বছরে প্রযোজ্য, সেটা নয়। উৎসে কোনো বছর বা দলিল না থাকলে উত্তরে সেটা বলা উচিত।",
    answerSteps: {
      understanding: "আপনার প্রশ্ন বোঝা হচ্ছে",
      searching: "সঠিক অংশ খোঁজা হচ্ছে",
      writing: "উত্তর লেখা হচ্ছে",
      checking: "উৎসের সঙ্গে মিলিয়ে দেখা হচ্ছে",
    },
    elapsedSeconds: "{n} সে.",
    answerReady: "আপনার উত্তর তৈরি।",
    share: "শেয়ার",
    pageLabel: "পৃষ্ঠা\u00a0{n}",
    sourceRetired: "এই দলিলটি এখন আর কার্যকর নয়",
    taxDisclaimer:
      "পেশাদার কর পরামর্শ নয়। রিটার্ন দেওয়ার আগে উৎস মিলিয়ে নিন।",
    stop: "থামান",
    errorTitle: "এই উত্তর দেখানো যায়নি",
    errorBody:
      "উত্তর তৈরি করতে গিয়ে সমস্যা হয়েছে। নতুন আলোচনা শুরু করে আবার জিজ্ঞাসা করুন।",
    retryableErrorBody:
      "উত্তর আসার আগে সমস্যা হয়েছে। আবার চেষ্টা করুন, অথবা নতুন আলোচনা শুরু করুন।",
    limitTitle: "এই ঘণ্টার প্রশ্নের সীমা শেষ হয়েছে",
    limitBody:
      "সর্বোচ্চ এক ঘণ্টা পর আবার চেষ্টা করুন। আপনার আলোচনা এখানেই থাকবে।",
    guestLimitTitle: "আজকের বিনামূল্যের প্রশ্ন শেষ হয়েছে",
    guestLimitBody:
      "সাইন ইন করলে প্রতিদিন {n}টি প্রশ্ন বিনামূল্যে করতে পারবেন। আপনার আলোচনা ও এই প্রশ্নটি এখানেই থাকবে।",
    dayLimitTitle: "আজকের প্রশ্ন শেষ হয়েছে",
    dayLimitBody:
      "বাংলাদেশ সময় রাত ১২টার পর আবার প্রশ্ন করতে পারবেন। আলোচনা রাখতে এই ট্যাবটি খোলা রাখুন।",
    dayReadyTitle: "এখন আবার প্রশ্ন করতে পারবেন",
    dayReadyBody: "আপনার প্রশ্নটি পাঠানোর জন্য তৈরি।",
    sendQuestion: "প্রশ্নটি পাঠান",
    questionsLeft: "আজ আর {n}টি প্রশ্ন করা যাবে",
    questionLeftOne: "আজ আর {n}টি প্রশ্ন করা যাবে",
    signInForMore: "আরও প্রশ্নের জন্য সাইন ইন করুন",
    continueWithGoogle: "Google দিয়ে সাইন ইন করুন",
    signInAgreement: "এগিয়ে গেলে আপনি আমাদের শর্ত ও নীতিতে সম্মত হচ্ছেন:",
    termsLink: "ব্যবহারের শর্ত",
    privacyLink: "গোপনীয়তা নীতি",
    signInFailed: "Google সাইন ইন সম্পন্ন হয়নি। আবার চেষ্টা করতে পারেন।",
    signOut: "সাইন আউট",
    signIn: "সাইন ইন",
    signInBenefit: "সাইন ইন করলে প্রতিদিন {n}টি প্রশ্ন করতে পারবেন, বিনামূল্যে।",
    accountMenu: "আপনার অ্যাকাউন্ট",
    tryAgain: "আবার চেষ্টা করুন",
    closeSources: "উৎস বন্ধ করুন",
    citationLabel: "উৎস {n}: {title}",
    excerptUnclear: "এই অংশটি স্পষ্ট দেখানো যায়নি।",
    sourceFallbackTitle: "উৎসের দলিল",
    send: "পাঠান",
    disclaimer:
      "OmniAskAI ভুল করতে পারে। গুরুত্বপূর্ণ তথ্য নিজে যাচাই করুন।",
    you: "আপনি",
    close: "বন্ধ",
    startersLabel: "জিজ্ঞাসা করে দেখুন",
    noMatchingConversations: "এই খোঁজার সাথে কোনো আলোচনা মেলেনি।",
    noSourcesInAnswer: "এই উত্তরে এখনও কোনো উৎস নেই।",
    noSourcesInConversation: "প্রথম উত্তরের পর উৎস এখানে দেখা যাবে।",
    sourcesCount: "{n}টি উৎস",
    catalogUnavailableTitle: "এই জ্ঞান-পরিসর এখন খোলা যাচ্ছে না",
    catalogUnavailableBody:
      "বিষয়ের তথ্য এখন লোড করা যায়নি। একটু পরে আবার চেষ্টা করুন।",
    reviewedOn: "সম্পাদকীয় পর্যালোচনা {date}",
    guide: {
      shortHint:
        "স্বাভাবিকভাবে জিজ্ঞাসা করুন → উত্তর পড়ুন → উৎস দেখুন → ঘুরে দেখতে থাকুন",
      openLabel: "এই বিষয় কীভাবে ব্যবহার করবেন",
      title: "এই বিষয় কীভাবে ব্যবহার করবেন",
      intro:
        "এটি সাধারণ চ্যাট নয় — কিউরেটেড জ্ঞান-পরিসর। নিজের ভাষায় জিজ্ঞাসা করুন, উত্তর পড়ুন, আর যাচাই করতে চাইলে উৎস খুলুন।",
      exampleHeading: "জিজ্ঞাসা করে দেখুন",
      steps: [
        {
          title: "স্বাভাবিকভাবে জিজ্ঞাসা করুন",
          body: "বাংলা, ইংরেজি বা বাংলিশে আপনার প্রশ্ন লিখুন।",
        },
        {
          title: "উত্তর পড়ুন",
          body: "গুরুত্বপূর্ণ তথ্য সহজে পড়ার মতো করে সাজানো থাকে।",
        },
        {
          title: "উৎস দেখুন",
          body: "যাচাই বা আরও বুঝতে চাইলে উদ্ধৃতি খুলুন।",
        },
        {
          title: "ঘুরে দেখতে থাকুন",
          body: "এই আলোচনায় আপনার পরের প্রশ্ন করুন।",
        },
      ],
    },
  },
};
