// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import MercadoPage from './page';

const session = { data: { user: { id: 'yo', name: 'Ana' } }, status: 'authenticated' };
vi.mock('next-auth/react', () => ({ useSession: () => session }));

const offers = [
  {
    _id: 'a', status: 'pending', createdAt: '2026-01-02', relativeDistance: 12, estimated_arrival_seconds: 30,
    fromUser: { _id: 'otro', fullname: 'Bruna' }, toUser: null,
    fromResources: { lumber: 100, stone: 0 }, toResources: { gold: 20 },
  },
  {
    _id: 'b', status: 'pending', createdAt: '2026-01-01',
    fromUser: { _id: 'yo', fullname: 'Ana' }, toUser: null,
    fromResources: { food: 10 }, toResources: { money: 5 },
  },
];
const fetchMock = vi.fn();

beforeEach(() => {
  fetchMock.mockReset();
  fetchMock.mockImplementation(async (url: string) => ({
    ok: true,
    json: async () => (url === '/api/trade/offers' ? offers : {
      resources: [{ resource: 'money', amount: 300 }, { resource: 'lumber', amount: 10 }],
    }),
  }));
  vi.stubGlobal('fetch', fetchMock);
});
afterEach(cleanup);

const patches = () => fetchMock.mock.calls.filter(([, init]) => init?.method === 'PATCH');

it('convierte al mismo valor de siempre y lo dice en español', async () => {
  render(<MercadoPage />);
  await screen.findByLabelText('Dinero: 300');
  fireEvent.change(screen.getByLabelText('Cantidad'), { target: { value: '100' } });
  expect(screen.getByText('100 de dinero se convierten en 150 de madera')).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Convertir' }));
  await waitFor(() => expect(patches()).toHaveLength(1));
  expect(JSON.parse(patches()[0][1].body).resources).toEqual([
    { resource: 'money', amount: 200 }, { resource: 'lumber', amount: 160 },
  ]);
  expect((await screen.findByRole('status')).textContent).toBe('Recibiste 150 de madera.');
});

it('no convierte más de lo que hay', async () => {
  render(<MercadoPage />);
  await screen.findByLabelText('Dinero: 300');
  fireEvent.change(screen.getByLabelText('Cantidad'), { target: { value: '301' } });
  fireEvent.click(screen.getByRole('button', { name: 'Convertir' }));
  expect((await screen.findByRole('alert')).textContent).toBe('No te alcanza: tenés 300 de dinero.');
  expect(patches()).toHaveLength(0);
});

it('al elegir el mismo recurso de los dos lados cambia el destino', async () => {
  render(<MercadoPage />);
  fireEvent.change(screen.getByLabelText('Entregás'), { target: { value: 'lumber' } });
  expect(screen.getByLabelText<HTMLSelectElement>('Recibís').value).toBe('money');
});

it('muestra las ofertas en español con la acción que corresponde', async () => {
  render(<MercadoPage />);
  fireEvent.click(screen.getByRole('button', { name: 'Comerciar con jugadores' }));
  const theirs = within(await screen.findByRole('listitem', { name: 'Oferta de Bruna' }));
  expect(theirs.getByText('100 madera')).toBeTruthy();
  expect(theirs.getByText('20 oro')).toBeTruthy();
  expect(theirs.getByRole('button', { name: 'Aceptar' })).toBeTruthy();
  const mine = within(screen.getByRole('listitem', { name: 'Oferta de Ana' }));
  expect(mine.getByRole('button', { name: 'Cancelar' })).toBeTruthy();
  expect(mine.queryByRole('button', { name: 'Aceptar' })).toBeNull();
});

it('avisa que está buscando ofertas antes de decir que no hay', async () => {
  fetchMock.mockImplementation((url: string) => (url === '/api/trade/offers'
    ? new Promise(() => {})
    : Promise.resolve({ ok: true, json: async () => ({ resources: [] }) })));
  render(<MercadoPage />);
  fireEvent.click(screen.getByRole('button', { name: 'Comerciar con jugadores' }));
  expect(await screen.findByText('Buscando ofertas...')).toBeTruthy();
  expect(screen.queryByText('No hay ofertas pendientes.')).toBeNull();
});
