import { useMemo, useState } from "react";
import {
  Check,
  ChevronRight,
  Clock3,
  Minus,
  Moon,
  Plus,
  SunMedium,
  X
} from "lucide-react";

type DayPart = "morning" | "afternoon" | "evening" | "late_night";
type PanelId = "goals" | "notifications" | "mail";
type EventKind = "routine_active" | "sudden_active" | "passive";
type GoalStatus = "active" | "available" | "completed" | "locked";
type Priority = "normal" | "important" | "critical";

type GoalCard = {
  id: string;
  title: string;
  status: GoalStatus;
  progress: number;
  description: string;
  milestones: string[];
  rewardsPreview: string[];
  risksPreview: string[];
};

type GameTimestamp = {
  day: number;
  dayPart: DayPart;
};

type NotificationCard = {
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

type MailCard = {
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

type EffectPreview = {
  label: string;
  tone: "gain" | "risk" | "neutral";
};

type ActiveEvent = {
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

type PassiveEvent = {
  id: string;
  kind: "passive";
  title: string;
  source: "school" | "system" | "course" | "lab" | "story";
  description: string;
  imageUrl: string;
  effects: string[];
};

type ActionResult = {
  title: string;
  summary: string;
  effects: string[];
};

const backgroundCampus = new URL("./assets/anime/background-campus.png", import.meta.url).href;
const eventGpaStudy = new URL("./assets/anime/events/gpa-study.png", import.meta.url).href;
const eventLibraryStudy = new URL("./assets/anime/events/library-study.png", import.meta.url).href;
const eventLabMeeting = new URL("./assets/anime/events/lab-meeting.png", import.meta.url).href;
const eventDormGame = new URL("./assets/anime/events/dorm-game.png", import.meta.url).href;
const playerPortrait = new URL("./assets/anime/player.png", import.meta.url).href;

const uiAssets = {
  settings: new URL("./assets/anime/icons/settings.png", import.meta.url).href,
  bgm: new URL("./assets/anime/icons/bgm.png", import.meta.url).href,
  goal: new URL("./assets/anime/icons/goal.png", import.meta.url).href,
  notification: new URL("./assets/anime/icons/notification.png", import.meta.url).href,
  mail: new URL("./assets/anime/icons/mail.png", import.meta.url).href,
  player: new URL("./assets/anime/icons/player-icon.png", import.meta.url).href,
  event: new URL("./assets/anime/icons/event.png", import.meta.url).href,
  endTurn: new URL("./assets/anime/icons/end-turn.png", import.meta.url).href
};

const dayPartOrder: DayPart[] = ["morning", "afternoon", "evening", "late_night"];

const dayPartMeta: Record<
  DayPart,
  {
    label: string;
    displayTime: string;
    atmosphere: string;
    background: string;
  }
> = {
  morning: {
    label: "早上",
    displayTime: "08:20",
    atmosphere: "课程、基础能力、目标规划",
    background: backgroundCampus
  },
  afternoon: {
    label: "下午",
    displayTime: "14:10",
    atmosphere: "项目推进、组会、沟通",
    background: eventLibraryStudy
  },
  evening: {
    label: "晚上",
    displayTime: "20:35",
    atmosphere: "突发邀约、关系与限时任务",
    background: eventDormGame
  },
  late_night: {
    label: "凌晨",
    displayTime: "00:45",
    atmosphere: "熬夜处理、强压力、次日惩罚",
    background: eventDormGame
  }
};

const goals: GoalCard[] = [
  {
    id: "join_lab",
    title: "加入一个实验室开始科研",
    status: "active",
    progress: 38,
    description: "让老师和师兄看到你具备基础能力、稳定投入和可沟通的研究兴趣。",
    milestones: ["补齐 GPA 与数学基础", "旁听一次组会", "完成可展示课程作品", "获得老师或师兄的进一步反馈"],
    rewardsPreview: ["实验室入口", "科研任务池开放", "师兄关系线开启"],
    risksPreview: ["只卷分数会缺少作品证据", "过度熬夜会降低沟通质量"]
  },
  {
    id: "gpa_base",
    title: "把本周课程题单做扎实",
    status: "available",
    progress: 52,
    description: "GPA 是老师判断基本功的硬指标，但不是唯一指标。",
    milestones: ["完成基础题", "整理错题", "向老师确认大作业方向"],
    rewardsPreview: ["课程老师印象提高", "基础能力稳定"],
    risksPreview: ["压力上升", "占用实验室旁听时间"]
  },
  {
    id: "portfolio",
    title: "把课程大作业做成作品",
    status: "available",
    progress: 21,
    description: "把普通作业整理成能给实验室看的证据链。",
    milestones: ["完成基础提交", "补充实验记录", "整理 demo 和说明"],
    rewardsPreview: ["作品集素材", "工程能力证明"],
    risksPreview: ["投入不足时只是一份普通作业"]
  },
  {
    id: "lab_topic",
    title: "明确一个可试错的研究兴趣",
    status: "locked",
    progress: 0,
    description: "需要先完成一次组会旁听，并和师兄聊过方向后解锁。",
    milestones: ["旁听组会", "记录三个问题", "找师兄复盘"],
    rewardsPreview: ["研究方向卡", "新事件池"],
    risksPreview: ["过早选题会导致无效投入"]
  }
];

const notifications: NotificationCard[] = [
  {
    id: "semester_start",
    source: "school",
    title: "新学期第 1 天开始",
    body: "学校系统已开放选课与课程平台入口。今天适合确定主目标，并为进实验室准备基础证据。",
    priority: "important",
    createdAt: { day: 1, dayPart: "morning" },
    isRead: false,
    relatedGoalId: "join_lab"
  },
  {
    id: "pressure_watch",
    source: "system",
    title: "压力监测：注意连续高投入",
    body: "如果晚上继续高强度行动，凌晨熬夜会降低次日初始精力。必要时可以选择恢复类事件。",
    priority: "normal",
    createdAt: { day: 1, dayPart: "afternoon" },
    isRead: true
  },
  {
    id: "lab_public",
    source: "lab",
    title: "AI 实验室本周开放旁听",
    body: "实验室将在下午开放一次组会旁听。带着具体问题进入，会比泛泛旁听获得更好的反馈。",
    priority: "important",
    createdAt: { day: 1, dayPart: "afternoon" },
    isRead: false,
    relatedEventId: "lab_meeting"
  }
];

const mails: MailCard[] = [
  {
    id: "teacher_assignment_mail",
    fromName: "课程老师",
    fromRole: "teacher",
    subject: "关于本周课程大作业的方向建议",
    preview: "如果你希望把大作业做成可展示作品，需要提前确认实验设计。",
    body: "你可以不只满足于提交作业。建议你把模型选择、对比实验、失败记录和结果解释都整理出来。这样在联系实验室时会更像一个小项目，而不是一次作业。",
    createdAt: { day: 1, dayPart: "afternoon" },
    isRead: false,
    relatedEventId: "teacher_assignment"
  },
  {
    id: "roommate_mail",
    fromName: "室友 周祺",
    fromRole: "roommate",
    subject: "今晚缺个人",
    preview: "你要是压力太大，晚上来一局也行。",
    body: "别一直盯着题单了。今晚我们缺一个人，你可以打一小时，到点下线也行。",
    createdAt: { day: 1, dayPart: "evening" },
    isRead: true,
    relatedEventId: "roommate_game"
  },
  {
    id: "lab_senior_mail",
    fromName: "师兄 陈越",
    fromRole: "lab",
    subject: "旁听组会前可以先看这几个问题",
    preview: "先观察大家如何描述问题、拆实验和讨论失败。",
    body: "第一次来不用急着表现。你可以记录三个问题：研究问题是什么、实验为什么失败、下一步怎么设计。组会后我们再聊。",
    createdAt: { day: 1, dayPart: "morning" },
    isRead: false,
    relatedEventId: "lab_meeting"
  }
];

const activeEvents: ActiveEvent[] = [
  {
    id: "gpa_grind",
    kind: "routine_active",
    title: "卷 GPA：完成题单与错题整理",
    shortTitle: "卷 GPA",
    description: "课程老师刚发布新题单。把它做成稳定分数，会直接影响实验室老师对你基本功的第一印象。",
    imageUrl: eventGpaStudy,
    availableIn: ["morning", "afternoon"],
    tags: ["常规主动", "课程", "硬指标"],
    minEnergy: 1,
    maxEnergy: 5,
    defaultEnergy: 3,
    expectedEffects: [
      { label: "GPA 进度上升", tone: "gain" },
      { label: "老师印象上升", tone: "gain" },
      { label: "压力上升", tone: "risk" }
    ],
    risks: ["过度投入会压缩社交与恢复", "只卷分数会缺少作品证据"],
    interaction: { type: "energy_only", prompt: "你准备把题单推进到什么程度？" }
  },
  {
    id: "self_study",
    kind: "routine_active",
    title: "去自习室整理基础",
    shortTitle: "自习",
    description: "把线性代数、概率和机器学习笔记重新整理成可复习结构，提高后续进组任务的稳定性。",
    imageUrl: eventLibraryStudy,
    availableIn: ["morning", "afternoon", "evening"],
    tags: ["常规主动", "低风险", "基础能力"],
    minEnergy: 1,
    maxEnergy: 4,
    defaultEnergy: 2,
    expectedEffects: [
      { label: "数学基础上升", tone: "gain" },
      { label: "科研理解稳定", tone: "gain" },
      { label: "压力小幅下降", tone: "neutral" }
    ],
    risks: ["投入过低收益有限"],
    interaction: { type: "energy_only", prompt: "今天的自习重点是什么？" }
  },
  {
    id: "lab_meeting",
    kind: "routine_active",
    title: "去实验室旁听组会",
    shortTitle: "旁听组会",
    description: "先不急着表现，观察组会里大家如何描述问题、拆实验和讨论失败。",
    imageUrl: eventLabMeeting,
    availableIn: ["afternoon"],
    tags: ["常规主动", "实验室", "机会"],
    minEnergy: 2,
    maxEnergy: 4,
    defaultEnergy: 2,
    expectedEffects: [
      { label: "实验室理解上升", tone: "gain" },
      { label: "师兄印象可能上升", tone: "gain" }
    ],
    risks: ["没有准备会听不懂", "会占用课程时间"],
    relatedNpc: "师兄 陈越",
    interaction: {
      type: "text",
      prompt: "你准备带着什么问题去旁听？",
      placeholder: "写下 1-2 个你想观察或追问的问题..."
    }
  },
  {
    id: "recover",
    kind: "routine_active",
    title: "听歌散步，恢复一点状态",
    shortTitle: "恢复",
    description: "短暂离开屏幕和题单，让精神状态回到可工作的区间，降低后续高压任务失败风险。",
    imageUrl: backgroundCampus,
    availableIn: ["morning", "afternoon", "evening"],
    tags: ["常规主动", "恢复", "压力管理"],
    minEnergy: 1,
    maxEnergy: 2,
    defaultEnergy: 1,
    expectedEffects: [
      { label: "压力下降", tone: "gain" },
      { label: "精神恢复", tone: "gain" }
    ],
    risks: ["当天硬产出减少"],
    interaction: { type: "energy_only", prompt: "你准备休息多久？" }
  },
  {
    id: "teacher_assignment",
    kind: "sudden_active",
    title: "老师要求你把大作业卷起来",
    shortTitle: "卷大作业",
    description: "课程老师发来邮件：如果你想进实验室，这次大作业最好做成可展示作品。",
    imageUrl: eventGpaStudy,
    availableIn: ["evening", "late_night"],
    tags: ["突发主动", "限今晚", "作品集"],
    minEnergy: 2,
    maxEnergy: 6,
    defaultEnergy: 4,
    expectedEffects: [
      { label: "作品证据上升", tone: "gain" },
      { label: "进组目标推进", tone: "gain" },
      { label: "压力明显上升", tone: "risk" }
    ],
    risks: ["处理太晚会触发熬夜疲劳", "投入不足只会变成普通作业"],
    relatedNpc: "课程老师",
    expiresAtText: "凌晨结束前",
    interaction: {
      type: "text",
      prompt: "你打算怎么把作业做成作品？",
      placeholder: "例如：补对比实验、整理 demo、写失败记录..."
    }
  },
  {
    id: "roommate_game",
    kind: "sudden_active",
    title: "室友邀请你晚上开黑",
    shortTitle: "开黑邀约",
    description: "室友探头问你要不要一起玩一小时。答应、拒绝或设边界，都会被 NPC 记住。",
    imageUrl: eventDormGame,
    availableIn: ["evening", "late_night"],
    tags: ["突发主动", "关系", "限今晚"],
    minEnergy: 0,
    maxEnergy: 4,
    defaultEnergy: 1,
    expectedEffects: [
      { label: "室友关系可能上升", tone: "gain" },
      { label: "压力可能下降", tone: "gain" },
      { label: "时间被占用", tone: "risk" }
    ],
    risks: ["粗暴拒绝会伤关系", "玩太久会影响明天精力"],
    relatedNpc: "室友 周祺",
    expiresAtText: "今晚过后",
    interaction: {
      type: "choice",
      prompt: "缺一个人，来不来？就一小时。",
      choices: ["拒绝，但解释明早有事", "玩一小时，到点下线", "今晚放开玩"]
    }
  }
];

const passiveEvents: PassiveEvent[] = [
  {
    id: "course_platform_notice",
    kind: "passive",
    title: "课程平台发布新题单",
    source: "course",
    description: "下午开始前，课程平台推送了新题单。它会影响本周 GPA，也会成为老师判断你基本功的依据。",
    imageUrl: eventGpaStudy,
    effects: ["通知已加入：课程题单", "卷 GPA 的收益提高", "压力小幅上升"]
  },
  {
    id: "evening_pressure_notice",
    kind: "passive",
    title: "系统提醒：晚上突发事项增多",
    source: "system",
    description: "进入晚上后，NPC 邀约、老师邮件和限时任务更容易出现。你可以立刻处理，也可以先放回事件栏。",
    imageUrl: eventDormGame,
    effects: ["突发主动事件将在本时段结算", "未使用精力继续保留到今晚"]
  },
  {
    id: "late_night_warning",
    kind: "passive",
    title: "进入凌晨：熬夜疲劳已记录",
    source: "system",
    description: "你选择把今天继续延长到凌晨。剩余精力可以继续使用，但次日初始精力会降低，压力也会上升。",
    imageUrl: eventDormGame,
    effects: ["获得 debuff：熬夜疲劳", "次日初始精力 -3", "压力 +8"]
  },
  {
    id: "sleep_debt_morning",
    kind: "passive",
    title: "次日结算：熬夜疲劳生效",
    source: "system",
    description: "昨晚的凌晨行动让你早上恢复得不完整。今天需要更谨慎地分配精力。",
    imageUrl: backgroundCampus,
    effects: ["今日精力上限降低", "精神下降", "恢复类事件收益提高"]
  }
];

function getEventIcon(event: ActiveEvent) {
  return <img src={uiAssets.event} alt={`${event.shortTitle} 图标`} />;
}

function formatTimestamp(timestamp: GameTimestamp) {
  return `第 ${timestamp.day} 天 ${dayPartMeta[timestamp.dayPart].label}`;
}

function sourceLabel(source: NotificationCard["source"] | PassiveEvent["source"]) {
  const labels = {
    school: "学校",
    system: "系统",
    course: "课程",
    lab: "实验室",
    story: "剧情"
  };
  return labels[source];
}

function priorityLabel(priority: Priority) {
  return priority === "critical" ? "紧急" : priority === "important" ? "重要" : "普通";
}

export default function App() {
  const [day, setDay] = useState(1);
  const [dayPart, setDayPart] = useState<DayPart>("morning");
  const [currentGoalId, setCurrentGoalId] = useState("join_lab");
  const [activePanel, setActivePanel] = useState<PanelId | null>(null);
  const [selectedGoalId, setSelectedGoalId] = useState("join_lab");
  const [selectedNotificationId, setSelectedNotificationId] = useState(notifications[0].id);
  const [selectedMailId, setSelectedMailId] = useState(mails[0].id);
  const [remainingEnergy, setRemainingEnergy] = useState(12);
  const [dailyMax, setDailyMax] = useState(12);
  const [mental, setMental] = useState(76);
  const [pressure, setPressure] = useState(34);
  const [debuffs, setDebuffs] = useState<string[]>([]);
  const [promptedSuddenIds, setPromptedSuddenIds] = useState<string[]>([]);
  const [resolvedEventIds, setResolvedEventIds] = useState<string[]>([]);
  const [deferredSuddenIds, setDeferredSuddenIds] = useState<string[]>([]);
  const [passiveQueue, setPassiveQueue] = useState<string[]>([]);
  const [suddenQueue, setSuddenQueue] = useState<string[]>([]);
  const [currentPassiveId, setCurrentPassiveId] = useState<string | null>(null);
  const [currentSuddenId, setCurrentSuddenId] = useState<string | null>(null);
  const [activeEventId, setActiveEventId] = useState<string | null>(null);
  const [allocatedEnergy, setAllocatedEnergy] = useState(1);
  const [eventText, setEventText] = useState("");
  const [selectedChoice, setSelectedChoice] = useState(0);
  const [result, setResult] = useState<ActionResult | null>(null);
  const [restChoiceOpen, setRestChoiceOpen] = useState(false);

  const currentGoal = goals.find((goal) => goal.id === currentGoalId) ?? goals[0];
  const selectedGoal = goals.find((goal) => goal.id === selectedGoalId) ?? goals[0];
  const selectedNotification =
    notifications.find((notification) => notification.id === selectedNotificationId) ?? notifications[0];
  const selectedMail = mails.find((mail) => mail.id === selectedMailId) ?? mails[0];
  const currentPassive = passiveEvents.find((event) => event.id === currentPassiveId) ?? null;
  const currentSudden = activeEvents.find((event) => event.id === currentSuddenId) ?? null;
  const activeEvent = activeEvents.find((event) => event.id === activeEventId) ?? null;

  const visibleEvents = useMemo(() => {
    const routine = activeEvents.filter(
      (event) =>
        event.kind === "routine_active" &&
        event.availableIn.includes(dayPart) &&
        !resolvedEventIds.includes(event.id)
    );

    const deferred = activeEvents.filter(
      (event) =>
        event.kind === "sudden_active" &&
        deferredSuddenIds.includes(event.id) &&
        event.availableIn.includes(dayPart) &&
        !resolvedEventIds.includes(event.id)
    );

    return [...deferred, ...routine].slice(0, 4);
  }, [dayPart, deferredSuddenIds, resolvedEventIds]);

  const blocking = Boolean(currentPassive || currentSudden || activeEvent || restChoiceOpen || result);

  function openPanel(panel: PanelId) {
    if (blocking) return;
    setActivePanel((current) => (current === panel ? null : panel));
  }

  function openEvent(event: ActiveEvent) {
    if (currentPassive || currentSudden || restChoiceOpen || result) return;
    setActivePanel(null);
    setActiveEventId(event.id);
    setAllocatedEnergy(Math.min(Math.max(event.defaultEnergy, event.minEnergy), Math.max(remainingEnergy, event.minEnergy)));
    setEventText("");
    setSelectedChoice(0);
  }

  function startQueue(nextPassiveIds: string[], nextSuddenIds: string[]) {
    setPassiveQueue(nextPassiveIds);
    setSuddenQueue(nextSuddenIds);
    setCurrentPassiveId(nextPassiveIds[0] ?? null);
    setCurrentSuddenId(nextPassiveIds[0] ? null : nextSuddenIds[0] ?? null);
  }

  function continueQueue(nextPassiveQueue = passiveQueue, nextSuddenQueue = suddenQueue) {
    if (nextPassiveQueue.length > 0) {
      setCurrentPassiveId(nextPassiveQueue[0]);
      setCurrentSuddenId(null);
      return;
    }
    setCurrentPassiveId(null);
    setCurrentSuddenId(nextSuddenQueue[0] ?? null);
  }

  function closePassiveEvent() {
    const nextPassiveQueue = passiveQueue.slice(1);
    setPassiveQueue(nextPassiveQueue);
    continueQueue(nextPassiveQueue, suddenQueue);
  }

  function postponeSuddenEvent() {
    if (!currentSudden) return;
    const nextSuddenQueue = suddenQueue.slice(1);
    setSuddenQueue(nextSuddenQueue);
    setCurrentSuddenId(null);
    setDeferredSuddenIds((ids) => (ids.includes(currentSudden.id) ? ids : [...ids, currentSudden.id]));
    continueQueue([], nextSuddenQueue);
  }

  function handleSuddenEventNow() {
    if (!currentSudden) return;
    const nextSuddenQueue = suddenQueue.slice(1);
    setSuddenQueue(nextSuddenQueue);
    setCurrentSuddenId(null);
    setActiveEventId(currentSudden.id);
    setAllocatedEnergy(Math.min(currentSudden.defaultEnergy, Math.max(remainingEnergy, currentSudden.minEnergy)));
    setEventText("");
    setSelectedChoice(0);
  }

  function queueForPart(nextPart: DayPart, nextDay: number, hasSleepDebt: boolean) {
    const passives: string[] = [];
    const suddens: string[] = [];

    if (nextPart === "afternoon" && nextDay === 1) {
      passives.push("course_platform_notice");
    }
    if (nextPart === "evening") {
      passives.push("evening_pressure_notice");
    }
    if (nextPart === "late_night") {
      passives.push("late_night_warning");
    }
    if (nextPart === "morning" && nextDay > 1 && hasSleepDebt) {
      passives.push("sleep_debt_morning");
    }
    if (nextPart === "evening") {
      for (const id of ["teacher_assignment", "roommate_game"]) {
        if (!promptedSuddenIds.includes(id) && !resolvedEventIds.includes(id)) {
          suddens.push(id);
        }
      }
    }

    return { passives, suddens };
  }

  function advanceTo(nextPart: DayPart, options?: { nextDay?: number; fromLateNight?: boolean; enterLateNight?: boolean }) {
    const nextDay = options?.nextDay ?? day;
    const sleepDebtWillApply = Boolean(options?.fromLateNight);
    const newDailyMax = nextPart === "morning" ? (sleepDebtWillApply ? 9 : 12) : dailyMax;

    setDay(nextDay);
    setDayPart(nextPart);

    if (nextPart === "morning") {
      setDailyMax(newDailyMax);
      setRemainingEnergy(newDailyMax);
      setResolvedEventIds([]);
      setDeferredSuddenIds([]);
      if (sleepDebtWillApply) {
        setDebuffs(["熬夜疲劳"]);
        setMental((value) => Math.max(0, value - 12));
        setPressure((value) => Math.min(100, value + 8));
      } else {
        setDebuffs([]);
        setMental((value) => Math.min(100, value + 5));
        setPressure((value) => Math.max(0, value - 4));
      }
    }

    if (options?.enterLateNight) {
      setDebuffs((items) => (items.includes("熬夜疲劳") ? items : [...items, "熬夜疲劳"]));
      setPressure((value) => Math.min(100, value + 8));
    }

    const { passives, suddens } = queueForPart(nextPart, nextDay, sleepDebtWillApply);
    if (suddens.length > 0) {
      setPromptedSuddenIds((ids) => Array.from(new Set([...ids, ...suddens])));
    }
    startQueue(passives, suddens);
  }

  function endTurn() {
    if (currentPassive || currentSudden || activeEvent || result) return;
    setActivePanel(null);

    if (dayPart === "evening") {
      setRestChoiceOpen(true);
      return;
    }

    if (dayPart === "late_night") {
      advanceTo("morning", { nextDay: day + 1, fromLateNight: true });
      return;
    }

    const currentIndex = dayPartOrder.indexOf(dayPart);
    advanceTo(dayPartOrder[currentIndex + 1]);
  }

  function restUntilMorning() {
    setRestChoiceOpen(false);
    advanceTo("morning", { nextDay: day + 1 });
  }

  function enterLateNight() {
    setRestChoiceOpen(false);
    advanceTo("late_night", { enterLateNight: true });
  }

  function confirmActiveEvent() {
    if (!activeEvent) return;
    if (allocatedEnergy > remainingEnergy) return;

    setRemainingEnergy((value) => Math.max(0, value - allocatedEnergy));
    setResolvedEventIds((ids) => (ids.includes(activeEvent.id) ? ids : [...ids, activeEvent.id]));
    setDeferredSuddenIds((ids) => ids.filter((id) => id !== activeEvent.id));

    if (activeEvent.id === "recover") {
      setMental((value) => Math.min(100, value + 8 + allocatedEnergy));
      setPressure((value) => Math.max(0, value - 6 - allocatedEnergy));
    } else {
      setMental((value) => Math.max(0, value - Math.max(1, allocatedEnergy - 1)));
      setPressure((value) => Math.min(100, value + allocatedEnergy * (activeEvent.kind === "sudden_active" ? 3 : 2)));
    }

    const interactionSummary =
      activeEvent.interaction.type === "choice"
        ? `你的选择：${activeEvent.interaction.choices[selectedChoice]}`
        : activeEvent.interaction.type === "text" && eventText.trim()
          ? `你的策略：${eventText.trim()}`
          : `本次投入 ${allocatedEnergy} 点精力。`;

    setResult({
      title: `${activeEvent.shortTitle} 已结算`,
      summary: interactionSummary,
      effects: activeEvent.expectedEffects.map((effect) => effect.label)
    });
    setActiveEventId(null);
  }

  function closeResult() {
    setResult(null);
    continueQueue([], suddenQueue);
  }

  function cancelActiveEvent() {
    setActiveEventId(null);
    if (suddenQueue.length > 0) {
      continueQueue([], suddenQueue);
    }
  }

  const statusText =
    pressure >= 70
      ? "压力偏高，适合安排恢复"
      : debuffs.length > 0
        ? "熬夜后效率下降"
        : remainingEnergy <= 3
          ? "精力不足，谨慎投入"
          : "状态稳定，可推进目标";

  return (
    <main className="game-shell">
      <SceneBackground dayPart={dayPart} />
      <div className="hud-layer" aria-hidden={blocking ? "true" : "false"}>
        <TopHud
          day={day}
          dayPart={dayPart}
          currentGoal={currentGoal}
          onGoalClick={() => openPanel("goals")}
        />
        <LeftNav activePanel={activePanel} onOpenPanel={openPanel} />
        <PlayerStatusPanel
          remainingEnergy={remainingEnergy}
          dailyMax={dailyMax}
          mental={mental}
          pressure={pressure}
          debuffs={debuffs}
          statusText={statusText}
        />
        <ActiveEventBar events={visibleEvents} remainingEnergy={remainingEnergy} onOpenEvent={openEvent} />
        <button className="end-turn" type="button" onClick={endTurn}>
          <img src={uiAssets.endTurn} alt="" />
          <span>结束回合</span>
          <ChevronRight size={22} />
        </button>
      </div>

      {activePanel && (
        <InfoDrawer
          panel={activePanel}
          selectedGoal={selectedGoal}
          selectedNotification={selectedNotification}
          selectedMail={selectedMail}
          onClose={() => setActivePanel(null)}
          onSelectGoal={(goalId) => {
            setSelectedGoalId(goalId);
            const goal = goals.find((item) => item.id === goalId);
            if (goal && goal.status !== "completed" && goal.status !== "locked") {
              setCurrentGoalId(goalId);
            }
          }}
          onSelectNotification={setSelectedNotificationId}
          onSelectMail={setSelectedMailId}
        />
      )}

      {currentPassive && <PassiveEventModal event={currentPassive} onClose={closePassiveEvent} />}
      {currentSudden && (
        <SuddenEventPrompt event={currentSudden} onHandleNow={handleSuddenEventNow} onPostpone={postponeSuddenEvent} />
      )}
      {activeEvent && (
        <ActiveEventModal
          event={activeEvent}
          allocatedEnergy={allocatedEnergy}
          remainingEnergy={remainingEnergy}
          eventText={eventText}
          selectedChoice={selectedChoice}
          onEnergyChange={setAllocatedEnergy}
          onTextChange={setEventText}
          onChoiceChange={setSelectedChoice}
          onCancel={cancelActiveEvent}
          onConfirm={confirmActiveEvent}
        />
      )}
      {restChoiceOpen && (
        <RestChoiceModal
          remainingEnergy={remainingEnergy}
          onRest={restUntilMorning}
          onLateNight={enterLateNight}
          onCancel={() => setRestChoiceOpen(false)}
        />
      )}
      {result && <ResultModal result={result} onClose={closeResult} />}
    </main>
  );
}

function SceneBackground({ dayPart }: { dayPart: DayPart }) {
  const meta = dayPartMeta[dayPart];
  return (
    <div className={`scene-background scene-${dayPart}`}>
      <img src={meta.background} alt="" />
      <div className="scene-wash" />
      <div className="scene-grain" />
      <div className="scene-caption">
        <span>{meta.label}</span>
        <strong>{meta.atmosphere}</strong>
      </div>
    </div>
  );
}

function TopHud({
  day,
  dayPart,
  currentGoal,
  onGoalClick
}: {
  day: number;
  dayPart: DayPart;
  currentGoal: GoalCard;
  onGoalClick: () => void;
}) {
  return (
    <header className="top-hud">
      <div className="top-tools">
        <button type="button" title="设置">
          <img src={uiAssets.settings} alt="" />
          <span>设置</span>
        </button>
        <button type="button" title="BGM">
          <img src={uiAssets.bgm} alt="" />
          <span>BGM</span>
        </button>
      </div>

      <button className="current-goal" type="button" onClick={onGoalClick}>
        <img src={uiAssets.goal} alt="" />
        <span>当前目标：</span>
        <strong>{currentGoal.title}</strong>
      </button>

      <div className="time-block">
        <Clock3 size={22} />
        <span>第 {day} 天</span>
        <strong>
          {dayPartMeta[dayPart].label} {dayPartMeta[dayPart].displayTime}
        </strong>
      </div>

    </header>
  );
}

function LeftNav({ activePanel, onOpenPanel }: { activePanel: PanelId | null; onOpenPanel: (panel: PanelId) => void }) {
  const items: Array<{ id: PanelId; label: string; icon: JSX.Element }> = [
    { id: "goals", label: "目标栏", icon: <img src={uiAssets.goal} alt="" /> },
    { id: "notifications", label: "通知", icon: <img src={uiAssets.notification} alt="" /> },
    { id: "mail", label: "邮件", icon: <img src={uiAssets.mail} alt="" /> }
  ];

  return (
    <nav className="left-nav" aria-label="功能栏">
      {items.map((item) => (
        <button
          key={item.id}
          className={activePanel === item.id ? "active" : ""}
          type="button"
          onClick={() => onOpenPanel(item.id)}
        >
          {item.icon}
          <span>{item.label}</span>
        </button>
      ))}
    </nav>
  );
}

function PlayerStatusPanel({
  remainingEnergy,
  dailyMax,
  mental,
  pressure,
  debuffs,
  statusText
}: {
  remainingEnergy: number;
  dailyMax: number;
  mental: number;
  pressure: number;
  debuffs: string[];
  statusText: string;
}) {
  return (
    <aside className="player-status">
      <div className="avatar-seal">
        <img src={playerPortrait} alt="" />
      </div>
      <div>
        <h2>林知远</h2>
        <p>{statusText}</p>
        <dl>
          <div>
            <dt>精力</dt>
            <dd>
              {remainingEnergy}/{dailyMax}
            </dd>
          </div>
          <div>
            <dt>精神</dt>
            <dd>{mental}</dd>
          </div>
          <div>
            <dt>压力</dt>
            <dd>{pressure}</dd>
          </div>
        </dl>
        <span className={debuffs.length > 0 ? "status-tag danger" : "status-tag"}>{debuffs[0] ?? "无异常状态"}</span>
      </div>
    </aside>
  );
}

function ActiveEventBar({
  events,
  remainingEnergy,
  onOpenEvent
}: {
  events: ActiveEvent[];
  remainingEnergy: number;
  onOpenEvent: (event: ActiveEvent) => void;
}) {
  return (
    <section className="event-bar" aria-label="主动事件">
      <div className="event-bar-title">
        <span>主动事件</span>
        <small>点击卡片决定当前行为</small>
      </div>
      <div className="event-cards">
        {events.map((event, index) => {
          const disabled = remainingEnergy < event.minEnergy;
          return (
            <button
              key={event.id}
              className={`event-card ${event.kind === "sudden_active" ? "event-card-sudden" : "event-card-routine"}`}
              type="button"
              onClick={() => onOpenEvent(event)}
              disabled={disabled}
            >
              <div className="event-thumb">
                <img src={event.imageUrl} alt="" />
                <span className="event-icon">{getEventIcon(event)}</span>
              </div>
              <div className="event-card-copy">
                <span className="event-index">ACTION {String(index + 1).padStart(2, "0")}</span>
                <strong>{event.shortTitle}</strong>
                <span className="event-type">{event.kind === "sudden_active" ? "突发主动" : "常规主动"}</span>
                <small className="event-cost">
                  精力 {event.minEnergy}-{event.maxEnergy}
                </small>
                {event.expiresAtText && <em>{event.expiresAtText}</em>}
              </div>
            </button>
          );
        })}
        {Array.from({ length: Math.max(0, 4 - events.length) }).map((_, index) => (
          <div className="event-slot-empty" key={`empty-${index}`}>
            <span>空余行动槽</span>
          </div>
        ))}
      </div>
    </section>
  );
}

function InfoDrawer({
  panel,
  selectedGoal,
  selectedNotification,
  selectedMail,
  onClose,
  onSelectGoal,
  onSelectNotification,
  onSelectMail
}: {
  panel: PanelId;
  selectedGoal: GoalCard;
  selectedNotification: NotificationCard;
  selectedMail: MailCard;
  onClose: () => void;
  onSelectGoal: (goalId: string) => void;
  onSelectNotification: (notificationId: string) => void;
  onSelectMail: (mailId: string) => void;
}) {
  const title = panel === "goals" ? "目标栏" : panel === "notifications" ? "通知" : "邮件";

  return (
    <aside className="info-drawer">
      <div className="drawer-header">
        <div>
          <span>信息面板</span>
          <h2>{title}</h2>
        </div>
        <button type="button" onClick={onClose} title="关闭">
          <X size={20} />
        </button>
      </div>

      {panel === "goals" && <GoalPanel selectedGoal={selectedGoal} onSelectGoal={onSelectGoal} />}
      {panel === "notifications" && (
        <NotificationPanel selectedNotification={selectedNotification} onSelectNotification={onSelectNotification} />
      )}
      {panel === "mail" && <MailPanel selectedMail={selectedMail} onSelectMail={onSelectMail} />}
    </aside>
  );
}

function GoalPanel({ selectedGoal, onSelectGoal }: { selectedGoal: GoalCard; onSelectGoal: (goalId: string) => void }) {
  return (
    <div className="drawer-grid">
      <div className="drawer-list">
        {goals.map((goal) => (
          <button
            key={goal.id}
            className={selectedGoal.id === goal.id ? "list-card active" : "list-card"}
            type="button"
            onClick={() => onSelectGoal(goal.id)}
          >
            <span>{goal.status === "locked" ? "未解锁" : goal.status === "completed" ? "完成" : "可追踪"}</span>
            <strong>{goal.title}</strong>
            <progress value={goal.progress} max={100} />
          </button>
        ))}
      </div>
      <div className="drawer-detail">
        <span className="panel-kicker">当前查看</span>
        <h3>{selectedGoal.title}</h3>
        <p>{selectedGoal.description}</p>
        <section>
          <h4>阶段任务</h4>
          <ul>
            {selectedGoal.milestones.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>
        <section className="two-column">
          <div>
            <h4>收益</h4>
            {selectedGoal.rewardsPreview.map((item) => (
              <span key={item} className="pill gain">
                {item}
              </span>
            ))}
          </div>
          <div>
            <h4>风险</h4>
            {selectedGoal.risksPreview.map((item) => (
              <span key={item} className="pill risk">
                {item}
              </span>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

function NotificationPanel({
  selectedNotification,
  onSelectNotification
}: {
  selectedNotification: NotificationCard;
  onSelectNotification: (notificationId: string) => void;
}) {
  return (
    <div className="drawer-grid">
      <div className="drawer-list">
        {notifications.map((notification) => (
          <button
            key={notification.id}
            className={selectedNotification.id === notification.id ? "list-card active" : "list-card"}
            type="button"
            onClick={() => onSelectNotification(notification.id)}
          >
            <span>{sourceLabel(notification.source)} · {priorityLabel(notification.priority)}</span>
            <strong>{notification.title}</strong>
            <small>{formatTimestamp(notification.createdAt)}</small>
          </button>
        ))}
      </div>
      <div className="drawer-detail">
        <span className={`priority priority-${selectedNotification.priority}`}>{priorityLabel(selectedNotification.priority)}</span>
        <h3>{selectedNotification.title}</h3>
        <p>{selectedNotification.body}</p>
        <section>
          <h4>来源</h4>
          <span className="pill neutral">{sourceLabel(selectedNotification.source)}</span>
          <span className="pill neutral">{formatTimestamp(selectedNotification.createdAt)}</span>
        </section>
      </div>
    </div>
  );
}

function MailPanel({ selectedMail, onSelectMail }: { selectedMail: MailCard; onSelectMail: (mailId: string) => void }) {
  return (
    <div className="drawer-grid">
      <div className="drawer-list">
        {mails.map((mail) => (
          <button
            key={mail.id}
            className={selectedMail.id === mail.id ? "list-card active" : "list-card"}
            type="button"
            onClick={() => onSelectMail(mail.id)}
          >
            <span>{mail.fromName}</span>
            <strong>{mail.subject}</strong>
            <small>{mail.preview}</small>
          </button>
        ))}
      </div>
      <div className="drawer-detail">
        <span className="panel-kicker">来自：{selectedMail.fromName}</span>
        <h3>{selectedMail.subject}</h3>
        <p>{selectedMail.body}</p>
        {selectedMail.relatedEventId && <span className="mail-note">相关行动会通过突发主动事件进入事件栏。</span>}
      </div>
    </div>
  );
}

function PassiveEventModal({ event, onClose }: { event: PassiveEvent; onClose: () => void }) {
  return (
    <div className="modal-screen">
      <article className="event-modal passive-modal">
        <img src={event.imageUrl} alt="" className="event-image" />
        <div className="event-copy">
          <span className="modal-label">被动事件 · {sourceLabel(event.source)}</span>
          <h2>{event.title}</h2>
          <p>{event.description}</p>
          <div className="effect-list">
            {event.effects.map((effect) => (
              <span key={effect}>{effect}</span>
            ))}
          </div>
          <button className="primary-action" type="button" onClick={onClose}>
            结束事件
          </button>
        </div>
      </article>
    </div>
  );
}

function SuddenEventPrompt({
  event,
  onHandleNow,
  onPostpone
}: {
  event: ActiveEvent;
  onHandleNow: () => void;
  onPostpone: () => void;
}) {
  return (
    <div className="modal-screen">
      <article className="event-modal sudden-modal">
        <img src={event.imageUrl} alt="" className="event-image" />
        <div className="event-copy">
          <span className="modal-label">突发主动事件</span>
          <h2>{event.title}</h2>
          <p>{event.description}</p>
          <div className="effect-list">
            <span>可立刻处理</span>
            <span>也可放回事件栏</span>
            {event.expiresAtText && <span>过期：{event.expiresAtText}</span>}
          </div>
          <div className="modal-actions">
            <button className="secondary-action" type="button" onClick={onPostpone}>
              放一放
            </button>
            <button className="primary-action" type="button" onClick={onHandleNow}>
              立刻处理
            </button>
          </div>
        </div>
      </article>
    </div>
  );
}

function ActiveEventModal({
  event,
  allocatedEnergy,
  remainingEnergy,
  eventText,
  selectedChoice,
  onEnergyChange,
  onTextChange,
  onChoiceChange,
  onCancel,
  onConfirm
}: {
  event: ActiveEvent;
  allocatedEnergy: number;
  remainingEnergy: number;
  eventText: string;
  selectedChoice: number;
  onEnergyChange: (value: number) => void;
  onTextChange: (value: string) => void;
  onChoiceChange: (value: number) => void;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const maxAllowed = Math.min(event.maxEnergy, remainingEnergy);
  const canConfirm = allocatedEnergy >= event.minEnergy && allocatedEnergy <= maxAllowed;

  function setEnergy(value: number) {
    onEnergyChange(Math.min(event.maxEnergy, Math.max(event.minEnergy, value)));
  }

  return (
    <div className="modal-screen">
      <article className="event-modal active-modal">
        <img src={event.imageUrl} alt="" className="event-image" />
        <div className="event-copy">
          <span className="modal-label">{event.kind === "sudden_active" ? "突发主动事件" : "主动事件"}</span>
          <h2>{event.title}</h2>
          <p>{event.description}</p>
          <div className="tag-row">
            {event.tags.map((tag) => (
              <span key={tag}>{tag}</span>
            ))}
          </div>
          <section className="energy-box">
            <div>
              <h3>精力分配区</h3>
              <p>
                已分配 {allocatedEnergy} / 当天剩余 {remainingEnergy}
              </p>
            </div>
            <div className="energy-controls">
              <button type="button" onClick={() => setEnergy(allocatedEnergy - 1)}>
                <Minus size={16} />
              </button>
              <input
                type="range"
                min={event.minEnergy}
                max={event.maxEnergy}
                value={allocatedEnergy}
                onChange={(item) => setEnergy(Number(item.target.value))}
              />
              <button type="button" onClick={() => setEnergy(allocatedEnergy + 1)}>
                <Plus size={16} />
              </button>
            </div>
            {!canConfirm && <strong>精力不足，不能确认此行动。</strong>}
          </section>

          <section className="interaction-box">
            <h3>{event.interaction.type === "choice" ? event.interaction.prompt : event.interaction.prompt ?? "行动意图"}</h3>
            {event.interaction.type === "choice" ? (
              <div className="choice-grid">
                {event.interaction.choices.map((choice, index) => (
                  <button
                    key={choice}
                    className={selectedChoice === index ? "active" : ""}
                    type="button"
                    onClick={() => onChoiceChange(index)}
                  >
                    {choice}
                  </button>
                ))}
              </div>
            ) : event.interaction.type === "text" ? (
              <textarea
                value={eventText}
                placeholder={event.interaction.placeholder}
                onChange={(item) => onTextChange(item.target.value)}
              />
            ) : (
              <p>投入越高，推进越快，但压力也会更明显。</p>
            )}
          </section>

          <div className="preview-row">
            {event.expectedEffects.map((effect) => (
              <span key={effect.label} className={`preview ${effect.tone}`}>
                {effect.label}
              </span>
            ))}
          </div>

          <div className="modal-actions">
            <button className="secondary-action" type="button" onClick={onCancel}>
              取消
            </button>
            <button className="primary-action" type="button" disabled={!canConfirm} onClick={onConfirm}>
              确认行动
            </button>
          </div>
        </div>
      </article>
    </div>
  );
}

function RestChoiceModal({
  remainingEnergy,
  onRest,
  onLateNight,
  onCancel
}: {
  remainingEnergy: number;
  onRest: () => void;
  onLateNight: () => void;
  onCancel: () => void;
}) {
  return (
    <div className="modal-screen">
      <article className="small-modal">
        <span className="modal-label">晚上结束</span>
        <h2>是否进入凌晨？</h2>
        <p>今天还剩 {remainingEnergy} 点精力。休息会进入次日早上；熬夜会保留剩余精力进入凌晨，但触发次日 debuff。</p>
        <div className="modal-actions">
          <button className="secondary-action" type="button" onClick={onCancel}>
            返回
          </button>
          <button className="secondary-action" type="button" onClick={onLateNight}>
            <Moon size={17} />
            进入凌晨
          </button>
          <button className="primary-action" type="button" onClick={onRest}>
            <SunMedium size={17} />
            休息到明早
          </button>
        </div>
      </article>
    </div>
  );
}

function ResultModal({ result, onClose }: { result: ActionResult; onClose: () => void }) {
  return (
    <div className="modal-screen">
      <article className="small-modal result-modal">
        <span className="modal-label">行动结果</span>
        <h2>{result.title}</h2>
        <p>{result.summary}</p>
        <div className="effect-list">
          {result.effects.map((effect) => (
            <span key={effect}>{effect}</span>
          ))}
        </div>
        <button className="primary-action" type="button" onClick={onClose}>
          <Check size={17} />
          收下结果
        </button>
      </article>
    </div>
  );
}
