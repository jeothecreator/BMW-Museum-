import { AdditiveBlending, CanvasTexture, Group, Mesh, Object3D, Sprite, SpriteMaterial, SpotLight, Vector3 } from 'three';
import type { CarRig } from './car';

let halo: CanvasTexture | null = null;
function haloTexture() {
  if (halo) return halo;
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d')!;
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.08, 'rgba(255,255,255,.75)');
  g.addColorStop(0.25, 'rgba(255,255,255,.2)');
  g.addColorStop(0.6, 'rgba(255,255,255,.04)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 128, 128);
  halo = new CanvasTexture(c);
  return halo;
}
const HUE: Record<string, [string, number]> = { light_head: ['#dfe9ff', 1.1], light_drl: ['#dfe9ff', 0.55], light_fog: ['#fff0cf', 0.5], light_tail: ['#ff2a12', 0.6], light_brake: ['#ff2a12', 0.8], light_ind: ['#ff9a1c', 0.7] };

interface Glow {
  s: Sprite;
  dir: number;
  name: string;
  k: number;
}

/** The two real headlamp beams. They belong to whichever car is being looked at. */
export class HeadBeams {
  private l = [0, 1].map(() => new SpotLight(0xf1f5ff, 0, 16, 0.5, 0.85, 1.6));
  private t = [new Object3D(), new Object3D()];
  constructor(private scene: Object3D) {
    this.l.forEach((l, i) => {
      l.target = this.t[i];
      scene.add(l, this.t[i]);
    });
  }
  update(b: Beams | undefined, rig: CarRig | undefined) {
    const e = (rig?.mats.get('light_head') as { emissiveIntensity?: number } | undefined)?.emissiveIntensity ?? 0;
    this.l.forEach((l, i) => {
      l.intensity = e * 7;
      if (!b || !rig || !e) return;
      const h = b.heads[i];
      rig.root.localToWorld(l.position.set(h.x, h.y, h.z + 0.12));
      rig.root.localToWorld(this.t[i].position.set(h.x * 1.15, -0.35, h.z + 5.5));
      this.t[i].updateMatrixWorld();
    });
  }
  dispose() {
    this.l.forEach((l, i) => {
      l.dispose();
      this.scene.remove(l, this.t[i]);
    });
  }
}

/** Halos over lit lamps. */
export class Beams {
  root = new Group();
  private glows: Glow[] = [];
  heads: Vector3[];
  private v = new Vector3();
  constructor(private rig: CarRig) {
    const seen: { p: Vector3; name: string; dir: number; w: number }[] = [];
    rig.body.updateWorldMatrix(true, true);
    const inv = rig.root.matrixWorld.clone().invert();
    rig.body.traverse((o) => {
      const m = o as Mesh;
      const n = m.isMesh ? (m.userData.finish as string) : '';
      if (!(n in HUE)) return;
      // one lamp mesh covers both sides: split it down the middle
      const g = m.geometry.getAttribute('position');
      for (const side of [-1, 1]) {
        const lo = new Vector3(9, 9, 9), hi = new Vector3(-9, -9, -9);
        let c = 0;
        for (let i = 0; i < g.count; i++) {
          this.v.fromBufferAttribute(g, i).applyMatrix4(m.matrixWorld).applyMatrix4(inv);
          if (Math.sign(this.v.x) !== side) continue;
          lo.min(this.v);
          hi.max(this.v);
          c++;
        }
        if (c > 6) seen.push({ p: lo.clone().add(hi).multiplyScalar(0.5), name: n, dir: Math.sign(lo.z + hi.z), w: hi.x - lo.x });
      }
    });
    for (const q of seen) {
      const s = new Sprite(new SpriteMaterial({ map: haloTexture(), color: HUE[q.name][0], blending: AdditiveBlending, transparent: true, opacity: 0, depthWrite: false, depthTest: true, toneMapped: false }));
      s.position.copy(q.p);
      s.position.z += q.dir * 0.1;
      s.scale.setScalar(HUE[q.name][1]);
      s.renderOrder = 8;
      s.visible = false;
      this.root.add(s);
      this.glows.push({ s, dir: q.dir, name: q.name, k: 0 });
    }
    const heads = seen.filter((q) => q.name === 'light_head');
    this.heads = [-1, 1].map((side) => heads.find((q) => Math.sign(q.p.x) === side)?.p ?? new Vector3(side * 0.6, 0.65, 1.6));
    rig.root.add(this.root);
  }
  update(camera: Vector3) {
    const L = this.rig.lights;
    this.rig.root.worldToLocal(this.v.copy(camera));
    for (const g of this.glows) {
      const m = this.rig.mats.get(g.name) as { emissiveIntensity?: number } | undefined;
      const e = m?.emissiveIntensity ?? 0;
      if (e < 0.02) {
        g.s.visible = false;
        continue;
      }
      g.s.visible = true;
      const dx = this.v.x - g.s.position.x, dy = this.v.y - g.s.position.y, dz = this.v.z - g.s.position.z;
      const face = Math.max(0, (dz * g.dir) / Math.hypot(dx, dy, dz));
      const mat = g.s.material;
      mat.opacity = Math.min(1, face ** 2.2 * Math.min(1, e / 7) * (g.name === 'light_tail' && L.brake ? 1 : 0.75));
    }
  }
  dispose() {
    for (const g of this.glows) g.s.material.dispose();
    this.root.removeFromParent();
  }
}
