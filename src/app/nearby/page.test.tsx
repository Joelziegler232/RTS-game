// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import NearbyPage from './page';

const push = vi.hoisted(() => vi.fn());
const router = vi.hoisted(() => ({ push }));
const session = vi.hoisted(() => ({ data: { user: { id: 'yo' } }, status: 'authenticated' }));
vi.mock('next-auth/react', () => ({ useSession: () => session }));
vi.mock('next/navigation', () => ({ useRouter: () => router }));

const village = (userId: string, displayName: string, x: number) => ({
  userId, displayName, level: 3, soldiers: 2, elo: 1000, location: { x, y: 100 }, distance: 10, profilePicture: null,
});
const fetchMock = vi.fn();

beforeEach(() => {
  push.mockReset();
  fetchMock.mockReset();
  fetchMock.mockImplementation(async (url: string) => ({
    ok: true,
    json: async () => url === '/api/battle/multi'
      ? {
          results: [{ defenderId: 'b', success: true, etaSeconds: 30, soldiersSent: 4, attackerWins: true, loot: { gold: 5 } }],
          summary: { ok: 1, failed: 0 }, attackerSoldiersRemaining: 3,
        }
      : { playerLocation: { x: 100, y: 100 }, nearby: [village('a', 'Bruna', 110), village('b', 'Ciro', 90)] },
  }));
  vi.stubGlobal('fetch', fetchMock);
});
afterEach(cleanup);

it('el primer toque elige la aldea y el segundo la visita', async () => {
  render(<NearbyPage />);
  const marker = await screen.findByRole('button', { name: 'Aldea de Ciro' });
  fireEvent.click(marker);
  expect(push).not.toHaveBeenCalled();
  expect(screen.getByRole('heading', { name: 'Ciro' })).toBeTruthy();
  fireEvent.click(marker);
  expect(push).toHaveBeenCalledWith('/nearby/visit/b');
});

it('ataca a las aldeas marcadas con los soldados elegidos', async () => {
  render(<NearbyPage />);
  fireEvent.click(await screen.findByRole('checkbox', { name: 'Marcar a Ciro como objetivo' }));
  fireEvent.change(screen.getByLabelText('Soldados por ataque'), { target: { value: '4' } });
  fireEvent.click(screen.getByRole('button', { name: 'Atacar 1 aldea' }));
  await waitFor(() => expect(fetchMock.mock.calls.some(([url]) => url === '/api/battle/multi')).toBe(true));
  const call = fetchMock.mock.calls.find(([url]) => url === '/api/battle/multi')!;
  expect(JSON.parse(call[1].body)).toEqual({ attackerId: 'yo', missions: [{ defenderId: 'b', soldiers: 4 }] });
  expect((await screen.findByRole('status')).textContent).toBe('Salió 1 ataque. Te quedan 3 soldados.');
});
