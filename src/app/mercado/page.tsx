"use client";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { useState, useEffect, useCallback } from "react";
import { BUILDING_SPRITES } from '@/app/edificios/utils/sprites';
import { Field } from '@/components/ui-medieval/Field';
import { buttonClass, MedievalButton } from '@/components/ui-medieval/MedievalButton';
import { Notice } from '@/components/ui-medieval/Notice';
import { PageShell } from '@/components/ui-medieval/PageShell';
import { Panel } from '@/components/ui-medieval/Panel';
import { ResourceBadge } from '@/components/ui-medieval/ResourceBadge';
import { describeResources, formatAmount, RESOURCE_KEYS, RESOURCE_LABELS, type ResourceAmounts, type ResourceKey } from '@/lib/resources';

const EMPTY = { lumber: 0, stone: 0, food: 0, gold: 0, money: 0 };
const nameOf = (key: ResourceKey) => RESOURCE_LABELS[key].toLowerCase();
const decimal = (value: number) => value.toLocaleString('es-AR', { maximumFractionDigits: 1 });

interface Resource {
  resource: string;
  amount: number;
}

export default function MercadoPage() {
  const { data: session } = useSession();
  const [resources, setResources] = useState<Resource[]>([]);
  const [tab, setTab] = useState<'convert' | 'trade'>('convert');

  // PESTAÑA CONVERTIR
  const [from, setFrom] = useState<ResourceKey>("money");
  const [to, setTo] = useState<ResourceKey>("lumber");
  const [amount, setAmount] = useState<string>("");
  const [message, setMessage] = useState<{ type: 'error' | 'success'; text: string } | null>(null);
  const fail = (text: string) => setMessage({ type: 'error', text });
  const succeed = (text: string) => setMessage({ type: 'success', text });

  // PESTAÑA COMERCIO REAL
  const [searchName, setSearchName] = useState('');
  const [openOrder, setOpenOrder] = useState(true);
  const [offer, setOffer] = useState(EMPTY);
  const [request, setRequest] = useState(EMPTY);
  const [pendingOffers, setPendingOffers] = useState<any[]>([]);
  const [loadingOffers, setLoadingOffers] = useState(true);
  const [filterResource, setFilterResource] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'recent' | 'distance'>('recent');

  const exchangeRates: Record<string, Record<string, number>> = {
    money: { gold: 0.2, lumber: 1.5, stone: 1.2, food: 2 },
    gold: { money: 5, lumber: 7, stone: 6, food: 10 },
    lumber: { money: 0.66, gold: 0.14, stone: 0.8, food: 1.3 },
    stone: { money: 0.83, gold: 0.16, lumber: 1.25, food: 1.6 },
    food: { money: 0.5, gold: 0.1, lumber: 0.77, stone: 0.62 },
  };

  const fetchResources = useCallback(async () => {
    if (!session?.user?.id) return;
    const res = await fetch(`/api/user_instance/${session.user.id}`);
    if (res.ok) {
      const data = await res.json();
      setResources(data.resources || []);
    }
  }, [session?.user?.id]);

  const fetchPendingOffers = useCallback(async () => {
    const res = await fetch('/api/trade/offers');
    if (res.ok) setPendingOffers(await res.json());
    else setMessage({ type: 'error', text: 'No se pudieron cargar las ofertas.' });
    setLoadingOffers(false);
  }, []);

  useEffect(() => {
    if (session?.user?.id) {
      fetchResources();
      if (tab === 'trade') fetchPendingOffers();
    }
  }, [session?.user?.id, tab, fetchResources, fetchPendingOffers]);

  const changeFrom = (next: ResourceKey) => {
    setFrom(next);
    if (next === to) setTo(from); // no se puede convertir un recurso en sí mismo
  };

  const changeTab = (next: 'convert' | 'trade') => {
    setTab(next);
    setMessage(null);
  };

  const handleExchange = async () => {
    setMessage(null);
    if (!amount || +amount <= 0) return fail("Escribí una cantidad mayor que cero.");

    const numAmount = parseFloat(amount);
    const rate = exchangeRates[from][to] || 0;
    const cost = numAmount;
    const gain = numAmount * rate;

    const fromRes = resources.find(r => r.resource === from);
    if (!fromRes || fromRes.amount < cost) return fail(`No te alcanza: tenés ${formatAmount(fromRes?.amount)} de ${nameOf(from)}.`);

    const updated = resources.map(r => {
      if (r.resource === from) return { ...r, amount: r.amount - cost };
      if (r.resource === to) return { ...r, amount: r.amount + gain };
      return r;
    });

    const res = await fetch(`/api/user_instance/${session?.user?.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ resources: updated }),
    });

    if (res.ok) {
      succeed(`Recibiste ${decimal(gain)} de ${nameOf(to)}.`);
      setAmount("");
      fetchResources();
    } else {
      fail("No se pudo convertir. Probá de nuevo.");
    }
  };

  const sendOffer = async () => {
    setMessage(null);
    if (!openOrder && !searchName.trim()) return fail("Escribí el nombre del jugador.");
    const totalOffer = Object.values(offer).reduce((a, b) => a + b, 0);
    const totalRequest = Object.values(request).reduce((a, b) => a + b, 0);
    if (totalOffer === 0 || totalRequest === 0) return fail("Elegí al menos un recurso para ofrecer y uno para pedir.");

    const res = await fetch('/api/trade/offer', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ toUsername: searchName, offer, request, openOrder }),
    });

    const data = await res.json();
    if (res.ok) succeed("Oferta enviada.");
    else fail(data.error || "No se pudo enviar la oferta.");
    if (res.ok) {
      setSearchName('');
      setOffer(EMPTY);
      setRequest(EMPTY);
      fetchPendingOffers();
      fetchResources();
    }
  };

  const acceptOffer = async (id: string) => {
    const res = await fetch(`/api/trade/offer/${id}/accept`, { method: 'POST' });
    const data = await res.json();
    if (res.ok) succeed("Aceptaste la oferta.");
    else fail(data.error || "No se pudo aceptar la oferta.");
    if (res.ok) {
      fetchPendingOffers();
      fetchResources();
    }
  };

  const cancelOffer = async (id: string) => {
    const res = await fetch(`/api/trade/offer/${id}/cancel`, { method: 'POST' });
    const data = await res.json();
    if (res.ok) succeed('Oferta cancelada.');
    else fail(data.error || 'No se pudo cancelar la oferta.');
    if (res.ok) {
      fetchPendingOffers();
    }
  };

  const filteredOffers = pendingOffers
    .filter((o) => {
      if (filterResource === 'all') return true;
      const fromEntries = Object.entries(o.fromResources || {});
      const toEntries = Object.entries(o.toResources || {});
      return [...fromEntries, ...toEntries].some(([k, v]: any) => k === filterResource && Number(v) > 0);
    })
    .sort((a, b) => {
      if (sortBy === 'distance') {
        return (a.relativeDistance || 999999) - (b.relativeDistance || 999999);
      }
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

  const owned: ResourceAmounts = Object.fromEntries(resources.map((r) => [r.resource, r.amount]));

  return (
    <PageShell title="Mercado" image={BUILDING_SPRITES.mercado} back={{ href: '/edificios', label: 'Volver al juego' }}>
      <div aria-label="Tus recursos" role="group" className="panel-wood mb-5 flex w-fit flex-wrap gap-1.5 !p-1.5">
        {RESOURCE_KEYS.map((key) => <ResourceBadge key={key} resource={key} amount={owned[key]} />)}
      </div>

      <div className="mb-5 flex flex-wrap gap-2">
        <MedievalButton aria-pressed={tab === 'convert'} variant={tab === 'convert' ? 'primary' : 'secondary'} onClick={() => changeTab('convert')}>
          Convertir recursos
        </MedievalButton>
        <MedievalButton aria-pressed={tab === 'trade'} variant={tab === 'trade' ? 'primary' : 'secondary'} onClick={() => changeTab('trade')}>
          Comerciar con jugadores
        </MedievalButton>
      </div>

      {message && <div className="mb-5"><Notice type={message.type}>{message.text}</Notice></div>}

      {tab === 'convert' && (
        <Panel title="Convertir recursos" className="max-w-3xl">
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="from-resource" className="mb-1 block text-sm font-bold">Entregás</label>
              <select id="from-resource" value={from} onChange={(e) => changeFrom(e.target.value as ResourceKey)}>
                {RESOURCE_KEYS.map((key) => <option key={key} value={key}>{RESOURCE_LABELS[key]}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="to-resource" className="mb-1 block text-sm font-bold">Recibís</label>
              <select id="to-resource" value={to} onChange={(e) => setTo(e.target.value as ResourceKey)}>
                {RESOURCE_KEYS.filter((key) => key !== from).map((key) => <option key={key} value={key}>{RESOURCE_LABELS[key]}</option>)}
              </select>
            </div>
            <Field id="amount-input" label="Cantidad" type="number" min={0} placeholder="100" value={amount} onChange={(e) => setAmount(e.target.value)} />
          </div>
          {Number(amount) > 0 && (
            <p className="mt-4 text-lg font-bold">
              {`${decimal(Number(amount))} de ${nameOf(from)} se convierten en ${decimal(Number(amount) * exchangeRates[from][to])} de ${nameOf(to)}`}
            </p>
          )}
          <MedievalButton onClick={handleExchange} className="mt-4 w-full sm:w-auto">Convertir</MedievalButton>
        </Panel>
      )}

      {tab === 'trade' && (
        <div className="grid items-start gap-5 lg:grid-cols-2">
          {session?.user?.isGuest ? (
          <Panel title="Demo">
            <p>Podés aceptar las ofertas de ejemplo. Para publicar las tuyas y comerciar con otros jugadores necesitás una cuenta.</p>
            <Link href="/register" className={buttonClass('primary', 'mt-4')}>Crear cuenta</Link>
          </Panel>
          ) : (
          <Panel title="Nueva oferta">
            <label className="mb-3 flex items-center gap-2">
              <input type="checkbox" checked={openOrder} onChange={(e) => setOpenOrder(e.target.checked)} />
              Que la pueda aceptar cualquier jugador
            </label>
            {!openOrder && (
              <Field id="player-name" label="Nombre del jugador" value={searchName} onChange={(e) => setSearchName(e.target.value)} placeholder="Nombre exacto" className="mb-3" />
            )}
            <div className="grid grid-cols-2 gap-4">
              <ResourceInputs id="offer" title="Ofrezco" values={offer} onChange={setOffer} />
              <ResourceInputs id="request" title="Pido" values={request} onChange={setRequest} />
            </div>
            <MedievalButton onClick={sendOffer} className="mt-4 w-full">Enviar oferta</MedievalButton>
          </Panel>
          )}

          <Panel title="Ofertas pendientes">
            <div className="mb-4 grid grid-cols-2 gap-3">
              <select aria-label="Filtrar ofertas por recurso" value={filterResource} onChange={(e) => setFilterResource(e.target.value)}>
                <option value="all">Todos los recursos</option>
                {RESOURCE_KEYS.map((key) => <option key={key} value={key}>{RESOURCE_LABELS[key]}</option>)}
              </select>
              <select aria-label="Ordenar ofertas" value={sortBy} onChange={(e) => setSortBy(e.target.value as 'recent' | 'distance')}>
                <option value="recent">Más recientes</option>
                <option value="distance">Más cercanas</option>
              </select>
            </div>
            {filteredOffers.length === 0 ? (
              <p className="py-8 text-center">{loadingOffers ? 'Buscando ofertas...' : 'No hay ofertas pendientes.'}</p>
            ) : (
              <ul className="grid gap-3">
                {filteredOffers.map((o) => {
                  const author = o.fromUser?.fullname || 'Jugador';
                  const isMine = o.fromUser?._id?.toString() === session?.user?.id;
                  const forMe = !o.toUser || o.toUser._id?.toString() === session?.user?.id;
                  return (
                    <li key={o._id} aria-label={`Oferta de ${author}`} className="rounded-md border-2 border-[#b08a55] bg-[#fff8e6]/60 p-3">
                      <h3 className="break-words font-bold">{author}</h3>
                      <p className="text-sm">
                        {o.toUser ? `Para ${o.toUser.fullname}` : 'Para cualquier jugador'}
                        {!isMine && o.relativeDistance != null && ` · A ${o.relativeDistance} de distancia`}
                        {o.status === 'in_progress' && ' · En camino'}
                      </p>
                      <dl className="my-2 grid grid-cols-[auto_1fr] gap-x-3">
                        <dt className="font-bold">Ofrece</dt><dd>{describeResources(o.fromResources || {})}</dd>
                        <dt className="font-bold">Pide</dt><dd>{describeResources(o.toResources || {})}</dd>
                      </dl>
                      {forMe && !isMine && o.status === 'pending' && <MedievalButton onClick={() => acceptOffer(o._id)}>Aceptar</MedievalButton>}
                      {isMine && o.status === 'pending' && <MedievalButton variant="danger" onClick={() => cancelOffer(o._id)}>Cancelar</MedievalButton>}
                    </li>
                  );
                })}
              </ul>
            )}
          </Panel>
        </div>
      )}
    </PageShell>
  );
}

function ResourceInputs({ id, title, values, onChange }: {
  id: string;
  title: string;
  values: typeof EMPTY;
  onChange: (values: typeof EMPTY) => void;
}) {
  return (
    <fieldset className="min-w-0">
      <legend className="mb-2 font-display text-lg font-bold">{title}</legend>
      <div className="grid gap-2">
        {RESOURCE_KEYS.map((key) => (
          <div key={key} className="grid grid-cols-[4.5rem_minmax(0,1fr)] items-center gap-2">
            <label htmlFor={`${id}-${key}`}>{RESOURCE_LABELS[key]}</label>
            <input id={`${id}-${key}`} type="number" min={0} value={values[key]} onChange={(e) => onChange({ ...values, [key]: Number(e.target.value) || 0 })} />
          </div>
        ))}
      </div>
    </fieldset>
  );
}
