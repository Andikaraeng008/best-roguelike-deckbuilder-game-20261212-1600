// Mouse + keyboard input. Render returns hit regions each frame; the topmost
// (last drawn) region under the pointer wins.
import { VIEW } from './config.js';

export function toGameCoords(canvas, ev) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (ev.clientX - rect.left) / rect.width * VIEW.w,
    y: (ev.clientY - rect.top) / rect.height * VIEW.h,
  };
}
export function regionAt(regions, x, y) {
  for (let i = regions.length - 1; i >= 0; i--) {
    const r = regions[i];
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return r;
  }
  return null;
}
export function bindInput(canvas, handlers) {
  canvas.addEventListener('pointermove', (ev) => {
    const { x, y } = toGameCoords(canvas, ev);
    handlers.move(x, y);
  });
  canvas.addEventListener('pointerdown', (ev) => {
    const { x, y } = toGameCoords(canvas, ev);
    handlers.click(x, y);
  });
  window.addEventListener('keydown', (ev) => handlers.key(ev.key));
}
