import { z } from "zod";
import { startBot } from "./bot.js";

const Env = z.object({
  TELEGRAM_BOT_TOKEN: z.string().min(1),
  WEB_APP_URL: z.string().url(),
});

async function main() {
  const env = Env.parse(process.env);
  await startBot({ token: env.TELEGRAM_BOT_TOKEN, webAppUrl: env.WEB_APP_URL });
}

main().catch((err) => {
  // eslint-disable-next-line no-console
  console.error(err);
  process.exit(1);
});
