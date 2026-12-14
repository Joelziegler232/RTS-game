// src/app/api/trade/offer/[id]/accept/route.ts
import { NextRequest, NextResponse } from "next/server";
import { connect } from "@/app/libs/mongodb";
import TradeOffer from "@/app/models/tradeOffer";
import UserInstance from "@/app/models/instance";
import { getToken } from "next-auth/jwt";
import { canReach, kindOf } from "@/app/libs/players";
import { RESOURCE_LABELS, type ResourceKey } from "@/lib/resources";

export const dynamic = 'force-dynamic';

const nameOf = (key: string) => RESOURCE_LABELS[key as ResourceKey]?.toLowerCase() ?? key;

export async function POST(req: NextRequest, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  await connect();
  const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
  if (!token?.sub) return NextResponse.json({ error: "No autenticado" }, { status: 401 });

  const offer = await TradeOffer.findById(params.id)
    .populate('fromUser', 'fullname')
    .populate('toUser', 'fullname');

  if (!offer) return NextResponse.json({ error: "Oferta no encontrada" }, { status: 404 });

  if (offer.fromUser._id.toString() === token.sub) {
    return NextResponse.json({ error: "No podés aceptar tu propia oferta" }, { status: 400 });
  }
  if (offer.toUser && offer.toUser._id.toString() !== token.sub) {
    return NextResponse.json({ error: "Esta oferta es para otro jugador" }, { status: 403 });
  }
  if (offer.status !== 'pending') return NextResponse.json({ error: "Esta oferta ya no está disponible" }, { status: 400 });

  const fromInstance = await UserInstance.findOne({ userId: offer.fromUser._id });
  const toInstance = await UserInstance.findOne({ userId: token.sub });
  if (!fromInstance || !toInstance) return NextResponse.json({ error: "Aldea no encontrada" }, { status: 404 });
  if (!canReach(kindOf(toInstance), kindOf(fromInstance))) {
    return NextResponse.json({ error: "No podés comerciar con este jugador" }, { status: 403 });
  }

  const dx = (fromInstance.location?.x || 0) - (toInstance.location?.x || 0);
  const dy = (fromInstance.location?.y || 0) - (toInstance.location?.y || 0);
  const distance = Math.round(Math.sqrt(dx * dx + dy * dy));
  const estimatedSeconds = Math.max(30, distance * 2);

  const getRes = (inst: any, res: string) => inst.resources.find((r: any) => r.resource === res)?.amount || 0;
  const setRes = (inst: any, res: string, amount: number) => {
    const r = inst.resources.find((r: any) => r.resource === res);
    if (r) r.amount = Math.max(0, amount);
  };

  // Verificar recursos del oferente
  for (const [key, val] of offer.fromResources) {
    if (getRes(fromInstance, key) < Number(val)) {
      await TradeOffer.updateOne({ _id: offer._id, status: 'pending' }, { status: 'rejected' });
      return NextResponse.json({ error: `${offer.fromUser.fullname} ya no tiene suficiente ${nameOf(key)}` }, { status: 400 });
    }
  }

  // Verificar lo que paga quien acepta. Si no le alcanza, la oferta sigue en pie
  for (const [key, val] of offer.toResources) {
    if (getRes(toInstance, key) < Number(val)) {
      return NextResponse.json({ error: `No te alcanza: te falta ${nameOf(key)}` }, { status: 400 });
    }
  }

  // Reservar la oferta: si dos jugadores aceptan a la vez, solo uno la consigue
  const claimed = await TradeOffer.findOneAndUpdate(
    { _id: offer._id, status: 'pending' },
    {
      status: 'accepted',
      toUser: token.sub,
      distance,
      estimated_arrival_seconds: estimatedSeconds,
      estimated_arrival_timestamp: new Date(Date.now() + estimatedSeconds * 1000),
    },
    { returnDocument: 'after' },
  );
  if (!claimed) return NextResponse.json({ error: "Esta oferta ya no está disponible" }, { status: 400 });

  // Transferir oferta → destinatario
  for (const [key, val] of offer.fromResources) {
    setRes(fromInstance, key, getRes(fromInstance, key) - Number(val));
    setRes(toInstance, key, getRes(toInstance, key) + Number(val));
  }

  // Transferir pedido → oferente
  for (const [key, val] of offer.toResources) {
    setRes(toInstance, key, getRes(toInstance, key) - Number(val));
    setRes(fromInstance, key, getRes(fromInstance, key) + Number(val));
  }

  // Los rivales de la demo son compartidos: nunca cambian
  const fromRival = kindOf(fromInstance) === 'rival';
  await Promise.all([toInstance.save(), !fromRival && fromInstance.save()]);

  return NextResponse.json({ message: "Intercambio aceptado", offer: claimed });
}