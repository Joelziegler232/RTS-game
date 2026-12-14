import { NextRequest, NextResponse } from 'next/server';
import { connect } from '@/app/libs/mongodb';
import Message from '@/app/models/messageModel';
import User from '@/app/models/user';
import UserInstance from '@/app/models/instance';
import { getToken } from 'next-auth/jwt';
import { exactName, isAmount, isResource, kindOf, reachableBy } from '@/app/libs/players';
import { SAMPLE_MESSAGES } from '@/app/libs/guests';
import { RESOURCE_LABELS } from '@/lib/resources';

/**
 * GET /api/messages
 * Obtiene mensajes globales + mensajes privados para el usuario autenticado
 */
export const GET = async (req: NextRequest) => {
  try {
    await connect();

    const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
    const user = token?.sub ? await User.findById(token.sub) : null;
    if (!user) return NextResponse.json({ error: 'No autenticado' }, { status: 401 });
    if (kindOf(user) === 'guest') {
      return NextResponse.json(SAMPLE_MESSAGES.map((message) => ({ ...message, timestamp: user.createdAt })));
    }

    // Mensajes globales + privados para el usuario actual
    const query = {
      $or: [
        { messageType: 'global', toUserId: null },
        { messageType: 'private', toUserId: user._id },
      ],
    };

    // Los últimos 100, del más viejo al más nuevo
    const messages = (await Message.find(query).sort({ createdAt: -1 }).limit(100)).reverse();

    const populatedMessages = await Promise.all(
      messages.map(async (msg) => {
        const user = await User.findById(msg.senderId).select('fullname profilePicture');
        return {
          _id: msg._id,
          sender: user?.fullname || msg.senderName,
          senderPicture: user?.profilePicture || null,
          content: msg.content,
          resourceAttachments: msg.resourceAttachments || [],
          messageType: msg.messageType || 'global',
          isPrivate: msg.messageType === 'private',
          timestamp: msg.createdAt,
        };
      })
    );

    return NextResponse.json(populatedMessages);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
};

/**
 * POST /api/messages
 * Crear nuevo mensaje (global o privado)
 * Body: { content, toUsername?, resourceAttachments?, messageType? }
 */
export const POST = async (req: NextRequest) => {
  try {
    await connect();

    const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
    if (!token?.sub) {
      return NextResponse.json({ error: 'No autenticado' }, { status: 401 });
    }

    const { content, toUsername, resourceAttachments, messageType = 'global' } = await req.json();

    const sender = await User.findById(token.sub);
    if (!sender) return NextResponse.json({ error: 'No autenticado' }, { status: 401 });
    if (kindOf(sender) === 'guest') {
      return NextResponse.json({ error: 'En la demo podés leer mensajes, pero no enviarlos.' }, { status: 403 });
    }
    if (typeof content !== 'string' || !content.trim() || content.length > 1000) {
      return NextResponse.json({ error: 'Escribí un mensaje de hasta 1000 caracteres.' }, { status: 400 });
    }
    const attachments = resourceAttachments ?? [];
    if (!Array.isArray(attachments) || !attachments.every((a: any) => isResource(a?.resource) && isAmount(a.amount))) {
      return NextResponse.json({ error: 'Los recursos adjuntos no son válidos.' }, { status: 400 });
    }
    if (messageType === 'private' && !String(toUsername ?? '').trim()) {
      return NextResponse.json({ error: 'Escribí el nombre del destinatario.' }, { status: 400 });
    }

    let toUserId = null;

    // Si es mensaje privado, buscar destinatario
    if (messageType === 'private') {
      const recipient = await User.findOne({
        fullname: exactName(toUsername),
        kind: reachableBy('player'),
      });
      if (!recipient) {
        return NextResponse.json(
          { error: 'No encontramos a ese jugador.' },
          { status: 404 }
        );
      }
      if (recipient._id.equals(sender._id)) {
        return NextResponse.json({ error: 'No podés mandarte mensajes a vos mismo.' }, { status: 400 });
      }
      toUserId = recipient._id;

      // Si hay adjuntos, se transfieren al enviar el mensaje privado.
      if (attachments.length > 0) {
        const [senderInstance, recipientInstance] = await Promise.all([
          UserInstance.findOne({ userId: sender._id }),
          UserInstance.findOne({ userId: recipient._id }),
        ]);

        if (!senderInstance || !recipientInstance) {
          return NextResponse.json({ error: 'Aldea no encontrada' }, { status: 404 });
        }

        for (const item of attachments) {
          const resName = item.resource as keyof typeof RESOURCE_LABELS;
          const amount = Number(item.amount || 0);
          if (!resName || amount <= 0) continue;

          const senderRes = senderInstance.resources.find((r: any) => r.resource === resName);
          const recipientRes = recipientInstance.resources.find((r: any) => r.resource === resName);

          if (!senderRes || senderRes.amount < amount) {
            return NextResponse.json(
              { error: `No te alcanza para adjuntar: te falta ${RESOURCE_LABELS[resName].toLowerCase()}.` },
              { status: 400 }
            );
          }

          senderRes.amount -= amount;
          if (recipientRes) {
            recipientRes.amount += amount;
          } else {
            recipientInstance.resources.push({ resource: resName, amount });
          }
        }

        await Promise.all([senderInstance.save(), recipientInstance.save()]);
      }
    }

    const newMessage = new Message({
      senderId: sender._id,
      senderName: sender.fullname,
      senderPicture: sender.profilePicture,
      toUserId,
      content,
      resourceAttachments: attachments,
      messageType,
      isRead: false,
    });

    await newMessage.save();

    return NextResponse.json(
      {
        _id: newMessage._id,
        sender: sender.fullname,
        senderPicture: sender.profilePicture,
        content,
        resourceAttachments: newMessage.resourceAttachments,
        messageType,
        isPrivate: messageType === 'private',
        timestamp: newMessage.createdAt,
      },
      { status: 201 }
    );
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
};