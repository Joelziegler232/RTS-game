// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { Hud } from './Hud';

afterEach(cleanup);

const base = {
  name: 'Joaquín', picture: null, level: 3, population: 10, populationCap: 15,
  soldiers: 6, freeVillagers: 2, onProfile: () => {},
};

it('muestra los cinco recursos con su nombre, también los que faltan', () => {
  render(<Hud {...base} resources={{ lumber: 1234.8, food: 400, stone: 0, gold: 500 }} />);
  expect(screen.getByLabelText('Madera: 1.234')).toBeTruthy();
  expect(screen.getByLabelText('Comida: 400')).toBeTruthy();
  expect(screen.getByLabelText('Piedra: 0')).toBeTruthy();
  expect(screen.getByLabelText('Oro: 500')).toBeTruthy();
  expect(screen.getByLabelText('Dinero: 0')).toBeTruthy();
  expect(screen.getByLabelText('Población: 10 de 15')).toBeTruthy();
});

it('recorta un nombre largo sin perderlo', () => {
  const name = 'A'.repeat(50);
  render(<Hud {...base} name={name} resources={{}} />);
  const label = screen.getByText(name);
  expect(label.className).toContain('truncate');
  expect(label.getAttribute('title')).toBe(name);
});
