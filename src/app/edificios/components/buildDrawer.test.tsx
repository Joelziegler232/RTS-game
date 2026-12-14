// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import BuildDrawer from './buildDrawer';

afterEach(cleanup);

const rich = { lumber: 5000, food: 5000, stone: 5000, gold: 5000, money: 5000 };
const townHall = [{ id: 2, name: 'Ayuntamiento', type: 'ayuntamiento' as const, cost: {}, desbloqueo: 1 }];

function setup(props: Partial<Parameters<typeof BuildDrawer>[0]> = {}) {
  const onBuild = vi.fn();
  const setStructure = vi.fn();
  render(
    <BuildDrawer open onClose={() => {}} onBuild={onBuild} setStructure={setStructure} playerLevel={3} ayuntamientoArray={townHall} resources={rich} {...props} />,
  );
  return { onBuild, setStructure };
}

const card = (name: string) => screen.getByRole('listitem', { name });

it('construye si alcanzan los recursos', () => {
  const { onBuild, setStructure } = setup();
  fireEvent.click(within(card('Casa')).getByRole('button', { name: 'Construir Casa' }));
  expect(setStructure).toHaveBeenCalledWith(7);
  expect(onBuild).toHaveBeenCalledWith({ money: 150, lumber: 50 });
});

it('marca lo que no alcanza y no deja construir', () => {
  setup({ resources: { ...rich, lumber: 10 } });
  expect(within(card('Casa')).getByText('Madera: 50 (no alcanza)')).toBeTruthy();
  expect(within(card('Casa')).getByRole<HTMLButtonElement>('button').disabled).toBe(true);
});

it('muestra los edificios bloqueados con el nivel que piden', () => {
  setup();
  expect(within(card('Puerto')).getByText('Nivel 4')).toBeTruthy();
  expect(within(card('Puerto')).queryByRole('button')).toBeNull();
});

it('no ofrece un segundo ayuntamiento', () => {
  setup();
  expect(screen.queryByRole('listitem', { name: 'Ayuntamiento' })).toBeNull();
});
