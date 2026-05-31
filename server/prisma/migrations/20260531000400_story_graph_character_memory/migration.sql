CREATE TABLE "StoryNode" (
    "id" TEXT NOT NULL,
    "chapter" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "nodeType" TEXT NOT NULL,
    "entryText" TEXT NOT NULL,
    "conditionsJson" JSONB,
    "effectsPresetJson" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "StoryNode_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "StoryEdge" (
    "id" TEXT NOT NULL,
    "fromNodeId" TEXT NOT NULL,
    "toNodeId" TEXT NOT NULL,
    "priority" INTEGER NOT NULL DEFAULT 0,
    "conditionsJson" JSONB NOT NULL,
    "autoTrigger" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "StoryEdge_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "CharacterProfile" (
    "id" TEXT NOT NULL,
    "displayName" TEXT NOT NULL,
    "role" TEXT NOT NULL,
    "personaJson" JSONB NOT NULL,
    "voiceStyle" TEXT NOT NULL,
    "publicProfile" TEXT NOT NULL,
    "privateFlagsJson" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CharacterProfile_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "CharacterMemory" (
    "id" TEXT NOT NULL,
    "playthroughId" TEXT NOT NULL,
    "characterId" TEXT NOT NULL,
    "memoryType" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "sourceEventIdsJson" JSONB NOT NULL,
    "salience" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CharacterMemory_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "StoryNode_chapter_idx" ON "StoryNode"("chapter");
CREATE INDEX "StoryNode_nodeType_idx" ON "StoryNode"("nodeType");
CREATE UNIQUE INDEX "StoryEdge_fromNodeId_toNodeId_key" ON "StoryEdge"("fromNodeId", "toNodeId");
CREATE INDEX "StoryEdge_fromNodeId_priority_idx" ON "StoryEdge"("fromNodeId", "priority");
CREATE INDEX "StoryEdge_toNodeId_idx" ON "StoryEdge"("toNodeId");
CREATE INDEX "CharacterProfile_role_idx" ON "CharacterProfile"("role");
CREATE INDEX "CharacterMemory_playthroughId_characterId_idx" ON "CharacterMemory"("playthroughId", "characterId");
CREATE INDEX "CharacterMemory_characterId_memoryType_idx" ON "CharacterMemory"("characterId", "memoryType");

ALTER TABLE "StoryEdge" ADD CONSTRAINT "StoryEdge_fromNodeId_fkey" FOREIGN KEY ("fromNodeId") REFERENCES "StoryNode"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "StoryEdge" ADD CONSTRAINT "StoryEdge_toNodeId_fkey" FOREIGN KEY ("toNodeId") REFERENCES "StoryNode"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "CharacterMemory" ADD CONSTRAINT "CharacterMemory_playthroughId_fkey" FOREIGN KEY ("playthroughId") REFERENCES "Playthrough"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "CharacterMemory" ADD CONSTRAINT "CharacterMemory_characterId_fkey" FOREIGN KEY ("characterId") REFERENCES "CharacterProfile"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
