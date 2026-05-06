import type { FastifyInstance } from "fastify";
import type { PrismaClient } from "@prisma/client";
import { loadOrCreateUser, toGameState } from "../game.js";

export function registerStateRoute(app: FastifyInstance, prisma: PrismaClient) {
  app.get("/api/state", async (req, reply) => {
    const initData = req.initData;
    if (!initData?.user) return reply.code(401).send({ error: "no user" });
    const tgUser = initData.user;
    const { user, offlineEarned } = await loadOrCreateUser(prisma, {
      telegramId: BigInt(tgUser.id),
      username: tgUser.username ?? null,
      firstName: tgUser.first_name,
      lastName: tgUser.last_name ?? null,
      photoUrl: tgUser.photo_url ?? null,
    });
    return { state: toGameState(user, { offlineEarned }) };
  });
}
