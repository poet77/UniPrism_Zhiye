import { Prisma } from "@prisma/client";

import { characterProfiles, storyEdges, storyNodes } from "../src/content/storyContent.js";
import { prisma } from "../src/db/prisma.js";
import { createInitialWorldState } from "../src/domain/worldState.js";

async function main() {
  for (const node of storyNodes) {
    await prisma.storyNode.upsert({
      where: { id: node.id },
      update: {
        chapter: node.chapter,
        title: node.title,
        nodeType: node.nodeType,
        entryText: node.entryText,
        conditionsJson: node.conditions ? (node.conditions as Prisma.InputJsonValue) : Prisma.JsonNull,
        effectsPresetJson: node.effectsPreset ? (node.effectsPreset as Prisma.InputJsonValue) : Prisma.JsonNull
      },
      create: {
        id: node.id,
        chapter: node.chapter,
        title: node.title,
        nodeType: node.nodeType,
        entryText: node.entryText,
        conditionsJson: node.conditions ? (node.conditions as Prisma.InputJsonValue) : Prisma.JsonNull,
        effectsPresetJson: node.effectsPreset ? (node.effectsPreset as Prisma.InputJsonValue) : Prisma.JsonNull
      }
    });
  }

  for (const edge of storyEdges) {
    await prisma.storyEdge.upsert({
      where: { id: edge.id },
      update: {
        fromNodeId: edge.fromNodeId,
        toNodeId: edge.toNodeId,
        priority: edge.priority,
        autoTrigger: edge.autoTrigger,
        conditionsJson: edge.conditions as Prisma.InputJsonValue
      },
      create: {
        id: edge.id,
        fromNodeId: edge.fromNodeId,
        toNodeId: edge.toNodeId,
        priority: edge.priority,
        autoTrigger: edge.autoTrigger,
        conditionsJson: edge.conditions as Prisma.InputJsonValue
      }
    });
  }

  for (const character of characterProfiles) {
    await prisma.characterProfile.upsert({
      where: { id: character.id },
      update: {
        displayName: character.displayName,
        role: character.role,
        personaJson: character.persona as Prisma.InputJsonValue,
        voiceStyle: character.voiceStyle,
        publicProfile: character.publicProfile,
        privateFlagsJson: character.privateFlags ? (character.privateFlags as Prisma.InputJsonValue) : Prisma.JsonNull
      },
      create: {
        id: character.id,
        displayName: character.displayName,
        role: character.role,
        personaJson: character.persona as Prisma.InputJsonValue,
        voiceStyle: character.voiceStyle,
        publicProfile: character.publicProfile,
        privateFlagsJson: character.privateFlags ? (character.privateFlags as Prisma.InputJsonValue) : Prisma.JsonNull
      }
    });
  }

  const world = createInitialWorldState();
  const playthrough = await prisma.playthrough.create({
    data: {
      worldVersion: 1,
      currentDay: world.time.day,
      currentDayPart: world.time.dayPart,
      currentNodeId: world.story.currentNodeId,
      snapshots: {
        create: {
          version: 1,
          stateJson: world
        }
      },
      events: {
        create: {
          version: 1,
          eventType: "playthrough.created",
          eventPayloadJson: {
            worldVersion: 1
          }
        }
      }
    }
  });

  console.log(`Seeded content definitions and playthrough ${playthrough.id}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
