import type { FastifyReply, FastifyRequest } from "fastify";
import { InitDataError, parseInitDataUnsafe, verifyInitData, type ParsedInitData } from "./auth.js";
import type { AppConfig } from "./config.js";

declare module "fastify" {
  interface FastifyRequest {
    initData?: ParsedInitData;
  }
}

/**
 * Pre-handler для роутов, требующих auth. Берёт initData из заголовка `X-Init-Data`
 * (или query-параметра `tgWebAppData`), валидирует HMAC и кладёт в request.initData.
 */
export function makeInitDataAuth(config: AppConfig) {
  return async function initDataAuth(req: FastifyRequest, reply: FastifyReply) {
    const initData =
      (req.headers["x-init-data"] as string | undefined) ??
      (req.query as { initData?: string } | undefined)?.initData;
    if (!initData) {
      return reply.code(401).send({ error: "missing initData" });
    }
    try {
      const parsed = config.ALLOW_UNSAFE_INIT_DATA
        ? parseInitDataUnsafe(initData)
        : verifyInitData(initData, config.TELEGRAM_BOT_TOKEN, {
            maxAgeSec: config.INIT_DATA_MAX_AGE_SEC,
          });
      if (!parsed.user) {
        return reply.code(401).send({ error: "initData has no user" });
      }
      req.initData = parsed;
    } catch (err) {
      if (err instanceof InitDataError) {
        return reply.code(401).send({ error: err.message });
      }
      throw err;
    }
  };
}
