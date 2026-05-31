export type DayPart = "morning" | "afternoon" | "evening" | "late_night";

export type PanelId = "goals" | "notifications" | "mail";

export type EventKind = "routine_active" | "sudden_active" | "passive";

export type GoalStatus = "active" | "available" | "completed" | "locked";

export type Priority = "normal" | "important" | "critical";

export type GoalCard = {
  id: string;
  title: string;
  status: GoalStatus;
  progress: number;
  description: string;
  milestones: string[];
  rewardsPreview: string[];
  risksPreview: string[];
};

export type GameTimestamp = {
  day: number;
  dayPart: DayPart;
};

export type NotificationCard = {
  id: string;
  source: "school" | "system" | "course" | "lab" | "story";
  title: string;
  body: string;
  priority: Priority;
  createdAt: GameTimestamp;
  isRead: boolean;
  relatedGoalId?: string;
  relatedEventId?: string;
};

export type MailCard = {
  id: string;
  fromName: string;
  fromRole: "teacher" | "roommate" | "classmate" | "school" | "lab" | "system";
  subject: string;
  preview: string;
  body: string;
  createdAt: GameTimestamp;
  isRead: boolean;
  relatedEventId?: string;
};

export type EffectPreview = {
  label: string;
  tone: "gain" | "risk" | "neutral";
};

export type ActiveEvent = {
  id: string;
  kind: "routine_active" | "sudden_active";
  title: string;
  shortTitle: string;
  description: string;
  imageUrl: string;
  availableIn: DayPart[];
  tags: string[];
  minEnergy: number;
  maxEnergy: number;
  defaultEnergy: number;
  expectedEffects: EffectPreview[];
  risks: string[];
  relatedNpc?: string;
  expiresAtText?: string;
  interaction:
    | { type: "energy_only"; prompt?: string }
    | { type: "choice"; prompt: string; choices: string[] }
    | { type: "text"; prompt: string; placeholder: string };
};

export type PassiveEvent = {
  id: string;
  kind: "passive";
  title: string;
  source: "school" | "system" | "course" | "lab" | "story";
  description: string;
  imageUrl: string;
  effects: string[];
};

export type ActionResult = {
  title: string;
  summary: string;
  effects: string[];
};

export type DayPartMeta = Record<
  DayPart,
  {
    label: string;
    displayTime: string;
    atmosphere: string;
    background: string;
  }
>;
