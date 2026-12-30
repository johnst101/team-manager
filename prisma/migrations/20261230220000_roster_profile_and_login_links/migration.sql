-- CreateEnum
CREATE TYPE "BattingSide" AS ENUM ('R', 'L', 'S');

-- CreateEnum
CREATE TYPE "ThrowingHand" AS ENUM ('R', 'L');

-- Backfill: phone becomes required; existing rows with no phone get an empty
-- string until the player/manager fills it in on their profile.
UPDATE "Player" SET "phone" = '' WHERE "phone" IS NULL;

-- AlterTable
ALTER TABLE "Player" DROP COLUMN "passwordHash",
ADD COLUMN     "bats" "BattingSide",
ADD COLUMN     "jerseyNumber" INTEGER,
ADD COLUMN     "throws" "ThrowingHand",
ALTER COLUMN "phone" SET NOT NULL;

-- CreateTable
CREATE TABLE "LoginToken" (
    "id" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "playerId" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "usedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "LoginToken_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "LoginToken_tokenHash_key" ON "LoginToken"("tokenHash");

-- CreateIndex
CREATE INDEX "LoginToken_playerId_idx" ON "LoginToken"("playerId");

-- CreateIndex
CREATE UNIQUE INDEX "Player_jerseyNumber_key" ON "Player"("jerseyNumber");

-- AddForeignKey
ALTER TABLE "LoginToken" ADD CONSTRAINT "LoginToken_playerId_fkey" FOREIGN KEY ("playerId") REFERENCES "Player"("id") ON DELETE CASCADE ON UPDATE CASCADE;
