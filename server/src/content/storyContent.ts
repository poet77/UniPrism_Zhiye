import type { CharacterProfileDefinition } from "../domain/characterMemory.js";
import type { StoryEdgeDefinition, StoryGraph, StoryNodeDefinition } from "../domain/storyGraph.js";

export const storyNodes: StoryNodeDefinition[] = [
  {
    id: "node_day_1_morning_start",
    chapter: "day_1",
    title: "开学第一天的目标选择",
    nodeType: "opening",
    entryText: "你站在新学期入口，需要把课程基础、作品证据和实验室机会排出优先级。",
    conditions: {
      all: [{ type: "day_min", value: 1 }]
    }
  },
  {
    id: "node_lab_followup_chat",
    chapter: "day_1",
    title: "组会后的师兄复盘",
    nodeType: "conversation",
    entryText: "旁听组会之后，陈越愿意花十分钟帮你拆解实验室的真实工作方式。",
    conditions: {
      all: [
        { type: "flag", key: "attended_lab_meeting", equals: true },
        { type: "relationship_min", characterId: "npc_senior_chenyue", value: 4 }
      ]
    }
  },
  {
    id: "node_lab_topic_unlocked",
    chapter: "day_1",
    title: "可试错研究兴趣出现",
    nodeType: "milestone",
    entryText: "你已经能把组会观察转成一个小而具体的试错方向，而不是泛泛地说想做 AI。",
    conditions: {
      all: [
        { type: "flag", key: "attended_lab_meeting", equals: true },
        { type: "flag", key: "lab_followup_completed", equals: true }
      ]
    },
    effectsPreset: {
      unlockGoalId: "lab_topic"
    }
  },
  {
    id: "node_portfolio_track",
    chapter: "day_1",
    title: "课程作品证据线",
    nodeType: "branch",
    entryText: "课程大作业开始具备展示价值，可以成为联系实验室时的证据材料。",
    conditions: {
      all: [{ type: "flag", key: "portfolio_evidence_started", equals: true }]
    }
  }
];

export const storyEdges: StoryEdgeDefinition[] = [
  {
    id: "edge_start_to_lab_followup",
    fromNodeId: "node_day_1_morning_start",
    toNodeId: "node_lab_followup_chat",
    priority: 100,
    autoTrigger: true,
    conditions: {
      all: [
        { type: "node_unlocked", nodeId: "node_lab_followup_chat" },
        { type: "flag", key: "attended_lab_meeting", equals: true },
        { type: "relationship_min", characterId: "npc_senior_chenyue", value: 4 }
      ]
    }
  },
  {
    id: "edge_lab_followup_to_topic",
    fromNodeId: "node_lab_followup_chat",
    toNodeId: "node_lab_topic_unlocked",
    priority: 90,
    autoTrigger: true,
    conditions: {
      all: [
        { type: "node_unlocked", nodeId: "node_lab_topic_unlocked" },
        { type: "flag", key: "lab_followup_completed", equals: true }
      ]
    }
  },
  {
    id: "edge_start_to_portfolio_track",
    fromNodeId: "node_day_1_morning_start",
    toNodeId: "node_portfolio_track",
    priority: 50,
    autoTrigger: true,
    conditions: {
      all: [
        { type: "node_unlocked", nodeId: "node_portfolio_track" },
        { type: "flag", key: "portfolio_evidence_started", equals: true }
      ]
    }
  }
];

export const characterProfiles: CharacterProfileDefinition[] = [
  {
    id: "npc_senior_chenyue",
    displayName: "陈越",
    role: "senior",
    persona: {
      lab: "AI 实验室",
      priority: "希望新同学先学会拆问题和复盘失败，而不是只展示热情"
    },
    voiceStyle: "温和、具体、偏方法论",
    publicProfile: "实验室师兄，愿意给认真准备过的学生反馈。",
    privateFlags: {
      opens_topic_after_specific_questions: true
    }
  },
  {
    id: "npc_roommate_zhouqi",
    displayName: "周祺",
    role: "roommate",
    persona: {
      habit: "晚上常约游戏",
      boundary: "能接受明确的下线时间"
    },
    voiceStyle: "轻松、直接、有同伴感",
    publicProfile: "室友，能提供恢复和社交线，也可能打乱计划。"
  },
  {
    id: "npc_teacher_wang",
    displayName: "王老师",
    role: "teacher",
    persona: {
      course: "机器学习课程大作业",
      priority: "看重实验设计、失败记录和解释能力"
    },
    voiceStyle: "简短、要求明确",
    publicProfile: "课程老师，会把作业要求提升为作品集机会。"
  }
];

export const defaultStoryGraph: StoryGraph = {
  nodes: storyNodes,
  edges: storyEdges
};

export const storyNodeIds = storyNodes.map((node) => node.id);
