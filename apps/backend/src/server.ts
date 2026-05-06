import Fastify from "fastify";
import cors from "@fastify/cors";
import sensible from "@fastify/sensible";
import { loadConfig } from "./config.js";
import { getPrisma } from "./prisma.js";
import { makeInitDataAuth } from "./middleware.js";
import { registerAuthRoutes } from "./routes/auth.js";
import { registerTapRoute } from "./routes/tap.js";
import { registerUpgradeRoutes } from "./routes/upgrades.js";
import { registerDailyRoute } from "./routes/daily.js";
import { registerStateRoute } from "./routes/state.js";

async function main() {
  const config = loadConfig();
  const app = Fastify({
    logger: {
      level: config.NODE_ENV === "production" ? "info" : "debug",
    },
  });
  const prisma = getPrisma();

  await app.register(sensible);
  await app.register(cors, {
    origin: config.CORS_ORIGINS
      ? config.CORS_ORIGINS.split(",").map((s) => s.trim())
      : true,
    credentials: false,
  });

  app.get("/health", async () => ({ ok: true, ts: Date.now() }));

  // Все игровые роуты требуют валидного Telegram initData.
  app.register(async (scoped) => {
    scoped.addHook("preHandler", makeInitDataAuth(config));
    registerAuthRoutes(scoped, prisma);
    registerTapRoute(scoped, prisma);
    registerUpgradeRoutes(scoped, prisma);
    registerDailyRoute(scoped, prisma);
    registerStateRoute(scoped, prisma);
  });

  app.setErrorHandler((err, _req, reply) => {
    app.log.error({ err }, "request failed");
    reply.code(500).send({ error: "internal error" });
  });

  const closeGracefully = async () => {
    app.log.info("shutting down");
    await app.close();
    await prisma.$disconnect();
    process.exit(0);
  };
  process.on("SIGINT", closeGracefully);
  process.on("SIGTERM", closeGracefully);

  await app.listen({ port: config.PORT, host: config.HOST });
  app.log.info({ port: config.PORT }, "listening");
}

main().catch((err) => {
  // eslint-disable-next-line no-console
  console.error(err);
  process.exit(1);
});
