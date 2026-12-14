"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";

type NearbyItem = {
  userId: string;
  displayName: string;
  level: number;
  soldiers: number;
  elo: number;
  location: { x: number; y: number };
  distance: number;
  profilePicture: string | null;
};

type MissionTimeline = {
  id: string;
  defenderId: string;
  defenderName: string;
  soldiers: number;
  etaSeconds: number;
  phase: "outbound" | "combat" | "return" | "completed";
  startedAt: number;
  endsAt: number;
  result?: string;
};

const CASTLE_COLORS = [
  "#f59e0b",
  "#ef4444",
  "#22c55e",
  "#a855f7",
  "#3b82f6",
  "#f97316",
  "#14b8a6",
  "#eab308",
];

const hashId = (id: string) => {
  let hash = 0;
  for (let i = 0; i < id.length; i++) {
    hash = (hash << 5) - hash + id.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
};

const castleColorForId = (id: string) => CASTLE_COLORS[hashId(id) % CASTLE_COLORS.length];

const CASTLE_COLOR_SWATCH_CLASSES = [
  "bg-amber-500",
  "bg-rose-500",
  "bg-emerald-500",
  "bg-violet-500",
  "bg-sky-500",
  "bg-orange-500",
  "bg-teal-500",
  "bg-yellow-500",
];

const castleSwatchClassForId = (id: string) =>
  CASTLE_COLOR_SWATCH_CLASSES[hashId(id) % CASTLE_COLOR_SWATCH_CLASSES.length];

export default function NearbyPage() {
  const { data: session } = useSession();
  const router = useRouter();
  const [radius, setRadius] = useState(80);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [playerLocation, setPlayerLocation] = useState<{ x: number; y: number } | null>(null);
  const [nearby, setNearby] = useState<NearbyItem[]>([]);
  const [selected, setSelected] = useState<NearbyItem | null>(null);
  const [selectedTargets, setSelectedTargets] = useState<string[]>([]);
  const [soldiersPerMission, setSoldiersPerMission] = useState(5);
  const [battleMessage, setBattleMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [missionTimeline, setMissionTimeline] = useState<MissionTimeline[]>([]);
  const [zoom, setZoom] = useState(1.2);
  const mapAreaRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const mapEl = mapAreaRef.current;
    if (!mapEl) return;

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const delta = e.deltaY < 0 ? 0.12 : -0.12;
      setZoom((z) => Math.min(4, Math.max(0.8, Number((z + delta).toFixed(2)))));
    };

    mapEl.addEventListener("wheel", onWheel, { passive: false });
    return () => mapEl.removeEventListener("wheel", onWheel);
  }, []);

  const fetchNearby = async (r: number) => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/instances/nearby?radius=${r}`, { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "No se pudo cargar instancias cercanas");
        setNearby([]);
        return;
      }
      setPlayerLocation(data.playerLocation || null);
      setNearby(data.nearby || []);
      if ((data.nearby || []).length > 0) {
        setSelected(data.nearby[0]);
      } else {
        setSelected(null);
      }
    } catch {
      setError("Error de red al cargar instancias cercanas");
      setNearby([]);
      setSelected(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNearby(radius);
  }, [radius]);

  const points = useMemo(() => {
    if (!playerLocation) return [];

    const all = [
      {
        id: "me",
        name: "Tu instancia",
        x: playerLocation.x,
        y: playerLocation.y,
        color: "#0ea5a5",
        isMe: true,
      },
      ...nearby.map((n) => ({
        id: n.userId,
        name: n.displayName,
        x: n.location.x,
        y: n.location.y,
        color: castleColorForId(n.userId),
        isMe: false,
      })),
    ];

    // Agrupa por coordenada exacta para separar instancias solapadas.
    const groups = new Map<string, typeof all>();
    all.forEach((p) => {
      const key = `${p.x}-${p.y}`;
      const arr = groups.get(key) || [];
      arr.push(p);
      groups.set(key, arr);
    });

    const spreadWorld: Array<(typeof all)[number]> = [];
    groups.forEach((group) => {
      if (group.length === 1) {
        spreadWorld.push(group[0]);
        return;
      }

      const me = group.find((g) => g.isMe);
      const others = group.filter((g) => !g.isMe);

      if (me) spreadWorld.push(me);

      const spreadRadius = Math.max(4, 10 / zoom);
      others.forEach((item, i) => {
        const angle = (Math.PI * 2 * i) / Math.max(others.length, 1);
        spreadWorld.push({
          ...item,
          x: item.x + Math.cos(angle) * spreadRadius,
          y: item.y + Math.sin(angle) * spreadRadius,
        });
      });
    });

    // Ventana de visualización centrada en el jugador (coordenadas reales del mundo).
    const baseHalf = Math.max(60, radius * 1.2);
    const half = baseHalf / zoom;
    const minX = playerLocation.x - half;
    const maxX = playerLocation.x + half;
    const minY = playerLocation.y - half;
    const maxY = playerLocation.y + half;
    const w = Math.max(maxX - minX, 1);
    const h = Math.max(maxY - minY, 1);

    const projected = spreadWorld
      .map((p) => ({
        ...p,
        left: ((p.x - minX) / w) * 100,
        top: ((p.y - minY) / h) * 100,
      }))
      .filter((p) => p.left >= -8 && p.left <= 108 && p.top >= -8 && p.top <= 108);

    // Dibuja tu punto al final para que quede siempre visible.
    return projected.sort((a, b) => Number(a.isMe) - Number(b.isMe));
  }, [nearby, playerLocation, radius, zoom]);

  const toggleTarget = (targetId: string) => {
    setSelectedTargets((prev) =>
      prev.includes(targetId) ? prev.filter((x) => x !== targetId) : [...prev, targetId]
    );
  };

  const handleInstanceClick = (instanceId: string) => {
    const item = nearby.find((n) => n.userId === instanceId) || null;
    if (!item) return;

    if (selected?.userId === instanceId) {
      router.push(`/nearby/visit/${instanceId}`);
      return;
    }

    setSelected(item);
  };

  const handleMultiAttack = async () => {
    if (!session?.user?.id) {
      setBattleMessage("No autenticado");
      return;
    }
    if (selectedTargets.length === 0) {
      setBattleMessage("Selecciona al menos un objetivo");
      return;
    }
    if (soldiersPerMission <= 0) {
      setBattleMessage("Cantidad de soldados invalida");
      return;
    }

    setSending(true);
    setBattleMessage("");
    try {
      const res = await fetch("/api/battle/multi", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          attackerId: session.user.id,
          missions: selectedTargets.map((defenderId) => ({ defenderId, soldiers: soldiersPerMission })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setBattleMessage(data.error || "No se pudo enviar las misiones");
        return;
      }

      const now = Date.now();
      const created: MissionTimeline[] = (data.results || [])
        .filter((r: any) => r.success)
        .map((r: any) => {
          const defender = nearby.find((n) => n.userId === r.defenderId);
          const eta = Number(r.etaSeconds || 30);
          return {
            id: `${r.defenderId}-${now}-${Math.random().toString(36).slice(2, 6)}`,
            defenderId: r.defenderId,
            defenderName: defender?.displayName || "Objetivo",
            soldiers: r.soldiersSent || soldiersPerMission,
            etaSeconds: eta,
            phase: "outbound",
            startedAt: now,
            endsAt: now + eta * 1000,
            result: r.attackerWins
              ? `Victoria (+botin: oro ${r.loot?.gold || 0}, comida ${r.loot?.food || 0})`
              : "Derrota",
          };
        });

      setMissionTimeline((prev) => [...created, ...prev].slice(0, 20));

      if (created.length > 0) {
        window.dispatchEvent(
          new CustomEvent("battleMissionsUpdate", {
            detail: {
              newMissions: created,
              summary: data.summary,
            },
          })
        );
      }

      setBattleMessage(
        `Misiones: ${data.summary.ok} exitosas, ${data.summary.failed} fallidas. Soldados restantes: ${data.attackerSoldiersRemaining}`
      );
      setSelectedTargets([]);
    } catch {
      setBattleMessage("Error de red al enviar misiones");
    } finally {
      setSending(false);
    }
  };

  useEffect(() => {
    if (missionTimeline.length === 0) return;

    const timer = window.setInterval(() => {
      const now = Date.now();
      setMissionTimeline((prev) =>
        prev.map((m) => {
          if (m.phase === "completed") return m;

          const elapsed = now - m.startedAt;
          const oneWay = Math.max(1000, m.etaSeconds * 1000);

          if (m.phase === "outbound" && elapsed >= oneWay) {
            return {
              ...m,
              phase: "combat",
              startedAt: now,
              endsAt: now + 2500,
            };
          }

          if (m.phase === "combat" && now >= m.endsAt) {
            return {
              ...m,
              phase: "return",
              startedAt: now,
              endsAt: now + oneWay,
            };
          }

          if (m.phase === "return" && now >= m.endsAt) {
            return {
              ...m,
              phase: "completed",
              startedAt: now,
              endsAt: now,
            };
          }

          return m;
        })
      );
    }, 700);

    return () => window.clearInterval(timer);
  }, [missionTimeline.length]);

  return (
    <main className="min-h-screen bg-slate-950 p-6 text-white">
      <div className="mx-auto max-w-6xl">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-3xl font-black text-cyan-300">Instancias cercanas</h1>
          <button
            onClick={() => router.push("/edificios")}
            className="rounded-lg bg-red-600 px-4 py-2 font-bold hover:bg-red-500"
          >
            Volver al juego
          </button>
        </div>

        <div className="mb-4 flex items-center gap-3">
          <label htmlFor="radius" className="font-semibold text-slate-200">
            Radio de busqueda
          </label>
          <input
            id="radius"
            type="range"
            min={10}
            max={200}
            value={radius}
            onChange={(e) => setRadius(Number(e.target.value))}
            className="w-72"
          />
          <span className="rounded bg-slate-800 px-2 py-1 text-sm">{radius} unidades</span>
          <div className="ml-2 flex items-center gap-2 rounded border border-slate-700 bg-slate-900/80 px-2 py-1">
            <button
              onClick={() => setZoom((z) => Math.max(0.8, Number((z - 0.2).toFixed(2))))}
              className="rounded bg-slate-700 px-2 py-0.5 text-xs font-bold hover:bg-slate-600"
            >
              -
            </button>
            <span className="text-xs text-slate-200">Zoom {zoom.toFixed(1)}x</span>
            <button
              onClick={() => setZoom((z) => Math.min(4, Number((z + 0.2).toFixed(2))))}
              className="rounded bg-slate-700 px-2 py-0.5 text-xs font-bold hover:bg-slate-600"
            >
              +
            </button>
          </div>
        </div>

        <div className="mb-4 flex flex-wrap gap-3 text-xs text-slate-200">
          <div className="flex items-center gap-2 rounded border border-cyan-700/35 bg-slate-900/70 px-2 py-1">
            <span className="h-3 w-3 rounded-sm bg-cyan-500" />
            Tu instancia
          </div>
          <div className="flex items-center gap-2 rounded border border-amber-700/35 bg-slate-900/70 px-2 py-1">
            <span className="h-3 w-3 rounded-sm bg-amber-500" />
            Otras instancias (castillos por color)
          </div>
          <div className="rounded border border-slate-700 bg-slate-900/70 px-2 py-1 text-slate-300">
            Si se superponen, se separan automaticamente
          </div>
        </div>

        {error && <p className="mb-4 rounded bg-red-900/60 p-3 text-red-100">{error}</p>}

        <div className="grid gap-4 lg:grid-cols-[2fr,1fr]">
          <section
            ref={mapAreaRef}
            className="relative h-[520px] rounded-2xl border border-cyan-500/25 bg-gradient-to-b from-slate-900 to-slate-800 p-4"
          >
            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(6,182,212,0.15),transparent_62%)]" />
            {loading ? (
              <p className="relative">Cargando mapa...</p>
            ) : (
              <svg className="absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none">
                {points.map((p) => (
                  <g
                    key={p.id}
                    transform={`translate(${p.left} ${p.top})`}
                    onClick={() => {
                      if (!p.isMe) {
                        handleInstanceClick(p.id);
                      }
                    }}
                    className={p.isMe ? "cursor-default" : "cursor-pointer"}
                  >
                    <path
                      d="M -1.5 1.5 L 1.5 1.5 L 1.5 -0.4 L 0.8 -0.4 L 0.8 -1.1 L 0.3 -1.1 L 0.3 -0.4 L -0.3 -0.4 L -0.3 -1.1 L -0.8 -1.1 L -0.8 -0.4 L -1.5 -0.4 Z"
                      fill={p.color}
                      stroke="rgba(255,255,255,0.5)"
                      strokeWidth="0.18"
                    />
                    <circle cx="0" cy="1.9" r={p.isMe ? 0.55 : 0.4} fill={p.color} opacity="0.35" />
                    <title>{`${p.name} (${p.x}, ${p.y})`}</title>
                  </g>
                ))}
              </svg>
            )}
          </section>

          <aside className="rounded-2xl border border-amber-500/25 bg-slate-900 p-4">
            <h2 className="mb-3 text-xl font-extrabold text-amber-300">Detalle</h2>
            <div className="mb-3 rounded border border-cyan-600/30 bg-cyan-950/20 p-2">
              <p className="text-xs text-cyan-200">Ataque multiple</p>
              <div className="mt-2 flex items-center gap-2">
                <label htmlFor="soldiersPerMission" className="text-xs text-slate-300">Soldados por mision</label>
                <input
                  id="soldiersPerMission"
                  type="number"
                  min={1}
                  value={soldiersPerMission}
                  onChange={(e) => setSoldiersPerMission(Number(e.target.value) || 1)}
                  className="w-20 rounded bg-slate-800 px-2 py-1 text-xs"
                />
              </div>
              <button
                onClick={handleMultiAttack}
                disabled={sending}
                className="mt-2 w-full rounded bg-rose-700 px-2 py-2 text-xs font-bold hover:bg-rose-600 disabled:opacity-60"
              >
                {sending ? "Enviando..." : `Enviar a ${selectedTargets.length} objetivo(s)`}
              </button>
              {battleMessage && <p className="mt-2 text-xs text-slate-200">{battleMessage}</p>}
            </div>
            {!selected ? (
              <p className="text-slate-300">Selecciona una instancia del mapa.</p>
            ) : (
              <div className="space-y-2 text-sm">
                <p><strong>Jugador:</strong> {selected.displayName}</p>
                <p><strong>Distancia:</strong> {selected.distance}</p>
                <p><strong>Nivel:</strong> {selected.level}</p>
                <p><strong>Soldados:</strong> {selected.soldiers}</p>
                <p><strong>ELO:</strong> {selected.elo}</p>
                <p><strong>Ubicacion:</strong> ({selected.location.x}, {selected.location.y})</p>
                <label className="flex items-center gap-2 pt-2 text-xs text-slate-300">
                  <input
                    type="checkbox"
                    checked={selectedTargets.includes(selected.userId)}
                    onChange={() => toggleTarget(selected.userId)}
                  />
                  Seleccionar como objetivo
                </label>
                <div className="pt-3">
                  <button
                    onClick={() => router.push(`/nearby/visit/${selected.userId}`)}
                    className="mb-2 w-full rounded bg-indigo-600 px-3 py-2 font-bold hover:bg-indigo-500"
                  >
                    Visitar instancia
                  </button>
                  <button
                    onClick={() => router.push("/mercado")}
                    className="w-full rounded bg-emerald-600 px-3 py-2 font-bold hover:bg-emerald-500"
                  >
                    Ir a comerciar
                  </button>
                </div>
              </div>
            )}

            <div className="mt-5 border-t border-slate-700 pt-3">
              <h3 className="mb-2 text-sm font-bold text-slate-200">Historial de misiones</h3>
              <div className="max-h-56 space-y-2 overflow-y-auto pr-1">
                {missionTimeline.length === 0 ? (
                  <p className="text-xs text-slate-400">Aun no hay misiones recientes.</p>
                ) : (
                  missionTimeline.map((m) => (
                    <div key={m.id} className="rounded border border-slate-700 bg-slate-800/70 p-2 text-xs">
                      <p className="font-semibold text-slate-100">{m.defenderName}</p>
                      <p className="text-slate-300">{m.soldiers} soldados</p>
                      <p className="text-cyan-200">
                        Fase: {m.phase === "outbound" ? "Ida" : m.phase === "combat" ? "Combate" : m.phase === "return" ? "Retorno" : "Completada"}
                      </p>
                      {m.phase === "completed" && m.result && (
                        <p className="text-emerald-300">{m.result}</p>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="mt-5 border-t border-slate-700 pt-3">
              <h3 className="mb-2 text-sm font-bold text-slate-200">Instancias visibles</h3>
              <div className="max-h-52 space-y-2 overflow-y-auto pr-1">
                {nearby.length === 0 ? (
                  <p className="text-xs text-slate-400">No hay instancias dentro del radio.</p>
                ) : (
                  nearby.map((n) => (
                    <div key={n.userId} className="rounded border border-slate-700 bg-slate-800/70 p-2 text-xs">
                      <div className="mb-1 flex items-center gap-2">
                        <span className={`h-3 w-3 rounded-sm ${castleSwatchClassForId(n.userId)}`} />
                        <span className="font-semibold text-slate-100">{n.displayName}</span>
                      </div>
                      <p className="text-slate-300">Distancia: {n.distance}</p>
                      <button
                        onClick={() => handleInstanceClick(n.userId)}
                        className="mt-2 w-full rounded bg-indigo-700 px-2 py-1 font-semibold text-white hover:bg-indigo-600"
                      >
                        {selected?.userId === n.userId ? "Entrar al reino" : "Seleccionar/Visitar"}
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
}
