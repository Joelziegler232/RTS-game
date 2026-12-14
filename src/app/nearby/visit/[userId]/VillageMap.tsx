"use client";

import { useEffect, useMemo, useRef, useState, type MouseEvent } from "react";
import { loadTextures } from "@/app/edificios/utils/loadTextures";
import { BUILDING_SPRITES, OBJECT_SIZE, OBJECT_SPRITES, TERRAIN_SPRITES, TILE_TERRAIN } from "@/app/edificios/utils/sprites";
import { MedievalButton } from "@/components/ui-medieval/MedievalButton";
import { villageView } from "./villageView";

type Building = { type: string; position?: { x: number; y: number } };
type Placed = Required<Building>;

const BUILDING_SIZE = 2.3;
const CANVAS_WIDTH = 1200;

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new window.Image();
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = url;
  });
}

export function VillageMap({ grid, buildings, labelOf }: { grid: string[][]; buildings: Building[]; labelOf: (type: string) => string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [whole, setWhole] = useState(false);
  const [hovered, setHovered] = useState<string | null>(null);

  // De atrás hacia adelante, para que los de abajo tapen a los de arriba
  const placed = useMemo(
    () => buildings.filter((b): b is Placed => Boolean(b.position)).sort((a, b) => a.position.y - b.position.y),
    [buildings],
  );
  const rows = grid.length;
  const cols = grid[0]?.length ?? 0;
  const view = useMemo(() => {
    const center = (placed.find((b) => b.type === "ayuntamiento") ?? placed[0])?.position ?? { x: cols / 2, y: rows / 2 };
    return villageView(cols, rows, center, whole);
  }, [placed, cols, rows, whole]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context || !cols) return;
    let cancelled = false;

    Promise.all([
      loadTextures(TERRAIN_SPRITES, loadImage),
      loadTextures(OBJECT_SPRITES, loadImage),
      loadTextures(BUILDING_SPRITES, loadImage),
    ]).then(([terrain, objects, sprites]) => {
      if (cancelled) return;
      const tile = CANVAS_WIDTH / view.cols;
      canvas.width = CANVAS_WIDTH;
      canvas.height = tile * view.rows;
      context.fillStyle = "#28ae60";
      context.fillRect(0, 0, canvas.width, canvas.height);

      // Apoya el dibujo en el borde inferior de su casilla
      const drawStanding = (image: HTMLImageElement | undefined, x: number, y: number, size: number) => {
        if (!image) return;
        const side = size * tile;
        context.drawImage(image, (x - view.x + 0.5) * tile - side / 2, (y - view.y + 1) * tile - side, side, side);
      };

      for (let y = view.y; y < view.y + view.rows; y++) {
        for (let x = view.x; x < view.x + view.cols; x++) {
          const image = terrain[TILE_TERRAIN[grid[y][x]] ?? "grass"];
          // Medio píxel de más evita líneas entre casillas
          if (image) context.drawImage(image, (x - view.x) * tile, (y - view.y) * tile, tile + 0.5, tile + 0.5);
        }
      }
      for (let y = view.y; y < view.y + view.rows; y++) {
        for (let x = view.x; x < view.x + view.cols; x++) {
          const object = objects[grid[y][x] as keyof typeof OBJECT_SPRITES];
          drawStanding(object, x, y, OBJECT_SIZE[grid[y][x]] ?? 1);
        }
        for (const building of placed) {
          if (building.position.y !== y) continue;
          drawStanding(sprites[building.type as keyof typeof BUILDING_SPRITES], building.position.x, y, BUILDING_SIZE);
        }
      }
    });
    return () => {
      cancelled = true;
    };
  }, [grid, placed, view, cols]);

  const handleMove = (event: MouseEvent<HTMLCanvasElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const x = view.x + ((event.clientX - rect.left) / rect.width) * view.cols;
    const y = view.y + ((event.clientY - rect.top) / rect.height) * view.rows;
    const found = placed.findLast(
      ({ position }) => Math.abs(x - position.x - 0.5) <= BUILDING_SIZE / 2 && y <= position.y + 1 && y >= position.y + 1 - BUILDING_SIZE,
    );
    setHovered(found ? labelOf(found.type) : null);
  };

  return (
    <div>
      <div className="relative">
        <canvas
          ref={canvasRef}
          role="img"
          aria-label={whole ? "Mapa completo" : "Alrededores de la aldea"}
          onMouseMove={handleMove}
          onMouseLeave={() => setHovered(null)}
          className="block w-full rounded-md border border-[#8a6a43] bg-forest"
        />
        {hovered && <p className="hud-item pointer-events-none absolute left-2 top-2">{hovered}</p>}
      </div>
      <MedievalButton variant="secondary" onClick={() => setWhole(!whole)} className="mt-3">
        {whole ? "Ver la aldea de cerca" : "Ver todo el mapa"}
      </MedievalButton>
    </div>
  );
}
