import { BUILDING_SPRITES } from './sprites';

export interface Structure {
  id: number;
  name: string;
  type: 'lumber' | 'gold_mine' | 'stone_mine' | 'ayuntamiento' | 'shipyard' | 'mill' | 'house' | 'barracks' | 'mercado'; 
  spriteImage?: string;
  cost: {
    gold?: number;
    money?: number;
    food?: number;
    lumber?: number;
    stone?: number;
  };
  width?: number;
  height?: number;
  produccion_hora?: number;
  obreros?: number;
  level?: number;
  desbloqueo: number;
  maxObreros?: number;
  maxCapacity?: number;
  aumentar?: boolean;
  position?: { x: number; y: number };
  updateTime?: Date;
  capacity?: number;
  aldeanos_por_casa?: number;
  requiredVillagers?: number;
  description?: string;
}


export interface Generadores extends Structure {
  type: 'lumber' | 'gold_mine' | 'stone_mine' | 'mill';
  produccion_hora: number;
  obreros: number;           
  maxObreros: number;
  maxCapacity: number;
  capacity: number;
  updateTime: Date;
}

export const structures: Structure[] = [
  {
    id: 1,
    name: 'Aserradero',
    type: 'lumber',
    spriteImage: BUILDING_SPRITES.lumber,
    cost: { money: 100, lumber: 50 },
    produccion_hora: 720,
    level: 1,
    desbloqueo: 2,
    maxObreros: 5,
    maxCapacity: 200,
    requiredVillagers: 1,
  },
  {
    id: 2,
    name: 'Ayuntamiento',
    type: 'ayuntamiento',
    spriteImage: BUILDING_SPRITES.ayuntamiento,
    cost: {},
    desbloqueo: 1,
    requiredVillagers: 0,
  },
  {
    id: 3,
    name: 'Puerto',
    type: 'shipyard',
    spriteImage: BUILDING_SPRITES.shipyard,
    cost: { money: 300, lumber: 80 },
    desbloqueo: 4,
    requiredVillagers: 2,
  },
  {
    id: 4,
    name: 'Mina de oro',
    type: 'gold_mine',
    spriteImage: BUILDING_SPRITES.gold_mine,
    cost: { money: 150, lumber: 70 },
    produccion_hora: 720,
    level: 1,
    desbloqueo: 3,
    maxObreros: 3,
    maxCapacity: 200,
    requiredVillagers: 1,
  },
  {
    id: 5,
    name: 'Mina de piedra',
    type: 'stone_mine',
    spriteImage: BUILDING_SPRITES.stone_mine,
    cost: { money: 120, lumber: 60 },
    produccion_hora: 720,
    level: 1,
    desbloqueo: 3,
    maxObreros: 3,
    maxCapacity: 200,
    requiredVillagers: 1,
  },
  {
    id: 6,
    name: 'Molino',
    type: 'mill',
    spriteImage: BUILDING_SPRITES.mill,
    cost: { money: 200, lumber: 100 },
    produccion_hora: 720,
    level: 1,
    desbloqueo: 2,
    maxObreros: 5,
    maxCapacity: 200,
    requiredVillagers: 1,
  },
  {
    id: 7,
    name: 'Casa',
    type: 'house',
    spriteImage: BUILDING_SPRITES.house,
    cost: { money: 150, lumber: 50 },
    aldeanos_por_casa: 5,
    desbloqueo: 2,
    requiredVillagers: 1,
  },
  {
    id: 8,
    name: 'Cuartel',
    type: 'barracks',
    spriteImage: BUILDING_SPRITES.barracks,
    cost: { money: 300, lumber: 100 },
    desbloqueo: 3,
    requiredVillagers: 2,
  },

{
  id: 9,
  name: "Mercado",
  type: "mercado",
  spriteImage: BUILDING_SPRITES.mercado,
  cost: { gold: 200, money: 1000 },
  desbloqueo: 4,
  produccion_hora: 0,
  obreros: 0,
  maxObreros: 0,
  capacity: 0,
  maxCapacity: 0,
  level: 1,
  aumentar: false,
},

];

export const structuresForBackend = structures;