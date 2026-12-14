// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import RegisterPage from './page';

const post = vi.hoisted(() => vi.fn());
const router = vi.hoisted(() => ({ push: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => router }));
vi.mock('next-auth/react', () => ({ signIn: vi.fn(async () => ({ ok: true })) }));
vi.mock('axios', async (original) => {
  const actual = await original<typeof import('axios')>();
  return { ...actual, default: { ...actual.default, post } };
});

afterEach(cleanup);

it('no deja la contraseña en la consola', async () => {
  const log = vi.spyOn(console, 'log').mockImplementation(() => {});
  post.mockResolvedValue({ data: { email: 'ana@example.test' } });
  render(<RegisterPage />);
  fireEvent.change(screen.getByLabelText('Nombre de jugador'), { target: { value: 'Ana_1' } });
  fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'ana@example.test' } });
  fireEvent.change(screen.getByLabelText('Contraseña'), { target: { value: 'secreta1' } });
  fireEvent.click(screen.getByRole('button', { name: 'Crear cuenta' }));
  await waitFor(() => expect(router.push).toHaveBeenCalledWith('/welcome'));
  expect(JSON.stringify(log.mock.calls)).not.toContain('secreta1');
  log.mockRestore();
});
