import { expect, it } from 'vitest';
import UserInstance from '@/app/models/instance';
import { spendResources } from './resources';

const stored = () =>
  new UserInstance({
    userId: '1',
    resources: [
      { resource: 'money', amount: 300 },
      { resource: 'lumber', amount: 50 },
    ],
  }).resources;

const amounts = (list: { resource: string; amount: number }[]) => list.map((r) => [r.resource, r.amount]);

it('descuenta el costo de los recursos guardados', () => {
  const result = spendResources(stored(), { money: 200 });
  expect(result.missing).toEqual([]);
  expect(amounts(result.resources)).toEqual([['money', 100], ['lumber', 50]]);
});

it('avisa qué recursos faltan, también los que no existen', () => {
  expect(spendResources(stored(), { money: 200, lumber: 60, stone: 40 }).missing).toEqual(['lumber', 'stone']);
});

it('no modifica los recursos originales', () => {
  const resources = stored();
  spendResources(resources, { money: 200 });
  expect(resources[0].amount).toBe(300);
});
