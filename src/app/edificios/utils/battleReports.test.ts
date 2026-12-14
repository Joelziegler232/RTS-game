import { expect, it } from 'vitest';
import { lastIncomingAttack } from './battleReports';

const now = new Date('2026-01-02T12:00:00Z').getTime();
const report = (attackerId: string, hoursAgo: number) => ({ attackerId, timestamp: new Date(now - hoursAgo * 3600_000).toISOString() });

it('ignora los ataques que hizo uno mismo', () => {
  const theirs = report('otro', 2);
  expect(lastIncomingAttack([report('yo', 1), theirs], 'yo', now)).toBe(theirs);
  expect(lastIncomingAttack([report('yo', 1)], 'yo', now)).toBeUndefined();
});

it('ignora los de hace más de un día', () => {
  expect(lastIncomingAttack([report('otro', 25)], 'yo', now)).toBeUndefined();
  expect(lastIncomingAttack(undefined, 'yo', now)).toBeUndefined();
});
