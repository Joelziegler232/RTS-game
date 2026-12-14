import { existsSync, statSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { BUILDING_SPRITES, OBJECT_SPRITES, TERRAIN_SPRITES, UNIT_SPRITES } from './sprites';

const all = [BUILDING_SPRITES, OBJECT_SPRITES, TERRAIN_SPRITES, UNIT_SPRITES].flatMap((map) => Object.values(map));

describe('sprites', () => {
  it.each(all)('%s existe y pesa menos de 100 KB', (url) => {
    const file = path.join('public', url);
    expect(existsSync(file)).toBe(true);
    expect(statSync(file).size).toBeLessThan(100 * 1024);
  });

  it('cada uno de los nueve edificios tiene su propia imagen', () => {
    expect(new Set(Object.values(BUILDING_SPRITES)).size).toBe(9);
  });
});
