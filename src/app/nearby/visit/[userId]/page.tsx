"use client";

import Image from "next/image";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";

type VisitData = {
  owner: {
    id: string;
    name: string;
    profilePicture: string | null;
    level: number;
  };
  location: { x: number; y: number };
  population: { villagers: number; soldiers: number; maxPopulation: number };
  map: { grid: string[][] };
  buildings: Array<{ type: string; position?: { x: number; y: number } }>;
  buildingCountByType: Record<string, number>;
};

const CASTLE_COLORS = [
  "bg-amber-500",
  "bg-rose-500",
  "bg-emerald-500",
  "bg-violet-500",
  "bg-sky-500",
  "bg-orange-500",
  "bg-teal-500",
  "bg-yellow-500",
];

const hashId = (id: string) => {
  let hash = 0;
  for (let i = 0; i < id.length; i++) {
    hash = (hash << 5) - hash + id.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
};

export default function VisitInstancePage() {
  const params = useParams<{ userId: string }>();
  const router = useRouter();
  const [data, setData] = useState<VisitData | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const mapCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [gridSize, setGridSize] = useState<{ w: number; h: number }>({ w: 0, h: 0 });
  const [hoveredBuilding, setHoveredBuilding] = useState<{ type: string; x: number; y: number } | null>(null);

  useEffect(() => {
    const run = async () => {
      if (!params?.userId) return;
      setLoading(true);
      setError("");
      try {
        const res = await fetch(`/api/instances/public/${params.userId}`, { cache: "no-store" });
        const body = await res.json();
        if (!res.ok) {
          setError(body.error || "No se pudo cargar la instancia");
          setData(null);
          return;
        }
        setData(body);
      } catch {
        setError("Error de red al cargar la instancia");
      } finally {
        setLoading(false);
      }
    };
    run();
  }, [params?.userId]);

  const castleColorClass = useMemo(() => {
    if (!params?.userId) return "bg-slate-500";
    return CASTLE_COLORS[hashId(params.userId) % CASTLE_COLORS.length];
  }, [params?.userId]);

  useEffect(() => {
    if (!data?.map?.grid?.length || !mapCanvasRef.current) return;

    const canvas = mapCanvasRef.current;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const grid = data.map.grid;
    const h = grid.length;
    const w = grid[0]?.length || 0;
    if (!w || !h) return;
    setGridSize({ w, h });

    const tile = Math.max(2, Math.floor(460 / Math.max(w, h)));
    const drawW = w * tile;
    const drawH = h * tile;
    canvas.width = drawW;
    canvas.height = drawH;

    const terrainColor = (t: string) => {
      switch (t) {
        case "water":
          return "#1d4ed8";
        case "sand":
          return "#d4a373";
        case "mountain":
          return "#475569";
        case "tree":
        case "palm":
          return "#166534";
        case "gold":
          return "#ca8a04";
        case "stone":
          return "#6b7280";
        case "berry":
          return "#9f1239";
        default:
          return "#3f6212";
      }
    };

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        ctx.fillStyle = terrainColor(grid[y][x]);
        ctx.fillRect(x * tile, y * tile, tile, tile);
      }
    }

    const buildingColor = (type: string) => {
      switch (type) {
        case "ayuntamiento":
          return "#06b6d4";
        case "barracks":
          return "#ef4444";
        case "mercado":
          return "#f59e0b";
        case "house":
          return "#f97316";
        case "lumber":
          return "#22c55e";
        case "gold_mine":
          return "#eab308";
        case "stone_mine":
          return "#94a3b8";
        case "mill":
          return "#84cc16";
        default:
          return "#a855f7";
      }
    };

    for (const b of data.buildings || []) {
      if (!b.position) continue;
      const x = b.position.x;
      const y = b.position.y;
      if (x < 0 || y < 0 || x >= w || y >= h) continue;

      ctx.fillStyle = buildingColor(b.type);
      ctx.fillRect(x * tile, y * tile, tile, tile);
      ctx.strokeStyle = "rgba(255,255,255,0.7)";
      ctx.lineWidth = 1;
      ctx.strokeRect(x * tile, y * tile, tile, tile);
    }
  }, [data]);

  const buildingLabel = (type: string) => {
    switch (type) {
      case "ayuntamiento":
        return "Ayuntamiento";
      case "barracks":
        return "Cuartel";
      case "mercado":
        return "Mercado";
      case "house":
        return "Casa";
      case "lumber":
        return "Fabrica de madera";
      case "gold_mine":
        return "Mina de oro";
      case "stone_mine":
        return "Mina de piedra";
      case "mill":
        return "Molino";
      case "shipyard":
        return "Puerto";
      default:
        return type;
    }
  };

  const handleMapHover = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!data || !gridSize.w || !gridSize.h) return;

    const rect = e.currentTarget.getBoundingClientRect();
    const rx = (e.clientX - rect.left) / rect.width;
    const ry = (e.clientY - rect.top) / rect.height;

    const x = Math.max(0, Math.min(gridSize.w - 1, Math.floor(rx * gridSize.w)));
    const y = Math.max(0, Math.min(gridSize.h - 1, Math.floor(ry * gridSize.h)));

    const b = (data.buildings || []).find((it) => it.position?.x === x && it.position?.y === y);
    if (!b || !b.position) {
      setHoveredBuilding(null);
      return;
    }

    setHoveredBuilding({
      type: b.type,
      x: b.position.x,
      y: b.position.y,
    });
  };

  return (
    <main className="min-h-screen bg-slate-950 p-6 text-white">
      <div className="mx-auto max-w-5xl">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-3xl font-black text-indigo-300">Visita de instancia</h1>
          <div className="flex gap-2">
            <button onClick={() => router.push("/nearby")} className="rounded bg-cyan-700 px-3 py-2 font-bold hover:bg-cyan-600">
              Volver a cercanos
            </button>
            <button onClick={() => router.push("/mercado")} className="rounded bg-emerald-700 px-3 py-2 font-bold hover:bg-emerald-600">
              Comerciar
            </button>
          </div>
        </div>

        {loading && <p className="rounded bg-slate-800 p-3">Cargando instancia...</p>}
        {error && <p className="rounded bg-rose-900/70 p-3 text-rose-100">{error}</p>}

        {data && (
          <div className="grid gap-4 lg:grid-cols-[1.4fr,1fr]">
            <section className="rounded-2xl border border-indigo-500/35 bg-slate-900 p-4">
              <div className="mb-4 flex items-center gap-3">
                <div className={`h-12 w-12 rounded-xl ${castleColorClass} shadow-lg`} />
                <div>
                  <h2 className="text-2xl font-extrabold text-indigo-200">{data.owner.name}</h2>
                  <p className="text-sm text-slate-300">Nivel {data.owner.level}</p>
                </div>
                {data.owner.profilePicture && (
                  <Image
                    src={data.owner.profilePicture}
                    alt={data.owner.name}
                    width={52}
                    height={52}
                    className="ml-auto rounded-full border border-slate-600 object-cover"
                  />
                )}
              </div>

              <div className="grid gap-2 sm:grid-cols-2">
                <div className="rounded border border-slate-700 bg-slate-800/70 p-3 text-sm">
                  <p className="text-slate-300">Ubicacion</p>
                  <p className="font-bold">({data.location.x}, {data.location.y})</p>
                </div>
                <div className="rounded border border-slate-700 bg-slate-800/70 p-3 text-sm">
                  <p className="text-slate-300">Poblacion</p>
                  <p className="font-bold">
                    {data.population.villagers + data.population.soldiers}/{data.population.maxPopulation}
                  </p>
                </div>
                <div className="rounded border border-slate-700 bg-slate-800/70 p-3 text-sm">
                  <p className="text-slate-300">Aldeanos</p>
                  <p className="font-bold">{data.population.villagers}</p>
                </div>
                <div className="rounded border border-slate-700 bg-slate-800/70 p-3 text-sm">
                  <p className="text-slate-300">Soldados</p>
                  <p className="font-bold">{data.population.soldiers}</p>
                </div>
              </div>

              <div className="mt-4 rounded-xl border border-slate-700 bg-slate-950/80 p-3">
                <h3 className="mb-2 text-base font-extrabold text-indigo-200">Mapa del reino</h3>
                <div className="relative">
                  <canvas
                    ref={mapCanvasRef}
                    onMouseMove={handleMapHover}
                    onMouseLeave={() => setHoveredBuilding(null)}
                    className="w-full rounded border border-slate-700 bg-slate-900"
                  />
                  {hoveredBuilding && (
                    <div className="pointer-events-none absolute left-2 top-2 rounded border border-indigo-400/40 bg-slate-900/95 px-2 py-1 text-xs text-indigo-100 shadow-lg">
                      {buildingLabel(hoveredBuilding.type)} ({hoveredBuilding.x}, {hoveredBuilding.y})
                    </div>
                  )}
                </div>
                <p className="mt-2 text-xs text-slate-400">
                  Colores de terreno y cuadros brillantes para edificios construidos.
                </p>
              </div>
            </section>

            <aside className="rounded-2xl border border-amber-500/35 bg-slate-900 p-4">
              <h3 className="mb-3 text-lg font-black text-amber-300">Vista de ciudad</h3>
              <div className="space-y-2 text-sm">
                {Object.keys(data.buildingCountByType).length === 0 ? (
                  <p className="text-slate-400">Sin edificios visibles</p>
                ) : (
                  Object.entries(data.buildingCountByType)
                    .sort((a, b) => b[1] - a[1])
                    .map(([type, count]) => (
                      <div key={type} className="flex items-center justify-between rounded border border-slate-700 bg-slate-800/70 px-3 py-2">
                        <span className="capitalize text-slate-200">{type.replace("_", " ")}</span>
                        <span className="rounded bg-slate-700 px-2 py-0.5 font-semibold">{count}</span>
                      </div>
                    ))
                )}
              </div>
              <p className="mt-4 text-xs text-slate-400">
                Los castillos usan color unico por jugador para identificar rapido cada instancia en el mapa.
              </p>
            </aside>
          </div>
        )}
      </div>
    </main>
  );
}
