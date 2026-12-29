import {
  emptyWorkspaceSession,
  type WorkspaceSessionState,
} from "./conversation-session-reducer";

// Kept in the tab only, so closing it clears the chat. Raise the version when
// the saved shape changes; an older chat is then left out instead of misread.
const keyFor = (topicSlug: string) => `omniaskai:chat:v1:${topicSlug}`;

export function loadSession(topicSlug: string): WorkspaceSessionState | undefined {
  try {
    const saved = window.sessionStorage.getItem(keyFor(topicSlug));
    return saved ? (JSON.parse(saved) as WorkspaceSessionState) : undefined;
  } catch {
    return undefined;
  }
}

export function saveSession(topicSlug: string, session: WorkspaceSessionState) {
  // The untouched first state must not replace a chat that is about to load.
  if (session === emptyWorkspaceSession) {
    return;
  }

  try {
    window.sessionStorage.setItem(keyFor(topicSlug), JSON.stringify(session));
  } catch {
    // Storage is full or turned off; the chat still works until a reload.
  }
}
