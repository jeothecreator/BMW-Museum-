import gsap from 'gsap';
import type { NavigateFunction } from 'react-router-dom';
import { reducedMotion, useStage } from '../state/stage';

let el: HTMLElement | null = null;
let nav: NavigateFunction | null = null;
let busy = false;
let lastPath = '';

export const mountVeil = (e: HTMLElement | null) => void (el = e);
export const mountNavigate = (n: NavigateFunction) => void (nav = n);
export const traveling = () => busy;

const frame = () => new Promise<void>((r) => requestAnimationFrame(() => r()));
const fade = (to: number, d: number) => (el ? gsap.to(el, { autoAlpha: to, duration: reducedMotion() ? 0.01 : d, ease: to ? 'power2.in' : 'power2.out', overwrite: true }).then(() => undefined) : Promise.resolve());

/** Wait until the page behind the curtain can be shown. */
async function settled() {
  await frame();
  await frame();
  const s = useStage.getState();
  if (s.scene === 'none' || s.ready || s.error) return;
  const slow = setTimeout(() => el?.setAttribute('data-slow', 'true'), 320);
  await new Promise<void>((done) => {
    const un = useStage.subscribe((q) => {
      if (q.ready || q.error || q.scene === 'none') {
        un();
        done();
      }
    });
  });
  clearTimeout(slow);
  await frame();
  await frame();
}

async function lift() {
  await settled();
  await fade(0, 0.75);
  el?.setAttribute('data-slow', 'false');
  busy = false;
}

/** Leave this place and arrive at another. `before` runs while the curtain falls, e.g. a camera move. */
export async function travel(to: string, before?: () => Promise<unknown> | void) {
  if (busy || !nav) return;
  if (to === location.pathname + location.search) return;
  busy = true;
  const move = before?.();
  // let the walk begin before the light takes over
  if (move && !reducedMotion()) await new Promise((r) => setTimeout(r, 700));
  await fade(1, move ? 0.7 : 0.32);
  await move;
  nav(to);
  window.scrollTo(0, 0);
  lastPath = to.split(/[?#]/)[0];
  void lift();
}

/** Change the address without the curtain, when the room stays the same. */
export function slip(to: string) {
  if (!nav) return;
  lastPath = to.split(/[?#]/)[0];
  nav(to, { preventScrollReset: true });
}

/** Back button, typed address, first visit. */
export function arrived(path: string) {
  if (path === lastPath) return;
  lastPath = path;
  if (busy) return;
  busy = true;
  gsap.set(el, { autoAlpha: 1 });
  void lift();
}
