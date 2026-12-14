import { expect, it } from 'vitest';
import { villageView } from './villageView';

it('se centra en el ayuntamiento', () => {
  expect(villageView(100, 100, { x: 50, y: 50 }, false)).toEqual({ x: 35, y: 40, cols: 30, rows: 20 });
});
it('no se sale del mapa en los bordes', () => {
  expect(villageView(100, 100, { x: 2, y: 99 }, false)).toEqual({ x: 0, y: 80, cols: 30, rows: 20 });
});
it('puede mostrar el mapa completo, y uno más chico que la vista', () => {
  expect(villageView(100, 100, { x: 50, y: 50 }, true)).toEqual({ x: 0, y: 0, cols: 100, rows: 100 });
  expect(villageView(10, 8, { x: 5, y: 5 }, false)).toEqual({ x: 0, y: 0, cols: 10, rows: 8 });
});
