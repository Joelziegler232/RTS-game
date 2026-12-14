const CLOSE_VIEW = { cols: 30, rows: 20 };

/** Casillas visibles: los alrededores del centro, sin salirse del mapa, o el mapa completo. */
export function villageView(mapCols: number, mapRows: number, center: { x: number; y: number }, whole: boolean) {
  const cols = whole ? mapCols : Math.min(CLOSE_VIEW.cols, mapCols);
  const rows = whole ? mapRows : Math.min(CLOSE_VIEW.rows, mapRows);
  const clamp = (value: number, max: number) => Math.max(0, Math.min(value, max));
  return {
    x: clamp(center.x - Math.floor(cols / 2), mapCols - cols),
    y: clamp(center.y - Math.floor(rows / 2), mapRows - rows),
    cols,
    rows,
  };
}
