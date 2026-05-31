import { prisma } from "../src/db/prisma.js";
import { createInitialWorldState } from "../src/domain/worldState.js";

async function main() {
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

  console.log(`Seeded playthrough ${playthrough.id}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
