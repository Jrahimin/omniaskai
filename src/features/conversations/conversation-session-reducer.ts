import type {
  AnswerStep,
  AssistantTurn,
  Conversation,
  ConversationSource,
  ConversationTurn,
  ConversationTurnFinal,
  QuestionLimit,
} from "./conversation";
import { isAssistantTurn, isUserTurn, mergeConversationSources } from "./conversation";

export type WorkspaceSessionState = {
  conversations: Conversation[];
  sources: ConversationSource[];
  activeConversationId: string | null;
  continuationTokens: Record<string, string>;
  blockedConversationIds: Record<string, true>;
  operationId: string | null;
  inFlightAssistantId: string | null;
};

export const emptyWorkspaceSession: WorkspaceSessionState = {
  conversations: [],
  sources: [],
  activeConversationId: null,
  continuationTokens: {},
  blockedConversationIds: {},
  operationId: null,
  inFlightAssistantId: null,
};

export type WorkspaceSessionAction =
  | {
      type: "submit";
      operationId: string;
      conversationId: string;
      title: string;
      happenedAtLabel: string;
      userTurn: ConversationTurn;
      pendingTurn: AssistantTurn;
    }
  | { type: "conversation"; operationId: string; continuationToken: string }
  | { type: "progress"; operationId: string; step: AnswerStep }
  | { type: "final"; operationId: string; payload: ConversationTurnFinal }
  | {
      type: "error";
      operationId: string;
      retryable: boolean;
      limit?: QuestionLimit;
    }
  | { type: "stop" }
  | { type: "select-conversation"; conversationId: string }
  | { type: "new-conversation" }
  /** A reload ends any answer that was still on its way. */
  | { type: "restore"; session: WorkspaceSessionState };

export function workspaceSessionReducer(
  state: WorkspaceSessionState,
  action: WorkspaceSessionAction,
): WorkspaceSessionState {
  switch (action.type) {
    case "submit":
      return submitTurn(state, action);
    case "conversation":
      if (action.operationId !== state.operationId) {
        return state;
      }

      if (!state.activeConversationId) {
        return state;
      }

      return {
        ...state,
        continuationTokens: {
          ...state.continuationTokens,
          [state.activeConversationId]: action.continuationToken,
        },
      };
    case "progress":
      if (action.operationId !== state.operationId) {
        return state;
      }

      return mapInFlightAssistant(state, (turn) => ({
        ...turn,
        step: action.step,
      }));
    case "final":
      if (action.operationId !== state.operationId) {
        return state;
      }

      return {
        ...mapInFlightAssistant(state, (turn) => ({
          ...turn,
          status: action.payload.status,
          blocks: action.payload.blocks,
          sourceIds: action.payload.sourceIds,
          notices: action.payload.notices,
          retryable: undefined,
          publicOperationId: action.payload.operationId,
        })),
        sources: mergeConversationSources(state.sources, action.payload.sources),
        operationId: null,
        inFlightAssistantId: null,
      };
    case "error":
      if (action.operationId !== state.operationId) {
        return state;
      }

      return failInFlight(state, action.retryable, action.limit);
    case "stop":
      return stopInFlight(state);
    case "select-conversation":
      return {
        ...failInFlight(state, true),
        activeConversationId: action.conversationId,
        operationId: null,
        inFlightAssistantId: null,
      };
    case "new-conversation":
      return {
        ...failInFlight(state, true),
        activeConversationId: null,
        operationId: null,
        inFlightAssistantId: null,
      };
    case "restore":
      return failInFlight(action.session, true);
    default:
      return state;
  }
}

function stopInFlight(state: WorkspaceSessionState): WorkspaceSessionState {
  const assistantId = state.inFlightAssistantId;
  const conversationId = state.activeConversationId;

  if (!assistantId || !conversationId) {
    return {
      ...state,
      operationId: null,
      inFlightAssistantId: null,
    };
  }

  const conversations = state.conversations.flatMap((conversation) => {
    if (conversation.id !== conversationId) {
      return [conversation];
    }

    const turns = conversation.turns.filter((turn, index, all) => {
      if (isAssistantTurn(turn) && turn.id === assistantId) {
        return false;
      }

      const next = all[index + 1];

      if (
        isUserTurn(turn) &&
        next &&
        isAssistantTurn(next) &&
        next.id === assistantId
      ) {
        return false;
      }

      return true;
    });

    if (turns.length === 0) {
      return [];
    }

    return [{ ...conversation, turns }];
  });

  return {
    ...state,
    conversations,
    activeConversationId: conversations.some((item) => item.id === conversationId)
      ? conversationId
      : null,
    operationId: null,
    inFlightAssistantId: null,
  };
}

function submitTurn(
  state: WorkspaceSessionState,
  action: Extract<WorkspaceSessionAction, { type: "submit" }>,
): WorkspaceSessionState {
  if (state.blockedConversationIds[action.conversationId]) {
    return state;
  }

  const existing = state.conversations.find(
    (item) => item.id === action.conversationId,
  );
  const turns = [
    ...withoutRetriedExchange(existing?.turns ?? [], action.userTurn),
    action.userTurn,
    action.pendingTurn,
  ];
  const conversation: Conversation = existing
    ? {
        ...existing,
        turns,
        happenedAtLabel: action.happenedAtLabel,
      }
    : {
        id: action.conversationId,
        title: truncateTitle(action.title),
        bucket: "today",
        happenedAtLabel: action.happenedAtLabel,
        turns,
      };
  const conversations = existing
    ? state.conversations.map((item) =>
        item.id === conversation.id ? conversation : item,
      )
    : [conversation, ...state.conversations];

  return {
    ...state,
    conversations,
    activeConversationId: action.conversationId,
    operationId: action.operationId,
    inFlightAssistantId: action.pendingTurn.id,
  };
}

// Asking the same question again replaces the failed attempt.
function withoutRetriedExchange(
  turns: ConversationTurn[],
  next: ConversationTurn,
): ConversationTurn[] {
  const question = turns.at(-2);
  const answer = turns.at(-1);
  const retried =
    question &&
    answer &&
    isUserTurn(question) &&
    isAssistantTurn(answer) &&
    answer.status === "error" &&
    isUserTurn(next) &&
    question.text === next.text;

  return retried ? turns.slice(0, -2) : turns;
}

function failInFlight(
  state: WorkspaceSessionState,
  retryable: boolean,
  limit?: QuestionLimit,
): WorkspaceSessionState {
  if (!state.operationId || !state.inFlightAssistantId) {
    return {
      ...state,
      operationId: null,
      inFlightAssistantId: null,
    };
  }

  const activeConversationId = state.activeConversationId;

  return {
    ...mapInFlightAssistant(state, (turn) => ({
      ...turn,
      status: "error",
      blocks: [],
      sourceIds: [],
      retryable,
      limit,
    })),
    blockedConversationIds:
      !retryable && activeConversationId
        ? {
            ...state.blockedConversationIds,
            [activeConversationId]: true,
          }
        : state.blockedConversationIds,
    operationId: null,
    inFlightAssistantId: null,
  };
}

function mapInFlightAssistant(
  state: WorkspaceSessionState,
  update: (turn: AssistantTurn) => AssistantTurn,
): WorkspaceSessionState {
  const assistantId = state.inFlightAssistantId;

  if (!assistantId || !state.activeConversationId) {
    return state;
  }

  return {
    ...state,
    conversations: state.conversations.map((conversation) => {
      if (conversation.id !== state.activeConversationId) {
        return conversation;
      }

      return {
        ...conversation,
        turns: conversation.turns.map((turn) => {
          if (!isAssistantTurn(turn) || turn.id !== assistantId) {
            return turn;
          }

          return update(turn);
        }),
      };
    }),
  };
}

function truncateTitle(title: string): string {
  const trimmed = title.trim();

  if (trimmed.length <= 80) {
    return trimmed;
  }

  return `${trimmed.slice(0, 79)}…`;
}
