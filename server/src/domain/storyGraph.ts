import type { WorldState } from "./worldState.js";

export type StoryNodeType = "opening" | "conversation" | "milestone" | "branch" | "ending";

export type StoryCondition =
  | { type: "flag"; key: string; equals: boolean }
  | { type: "node_unlocked"; nodeId: string }
  | { type: "relationship_min"; characterId: string; value: number }
  | { type: "relationship_max"; characterId: string; value: number }
  | { type: "stat_min"; stat: "mental" | "pressure"; value: number }
  | { type: "stat_max"; stat: "mental" | "pressure"; value: number }
  | { type: "goal"; goalId: string }
  | { type: "day_part"; dayPart: WorldState["time"]["dayPart"] }
  | { type: "day_min"; value: number };

export type StoryConditionGroup = {
  all?: StoryCondition[];
  any?: StoryCondition[];
  none?: StoryCondition[];
};

export type StoryNodeDefinition = {
  id: string;
  chapter: string;
  title: string;
  nodeType: StoryNodeType;
  entryText: string;
  conditions?: StoryConditionGroup;
  effectsPreset?: Record<string, unknown>;
};

export type StoryEdgeDefinition = {
  id: string;
  fromNodeId: string;
  toNodeId: string;
  priority: number;
  autoTrigger: boolean;
  conditions: StoryConditionGroup;
};

export type StoryGraph = {
  nodes: readonly StoryNodeDefinition[];
  edges: readonly StoryEdgeDefinition[];
};

export function evaluateStoryCondition(world: WorldState, condition: StoryCondition): boolean {
  switch (condition.type) {
    case "flag":
      return (world.story.flags[condition.key] ?? false) === condition.equals;
    case "node_unlocked":
      return world.story.unlockedNodeIds.includes(condition.nodeId);
    case "relationship_min":
      return (world.relationships[condition.characterId] ?? 0) >= condition.value;
    case "relationship_max":
      return (world.relationships[condition.characterId] ?? 0) <= condition.value;
    case "stat_min":
      return world.player[condition.stat] >= condition.value;
    case "stat_max":
      return world.player[condition.stat] <= condition.value;
    case "goal":
      return world.goals.currentGoalId === condition.goalId;
    case "day_part":
      return world.time.dayPart === condition.dayPart;
    case "day_min":
      return world.time.day >= condition.value;
  }
}

export function evaluateStoryConditions(world: WorldState, conditions: StoryConditionGroup = {}): boolean {
  if (conditions.all && !conditions.all.every((condition) => evaluateStoryCondition(world, condition))) {
    return false;
  }
  if (conditions.any && conditions.any.length > 0 && !conditions.any.some((condition) => evaluateStoryCondition(world, condition))) {
    return false;
  }
  if (conditions.none && conditions.none.some((condition) => evaluateStoryCondition(world, condition))) {
    return false;
  }
  return true;
}

export function getStoryNode(graph: StoryGraph, nodeId: string): StoryNodeDefinition | undefined {
  return graph.nodes.find((node) => node.id === nodeId);
}

export function getAvailableStoryEdges(
  world: WorldState,
  graph: StoryGraph,
  fromNodeId = world.story.currentNodeId
): StoryEdgeDefinition[] {
  const knownNodeIds = new Set(graph.nodes.map((node) => node.id));

  return graph.edges
    .filter((edge) => edge.fromNodeId === fromNodeId)
    .filter((edge) => knownNodeIds.has(edge.toNodeId))
    .filter((edge) => evaluateStoryConditions(world, edge.conditions))
    .sort((left, right) => right.priority - left.priority || left.id.localeCompare(right.id));
}

export function resolveAutoStoryTransition(world: WorldState, graph: StoryGraph): WorldState {
  const next: WorldState = structuredClone(world);
  const visitedNodeIds = new Set<string>();

  for (let step = 0; step < 8; step += 1) {
    if (visitedNodeIds.has(next.story.currentNodeId)) break;
    visitedNodeIds.add(next.story.currentNodeId);

    const edge = getAvailableStoryEdges(next, graph).find((candidate) => candidate.autoTrigger);
    if (!edge || edge.toNodeId === next.story.currentNodeId) break;

    if (!next.story.unlockedNodeIds.includes(edge.toNodeId)) {
      next.story.unlockedNodeIds.push(edge.toNodeId);
    }
    next.story.currentNodeId = edge.toNodeId;
  }

  return next;
}
