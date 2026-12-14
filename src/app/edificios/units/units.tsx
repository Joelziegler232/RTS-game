'use client';
import { useRef, useEffect, useMemo, useCallback } from 'react';
import * as THREE from 'three';
import { createSprite, loadMapTexture } from '../utils/mapSprites';
import { UNIT_SPRITES } from '../utils/sprites';

interface UnitProps {
  type: string;
  initialPosition: { x: number; y: number };
  mapWidth: number;
  mapHeight: number;
  scene: THREE.Scene;
  gameMap: string[][];
  buildings: any[];
}

export default function Unit({
  type,
  initialPosition,
  mapWidth,
  mapHeight,
  scene,
  gameMap,
  buildings,
}: UnitProps) {
  const unitRef = useRef<THREE.Sprite | null>(null);

  // Solo pueden estar en plains o grass
  const validTerrains = useMemo(() => ['plains', 'grass'], []);

  // Posiciones ocupadas por edificios
  const occupiedPositions = useMemo(() => {
    const positions = new Set<string>();
    buildings.forEach((b) => {
      if (b.position?.x != null && b.position?.y != null) {
        const x = Math.floor(b.position.x);
        const y = Math.floor(b.position.y);
        positions.add(`${x},${y}`);
      }
    });
    return positions;
  }, [buildings]);

  const isValidSpot = useCallback((x: number, y: number): boolean => {
    if (y < 0 || y >= gameMap.length || x < 0 || x >= gameMap[0].length) return false;
    if (!validTerrains.includes(gameMap[y][x])) return false;
    if (occupiedPositions.has(`${x},${y}`)) return false;
    return true;
  }, [gameMap, occupiedPositions, validTerrains]);

  const findValidPosition = useCallback((startX: number, startY: number) => {
    const sx = Math.round(startX);
    const sy = Math.round(startY);

    // 1. Posición original
    if (isValidSpot(sx, sy)) return { x: sx, y: sy };

    // 2. Búsqueda en espiral (máximo 15 casillas)
    for (let distance = 1; distance <= 15; distance++) {
      for (let dx = -distance; dx <= distance; dx++) {
        for (let dy = -distance; dy <= distance; dy++) {
          // Solo el borde del cuadrado
          if (Math.abs(dx) !== distance && Math.abs(dy) !== distance) continue;

          const x = sx + dx;
          const y = sy + dy;

          if (isValidSpot(x, y)) {
            return { x, y };
          }
        }
      }
    }

    // 3. Barrido completo del mapa (nunca falla)
    for (let y = 0; y < gameMap.length; y++) {
      for (let x = 0; x < gameMap[y].length; x++) {
        if (isValidSpot(x, y)) {
          return { x, y };
        }
      }
    }

    // Último recurso
    return { x: Math.floor(mapWidth / 2), y: Math.floor(mapHeight / 2) };
  }, [gameMap, isValidSpot, mapHeight, mapWidth]);

  useEffect(() => {
    if (!initialPosition || !gameMap || gameMap.length === 0) return;

    const { x, y } = findValidPosition(initialPosition.x, initialPosition.y);

    let cancelled = false;
    const url = type === 'soldier' ? UNIT_SPRITES.soldier : UNIT_SPRITES.villager;

    loadMapTexture(url)
      .then((texture) => {
        if (cancelled) {
          texture.dispose();
          return;
        }
        const sprite = createSprite(texture, x, y, 0.8);
        scene.add(sprite);
        unitRef.current = sprite;
      })
      .catch((err) => console.error('Error cargando textura de unidad:', err));

    return () => {
      cancelled = true;
      if (unitRef.current) {
        scene.remove(unitRef.current);
        unitRef.current.material?.map?.dispose();
        unitRef.current.material?.dispose();
        unitRef.current = null;
      }
    };
  }, [scene, mapWidth, mapHeight, initialPosition, type, gameMap, buildings, findValidPosition]);

  return null;
}