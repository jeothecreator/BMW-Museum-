import { here } from '../base';
import gsap from 'gsap';
import type { NavigateFunction } from 'react-router-dom';
import { reducedMotion, useStage } from '../state/stage';

let el: HTMLElement | null = null;
let nav: NavigateFunction | null = null;
/** the curtain is falling; a second click now only changes where it opens */
let falling = false;
let want = '';
/** each new journey makes earlier ones stale */
let trip = 0;
/** the last scene the curtain opened on */
let seen = 0;
let lastPath = '';

export const mountVeil = (e: HTMLElement | null) => void (el = e);
export const mountNavigate = (n: NavigateFunction) => void (nav = n);

const frame = () => new Promise<void>((r) => requestAnimationFrame(() => r()));
const fade = (to: number, d: number) => (el ? gsap.to(el, { autoAlpha: to, duration: reducedMotion() ? 0.01 : d, ease: to ? 'power2.in' : 'power2.out', overwrite: true }).then(() => undefined) : Promise.resolve());

/** Wait until the page behind the curtain has mounted and its room can be shown. */
async function settled(visit: number) {
  const until = performance.now() + 6000;
  const slow = setTimeout(() => el?.setAttribute('data-slow', 'true'), 320);
  // every page announces its scene once it is there, also after its code had to be fetched
  while (useStage.getState().visit === visit && performance.now() < until) await frame();
  await frame();
  const s = useStage.getState();
  if (s.scene !== 'none' && !s.ready && !s.error)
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

async function lift(visit: number) {
  const me = ++trip;
  await settled(visit);
  if (me !== trip) return;
  seen = useStage.getState().visit;
  await fade(0, 0.75);
  if (me === trip) el?.setAttribute('data-slow', 'false');
}

/** Leave this place and arrive at another. `before` runs while the curtain falls, e.g. a camera move. */
export async function travel(to: string, before?: () => Promise<unknown> | void) {
  if (!nav) return;
  want = to;
  if (falling || to === here()) return;
  falling = true;
  trip++;
  const move = before?.();
  // let the walk begin before the light takes over
  if (move && !reducedMotion()) await new Promise((r) => setTimeout(r, 700));
  await fade(1, move ? 0.7 : 0.32);
  await move;
  falling = false;
  const visit = useStage.getState().visit;
  lastPath = want.split(/[?#]/)[0];
  nav(want);
  window.scrollTo(0, 0);
  void lift(visit);
}

/** Change the address without the curtain, when the room stays the same. */
export function slip(to: string) {
  if (!nav) return;
  lastPath = to.split(/[?#]/)[0];
  nav(to, { preventScrollReset: true });
}

/** Back button, typed address, first visit. */
export function arrived(path: string) {
  if (path === lastPath || falling) return;
  lastPath = path;
  gsap.set(el, { autoAlpha: 1 });
  // the page may have announced itself already, so compare with the scene shown before
  void lift(seen);
}
