import type { FastifyInstance } from "fastify";
import type { PrismaClient } from "@prisma/client";
import { z } from "zod";
import type { TapResponse } from "@hamster/shared";
import { applyTaps, loadOrCreateUser, toGameState } from "../game.js";

const TapBody = z.object({
  taps: z.number().int().nonnegative(),
  clientTimestamp: z.number().int().nonnegative(),
});

export function registerTapRoute(app: FastifyInstance, prisma: PrismaClient) {
  app.post("/api/tap", async (req, reply) => {
    const initData = req.initData;
    if (!initData?.user) return reply.code(401).send({ error: "no user" });
    const parsed = TapBody.safeParse(req.body);
    if (!parsed.success) return reply.code(400).send({ error: parsed.error.message });

    const tgUser = initData.user;
    const { user } = await loadOrCreateUser(prisma, {
      telegramId: BigInt(tgUser.id),
      username: tgUser.username ?? null,
      firstName: tgUser.first_name,
      lastName: tgUser.last_name ?? null,
      photoUrl: tgUser.photo_url ?? null,
    });
    const result = await applyTaps(prisma, user.id, parsed.data.taps);

    const body: TapResponse = {
      state: toGameState(result.user, { offlineEarned: 0 }),
      earnedCoins: result.earnedCoins,
      accepted: result.accepted,
    };
    return body;
  });
}
