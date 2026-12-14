import { NextRequest, NextResponse } from "next/server";
import { connect } from "@/app/libs/mongodb";
import UserInstance from "@/app/models/instance";
import User from "@/app/models/user";
import { getToken } from "next-auth/jwt";
import { canReach, kindOf } from "@/app/libs/players";

export async function GET(request: NextRequest, props: { params: Promise<{ userId: string }> }) {
  const params = await props.params;
  try {
    await connect();

    const token = await getToken({ req: request, secret: process.env.NEXTAUTH_SECRET });
    if (!token?.sub) {
      return NextResponse.json({ error: "No autenticado" }, { status: 401 });
    }

    const [viewer, instanceRaw, ownerRaw] = await Promise.all([
      User.findById(token.sub).select("kind"),
      UserInstance.findOne({ userId: params.userId }).lean(),
      User.findById(params.userId).select("fullname profilePicture level").lean(),
    ]);

    const instance: any = instanceRaw;
    const owner: any = ownerRaw;

    if (!viewer || !instance || !owner || !canReach(kindOf(viewer), kindOf(instance))) {
      return NextResponse.json({ error: "Aldea no encontrada" }, { status: 404 });
    }

    const buildingCountByType: Record<string, number> = {};
    for (const b of instance.buildings || []) {
      const type = String((b as any).type || "unknown");
      buildingCountByType[type] = (buildingCountByType[type] || 0) + 1;
    }

    return NextResponse.json({
      owner: {
        id: params.userId,
        name: owner.fullname || "Jugador",
        profilePicture: owner.profilePicture || null,
        level: instance.level || owner.level || 1,
      },
      location: instance.location || { x: 0, y: 0 },
      population: instance.population || { villagers: 0, soldiers: 0, maxPopulation: 0 },
      buildings: instance.buildings || [],
      map: {
        grid: instance.map?.grid || [],
      },
      buildingCountByType,
    });
  } catch (error: any) {
    console.error("GET /api/instances/public/[userId] ERROR:", error);
    return NextResponse.json({ error: error.message || "Error interno" }, { status: 500 });
  }
}
