import type { FastifyInstance } from "fastify";
import type { PrismaClient } from "@prisma/client";
import type { DailyResponse } from "@hamster/shared";
import { claimDaily, GameError, loadOrCreateUser, toGameState } from "../game.js";

export function registerDailyRoute(app: FastifyInstance, prisma: PrismaClient) {
  app.post("/api/daily", async (req, reply) => {
    const initData = req.initData;
    if (!initData?.user) return reply.code(401).send({ error: "no user" });
    const tgUser = initData.user;
    const { user } = await loadOrCreateUser(prisma, {
      telegramId: BigInt(tgUser.id),
      username: tgUser.username ?? null,
      firstName: tgUser.first_name,
      lastName: tgUser.last_name ?? null,
      photoUrl: tgUser.photo_url ?? null,
    });
    try {
      const { user: updated, reward, newStreak } = await claimDaily(prisma, user.id);
      const body: DailyResponse = {
        state: toGameState(updated),
        reward,
        newStreak,
      };
      return body;
    } catch (err) {
      if (err instanceof GameError) {
        return reply.code(err.statusCode).send({ error: err.message });
      }
      throw err;
    }
  });
}
