import crypto from "node:crypto";

export interface TelegramInitDataUser {
  id: number;
  is_bot?: boolean;
  first_name: string;
  last_name?: string;
  username?: string;
  language_code?: string;
  photo_url?: string;
}

export interface ParsedInitData {
  /** UNIX seconds. */
  authDate: number;
  hash: string;
  user?: TelegramInitDataUser;
  raw: Record<string, string>;
}

/**
 * Проверяет HMAC initData по схеме Telegram WebApp:
 *   secret = HMAC_SHA256(key="WebAppData", message=BOT_TOKEN)
 *   data_check_string = "key1=value1\nkey2=value2\n..." (отсортировано по ключу, без поля hash)
 *   ожидаемый hash = HMAC_SHA256(key=secret, message=data_check_string).hex()
 *
 * См. https://core.telegram.org/bots/webapps#validating-data-received-via-the-mini-app
 */
export function verifyInitData(
  initData: string,
  botToken: string,
  options: { maxAgeSec?: number } = {},
): ParsedInitData {
  if (!initData) {
    throw new InitDataError("missing initData");
  }
  const params = new URLSearchParams(initData);
  const hash = params.get("hash");
  if (!hash) {
    throw new InitDataError("missing hash");
  }

  const entries: [string, string][] = [];
  params.forEach((value, key) => {
    if (key !== "hash") entries.push([key, value]);
  });
  entries.sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  const dataCheckString = entries.map(([k, v]) => `${k}=${v}`).join("\n");

  const secretKey = crypto.createHmac("sha256", "WebAppData").update(botToken).digest();
  const expected = crypto.createHmac("sha256", secretKey).update(dataCheckString).digest("hex");

  if (!safeEqualHex(expected, hash)) {
    throw new InitDataError("invalid hash");
  }

  const authDateRaw = params.get("auth_date");
  const authDate = authDateRaw ? Number.parseInt(authDateRaw, 10) : NaN;
  if (!Number.isFinite(authDate)) {
    throw new InitDataError("missing auth_date");
  }
  if (options.maxAgeSec) {
    const ageSec = Math.floor(Date.now() / 1000) - authDate;
    if (ageSec > options.maxAgeSec) {
      throw new InitDataError(`initData too old (${ageSec}s)`);
    }
  }

  let user: TelegramInitDataUser | undefined;
  const userRaw = params.get("user");
  if (userRaw) {
    try {
      user = JSON.parse(userRaw) as TelegramInitDataUser;
    } catch {
      throw new InitDataError("malformed user json");
    }
  }

  const raw: Record<string, string> = {};
  for (const [k, v] of entries) raw[k] = v;

  return { authDate, hash, user, raw };
}

/**
 * Небезопасный парс — только для локальной разработки. Не валидирует hash.
 * Ожидает initData с полем `user` (как в реальном Telegram).
 */
export function parseInitDataUnsafe(initData: string): ParsedInitData {
  const params = new URLSearchParams(initData);
  const hash = params.get("hash") ?? "";
  const authDateRaw = params.get("auth_date");
  const authDate = authDateRaw ? Number.parseInt(authDateRaw, 10) : Math.floor(Date.now() / 1000);
  let user: TelegramInitDataUser | undefined;
  const userRaw = params.get("user");
  if (userRaw) {
    user = JSON.parse(userRaw) as TelegramInitDataUser;
  }
  const raw: Record<string, string> = {};
  params.forEach((value, key) => {
    if (key !== "hash") raw[key] = value;
  });
  return { authDate, hash, user, raw };
}

export class InitDataError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "InitDataError";
  }
}

function safeEqualHex(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  try {
    return crypto.timingSafeEqual(Buffer.from(a, "hex"), Buffer.from(b, "hex"));
  } catch {
    return false;
  }
}
