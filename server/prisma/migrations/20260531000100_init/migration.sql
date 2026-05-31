CREATE TABLE "Playthrough" (
    "id" TEXT NOT NULL,
    "userId" TEXT,
    "status" TEXT NOT NULL DEFAULT 'active',
    "worldVersion" INTEGER NOT NULL DEFAULT 1,
    "currentDay" INTEGER NOT NULL DEFAULT 1,
    "currentDayPart" TEXT NOT NULL DEFAULT 'morning',
    "currentNodeId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Playthrough_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "WorldSnapshot" (
    "id" TEXT NOT NULL,
    "playthroughId" TEXT NOT NULL,
    "version" INTEGER NOT NULL,
    "stateJson" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "WorldSnapshot_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "WorldEvent" (
    "id" TEXT NOT NULL,
    "playthroughId" TEXT NOT NULL,
    "version" INTEGER NOT NULL,
    "eventType" TEXT NOT NULL,
    "eventPayloadJson" JSONB NOT NULL,
    "causationId" TEXT,
    "correlationId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "WorldEvent_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Task" (
    "id" TEXT NOT NULL,
    "playthroughId" TEXT NOT NULL,
    "taskType" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'queued',
    "inputJson" JSONB NOT NULL,
    "resultJson" JSONB,
    "errorJson" JSONB,
    "retryCount" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Task_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "Playthrough_userId_idx" ON "Playthrough"("userId");
CREATE INDEX "Playthrough_status_idx" ON "Playthrough"("status");
CREATE UNIQUE INDEX "WorldSnapshot_playthroughId_version_key" ON "WorldSnapshot"("playthroughId", "version");
CREATE INDEX "WorldSnapshot_playthroughId_createdAt_idx" ON "WorldSnapshot"("playthroughId", "createdAt");
CREATE INDEX "WorldEvent_playthroughId_version_idx" ON "WorldEvent"("playthroughId", "version");
CREATE INDEX "WorldEvent_eventType_idx" ON "WorldEvent"("eventType");
CREATE INDEX "WorldEvent_causationId_idx" ON "WorldEvent"("causationId");
CREATE INDEX "WorldEvent_correlationId_idx" ON "WorldEvent"("correlationId");
CREATE INDEX "Task_playthroughId_status_idx" ON "Task"("playthroughId", "status");
CREATE INDEX "Task_taskType_idx" ON "Task"("taskType");

ALTER TABLE "WorldSnapshot" ADD CONSTRAINT "WorldSnapshot_playthroughId_fkey" FOREIGN KEY ("playthroughId") REFERENCES "Playthrough"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "WorldEvent" ADD CONSTRAINT "WorldEvent_playthroughId_fkey" FOREIGN KEY ("playthroughId") REFERENCES "Playthrough"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Task" ADD CONSTRAINT "Task_playthroughId_fkey" FOREIGN KEY ("playthroughId") REFERENCES "Playthrough"("id") ON DELETE CASCADE ON UPDATE CASCADE;
