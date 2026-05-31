import { activeEvents, goals, mails, notifications, passiveEvents } from "../content/gameContent";
import type { RemoteWorldState, TextActionResponse, TurnAdvanceResponse } from "../api/gameApi";
import {
  addUnique,
  getInitialEnergyForEvent,
  getNextDayPart,
  getPlayerStatusText,
  getQueuedEventsForPart,
  getVisibleEvents,
  removeId,
  resolveActiveEvent
} from "./gameRules";
import type { ActiveEvent, DayPart, PanelId } from "./types";

export type GameSessionState = {
  playthroughId: string | null;
  worldVersion: number;
  remoteStatus: "local" | "connecting" | "connected" | "failed";
  day: number;
  dayPart: DayPart;
  currentGoalId: string;
  activePanel: PanelId | null;
  selectedGoalId: string;
  selectedNotificationId: string;
  selectedMailId: string;
  remainingEnergy: number;
  dailyMax: number;
  mental: number;
  pressure: number;
  debuffs: string[];
  promptedSuddenIds: string[];
  resolvedEventIds: string[];
  deferredSuddenIds: string[];
  passiveQueue: string[];
  suddenQueue: string[];
  currentPassiveId: string | null;
  currentSuddenId: string | null;
  activeEventId: string | null;
  allocatedEnergy: number;
  eventText: string;
  selectedChoice: number;
  result: {
    title: string;
    summary: string;
    effects: string[];
  } | null;
  restChoiceOpen: boolean;
};

export type GameSessionAction =
  | { type: "open_panel"; panel: PanelId }
  | { type: "close_panel" }
  | { type: "select_goal"; goalId: string }
  | { type: "select_notification"; notificationId: string }
  | { type: "select_mail"; mailId: string }
  | { type: "open_event"; event: ActiveEvent }
  | { type: "set_allocated_energy"; value: number }
  | { type: "set_event_text"; value: string }
  | { type: "set_selected_choice"; value: number }
  | { type: "close_passive_event" }
  | { type: "postpone_sudden_event" }
  | { type: "handle_sudden_event_now" }
  | { type: "end_turn" }
  | { type: "rest_until_morning" }
  | { type: "enter_late_night" }
  | { type: "close_rest_choice" }
  | { type: "confirm_active_event" }
  | { type: "close_result" }
  | { type: "cancel_active_event" }
  | { type: "remote_connecting" }
  | { type: "remote_failed" }
  | { type: "hydrate_remote_world"; playthroughId: string; worldVersion: number; world: RemoteWorldState }
  | { type: "apply_remote_action_result"; response: TextActionResponse }
  | { type: "apply_remote_turn_result"; response: TurnAdvanceResponse };

export const initialGameSessionState: GameSessionState = {
  playthroughId: null,
  worldVersion: 1,
  remoteStatus: "local",
  day: 1,
  dayPart: "morning",
  currentGoalId: "join_lab",
  activePanel: null,
  selectedGoalId: "join_lab",
  selectedNotificationId: notifications[0].id,
  selectedMailId: mails[0].id,
  remainingEnergy: 12,
  dailyMax: 12,
  mental: 76,
  pressure: 34,
  debuffs: [],
  promptedSuddenIds: [],
  resolvedEventIds: [],
  deferredSuddenIds: [],
  passiveQueue: [],
  suddenQueue: [],
  currentPassiveId: null,
  currentSuddenId: null,
  activeEventId: null,
  allocatedEnergy: 1,
  eventText: "",
  selectedChoice: 0,
  result: null,
  restChoiceOpen: false
};

export function isBlocking(state: GameSessionState) {
  return Boolean(
    state.currentPassiveId || state.currentSuddenId || state.activeEventId || state.restChoiceOpen || state.result
  );
}

export function getSessionView(state: GameSessionState) {
  return {
    currentGoal: goals.find((goal) => goal.id === state.currentGoalId) ?? goals[0],
    selectedGoal: goals.find((goal) => goal.id === state.selectedGoalId) ?? goals[0],
    selectedNotification:
      notifications.find((notification) => notification.id === state.selectedNotificationId) ?? notifications[0],
    selectedMail: mails.find((mail) => mail.id === state.selectedMailId) ?? mails[0],
    currentPassive: passiveEvents.find((event) => event.id === state.currentPassiveId) ?? null,
    currentSudden: activeEvents.find((event) => event.id === state.currentSuddenId) ?? null,
    activeEvent: activeEvents.find((event) => event.id === state.activeEventId) ?? null,
    visibleEvents: getVisibleEvents(activeEvents, state.dayPart, state.deferredSuddenIds, state.resolvedEventIds),
    blocking: isBlocking(state),
    statusText: getPlayerStatusText({
      pressure: state.pressure,
      debuffs: state.debuffs,
      remainingEnergy: state.remainingEnergy
    })
  };
}

function startQueue(state: GameSessionState, nextPassiveIds: string[], nextSuddenIds: string[]): GameSessionState {
  return {
    ...state,
    passiveQueue: nextPassiveIds,
    suddenQueue: nextSuddenIds,
    currentPassiveId: nextPassiveIds[0] ?? null,
    currentSuddenId: nextPassiveIds[0] ? null : nextSuddenIds[0] ?? null
  };
}

function continueQueue(
  state: GameSessionState,
  nextPassiveQueue = state.passiveQueue,
  nextSuddenQueue = state.suddenQueue
): GameSessionState {
  if (nextPassiveQueue.length > 0) {
    return {
      ...state,
      currentPassiveId: nextPassiveQueue[0],
      currentSuddenId: null
    };
  }

  return {
    ...state,
    currentPassiveId: null,
    currentSuddenId: nextSuddenQueue[0] ?? null
  };
}

function advanceTo(
  state: GameSessionState,
  nextPart: DayPart,
  options?: { nextDay?: number; fromLateNight?: boolean; enterLateNight?: boolean }
): GameSessionState {
  const nextDay = options?.nextDay ?? state.day;
  const sleepDebtWillApply = Boolean(options?.fromLateNight);
  const newDailyMax = nextPart === "morning" ? (sleepDebtWillApply ? 9 : 12) : state.dailyMax;

  let nextState: GameSessionState = {
    ...state,
    day: nextDay,
    dayPart: nextPart
  };

  if (nextPart === "morning") {
    nextState = {
      ...nextState,
      dailyMax: newDailyMax,
      remainingEnergy: newDailyMax,
      resolvedEventIds: [],
      deferredSuddenIds: [],
      debuffs: sleepDebtWillApply ? ["熬夜疲劳"] : [],
      mental: sleepDebtWillApply ? Math.max(0, state.mental - 12) : Math.min(100, state.mental + 5),
      pressure: sleepDebtWillApply ? Math.min(100, state.pressure + 8) : Math.max(0, state.pressure - 4)
    };
  }

  if (options?.enterLateNight) {
    nextState = {
      ...nextState,
      debuffs: addUnique(nextState.debuffs, "熬夜疲劳"),
      pressure: Math.min(100, nextState.pressure + 8)
    };
  }

  const { passives, suddens } = getQueuedEventsForPart({
    nextPart,
    nextDay,
    hasSleepDebt: sleepDebtWillApply,
    promptedSuddenIds: nextState.promptedSuddenIds,
    resolvedEventIds: nextState.resolvedEventIds
  });

  if (suddens.length > 0) {
    nextState = {
      ...nextState,
      promptedSuddenIds: Array.from(new Set([...nextState.promptedSuddenIds, ...suddens]))
    };
  }

  return startQueue(nextState, passives, suddens);
}

function applyRemoteWorld(state: GameSessionState, world: RemoteWorldState): GameSessionState {
  return {
    ...state,
    day: world.time.day,
    dayPart: world.time.dayPart,
    currentGoalId: world.goals.currentGoalId,
    dailyMax: world.player.energy.dailyMax,
    remainingEnergy: world.player.energy.remainingToday,
    mental: world.player.mental,
    pressure: world.player.pressure,
    debuffs: world.player.debuffs,
    promptedSuddenIds: world.events?.promptedSuddenIds ?? state.promptedSuddenIds,
    resolvedEventIds: world.events?.resolvedEventIds ?? state.resolvedEventIds,
    deferredSuddenIds: world.events?.deferredSuddenIds ?? state.deferredSuddenIds,
    passiveQueue: world.queues.passiveEventIds,
    suddenQueue: world.queues.suddenEventIds
  };
}

export function gameSessionReducer(state: GameSessionState, action: GameSessionAction): GameSessionState {
  switch (action.type) {
    case "remote_connecting":
      return { ...state, remoteStatus: "connecting" };

    case "remote_failed":
      return { ...state, remoteStatus: "failed" };

    case "hydrate_remote_world":
      return startQueue(
        applyRemoteWorld(
          {
            ...state,
            playthroughId: action.playthroughId,
            worldVersion: action.worldVersion,
            remoteStatus: "connected"
          },
          action.world
        ),
        action.world.queues.passiveEventIds,
        action.world.queues.suddenEventIds
      );

    case "apply_remote_action_result": {
      if (action.response.newWorldVersion <= state.worldVersion) {
        return state;
      }
      const activeEventId = state.activeEventId;
      const nextState = applyRemoteWorld(
        {
          ...state,
          worldVersion: action.response.newWorldVersion,
          remoteStatus: "connected",
          activeEventId: null,
          result: {
            title: action.response.result.title,
            summary: action.response.result.feedback,
            effects: action.response.result.npcReplies.map((reply) => reply.text)
          },
          resolvedEventIds: activeEventId ? addUnique(state.resolvedEventIds, activeEventId) : state.resolvedEventIds,
          deferredSuddenIds: activeEventId ? removeId(state.deferredSuddenIds, activeEventId) : state.deferredSuddenIds
        },
        action.response.world
      );
      return nextState;
    }

    case "apply_remote_turn_result": {
      if (action.response.newWorldVersion <= state.worldVersion) {
        return state;
      }
      const nextState = applyRemoteWorld(
        {
          ...state,
          worldVersion: action.response.newWorldVersion,
          remoteStatus: "connected",
          activePanel: null,
          restChoiceOpen: false,
          result: {
            title: action.response.result.title,
            summary: action.response.result.feedback,
            effects: []
          }
        },
        action.response.world
      );
      return startQueue(nextState, nextState.passiveQueue, nextState.suddenQueue);
    }

    case "open_panel":
      if (isBlocking(state)) return state;
      return {
        ...state,
        activePanel: state.activePanel === action.panel ? null : action.panel
      };

    case "close_panel":
      return { ...state, activePanel: null };

    case "select_goal": {
      const goal = goals.find((item) => item.id === action.goalId);
      return {
        ...state,
        selectedGoalId: action.goalId,
        currentGoalId: goal && goal.status !== "completed" && goal.status !== "locked" ? action.goalId : state.currentGoalId
      };
    }

    case "select_notification":
      return { ...state, selectedNotificationId: action.notificationId };

    case "select_mail":
      return { ...state, selectedMailId: action.mailId };

    case "open_event":
      if (state.currentPassiveId || state.currentSuddenId || state.restChoiceOpen || state.result) return state;
      return {
        ...state,
        activePanel: null,
        activeEventId: action.event.id,
        allocatedEnergy: getInitialEnergyForEvent(action.event, state.remainingEnergy),
        eventText: "",
        selectedChoice: 0
      };

    case "set_allocated_energy":
      return { ...state, allocatedEnergy: action.value };

    case "set_event_text":
      return { ...state, eventText: action.value };

    case "set_selected_choice":
      return { ...state, selectedChoice: action.value };

    case "close_passive_event": {
      const nextPassiveQueue = state.passiveQueue.slice(1);
      return continueQueue({ ...state, passiveQueue: nextPassiveQueue }, nextPassiveQueue, state.suddenQueue);
    }

    case "postpone_sudden_event": {
      if (!state.currentSuddenId) return state;
      const nextSuddenQueue = state.suddenQueue.slice(1);
      return continueQueue(
        {
          ...state,
          suddenQueue: nextSuddenQueue,
          currentSuddenId: null,
          deferredSuddenIds: addUnique(state.deferredSuddenIds, state.currentSuddenId)
        },
        [],
        nextSuddenQueue
      );
    }

    case "handle_sudden_event_now": {
      if (!state.currentSuddenId) return state;
      const currentSudden = activeEvents.find((event) => event.id === state.currentSuddenId);
      if (!currentSudden) return state;
      const nextSuddenQueue = state.suddenQueue.slice(1);
      return {
        ...state,
        suddenQueue: nextSuddenQueue,
        currentSuddenId: null,
        activeEventId: currentSudden.id,
        allocatedEnergy: getInitialEnergyForEvent(currentSudden, state.remainingEnergy),
        eventText: "",
        selectedChoice: 0
      };
    }

    case "end_turn": {
      if (state.currentPassiveId || state.currentSuddenId || state.activeEventId || state.result) return state;
      if (state.dayPart === "evening") {
        return { ...state, activePanel: null, restChoiceOpen: true };
      }
      if (state.dayPart === "late_night") {
        return advanceTo({ ...state, activePanel: null }, "morning", { nextDay: state.day + 1, fromLateNight: true });
      }
      const nextPart = getNextDayPart(state.dayPart);
      return nextPart ? advanceTo({ ...state, activePanel: null }, nextPart) : state;
    }

    case "rest_until_morning":
      return advanceTo({ ...state, restChoiceOpen: false }, "morning", { nextDay: state.day + 1 });

    case "enter_late_night":
      return advanceTo({ ...state, restChoiceOpen: false }, "late_night", { enterLateNight: true });

    case "close_rest_choice":
      return { ...state, restChoiceOpen: false };

    case "confirm_active_event": {
      const activeEvent = activeEvents.find((event) => event.id === state.activeEventId);
      if (!activeEvent || state.allocatedEnergy > state.remainingEnergy) return state;

      const resolution = resolveActiveEvent({
        event: activeEvent,
        allocatedEnergy: state.allocatedEnergy,
        remainingEnergy: state.remainingEnergy,
        mental: state.mental,
        pressure: state.pressure,
        eventText: state.eventText,
        selectedChoice: state.selectedChoice
      });

      return {
        ...state,
        remainingEnergy: resolution.remainingEnergy,
        resolvedEventIds: addUnique(state.resolvedEventIds, activeEvent.id),
        deferredSuddenIds: removeId(state.deferredSuddenIds, activeEvent.id),
        mental: resolution.mental,
        pressure: resolution.pressure,
        result: resolution.result,
        activeEventId: null
      };
    }

    case "close_result":
      return continueQueue({ ...state, result: null }, state.passiveQueue, state.suddenQueue);

    case "cancel_active_event": {
      const nextState = { ...state, activeEventId: null };
      return state.suddenQueue.length > 0 ? continueQueue(nextState, [], state.suddenQueue) : nextState;
    }

    default:
      return state;
  }
}
