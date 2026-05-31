import { useEffect, useMemo, useReducer, useRef } from "react";

import {
  advanceTurn,
  createPlaythrough,
  GameApiError,
  getPlaythroughWorld,
  getPlaythroughStreamUrl,
  submitTextAction,
  type TextActionResponse,
  type TextActionRequest,
  type TurnAdvanceRequest,
  uploadAudioAction
} from "../api/gameApi";
import { gameSessionReducer, getSessionView, initialGameSessionState } from "../domain/sessionReducer";
import type { ActiveEvent, PanelId } from "../domain/types";

const playthroughStorageKey = "uniprism_zhiye_playthrough_id";

export function useGameSession() {
  const [state, dispatch] = useReducer(gameSessionReducer, initialGameSessionState);
  const view = useMemo(() => getSessionView(state), [state]);
  const submittingActionRef = useRef(false);
  const advancingTurnRef = useRef(false);

  useEffect(() => {
    let cancelled = false;

    async function syncRemoteWorld() {
      dispatch({ type: "remote_connecting" });
      try {
        const storedPlaythroughId = window.localStorage.getItem(playthroughStorageKey);
        const response = storedPlaythroughId
          ? await getPlaythroughWorld(storedPlaythroughId).catch(async (error) => {
              if (error instanceof GameApiError && error.status === 404) {
                return createPlaythrough();
              }
              throw error;
            })
          : await createPlaythrough();

        if (cancelled) return;
        window.localStorage.setItem(playthroughStorageKey, response.playthroughId);
        dispatch({
          type: "hydrate_remote_world",
          playthroughId: response.playthroughId,
          worldVersion: response.worldVersion,
          world: response.world
        });
      } catch {
        if (!cancelled) {
          dispatch({ type: "remote_failed" });
        }
      }
    }

    void syncRemoteWorld();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!state.playthroughId || state.remoteStatus !== "connected") return;

    const stream = new EventSource(getPlaythroughStreamUrl(state.playthroughId));
    stream.addEventListener("world.updated", (event) => {
      const response = JSON.parse((event as MessageEvent).data) as TextActionResponse;
      dispatch({ type: "apply_remote_action_result", response });
    });
    stream.addEventListener("error", () => {
      stream.close();
    });

    return () => {
      stream.close();
    };
  }, [state.playthroughId, state.remoteStatus]);

  async function confirmActiveEvent() {
    if (submittingActionRef.current) return;

    const activeEvent = view.activeEvent;
    if (!activeEvent || !state.playthroughId || state.remoteStatus !== "connected") {
      dispatch({ type: "confirm_active_event" });
      return;
    }

    submittingActionRef.current = true;
    const action = buildTextActionRequest(state, activeEvent);

    try {
      const response = await submitTextAction(state.playthroughId, action);
      dispatch({ type: "apply_remote_action_result", response });
    } catch (error) {
      if (error instanceof GameApiError && error.status === 409) {
        try {
          const latest = await getPlaythroughWorld(state.playthroughId);
          dispatch({
            type: "hydrate_remote_world",
            playthroughId: latest.playthroughId,
            worldVersion: latest.worldVersion,
            world: latest.world
          });
        } catch {
          dispatch({ type: "remote_failed" });
        }
      } else {
        dispatch({ type: "remote_failed" });
        dispatch({ type: "confirm_active_event" });
      }
    } finally {
      submittingActionRef.current = false;
    }
  }

  async function uploadVoiceTranscript(blob: Blob) {
    if (!state.playthroughId || state.remoteStatus !== "connected") return null;
    const response = await uploadAudioAction(state.playthroughId, blob);
    dispatch({ type: "set_event_text", value: response.transcript });
    return response.transcript;
  }

  async function advanceRemoteTurn(mode: TurnAdvanceRequest["mode"], fallback: () => void) {
    if (advancingTurnRef.current) return;
    if (!state.playthroughId || state.remoteStatus !== "connected") {
      fallback();
      return;
    }

    advancingTurnRef.current = true;
    try {
      const response = await advanceTurn(state.playthroughId, {
        clientTurnId: crypto.randomUUID(),
        expectedWorldVersion: state.worldVersion,
        mode
      });
      dispatch({ type: "apply_remote_turn_result", response });
    } catch (error) {
      if (error instanceof GameApiError && error.status === 409) {
        try {
          const latest = await getPlaythroughWorld(state.playthroughId);
          dispatch({
            type: "hydrate_remote_world",
            playthroughId: latest.playthroughId,
            worldVersion: latest.worldVersion,
            world: latest.world
          });
        } catch {
          dispatch({ type: "remote_failed" });
        }
      } else {
        dispatch({ type: "remote_failed" });
        fallback();
      }
    } finally {
      advancingTurnRef.current = false;
    }
  }

  function endTurn() {
    if (
      state.currentPassiveId ||
      state.currentSuddenId ||
      state.activeEventId ||
      state.result ||
      state.dayPart === "evening"
    ) {
      dispatch({ type: "end_turn" });
      return;
    }

    void advanceRemoteTurn("next", () => dispatch({ type: "end_turn" }));
  }

  return {
    ...state,
    ...view,
    openPanel: (panel: PanelId) => dispatch({ type: "open_panel", panel }),
    closePanel: () => dispatch({ type: "close_panel" }),
    selectGoal: (goalId: string) => dispatch({ type: "select_goal", goalId }),
    selectNotification: (notificationId: string) => dispatch({ type: "select_notification", notificationId }),
    selectMail: (mailId: string) => dispatch({ type: "select_mail", mailId }),
    openEvent: (event: ActiveEvent) => dispatch({ type: "open_event", event }),
    closePassiveEvent: () => dispatch({ type: "close_passive_event" }),
    postponeSuddenEvent: () => dispatch({ type: "postpone_sudden_event" }),
    handleSuddenEventNow: () => dispatch({ type: "handle_sudden_event_now" }),
    endTurn,
    restUntilMorning: () => void advanceRemoteTurn("rest_until_morning", () => dispatch({ type: "rest_until_morning" })),
    enterLateNight: () => void advanceRemoteTurn("enter_late_night", () => dispatch({ type: "enter_late_night" })),
    closeRestChoice: () => dispatch({ type: "close_rest_choice" }),
    confirmActiveEvent,
    closeResult: () => dispatch({ type: "close_result" }),
    cancelActiveEvent: () => dispatch({ type: "cancel_active_event" }),
    setAllocatedEnergy: (value: number) => dispatch({ type: "set_allocated_energy", value }),
    setEventText: (value: string) => dispatch({ type: "set_event_text", value }),
    setSelectedChoice: (value: number) => dispatch({ type: "set_selected_choice", value }),
    uploadVoiceTranscript
  };
}

function buildTextActionRequest(
  state: typeof initialGameSessionState,
  activeEvent: ActiveEvent
): TextActionRequest {
  const inputMode =
    activeEvent.interaction.type === "energy_only"
      ? "energy_only"
      : activeEvent.interaction.type === "choice"
        ? "choice"
        : "text";

  return {
    clientActionId: crypto.randomUUID(),
    expectedWorldVersion: state.worldVersion,
    eventId: activeEvent.id,
    allocatedEnergy: state.allocatedEnergy,
    inputMode,
    userText: activeEvent.interaction.type === "text" ? state.eventText : undefined,
    selectedChoice:
      activeEvent.interaction.type === "choice" ? activeEvent.interaction.choices[state.selectedChoice] : undefined
  };
}
