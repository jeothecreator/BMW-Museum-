import { LIGHTS_OFF, type LightState } from '../data/types';
import { Color, Group, Matrix4, Mesh, MeshBasicMaterial, Object3D, PlaneGeometry, Quaternion, Vector3, type Material, type MeshStandardMaterial } from 'three';
import gsap from 'gsap';
import type { CarConfig } from '../data/types';
import { loadCar, loadLibrary, loadRim, type CarAsset } from './assets';
import { applyPaint, baseMaterial, carbon, leatherMaterial, LIGHTS, newPaint, rimMaterial, trimMaterial, type CarMaterial } from './materials';
import { infotainment, panoramic, plate } from './screens';

export type PartKind = 'door' | 'hood' | 'trunk' | 'mirror';
export interface Hinge {
  name: string;
  kind: PartKind;
  node: Object3D;
  axis: Vector3;
  angle: number;
  value: number;
}

type Extras = { kind?: string; axis?: number[]; angle?: number; style?: string; side?: string; axle?: string; radius?: number; width?: number; rim?: number; tilt?: number; scale?: number; group?: string; label?: string; stock?: boolean };
const ex = (o: Object3D) => o.userData as Extras;
const INTERIOR = new Set(['leather', 'leather2', 'leather_wheel', 'stitch', 'dash', 'dash_trim', 'carpet', 'headliner', 'screen', 'screen_wide', 'gauge', 'gauge_tick', 'needle', 'ambient', 'wood', 'satin']);

/** One car on display: geometry shared with other copies, materials and moving parts of its own. */
export class CarRig {
  root = new Group();
  body: Object3D;
  hinges: Hinge[] = [];
  options: { name: string; group: string; label: string; stock: boolean; node: Object3D }[] = [];
  info: CarAsset['info'];
  mats = new Map<string, Material>();
  lights: LightState = { ...LIGHTS_OFF };
  wheels: Object3D[] = [];
  private hubs: { node: Object3D; front: boolean }[] = [];
  private steer: Object3D | null = null;
  private rims: { anchor: Object3D; holder: Group | null }[] = [];
  private seats: { anchor: Object3D; holder: Group | null }[] = [];
  private steering: { anchor: Object3D; holder: Group | null } | null = null;
  private key = { rim: '', seat: '', wheel: '', leather: '', trim: '', rimFinish: '', plate: '' };
  private blink: gsap.core.Tween | null = null;
  shadowMat: MeshBasicMaterial;
  spin = { v: 0 };

  private constructor(asset: CarAsset, private lib: { rims: Record<string, Object3D | undefined>; seats: Record<string, Object3D>; steering: Record<string, Object3D> }, public title: string) {
    this.info = asset.info;
    this.body = asset.scene.clone(true);
    this.root.add(this.body);
    this.dress(this.body);
    this.body.traverse((o) => {
      const e = ex(o);
      switch (e.kind) {
        case 'door': case 'hood': case 'trunk': case 'mirror':
          this.hinges.push({ name: o.name, kind: e.kind, node: o, axis: new Vector3(...(e.axis as [number, number, number])).normalize(), angle: (e.angle! * Math.PI) / 180, value: 0 });
          break;
        case 'wheel': this.wheels.push(o); this.rims.push({ anchor: o, holder: null }); break;
        case 'hub': this.hubs.push({ node: o, front: e.axle === 'F' }); break;
        case 'seat': this.seats.push({ anchor: o, holder: null }); break;
        case 'steering': this.steering = { anchor: o, holder: null }; break;
        case 'option': this.options.push({ name: o.name, group: e.group!, label: e.label!, stock: !!e.stock, node: o }); break;
      }
    });
    const [x0, x1, hw] = this.info.shadow;
    this.shadowMat = new MeshBasicMaterial({ color: 0x000000, alphaMap: asset.shadow, transparent: true, opacity: 0.82, depthWrite: false, toneMapped: false });
    // image rows run nose to tail, so the plane is turned to match: +z forward, +x to the car's left
    const sh = new Mesh(new PlaneGeometry(2 * hw, x1 - x0), this.shadowMat);
    sh.rotation.x = -Math.PI / 2;
    sh.rotation.z = Math.PI;
    sh.position.set(0, 0.0035, -(x0 + x1) / 2);
    sh.renderOrder = -1;
    this.root.add(sh);
    // stand the car on its middle rather than its front axle
    this.root.userData.offset = this.info.wheelbase / 2;
    for (const c of this.root.children) c.position.z += this.info.wheelbase / 2;
  }

  static async create(id: string, title: string, rim: string) {
    const [asset, wheel, seats, steering] = await Promise.all([loadCar(id), loadRim(rim), loadLibrary('seats'), loadLibrary('steering')]);
    return new CarRig(asset, { rims: { [rim]: wheel }, seats, steering }, title);
  }

  /** Swap the exporter's placeholder materials for the real ones, one instance per name. */
  private dress(o: Object3D) {
    o.traverse((q) => {
      const m = q as Mesh;
      if (!m.isMesh) return;
      const src = m.userData.finish ?? (m.material as Material).name;
      m.userData.finish = src;
      let n = src as string;
      if (n === 'paint') for (let p: Object3D | null = m; p; p = p.parent) if (p.name === 'hood') n = 'paint_hood';
      m.material = this.mat(n);
      if (n === 'glass' || n.startsWith('lens') || n === 'glass_dark') m.renderOrder = n.startsWith('lens') ? 3 : 4;
      if (n === 'glass_in') m.renderOrder = 2;
    });
  }

  mat(n: string): Material {
    let m = this.mats.get(n);
    if (!m) {
      if (n === 'paint' || n === 'paint_hood' || n === 'paint_mirror' || n === 'paint_roof' || n === 'dash_paint') m = newPaint('#888888', 'solid');
      else if (n === 'carbon') m = carbon();
      else if (n === 'rim') m = rimMaterial('silver');
      else if (n === 'caliper') m = newPaint('#7c8187', 'solid');
      else if (n === 'dash_trim') m = trimMaterial('aluminium');
      else if (n === 'leather' || n === 'leather2' || n === 'leather_wheel') m = leatherMaterial('nappa', '#1a1b1d');
      else m = baseMaterial(n);
      m.name = n;
      this.mats.set(n, m);
      if (n === 'screen') (m as MeshBasicMaterial).map = infotainment(this.title, '#4aa3ff', this.wideScreen());
      if (n === 'screen_wide') (m as MeshBasicMaterial).map = panoramic(this.title);
      if (n === 'plate') (m as MeshStandardMaterial).map = plate(this.title);
    }
    return m;
  }
  private wideScreen() {
    let wide = true;
    this.body.traverse((o) => {
      const m = o as Mesh;
      if (m.isMesh && (m.userData.finish ?? (m.material as Material).name) === 'screen') {
        const b = m.geometry.boundingBox!;
        wide = (b.max.x - b.min.x) / (b.max.y - b.min.y) > 2.6;
      }
    });
    return wide;
  }

  private replace(n: string, m: Material) {
    const old = this.mats.get(n);
    m.name = n;
    this.mats.set(n, m);
    this.body.traverse((o) => {
      const q = o as Mesh;
      if (q.isMesh && q.material === old) q.material = m;
    });
    old?.dispose();
  }

  private fitRims(style: string, animate: boolean) {
    for (const r of this.rims) {
      const e = ex(r.anchor);
      if (r.holder) r.anchor.remove(r.holder);
      const h = new Group();
      h.add(this.lib.rims[style]!.clone(true));
      h.scale.set((e.side === 'R' ? 1 : -1) * e.width!, e.rim!, e.rim!);
      r.anchor.add(h);
      r.holder = h;
      this.dress(h);
      if (animate) gsap.from(h.scale, { x: h.scale.x * 0.2, y: 0.01, z: 0.01, duration: 0.6, ease: 'power3.out' });
    }
  }

  /* ---------------------------------------------------------------- configuration */
  apply(c: CarConfig, animate = true) {
    const dur = animate ? 0.7 : 0;
    this.tweenPaint('paint', c.paint.hex, c.paint.finish, dur);
    this.tweenPaint('dash_paint', c.paint.hex, c.paint.finish === 'matte' || c.paint.finish === 'frozen' ? 'metallic' : c.paint.finish, dur);
    this.tweenPaint('paint_bay', c.paint.hex, 'solid', dur);
    this.skin('paint_hood', c.hood === 'carbon' ? 'carbon' : 'paint', c, dur);
    this.skin('paint_roof', c.roof === 'carbon' ? 'carbon' : c.roof === 'black' ? 'black' : 'paint', c, dur);
    this.skin('paint_mirror', c.mirrors === 'carbon' ? 'carbon' : c.mirrors === 'black' ? 'black' : 'paint', c, dur);

    const chrome = this.mats.get('chrome') as CarMaterial | undefined;
    if (chrome) {
      const dark = c.brightwork === 'black';
      gsap.to(chrome.color, { ...rgb(dark ? '#17181a' : '#f3f4f5'), duration: dur });
      gsap.to(chrome, { roughness: dark ? 0.16 : 0.045, metalness: dark ? 0.6 : 1, duration: dur });
    }
    const gl = this.mats.get('glass') as CarMaterial | undefined;
    if (gl) gsap.to(gl, { opacity: c.glass === 'privacy' ? 0.8 : 0.34, duration: dur });

    if (this.key.rim !== c.rim) {
      this.key.rim = c.rim;
      if (this.lib.rims[c.rim]) this.fitRims(c.rim, animate);
      else
        void loadRim(c.rim).then((o) => {
          this.lib.rims[c.rim] = o;
          if (this.key.rim === c.rim) this.fitRims(c.rim, animate);
        });
    }
    if (this.key.rimFinish !== c.rimFinish) {
      this.key.rimFinish = c.rimFinish;
      this.replace('rim', rimMaterial(c.rimFinish));
    }
    this.tweenPaint('caliper', c.caliper, 'solid', dur);

    if (this.key.seat !== c.seat && this.seats.length) {
      this.key.seat = c.seat;
      for (const s of this.seats) {
        if (s.holder) s.anchor.remove(s.holder);
        const h = new Group();
        h.add(this.lib.seats[c.seat].clone(true));
        h.scale.y = ex(s.anchor).scale ?? 1;
        s.anchor.add(h);
        s.holder = h;
        this.dress(h);
      }
    }
    if (this.steering && this.key.wheel !== c.steering) {
      this.key.wheel = c.steering;
      const st = this.steering;
      if (st.holder) st.anchor.remove(st.holder);
      const tilt = new Group(), turn = new Group();
      tilt.rotation.x = ex(st.anchor).tilt ?? 0.4;
      turn.add(this.lib.steering[c.steering].clone(true));
      tilt.add(turn);
      st.anchor.add(tilt);
      st.holder = tilt;
      this.steer = turn;
      this.dress(tilt);
    }
    const lk = [c.leather, c.leatherColor, c.leatherColor2, c.stitch].join();
    if (this.key.leather !== lk) {
      this.key.leather = lk;
      this.replace('leather', leatherMaterial(c.leather, c.leatherColor, c.leatherColor2));
      this.replace('leather2', leatherMaterial(c.leather === 'cloth' ? 'cloth' : c.leather, c.leatherColor2, c.leatherColor));
      this.replace('leather_wheel', leatherMaterial(c.leather === 'alcantara' ? 'alcantara' : 'nappa', '#141517'));
      (this.mats.get('stitch') as CarMaterial | undefined)?.color.set(c.stitch);
      (this.mats.get('strap') as CarMaterial | undefined)?.color.set('#5b3519');
    }
    (this.mats.get('dash') as CarMaterial | undefined)?.color.set(c.dash);
    if (this.key.trim !== c.trim) {
      this.key.trim = c.trim;
      this.replace('dash_trim', trimMaterial(c.trim));
    }
    if (c.trim === 'body') applyPaint(this.mats.get('dash_trim') as CarMaterial, c.paint.hex, c.paint.finish);
    const amb = this.mats.get('ambient') as MeshBasicMaterial | undefined;
    if (amb) amb.color.set(c.ambient).multiplyScalar(1.6);

    for (const o of this.options) {
      const on = o.group === 'splitter' ? c.splitter : o.group === 'skirts' ? c.skirts : o.group === 'diffuser' ? c.diffuser : c.spoiler === o.name.replace(/^opt_(trunk_)?/, '');
      if (on === o.node.visible && o.node.userData.set) continue;
      o.node.userData.set = true;
      if (!animate) {
        o.node.visible = on;
        o.node.scale.setScalar(1);
      } else if (on) {
        o.node.visible = true;
        gsap.fromTo(o.node.position, { y: o.node.position.y + (o.group === 'spoiler' ? 0.25 : -0.12) }, { y: o.node.position.y, duration: 0.7, ease: 'power3.out' });
      } else o.node.visible = false;
    }
  }

  private skin(name: string, kind: 'paint' | 'carbon' | 'black', c: CarConfig, dur: number) {
    const cur = this.mats.get(name);
    if (!cur) return;
    const was = cur.userData.skin ?? 'paint';
    if ((kind === 'carbon') !== (was === 'carbon')) this.replace(name, kind === 'carbon' ? carbon() : newPaint(c.paint.hex, c.paint.finish));
    this.mats.get(name)!.userData.skin = kind;
    if (kind === 'paint') this.tweenPaint(name, c.paint.hex, c.paint.finish, dur);
    if (kind === 'black') this.tweenPaint(name, '#08090a', 'solid', dur);
  }

  private tweenPaint(name: string, hex: string, finish: CarConfig['paint']['finish'], dur: number) {
    const m = this.mats.get(name) as CarMaterial | undefined;
    if (!m) return;
    if (m.userData.hex === hex && m.userData.finish === finish) return;
    m.userData.hex = hex;
    m.userData.finish = finish;
    const from = m.color.clone();
    applyPaint(m, hex, finish);
    if (!dur) return;
    const to = m.color.clone();
    m.color.copy(from);
    gsap.to(m.color, { r: to.r, g: to.g, b: to.b, duration: dur, ease: 'power2.inOut', overwrite: true });
  }

  /* ---------------------------------------------------------------- moving parts */
  setHinge(name: string, v: number, dur = 1.5) {
    const h = this.hinges.find((q) => q.name === name);
    if (!h) return;
    gsap.to(h, {
      value: v,
      duration: dur * (h.kind === 'mirror' ? 0.6 : 1),
      ease: v > h.value ? 'power2.inOut' : 'power3.inOut',
      overwrite: true,
      onUpdate: () => void h.node.quaternion.setFromAxisAngle(h.axis, h.angle * h.value),
    });
  }
  setAll(kind: PartKind | 'all', v: number, stagger = 0.12) {
    this.hinges.filter((h) => (kind === 'all' ? h.kind !== 'mirror' : h.kind === kind)).forEach((h, i) => gsap.delayedCall(i * stagger, () => this.setHinge(h.name, v)));
  }
  setSteer(a: number) {
    for (const h of this.hubs) if (h.front) gsap.to(h.node.rotation, { y: a * 0.55, duration: 0.5, overwrite: true });
    if (this.steer) gsap.to(this.steer.rotation, { z: a * 2.6, duration: 0.5, overwrite: true });
  }
  tick(dt: number) {
    if (Math.abs(this.spin.v) > 0.001) for (const w of this.wheels) w.rotateX((this.spin.v * dt) / (ex(w).radius ?? 0.33));
  }

  setLights(s: LightState, dur = 0.35) {
    this.lights = { ...s };
    const set = (n: string, on: boolean, k = 1) => {
      const m = this.mats.get(n) as CarMaterial | undefined;
      if (m) gsap.to(m, { emissiveIntensity: on ? LIGHTS[n].power * k : 0, duration: dur, overwrite: true });
    };
    set('light_drl', s.drl || s.head);
    set('light_head', s.head);
    set('light_fog', s.fog);
    set('light_tail', s.tail || s.head || s.brake, s.brake ? 2.6 : 1);
    set('light_brake', s.brake);
    set('light_rev', false);
    this.blink?.kill();
    const ind = this.mats.get('light_ind') as CarMaterial | undefined;
    if (ind) {
      if (s.hazard) this.blink = gsap.fromTo(ind, { emissiveIntensity: 0 }, { emissiveIntensity: LIGHTS.light_ind.power, duration: 0.12, repeat: -1, repeatDelay: 0.32, yoyo: true });
      else ind.emissiveIntensity = 0;
    }
  }

  /** World position of a light or part, used to place beams and hotspots. */
  locate(name: string, out = new Vector3()): Vector3 | null {
    let hit: Mesh | null = null;
    this.body.traverse((o) => {
      const m = o as Mesh;
      if (!hit && m.isMesh && ((m.userData.finish as string) === name || o.name === name)) hit = m;
    });
    const n = hit ?? this.body.getObjectByName(name);
    if (!n) return null;
    n.updateWorldMatrix(true, false);
    const g = (n as Mesh).geometry;
    if (g) return g.boundingBox!.getCenter(out).applyMatrix4(n.matrixWorld);
    return n.getWorldPosition(out);
  }

  setInteriorVisible(v: boolean) {
    this.body.traverse((o) => {
      const m = o as Mesh;
      if (m.isMesh && INTERIOR.has(m.userData.finish as string)) m.visible = v;
    });
  }

  dispose() {
    this.blink?.kill();
    for (const h of this.hinges) gsap.killTweensOf(h);
    for (const m of this.mats.values()) {
      gsap.killTweensOf(m);
      const map = (m as MeshBasicMaterial).map;
      map?.dispose();
      m.dispose();
    }
    this.shadowMat.dispose();
    this.root.removeFromParent();
  }
}

const rgb = (hex: string) => {
  const q = new Color(hex);
  return { r: q.r, g: q.g, b: q.b };
};
export const _m4 = new Matrix4();
export const _q = new Quaternion();
