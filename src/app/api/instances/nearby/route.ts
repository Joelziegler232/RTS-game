import { NextRequest, NextResponse } from "next/server";
import { connect } from "@/app/libs/mongodb";
import UserInstance from "@/app/models/instance";
import User from "@/app/models/user";
import { getToken } from "next-auth/jwt";
import { kindOf, reachableBy } from "@/app/libs/players";

/**
 * GET /api/instances/nearby
 * Busca instancias de jugadores cercanos (HU6)
 * Query: ?radius=50 (default 50 unidades de distancia)
 */
export async function GET(request: NextRequest) {
  try {
    await connect();

    // Validar autorización
    const token = await getToken({ req: request, secret: process.env.NEXTAUTH_SECRET });
    if (!token?.sub) {
      return NextResponse.json({ error: "No autenticado" }, { status: 401 });
    }

    const userId = token.sub;

    // Obtener radio de búsqueda (default 50, max 200)
    const searchParams = request.nextUrl.searchParams;
    const radius = Math.min(Math.max(Number(searchParams.get("radius")) || 50, 10), 200);

    // Obtener ubicación del jugador actual
    const playerInstance = await UserInstance.findOne({ userId });
    if (!playerInstance || !playerInstance.location) {
      return NextResponse.json(
        { error: "Ubicación del jugador no encontrada" },
        { status: 404 }
      );
    }

    const { x: playerX, y: playerY } = playerInstance.location;

    // Calcular rango de búsqueda (box query para optimización)
    const minX = playerX - radius;
    const maxX = playerX + radius;
    const minY = playerY - radius;
    const maxY = playerY + radius;

    // Buscar instancias dentro del bounding box
    const nearbyInstances = await UserInstance.find({
      userId: { $ne: userId },
      kind: reachableBy(kindOf(playerInstance)),
      "location.x": { $gte: minX, $lte: maxX },
      "location.y": { $gte: minY, $lte: maxY },
    }).lean();

    // Calcular distancia euclidiana y filtrar
    const nearbyWithDistance = nearbyInstances
      .map((instance: any) => {
        const dx = instance.location.x - playerX;
        const dy = instance.location.y - playerY;
        const distance = Math.sqrt(dx * dx + dy * dy);
        return { instance, distance };
      })
      .filter(({ distance }) => distance <= radius)
      .sort((a, b) => a.distance - b.distance)
      .slice(0, 50); // Máximo 50 resultados

    // Obtener datos de usuarios (nombres, profiles)
    const userIds = nearbyWithDistance.map((item) => item.instance.userId);
    const users = await User.find({ _id: { $in: userIds } }).lean();
    const userMap = Object.fromEntries(users.map((u: any) => [u._id.toString(), u]));

    // Formatear response
    const response = nearbyWithDistance.map(({ instance, distance }) => {
      const user = userMap[instance.userId.toString()];
      return {
        userId: instance.userId,
        displayName: user?.fullname || "Desconocido",
        level: instance.level || 1,
        soldiers: instance.population?.soldiers || 0,
        elo: instance.elo || 1200,
        location: instance.location,
        distance: Math.round(distance),
        profilePicture: user?.profilePicture || null,
      };
    });

    return NextResponse.json({
      searchRadius: radius,
      playerLocation: playerInstance.location,
      nearby: response,
      count: response.length,
    });
  } catch (error: any) {
    console.error("GET /api/instances/nearby ERROR:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
