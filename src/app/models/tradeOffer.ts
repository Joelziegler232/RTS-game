
import mongoose from 'mongoose';

// Constante: máxima distancia permitida para comercio (HU8)
const MAX_TRADE_DISTANCE = 200; // unidades del mapa global

const tradeOfferSchema = new mongoose.Schema({
  fromUser: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  toUser: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: false,
    default: null,
  },
  // Tipo de quien ofrece: ver src/app/libs/players.ts
  fromKind: { type: String, enum: ['player', 'guest', 'rival'], default: 'player' },
  // HU8: Ubicaciones para validar distancia
  fromUserLocation: {
    x: Number,
    y: Number,
  },
  toUserLocation: {
    x: Number,
    y: Number,
  },
  // HU8: Distancia calculada (para referencia)
  distance: Number,
  
  fromResources: {
    type: Map,
    of: Number,
    required: true,
    default: () => new Map(),
  },
  toResources: {
    type: Map,
    of: Number,
    required: true,
    default: () => new Map(),
  },
  status: {
    type: String,
    enum: ['pending', 'accepted', 'rejected', 'cancelled', 'in_progress', 'completed'],
    default: 'pending',
  },
  // HU8: Tiempo estimado de entrega (en segundos)
  estimated_arrival_seconds: Number,
  estimated_arrival_timestamp: Date,
  
  createdAt: {
    type: Date,
    default: Date.now,
    expires: 86400, // Se borra después de 24h
  },
});

// Índices para búsquedas rápidas
tradeOfferSchema.index({ fromUser: 1, status: 1 });
tradeOfferSchema.index({ toUser: 1, status: 1 });
tradeOfferSchema.index({ estimated_arrival_timestamp: 1 }, { sparse: true });

export { MAX_TRADE_DISTANCE };
export default mongoose.models.TradeOffer || mongoose.model('TradeOffer', tradeOfferSchema);