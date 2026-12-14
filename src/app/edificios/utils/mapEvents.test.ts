// @vitest-environment jsdom
import { expect, it } from 'vitest';
import { isMapEvent } from './mapEvents';

function eventFrom(element: HTMLElement) {
  let captured: Event | undefined;
  window.addEventListener('click', (event) => { captured = event; }, { once: true });
  element.click();
  return isMapEvent(captured!, document.querySelector('canvas'));
}

it('solo acepta eventos que nacen en el mapa, no en un panel encima', () => {
  document.body.innerHTML = '<canvas></canvas><div><button>Panel</button></div>';
  expect(eventFrom(document.querySelector('canvas')!)).toBe(true);
  expect(eventFrom(document.querySelector('button')!)).toBe(false);
});

it('sin mapa no acepta ninguno', () => {
  expect(isMapEvent(new Event('click'), null)).toBe(false);
});
