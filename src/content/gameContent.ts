import type { ActiveEvent, DayPart, DayPartMeta, GoalCard, MailCard, NotificationCard, PassiveEvent } from "../domain/types";

export const backgroundCampus = new URL("../assets/anime/background-campus.png", import.meta.url).href;
const eventGpaStudy = new URL("../assets/anime/events/gpa-study.png", import.meta.url).href;
const eventLibraryStudy = new URL("../assets/anime/events/library-study.png", import.meta.url).href;
const eventLabMeeting = new URL("../assets/anime/events/lab-meeting.png", import.meta.url).href;
const eventDormGame = new URL("../assets/anime/events/dorm-game.png", import.meta.url).href;

export const playerPortrait = new URL("../assets/anime/player.png", import.meta.url).href;

export const uiAssets = {
  settings: new URL("../assets/anime/icons/settings.png", import.meta.url).href,
  bgm: new URL("../assets/anime/icons/bgm.png", import.meta.url).href,
  goal: new URL("../assets/anime/icons/goal.png", import.meta.url).href,
  notification: new URL("../assets/anime/icons/notification.png", import.meta.url).href,
  mail: new URL("../assets/anime/icons/mail.png", import.meta.url).href,
  player: new URL("../assets/anime/icons/player-icon.png", import.meta.url).href,
  event: new URL("../assets/anime/icons/event.png", import.meta.url).href,
  endTurn: new URL("../assets/anime/icons/end-turn.png", import.meta.url).href
};

export const dayPartOrder: DayPart[] = ["morning", "afternoon", "evening", "late_night"];

export const dayPartMeta: DayPartMeta = {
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

export const goals: GoalCard[] = [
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

export const notifications: NotificationCard[] = [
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

export const mails: MailCard[] = [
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

export const activeEvents: ActiveEvent[] = [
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

export const passiveEvents: PassiveEvent[] = [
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
