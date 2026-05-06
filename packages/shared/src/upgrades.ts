/**
 * Каталог апгрейдов («карточек»). Каждый апгрейд можно качать бесконечно;
 * стоимость растёт геометрически, прирост к profitPerHour тоже растёт, но медленнее.
 */

export type UpgradeCategory = "crime" | "tools" | "crew" | "lifestyle";

export interface UpgradeDef {
  id: string;
  name: string;
  description: string;
  category: UpgradeCategory;
  /** Цена покупки 0→1 уровня. */
  baseCost: number;
  /** Прирост profitPerHour при покупке 0→1. */
  baseProfit: number;
  /** Множитель цены за каждый следующий уровень. */
  costMultiplier: number;
  /** Множитель прироста profitPerHour за каждый следующий уровень. */
  profitMultiplier: number;
  /** emoji-иконка для UI. */
  emoji: string;
}

export const UPGRADES: readonly UpgradeDef[] = [
  // crime
  {
    id: "pickpocket",
    name: "Карманник",
    description: "Тырит у прохожих по мелочи, но стабильно.",
    category: "crime",
    baseCost: 100,
    baseProfit: 50,
    costMultiplier: 1.5,
    profitMultiplier: 1.2,
    emoji: "🐾",
  },
  {
    id: "bank-job",
    name: "Дело в банке",
    description: "Каждый час хомяк-команда снимает с банка.",
    category: "crime",
    baseCost: 2500,
    baseProfit: 600,
    costMultiplier: 1.55,
    profitMultiplier: 1.22,
    emoji: "🏦",
  },
  {
    id: "smuggling",
    name: "Контрабанда сыра",
    description: "Серый импорт элитного сыра.",
    category: "crime",
    baseCost: 12000,
    baseProfit: 2500,
    costMultiplier: 1.6,
    profitMultiplier: 1.23,
    emoji: "🧀",
  },
  // tools
  {
    id: "lockpick",
    name: "Отмычки",
    description: "Открывают любой замок. Любой.",
    category: "tools",
    baseCost: 250,
    baseProfit: 100,
    costMultiplier: 1.5,
    profitMultiplier: 1.2,
    emoji: "🗝️",
  },
  {
    id: "getaway-car",
    name: "Тачка отрыва",
    description: "Уехать быстрее, чем приедут.",
    category: "tools",
    baseCost: 5000,
    baseProfit: 1000,
    costMultiplier: 1.55,
    profitMultiplier: 1.22,
    emoji: "🚗",
  },
  {
    id: "drone",
    name: "Дрон-разведчик",
    description: "Высматривает, где плохо лежит.",
    category: "tools",
    baseCost: 25000,
    baseProfit: 4000,
    costMultiplier: 1.6,
    profitMultiplier: 1.23,
    emoji: "🛸",
  },
  // crew
  {
    id: "lookout",
    name: "На стрёме",
    description: "Свистит, если кто-то идёт.",
    category: "crew",
    baseCost: 500,
    baseProfit: 150,
    costMultiplier: 1.5,
    profitMultiplier: 1.2,
    emoji: "🐹",
  },
  {
    id: "hacker",
    name: "Хомяк-хакер",
    description: "Снимает крипту со спящих кошельков.",
    category: "crew",
    baseCost: 8000,
    baseProfit: 1500,
    costMultiplier: 1.55,
    profitMultiplier: 1.22,
    emoji: "💻",
  },
  {
    id: "boss",
    name: "Босс синдиката",
    description: "Решает крупные вопросы. Очень крупные.",
    category: "crew",
    baseCost: 75000,
    baseProfit: 12000,
    costMultiplier: 1.65,
    profitMultiplier: 1.25,
    emoji: "🎩",
  },
  // lifestyle
  {
    id: "casino",
    name: "Казино «Колесо»",
    description: "Дом всегда выигрывает.",
    category: "lifestyle",
    baseCost: 15000,
    baseProfit: 3000,
    costMultiplier: 1.6,
    profitMultiplier: 1.23,
    emoji: "🎰",
  },
  {
    id: "yacht",
    name: "Яхта",
    description: "Сдаём в чартер пока ты тапаешь.",
    category: "lifestyle",
    baseCost: 50000,
    baseProfit: 8000,
    costMultiplier: 1.6,
    profitMultiplier: 1.24,
    emoji: "🛥️",
  },
  {
    id: "private-island",
    name: "Свой остров",
    description: "Юрисдикция? Не знаем такого.",
    category: "lifestyle",
    baseCost: 250000,
    baseProfit: 30000,
    costMultiplier: 1.7,
    profitMultiplier: 1.27,
    emoji: "🏝️",
  },
] as const;

/**
 * Возвращает (cost, profitPerHourDelta) для покупки уровня (currentLevel → currentLevel+1).
 * currentLevel=0 — покупка с нуля.
 */
export function upgradeStepCost(def: UpgradeDef, currentLevel: number): {
  cost: number;
  profitDelta: number;
} {
  const cost = Math.floor(def.baseCost * Math.pow(def.costMultiplier, currentLevel));
  const profitDelta = Math.floor(def.baseProfit * Math.pow(def.profitMultiplier, currentLevel));
  return { cost, profitDelta };
}

/**
 * Полный накопленный profitPerHour от апгрейда уровня level.
 * level=0 → 0; level=1 → baseProfit; level=2 → baseProfit + baseProfit*profitMul; и т.д.
 */
export function upgradeTotalProfit(def: UpgradeDef, level: number): number {
  let total = 0;
  for (let i = 0; i < level; i += 1) {
    total += Math.floor(def.baseProfit * Math.pow(def.profitMultiplier, i));
  }
  return total;
}

export function findUpgrade(id: string): UpgradeDef | undefined {
  return UPGRADES.find((u) => u.id === id);
}
