import { NextRequest, NextResponse } from "next/server";
import { connect } from "@/app/libs/mongodb";
import UserInstance from "@/app/models/instance";
import User from "@/app/models/user";
import { getToken } from "next-auth/jwt";

function calcPower(soldiers: number, level: number) {
  return soldiers * (10 + (level || 1) * 2);
}

function calculateNewElo(winnerElo: number, loserElo: number, K = 24) {
  const expectedWin = 1 / (1 + Math.pow(10, (loserElo - winnerElo) / 400));
  const newWinnerElo = Math.round(winnerElo + K * (1 - expectedWin));
  const newLoserElo = Math.round(loserElo + K * (0 - (1 - expectedWin)));
  return { winner: newWinnerElo, loser: newLoserElo };
}

function syncUnitsWithSoldiers(instance: any) {
  instance.population ||= { villagers: 0, soldiers: 0, maxPopulation: 0 };
  instance.units ||= [];

  const validNonSoldiers = (instance.units || [])
    .filter((u: any) => u.type !== "soldier")
    .filter((u: any) => u.id && u.position && typeof u.position.x === "number" && typeof u.position.y === "number");

  const remaining = instance.population?.soldiers || 0;
  const newSoldiers = [];
  for (let i = 0; i < remaining; i++) {
    newSoldiers.push({
      id: `soldier_${Date.now()}_${i}_${Math.random().toString(36).slice(2, 7)}`,
      type: "soldier",
      position: { x: 48 + Math.floor(Math.random() * 6), y: 48 + Math.floor(Math.random() * 6) },
      status: "idle",
    });
  }

  instance.units = [...validNonSoldiers, ...newSoldiers];
}

export async function POST(request: NextRequest) {
  try {
    await connect();

    const token = await getToken({ req: request, secret: process.env.NEXTAUTH_SECRET });
    if (!token?.sub) {
      return NextResponse.json({ error: "No autenticado" }, { status: 401 });
    }

    const { attackerId, missions } = await request.json();

    if (!attackerId || !Array.isArray(missions) || missions.length === 0) {
      return NextResponse.json({ error: "Payload invalido" }, { status: 400 });
    }

    if (token.sub !== attackerId) {
      return NextResponse.json({ error: "No tienes permiso" }, { status: 403 });
    }

    const attacker = await UserInstance.findOne({ userId: attackerId });
    const attackerProfile = await User.findById(attackerId).select("fullname name email");
    if (!attacker) {
      return NextResponse.json({ error: "Atacante no encontrado" }, { status: 404 });
    }

    attacker.population ||= { villagers: 0, soldiers: 0, maxPopulation: 0 };
    attacker.resources ||= [];
    attacker.units ||= [];
    attacker.elo ||= 1200;
    attacker.trophies ||= 0;
    attacker.totalBattles ||= 0;
    attacker.victories ||= 0;

    const attackerName =
      attackerProfile?.fullname ||
      attackerProfile?.name ||
      attackerProfile?.email?.split("@")[0] ||
      "Guerrero Anonimo";

    const results: any[] = [];

    for (const mission of missions) {
      const defenderId = String(mission?.defenderId || "");
      const requestedSoldiers = Number(mission?.soldiers || 0);
      if (!defenderId || requestedSoldiers <= 0) {
        results.push({ defenderId, success: false, error: "Mision invalida" });
        continue;
      }

      if (attacker.population.soldiers <= 0) {
        results.push({ defenderId, success: false, error: "No quedan soldados" });
        continue;
      }

      const defender = await UserInstance.findOne({ userId: defenderId });
      if (!defender) {
        results.push({ defenderId, success: false, error: "Defensor no encontrado" });
        continue;
      }

      defender.population ||= { villagers: 0, soldiers: 0, maxPopulation: 0 };
      defender.resources ||= [];
      defender.units ||= [];
      defender.elo ||= 1200;
      defender.trophies ||= 0;
      defender.totalBattles ||= 0;

      const soldiersSent = Math.min(attacker.population.soldiers, requestedSoldiers);
      if (soldiersSent <= 0) {
        results.push({ defenderId, success: false, error: "Soldados insuficientes" });
        continue;
      }

      const dx = (attacker.location?.x || 0) - (defender.location?.x || 0);
      const dy = (attacker.location?.y || 0) - (defender.location?.y || 0);
      const distance = Math.round(Math.sqrt(dx * dx + dy * dy));
      const etaSeconds = Math.max(20, distance * 2);

      const attackerPower = calcPower(soldiersSent, attacker.level || 1);
      const defenderPower = calcPower(defender.population.soldiers || 0, defender.level || 1);
      const attackerWins = attackerPower > defenderPower;

      const attackerLosses = Math.round(soldiersSent * (attackerWins ? 0.2 : 0.75));
      const defenderLosses = Math.round((defender.population.soldiers || 0) * (attackerWins ? 0.75 : 0.25));

      attacker.population.soldiers = Math.max(0, attacker.population.soldiers - attackerLosses);
      defender.population.soldiers = Math.max(0, (defender.population.soldiers || 0) - defenderLosses);

      const loot: any = { gold: 0, food: 0, lumber: 0, stone: 0, money: 0 };
      if (attackerWins) {
        for (const res of defender.resources) {
          const stolen = Math.floor(Number(res.amount || 0) * 0.12);
          if (stolen <= 0) continue;

          res.amount = Math.max(0, Number(res.amount || 0) - stolen);
          const attackerRes = attacker.resources.find((r: any) => r.resource === res.resource);
          if (attackerRes) {
            attackerRes.amount += stolen;
          } else {
            attacker.resources.push({ resource: res.resource, amount: stolen });
          }
          loot[res.resource] = (loot[res.resource] || 0) + stolen;
        }
      }

      const { winner, loser } = calculateNewElo(attacker.elo || 1200, defender.elo || 1200);
      if (attackerWins) {
        attacker.elo = winner;
        defender.elo = loser;
        attacker.trophies += 18;
        defender.trophies = Math.max(0, (defender.trophies || 0) - 15);
        attacker.victories += 1;
      } else {
        attacker.elo = loser;
        defender.elo = winner;
        attacker.trophies = Math.max(0, (attacker.trophies || 0) - 15);
        defender.trophies += 18;
      }

      attacker.totalBattles += 1;
      defender.totalBattles += 1;

      const defenderReport = {
        attackerId,
        attackerName,
        timestamp: new Date(),
        attackerWins,
        losses: defenderLosses,
        stolenResources: attackerWins
          ? { gold: loot.gold || 0, food: loot.food || 0, lumber: loot.lumber || 0, stone: loot.stone || 0 }
          : { gold: 0, food: 0, lumber: 0, stone: 0 },
        attackerTroopsSent: soldiersSent,
        defenderTroops: defender.population.soldiers + defenderLosses,
        etaSeconds,
        distance,
      };

      const attackerReport = {
        attackerId,
        attackerName,
        timestamp: new Date(),
        attackerWins,
        losses: attackerLosses,
        stolenResources: attackerWins
          ? { gold: loot.gold || 0, food: loot.food || 0, lumber: loot.lumber || 0, stone: loot.stone || 0 }
          : { gold: 0, food: 0, lumber: 0, stone: 0 },
        attackerTroopsSent: soldiersSent,
        defenderTroops: defender.population.soldiers + defenderLosses,
        etaSeconds,
        distance,
        targetId: defenderId,
      };

      defender.battleReports ||= [];
      defender.battleReports.unshift(defenderReport);
      defender.battleReports = defender.battleReports.slice(0, 20);

      attacker.battleReports ||= [];
      attacker.battleReports.unshift(attackerReport);
      attacker.battleReports = attacker.battleReports.slice(0, 30);

      syncUnitsWithSoldiers(attacker);
      syncUnitsWithSoldiers(defender);

      await defender.save();

      results.push({
        defenderId,
        success: true,
        attackerWins,
        soldiersSent,
        attackerLosses,
        defenderLosses,
        loot,
        etaSeconds,
        distance,
      });
    }

    await attacker.save();

    return NextResponse.json({
      message: "Misiones procesadas",
      summary: {
        total: missions.length,
        ok: results.filter((r) => r.success).length,
        failed: results.filter((r) => !r.success).length,
      },
      attackerSoldiersRemaining: attacker.population.soldiers || 0,
      results,
    });
  } catch (error: any) {
    console.error("POST /api/battle/multi ERROR:", error);
    return NextResponse.json({ error: error.message || "Error interno" }, { status: 500 });
  }
}
