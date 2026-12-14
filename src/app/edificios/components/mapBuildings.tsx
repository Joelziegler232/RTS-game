import { useRouter } from 'next/navigation';
import type { ResourceAmounts } from '@/lib/resources';
import { Dispatch, SetStateAction, useEffect, useRef, useState, useCallback } from 'react';
import * as THREE from 'three';
import Unit from '../units/units';
import BuildingDetails from './building';
import { Structure, structures, Generadores } from '../utils/StructuresData';
import styles from './MapBuilding.module.css';
import { User } from '@/app/objects/user';
import BarracksDetails from "./barracksDetails";
import toast from 'react-hot-toast';
import { createSprite, loadMapTexture } from '../utils/mapSprites';
import { isMapEvent } from '../utils/mapEvents';
import { loadTextures } from '../utils/loadTextures';
import { BUILDING_SPRITES, OBJECT_SIZE, OBJECT_SPRITES, TERRAIN_SPRITES, TILE_TERRAIN } from '../utils/sprites';

const MAP_SIZE = 100;
const TILE_PIXELS = 48;
const CAMERA = { start: 17, min: 7, max: 60, slope: 0.8 };
const BLOCKED_TILES = ['water', 'stone', 'gold', 'palm', 'tree', 'berry'];
const BUILDING_SIZE = 2.3;


interface MapBuildingsProps {
  freeVillagers: number; 
  playerLevel: number;

  // ─────────── Menús ───────────
  ayunMenu: boolean;
  setAyuntamientoMenu: Dispatch<SetStateAction<boolean>>;
  // ─────────── Mapa ───────────
  gameMap: string[][] | null;
  // ─────────── Edificios ───────────
  lumberCampArray: Structure[];
  goldMineArray: Structure[];
  stoneMineArray: Structure[];
  millArray: Structure[];
  houseArray: Structure[];
  ayuntamientoArray: Structure[];
  barracksArray: Structure[];
  shipyardArray: Structure[];
  marketArray: Structure[];
  structure: number | null;
  // ─────────── Setters de edificios ───────────
  setStructure: Dispatch<SetStateAction<number | null>>;
  setLumberCampArray: Dispatch<SetStateAction<Structure[]>>;
  setGoldMineArray: Dispatch<SetStateAction<Structure[]>>;
  setStoneMineArray: Dispatch<SetStateAction<Structure[]>>;
  setMillArray: Dispatch<SetStateAction<Structure[]>>;
  setHouseArray: Dispatch<SetStateAction<Structure[]>>;
  setAyuntamientoArray: Dispatch<SetStateAction<Structure[]>>;
  setBarracksArray: Dispatch<SetStateAction<Structure[]>>;
  setShipyardArray: Dispatch<SetStateAction<Structure[]>>;
  setMarketArray: Dispatch<SetStateAction<Structure[]>>;
  // ─────────── Usuario y recursos ───────────
  user: User;
  playerFood: number;
  resources: ResourceAmounts;
  setPlayerFood: Dispatch<SetStateAction<number>>;
  setAppliedAumentar: Dispatch<SetStateAction<any>>;
  // ─────────── Unidades ───────────
  units: any[];
  setUnits: Dispatch<SetStateAction<any[]>>;
  // ─────────── Otros ───────────
  progressBar: boolean | null;
}

interface UnitData {
  id: string;
  type: string;
  position: { x: number; y: number };
  status: string;
}

export default function MapBuildings({
  freeVillagers,
  playerLevel,
  // Menús
  setAyuntamientoMenu,
  ayunMenu,
  // Mapa y estructuras
  gameMap,
  lumberCampArray,
  goldMineArray,
  stoneMineArray,
  millArray,
  houseArray,
  ayuntamientoArray,
  barracksArray,
  shipyardArray,
  marketArray,
  setMarketArray,
  structure,
  setStructure,
  // Estados de edificios
  setLumberCampArray,
  setGoldMineArray,
  setStoneMineArray,
  setMillArray,
  setHouseArray,
  setAyuntamientoArray,
  setBarracksArray,
  setShipyardArray,
  // Usuario y recursos
  user,
  playerFood,
  setPlayerFood,
  resources,
  setAppliedAumentar,
  progressBar,
  // Unidades
  units,
  setUnits,
}: MapBuildingsProps) {
const router = useRouter();
// Lo producido se guarda cada 2 minutos: se envía con cada acción para que el servidor use lo actual
const resourcesRef = useRef(resources);
useEffect(() => {
  resourcesRef.current = resources;
}, [resources]);
const currentResources = () => Object.entries(resourcesRef.current).map(([resource, amount]) => ({ resource, amount }));

// Estados del componente
const [showResult, setShowResult] = useState(false);
const [lastReport, setLastReport] = useState<any>(null);
const [visibleBuildingDetails, setVisibleBuildingDetails] = useState(false);
const [visibleBarracksDetails, setVisibleBarracksDetails] = useState(false);
const [barracksInformation, setBarracksInformation] = useState<any | null>(null);
const [trainingSoldier, setTrainingSoldier] = useState<{
  id: number;
  progress: number;
} | null>(null);

// ESTADO LOCAL PARA EDIFICIOS
const [localBuildings, setLocalBuildings] = useState({
  ayuntamiento: ayuntamientoArray,
  lumber: lumberCampArray,
  mill: millArray,
  barracks: barracksArray,
  house: houseArray,
  goldMine: goldMineArray,
  stoneMine: stoneMineArray,
  market: marketArray,
});
// SINCRONIZA LOS EDIFICIOS AL INSTANTE 
useEffect(() => {
  setLocalBuildings({
    ayuntamiento: ayuntamientoArray,
    lumber: lumberCampArray,
    mill: millArray,
    barracks: barracksArray,
    house: houseArray,
    goldMine: goldMineArray,
    stoneMine: stoneMineArray,
    market: marketArray,
  });
}, [
  ayuntamientoArray,
  lumberCampArray,
  millArray,
  barracksArray,
  houseArray,
  goldMineArray,
  stoneMineArray,
  marketArray,
]);

// Referencias de Three.js para el dibujo del mapa
const mountRef = useRef<HTMLDivElement | null>(null);
const sceneRef = useRef<THREE.Scene>(new THREE.Scene());
const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
const raycaster = useRef(new THREE.Raycaster());
const mouse = useRef(new THREE.Vector2());

// Contadores derivados
const soldierCount = units.filter(u => u.type === "soldier").length;

// SINCRONIZA SIN RECARGAR
useEffect(() => {
  const handleInstanceUpdate = (event: any) => {
    const data = event.detail;
    // aca se actualizan las unidadesss los edificiosss y nivel
    if (data.units) {
      setUnits(data.units);
    }
    if (data.buildings) {
      setBarracksArray(data.buildings.filter((b: any) => b.type === "barracks"));
    }
    if (data.level !== undefined) {
      user.level = data.level;
    }
  };

  window.addEventListener("instanceUpdated", handleInstanceUpdate);
  return () => window.removeEventListener("instanceUpdated", handleInstanceUpdate);
}, [setBarracksArray, setUnits, user]);

// recarga los datos del jugador manualmente
async function reloadPlayerData() {
  const res = await fetch(`/api/user_instance/${user.id}`);
  const data = await res.json();
  setUnits(data.units || []);
  setPlayerFood(
    data.resources.find((r: any) => r.resource === "food")?.amount || 0
  );

  window.dispatchEvent(
    new CustomEvent("playerPopulationUpdate", {
      detail: {
        villagers: data.population.villagers,
        soldiers: data.population.soldiers,
        maxPopulation: data.population.maxPopulation,
      },
    })
  );
}

// Estados adicionales y referencias
const [visibleAyuntamientoDetails, setVisibleAyuntamientoDetails] = useState(false);
const [ayuntamientoInfo, setAyuntamientoInformation] = useState<Structure | null>(null);
const [buildingInformation, setBuildingInformation] = useState<Generadores | null>(null);
const [draggingBuilding, setDraggingBuilding] = useState<THREE.Sprite | null>(null);
const [isDraggingCamera, setIsDraggingCamera] = useState(false);
const previousMousePosition = useRef({ x: 0, y: 0 });
const highlightMeshRef = useRef<THREE.Mesh | null>(null);
const dragDistance = useRef(0);
// La escena se rehace al construir: se conserva dónde estaba mirando el jugador
const cameraPosition = useRef<THREE.Vector3 | null>(null);


// useEffect: cerrar menú de generadores
useEffect(() => {
  const closeMenu = () => setVisibleBuildingDetails(false);
  window.addEventListener("closeBuildingMenu", closeMenu);
  return () => window.removeEventListener("closeBuildingMenu", closeMenu);
}, []);

// useEffect: cerrar menú de cuarteles
useEffect(() => {
  const closeBarracks = () => {
    setVisibleBarracksDetails(false);
    setBarracksInformation(null);
  };
  window.addEventListener("closeBuildingMenu", closeBarracks);
  return () => window.removeEventListener("closeBuildingMenu", closeBarracks);
}, []);

// useEffect: cerrar menú de ayuntamiento
useEffect(() => {
  const closeAyuntamiento = () => {
    setAyuntamientoMenu(false);
    setVisibleAyuntamientoDetails(false);
    setAyuntamientoInformation(null);
  };

  window.addEventListener("closeBuildingMenu", closeAyuntamiento);
  return () => window.removeEventListener("closeBuildingMenu", closeAyuntamiento);
}, [setAyuntamientoMenu]);

// Función para abrir detalles de generadores al hacer click
const generadorData = useCallback(
  (id: number) => {
    const built = [
      ...localBuildings.lumber,
      ...localBuildings.goldMine,
      ...localBuildings.stoneMine,
      ...localBuildings.mill,
    ].find((b) => b.id === id);

    if (!built) return;

    if (visibleBuildingDetails && buildingInformation?.id === id) {
      setVisibleBuildingDetails(false);
      setBuildingInformation(null);
      return;
    }

    const base = structures.find(
      (s) =>
        s.type === built.type &&
        (s.type === "lumber" || s.type === "gold_mine" || s.type === "stone_mine" || s.type === "mill")
    );

    if (!base) return;

    const fullInfo: Generadores = {
      ...(base as Generadores),
      ...(built as Generadores),
      updateTime: built.updateTime ? new Date(built.updateTime) : new Date(),
    };

    setBuildingInformation(fullInfo);
    setVisibleBuildingDetails(true);
  },
  [localBuildings, visibleBuildingDetails, buildingInformation]
);

// Función para abrir detalles de cuarteles al hacer click
const barracksMenu = useCallback(
  (id: number) => {
    const cuartel = localBuildings.barracks.find((b) => b.id === id);
    if (!cuartel) return;

    if (visibleBarracksDetails && barracksInformation?.id === id) {
      setVisibleBarracksDetails(false);
      setBarracksInformation(null);
      return;
    }

    setBarracksInformation(cuartel);
    setVisibleBarracksDetails(true);
     // refreshh
    window.dispatchEvent(new CustomEvent("openBuildingMenu"));
  },
  [localBuildings.barracks, visibleBarracksDetails, barracksInformation]
);

// Función para abrir detalles del ayuntamiento al hacer click
  const ayuntamientoMenu = useCallback(
  (id: number) => {
    const ayuntamiento = localBuildings.ayuntamiento.find((b) => b.id === id);
    if (!ayuntamiento) return;

    if (ayunMenu && ayuntamientoInfo?.id === id) {
      setAyuntamientoMenu(false);
      setVisibleAyuntamientoDetails(false);
      setAyuntamientoInformation(null);
      return;
    }

    setAyuntamientoInformation(ayuntamiento);
    setVisibleAyuntamientoDetails(true);
    setAyuntamientoMenu(true);
  },
  [localBuildings.ayuntamiento, ayunMenu, ayuntamientoInfo?.id, setAyuntamientoMenu]
);

  // dibujo del mapsss 4 con three.js
  useEffect(() => {
    const mountNode = mountRef.current;
    if (!mountNode || !gameMap) {
      return;
    }

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#1f7f49');
    sceneRef.current = scene;
    const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 1000);
    camera.position.set(0, 1, CAMERA.slope);
    camera.lookAt(0, 0, 0);
    if (cameraPosition.current) {
      camera.position.copy(cameraPosition.current);
    } else {
      const center = ayuntamientoArray[0]?.position ?? { x: MAP_SIZE / 2, y: MAP_SIZE / 2 };
      camera.position.set(center.x - 50 + 0.5, CAMERA.start, center.y - 50 + 0.5 + CAMERA.start * CAMERA.slope);
    }
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(window.devicePixelRatio);
    rendererRef.current = renderer;

    if (mountNode) {
      mountNode.appendChild(renderer.domElement);
    } else {
      console.error('mountNode is null, cannot append renderer DOM element');
      return;
    }

    let disposed = false;
    const imageLoader = new THREE.ImageLoader();

    Promise.all([
      loadTextures(TERRAIN_SPRITES, (url) => imageLoader.loadAsync(url)),
      loadTextures(OBJECT_SPRITES, loadMapTexture),
      loadTextures(BUILDING_SPRITES, loadMapTexture),
    ]).then(([terrainImages, objectTextures, buildingTextures]) => {
      if (disposed) return;

      const canvas = document.createElement('canvas');
      canvas.width = MAP_SIZE * TILE_PIXELS;
      canvas.height = MAP_SIZE * TILE_PIXELS;
      const context = canvas.getContext('2d');
      if (!context) {
        toast.error('No se pudo dibujar el mapa. Probá recargar la página.');
        return;
      }
      context.fillStyle = '#28ae60';
      context.fillRect(0, 0, canvas.width, canvas.height);
      gameMap.forEach((row, y) => {
        row.forEach((cell, x) => {
          const image = terrainImages[TILE_TERRAIN[cell] ?? 'grass'];
          if (image) context.drawImage(image, x * TILE_PIXELS, y * TILE_PIXELS, TILE_PIXELS, TILE_PIXELS);
        });
      });

      const terrainTexture = new THREE.CanvasTexture(canvas);
      terrainTexture.colorSpace = THREE.SRGBColorSpace;
      terrainTexture.anisotropy = renderer.capabilities.getMaxAnisotropy();
      const terrain = new THREE.Mesh(
        new THREE.PlaneGeometry(MAP_SIZE, MAP_SIZE),
        new THREE.MeshBasicMaterial({ map: terrainTexture }),
      );
      terrain.rotation.x = -Math.PI / 2;
      scene.add(terrain);

      const grid = new THREE.GridHelper(MAP_SIZE, MAP_SIZE, 0x1c130d, 0x1c130d);
      grid.position.y = 0.01;
      grid.material.transparent = true;
      grid.material.opacity = 0.07;
      scene.add(grid);

      // dibujo de recursos del mapa
      gameMap.forEach((row, y) => {
        row.forEach((cell, x) => {
          const texture = objectTextures[cell as keyof typeof OBJECT_SPRITES];
          if (texture) scene.add(createSprite(texture, x, y, OBJECT_SIZE[cell]));
        });
      });

      [
        ...lumberCampArray,
        ...goldMineArray,
        ...stoneMineArray,
        ...millArray,
        ...houseArray,
        ...ayuntamientoArray,
        ...barracksArray,
        ...shipyardArray,
        ...marketArray,
      ].forEach((building) => {
        const texture = buildingTextures[building.type] ?? buildingTextures.house;
        if (!texture || !building.position) return;
        const size = building.type === 'ayuntamiento' ? BUILDING_SIZE * 1.3 : BUILDING_SIZE;
        const sprite = createSprite(texture, building.position.x, building.position.y, size);
        sprite.userData = { id: building.id, type: building.type };
        scene.add(sprite);
      });
    });

    const animate = () => {
      if (disposed) return;
      requestAnimationFrame(animate);
      renderer.render(scene, camera);
    };
    animate();

    const handleResize = () => {
      if (cameraRef.current && rendererRef.current) {
        cameraRef.current.aspect = window.innerWidth / window.innerHeight;
        cameraRef.current.updateProjectionMatrix();
        rendererRef.current.setSize(window.innerWidth, window.innerHeight);
      }
    };
    window.addEventListener('resize', handleResize);

    return () => {
      disposed = true;
      cameraPosition.current = camera.position.clone();
      window.removeEventListener('resize', handleResize);
      if (rendererRef.current && mountNode) {
        try {
          mountNode.removeChild(rendererRef.current.domElement);
        } catch (error) {
          console.warn('Error removing renderer DOM element:', error);
        }
        rendererRef.current.dispose();
        rendererRef.current = null;
      }
      if (sceneRef.current) {
        sceneRef.current.children.forEach((child) => {
          if (child instanceof THREE.Mesh || child instanceof THREE.Sprite) {
            if (child.geometry) child.geometry.dispose();
            if (child.material) {
              if (Array.isArray(child.material)) {
                child.material.forEach((mat) => mat.dispose());
              } else {
                child.material.dispose();
              }
            }
          }
        });
        sceneRef.current.clear();
      }
      cameraRef.current = null;
    };
  }, [
    gameMap,
    lumberCampArray,
    goldMineArray,
    stoneMineArray,
    millArray,
    houseArray,
    ayuntamientoArray,
    barracksArray,
    shipyardArray,
    marketArray,
  ]);

  // Texturas cargadas UNA sola vez para optimización
const texturesRef = useRef<{ [key: string]: THREE.Texture }>({});

  const updateHighlight = (tileX: number, tileY: number, isValid: boolean) => {
    
    if (highlightMeshRef.current) {
      sceneRef.current.remove(highlightMeshRef.current);
      highlightMeshRef.current = null;
    }
    const geometry = new THREE.PlaneGeometry(1, 1);
    const material = new THREE.MeshBasicMaterial({
      color: isValid ? 0x00ff00 : 0xff0000,
      transparent: true,
      opacity: 0.5,
    });
    highlightMeshRef.current = new THREE.Mesh(geometry, material);
    highlightMeshRef.current.position.set(tileX - 50 + 0.5, 0.01, tileY - 50 + 0.5);
    highlightMeshRef.current.rotation.x = -Math.PI / 2;
    sceneRef.current.add(highlightMeshRef.current);
  };

// Manejo de eventos del mouse para cámara y colocación de edificios
  const handleMouseDown = useCallback(
    (event: MouseEvent) => {
      if (!isMapEvent(event, rendererRef.current?.domElement ?? null)) return;
      if (event.button === 0 && !draggingBuilding) {
        setIsDraggingCamera(true);
        dragDistance.current = 0;
        previousMousePosition.current = { x: event.clientX, y: event.clientY };
        document.body.style.cursor = 'grabbing';
      }
    },
    [draggingBuilding]
  );

// movimiento del mouse
  const handleMouseMove = useCallback(
    (event: MouseEvent) => {
      mouse.current.x = (event.clientX / window.innerWidth) * 2 - 1;
      mouse.current.y = -(event.clientY / window.innerHeight) * 2 + 1;

      if (isDraggingCamera && cameraRef.current && !draggingBuilding) {
        
        const deltaX = event.clientX - previousMousePosition.current.x;
        const deltaY = event.clientY - previousMousePosition.current.y;
        const speed = cameraRef.current.position.y * 0.0018;
        dragDistance.current += Math.abs(deltaX) + Math.abs(deltaY);
        cameraRef.current.position.x = THREE.MathUtils.clamp(cameraRef.current.position.x - deltaX * speed, -50, 50);
        cameraRef.current.position.z = THREE.MathUtils.clamp(cameraRef.current.position.z - deltaY * speed, -50, 90);
        previousMousePosition.current = { x: event.clientX, y: event.clientY };
      }

      if (draggingBuilding && cameraRef.current && sceneRef.current && gameMap) {
        raycaster.current.setFromCamera(mouse.current, cameraRef.current);
        const terrain = sceneRef.current.children.find(
          (obj) => obj instanceof THREE.Mesh && obj.geometry instanceof THREE.PlaneGeometry
        );
        if (!terrain) {
          draggingBuilding.visible = false;
          if (highlightMeshRef.current) {
            sceneRef.current.remove(highlightMeshRef.current);
            highlightMeshRef.current = null;
          }
          return;
        }
        const intersects = raycaster.current.intersectObject(terrain);
        if (intersects.length > 0) {
          const point = intersects[0].point;
          const tileX = Math.floor(point.x + 50);
          const tileY = Math.floor(point.z + 50);

          if (tileX >= 0 && tileX < 100 && tileY >= 0 && tileY < 100) {
            draggingBuilding.visible = true;
            draggingBuilding.position.set(tileX - 50 + 0.5, 0, tileY - 50 + 1);

            const tile = gameMap[tileY][tileX];
            
            const isOccupied = [
              ...lumberCampArray,
              ...goldMineArray,
              ...stoneMineArray,
              ...millArray,
              ...houseArray,
              ...ayuntamientoArray,
              ...barracksArray,
              ...shipyardArray,
              ...marketArray,
            ].some(b => b.position?.x === tileX && b.position?.y === tileY);

            const isValidTerrain =
              !!tile &&
              (structure === 3
                ? tile === 'water'
                : !BLOCKED_TILES.includes(tile));

            updateHighlight(tileX, tileY, isValidTerrain && !isOccupied);

          } else {
            draggingBuilding.visible = false;
            if (highlightMeshRef.current) {
              sceneRef.current.remove(highlightMeshRef.current);
              highlightMeshRef.current = null;
            }
          }
        } else {
          draggingBuilding.visible = false;
          if (highlightMeshRef.current) {
            sceneRef.current.remove(highlightMeshRef.current);
            highlightMeshRef.current = null;
          }
        }
      }
    },
    [
      isDraggingCamera,
      draggingBuilding,
      gameMap,
      structure,
      lumberCampArray,
      goldMineArray,
      stoneMineArray,
      millArray,
      houseArray,
      ayuntamientoArray,
      barracksArray,
      shipyardArray,
      marketArray,
    ]
  );

  // colocamos edificiosss en el mapa 3
  // al soltar el mouse colocamos el edificio
  const handleMouseUp = useCallback(
    async (event: MouseEvent) => {
     
      if (event.button === 0) {
        setIsDraggingCamera(false);
        document.body.style.cursor = draggingBuilding ? 'pointer' : 'auto';
      }

      if (!isMapEvent(event, rendererRef.current?.domElement ?? null)) return;

      if (event.button === 0 && draggingBuilding && structure !== null && cameraRef.current && sceneRef.current && gameMap) {
        raycaster.current.setFromCamera(mouse.current, cameraRef.current);
        const terrain = sceneRef.current.children.find(
          (obj) => obj instanceof THREE.Mesh && obj.geometry instanceof THREE.PlaneGeometry
        );
        if (!terrain) {
          toast.error('El mapa todavía está cargando. Probá de nuevo.');
          sceneRef.current.remove(draggingBuilding);
          setDraggingBuilding(null);
          setStructure(null);
          document.body.style.cursor = 'auto';
          if (highlightMeshRef.current) {
            sceneRef.current.remove(highlightMeshRef.current);
            highlightMeshRef.current = null;
          }
          return;
        }
        const intersects = raycaster.current.intersectObject(terrain);
        if (intersects.length > 0) {
          const point = intersects[0].point;
          // calculo la posicion del tile edificiosss
          const tileX = Math.floor(point.x + 50);
          const tileY = Math.floor(point.z + 50);

          if (tileX < 0 || tileX >= 100 || tileY < 0 || tileY >= 100) {
            toast.error('No podés construir fuera del mapa.');
            sceneRef.current.remove(draggingBuilding);
            setDraggingBuilding(null);
            setStructure(null);
            document.body.style.cursor = 'auto';
            if (highlightMeshRef.current) {
              sceneRef.current.remove(highlightMeshRef.current);
              highlightMeshRef.current = null;
            }
            return;
          }

          const tile = gameMap[tileY][tileX];
          const selectedStructure = structures.find((s) => s.id === structure);

          if (!tile || !selectedStructure) {
            toast.error('No se pudo construir ahí. Probá en otra casilla.');
            sceneRef.current.remove(draggingBuilding);
            setDraggingBuilding(null);
            setStructure(null);
            document.body.style.cursor = 'auto';
            if (highlightMeshRef.current) {
              sceneRef.current.remove(highlightMeshRef.current);
              highlightMeshRef.current = null;
            }
            return;
          }

          const isValidTerrain =
            !!tile &&
            (selectedStructure.type === 'shipyard'
              ? tile === 'water'
              : !BLOCKED_TILES.includes(tile));
          const allBuildings = [
            ...lumberCampArray,
            ...goldMineArray,
            ...stoneMineArray,
            ...millArray,
            ...houseArray,
            ...ayuntamientoArray,
            ...barracksArray,
            ...shipyardArray,
            ...marketArray,
          ];
          const isOccupied = allBuildings.some(
            (b) => b.position?.x === tileX && b.position?.y === tileY
          );

          if (isValidTerrain && !isOccupied) {

          // Crea nuevo edificiosss 4
          const newStructure: Structure = {
            ...selectedStructure,   

            id: Date.now(),
            position: { x: tileX, y: tileY },

            obreros: 0,
            capacity: 0,

            updateTime:
              selectedStructure.type === "lumber" ||
              selectedStructure.type === "gold_mine" ||
              selectedStructure.type === "stone_mine" ||
              selectedStructure.type === "mill"
                ? new Date()
                : undefined,
          };

            if (user.id) {
              try {

                // llama al backend para construir los edificiosss
                const response = await fetch(`/api/user_instance/${user.id}`, {
                  method: 'PATCH',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ building: newStructure, resources: currentResources() }),
                  
                });

                  if (!response.ok) {
                  const err = await response.json();
                  toast.error(err.error || "No se pudo construir el edificio.");
                  sceneRef.current.remove(draggingBuilding);
                  setDraggingBuilding(null);
                  setStructure(null);
                  document.body.style.cursor = "auto";
                  if (highlightMeshRef.current) {
                    sceneRef.current.remove(highlightMeshRef.current);
                    highlightMeshRef.current = null;
                  }
                  return;
                }
                // obtener datos actualizados del backend de edificiosss
                const data = await response.json();

                // Los recursos ya fueron descuentados por el backend en el PATCH anterior
                // Actualizar el estado local con los datos del response (que incluye recursos actualizados)
                if (data.resources) {
                  const foodRes = data.resources.find((r: any) => r.resource === 'food');
                  setPlayerFood(foodRes?.amount || 0);
                }

                // ACTUALIZAR EDIFICIOS CON LOS DATOS DEL BACKEND
                setLumberCampArray(data.buildings.filter((b: any) => b.type === "lumber"));
                setGoldMineArray(data.buildings.filter((b: any) => b.type === "gold_mine"));
                setStoneMineArray(data.buildings.filter((b: any) => b.type === "stone_mine"));
                setMillArray(data.buildings.filter((b: any) => b.type === "mill"));
                setHouseArray(data.buildings.filter((b: any) => b.type === "house"));
                setAyuntamientoArray(data.buildings.filter((b: any) => b.type === "ayuntamiento"));
                setBarracksArray(data.buildings.filter((b: any) => b.type === "barracks"));
                setShipyardArray(data.buildings.filter((b: any) => b.type === "shipyard"));
                setMarketArray(data.buildings.filter((b: any) => b.type === "mercado") || []);

                 // refreshh
                window.dispatchEvent(new CustomEvent("buildingPlaced"));
                
                const nuevoEdificio = data.buildings.find((b: any) => 
                  b.position?.x === tileX && b.position?.y === tileY
                );

                if (nuevoEdificio) {
                  const material = draggingBuilding.material.clone();
                  material.opacity = 1;
                  const permanentSprite = new THREE.Sprite(material);
                  permanentSprite.position.copy(draggingBuilding.position);
                  permanentSprite.center.copy(draggingBuilding.center);
                  permanentSprite.scale.copy(draggingBuilding.scale);
                  permanentSprite.userData = { 
                    id: nuevoEdificio.id,      
                    type: nuevoEdificio.type   
                  };
                  sceneRef.current.add(permanentSprite);
                }

                sceneRef.current.remove(draggingBuilding);
                setDraggingBuilding(null);
                setStructure(null);
                document.body.style.cursor = "auto";
                if (highlightMeshRef.current) {
                  sceneRef.current.remove(highlightMeshRef.current);
                  highlightMeshRef.current = null;
                }
                
              } catch (error) {
                console.error('Error en la solicitud al backend:', error);
                toast.error('No se pudo conectar con el servidor. Probá de nuevo.');
                sceneRef.current.remove(draggingBuilding);
                setDraggingBuilding(null);
                setStructure(null);
                document.body.style.cursor = 'auto';
                if (highlightMeshRef.current) {
                  sceneRef.current.remove(highlightMeshRef.current);
                  highlightMeshRef.current = null;
                }
                return;
              }
            } else {
              console.error('No hay user.id disponible');
              toast.error('Tu sesión venció. Volvé a iniciar sesión.');
              sceneRef.current.remove(draggingBuilding);
              setDraggingBuilding(null);
              setStructure(null);
              document.body.style.cursor = 'auto';
              if (highlightMeshRef.current) {
                sceneRef.current.remove(highlightMeshRef.current);
                highlightMeshRef.current = null;
              }
              return;
            }
          } else {
            toast.error(
              isOccupied
                ? 'Esa casilla ya está ocupada.'
                : structure === 3
                ? 'El puerto se construye sobre el agua.'
                : 'Ahí no se puede construir. Elegí una casilla libre de agua, árboles y rocas.'
            );
          }
        } else {
          toast.error('No podés construir fuera del mapa.');
        }
        sceneRef.current.remove(draggingBuilding);
        setDraggingBuilding(null);
        setStructure(null);
        document.body.style.cursor = 'auto';
        if (highlightMeshRef.current) {
          sceneRef.current.remove(highlightMeshRef.current);
          highlightMeshRef.current = null;
        }
      }
    },
    [
      draggingBuilding,
      structure,
      gameMap,
      lumberCampArray,
      goldMineArray,
      stoneMineArray,
      millArray,
      houseArray,
      ayuntamientoArray,
      barracksArray,
      shipyardArray,
      marketArray,
      user.id,
      setLumberCampArray,
      setGoldMineArray,
      setStoneMineArray,
      setMillArray,
      setHouseArray,
      setAyuntamientoArray,
      setBarracksArray,
      setShipyardArray,
      setMarketArray,
      setStructure,
      setPlayerFood,
    ]
  );

  // al hacer click en edificiosss para abrir menús
const handleClick = useCallback(
  (event: MouseEvent) => {
    if (draggingBuilding || !cameraRef.current || !sceneRef.current) return;
    if (!isMapEvent(event, rendererRef.current?.domElement ?? null)) return;
    if (dragDistance.current > 6) return; // estaba moviendo el mapa

    mouse.current.x = (event.clientX / window.innerWidth) * 2 - 1;
    mouse.current.y = -(event.clientY / window.innerHeight) * 2 + 1;
    raycaster.current.setFromCamera(mouse.current, cameraRef.current);
    const intersects = raycaster.current.intersectObjects(
      sceneRef.current.children.filter((object) => object.userData.id !== undefined)
    );

    // un solo panel a la vez; un clic en el terreno solo cierra
    window.dispatchEvent(new CustomEvent('closeBuildingMenu'));

    if (intersects.length > 0) {
      const intersected = intersects[0].object;
      if (intersected instanceof THREE.Sprite && intersected.userData.id !== undefined) {
        const { id, type } = intersected.userData;

        if (type === 'ayuntamiento') {
          ayuntamientoMenu(id);
        } else if (type === 'lumber' || type === 'gold_mine' || type === 'stone_mine' || type === 'mill') {
          generadorData(id);
        } else if (type === 'barracks') {
          barracksMenu(id);
        } else if (type === 'mercado') {
          router.push('/mercado');
        }
      }
    }
  },
  [draggingBuilding, ayuntamientoMenu, generadorData, barracksMenu, router]
);

// zoom con la rueda del mouse
  const handleWheel = useCallback((event: WheelEvent) => {
    const camera = cameraRef.current;
    if (!camera || !isMapEvent(event, rendererRef.current?.domElement ?? null)) return;
    const height = THREE.MathUtils.clamp(camera.position.y * (1 + event.deltaY * 0.001), CAMERA.min, CAMERA.max);
    camera.position.z += (height - camera.position.y) * CAMERA.slope;
    camera.position.y = height;
  }, []);

  // clic derecho o Escape: cancela la construcción en curso
  useEffect(() => {
    const handleContextMenu = (event: MouseEvent) => {
      if (!isMapEvent(event, rendererRef.current?.domElement ?? null)) return;
      event.preventDefault();
      setStructure(null);
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setStructure(null);
    };
    window.addEventListener('contextmenu', handleContextMenu);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('contextmenu', handleContextMenu);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [setStructure]);

  // agregar y quitar los eventos del mouse
  useEffect(() => {
    window.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    window.addEventListener('click', handleClick);
    window.addEventListener('wheel', handleWheel);

    return () => {
      window.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
      window.removeEventListener('click', handleClick);
      window.removeEventListener('wheel', handleWheel);
    };
  }, [handleMouseDown, handleMouseMove, handleMouseUp, handleClick, handleWheel]);
  
  // crear y eliminar el sprite del edificio que se arrastra
  useEffect(() => {
    if (structure !== null && !draggingBuilding && sceneRef.current) {
      const textureLoader = new THREE.TextureLoader();
      const selectedStructure = structures.find((s) => s.id === structure);
      if (!selectedStructure || !selectedStructure.spriteImage) {
        return;
      }

      const texture = textureLoader.load(selectedStructure.spriteImage);
      texture.colorSpace = THREE.SRGBColorSpace;
      const sprite = createSprite(texture, MAP_SIZE / 2, MAP_SIZE / 2, BUILDING_SIZE);
      sprite.material.opacity = 0.75;
      sprite.visible = false; // aparece al mover el mouse sobre el mapa
      sceneRef.current.add(sprite);
      setDraggingBuilding(sprite);
      document.body.style.cursor = 'pointer';
    } else if (structure === null && draggingBuilding && sceneRef.current) {
      sceneRef.current.remove(draggingBuilding);
      setDraggingBuilding(null);
      document.body.style.cursor = 'auto';
      if (highlightMeshRef.current) {
        sceneRef.current.remove(highlightMeshRef.current);
        highlightMeshRef.current = null;
      }
    }
  }, [structure, draggingBuilding]);

// funcion para asignar aldeanos a los edificiosss
const assignVillager = async (buildingId: number) => {
  try {
    const response = await fetch(`/api/user_instance/${user.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ assignVillager: { id: buildingId }, resources: currentResources() }),
    });

    if (!response.ok) throw new Error("Error asignando aldeano");

    const updatedInstance = await response.json();

    // SOLO actualizamos los edificios
    setLumberCampArray(updatedInstance.buildings.filter((b: any) => b.type === "lumber"));
    setGoldMineArray(updatedInstance.buildings.filter((b: any) => b.type === "gold_mine"));
    setStoneMineArray(updatedInstance.buildings.filter((b: any) => b.type === "stone_mine"));
    setMillArray(updatedInstance.buildings.filter((b: any) => b.type === "mill"));

     // refreshh
    window.dispatchEvent(new CustomEvent("instanceUpdated", { detail: updatedInstance }));
  } catch (err) {
    console.error(err);
    toast.error("No hay aldeanos libres o el edificio ya está completo.");
  }
};

// funcion para remover aldeanos de los edificiosss
const removeVillager = async (buildingId: number) => {
  try {
    const response = await fetch(`/api/user_instance/${user.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ removeVillagerFromBuilding: { id: buildingId }, resources: currentResources() }),
    });

    if (!response.ok) throw new Error("Error quitando aldeano");

    const updatedInstance = await response.json();

    setLumberCampArray(updatedInstance.buildings.filter((b: any) => b.type === "lumber"));
    setGoldMineArray(updatedInstance.buildings.filter((b: any) => b.type === "gold_mine"));
    setStoneMineArray(updatedInstance.buildings.filter((b: any) => b.type === "stone_mine"));
    setMillArray(updatedInstance.buildings.filter((b: any) => b.type === "mill"));
     // refreshh
    window.dispatchEvent(new CustomEvent("instanceUpdated", { detail: updatedInstance }));
  } catch (err) {
    console.error(err);
    toast.error("No hay aldeanos asignados para quitar.");
  }
};

const upgradeExtraction = async (buildingId: number) => {
  try {
    const response = await fetch(`/api/user_instance/${user.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ upgradeExtractionBuilding: { id: buildingId }, resources: currentResources() }),
    });

    const updatedInstance = await response.json();
    if (!response.ok) {
      toast.error(updatedInstance.error || "No se pudo mejorar el edificio.");
      return;
    }

    setLumberCampArray(updatedInstance.buildings.filter((b: any) => b.type === "lumber"));
    setGoldMineArray(updatedInstance.buildings.filter((b: any) => b.type === "gold_mine"));
    setStoneMineArray(updatedInstance.buildings.filter((b: any) => b.type === "stone_mine"));
    setMillArray(updatedInstance.buildings.filter((b: any) => b.type === "mill"));

    const foodRes = updatedInstance.resources?.find((r: any) => r.resource === "food");
    if (foodRes) setPlayerFood(foodRes.amount || 0);

    window.dispatchEvent(new CustomEvent("instanceUpdated", { detail: updatedInstance }));
  } catch (err) {
    console.error(err);
    toast.error("No se pudo mejorar el edificio. Probá de nuevo.");
  }
};

// aca creamos la funcion de entrenar soldadosss 1
const trainSoldier = async (buildingId: number) => {
 
  if (playerFood < 30) {
    toast.error("Necesitás 30 de comida para entrenar un soldado.");
    return;
  }
  if (freeVillagers <= 0) {
  toast.error("Necesitás un aldeano libre para entrenar un soldado.");
  return;
}
  if (trainingSoldier?.id === buildingId) {
    toast.error("Este cuartel ya está entrenando un soldado.");
    return;
  }

  setPlayerFood(prev => prev - 30);

  setTrainingSoldier({ id: buildingId, progress: 0 });

  const duration = 5000;
  const interval = 100;
  let elapsed = 0;

  const timer = setInterval(() => {
    elapsed += interval;
    const progress = Math.min((elapsed / duration) * 100, 100);
    setTrainingSoldier({ id: buildingId, progress });

    if (elapsed >= duration) {
      clearInterval(timer);
      // al terminar se llama a la funcion finishTraining 2
      finishTraining(buildingId);
    }
  }, interval);
};

// funcion para finalizar el entrenamiento de soldadosss 2
const finishTraining = async (buildingId: number) => {
  try {
    const cuartel = barracksArray.find(b => b.id === buildingId);
    if (!cuartel) return;
    // aca se crea la unidad de soldadosss 3
    const newSoldier = {
      id: Date.now().toString(),
      type: "soldier",
      position: {
        x: (cuartel.position!.x ?? 0) + 2,
        y: (cuartel.position!.y ?? 0),
      },
      status: "idle",
    };
    // llamamos al backend para agregar el soldado user_instance 4
    const res = await fetch(`/api/user_instance/${user.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ addSoldier: newSoldier }),
    });

    if (!res.ok) throw new Error("Error al crear soldado");

    const updated = await res.json();

    // actualizar los soldadosss en el estado 5
    setUnits(updated.units || []);
    setTrainingSoldier(null); 
     // refreshh
    window.dispatchEvent(new CustomEvent("instanceUpdated", { detail: updated }));

  } catch (err) {
    console.error(err);
    toast.error("No se pudo terminar el entrenamiento.");
    setTrainingSoldier(null);
  }
};

// funcion para buscar batalla contra otros jugadoresss
const searchBattle = async () => {
  if (soldierCount === 0) {
    toast.error("Entrená al menos un soldado para buscar batalla.");
    return;
  }
  try {
    const res = await fetch('/api/battle/find', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId: user.id })
    });

    const data = await res.json();
   
    if (!res.ok) {
      toast.error(data.error || "No se pudo buscar un rival.");
      return;
    }

    if (!data.enemy) {
      toast.error(data.error || "No hay rivales disponibles en este momento.");
      return;
    }

     // refreshh
    window.dispatchEvent(new CustomEvent('enemyFound', { detail: data.enemy }));

  } catch (err) {
    console.error(err);
    toast.error("No se pudo buscar batalla. Probá de nuevo.");
  }
};

const generadorActualizado: Generadores | null =
  buildingInformation &&
  ["lumber", "gold_mine", "stone_mine", "mill"].includes(buildingInformation.type)
    ? ({
        ...buildingInformation,
        produccion_hora: buildingInformation.produccion_hora!,
        obreros: buildingInformation.obreros!,
        maxObreros: buildingInformation.maxObreros!,
        maxCapacity: buildingInformation.maxCapacity!,
        aumentar: buildingInformation.aumentar!,
        capacity: buildingInformation.capacity!,
        updateTime: new Date(buildingInformation.updateTime!),
      } as Generadores)
    : null;


    return (
    <div>
      <div ref={mountRef} className={styles.mapContainer} />
      
      {/* renderizamos edificios en el mapa */}
      {(() => {
        const allBuildings = [
          ...lumberCampArray,
          ...goldMineArray,
          ...stoneMineArray,
          ...millArray,
          ...houseArray,
          ...ayuntamientoArray,
          ...barracksArray,
          ...shipyardArray,
        ];
        // renderizamos las unidades soldadosss aldeanosss en el mapa 6
        return units.map((unit) => (
          <Unit
            key={unit.id}
            type={unit.type}
            initialPosition={unit.position}
            mapWidth={100}
            mapHeight={100}
            scene={sceneRef.current!}
            gameMap={gameMap || []}           
            buildings={allBuildings}         
          />
        ));
      })()}

      {/* DETALLES DE GENERADORES al asiganar o quitar aldeanoss */}
      {visibleBuildingDetails && generadorActualizado && (
      <BuildingDetails
        buildingId={buildingInformation?.id || 0}
        state={visibleBuildingDetails}
        onAssignVillager={assignVillager}
        onRemoveVillager={removeVillager}
        onUpgradeExtraction={upgradeExtraction}
        allGenerators={[
        ...(localBuildings.lumber as Generadores[]),
        ...(localBuildings.goldMine as Generadores[]),
        ...(localBuildings.stoneMine as Generadores[]),
        ...(localBuildings.mill as Generadores[]),
      ]}
    />
    )}

     {/* DETALLES DEL CUARTEL */}
    {visibleBarracksDetails && barracksInformation && (
    <BarracksDetails
      key={barracksInformation.id + "-lvl-" + playerLevel}
      cuartel={barracksInformation}
      state={visibleBarracksDetails}
      buildingId={barracksInformation.id}
      onTrainSoldier={trainSoldier}
      playerLevel={playerLevel}   // ← 🔥 AHORA SÍ REACTIVO
      trainingData={trainingSoldier}
      onSearchBattle={searchBattle}  
      />
    )}
  </div>
  );
}