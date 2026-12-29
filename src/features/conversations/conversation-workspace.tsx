import type { TopicPresentation } from "@/features/topics/topic-presentation";
import type { Locale } from "@/lib/locale/locale";

import type { TopicWorkspace, VisitorAccess } from "./conversation";
import type {
  ConversationCopy,
  TopicIdentityCopy,
} from "./conversation-language";
import { ConversationWorkspaceIsland } from "./conversation-workspace-island";

type ConversationWorkspaceProps = {
  locale: Locale;
  copy: ConversationCopy;
  identity: TopicIdentityCopy;
  presentation: TopicPresentation;
  workspace: TopicWorkspace;
  conversationEnabled?: boolean;
  visitor?: VisitorAccess;
  signInFailed?: boolean;
};

export function ConversationWorkspace({
  locale,
  copy,
  identity,
  presentation,
  workspace,
  conversationEnabled = true,
  visitor,
  signInFailed,
}: ConversationWorkspaceProps) {
  return (
    <ConversationWorkspaceIsland
      locale={locale}
      copy={copy}
      identity={identity}
      presentation={presentation}
      workspace={workspace}
      conversationEnabled={conversationEnabled}
      visitor={visitor}
      signInFailed={signInFailed}
    />
  );
}
