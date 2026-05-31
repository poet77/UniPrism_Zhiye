CREATE TABLE "AudioInput" (
    "id" TEXT NOT NULL,
    "playthroughId" TEXT NOT NULL,
    "objectKey" TEXT,
    "mimeType" TEXT NOT NULL,
    "sizeBytes" INTEGER NOT NULL,
    "durationMs" INTEGER,
    "transcript" TEXT NOT NULL,
    "language" TEXT NOT NULL,
    "asrProvider" TEXT NOT NULL,
    "confidence" DOUBLE PRECISION,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AudioInput_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "AudioInput_playthroughId_createdAt_idx" ON "AudioInput"("playthroughId", "createdAt");

ALTER TABLE "AudioInput" ADD CONSTRAINT "AudioInput_playthroughId_fkey" FOREIGN KEY ("playthroughId") REFERENCES "Playthrough"("id") ON DELETE CASCADE ON UPDATE CASCADE;
