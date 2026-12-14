import { NextRequest, NextResponse } from 'next/server';
import { connect } from '@/app/libs/mongodb';
import UserInstance from '@/app/models/instance';
import User from '@/app/models/user';
import { generateMap } from '../../mapController';
import { structuresForBackend } from '@/app/edificios/utils/StructuresData';
import { v4 as uuidv4 } from 'uuid';
import { getToken } from 'next-auth/jwt';
import { spendResources } from '@/app/libs/resources';
import { isAmount, isResource, kindOf } from '@/app/libs/players';
import { RESOURCE_LABELS, type ResourceKey } from '@/lib/resources';

const namesOf = (keys: string[]) => keys.map((key) => RESOURCE_LABELS[key as ResourceKey].toLowerCase()).join(', ');

// ============================================================
// GET → Obtiene la instancia completa del jugador
// ============================================================
//mapsss 3
export async function GET(request: NextRequest, props: { params: Promise<{ userId: string }> }) {
  const params = await props.params;
  try {
    await connect();
    
    // Validar autorización
    const token = await getToken({ req: request, secret: process.env.NEXTAUTH_SECRET });
    if (!token?.sub || token.sub !== params.userId) {
      return NextResponse.json({ error: 'No autenticado o sin permiso' }, { status: 403 });
    }
    
    const instance = await UserInstance.findOne({ userId: params.userId });

    if (!instance) {
      return NextResponse.json({ error: 'Aldea no encontrada' }, { status: 404 });
    }

    return NextResponse.json({
      ...instance.toObject(),
      map: instance.map || { grid: [], createdAt: new Date() },
    });

  } catch (error: any) {
    console.error('GET ERROR:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// ============================================================
// POST → Crea una nueva instancia (solo la primera vez)
// ============================================================
export async function POST(request: NextRequest, props: { params: Promise<{ userId: string }> }) {
  const params = await props.params;
  try {
    await connect();
    
    // Validar autorización
    const token = await getToken({ req: request, secret: process.env.NEXTAUTH_SECRET });
    if (!token?.sub || token.sub !== params.userId) {
      return NextResponse.json({ error: 'No autenticado o sin permiso' }, { status: 403 });
    }
    
    const user = await User.findById(params.userId);
    if (!user || kindOf(user) !== 'player') {
      return NextResponse.json({ error: 'No podés crear una aldea con esta cuenta' }, { status: 403 });
    }

    // Evitar crear dos veces
    const exists = await UserInstance.findOne({ userId: params.userId });
    if (exists) {
      return NextResponse.json({ error: 'La aldea ya existe' }, { status: 400 });
    }

    const newInstance = new UserInstance({
      userId: params.userId,
      buildings: [],
      resources: [
        { resource: 'gold', amount: 500 },
        { resource: 'money', amount: 5000 },
        { resource: 'food', amount: 200 },
        { resource: 'lumber', amount: 200 },
        { resource: 'stone', amount: 50 },
      ],
      population: { villagers: 0, maxPopulation: 0 },
      // 
      map: { 
      grid: generateMap(100), 
      createdAt: new Date() },
      units: [],
      aumentadores: [],
      location: { x: 0, y: 0 },
      level: 1,
    });
    
    //guarda en mongoDB
    await newInstance.save();
    return NextResponse.json(newInstance, { status: 201 });

  } catch (error: any) {
    console.error('POST ERROR:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// ============================================================
// PATCH → Actualiza la instancia (edificios, recursos, unidades, etc.)
// ============================================================
export async function PATCH(
  request: NextRequest,
  props: { params: Promise<{ userId: string }> }
) {
  const params = await props.params;
  try {
    await connect();
    
    // Validar autorización
    const token = await getToken({ req: request, secret: process.env.NEXTAUTH_SECRET });
    if (!token?.sub || token.sub !== params.userId) {
      return NextResponse.json({ error: 'No autenticado o sin permiso' }, { status: 403 });
    }
    
    const body = await request.json();

    const instance = await UserInstance.findOne({ userId: params.userId });
    if (!instance) {
      return NextResponse.json({ error: 'Aldea no encontrada' }, { status: 404 });
    }

    // Inicializar population de forma segura
    if (!instance.population) {
      instance.population = { villagers: 0, soldiers: 0, maxPopulation: 0 };
    }
    const pop = instance.population;
    pop.villagers ||= 0;
    pop.soldiers ||= 0;
    pop.maxPopulation ||= 0;

    const update: any = {};
    const arrayFilters: any[] = [];

    // 0) RECURSOS PRODUCIDOS: van primero para que los costos se descuenten de lo actual
    if (body.resources) {
      const sent = body.resources;
      if (!Array.isArray(sent) || !sent.every((r: any) => isResource(r?.resource) && isAmount(r.amount))) {
        return NextResponse.json({ error: 'Recursos inválidos' }, { status: 400 });
      }
      const { resources: current } = spendResources(instance.resources || [], {});
      for (const { resource, amount } of sent) {
        const found = current.find((r) => r.resource === resource);
        if (found) found.amount = amount;
      }
      instance.resources = current as any;
      update.$set = { resources: current };
    }

    // 1) CONSTRUIR EDIFICIOSSS 5
    if (body.building) { // recibe el patch de edificiosss
      const structure = structuresForBackend.find((s) => s.type === body.building.type);
      if (!structure) return NextResponse.json({ error: 'Edificio no válido' }, { status: 400 });
      if (instance.level < structure.desbloqueo)
        return NextResponse.json({ error: `Requiere nivel ${structure.desbloqueo}` }, { status: 400 });
      if (body.building.type === 'ayuntamiento' && instance.buildings.some((b: any) => b.type === 'ayuntamiento'))
        return NextResponse.json({ error: 'Ya existe un ayuntamiento' }, { status: 400 });

      // Descontar recursos del costo 7
      const { resources: newResources, missing } = spendResources(instance.resources || [], structure.cost);
      if (missing.length > 0) {
        return NextResponse.json({ error: `No te alcanza para construir. Falta: ${namesOf(missing)}.` }, { status: 400 });
      }
      update.$set = { ...(update.$set || {}), resources: newResources };
      instance.resources = newResources;

      // Agregar edificiosss 6
      update.$push = { ...(update.$push || {}), buildings: body.building };
      instance.buildings.push(body.building);

      // Casa → +5 población máxima
      if (body.building.type === 'house') {
        const newMaxPop = (instance.population?.maxPopulation || 0) + 5;
        update.$set = { ...(update.$set || {}), 'population.maxPopulation': newMaxPop };
        if (instance.population) instance.population.maxPopulation = newMaxPop;
      }
    }

    // 3) CREAR UNIDADES (aldeanos, unidadesss)
    if (body.units) {
      const unitsArray = Array.isArray(body.units) ? body.units : [body.units];
      const preparedUnits = unitsArray.map((u: any) => ({
        ...u,
        id: u.id || uuidv4(),
        position: u.position || { x: 0, y: 0 },
        type: u.type,
      }));

      const villagersToAdd = unitsArray.filter((u: any) => u.type === 'villager').length;

      update.$push = { ...(update.$push || {}), units: { $each: preparedUnits } };
      if (villagersToAdd > 0) {
        // aumentar población de aldeanos
        update.$inc = { ...(update.$inc || {}), 'population.villagers': villagersToAdd };
      }
    }

    // 4) CONVERTIR ALDEANOS → SOLDADOS
    if (body.soldier) {
      const soldiersArray = Array.isArray(body.soldier) ? body.soldier : [body.soldier];
      const decrease = soldiersArray.length;

      update.$push = { ...(update.$push || {}), units: { $each: soldiersArray } };
      update.$inc = { ...(update.$inc || {}), 'population.villagers': -decrease };
      pop.villagers = Math.max(0, pop.villagers - decrease);
    }

    // 5) ELIMINAR ALDEANOS
    if (body.removeVillager) {
      const removeCount = Number(body.removeVillager) || 0;
      update.$inc = { ...(update.$inc || {}), 'population.villagers': -removeCount };
      pop.villagers = Math.max(0, pop.villagers - removeCount);
    }

    // 6) ASIGNAR ALDEANO A EDIFICIO
    if (body.assignVillager) {
      const { id } = body.assignVillager;
      const building = instance.buildings.find((b: any) => b.id === id);
      if (!building) return NextResponse.json({ error: 'Edificio no encontrado' }, { status: 400 });
      if ((building.obreros || 0) >= (building.maxObreros || 999))
        return NextResponse.json({ error: 'No entran más aldeanos en este edificio' }, { status: 400 });
      if (pop.villagers <= 0) return NextResponse.json({ error: 'No hay aldeanos libres' }, { status: 400 });

      arrayFilters.push({ 'elem.id': id });
      update.$inc = { ...(update.$inc || {}), 'buildings.$[elem].obreros': 1, 'population.villagers': -1 };
    }

    // 7) QUITAR ALDEANO DE EDIFICIO
    if (body.removeVillagerFromBuilding) {
      const { id } = body.removeVillagerFromBuilding;
      const building = instance.buildings.find((b: any) => b.id === id);
      if (!building) return NextResponse.json({ error: 'Edificio no encontrado' }, { status: 400 });
      if ((building.obreros || 0) <= 0) return NextResponse.json({ error: 'No hay aldeanos asignados' }, { status: 400 });

      arrayFilters.push({ 'elem.id': id });
      update.$inc = { ...(update.$inc || {}), 'buildings.$[elem].obreros': -1, 'population.villagers': 1 };
    }

    // 7.1) MEJORAR CAPACIDAD/PRODUCCION DE EXTRACCION (HU4)
    if (body.upgradeExtractionBuilding) {
      const { id } = body.upgradeExtractionBuilding;
      const building = instance.buildings.find((b: any) => b.id === id);

      if (!building) {
        return NextResponse.json({ error: 'Edificio no encontrado' }, { status: 400 });
      }

      if (!['lumber', 'gold_mine', 'stone_mine', 'mill'].includes(building.type)) {
        return NextResponse.json({ error: 'Este edificio no se puede mejorar' }, { status: 400 });
      }

      const upgradeCost = { money: 200, stone: 40, lumber: 60 };
      const { resources: workingResources, missing } = spendResources(instance.resources || [], upgradeCost);
      if (missing.length > 0) {
        return NextResponse.json({ error: `No te alcanza para mejorar. Falta: ${namesOf(missing)}.` }, { status: 400 });
      }

      const nextCapacity = Math.min((building.maxCapacity || 200) + 150, 2000);
      const nextProd = Math.round((building.produccion_hora || 0) * 1.15);

      arrayFilters.push({ 'elem.id': id });
      update.$set = {
        ...(update.$set || {}),
        resources: workingResources,
        'buildings.$[elem].maxCapacity': nextCapacity,
        'buildings.$[elem].produccion_hora': nextProd,
      };

      instance.resources = workingResources;
    }

    // 8) ENTRENAR SOLDADOSSS EN CUARTEL
    if (body.addSoldier) {
      const soldier = body.addSoldier;

      if ((instance.population.villagers || 0) <= 0) {
        return NextResponse.json({ error: "No hay aldeanos disponibles" }, { status: 400 });
      }

      // resto 1 aldeano y sumo soldadosss
      instance.population.villagers -= 1;
      instance.population.soldiers = (instance.population.soldiers || 0) + 1;

      instance.units.push({
        id: soldier.id,
        type: "soldier",
        position: soldier.position,
        status: soldier.status || "idle",
      });

      // resto 30 de comida para entrenar soldadosss
      const foodResource = instance.resources.find((r: any) => r.resource === "food");
      if (foodResource) {
        foodResource.amount = Math.max(0, foodResource.amount - 30);
      }

      update.$set = {
        ...update.$set,
        "population.villagers": instance.population.villagers,
        "population.soldiers": instance.population.soldiers,
        resources: instance.resources,
      };
      update.$push = { ...update.$push, units: soldier };
    }

    // 9) CALCULAR NIVEL AUTOMÁTICO
    const buildingTypes = instance.buildings.map((b: any) => b.type);
    let newLevel = instance.level || 1;

    if (newLevel === 1 && buildingTypes.includes('ayuntamiento')) newLevel = 2;
    if (newLevel === 2 && buildingTypes.includes('mill') && buildingTypes.includes('lumber') && buildingTypes.includes('house')) newLevel = 3;
    if (newLevel === 3 && buildingTypes.includes('stone_mine') && buildingTypes.includes('gold_mine') && buildingTypes.includes('barracks')) newLevel = 4;

    if (newLevel !== instance.level) {
      update.$set = { ...(update.$set || {}), level: newLevel };
      instance.level = newLevel;
      await User.findByIdAndUpdate(params.userId, { level: newLevel }).catch(console.error);
    }

    // 10) APLICAR UPDATE Y DEVOLVER INSTANCIA ACTUALIZADA
    const updateOptions: any = {};
    if (arrayFilters.length > 0) updateOptions.arrayFilters = arrayFilters;

    // guarda en mongoDB 
    await UserInstance.updateOne(
      { userId: params.userId },
      update,
      updateOptions
    );
    // devuelve la instancia actualizada 
    const updatedInstance = await UserInstance.findOne({ userId: params.userId });
    if (!updatedInstance) {
      return NextResponse.json({ error: 'Aldea no encontrada' }, { status: 404 });
    }

    return NextResponse.json(updatedInstance);
  } catch (error: any) {
    console.error('PATCH ERROR:', error);
    return NextResponse.json({ error: error.message || 'Error interno' }, { status: 500 });
  }
}