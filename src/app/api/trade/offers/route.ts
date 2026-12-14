import { NextRequest, NextResponse } from "next/server";
import { connect } from "@/app/libs/mongodb";
import TradeOffer from "@/app/models/tradeOffer";
import UserInstance from "@/app/models/instance";
import { getToken } from "next-auth/jwt";
import { kindOf, reachableBy } from "@/app/libs/players";

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  await connect();

  const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
  if (!token?.sub) {
    return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  }

  const myInstance: any = await UserInstance.findOne({ userId: token.sub }).lean();
  const myLocation = myInstance?.location || { x: 0, y: 0 };

  const offers = await TradeOffer.find({
    status: { $in: ['pending', 'in_progress'] },
    $or: [
      { fromUser: token.sub },
      { toUser: token.sub },
      { toUser: null, fromUser: { $ne: token.sub }, fromKind: reachableBy(kindOf(myInstance)) },
    ],
  })
    .populate('fromUser', 'fullname profilePicture')  
    .populate('toUser', 'fullname profilePicture')    
    .sort({ createdAt: -1 })
    .lean();

  const enriched = offers.map((o: any) => {
    const fromLoc = o.fromUserLocation;
    const dist = fromLoc
      ? Math.round(
          Math.sqrt(
            Math.pow((fromLoc.x || 0) - (myLocation.x || 0), 2) +
              Math.pow((fromLoc.y || 0) - (myLocation.y || 0), 2)
          )
        )
      : o.distance || null;

    return {
      ...o,
      relativeDistance: dist,
      estimated_arrival_seconds: o.estimated_arrival_seconds || (dist ? Math.max(30, dist * 2) : null),
      isOpenOrder: !o.toUser,
    };
  });

  return NextResponse.json(enriched);
}