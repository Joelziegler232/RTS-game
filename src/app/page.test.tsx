// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import Home from './page';

const session = vi.hoisted(() => ({ current: { data: null as unknown, status: 'unauthenticated' } }));
vi.mock('next-auth/react', () => ({ useSession: () => session.current }));

afterEach(cleanup);

it('sin sesión presenta el juego y ofrece entrar', () => {
  session.current = { data: null, status: 'unauthenticated' };
  render(<Home />);
  expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Tierras del Rey');
  expect(screen.getByRole('link', { name: 'Iniciar sesión' }).getAttribute('href')).toBe('/login');
  expect(screen.getByRole('link', { name: 'Crear cuenta' }).getAttribute('href')).toBe('/register');
  expect(screen.queryByRole('link', { name: 'Jugar' })).toBeNull();
});

it('con sesión lleva directo al juego', () => {
  session.current = { data: { user: { id: '1' } }, status: 'authenticated' };
  render(<Home />);
  expect(screen.getByRole('link', { name: 'Jugar' }).getAttribute('href')).toBe('/edificios');
  expect(screen.queryByRole('link', { name: 'Iniciar sesión' })).toBeNull();
});
