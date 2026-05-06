import type { FastifyInstance } from "fastify";
import type { PrismaClient } from "@prisma/client";
import type { AuthResponse } from "@hamster/shared";
import { loadOrCreateUser, toGameState } from "../game.js";

export function registerAuthRoutes(app: FastifyInstance, prisma: PrismaClient) {
  app.post("/api/auth", async (req, reply) => {
    const initData = req.initData;
    if (!initData?.user) {
      return reply.code(401).send({ error: "no telegram user" });
    }
    const tgUser = initData.user;
    const { user, offlineEarned } = await loadOrCreateUser(prisma, {
      telegramId: BigInt(tgUser.id),
      username: tgUser.username ?? null,
      firstName: tgUser.first_name,
      lastName: tgUser.last_name ?? null,
      photoUrl: tgUser.photo_url ?? null,
    });

    const body: AuthResponse = {
      user: {
        telegramId: Number(user.telegramId),
        username: user.username,
        firstName: user.firstName,
        lastName: user.lastName,
        photoUrl: user.photoUrl,
      },
      state: toGameState(user, { offlineEarned }),
    };
    return body;
  });
}
