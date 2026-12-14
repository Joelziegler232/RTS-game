/** Los eventos se escuchan en window; solo cuentan los que nacen en el mapa. */
export function isMapEvent(event: Event, canvas: HTMLElement | null): boolean {
  return canvas !== null && event.target === canvas;
}
