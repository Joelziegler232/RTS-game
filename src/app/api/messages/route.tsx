import { NextRequest, NextResponse } from 'next/server';
import { connect } from '@/app/libs/mongodb';
import Message from '@/app/models/messageModel';
import User from '@/app/models/user';
import UserInstance from '@/app/models/instance';
import { getToken } from 'next-auth/jwt';

/**
 * GET /api/messages
 * Obtiene mensajes globales + mensajes privados para el usuario autenticado
 */
export const GET = async (req: NextRequest) => {
  try {
    await connect();

    const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
    const userId = token?.sub;

    // Obtener el ID de ObjectId del usuario
    let userObjectId = null;
    if (userId) {
      const user = await User.findById(userId);
      userObjectId = user?._id;
    }

    // Mensajes globales + privados para el usuario actual
    const query: any = {
      $or: [
        { messageType: 'global', toUserId: null }, // Mensajes globales
      ],
    };

    if (userObjectId) {
      // Agregar mensajes privados dirigidos a este usuario
      query.$or.push({ messageType: 'private', toUserId: userObjectId });
    }

    const messages = await Message.find(query)
      .sort({ createdAt: 1 })
      .limit(100);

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
    if (!sender) throw new Error('Usuario no encontrado');

    let toUserId = null;

    // Si es mensaje privado, buscar destinatario
    if (messageType === 'private' && toUsername) {
      const recipient = await User.findOne({
        fullname: { $regex: `^${toUsername.trim()}$`, $options: 'i' },
      });
      if (!recipient) {
        return NextResponse.json(
          { error: 'Usuario destinatario no encontrado' },
          { status: 404 }
        );
      }
      toUserId = recipient._id;

      // Si hay adjuntos, se transfieren al enviar el mensaje privado.
      if (Array.isArray(resourceAttachments) && resourceAttachments.length > 0) {
        const [senderInstance, recipientInstance] = await Promise.all([
          UserInstance.findOne({ userId: sender._id }),
          UserInstance.findOne({ userId: recipient._id }),
        ]);

        if (!senderInstance || !recipientInstance) {
          return NextResponse.json({ error: 'Instancia de usuario no encontrada' }, { status: 404 });
        }

        for (const item of resourceAttachments) {
          const resName = item.resource;
          const amount = Number(item.amount || 0);
          if (!resName || amount <= 0) continue;

          const senderRes = senderInstance.resources.find((r: any) => r.resource === resName);
          const recipientRes = recipientInstance.resources.find((r: any) => r.resource === resName);

          if (!senderRes || senderRes.amount < amount) {
            return NextResponse.json(
              { error: `No tienes suficiente ${resName} para adjuntar` },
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
      resourceAttachments: resourceAttachments || [],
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