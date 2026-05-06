/**
 * Game balance constants and shared game types.
 *
 * Все значения подобраны как стартовая игровая экономика, а не как «защита от взлома».
 * Сервер всё равно валидирует тапы и баланс энергии.
 */

export const GAME_CONFIG = {
  /** Стартовый максимум энергии. */
  initialMaxEnergy: 1000,
  /** Энергия восстанавливается за секунду (1 ед/сек). */
  energyRegenPerSec: 1,
  /** Сколько монет даёт один тап на старте. */
  initialEarnPerTap: 1,
  /** Стартовый пассивный доход (монет/час). */
  initialProfitPerHour: 0,
  /** Максимальное окно offline-фарма, часов. */
  offlineFarmCapHours: 3,
  /** Награда за ежедневный заход (стартовая, потом множится на streak). */
  dailyBaseReward: 500,
  /** Множитель ежедневной награды на день streak-а (cap=10). */
  dailyStreakMultiplier: 1.25,
  dailyStreakCap: 10,
  /** Максимум тапов в одном батче от клиента (анти-спам). */
  maxTapsPerBatch: 500,
} as const;

export interface GameState {
  /** Кол-во монет. */
  balance: number;
  /** Доход в час (накопительный по апгрейдам). */
  profitPerHour: number;
  /** Текущая энергия (на момент серверного now). */
  energy: number;
  /** Максимум энергии. */
  maxEnergy: number;
  /** Скорость восстановления энергии в сек. */
  energyRegenPerSec: number;
  /** Сколько монет за один тап. */
  earnPerTap: number;
  /** UNIX ms — серверное время, относительно которого считается energy. */
  serverNow: number;
  /** UNIX ms — когда последний раз клеймили daily. null если ни разу. */
  lastDailyAt: number | null;
  /** Текущий streak ежедневных заходов. */
  dailyStreak: number;
  /** Сколько монет начислено за offline-период с прошлого захода. */
  offlineEarned: number;
}

export interface TelegramUserPublic {
  telegramId: number;
  username: string | null;
  firstName: string;
  lastName: string | null;
  photoUrl: string | null;
}

export interface AuthResponse {
  user: TelegramUserPublic;
  state: GameState;
}

export interface TapRequest {
  /** Кол-во тапов в батче. */
  taps: number;
  /** Клиентский timestamp последнего тапа в батче (ms). Сервер использует только для логов. */
  clientTimestamp: number;
}

export interface TapResponse {
  state: GameState;
  /** Сколько монет реально начислено (= accepted * earnPerTap). */
  earnedCoins: number;
  /** Сколько тапов реально приняли (может быть < taps если не хватило энергии). */
  accepted: number;
}

export interface DailyResponse {
  state: GameState;
  reward: number;
  newStreak: number;
}

export interface BuyUpgradeRequest {
  upgradeId: string;
}

export interface BuyUpgradeResponse {
  state: GameState;
  upgradeId: string;
  newLevel: number;
}
