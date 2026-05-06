import { create } from "zustand";
import type { GameState, TelegramUserPublic } from "@hamster/shared";
import { ApiError, api } from "./api.js";
import type { UpgradeView } from "./types.js";
import { hapticError, hapticSuccess, hapticTap } from "./telegram.js";

interface StoreState {
  ready: boolean;
  loading: boolean;
  error: string | null;

  user: TelegramUserPublic | null;
  state: GameState | null;
  upgrades: UpgradeView[];

  /** Тапы, которые ещё не отправлены на сервер (флашатся каждые ~700мс). */
  pendingTaps: number;
  /** Кэшированный «оптимистический» баланс — растёт от тапов мгновенно, не дожидаясь сервера. */
  optimisticBalance: number;
  optimisticEnergy: number;

  /** Награда от offline farm, которую показываем юзеру при заходе. */
  offlinePopupCoins: number | null;

  init: () => Promise<void>;
  tap: () => void;
  flushTaps: () => Promise<void>;
  loadUpgrades: () => Promise<void>;
  buyUpgrade: (id: string) => Promise<void>;
  claimDaily: () => Promise<{ reward: number; streak: number } | null>;
  dismissOfflinePopup: () => void;
  /** Локальная регенерация энергии для плавности UI. Вызывается на тике. */
  tickClient: (deltaMs: number) => void;
}

export const useStore = create<StoreState>((set, get) => ({
  ready: false,
  loading: false,
  error: null,
  user: null,
  state: null,
  upgrades: [],
  pendingTaps: 0,
  optimisticBalance: 0,
  optimisticEnergy: 0,
  offlinePopupCoins: null,

  init: async () => {
    set({ loading: true, error: null });
    try {
      const auth = await api.auth();
      set({
        user: auth.user,
        state: auth.state,
        optimisticBalance: auth.state.balance,
        optimisticEnergy: auth.state.energy,
        offlinePopupCoins: auth.state.offlineEarned > 0 ? auth.state.offlineEarned : null,
        ready: true,
        loading: false,
      });
      void get().loadUpgrades();
    } catch (err) {
      const msg = err instanceof ApiError ? err.bodyText : (err as Error).message;
      set({ error: msg, loading: false });
    }
  },

  tap: () => {
    const { state, optimisticBalance, optimisticEnergy, pendingTaps } = get();
    if (!state) return;
    if (optimisticEnergy < 1) return;
    hapticTap();
    set({
      pendingTaps: pendingTaps + 1,
      optimisticBalance: optimisticBalance + state.earnPerTap,
      optimisticEnergy: Math.max(0, optimisticEnergy - 1),
    });
  },

  flushTaps: async () => {
    const { pendingTaps } = get();
    if (pendingTaps <= 0) return;
    set({ pendingTaps: 0 });
    try {
      const res = await api.tap(pendingTaps);
      // Сервер — источник истины. Подменяем optimisticBalance/Energy на серверные.
      set({
        state: res.state,
        optimisticBalance: res.state.balance,
        optimisticEnergy: res.state.energy,
      });
    } catch (err) {
      // Если сервер ругается, вернём тапы в очередь, чтобы попробовать ещё раз.
      set((s) => ({ pendingTaps: s.pendingTaps + pendingTaps, error: (err as Error).message }));
    }
  },

  loadUpgrades: async () => {
    try {
      const res = await api.upgrades();
      set({ upgrades: res.upgrades });
    } catch (err) {
      set({ error: (err as Error).message });
    }
  },

  buyUpgrade: async (id) => {
    const { state, optimisticBalance } = get();
    const card = get().upgrades.find((u) => u.id === id);
    if (!state || !card) return;
    if (optimisticBalance < card.nextCost) {
      hapticError();
      return;
    }
    // Перед покупкой обязательно сольём текущие тапы, чтобы серверный баланс был свежим.
    await get().flushTaps();
    try {
      const res = await api.buyUpgrade(id);
      hapticSuccess();
      set({
        state: res.state,
        optimisticBalance: res.state.balance,
        optimisticEnergy: res.state.energy,
      });
      void get().loadUpgrades();
    } catch (err) {
      hapticError();
      set({ error: (err as Error).message });
    }
  },

  claimDaily: async () => {
    await get().flushTaps();
    try {
      const res = await api.daily();
      hapticSuccess();
      set({
        state: res.state,
        optimisticBalance: res.state.balance,
        optimisticEnergy: res.state.energy,
      });
      return { reward: res.reward, streak: res.newStreak };
    } catch (err) {
      hapticError();
      set({ error: (err as Error).message });
      return null;
    }
  },

  dismissOfflinePopup: () => set({ offlinePopupCoins: null }),

  tickClient: (deltaMs) => {
    const { state, optimisticEnergy, optimisticBalance } = get();
    if (!state) return;
    const energyAdd = (deltaMs / 1000) * state.energyRegenPerSec;
    const profitAdd = (deltaMs / 1000) * (state.profitPerHour / 3600);
    set({
      optimisticEnergy: Math.min(state.maxEnergy, optimisticEnergy + energyAdd),
      optimisticBalance: optimisticBalance + profitAdd,
    });
  },
}));
