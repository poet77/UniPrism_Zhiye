import type { WorldPatchValidationContext } from "../domain/worldPatch.js";
import { storyNodeIds } from "./storyContent.js";

export const defaultPatchValidationContext: WorldPatchValidationContext = {
  allowedNodeIds: storyNodeIds,
  allowedPassiveEventIds: ["course_platform_notice", "evening_pressure_notice", "late_night_warning", "sleep_debt_morning"],
  allowedSuddenEventIds: ["teacher_assignment", "roommate_game"]
};
