import { Vector3 } from 'three';
import type { Hotspot } from '../data/cars';
import { carById } from '../data/cars';
import { reducedMotion, useStage } from '../state/stage';
import type { LightState } from '../data/types';
import type { Hinge } from './car';
import { director, type Shot } from './director';
import { world } from './world';

export type ViewId = 'portrait' | 'front' | 'side' | 'rear' | 'top' | 'wheel' | 'engine' | 'boot' | 'driver' | 'passenger';
type V3 = [number, number, number];

/** engine behind the seats */
export const REAR_ENGINE = new Set(['e25-turbo', 'e26-m1', 'i12-i8', 'i01-i3', 'isetta-250']);

const car = () => world.focused();
/** Sizes of the focused car in its own frame: +z forward, +x to its left, origin at the front axle. */
function box() {
  const c = car()!, [x0, x1, hw] = c.rig.info.bounds;
  return { front: -x0, rear: -x1, mid: -(x0 + x1) / 2, hw, h: c.rig.info.height, wb: c.rig.info.wheelbase, eye: c.rig.info.eye, eyeR: c.rig.info.eye_r, dash: c.rig.info.dash, id: c.id };
}
export const size = box;
const out = (v: V3) => world.fromCar(useStage.getState().focus, v)!;
const shot = (p: V3, t: V3, fov = 34): Shot => ({ p: out(p).toArray() as V3, t: out(t).toArray() as V3, fov });

export function spot(at: Hotspot['at'], seq = 0): V3 {
  const b = box();
  switch (at) {
    case 'engine': return REAR_ENGINE.has(b.id) ? [0, b.h * 0.62, -b.wb + (b.id === 'isetta-250' ? 0.1 : 0.25)] : [0, b.h * 0.56, 0.05];
    case 'grille': return [0, b.h * 0.4, b.front - 0.02];
    case 'headlight': return [b.hw * 0.72, b.h * 0.46, b.front - 0.18];
    case 'wheel': return [b.hw - 0.06, 0.34, 0];
    case 'door': return b.id === 'isetta-250' ? [0, b.h * 0.55, b.front - 0.05] : [b.hw - 0.02, b.h * 0.5, (b.eye?.[2] ?? b.mid) + 0.2];
    case 'roof': return [0, b.h + 0.02, (b.eye?.[2] ?? b.mid) - 0.35];
    case 'tail': return [b.hw * 0.62, b.h * 0.5, b.rear + 0.06];
    case 'cabin': return b.dash ? [b.dash[0], b.dash[1] + 0.05, b.dash[2]] : [0, b.h * 0.65, b.mid];
    case 'boot': return [0, b.h * 0.7, b.rear + 0.35];
    case 'flank': return [b.hw - 0.02, b.h * (0.42 + seq * 0.1), -0.62];
  }
}

export function view(id: ViewId): Shot {
  const b = box(), L = b.front - b.rear, k = L / 4.6, f = useStage.getState().focus;
  switch (id) {
    case 'portrait': return world.portrait(f, { dist: 5.2 + 1.5 * k });
    case 'front': return shot([0.35, 0.85, b.front + 4.9 * k], [0, b.h * 0.42, b.front - 1.2], 32);
    case 'side': return shot([6.9 * k, 0.95, b.mid], [0, b.h * 0.46, b.mid], 34);
    case 'rear': return shot([2.6, 1.35, b.rear - 4.3 * k], [0, b.h * 0.45, b.rear + 1.1], 32);
    case 'top': return shot([3.4 * k, 4.3, b.mid + 2.9 * k], [0, b.h * 0.3, b.mid], 38);
    case 'wheel': return shot([b.hw + 1.55, 0.62, 1.05], [b.hw - 0.15, 0.36, 0], 32);
    case 'engine': {
      const e = spot('engine'), r = REAR_ENGINE.has(b.id);
      return r ? shot([0.75, b.h + 0.75, e[2] - 1.9], [0, e[1] - 0.05, e[2]], 34) : shot([0.95, b.h + 0.42, b.front + 1.1], [0, e[1], e[2] + 0.05], 34);
    }
    case 'boot': return REAR_ENGINE.has(b.id) && b.id !== 'isetta-250' && b.id !== 'i01-i3' ? shot([0.9, b.h + 0.6, b.front + 1.5], [0, b.h * 0.45, b.front - 0.4], 34) : shot([0.7, b.h + 0.5, b.rear - 1.8], [0, b.h * 0.42, b.rear + 0.55], 34);
    case 'driver': case 'passenger': return shot(b.eye!, [b.eye![0], b.eye![1], b.eye![2] + 1]);
  }
}

const set = useStage.getState().set;
let flight = 0;

/** Move the camera to a named place, opening whatever has to be open to see it. */
export async function goTo(id: ViewId, dur = 1.7) {
  const c = car();
  if (!c) return;
  if (id === 'driver' || id === 'passenger') return sitDown(id);
  const me = ++flight;
  if (director.inside) await standUp();
  if (me !== flight) return;
  if (id === 'engine') openPart(REAR_ENGINE.has(c.id) ? 'trunk' : 'hood', 1);
  if (id === 'boot') openPart(REAR_ENGINE.has(c.id) && c.id !== 'i01-i3' && c.id !== 'isetta-250' ? 'hood' : 'trunk', 1);
  await director.fly(view(id), dur);
}

const doorFor = (who: 'driver' | 'passenger') => (car()?.id === 'isetta-250' ? 'front_door' : who === 'driver' ? 'door_FL' : 'door_FR');

async function sitDown(who: 'driver' | 'passenger') {
  const b = box();
  if (!b.eye || !b.eyeR) return;
  const me = ++flight, s = who === 'driver' ? 1 : -1, eye = who === 'driver' ? b.eye : b.eyeR, door = doorFor(who);
  const seat = out(eye), ahead = out([eye[0] * 0.8, eye[1] - 0.13, eye[2] + 1.2]);
  const inside: Shot = { p: seat.toArray() as V3, t: ahead.toArray() as V3, fov: 64 };
  if (director.inside) {
    director.stand();
    await director.fly(inside, 0.9, { free: false, flat: true });
  } else {
    const was = useStage.getState().open[door] ?? 0;
    openPart(door, 1);
    const wait: Shot = b.id === 'isetta-250' ? shot([0.5, 1.35, b.front + 1.9], [0, 0.95, b.front - 0.8], 44) : shot([s * (b.hw + 1.25), eye[1] + 0.22, eye[2] + 0.35], [eye[0] * 0.6, eye[1] - 0.2, eye[2] + 0.55], 44);
    await director.fly(wait, 1.5, { free: false });
    if (me !== flight) return;
    await director.fly(inside, 1.3, { free: false, flat: true });
    if (me !== flight) return;
    if (!was) openPart(door, 0);
  }
  if (me !== flight) return;
  director.sit(who, seat, ahead);
  set({ view: who });
}

/** Get out through the door on this side and look back at the car. */
export async function standUp() {
  const who = director.inside;
  if (!who) return;
  const me = ++flight, b = box(), s = who === 'driver' ? 1 : -1, door = doorFor(who);
  const was = useStage.getState().open[door] ?? 0;
  openPart(door, 1);
  set({ view: 'orbit' });
  director.stand();
  if (!reducedMotion()) await new Promise((r) => setTimeout(r, 450));
  if (me !== flight) return;
  const w: Shot = b.id === 'isetta-250' ? shot([0.6, 1.3, b.front + 2.4], [0, 0.8, 0], 40) : shot([s * (b.hw + 1.5), 1.45, b.eye![2] + 0.5], [0, b.h * 0.55, b.eye![2] + 0.1], 40);
  await director.fly(w, 1.2, { free: false, flat: true });
  if (!was) openPart(door, 0);
}
export async function leaveSeat() {
  await standUp();
  await director.fly(view('portrait'), 1.3);
}

/** Drop everything at once, for a page change. */
export function reset(o: { lights?: Partial<LightState> } = {}) {
  flight++;
  if (director.inside) director.stand();
  director.inside = null;
  director.spin = 0;
  set({ open: {}, view: 'orbit', driving: false, autorotate: false, steer: 0, hotspots: false, lights: { drl: false, head: false, tail: false, brake: false, hazard: false, fog: false, ...o.lights } });
}

/* ------------------------------------------------------------------ parts */
export function openPart(name: string, v: number) {
  const s = useStage.getState();
  s.set({ open: { ...s.open, [name]: v } });
}
export const togglePart = (name: string) => openPart(name, useStage.getState().open[name] ? 0 : 1);

const SIDE: Record<string, string> = { door_FL: 'Driver’s door', door_FR: 'Passenger door', door_RL: 'Rear left door', door_RR: 'Rear right door', front_door: 'Front door', hood: 'Bonnet', trunk: 'Boot', mirror_L: 'Left mirror', mirror_R: 'Right mirror' };
export const partLabel = (id: string, h: Hinge) => carById(id)?.labels?.[h.name] ?? SIDE[h.name] ?? h.name;
export const isMirror = (h: Hinge) => h.kind === 'mirror';

/** Glide to a hotspot, opening the part it talks about. */
export async function inspect(h: Hotspot, i = 0) {
  const c = car();
  if (!c) return;
  const b = box(), t = spot(h.at, i), me = ++flight;
  if (director.inside) await standUp();
  if (me !== flight) return;
  if (h.at === 'engine') openPart(REAR_ENGINE.has(c.id) ? 'trunk' : 'hood', 1);
  if (h.at === 'boot') openPart('trunk', 1);
  if (h.at === 'door' || h.at === 'cabin') openPart(c.id === 'isetta-250' ? 'front_door' : 'door_FL', 1);
  if (h.at === 'headlight') useStage.getState().set({ lights: { ...useStage.getState().lights, head: true } });
  const S: Record<Hotspot['at'], () => Shot> = {
    engine: () => view('engine'),
    boot: () => shot([1.5, b.h + 0.7, b.rear - 2.1], [0, b.h * 0.6, b.rear + 0.5]),
    grille: () => shot([0.95, b.h * 0.62, b.front + 2.3], t),
    headlight: () => shot([1.3, b.h * 0.6, b.front + 1.9], t),
    wheel: () => shot([b.hw + 1.9, 0.6, 1.25], [t[0] - 0.1, t[1], t[2]]),
    door: () => (c.id === 'isetta-250' ? shot([1.7, 1.45, b.front + 2.5], t) : shot([b.hw + 2.9, 1.35, t[2] + 1.9], t)),
    roof: () => shot([2.1, b.h + 1.35, t[2] + 2.4], t),
    tail: () => shot([1.9, b.h * 0.85, b.rear - 2.1], t),
    cabin: () => (c.id === 'isetta-250' ? shot([0.75, 1.4, b.front + 1.5], [0, 0.8, 0]) : shot([b.hw + 0.75, b.h * 0.98, (b.eye?.[2] ?? -1.6) - 0.15], [t[0] - 0.1, t[1] - 0.05, t[2]], 46)),
    flank: () => shot([b.hw + 2.8, 1.05, 0.9], [t[0] - 0.2, t[1], t[2] - 0.2]),
  };
  await director.fly(S[h.at](), 1.6);
}

const v = new Vector3();
/** Screen position of a point on the focused car, and whether it faces the camera. */
export function project(at: V3, w: number, h: number): { x: number; y: number; on: boolean } | null {
  const cam = director.camera, c = car();
  if (!cam || !c) return null;
  v.copy(world.fromCar(c.index, at)!).project(cam);
  return { x: ((v.x + 1) / 2) * w, y: ((1 - v.y) / 2) * h, on: v.z < 1 && Math.abs(v.x) < 1.02 && Math.abs(v.y) < 1.02 };
}
