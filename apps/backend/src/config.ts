import { z } from "zod";

const Env = z.object({
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  PORT: z.coerce.number().int().positive().default(8080),
  HOST: z.string().default("0.0.0.0"),
  /** Берётся из BotFather. Используется для валидации Telegram initData. */
  TELEGRAM_BOT_TOKEN: z.string().min(1, "TELEGRAM_BOT_TOKEN is required"),
  /** Опционально — публичный URL фронта Mini App, используется только в логах/CORS. */
  WEB_APP_URL: z.string().url().optional(),
  /** Допустимые origin'ы для CORS, через запятую. По умолчанию — открыто. */
  CORS_ORIGINS: z.string().optional(),
  /** Сколько секунд init_data считается валидным. */
  INIT_DATA_MAX_AGE_SEC: z.coerce.number().int().positive().default(60 * 60 * 24),
  /** Если true — пропускать проверку HMAC initData. ТОЛЬКО для локальной отладки. */
  ALLOW_UNSAFE_INIT_DATA: z.coerce.boolean().default(false),
  DATABASE_URL: z.string().min(1).default("file:./dev.db"),
});

export type AppConfig = z.infer<typeof Env>;

export function loadConfig(): AppConfig {
  const parsed = Env.safeParse(process.env);
  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((i) => `${i.path.join(".")}: ${i.message}`)
      .join("; ");
    throw new Error(`Invalid environment: ${issues}`);
  }
  return parsed.data;
}
