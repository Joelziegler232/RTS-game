import { NextRequest, NextResponse } from "next/server";
import { connect } from "@/app/libs/mongodb";
import TradeOffer from "@/app/models/tradeOffer";
import User from "@/app/models/user";
import UserInstance from "@/app/models/instance";
import { getToken } from "next-auth/jwt";
import { exactName, kindOf, parseAmounts, reachableBy } from "@/app/libs/players";

export async function POST(req: NextRequest) {
  await connect();

  const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
  if (!token?.sub) {
    return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  }
  
  const { toUsername, offer, request, openOrder } = await req.json();

  const fromResources = parseAmounts(offer);
  const toResources = parseAmounts(request);
  if (!fromResources || !toResources) {
    return NextResponse.json({ error: "Elegí qué ofrecés y qué pedís, con cantidades válidas" }, { status: 400 });
  }

  const fromInstance = await UserInstance.findOne({ userId: token.sub });
  if (!fromInstance) {
    return NextResponse.json({ error: "Aldea no encontrada" }, { status: 404 });
  }
  const fromKind = kindOf(fromInstance);

  let toUser: any = null;
  if (!openOrder) {
    toUser = await User.findOne({ fullname: exactName(toUsername), kind: reachableBy(fromKind) });
    if (!toUser) {
      return NextResponse.json({ error: "No encontramos a ese jugador" }, { status: 404 });
    }

    if (toUser._id.toString() === token.sub) {
      return NextResponse.json({ error: "No podés hacerte una oferta a vos mismo" }, { status: 400 });
    }
  }

  const toInstance = toUser ? await UserInstance.findOne({ userId: toUser._id }) : null;

  const fromLocation = fromInstance.location || { x: 0, y: 0 };
  const toLocation = toInstance?.location || null;
  const distance = toLocation
    ? Math.sqrt(
        Math.pow((fromLocation.x || 0) - (toLocation.x || 0), 2) +
          Math.pow((fromLocation.y || 0) - (toLocation.y || 0), 2)
      )
    : null;

  const estimatedSeconds = distance !== null ? Math.max(30, Math.round(distance * 2)) : null;

  const newOffer = new TradeOffer({
    fromUser: token.sub,
    fromKind,
    toUser: toUser?._id || null,
    fromUserLocation: fromLocation,
    toUserLocation: toLocation,
    distance: distance !== null ? Math.round(distance) : null,
    estimated_arrival_seconds: estimatedSeconds,
    estimated_arrival_timestamp: estimatedSeconds ? new Date(Date.now() + estimatedSeconds * 1000) : null,
    fromResources,
    toResources,
  });

  await newOffer.save();

  return NextResponse.json(
    { message: "Oferta enviada", offer: newOffer },
    { status: 201 }
  );
}