/**
 * Минимальный типизированный обёртчик над window.Telegram.WebApp.
 * Используем нативный SDK через <script> в index.html.
 */

export interface TelegramWebApp {
  initData: string;
  initDataUnsafe?: {
    user?: {
      id: number;
      first_name: string;
      last_name?: string;
      username?: string;
      photo_url?: string;
    };
  };
  ready: () => void;
  expand: () => void;
  setHeaderColor: (color: string) => void;
  setBackgroundColor: (color: string) => void;
  colorScheme: "light" | "dark";
  themeParams: Record<string, string>;
  HapticFeedback?: {
    impactOccurred: (style: "light" | "medium" | "heavy" | "rigid" | "soft") => void;
    notificationOccurred: (style: "error" | "success" | "warning") => void;
  };
}

declare global {
  interface Window {
    Telegram?: { WebApp?: TelegramWebApp };
  }
}

export function getTelegram(): TelegramWebApp | null {
  return window.Telegram?.WebApp ?? null;
}

/**
 * Возвращает initData для передачи на бэкенд.
 *
 * Если запущено вне Telegram (локально в браузере) — синтезирует initData с тестовым
 * пользователем. Бэкенд принимает такой initData только если ALLOW_UNSAFE_INIT_DATA=true.
 */
export function getInitData(): string {
  const tg = getTelegram();
  if (tg && tg.initData) return tg.initData;

  // dev fallback: позволяем разработчику набрать ?dev_user=42&dev_name=Test
  const params = new URLSearchParams(window.location.search);
  const id = Number.parseInt(params.get("dev_user") ?? "1000001", 10);
  const firstName = params.get("dev_name") ?? "DevTester";
  const user = JSON.stringify({ id, first_name: firstName, username: "devtester" });
  const out = new URLSearchParams();
  out.set("user", user);
  out.set("auth_date", String(Math.floor(Date.now() / 1000)));
  out.set("hash", "dev");
  return out.toString();
}

export function hapticTap() {
  getTelegram()?.HapticFeedback?.impactOccurred("light");
}

export function hapticSuccess() {
  getTelegram()?.HapticFeedback?.notificationOccurred("success");
}

export function hapticError() {
  getTelegram()?.HapticFeedback?.notificationOccurred("error");
}
