/** Deja en el mapa tantos soldados como quedan en la población, formados delante de la aldea. */
export function syncUnitsWithSoldiers(instance: any) {
  instance.population ||= { villagers: 0, soldiers: 0, maxPopulation: 0 };

  const others = (instance.units || [])
    .filter((u: any) => u.type !== "soldier")
    .filter((u: any) => u.id && typeof u.position?.x === "number" && typeof u.position?.y === "number");

  const soldiers = Array.from({ length: instance.population.soldiers || 0 }, (_, i) => ({
    id: `soldier_${Date.now()}_${i}`,
    type: "soldier",
    position: { x: 47 + (i % 7), y: 55 + Math.floor(i / 7) },
    status: "idle",
  }));

  instance.units = [...others, ...soldiers];
}
