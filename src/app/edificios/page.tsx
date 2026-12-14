'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import MapBuildings from './components/mapBuildings';
import CreacionMenu from './components/creacionMenu';
import Progressbar from './components/progressbar';
import BuildDrawer from './components/buildDrawer';
import MessageIcon from './components/MessageIcon';
import { User } from '../objects/user';
import Button from '@mui/material/Button';
import Container from '@mui/material/Container';
import { Structure } from './utils/StructuresData';
import Image from 'next/image';
import styles from './page.module.css';
import BattleModal from './components/BattleModal';
import { useMemo, useCallback } from "react";
import BattleResultModal from './components/BattleResultModal';
import { motion } from "framer-motion";


export default function Home() {
  const { data: session, status } = useSession();
  const router = useRouter();

  const [structure, setStructure] = useState<number | null>(null);
  const [progressBar, setProgressBar] = useState<boolean | null>(null);
  const [unit, setUnit] = useState<any>();
  
  const [quantity, setQuantity] = useState(0);
  const [ayuntamientoMenu, setAyuntamientoMenu] = useState(false);

  const [gameMap, setGameMap] = useState<string[][] | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const [playerGold, setPlayerGold] = useState(500);
  const [playerMoney, setPlayerMoney] = useState(5000);
  const [playerFood, setPlayerFood] = useState(200);
  const [playerLumber, setPlayerLumber] = useState(200);
  const [playerStone, setPlayerStone] = useState(50);

  const [playerVillagers, setPlayerVillagers] = useState(0);
  const [playerPopulationCap, setPlayerPopulationCap] = useState(0);
  const [playerLevel, setPlayerLevel] = useState(1);

  // Arrays en memoria de edificios generadoresss 2
  const [lumberCampArray, setLumberCampArray] = useState<Structure[]>([]);
  const [goldMineArray, setGoldMineArray] = useState<Structure[]>([]);
  const [stoneMineArray, setStoneMineArray] = useState<Structure[]>([]);
  const [millArray, setMillArray] = useState<Structure[]>([]);
 
  const [houseArray, setHouseArray] = useState<Structure[]>([]);
  const [ayuntamientoArray, setAyuntamientoArray] = useState<Structure[]>([]);
  const [barracksArray, setBarracksArray] = useState<Structure[]>([]);
  const [shipyardArray, setShipyardArray] = useState<Structure[]>([]);
  const [marketArray, setMarketArray] = useState<Structure[]>([]);

  const [units, setUnits] = useState<any[]>([]);
  const soldierCount = units.filter(u => u.type === "soldier").length;
  const [battleEnemy, setBattleEnemy] = useState<any | null>(null);
  const [battleOpen, setBattleOpen] = useState(false);
  const [battleLoading, setBattleLoading] = useState(false);
  const [isSearching, setIsSearching] = useState(false);

const [showResult, setShowResult] = useState(false);
const [lastReport, setLastReport] = useState<any>(null);

const [showAttackAlert, setShowAttackAlert] = useState(false);
const [latestAttack, setLatestAttack] = useState<any>(null);
const [seenAttacks, setSeenAttacks] = useState<Set<string>>(new Set());
const [missionToast, setMissionToast] = useState<string | null>(null);
// aca se calcula la población total del jugador unidadesss
//refreshh
const totalPopulation = playerVillagers + 
  (lumberCampArray.reduce((sum, b) => sum + (b.obreros || 0), 0) +
   goldMineArray.reduce((sum, b) => sum + (b.obreros || 0), 0) +
   stoneMineArray.reduce((sum, b) => sum + (b.obreros || 0), 0) +
   millArray.reduce((sum, b) => sum + (b.obreros || 0), 0)) +
  soldierCount;


  const [userData, setUserData] = useState<User>({
  id: '',
  name: '',
  username: '',
  password: '',
  level: 1,
  obreros: 0,
  aumentador: [],
  profilePicture: '/default-profile.png',

  poblacion: 0,
  poblacionLibre: 0,
  maxPoblacion: 0,
});

  const [pendingBuildCost, setPendingBuildCost] = useState<{
    gold?: number;
    money?: number;
    food?: number;
    lumber?: number;
    stone?: number;
  } | null>(null);

  const [freeVillagers, setFreeVillagers] = useState(0);

  // verificar autenticación para la sesión
  useEffect(() => {
    console.log('Estado de la sesión:', { session, status });
    if (status === 'loading') return;

    const timer = setTimeout(() => {
      if (status === 'unauthenticated') {
        console.log('No autenticado, redirigiendo a /login');
        router.push('/login');
      }
    }, 10000);

    return () => clearTimeout(timer);
  }, [status, router, session]);

  // Cargar datos del usuario e instancia 
  useEffect(() => {
    if (!session?.user?.id) {
      console.log('No hay session.user.id, esperando...');
      return;
    }

    console.log('Cargando datos para userId:', session.user.id);
    
    // función para cargar datos del usuario e instancia
    const fetchUserData = async () => {
      try {
        const userResponse = await fetch(`/api/users/${session.user.id}`);
        if (!userResponse.ok) throw new Error('Error al cargar datos del usuario');

        const user = await userResponse.json();
        console.log('Datos del usuario cargados:', user);

        // cargar instancia del usuario llama a GET
        const instanceResponse = await fetch(`/api/user_instance/${session.user.id}`);

        if (!instanceResponse.ok) {
          if (instanceResponse.status === 404) {
            console.log('Instancia no existe. Creando nueva…');

            const newInstance = {
              userId: session.user.id,
              buildings: [],
              resources: [
                { resource: 'gold', amount: 500 },
                { resource: 'money', amount: 5000 },
                { resource: 'food', amount: 200 },
                { resource: 'lumber', amount: 200 },
                { resource: 'stone', amount: 50 },
              ],
              population: { villagers: 0, maxPopulation: 0 },
              map: { grid: Array(100).fill(null).map(() => Array(100).fill('plains')) },
              location: { x: 0, y: 0 },
              units: [],
              aumentadores: [],
              level: 1,
            };

            const createResponse = await fetch(`/api/user_instance/${session.user.id}`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(newInstance),
            });

            if (!createResponse.ok) throw new Error('Error al crear instancia');

            console.log('Instancia creada correctamente.');

            const retryResponse = await fetch(`/api/user_instance/${session.user.id}`);
            if (!retryResponse.ok) throw new Error('Error al recargar instancia creada');

            // obtener datos de la instancia GET nuevamente userinstance/userid
            const instance = await retryResponse.json();
            
            // cargamos todo en el frontend
            setGameMap(instance.map.grid); 
            setLumberCampArray([]);
            setGoldMineArray([]);
            setStoneMineArray([]);
            setMillArray([]);
            setHouseArray([]);
            setAyuntamientoArray([]);
            setBarracksArray([]);
            setShipyardArray([]);
            setUnits([]);

            setPlayerGold(instance.resources.find((r: any) => r.resource === 'gold')?.amount || 0);
            setPlayerMoney(instance.resources.find((r: any) => r.resource === 'money')?.amount || 0);
            setPlayerFood(instance.resources.find((r: any) => r.resource === 'food')?.amount || 0);
            setPlayerLumber(instance.resources.find((r: any) => r.resource === 'lumber')?.amount || 0);
            setPlayerStone(instance.resources.find((r: any) => r.resource === 'stone')?.amount || 0);

            setPlayerVillagers(0);
            setPlayerPopulationCap(0);
            setPlayerLevel(1);

           setUserData({
            id: session.user.id,
            name: session.user.name || user.fullname || '',
            username: user.email || '',
            password: '',
            level: Number(instance.level),
            obreros: Number(instance.population?.villagers) || 0,
            aumentador: [],
            profilePicture: session.user.profilePicture || user.profilePicture || '/default-profile.png',

            poblacion: instance.population?.villagers || 0,
            poblacionLibre: instance.population?.villagers || 0, 
            maxPoblacion: instance.population?.maxPopulation || 0,
            });
        
            // muentra alerta de ataque si hubo
            if (instance.battleReports && instance.battleReports.length > 0) {
              const lastReport = instance.battleReports[0];
              const attackTime = new Date(lastReport.timestamp);
              const hoursSinceAttack = (Date.now() - attackTime.getTime()) / (1000 * 60 * 60);

              if (hoursSinceAttack < 24) {
                setLatestAttack(lastReport);
                setShowAttackAlert(true);
              }
            }
            return;
          }

          throw new Error('Error al cargar instancia');
        }
          // aca vemos si la instancia del jugador ya existía
          const instance = await instanceResponse.json();
          console.log('Datos cargados:', instance);

          //cargamos su progreso
          setGameMap(instance.map?.grid);
          const ayuntamientos = instance.buildings.filter((b: any) => b.type === 'ayuntamiento');
          setLumberCampArray(instance.buildings.filter((b: any) => b.type === 'lumber'));
          setGoldMineArray(instance.buildings.filter((b: any) => b.type === 'gold_mine'));
          setStoneMineArray(instance.buildings.filter((b: any) => b.type === 'stone_mine'));
          setMillArray(instance.buildings.filter((b: any) => b.type === 'mill'));
          setHouseArray(instance.buildings.filter((b: any) => b.type === 'house'));
          setAyuntamientoArray(instance.buildings.filter((b: any) => b.type === 'ayuntamiento'));
          setBarracksArray(instance.buildings.filter((b: any) => b.type === 'barracks'));
          setShipyardArray(instance.buildings.filter((b: any) => b.type === 'shipyard'));
          setMarketArray(instance.buildings.filter((b: any) => b.type === "mercado") || []);

          setUnits(instance.units || []);

          type ResourceItem = { resource: string; amount: number };

          setPlayerGold(Number(instance.resources.find((r: ResourceItem) => r.resource === 'gold')?.amount) || 500);
          setPlayerMoney(Number(instance.resources.find((r: ResourceItem) => r.resource === 'money')?.amount) || 5000);
          setPlayerFood(Number(instance.resources.find((r: ResourceItem) => r.resource === 'food')?.amount) || 200);
          setPlayerLumber(Number(instance.resources.find((r: ResourceItem) => r.resource === 'lumber')?.amount) || 200);
          setPlayerStone(Number(instance.resources.find((r: ResourceItem) => r.resource === 'stone')?.amount) || 50);

          const villagersFromBackend = instance.population?.villagers || 0;
          setPlayerVillagers(villagersFromBackend);
          setFreeVillagers(villagersFromBackend); 
          setPlayerPopulationCap(Number(instance.population?.maxPopulation) || 0);
          setPlayerLevel(Number(instance.level) || 1); 
          // refreshh
          window.dispatchEvent(new CustomEvent("playerLevelUpdated", { 
          detail: Number(instance.level) 
          }));

          setUserData({
          id: session.user.id,
          name: session.user.name || user.fullname || '',
          username: user.email || '',
          password: '',
          level: Number(instance.level),
          obreros: Number(instance.population?.villagers) || 0,
          aumentador: [],
          profilePicture: session.user.profilePicture || user.profilePicture || '/default-profile.png',

          poblacion: instance.population?.villagers || 0,
          poblacionLibre: instance.population?.villagers || 0, 
          maxPoblacion: instance.population?.maxPopulation || 0,
        });
        // alerta si fue atacado
        if (instance.battleReports && instance.battleReports.length > 0) {
          const ultimoAtaque = instance.battleReports[0];
          const tiempo = new Date(ultimoAtaque.timestamp).getTime();
          const haceMenosDe24h = Date.now() - tiempo < 24 * 60 * 60 * 1000;

          if (haceMenosDe24h && !seenAttacks.has(ultimoAtaque._id || ultimoAtaque.timestamp)) {
          setLatestAttack(ultimoAtaque);
          setShowAttackAlert(true);
        }
        }

      } catch (error) {
        console.error('Error al cargar datos del usuario:', error);
        alert('Error al cargar datos. Recarga la página.');
      }
    };

    fetchUserData();
  }, [session, seenAttacks]);
  
 // ACTUALIZACIÓN AUTOMÁTICA de instancia al crear edificios o unidades
useEffect(() => {
  // función  refreshh 1
  const refreshOnAction = () => {
    if (!session?.user?.id) return;

    fetch(`/api/user_instance/${session.user.id}`)
      .then(res => res.ok ? res.json() : null)
      .then(instance => {
        if (!instance) return;

        // Solo actualizamos lo que cambió 
        setPlayerLevel(prev => instance.level || prev || 1);
         // refreshh
        window.dispatchEvent(new CustomEvent("playerLevelUpdated", { 
        detail: instance.level 
        }));

        setPlayerVillagers(prev => instance.population?.villagers ?? prev ?? 0);
        setFreeVillagers(instance.population?.villagers ?? 0);
        setPlayerPopulationCap(prev => instance.population?.maxPopulation ?? prev ?? 0);

        // Edificios
        setAyuntamientoArray(instance.buildings?.filter((b: any) => b.type === "ayuntamiento") || []);
        setBarracksArray(instance.buildings?.filter((b: any) => b.type === "barracks") || []);
        setLumberCampArray(instance.buildings?.filter((b: any) => b.type === "lumber") || []);
        setGoldMineArray(instance.buildings?.filter((b: any) => b.type === "gold_mine") || []);
        setStoneMineArray(instance.buildings?.filter((b: any) => b.type === "stone_mine") || []);
        setMillArray(instance.buildings?.filter((b: any) => b.type === "mill") || []);
        setHouseArray(instance.buildings?.filter((b: any) => b.type === "house") || []);
        setMarketArray(instance.buildings?.filter((b: any) => b.type === "mercado") || []);

        // Cartel de ataque
       if (instance.battleReports && instance.battleReports.length > 0) {
        const ultimoAtaque = instance.battleReports[0];
        const haceMenosDe24h = Date.now() - new Date(ultimoAtaque.timestamp).getTime() < 24 * 60 * 60 * 1000;

        if (haceMenosDe24h && !seenAttacks.has(ultimoAtaque._id || ultimoAtaque.timestamp)) {
          setLatestAttack(ultimoAtaque);
          setShowAttackAlert(true);
        }
        }
            })
            .catch(err => console.error("Error en refreshOnAction:", err));
        };
        // refreshh
        window.addEventListener("buildingPlaced", refreshOnAction);
        window.addEventListener("villagerCreated", refreshOnAction);
        window.addEventListener("instanceUpdated", refreshOnAction);

        return () => {
          window.removeEventListener("buildingPlaced", refreshOnAction);
          window.removeEventListener("villagerCreated", refreshOnAction);
          window.removeEventListener("instanceUpdated", refreshOnAction);
        };
      }, [session?.user?.id, seenAttacks]);

  useEffect(() => {
    // refreshh de edificios 
    window.dispatchEvent(new CustomEvent("mapBuildingsRefresh"));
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

 // refreshh nivel del jugador
  useEffect(() => {
    const handleLevelUpdate = (e: any) => {
      setPlayerLevel(e.detail);
    };

    window.addEventListener("playerLevelUpdated", handleLevelUpdate);

    return () => {
      window.removeEventListener("playerLevelUpdated", handleLevelUpdate);
    };
  }, []);

  // refreshh gasto de recursos al colocar edificios
  useEffect(() => {
    const handler = async (e: any) => {
      const cost = e?.detail?.cost || pendingBuildCost;
      if (!cost || !session?.user?.id) {
        setPendingBuildCost(null);
        return;
      }

     
      const newGold = Number(playerGold) - (cost.gold || 0);
      const newMoney = Number(playerMoney) - (cost.money || 0);
      const newFood = Number(playerFood) - (cost.food || 0);
      const newLumber = Number(playerLumber) - (cost.lumber || 0);
      const newStone = Number(playerStone) - (cost.stone || 0);

      setPlayerGold(newGold);
      setPlayerMoney(newMoney);
      setPlayerFood(newFood);
      setPlayerLumber(newLumber);
      setPlayerStone(newStone);

      
      try {
        await fetch(`/api/user_instance/${session.user.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            resources: [
              { resource: 'gold', amount: newGold },
              { resource: 'money', amount: newMoney },
              { resource: 'food', amount: newFood },
              { resource: 'lumber', amount: newLumber },
              { resource: 'stone', amount: newStone },
            ],
          }),
        });
      } catch (err) {
        console.error('Error persistiendo recursos tras colocación:', err);
      } finally {
        setPendingBuildCost(null);
      }
    };

    window.addEventListener('buildingPlaced', handler);
    return () => window.removeEventListener('buildingPlaced', handler);
  }, [
    pendingBuildCost,
    playerGold,
    playerMoney,
    playerFood,
    playerLumber,
    playerStone,
    session?.user?.id,
  ]);

// Producción de recursos por segundo
// generadoresss 3
useEffect(() => {
  if (!session?.user?.id) return;

  // refresca cada segundo refreshh
  const interval = setInterval(() => { // setInterval hace que se ejecute cada segundo los recursos
    let goldPerSec = 0;
    let lumberPerSec = 0;
    let stonePerSec = 0;
    let foodPerSec = 0;
    // recorre todos los edificios generadoresss 4
    // calcula la producción por segundo y se incrementa en los recursos del jugador
    goldMineArray.forEach(m => {
      const base = m.produccion_hora || 0;
      const workers = m.obreros || 0;
      goldPerSec += (base + base * 0.5 * workers) / 3600;
    });

    stoneMineArray.forEach(m => {
      const base = m.produccion_hora || 0;
      const workers = m.obreros || 0;
      stonePerSec += (base + base * 0.5 * workers) / 3600;
    });

    millArray.forEach(m => {
      const base = m.produccion_hora || 0;
      const workers = m.obreros || 0;
      foodPerSec += (base + base * 0.5 * workers) / 3600;
    });

    lumberCampArray.forEach(m => {
      const base = m.produccion_hora || 0;
      const workers = m.obreros || 0;
      lumberPerSec += (base + base * 0.5 * workers) / 3600;
    });

    // se actualizan los recursos 
    if (goldPerSec > 0) setPlayerGold(p => p + goldPerSec);
    if (lumberPerSec > 0) setPlayerLumber(p => p + lumberPerSec);
    if (stonePerSec > 0) setPlayerStone(p => p + stonePerSec);
    if (foodPerSec > 0) setPlayerFood(p => p + foodPerSec);

  }, 1000);

  return () => clearInterval(interval);
}, [session, goldMineArray, stoneMineArray, millArray, lumberCampArray]);

// aca guarda los recursos cada 2 min
useEffect(() => {
  const saveResources = () => {
    if (!session?.user?.id) return;
    // le pedimos al backend que actualice los recursos de la instancia del usuario
    fetch(`/api/user_instance/${session.user.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        resources: [
          { resource: 'gold', amount: Math.floor(playerGold) },
          { resource: 'money', amount: Math.floor(playerMoney) },
          { resource: 'food', amount: Math.floor(playerFood) },
          { resource: 'lumber', amount: Math.floor(playerLumber) },
          { resource: 'stone', amount: Math.floor(playerStone) },
        ],
      }),
    });
  };
  // Guardado automático cada 2 minutos refreshh
  const saveInterval = setInterval(saveResources, 120000);
  window.addEventListener('beforeunload', saveResources);
  return () => {
    clearInterval(saveInterval);
    window.removeEventListener('beforeunload', saveResources);
  };
}, [session, playerGold, playerLumber, playerStone, playerFood, playerMoney]);

// actualiza datos despues de batallas
useEffect(() => {
  const handleBattleResult = async (e: any) => {
    const report = e.detail;
    if (!report) return;

    // Cerramos modal
    setBattleOpen(false);
    setBattleEnemy(null);
    setBattleLoading(false);

    try {
      const res = await fetch(`/api/user_instance/${session?.user?.id}`);
      if (!res.ok) throw new Error("Error al recargar datos");

      const freshData = await res.json();

      setPlayerVillagers(freshData.population?.villagers || 0);
      setFreeVillagers(freshData.population?.villagers || 0);
      setPlayerPopulationCap(freshData.population?.maxPopulation || 0);
      if (freshData.level !== undefined) {
      setPlayerLevel(freshData.level);
       // refreshh
      window.dispatchEvent(new CustomEvent("playerLevelUpdated", { 
      detail: freshData.level 
      }));
      }

      // Recursos
      const r = freshData.resources || [];
      setPlayerGold(r.find((x: any) => x.resource === "gold")?.amount || 0);
      setPlayerFood(r.find((x: any) => x.resource === "food")?.amount || 0);
      setPlayerLumber(r.find((x: any) => x.resource === "lumber")?.amount || 0);
      setPlayerStone(r.find((x: any) => x.resource === "stone")?.amount || 0);
      setPlayerMoney(r.find((x: any) => x.resource === "money")?.amount || 0);

      setLumberCampArray(freshData.buildings?.filter((b: any) => b.type === "lumber") || []);
      setGoldMineArray(freshData.buildings?.filter((b: any) => b.type === "gold_mine") || []);
      setStoneMineArray(freshData.buildings?.filter((b: any) => b.type === "stone_mine") || []);
      setMillArray(freshData.buildings?.filter((b: any) => b.type === "mill") || []);
      setHouseArray(freshData.buildings?.filter((b: any) => b.type === "house") || []);
      setAyuntamientoArray(freshData.buildings?.filter((b: any) => b.type === "ayuntamiento") || []);
      setBarracksArray(freshData.buildings?.filter((b: any) => b.type === "barracks") || []);
      setShipyardArray(freshData.buildings?.filter((b: any) => b.type === "shipyard") || []);
      setMarketArray(freshData.buildings?.filter((b: any) => b.type === "mercado") || []);
       // refreshh
      window.dispatchEvent(new CustomEvent("instanceUpdated", { detail: freshData }));
      } catch (err) {
        console.error("Error recargando tras batalla:", err);
      }
      // refreshh
      window.dispatchEvent(new CustomEvent("showBattleReport", { detail: report }));
    };
      window.addEventListener("battleResult", handleBattleResult);
      return () => window.removeEventListener("battleResult", handleBattleResult);
    }, [session?.user?.id, seenAttacks]);


// CARGAR ATAQUES YA VISTOS para que no salga a cada rato el cartel
useEffect(() => {
  const saved = localStorage.getItem("seenAttacks");
  if (saved) {
    setSeenAttacks(new Set(JSON.parse(saved)));
  }
}, []);

// manejar evento de enemigo encontrado
useEffect(() => {
  const handleEnemyFound = (e: CustomEvent) => {
    const enemy = e.detail;
    if (!enemy) return;

    console.log("Enemigo encontrado:", enemy);
    setBattleEnemy(enemy);
    setBattleOpen(true);
     setIsSearching(false);  
  };

  window.removeEventListener('enemyFound', handleEnemyFound as EventListener);
  window.addEventListener('enemyFound', handleEnemyFound as EventListener);

  return () => {
    window.removeEventListener('enemyFound', handleEnemyFound as EventListener);
  };
}, []);

// actualizar datos despues de batallas
useEffect(() => {
  const handleBattleResult = (e: any) => {
    const report = e.detail;
    if (!report) return;

    setLastReport(report);
    setShowResult(true);

    // función para recargar datos del jugador
    const reload = async () => {
      if (!session?.user?.id) return;
      try {
        const res = await fetch(`/api/user_instance/${session.user.id}`);
        if (res.ok) {
          const data = await res.json();
          setUnits(data.units || []);
          setPlayerFood(data.resources.find((r: any) => r.resource === "food")?.amount || 0);
         // actualizar población refreshh
          window.dispatchEvent(new CustomEvent("playerPopulationUpdate", {
            detail: {
              villagers: data.population.villagers,
              soldiers: data.population.soldiers,
              maxPopulation: data.population.maxPopulation,
            },
          }));
        }
      } catch (err) {
        console.error("Error recargando tras batalla");
      }
    };

    reload();
  };

  window.addEventListener("battleResult", handleBattleResult);
  return () => window.removeEventListener("battleResult", handleBattleResult);
}, [session?.user?.id, seenAttacks]);

// Notificación rápida de misiones enviadas desde /nearby
useEffect(() => {
  const handler = (e: any) => {
    const summary = e?.detail?.summary;
    if (!summary) return;
    setMissionToast(`Misiones enviadas: ${summary.ok} exitosas / ${summary.failed} fallidas`);
    setTimeout(() => setMissionToast(null), 7000);
  };

  window.addEventListener("battleMissionsUpdate", handler);
  return () => window.removeEventListener("battleMissionsUpdate", handler);
}, []);

//  SINCRONIZACIÓN CON BACKEND
useEffect(() => {
  // refreshh
  // función para actualizar todos los datos desde el backend
  const updateFromBackend = (e: any) => {
    const data = e.detail;
    if (!data) return;

    setPlayerVillagers(data.population?.villagers || 0);
    setFreeVillagers(data.population?.villagers || 0); 
    setPlayerPopulationCap(data.population?.maxPopulation || 0);
    setUnits(data.units || []);                  
    setPlayerVillagers(data.population?.villagers || 0);
    setFreeVillagers(data.population?.villagers || 0); 
    setPlayerPopulationCap(data.population?.maxPopulation || 0);

    setLumberCampArray(data.buildings?.filter((b: any) => b.type === "lumber") || []);
    setGoldMineArray(data.buildings?.filter((b: any) => b.type === "gold_mine") || []);
    setStoneMineArray(data.buildings?.filter((b: any) => b.type === "stone_mine") || []);
    setMillArray(data.buildings?.filter((b: any) => b.type === "mill") || []);
    setHouseArray(data.buildings?.filter((b: any) => b.type === "house") || []);
    setAyuntamientoArray(data.buildings?.filter((b: any) => b.type === "ayuntamiento") || []);
    setBarracksArray(data.buildings?.filter((b: any) => b.type === "barracks") || []);
    setShipyardArray(data.buildings?.filter((b: any) => b.type === "shipyard") || []);
    setMarketArray(data.buildings?.filter((b: any) => b.type === "mercado") || []);

    setPlayerFood(data.resources?.find((r: any) => r.resource === "food")?.amount || 0);
    setPlayerGold(data.resources?.find((r: any) => r.resource === "gold")?.amount || 0);
    setPlayerLumber(data.resources?.find((r: any) => r.resource === "lumber")?.amount || 0);
    setPlayerStone(data.resources?.find((r: any) => r.resource === "stone")?.amount || 0);
    };

    window.addEventListener("instanceUpdated", updateFromBackend);
    return () => window.removeEventListener("instanceUpdated", updateFromBackend);
  }, []);

  // abrimos ventana que muestra los edificios
  const handleOpenDrawer = () => setDrawerOpen(true);
  const handleCloseDrawer = () => setDrawerOpen(false);

  // recibe costo de los edificiosss 2 para verificar si hay recursosss
 const handleBuild = useCallback((cost: {
  gold?: number;
  money?: number;
  food?: number;
  lumber?: number;
  stone?: number;
}) => {

  if (structure === 2 && ayuntamientoArray.length > 0) {
    alert('Solo puedes construir un ayuntamiento.');
    handleCloseDrawer();
    setStructure(null);
    setPendingBuildCost(null);
    return;
  }

  const newGold = Number(playerGold) - (cost.gold || 0);
  const newMoney = Number(playerMoney) - (cost.money || 0);
  const newFood = Number(playerFood) - (cost.food || 0);
  const newLumber = Number(playerLumber) - (cost.lumber || 0);
  const newStone = Number(playerStone) - (cost.stone || 0);

  if (newGold >= 0 && newMoney >= 0 && newFood >= 0 && newLumber >= 0 && newStone >= 0) {
    // guarda el costo de los edificiosss y actualiza los recursos
    setPendingBuildCost(cost);
    handleCloseDrawer();
  } else {
    alert('No tienes suficientes recursos.');
    setStructure(null);
    setPendingBuildCost(null);
    handleCloseDrawer();
  }

}, [
  playerGold,
  playerMoney,
  playerFood,
  playerLumber,
  playerStone,
  structure,
  ayuntamientoArray.length
]);

// función para buscar batalla
const searchBattle = async () => {
  if (isSearching) return;
  if (soldierCount === 0) {
    alert("Necesitas al menos 1 soldado para buscar batalla");
    return;
  }
  setIsSearching(true);
  setBattleEnemy(null);
  setBattleOpen(false);
  try {
    const headers: HeadersInit = {
      'Content-Type': 'application/json',
    };
    // ← ENVÍAMOS EL ID DEL ÚLTIMO ENEMIGO PARA EXCLUIRLO
    if (battleEnemy?.userId) {
      headers["x-last-enemy-id"] = battleEnemy.userId;
    }
    // hacemos la petición al backend
    const res = await fetch('/api/battle/find', {
      method: 'POST',
      headers,
      body: JSON.stringify({ userId: session?.user?.id })
    });
    const data = await res.json();
    if (!res.ok) {
      alert(data.error || "Error buscando enemigo");
      return;
    }
    if (!data.enemy) {
      alert("No hay enemigos disponibles en este momento");
      return;
    }
    setBattleEnemy(data.enemy);
    setBattleOpen(true);
  } catch (err) {
    console.error(err);
    alert("Error de conexión");
  } finally {
    setIsSearching(false);
  }
};
  // este nos lleva al perfil del jugador
  const handleProfileClick = () => {
    router.push('/welcome');
  };
  if (status === 'loading') {
    return <div className="app-shell text-center text-teal-900">Cargando...</div>;
  }
// funcion para el ataque
 const handleAttack = async () => {
  if (!battleEnemy || !session?.user?.id) return;
  setBattleLoading(true);
  try {
    const soldiersToSend = units.filter(u => u.type === 'soldier').length;
    const res = await fetch('/api/battle/start', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        attackerId: session.user.id,
        defenderId: battleEnemy.userId,
        troops: { soldiers: soldiersToSend }
      })
    });
    const data = await res.json();
    if (!res.ok) {
      alert(data.error || 'Error al iniciar batalla');
      setBattleLoading(false);
      return;
    }
     // refreshh
    window.dispatchEvent(new CustomEvent('battleResult', { detail: data.report }));
    setBattleOpen(false);
    setBattleEnemy(null);
  } catch (err) {
    console.error('handleAttack error:', err);
    alert('Error al atacar.');
  } finally {
    setBattleLoading(false);
  }
};

  return (
    <main className={`${styles.main} min-h-screen relative`}>

      {/* PERFIL*/}
      <div className={styles.profileAvatar} onClick={handleProfileClick}>
        {session?.user?.profilePicture ? (
          <Image
            src={session.user.profilePicture}
            alt="Foto de perfil"
            width={40}
            height={40}
            className={styles.avatarImage}
          />
        ) : (
          <div className={styles.avatarPlaceholder}>???</div>
        )}
      </div>

      {/* RESOURCE BAR */}
      <div className={styles.resourceBar}>
      <div className={styles.populationItem}>
      Poblacion {totalPopulation}/{playerPopulationCap}
      </div>

        <div className={styles.levelItem}>
          Nivel {playerLevel}
        </div>
        
        <div className={styles.resourceItem}>Soldados {soldierCount}</div>
        <div className={styles.resourceItem}>
          Aldeanos libres {playerVillagers}
        </div>
        <div className={styles.resourceItem}>Madera {Math.floor(playerLumber)}</div>
        <div className={styles.resourceItem}>Comida {Math.floor(playerFood)}</div> 
        <div className={styles.resourceItem}>Piedra {Math.floor(playerStone)}</div>
        <div className={styles.resourceItem}>Oro {Math.floor(playerGold)}</div>
        <div className={styles.resourceItem}>Dinero {Math.floor(playerMoney)}</div>
        <button
          onClick={() => router.push('/nearby')}
          className="ml-2 rounded-md bg-cyan-700 px-3 py-1 text-xs font-bold text-white hover:bg-cyan-600"
        >
          Instancias cercanas
        </button>
      </div>

      {missionToast && (
        <div className="fixed right-4 top-20 z-50 rounded-lg border border-cyan-400/35 bg-slate-900/95 px-4 py-3 text-sm font-semibold text-cyan-100 shadow-lg backdrop-blur">
          {missionToast}
        </div>
      )}


      {/* MENÚ DE CREACIÓN */}
      {ayuntamientoMenu && (
        <CreacionMenu
          user={userData}
          setProgressBar={setProgressBar}
          setUnit={setUnit}
          setQuantity={setQuantity}
          quantity={quantity}
          playerPopulationCap={playerPopulationCap}
          playerVillagers={playerVillagers}
          playerLevel={playerLevel}
          playerFood={playerFood}
          setPlayerFood={setPlayerFood}
          ayunMenu={ayuntamientoMenu}
          lumberCampArray={lumberCampArray}
          goldMineArray={goldMineArray}
          stoneMineArray={stoneMineArray}
          millArray={millArray}
          soldierCount={soldierCount}
        />
        )}

      {/* BARRA DE PROGRESO  */}
      {progressBar && (
        <Progressbar
          running={progressBar}
          unit={unit!}
          setProgressBar={setProgressBar}
          quantity={quantity}
          ayuntamiento={ayuntamientoArray[0]!}
          setQuantity={setQuantity}
          userId={session?.user?.id || ''}
          playerFood={playerFood}
          setPlayerFood={setPlayerFood} 
        />
      )}

      {/* MAPA + EDIFICIOS + UNIDADES */}
      <MapBuildings
        setAyuntamientoMenu={setAyuntamientoMenu}
        ayunMenu={ayuntamientoMenu}
        gameMap={gameMap}

        lumberCampArray={lumberCampArray}
        goldMineArray={goldMineArray}
        stoneMineArray={stoneMineArray}
        millArray={millArray}
        houseArray={houseArray}
        ayuntamientoArray={ayuntamientoArray}
        barracksArray={barracksArray}
        shipyardArray={shipyardArray}
        freeVillagers={freeVillagers}
        structure={structure}
        setStructure={setStructure}

        setLumberCampArray={setLumberCampArray}
        setGoldMineArray={setGoldMineArray}
        setStoneMineArray={setStoneMineArray}
        setMillArray={setMillArray}
        setHouseArray={setHouseArray}
        setAyuntamientoArray={setAyuntamientoArray}
        setBarracksArray={setBarracksArray}
        setShipyardArray={setShipyardArray}

        user={userData}
        setAppliedAumentar={() => {}}
        progressBar={progressBar}
        units={units}
        setUnits={setUnits}
        playerFood={playerFood}
        setPlayerFood={setPlayerFood}
        
        marketArray={marketArray}
        setMarketArray={setMarketArray}
        playerLevel={playerLevel}

      />
      {/* MODAL DE BATALLA*/}
      <BattleModal
        open={battleOpen}
        onClose={() => {
          setBattleOpen(false);
          setBattleEnemy(null);
        }}
        enemy={battleEnemy}
        onAttack={handleAttack}
        loading={isSearching} 
        onSearchAgain={() => {
          setBattleOpen(false);
          setBattleEnemy(null);
          searchBattle(); 
        }}
      />


      {/* CONSTRUCCIÓN DE EDIFICIOS */}
      <Container className={styles.uiContainer}>
        <div className={styles.buildButtonWrapper}>
          <Button
            variant="contained"
            color="primary"
            onClick={() => setDrawerOpen(true)}
            sx={{
              borderRadius: '10px',
              textTransform: 'none',
              fontWeight: 700,
              background: 'linear-gradient(180deg, #0f766e 0%, #115e59 100%)',
              boxShadow: '0 8px 18px rgba(15, 118, 110, 0.28)',
              '&:hover': {
                background: 'linear-gradient(180deg, #0d6b63 0%, #0f5752 100%)',
              },
            }}
          >
            Construir Edificios
          </Button>

      {/* CARTEL de ataque */}
      {showAttackAlert && latestAttack && (
        <div className="fixed inset-0 z-60 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <motion.div
            initial={{ scale: 0, rotate: -180 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ type: "spring", stiffness: 120, damping: 15 }}
            className="relative w-full max-w-2xl rounded-3xl border border-rose-400/45 bg-gradient-to-b from-rose-900/90 via-slate-950 to-rose-950/90 p-8 text-center text-white shadow-2xl"
          >
            <h1 className="mb-6 text-4xl font-black text-rose-300 md:text-5xl">
              Fuiste atacado
            </h1>

            <div className="space-y-4 text-lg md:text-2xl">
              {latestAttack.attackerWins ? (
                <>
                  <p className="text-2xl font-bold text-orange-300 md:text-3xl">
                    {latestAttack.attackerName || "Un enemigo"} te saqueo
                  </p>
                  <p>Perdiste <strong className="text-rose-300">{latestAttack.losses}</strong> soldados</p>
                  {Object.entries(latestAttack.stolenResources).length > 0 && (
                    <div className="mt-3 rounded-2xl border border-rose-300/25 bg-rose-900/30 p-5">
                      <p className="mb-3 text-xl text-yellow-200 md:text-2xl">Te robaron:</p>
                      {Object.entries(latestAttack.stolenResources).map(([res, amt]: any) => (
                        amt > 0 && (
                          <p key={res} className="text-lg md:text-xl">
                            - <strong>{amt}</strong> {res.charAt(0).toUpperCase() + res.slice(1)}
                          </p>
                        )
                      ))}
                    </div>
                  )}
                </>
              ) : (
                <p className="animate-bounce text-3xl font-bold text-emerald-300 md:text-4xl">
                  Rechazaste el ataque
                </p>
              )}
            </div>

            <button
            onClick={() => {
              setShowAttackAlert(false);
              if (latestAttack) {
                const attackId = latestAttack._id || latestAttack.timestamp;
                const updatedSeen = new Set(seenAttacks);
                updatedSeen.add(attackId);
                setSeenAttacks(updatedSeen);
                localStorage.setItem("seenAttacks", JSON.stringify(Array.from(updatedSeen)));
              }
              }}
              className="mt-8 rounded-xl bg-rose-600 px-8 py-3 text-lg font-bold text-white shadow-lg transition-all hover:scale-105 hover:bg-rose-500"
              >
              CERRAR
            </button>
              </motion.div>
              </div>
            )}

          {/* RESULTADO DE BATALLA */}
          <BattleResultModal
            open={showResult}
            report={lastReport}
            onClose={() => {
              setShowResult(false);
              setLastReport(null);
            }}
          />
          
          {/*edificiosss */}
          <BuildDrawer
            open={drawerOpen}
            onClose={() => setDrawerOpen(false)}
            onBuild={handleBuild}
            setStructure={setStructure}
            playerLevel={playerLevel}
            ayuntamientoArray={ayuntamientoArray}
          />
        </div>
      </Container>

      {/* ÍCONO DE MENSAJES */}
      <MessageIcon />
    </main>
  );
}
