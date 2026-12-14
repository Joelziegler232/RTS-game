"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { Minus, Plus } from "lucide-react";
import { BUILDING_SPRITES, TERRAIN_SPRITES } from "@/app/edificios/utils/sprites";
import { buttonClass, MedievalButton } from "@/components/ui-medieval/MedievalButton";
import { Field } from "@/components/ui-medieval/Field";
import { Notice } from "@/components/ui-medieval/Notice";
import { PageShell } from "@/components/ui-medieval/PageShell";
import { Panel } from "@/components/ui-medieval/Panel";
import { describeResources } from "@/lib/resources";
import { castleColor } from "./castleColors";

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

const PHASES: Record<MissionTimeline["phase"], string> = {
  outbound: "En camino",
  combat: "En combate",
  return: "Volviendo",
  completed: "Terminado",
};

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
  const [battleMessage, setBattleMessage] = useState<{ type: "error" | "success"; text: string } | null>(null);
  const fail = (text: string) => setBattleMessage({ type: "error", text });
  const [sending, setSending] = useState(false);
  const [missionTimeline, setMissionTimeline] = useState<MissionTimeline[]>([]);
  const [zoom, setZoom] = useState(1.2);
  const mapAreaRef = useRef<HTMLDivElement | null>(null);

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
        setError(data.error || "No se pudieron cargar las aldeas cercanas.");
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
      setError("No se pudo conectar con el servidor. Probá de nuevo.");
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
        name: "Tu aldea",
        x: playerLocation.x,
        y: playerLocation.y,
        color: "#1c130d",
        isMe: true,
      },
      ...nearby.map((n) => ({
        id: n.userId,
        name: n.displayName,
        x: n.location.x,
        y: n.location.y,
        color: castleColor(n.userId),
        isMe: false,
      })),
    ];

    // Agrupa por coordenada exacta para separar aldeas superpuestas.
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
      fail("Tu sesión venció. Volvé a iniciar sesión.");
      return;
    }
    if (selectedTargets.length === 0) {
      fail("Marcá al menos una aldea.");
      return;
    }
    if (soldiersPerMission <= 0) {
      fail("Elegí al menos un soldado.");
      return;
    }

    setSending(true);
    setBattleMessage(null);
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
        fail(data.error || "No se pudieron enviar los ataques.");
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
            defenderName: defender?.displayName || "Aldea rival",
            soldiers: r.soldiersSent || soldiersPerMission,
            etaSeconds: eta,
            phase: "outbound",
            startedAt: now,
            endsAt: now + eta * 1000,
            result: r.attackerWins
              ? `Victoria. Botín: ${describeResources(r.loot || {})}.`
              : "Derrota.",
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

      const { ok, failed } = data.summary;
      const left = data.attackerSoldiersRemaining;
      setBattleMessage({
        type: ok > 0 ? "success" : "error",
        text: [
          ok === 1 ? "Salió 1 ataque." : `Salieron ${ok} ataques.`,
          failed > 0 && (failed === 1 ? "Uno no pudo salir." : `${failed} no pudieron salir.`),
          left === 1 ? "Te queda 1 soldado." : `Te quedan ${left} soldados.`,
        ].filter(Boolean).join(" "),
      });
      setSelectedTargets([]);
    } catch {
      fail("No se pudo conectar con el servidor. Probá de nuevo.");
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

  const changeZoom = (delta: number) => setZoom((z) => Math.min(4, Math.max(0.8, Number((z + delta).toFixed(2)))));
  const targetCount = selectedTargets.length;

  return (
    <PageShell title="Aldeas cercanas" back={{ href: "/edificios", label: "Volver al juego" }}>
      {error && <div className="mb-4"><Notice type="error">{error}</Notice></div>}

      <div className="grid items-start gap-5 lg:grid-cols-[2fr_1fr]">
        <div className="grid gap-5">
          <section aria-label="Mapa de aldeas" className="panel-wood">
            <div className="mb-2 flex flex-wrap items-center gap-x-5 gap-y-2 px-1">
              <label htmlFor="radius" className="flex min-w-0 flex-1 items-center gap-3">
                <span className="whitespace-nowrap font-bold">Distancia: {radius}</span>
                <input id="radius" type="range" min={10} max={200} value={radius} onChange={(e) => setRadius(Number(e.target.value))} className="w-full min-w-24 max-w-xs accent-gold" />
              </label>
              <div className="flex gap-2">
                <MedievalButton variant="secondary" aria-label="Alejar" onClick={() => changeZoom(-0.2)} className="!px-2.5"><Minus aria-hidden className="h-4 w-4" /></MedievalButton>
                <MedievalButton variant="secondary" aria-label="Acercar" onClick={() => changeZoom(0.2)} className="!px-2.5"><Plus aria-hidden className="h-4 w-4" /></MedievalButton>
              </div>
            </div>
            <div
              ref={mapAreaRef}
              className="relative h-[60dvh] min-h-80 overflow-hidden rounded-md lg:h-[560px]"
              style={{ backgroundImage: `url(${TERRAIN_SPRITES.grass})`, backgroundSize: 64 }}
            >
              {loading ? (
                <p className="hud-item absolute left-3 top-3">Buscando aldeas...</p>
              ) : (
                points.map((p) => {
                  const marker = (
                    <>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={BUILDING_SPRITES.ayuntamiento} alt="" className={p.isMe ? "h-16 w-16" : "h-12 w-12"} />
                      <span
                        style={{ backgroundColor: p.color }}
                        className={`max-w-28 truncate rounded border px-1.5 text-sm font-bold text-white ${p.isMe || selected?.userId === p.id ? "border-gold" : "border-transparent"}`}
                      >
                        {p.name}
                      </span>
                    </>
                  );
                  const position = { left: `${p.left}%`, top: `${p.top}%` };
                  const className = "absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center rounded";
                  return p.isMe ? (
                    <div key={p.id} style={position} className={className}>{marker}</div>
                  ) : (
                    <button
                      key={p.id}
                      type="button"
                      aria-label={`Aldea de ${p.name}`}
                      aria-pressed={selected?.userId === p.id}
                      title={p.name}
                      style={position}
                      onClick={() => handleInstanceClick(p.id)}
                      className={`${className} hover:z-10 hover:brightness-110`}
                    >
                      {marker}
                    </button>
                  );
                })
              )}
            </div>
            <p className="px-1 pt-2 text-sm">Tocá una aldea para ver sus datos y otra vez para visitarla.</p>
          </section>

          {missionTimeline.length > 0 && (
            <Panel title="Ataques enviados">
              <ul className="grid max-h-72 gap-2 overflow-y-auto sm:grid-cols-2">
                {missionTimeline.map((m) => (
                  <li key={m.id} className="rounded-md border border-[#b08a55] bg-[#fff8e6]/60 p-2.5">
                    <p className="break-words font-bold">{m.defenderName}</p>
                    <p>{m.soldiers} {m.soldiers === 1 ? "soldado" : "soldados"} · {PHASES[m.phase]}</p>
                    {m.phase === "completed" && m.result && <p className="font-bold">{m.result}</p>}
                  </li>
                ))}
              </ul>
            </Panel>
          )}
        </div>

        <div className="grid gap-5">
          <Panel title="Aldea elegida">
            {!selected ? (
              <p>{loading ? "Buscando aldeas..." : "No hay aldeas a esta distancia. Probá aumentarla."}</p>
            ) : (
              <>
                <h3 className="break-words text-xl font-bold">{selected.displayName}</h3>
                <dl className="my-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-0.5">
                  <dt>Nivel</dt><dd className="font-bold">{selected.level}</dd>
                  <dt>Soldados</dt><dd className="font-bold">{selected.soldiers}</dd>
                  <dt>Puntaje</dt><dd className="font-bold">{selected.elo}</dd>
                  <dt>Distancia</dt><dd className="font-bold">{selected.distance}</dd>
                  <dt>Ubicación</dt><dd className="font-bold">{selected.location.x}, {selected.location.y}</dd>
                </dl>
                <div className="flex flex-wrap gap-2">
                  <Link href={`/nearby/visit/${selected.userId}`} className={buttonClass("primary", "flex-1")}>Visitar</Link>
                  <Link href="/mercado" className={buttonClass("secondary", "flex-1")}>Comerciar</Link>
                </div>
              </>
            )}
          </Panel>

          <Panel title="Atacar">
            <p className="mb-2">Marcá las aldeas que querés atacar.</p>
            <ul className="mb-4 grid max-h-64 gap-1.5 overflow-y-auto">
              {nearby.map((n) => (
                <li key={n.userId}>
                  <label className="flex cursor-pointer items-center gap-2 rounded-md border border-[#b08a55] bg-[#fff8e6]/60 px-2.5 py-1.5">
                    <input
                      type="checkbox"
                      aria-label={`Marcar a ${n.displayName} como objetivo`}
                      checked={selectedTargets.includes(n.userId)}
                      onChange={() => toggleTarget(n.userId)}
                    />
                    <span aria-hidden className="h-3 w-3 shrink-0 rounded-sm" style={{ backgroundColor: castleColor(n.userId) }} />
                    <span className="min-w-0 flex-1 truncate font-bold">{n.displayName}</span>
                    <span className="whitespace-nowrap text-sm">{n.soldiers} {n.soldiers === 1 ? "soldado" : "soldados"}</span>
                  </label>
                </li>
              ))}
            </ul>
            <Field id="soldiersPerMission" label="Soldados por ataque" type="number" min={1} value={soldiersPerMission} onChange={(e) => setSoldiersPerMission(Number(e.target.value) || 1)} />
            <MedievalButton variant="danger" onClick={handleMultiAttack} disabled={sending || targetCount === 0} className="mt-3 w-full">
              {sending ? "Enviando..." : targetCount === 0 ? "Atacar" : `Atacar ${targetCount} ${targetCount === 1 ? "aldea" : "aldeas"}`}
            </MedievalButton>
            {battleMessage && <div className="mt-3"><Notice type={battleMessage.type}>{battleMessage.text}</Notice></div>}
          </Panel>
        </div>
      </div>
    </PageShell>
  );
}
