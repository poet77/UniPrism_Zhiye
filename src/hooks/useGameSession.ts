import { useMemo, useReducer } from "react";

import { gameSessionReducer, getSessionView, initialGameSessionState } from "../domain/sessionReducer";
import type { ActiveEvent, PanelId } from "../domain/types";

export function useGameSession() {
  const [state, dispatch] = useReducer(gameSessionReducer, initialGameSessionState);
  const view = useMemo(() => getSessionView(state), [state]);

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
    endTurn: () => dispatch({ type: "end_turn" }),
    restUntilMorning: () => dispatch({ type: "rest_until_morning" }),
    enterLateNight: () => dispatch({ type: "enter_late_night" }),
    closeRestChoice: () => dispatch({ type: "close_rest_choice" }),
    confirmActiveEvent: () => dispatch({ type: "confirm_active_event" }),
    closeResult: () => dispatch({ type: "close_result" }),
    cancelActiveEvent: () => dispatch({ type: "cancel_active_event" }),
    setAllocatedEnergy: (value: number) => dispatch({ type: "set_allocated_energy", value }),
    setEventText: (value: string) => dispatch({ type: "set_event_text", value }),
    setSelectedChoice: (value: number) => dispatch({ type: "set_selected_choice", value })
  };
}
