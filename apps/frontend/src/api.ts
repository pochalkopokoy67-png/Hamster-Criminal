import type {
  AuthResponse,
  BuyUpgradeResponse,
  DailyResponse,
  GameState,
  TapResponse,
} from "@hamster/shared";
import { getInitData } from "./telegram.js";
import type { UpgradeView } from "./types.js";

const API_BASE: string = import.meta.env.VITE_API_BASE ?? "/api";

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = {
    "X-Init-Data": getInitData(),
    Accept: "application/json",
    ...((init.headers as Record<string, string>) ?? {}),
  };
  if (init.body) headers["Content-Type"] = "application/json";

  const res = await fetch(`${API_BASE}${path}`, { ...init, headers });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new ApiError(res.status, text || res.statusText);
  }
  return res.json() as Promise<T>;
}

export const api = {
  auth: () => request<AuthResponse>("/auth", { method: "POST" }),
  state: () => request<{ state: GameState }>("/state"),
  tap: (taps: number) =>
    request<TapResponse>("/tap", {
      method: "POST",
      body: JSON.stringify({ taps, clientTimestamp: Date.now() }),
    }),
  upgrades: () => request<{ upgrades: UpgradeView[] }>("/upgrades"),
  buyUpgrade: (upgradeId: string) =>
    request<BuyUpgradeResponse>("/upgrades/buy", {
      method: "POST",
      body: JSON.stringify({ upgradeId }),
    }),
  daily: () => request<DailyResponse>("/daily", { method: "POST" }),
};

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly bodyText: string,
  ) {
    super(`API ${status}: ${bodyText}`);
    this.name = "ApiError";
  }
}
