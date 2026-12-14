import React, { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import styles from "./MapViewer.module.css";

const MapViewer: React.FC = () => {
  const { data: session, status } = useSession();

  // Estado del mapa y errores
  const [map, setMap] = useState<string[][] | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Carga el mapa del usuario cuando está autenticado
  useEffect(() => {
    const loadUserMap = async () => {
      if (status === "authenticated" && session?.user?.id) {
        try {
          console.log("Cargando mapa para userId:", session.user.id);

          const response = await fetch(`/api/user_instance/${session.user.id}`);
          if (!response.ok) {
            throw new Error(`Error ${response.status}: ${response.statusText}`);
          }

          const userInstance = await response.json();
          
          console.log("Mapa recibido (primera fila):", userInstance.map?.grid?.[0]);

          if (userInstance.map?.grid) {
            setMap(userInstance.map.grid);
          } else {
            setError("No se encontró el mapa del usuario");
          }
        } catch (err: any) {
          console.error("Error cargando el mapa:", err);
          setError(err.message || "Error al cargar el mapa");
        }
      }
    };

    loadUserMap();
  }, [status, session]);

  const terrainClassMap: Record<string, string> = {
    water: styles.water,
    sand: styles.sand,
    plains: styles.plains,
    forest: styles.forest,
    mountain: styles.mountain,
    tree: styles.tree,
    palm: styles.palm,
    gold: styles.gold,
    stone: styles.stone,
    berry: styles.berry,
  };

  return (
    <div className="app-surface app-slide-up p-6 md:p-8">
      <h1 className="app-title mb-2">Visor de Mapa</h1>
      <p className="app-subtitle mb-4">Vista rápida del terreno generado para tu cuenta.</p>

      {error && <p className="app-error mb-4">{error}</p>}

      {map ? (
        <div>
          <h2 className="mb-4 text-2xl font-semibold">Tu Mapa (100x100)</h2>
          <div className="inline-block overflow-hidden rounded-xl border border-teal-900/20 shadow-xl">
            <div className={styles.mapGrid}>
            {map.flat().map((cell, index) => (
              <div
                key={index}
                title={cell} 
                className={`${styles.mapCell} ${terrainClassMap[cell] || styles.unknown}`}
              />
            ))}
            </div>
          </div>
          <p className="mt-4 text-sm text-teal-900/80">
            Total de celdas: {map.length * map[0].length} (100×100)
          </p>
        </div>
      ) : (
        <p className="text-lg text-teal-900">Cargando mapa...</p>
      )}
    </div>
  );
};

export default MapViewer;