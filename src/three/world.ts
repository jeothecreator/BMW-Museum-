import { at } from '../base';
import gsap from 'gsap';
import { Group, Mesh, PerspectiveCamera, Raycaster, Scene, Sphere, Vector2, Vector3, type DataTexture, type Object3D, type WebGLRenderer } from 'three';
import { carById, stockConfig } from '../data/cars';
import { hallById } from '../data/halls';
import type { CarConfig } from '../data/types';
import { reducedMotion, still, useStage, type Quality, type SceneKind } from '../state/stage';
import { loadHall, prepareRays, type HallAsset } from './assets';
import { Beams, HeadBeams } from './beams';
import { CarRig, type Hinge } from './car';
import { director, type Shot } from './director';
import { loadPano } from './env';
import { EnvBlend, PlinthMirror, RoomRig, setLayer } from './room';

export interface Placed {
  id: string;
  rig: CarRig;
  beams: Beams;
  index: number;
}
export interface SceneSpec {
  kind: SceneKind;
  room: string;
  /** key under which day or night is remembered */
  key: string;
  cars: { id: string; config?: Partial<CarConfig>; custom?: boolean }[];
}

/** Everything that lives in the canvas. React tells it which scene to show; it does the rest itself. */
class World {
  scene: Scene | null = null;
  gl: WebGLRenderer | null = null;
  room: RoomRig | null = null;
  asset: HallAsset | null = null;
  cars: Placed[] = [];
  extra = new Group();
  spec: SceneSpec | null = null;
  /** every car of the scene has arrived */
  private whole = false;
  private env: EnvBlend | null = null;
  private carEnv: EnvBlend | null = null;
  private mirror: PlinthMirror | null = null;
  private heads: HeadBeams | null = null;
  private pano: { day: DataTexture; night: DataTexture } | null = null;
  private mix = { v: 0 };
  private envAt = -1;
  private token = 0;
  private stale: ((dt: number) => void)[] = [];
  quality: Quality = 'high';
  time = 0;

  private waiting: (() => void)[] = [];
  /** Pages may ask for a scene before the canvas has been set up. */
  private canvas() {
    return this.scene ? Promise.resolve() : new Promise<void>((r) => this.waiting.push(r));
  }
  attach(gl: WebGLRenderer, scene: Scene) {
    this.gl = gl;
    this.scene = scene;
    this.waiting.splice(0).forEach((f) => f());
    scene.environmentIntensity = 0.8;
    this.env = new EnvBlend(gl);
    this.carEnv = new EnvBlend(gl, true);
    this.setQuality(useStage.getState().quality);
    scene.add(this.extra);
    const un = useStage.subscribe((s, p) => {
      if (s.night !== p.night && this.spec) this.fade(!!s.night[this.spec.key]);
      if (s.focus !== p.focus) this.subject();
      if (s.open !== p.open || s.focus !== p.focus) this.syncHinges();
      if (s.lights !== p.lights || s.focus !== p.focus) this.syncLights();
      if (s.configs !== p.configs) this.syncConfig();
      if (s.steer !== p.steer) this.focused()?.rig.setSteer(s.steer);
      if (s.driving !== p.driving) this.drive(s.driving);
      if (s.quality !== p.quality) this.setQuality(s.quality);
    });
    return () => {
      un();
      this.clear();
      this.env?.dispose();
      this.carEnv?.dispose();
      this.mirror?.dispose();
      this.heads?.dispose();
      this.gl = null;
    };
  }

  setQuality(q: Quality) {
    this.quality = q;
    this.mirror?.dispose();
    this.mirror = q === 'low' ? null : new PlinthMirror(q === 'high' ? 1024 : 512);
    if (!this.mirror && this.room) this.room.u.uMirrorOn.value = 0;
    this.heads?.dispose();
    this.heads = q === 'low' ? null : new HeadBeams(this.scene!);
  }

  focused(): Placed | undefined {
    const f = useStage.getState().focus;
    return this.cars.find((c) => c.index === f);
  }

  /** Load a scene behind the curtain and swap it in once it can be drawn. */
  async show(spec: SceneSpec) {
    const st = useStage.getState();
    // the same place again: everything is still standing
    if (this.whole && this.spec && JSON.stringify(this.spec) === JSON.stringify(spec)) {
      this.token++;
      this.syncConfig();
      this.subject();
      return void st.set({ ready: true, placed: st.placed + 1 });
    }
    const token = ++this.token;
    const first = spec.cars[Math.min(st.focus, Math.max(0, spec.cars.length - 1))];
    const jobs = 4 + (first ? 1 : 0);
    let n = 0;
    const tick = <T,>(p: Promise<T>) => p.then((v) => (token === this.token && st.set({ loaded: ++n }), v));
    st.set({ ready: false, arrived: false, loaded: 0, total: jobs, error: null });
    try {
      const [asset, day, night] = await Promise.all([tick(loadHall(spec.room)), tick(loadPano(at(`/halls/${spec.room}.day.env.webp`))), tick(loadPano(at(`/halls/${spec.room}.night.env.webp`)))]);
      if (token !== this.token) return;
      const lead = first ? await tick(this.rig(first)) : null;
      await this.canvas();
      if (token !== this.token) return void lead?.dispose();
      const scene = this.scene!, gl = this.gl!;
      this.clear();
      this.whole = false;
      this.spec = spec;
      this.asset = asset;
      this.pano = { day, night };
      this.room = new RoomRig(asset, hallById(st.hall)?.nightGain ?? 0.5, hallById(st.hall)?.dayGain ?? (spec.room === 'atrium' || spec.room === 'studio' ? 1.75 : undefined));
      scene.add(this.room.root);
      const dark = !!useStage.getState().night[spec.key];
      this.mix.v = dark ? 1 : 0;
      this.applyMix(true);
      director.setRoom(asset.info);
      if (lead) this.place(lead, spec, spec.cars.indexOf(first));
      await gl.compileAsync(scene, director.camera as PerspectiveCamera);
      if (token !== this.token) return;
      useStage.getState().set({ ready: true, loaded: jobs });
      // the other cars of the hall arrive while the visitor looks at the first
      for (const [i, c] of spec.cars.entries()) {
        if (c === first) continue;
        const rig = await this.rig(c);
        if (token !== this.token) return void rig.dispose();
        this.place(rig, spec, i);
        await new Promise((r) => setTimeout(r, 60));
      }
      this.whole = true;
    } catch (e) {
      if (token === this.token) useStage.getState().set({ error: 'load' });
      console.error(e);
    }
  }

  /** The configuration a car of the scene wears. */
  private look(c: SceneSpec['cars'][number]) {
    return c.custom ? useStage.getState().config(c.id) : { ...stockConfig(c.id), ...c.config };
  }
  private rig(c: SceneSpec['cars'][number]) {
    return CarRig.create(c.id, carById(c.id)?.short ?? '', this.look(c).rim);
  }

  private place(rig: CarRig, spec: SceneSpec, i: number) {
    const c = spec.cars[i], pf = this.asset!.info.platforms[i];
    rig.root.position.set(pf.x, pf.h, -pf.y);
    rig.root.rotation.y = pf.turn;
    rig.apply(this.look(c), false);
    this.scene!.add(rig.root);
    const beams = new Beams(rig);
    setLayer(rig.body, true);
    this.cars.push({ id: c.id, rig, beams, index: i });
    this.syncHinges(0);
    this.syncLights();
    this.subject();
    setTimeout(() => void prepareRays(rig.body), 400);
    useStage.getState().set({ placed: useStage.getState().placed + 1 });
  }
  /** Tell the director how big the car is, so the camera never ends up in the bodywork. */
  private subject() {
    const c = this.focused();
    if (!c) return void (director.subject = null);
    const [x0, x1, hw] = c.rig.info.bounds, len = x1 - x0;
    const z = c.rig.info.wheelbase / 2 - (x0 + x1) / 2;
    c.rig.root.updateWorldMatrix(true, false);
    const m = c.rig.root.localToWorld(new Vector3(0, c.rig.info.height / 2, z));
    director.subject = { x: m.x, y: m.y, z: m.z, hx: hw, hy: c.rig.info.height / 2, hz: len / 2, yaw: c.rig.root.rotation.y };
  }

  /** The moving part under a point of the screen, given in -1..1. */
  private ray = new Raycaster();
  pick(x: number, y: number): { car: Placed; part: Hinge | null } | null {
    const cam = director.camera;
    if (!cam) return null;
    this.ray.setFromCamera(new Vector2(x, y), cam);
    this.ray.firstHitOnly = true;
    let best: { car: Placed; o: Object3D; d: number } | null = null;
    for (const c of this.cars) {
      const [x0, x1, hw] = c.rig.info.bounds;
      // most rays miss every car, so try a loose ball first
      const mid = c.rig.body.localToWorld(new Vector3(0, c.rig.info.height / 2, -(x0 + x1) / 2));
      if (!this.ray.ray.intersectsSphere(new Sphere(mid, Math.hypot((x1 - x0) / 2 + 0.9, hw)))) continue;
      const hit = this.ray.intersectObject(c.rig.body, true).find((h) => shown(h.object) && (h.object as Mesh).userData.finish);
      if (hit && (!best || hit.distance < best.d)) best = { car: c, o: hit.object, d: hit.distance };
    }
    if (!best) return null;
    for (let o: Object3D | null = best.o; o; o = o.parent) {
      const part = best.car.rig.hinges.find((q) => q.node === o);
      if (part) return { car: best.car, part };
    }
    return { car: best.car, part: null };
  }

  private syncConfig() {
    const st = useStage.getState();
    this.spec?.cars.forEach((c, i) => {
      if (c.custom) this.cars.find((q) => q.index === i)?.rig.apply(st.config(c.id));
    });
  }
  private syncHinges(dur?: number) {
    const st = useStage.getState();
    for (const c of this.cars) for (const h of c.rig.hinges) {
      const want = c.index === st.focus ? (st.open[h.name] ?? 0) : 0;
      if ((h as { to?: number }).to !== want) {
        (h as { to?: number }).to = want;
        c.rig.setHinge(h.name, want, dur);
      }
    }
  }
  private syncLights() {
    const st = useStage.getState();
    for (const c of this.cars) c.rig.setLights(c.index === st.focus ? st.lights : { drl: false, head: false, tail: false, brake: false, hazard: false, fog: false });
  }
  private drive(on: boolean) {
    const f = this.focused();
    if (f) gsap.to(f.rig.spin, { v: on ? 5.5 : 0, duration: on ? 2.2 : 1.6, ease: 'power2.inOut', overwrite: true });
  }

  fade(night: boolean) {
    gsap.to(this.mix, { v: night ? 1 : 0, duration: reducedMotion() ? 0 : 1.8, ease: 'sine.inOut', overwrite: true });
  }
  private applyMix(force = false) {
    if (!this.room || !this.pano || !this.scene) return;
    const v = this.mix.v;
    this.room.setMix(v);
    const step = Math.round(v * 14) / 14;
    if (force || step !== this.envAt) {
      this.envAt = step;
      this.room.setEnv(this.env!.update(this.pano.day, this.pano.night, step, this.room.nightGain));
      this.scene.environment = this.carEnv!.update(this.pano.day, this.pano.night, step, this.room.nightGain);
    }
  }

  frame(dt: number, camera: PerspectiveCamera) {
    this.time += dt;
    const gl = this.gl, scene = this.scene;
    if (!gl || !scene) return;
    director.update(dt);
    if (this.room && this.room.u.uMix.value !== this.mix.v) this.applyMix();
    for (const c of this.cars) {
      c.rig.tick(dt);
      c.beams.update(camera.position);
    }
    const f = this.focused();
    this.heads?.update(f?.beams, f?.rig);
    for (const q of this.stale) q(dt);
    if (this.mirror && this.room && this.cars.length) this.mirror.render(gl, scene, camera, this.asset!.info.platforms[0].h, this.room.u);
    gl.render(scene, camera);
  }
  onFrame(f: (dt: number) => void) {
    this.stale.push(f);
    return () => void (this.stale = this.stale.filter((q) => q !== f));
  }

  clear() {
    for (const c of this.cars) {
      c.beams.dispose();
      c.rig.dispose();
    }
    this.cars = [];
    director.subject = null;
    this.room?.dispose();
    this.room = null;
  }

  /* ---------------------------------------------------------------- standpoints */
  entry(): Shot {
    const v = (this.asset!.info as unknown as { view: [number[], number[]] }).view;
    return { p: [v[0][0], v[0][2], -v[0][1]], t: [v[1][0], v[1][2], -v[1][1]], fov: 46 };
  }

  /** Front three-quarter view of plinth `i`, from whichever side has more room. */
  portrait(i: number, o: { dist?: number; yaw?: number; h?: number; ty?: number } = {}): Shot {
    const info = this.asset!.info, pf = info.platforms[i];
    const want = o.dist ?? 6.6;
    const free = (a: number) => {
      const dx = Math.sin(a), dz = Math.cos(a), x = pf.x, z = -pf.y;
      if (info.box) {
        const [x0, x1, y0, y1] = info.box;
        return Math.min(dx > 0 ? (x1 - x) / dx : dx < 0 ? (x0 - x) / dx : 99, dz > 0 ? (-y0 - z) / dz : dz < 0 ? (-y1 - z) / dz : 99);
      }
      const R = info.radius ?? 12, B = x * dx + z * dz, C = x * x + z * z - R * R;
      return -B + Math.sqrt(Math.max(B * B - C, 0));
    };
    let best = pf.turn + 0.6, score = -1;
    for (const y of o.yaw !== undefined ? [o.yaw] : [0.62, -0.62, 0.45, -0.45, 0.85, -0.85]) {
      const s = Math.min(free(pf.turn + y) * 0.92, want) + (Math.abs(Math.abs(y) - 0.62) < 0.01 ? 0.3 : 0);
      if (s > score) (score = s), (best = pf.turn + y);
    }
    const d = Math.min(free(best) * 0.92, want), y = o.h ?? 1.25, ty = pf.h + (o.ty ?? 0.62);
    const r = Math.sqrt(Math.max(d * d - (y + pf.h - ty) ** 2, 1));
    return { p: [pf.x + Math.sin(best) * r, pf.h + y, -pf.y + Math.cos(best) * r], t: [pf.x, ty, -pf.y], fov: 34 };
  }

  /** Turn a point given in car coordinates into the room's. */
  fromCar(i: number, v: [number, number, number]): Vector3 | null {
    const c = this.cars.find((q) => q.index === i);
    if (!c) return null;
    c.rig.root.updateWorldMatrix(true, true);
    return c.rig.body.localToWorld(new Vector3(...v));
  }
}
const shown = (o: Object3D | null) => {
  for (; o; o = o.parent) if (!o.visible) return false;
  return true;
};
export const world = new World();
if (import.meta.env.DEV || still) (window as unknown as { __world: World; __director: typeof director; __stage: typeof useStage }).__world = world;
if (import.meta.env.DEV || still) Object.assign(window, { __director: director, __stage: useStage });
