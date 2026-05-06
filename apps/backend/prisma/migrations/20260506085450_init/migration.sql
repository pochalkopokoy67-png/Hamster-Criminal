-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "telegramId" BIGINT NOT NULL,
    "username" TEXT,
    "firstName" TEXT NOT NULL,
    "lastName" TEXT,
    "photoUrl" TEXT,
    "balance" REAL NOT NULL DEFAULT 0,
    "profitPerHour" REAL NOT NULL DEFAULT 0,
    "earnPerTap" INTEGER NOT NULL DEFAULT 1,
    "maxEnergy" INTEGER NOT NULL DEFAULT 1000,
    "energyRegenPerSec" INTEGER NOT NULL DEFAULT 1,
    "energy" REAL NOT NULL DEFAULT 1000,
    "energyUpdatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastSeenAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastDailyAt" DATETIME,
    "dailyStreak" INTEGER NOT NULL DEFAULT 0,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "UserUpgrade" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "upgradeId" TEXT NOT NULL,
    "level" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "UserUpgrade_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "User_telegramId_key" ON "User"("telegramId");

-- CreateIndex
CREATE INDEX "UserUpgrade_userId_idx" ON "UserUpgrade"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "UserUpgrade_userId_upgradeId_key" ON "UserUpgrade"("userId", "upgradeId");
