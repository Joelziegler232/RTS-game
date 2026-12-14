// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import Inbox from './Inbox';

const session = vi.hoisted(() => ({ current: { data: { user: { id: 'yo', isGuest: false } } } }));
vi.mock('next-auth/react', () => ({ useSession: () => session.current }));

const fetchMock = vi.fn();
beforeEach(() => {
  fetchMock.mockImplementation(async (_url: string, init?: RequestInit) => (init?.method === 'POST'
    ? { ok: false, json: async () => ({ error: 'No encontramos a ese jugador.' }) }
    : { ok: true, json: async () => [{ _id: '1', sender: 'Bruna', content: 'Hola', timestamp: '2026-01-01', resourceAttachments: [{ resource: 'lumber', amount: 20 }] }] }));
  vi.stubGlobal('fetch', fetchMock);
});
afterEach(cleanup);

it('muestra los adjuntos en español', async () => {
  session.current.data.user.isGuest = false;
  render(<Inbox />);
  expect(await screen.findByText('20 madera')).toBeTruthy();
});

it('si el mensaje no sale lo avisa y no borra lo escrito', async () => {
  session.current.data.user.isGuest = false;
  render(<Inbox />);
  fireEvent.change(screen.getByLabelText('Mensaje'), { target: { value: 'Buenas' } });
  fireEvent.click(screen.getByRole('button', { name: 'Enviar' }));
  expect((await screen.findByRole('alert')).textContent).toBe('No encontramos a ese jugador.');
  expect(screen.getByLabelText<HTMLTextAreaElement>('Mensaje').value).toBe('Buenas');
});

it('el invitado lee pero no tiene dónde escribir', async () => {
  session.current.data.user.isGuest = true;
  render(<Inbox />);
  expect(await screen.findByText('Hola')).toBeTruthy();
  expect(screen.queryByLabelText('Mensaje')).toBeNull();
  expect(screen.getByRole('link', { name: 'Crear cuenta' }).getAttribute('href')).toBe('/register');
});
