"use client";

import Image from "next/image";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { BUILDING_SPRITES } from "@/app/edificios/utils/sprites";
import { structures } from "@/app/edificios/utils/StructuresData";
import { buttonClass } from "@/components/ui-medieval/MedievalButton";
import { Notice } from "@/components/ui-medieval/Notice";
import { PageShell } from "@/components/ui-medieval/PageShell";
import { Panel } from "@/components/ui-medieval/Panel";
import { castleColor } from "../../castleColors";
import { VillageMap } from "./VillageMap";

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

const buildingLabel = (type: string) => structures.find((s) => s.type === type)?.name ?? "Edificio";

export default function VisitInstancePage() {
  const params = useParams<{ userId: string }>();
  const [data, setData] = useState<VisitData | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const run = async () => {
      if (!params?.userId) return;
      setLoading(true);
      setError("");
      try {
        const res = await fetch(`/api/instances/public/${params.userId}`, { cache: "no-store" });
        const body = await res.json();
        if (!res.ok) {
          setError(res.status === 404 ? "Esta aldea ya no existe." : "No se pudo cargar la aldea.");
          setData(null);
          return;
        }
        setData(body);
      } catch {
        setError("No se pudo conectar con el servidor. Probá de nuevo.");
      } finally {
        setLoading(false);
      }
    };
    run();
  }, [params?.userId]);

  return (
    <PageShell
      title="Visita"
      image={BUILDING_SPRITES.ayuntamiento}
      back={{ href: "/nearby", label: "Volver a aldeas cercanas" }}
      actions={<Link href="/mercado" className={buttonClass("primary")}>Comerciar</Link>}
    >
      {loading && <p>Cargando aldea...</p>}
      {error && <Notice type="error">{error}</Notice>}

      {data && (
        <div className="grid items-start gap-5 lg:grid-cols-[2fr_1fr]">
          <Panel title={`Aldea de ${data.owner.name}`} className="min-w-0 break-words">
            {data.map?.grid?.length ? (
              <VillageMap grid={data.map.grid} buildings={data.buildings || []} labelOf={buildingLabel} />
            ) : (
              <p>Esta aldea todavía no tiene mapa.</p>
            )}
          </Panel>

          <div className="grid gap-5">
            <Panel title="Datos">
              <div className="flex items-center gap-3">
                {data.owner.profilePicture ? (
                  <Image src={data.owner.profilePicture} alt="" width={52} height={52} className="h-12 w-12 rounded-full border-2 border-gold object-cover" />
                ) : (
                  <span aria-hidden style={{ backgroundColor: castleColor(data.owner.id) }} className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-2 border-gold font-display text-xl font-bold text-white">
                    {data.owner.name.charAt(0).toUpperCase()}
                  </span>
                )}
                <div className="min-w-0">
                  <p className="break-words font-bold">{data.owner.name}</p>
                  <p>Nivel {data.owner.level}</p>
                </div>
              </div>
              <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-0.5">
                <dt>Población</dt><dd className="font-bold">{data.population.villagers + data.population.soldiers} de {data.population.maxPopulation}</dd>
                <dt>Aldeanos</dt><dd className="font-bold">{data.population.villagers}</dd>
                <dt>Soldados</dt><dd className="font-bold">{data.population.soldiers}</dd>
                <dt>Ubicación</dt><dd className="font-bold">{data.location.x}, {data.location.y}</dd>
              </dl>
            </Panel>

            <Panel title="Edificios">
              {Object.keys(data.buildingCountByType).length === 0 ? (
                <p>Todavía no construyó nada.</p>
              ) : (
                <ul className="grid gap-1.5">
                  {Object.entries(data.buildingCountByType)
                    .sort((a, b) => b[1] - a[1])
                    .map(([type, count]) => (
                      <li key={type} className="flex items-center gap-3">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={BUILDING_SPRITES[type as keyof typeof BUILDING_SPRITES] ?? BUILDING_SPRITES.house} alt="" className="h-10 w-10 object-contain" />
                        <span className="flex-1">{buildingLabel(type)}</span>
                        <span className="font-bold">{count}</span>
                      </li>
                    ))}
                </ul>
              )}
            </Panel>
          </div>
        </div>
      )}
    </PageShell>
  );
}
