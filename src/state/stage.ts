import { create } from 'zustand';
import { LIGHTS_OFF, type CarConfig, type LightState } from '../data/types';
import { stockConfig } from '../data/cars';

export type SceneKind = 'none' | 'atrium' | 'hall' | 'studio' | 'lab';
export type Quality = 'high' | 'medium' | 'low';
export type View = 'orbit' | 'driver' | 'passenger';

const params = new URLSearchParams(typeof location === 'undefined' ? '' : location.search);

function guessQuality(): Quality {
  const q = params.get('quality');
  if (q === 'low' || q === 'medium' || q === 'high') return q;
  const saved = read<Quality>('quality');
  if (saved) return saved;
  const mobile = matchMedia('(pointer: coarse)').matches;
  const cores = navigator.hardwareConcurrency ?? 4;
  if (mobile) return cores >= 6 ? 'medium' : 'low';
  return cores >= 6 ? 'high' : 'medium';
}
function read<T>(k: string): T | null {
  try {
    const v = localStorage.getItem(`museum.${k}`);
    return v ? (JSON.parse(v) as T) : null;
  } catch {
    return null;
  }
}
export function save(k: string, v: unknown) {
  try {
    localStorage.setItem(`museum.${k}`, JSON.stringify(v));
  } catch {
    /* private browsing: settings last for the visit only */
  }
}

interface Stage {
  scene: SceneKind;
  /** goes up each time a page asks for a scene, even the same one again */
  visit: number;
  /** hall id while `scene` is hall */
  hall: string;
  /** position of the vehicle being looked at */
  focus: number;
  studio: string;
  /** set once the camera has finished walking in */
  arrived: boolean;
  ready: boolean;
  /** the page has scrolled over the canvas, so it can rest */
  covered: boolean;
  /** goes up whenever a car has been put on its plinth */
  placed: number;
  loaded: number;
  total: number;
  /** why the room cannot be shown */
  error: 'webgl' | 'lost' | 'load' | null;
  night: Record<string, boolean>;
  quality: Quality;
  view: View;
  open: Record<string, number>;
  lights: LightState;
  autorotate: boolean;
  driving: boolean;
  steer: number;
  configs: Record<string, CarConfig>;
  hotspots: boolean;
  set: (p: Partial<Stage>) => void;
  enter: (scene: SceneKind, p?: Partial<Pick<Stage, 'hall' | 'studio' | 'focus'>>) => void;
  toggleNight: (room: string) => void;
  config: (car: string) => CarConfig;
  configure: (car: string, p: Partial<CarConfig>) => void;
  resetConfig: (car: string) => void;
}

export const useStage = create<Stage>((set, get) => ({
  scene: 'none',
  visit: 0,
  hall: 'origins',
  focus: 0,
  studio: 'g82-m4',
  arrived: false,
  ready: false,
  covered: false,
  placed: 0,
  loaded: 0,
  total: 0,
  error: null,
  night: read<Record<string, boolean>>('night') ?? {},
  quality: guessQuality(),
  view: 'orbit',
  open: {},
  lights: { ...LIGHTS_OFF },
  autorotate: false,
  driving: false,
  steer: 0,
  configs: read<Record<string, CarConfig>>('configs') ?? {},
  hotspots: false,
  set: (p) => set(p),
  enter: (scene, p) => set({ scene, visit: get().visit + 1, focus: 0, ...p, ready: false, arrived: false, covered: false, error: null }),
  toggleNight: (room) => {
    const night = { ...get().night, [room]: !get().night[room] };
    save('night', night);
    set({ night });
  },
  config: (car) => get().configs[car] ?? stockConfig(car),
  configure: (car, p) => {
    const configs = { ...get().configs, [car]: { ...get().config(car), ...p } };
    save('configs', configs);
    set({ configs });
  },
  resetConfig: (car) => {
    const configs = { ...get().configs };
    delete configs[car];
    save('configs', configs);
    set({ configs });
  },
}));

export const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
/** `?still` freezes ambient motion so screenshots are repeatable */
export const still = params.has('still');
