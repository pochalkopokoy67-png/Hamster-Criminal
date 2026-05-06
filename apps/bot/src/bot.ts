import { Bot, InlineKeyboard } from "grammy";

export interface StartBotOptions {
  token: string;
  /** Публичный URL Mini App (HTTPS). Бот ставит его кнопкой меню. */
  webAppUrl: string;
}

export interface RunningBot {
  stop: () => Promise<void>;
}

export async function startBot(opts: StartBotOptions): Promise<RunningBot> {
  const bot = new Bot(opts.token);

  const welcome = [
    "🐹 *Hamster Criminal*",
    "",
    "Тапай хомяка-преступника, копи монеты, нанимай команду.",
    "",
    "Жми кнопку *Играть* ниже или открывай приложение из меню бота.",
  ].join("\n");

  bot.command("start", async (ctx) => {
    const kb = new InlineKeyboard().webApp("🎮 Играть", opts.webAppUrl);
    await ctx.reply(welcome, { parse_mode: "Markdown", reply_markup: kb });
  });

  bot.command("play", async (ctx) => {
    const kb = new InlineKeyboard().webApp("🎮 Открыть игру", opts.webAppUrl);
    await ctx.reply("Жми, открой Mini App:", { reply_markup: kb });
  });

  bot.command("help", async (ctx) => {
    await ctx.reply(
      [
        "Команды:",
        "/start — приветствие и кнопка игры",
        "/play — открыть Mini App",
        "/help — это сообщение",
      ].join("\n"),
    );
  });

  bot.catch((err) => {
    // eslint-disable-next-line no-console
    console.error("bot error", err);
  });

  await bot.api.setChatMenuButton({
    menu_button: {
      type: "web_app",
      text: "Играть",
      web_app: { url: opts.webAppUrl },
    },
  });
  await bot.api.setMyCommands([
    { command: "start", description: "Запустить бота" },
    { command: "play", description: "Открыть игру" },
    { command: "help", description: "Помощь" },
  ]);

  // eslint-disable-next-line no-console
  console.log("bot starting (long polling)...");
  // НЕ ждём здесь bot.start() — он висит, пока бот работает.
  void bot.start({ drop_pending_updates: true }).catch((err) => {
    // eslint-disable-next-line no-console
    console.error("bot.start failed", err);
  });

  return {
    stop: async () => {
      await bot.stop();
    },
  };
}
