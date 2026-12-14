// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import Home from './page';

const session = vi.hoisted(() => ({ current: { data: null as unknown, status: 'unauthenticated' } }));
const { signIn, push } = vi.hoisted(() => ({ signIn: vi.fn(), push: vi.fn() }));
vi.mock('next-auth/react', () => ({ useSession: () => session.current, signIn }));
vi.mock('next/navigation', () => ({ useRouter: () => ({ push }) }));

afterEach(cleanup);

it('sin sesión presenta el juego y ofrece entrar', () => {
  session.current = { data: null, status: 'unauthenticated' };
  render(<Home />);
  expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Tierras del Rey');
  expect(screen.getByRole('link', { name: 'Iniciar sesión' }).getAttribute('href')).toBe('/login');
  expect(screen.getByRole('button', { name: 'Probar demo' })).toBeTruthy();
  expect(screen.queryByRole('link', { name: 'Jugar' })).toBeNull();
});

it('con sesión lleva directo al juego', () => {
  session.current = { data: { user: { id: '1' } }, status: 'authenticated' };
  render(<Home />);
  expect(screen.getByRole('link', { name: 'Jugar' }).getAttribute('href')).toBe('/edificios');
  expect(screen.queryByRole('link', { name: 'Iniciar sesión' })).toBeNull();
  expect(screen.queryByRole('button', { name: 'Probar demo' })).toBeNull();
});

it('la demo entra al juego sin pedir datos', async () => {
  session.current = { data: null, status: 'unauthenticated' };
  signIn.mockResolvedValue({ ok: true });
  render(<Home />);
  fireEvent.click(screen.getByRole('button', { name: 'Probar demo' }));
  await waitFor(() => expect(push).toHaveBeenCalledWith('/edificios'));
  expect(signIn).toHaveBeenCalledWith('guest', { redirect: false });
});

it('si la demo no se puede crear dice por qué y deja reintentar', async () => {
  push.mockClear();
  session.current = { data: null, status: 'unauthenticated' };
  signIn.mockResolvedValue({ ok: false, error: 'Ya creaste varias demos. Probá de nuevo en una hora.' });
  render(<Home />);
  fireEvent.click(screen.getByRole('button', { name: 'Probar demo' }));
  expect((await screen.findByRole('alert')).textContent).toBe('Ya creaste varias demos. Probá de nuevo en una hora.');
  expect(push).not.toHaveBeenCalled();
  expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Probar demo' }).disabled).toBe(false);
});
