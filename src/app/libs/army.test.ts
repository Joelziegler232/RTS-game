import { expect, it } from 'vitest';
import { syncUnitsWithSoldiers } from './army';

it('después de una batalla forma a los soldados a la vista, sin encimarlos', () => {
  const villager = { id: 'v', type: 'villager', position: { x: 47, y: 54 }, status: 'idle' };
  const instance: any = { population: { soldiers: 9 }, units: [villager, { id: 's', type: 'soldier', position: { x: 50, y: 50 } }] };
  syncUnitsWithSoldiers(instance);
  const soldiers = instance.units.filter((u: any) => u.type === 'soldier');
  expect(instance.units).toContain(villager);
  expect(soldiers).toHaveLength(9);
  expect(new Set(soldiers.map((u: any) => `${u.position.x},${u.position.y}`)).size).toBe(9);
  expect(new Set(soldiers.map((u: any) => u.id)).size).toBe(9);
  // El ayuntamiento está en 50,50 y los aldeanos en la fila 54
  expect(soldiers.every((u: any) => u.position.y > 54)).toBe(true);
});
