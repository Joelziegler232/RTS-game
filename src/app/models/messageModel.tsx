
import mongoose from 'mongoose';

const messageSchema = new mongoose.Schema({
  senderId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  senderName: {
    type: String,
    required: true,
  },
  senderPicture: {
    type: String,
    default: null,
  },
  // HU7: Agregar destinatario para mensajes privados
  toUserId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null, // null = broadcast global
  },
  content: {
    type: String,
    required: true,
  },
  // HU7: Recursos adjuntos
  resourceAttachments: [
    {
      resource: String, // gold, food, lumber, stone
      amount: Number,
    },
  ],
  // Tipo de mensaje para filtrar en UI
  messageType: {
    type: String,
    enum: ['global', 'private', 'trade_notification'],
    default: 'global',
  },
  // Estado de lectura
  isRead: {
    type: Boolean,
    default: false,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
  // TTL: Limpiar mensajes después de 7 días
  expiresAt: {
    type: Date,
    default: () => new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
  },
});

// Índice para limpiar mensajes viejos automáticamente
messageSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
// Índice para búsqueda de mensajes privados
messageSchema.index({ toUserId: 1, createdAt: -1 });
// Índice para mensajes globales
messageSchema.index({ senderId: 1, createdAt: -1 }, { sparse: true });

const Message = mongoose.models.Message || mongoose.model('Message', messageSchema);
export default Message;