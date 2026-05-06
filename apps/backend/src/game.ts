import { GAME_CONFIG, type GameState } from "@hamster/shared";
import { findUpgrade, upgradeStepCost } from "@hamster/shared";
import type { PrismaClient, User, UserUpgrade } from "@prisma/client";

const MS_PER_SEC = 1000;
const SEC_PER_HOUR = 3600;

/**
 * Внутреннее представление состояния игрока — то, что хранится в БД,
 * плюс уже-учтённые offline-доходы / регенерация энергии.
 */
export interface ResolvedUser {
  user: User;
  /** Сколько монет добавилось за offline-период (для UI «вернулся, тебе нафармилось +X»). */
  offlineEarned: number;
}

/** Пересчитывает энергию на момент `now` (мс), не превышая maxEnergy. */
export function regenEnergy(user: Pick<User, "energy" | "maxEnergy" | "energyRegenPerSec" | "energyUpdatedAt">, now: Date): number {
  const dtSec = Math.max(0, (now.getTime() - user.energyUpdatedAt.getTime()) / MS_PER_SEC);
  const next = user.energy + dtSec * user.energyRegenPerSec;
  return Math.min(user.maxEnergy, next);
}

/** Считает offline-фарм с прошлого `lastSeenAt`, кепом по offlineFarmCapHours. */
export function computeOfflineEarn(user: Pick<User, "profitPerHour" | "lastSeenAt">, now: Date): number {
  if (user.profitPerHour <= 0) return 0;
  const elapsedSec = Math.max(0, (now.getTime() - user.lastSeenAt.getTime()) / MS_PER_SEC);
  const cappedSec = Math.min(elapsedSec, GAME_CONFIG.offlineFarmCapHours * SEC_PER_HOUR);
  return user.profitPerHour * (cappedSec / SEC_PER_HOUR);
}

/**
 * Достаёт пользователя по telegramId, создаёт если нет.
 * Применяет offline-фарм и регенерацию энергии, обновляет lastSeenAt и сохраняет.
 *
 * Возвращает обновлённого user-а и сколько монет начислено за offline.
 */
export async function loadOrCreateUser(
  prisma: PrismaClient,
  payload: {
    telegramId: bigint;
    username: string | null;
    firstName: string;
    lastName: string | null;
    photoUrl: string | null;
  },
): Promise<ResolvedUser> {
  const now = new Date();
  const existing = await prisma.user.findUnique({ where: { telegramId: payload.telegramId } });

  if (!existing) {
    const created = await prisma.user.create({
      data: {
        telegramId: payload.telegramId,
        username: payload.username ?? undefined,
        firstName: payload.firstName,
        lastName: payload.lastName ?? undefined,
        photoUrl: payload.photoUrl ?? undefined,
        balance: 0,
        profitPerHour: GAME_CONFIG.initialProfitPerHour,
        earnPerTap: GAME_CONFIG.initialEarnPerTap,
        maxEnergy: GAME_CONFIG.initialMaxEnergy,
        energyRegenPerSec: GAME_CONFIG.energyRegenPerSec,
        energy: GAME_CONFIG.initialMaxEnergy,
        energyUpdatedAt: now,
        lastSeenAt: now,
      },
    });
    return { user: created, offlineEarned: 0 };
  }

  const offlineEarned = computeOfflineEarn(existing, now);
  const newEnergy = regenEnergy(existing, now);

  // Обновляем профильные поля если в Telegram сменилось имя/юзернейм.
  const profileChanged =
    existing.username !== payload.username ||
    existing.firstName !== payload.firstName ||
    existing.lastName !== payload.lastName ||
    existing.photoUrl !== payload.photoUrl;

  const updated = await prisma.user.update({
    where: { id: existing.id },
    data: {
      balance: existing.balance + offlineEarned,
      energy: newEnergy,
      energyUpdatedAt: now,
      lastSeenAt: now,
      ...(profileChanged
        ? {
            username: payload.username ?? null,
            firstName: payload.firstName,
            lastName: payload.lastName ?? null,
            photoUrl: payload.photoUrl ?? null,
          }
        : {}),
    },
  });

  return { user: updated, offlineEarned };
}

/** Применяет тапы. Возвращает обновлённого user-а и сколько фактически приняли. */
export async function applyTaps(
  prisma: PrismaClient,
  userId: string,
  requestedTaps: number,
): Promise<{ user: User; accepted: number; earnedCoins: number }> {
  if (requestedTaps <= 0) {
    const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
    return { user, accepted: 0, earnedCoins: 0 };
  }
  const taps = Math.min(requestedTaps, GAME_CONFIG.maxTapsPerBatch);
  const now = new Date();

  // Транзакция: читаем, считаем, обновляем.
  return prisma.$transaction(async (tx) => {
    const user = await tx.user.findUniqueOrThrow({ where: { id: userId } });
    const energyNow = regenEnergy(user, now);
    const accepted = Math.min(taps, Math.floor(energyNow));
    const earnedCoins = accepted * user.earnPerTap;
    if (accepted === 0) {
      // Энергия не успела восстановиться — просто записываем регенерацию.
      const u2 = await tx.user.update({
        where: { id: userId },
        data: { energy: energyNow, energyUpdatedAt: now, lastSeenAt: now },
      });
      return { user: u2, accepted: 0, earnedCoins: 0 };
    }
    const u2 = await tx.user.update({
      where: { id: userId },
      data: {
        balance: user.balance + earnedCoins,
        energy: energyNow - accepted,
        energyUpdatedAt: now,
        lastSeenAt: now,
      },
    });
    return { user: u2, accepted, earnedCoins };
  });
}

/** Покупка/прокачка апгрейда на +1 уровень. */
export async function buyUpgrade(
  prisma: PrismaClient,
  userId: string,
  upgradeId: string,
): Promise<{ user: User; level: number }> {
  const def = findUpgrade(upgradeId);
  if (!def) throw new GameError("unknown upgrade", 404);

  return prisma.$transaction(async (tx) => {
    const user = await tx.user.findUniqueOrThrow({ where: { id: userId } });
    const existing = await tx.userUpgrade.findUnique({
      where: { userId_upgradeId: { userId, upgradeId } },
    });
    const currentLevel = existing?.level ?? 0;
    const { cost, profitDelta } = upgradeStepCost(def, currentLevel);

    if (user.balance < cost) {
      throw new GameError("not enough coins", 400);
    }

    const now = new Date();
    const energyNow = regenEnergy(user, now);

    const newUser = await tx.user.update({
      where: { id: userId },
      data: {
        balance: user.balance - cost,
        profitPerHour: user.profitPerHour + profitDelta,
        energy: energyNow,
        energyUpdatedAt: now,
        lastSeenAt: now,
      },
    });

    if (existing) {
      await tx.userUpgrade.update({
        where: { id: existing.id },
        data: { level: existing.level + 1 },
      });
    } else {
      await tx.userUpgrade.create({
        data: { userId, upgradeId, level: 1 },
      });
    }

    return { user: newUser, level: currentLevel + 1 };
  });
}

const ONE_DAY_MS = 24 * 60 * 60 * 1000;

/** Ежедневный бонус. Если прошло 24+ часов и <48 — стрик растёт; если >48 — стрик сбрасывается. */
export async function claimDaily(
  prisma: PrismaClient,
  userId: string,
): Promise<{ user: User; reward: number; newStreak: number }> {
  return prisma.$transaction(async (tx) => {
    const user = await tx.user.findUniqueOrThrow({ where: { id: userId } });
    const now = new Date();
    if (user.lastDailyAt) {
      const elapsed = now.getTime() - user.lastDailyAt.getTime();
      if (elapsed < ONE_DAY_MS) {
        throw new GameError("daily already claimed", 400);
      }
    }

    let newStreak = 1;
    if (user.lastDailyAt) {
      const elapsed = now.getTime() - user.lastDailyAt.getTime();
      if (elapsed < 2 * ONE_DAY_MS) {
        newStreak = Math.min(GAME_CONFIG.dailyStreakCap, user.dailyStreak + 1);
      }
    }

    const reward = Math.floor(
      GAME_CONFIG.dailyBaseReward * Math.pow(GAME_CONFIG.dailyStreakMultiplier, newStreak - 1),
    );

    const energyNow = regenEnergy(user, now);
    const updated = await tx.user.update({
      where: { id: userId },
      data: {
        balance: user.balance + reward,
        lastDailyAt: now,
        dailyStreak: newStreak,
        energy: energyNow,
        energyUpdatedAt: now,
        lastSeenAt: now,
      },
    });

    return { user: updated, reward, newStreak };
  });
}

/**
 * Превращает запись из БД в публичное GameState. offlineEarned передаётся отдельно
 * (актуально только при auth/state).
 */
export function toGameState(user: User, opts: { offlineEarned?: number } = {}): GameState {
  const now = new Date();
  const energy = regenEnergy(user, now);
  return {
    balance: user.balance,
    profitPerHour: user.profitPerHour,
    energy,
    maxEnergy: user.maxEnergy,
    energyRegenPerSec: user.energyRegenPerSec,
    earnPerTap: user.earnPerTap,
    serverNow: now.getTime(),
    lastDailyAt: user.lastDailyAt ? user.lastDailyAt.getTime() : null,
    dailyStreak: user.dailyStreak,
    offlineEarned: opts.offlineEarned ?? 0,
  };
}

export interface UpgradeView {
  id: string;
  name: string;
  description: string;
  category: string;
  emoji: string;
  level: number;
  /** Стоимость следующего уровня. */
  nextCost: number;
  /** Прирост profitPerHour при следующем уровне. */
  nextProfitDelta: number;
  /** Текущий вклад в profitPerHour (накопленный). */
  currentProfit: number;
}

export function buildUpgradesView(
  upgradeRows: Pick<UserUpgrade, "upgradeId" | "level">[],
): UpgradeView[] {
  const byId = new Map(upgradeRows.map((u) => [u.upgradeId, u.level]));
  return findAllUpgrades().map((def) => {
    const level = byId.get(def.id) ?? 0;
    const { cost, profitDelta } = upgradeStepCost(def, level);
    let currentProfit = 0;
    for (let i = 0; i < level; i += 1) {
      currentProfit += Math.floor(def.baseProfit * Math.pow(def.profitMultiplier, i));
    }
    return {
      id: def.id,
      name: def.name,
      description: def.description,
      category: def.category,
      emoji: def.emoji,
      level,
      nextCost: cost,
      nextProfitDelta: profitDelta,
      currentProfit,
    };
  });
}

// Локальный реэкспорт, чтобы не тащить UPGRADES в каждый файл.
import { UPGRADES } from "@hamster/shared";
function findAllUpgrades() {
  return UPGRADES;
}

export class GameError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number = 400,
  ) {
    super(message);
    this.name = "GameError";
  }
}
