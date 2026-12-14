import { afterEach, expect, it, vi } from 'vitest';
import { createVillage } from './demoVillage.mjs';

afterEach(() => vi.restoreAllMocks());

it('nunca pone un árbol donde se paran los aldeanos y soldados', () => {
  vi.spyOn(Math, 'random').mockReturnValue(0.01); // el azar que más árboles da
  const { units, map } = createVillage({ userId: 'x', location: { x: 0, y: 0 }, soldiers: 7 });
  expect(units.map((u: any) => map.grid[u.position.y][u.position.x])).toEqual(units.map(() => 'plains'));
});
