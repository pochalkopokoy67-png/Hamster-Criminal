import type { FastifyInstance } from "fastify";
import type { PrismaClient } from "@prisma/client";
import { z } from "zod";
import type { BuyUpgradeResponse } from "@hamster/shared";
import { buildUpgradesView, buyUpgrade, GameError, loadOrCreateUser, toGameState } from "../game.js";

const BuyBody = z.object({
  upgradeId: z.string().min(1),
});

export function registerUpgradeRoutes(app: FastifyInstance, prisma: PrismaClient) {
  app.get("/api/upgrades", async (req, reply) => {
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
    const rows = await prisma.userUpgrade.findMany({ where: { userId: user.id } });
    return { upgrades: buildUpgradesView(rows) };
  });

  app.post("/api/upgrades/buy", async (req, reply) => {
    const initData = req.initData;
    if (!initData?.user) return reply.code(401).send({ error: "no user" });
    const parsed = BuyBody.safeParse(req.body);
    if (!parsed.success) return reply.code(400).send({ error: parsed.error.message });

    const tgUser = initData.user;
    const { user } = await loadOrCreateUser(prisma, {
      telegramId: BigInt(tgUser.id),
      username: tgUser.username ?? null,
      firstName: tgUser.first_name,
      lastName: tgUser.last_name ?? null,
      photoUrl: tgUser.photo_url ?? null,
    });

    try {
      const { user: updated, level } = await buyUpgrade(prisma, user.id, parsed.data.upgradeId);
      const body: BuyUpgradeResponse = {
        state: toGameState(updated),
        upgradeId: parsed.data.upgradeId,
        newLevel: level,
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
