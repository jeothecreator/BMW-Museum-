import { AdditiveBlending, BufferAttribute, BufferGeometry, CanvasTexture, CatmullRomCurve3, Color, DoubleSide, ExtrudeGeometry, Group, InstancedMesh, LatheGeometry, Material, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial, Object3D, Path, PlaneGeometry, Shape, SphereGeometry, TubeGeometry, Vector2, Vector3 } from 'three';
import type { Shot } from '../director';

export interface Label {
  id: string;
  title: string;
  text: string;
  at: () => Vector3;
}
export interface Rig {
  root: Group;
  update: (dt: number) => void;
  set: (k: string, v: number | string | boolean) => void;
  /** live figures for the panel */
  read: () => Record<string, string>;
  shot: Shot;
  labels: Label[];
  dispose: () => void;
}

const std = (color: string, metalness: number, roughness: number, o = {}) => new MeshStandardMaterial({ color, metalness, roughness, ...o });
export function materials() {
  return {
    steel: std('#c9ced3', 1, 0.24),
    forged: std('#8f969d', 1, 0.42),
    alu: std('#d3d7da', 0.85, 0.46),
    cast: std('#a9afb5', 0.7, 0.62),
    iron: std('#3a3f45', 0.8, 0.55),
    black: std('#1b1e22', 0.2, 0.5),
    rubber: std('#17191b', 0, 0.86),
    copper: std('#c9773d', 1, 0.3),
    brass: std('#c9a24b', 1, 0.3),
    blue: std('#0b6fc2', 0.3, 0.35),
    red: std('#b3261c', 0.3, 0.4),
    ghost: new MeshPhysicalMaterial({ color: '#c5d3de', metalness: 0, roughness: 0.12, transparent: true, opacity: 0.17, depthWrite: false, side: DoubleSide, envMapIntensity: 1.4 }),
  };
}
export type Mats = ReturnType<typeof materials>;

export const mesh = (g: BufferGeometry, m: Material, p?: [number, number, number], r?: [number, number, number]) => {
  const q = new Mesh(g, m);
  if (p) q.position.set(...p);
  if (r) q.rotation.set(...r);
  return q;
};
export const lathe = (pts: [number, number][], seg = 64) => new LatheGeometry(pts.map((p) => new Vector2(...p)), seg);
export const tube = (pts: [number, number, number][], r: number, seg = 48, closed = false) => new TubeGeometry(new CatmullRomCurve3(pts.map((p) => new Vector3(...p)), closed, 'catmullrom', 0.4), seg, r, 12, closed);
export const extrude = (s: Shape, depth: number, bevel = 0) => {
  const g = new ExtrudeGeometry(s, { depth: depth - 2 * bevel, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 28 });
  g.translate(0, 0, -(depth - 2 * bevel) / 2);
  return g;
};
/** Ring of given radii, standing in the XY plane. */
export const ring = (ro: number, ri: number, w: number, bevel = 0.004) => {
  const s = new Shape().absarc(0, 0, ro, 0, Math.PI * 2);
  s.holes.push(new Path().absarc(0, 0, ri, 0, Math.PI * 2, true));
  return extrude(s, w, bevel);
};

/** Spur gear with rounded trapezoid teeth. `inner` cuts the teeth into the inside of a ring. */
export function gear(z: number, mod: number, w: number, bore: number, inner = false) {
  const rp = (z * mod) / 2, add = mod * 0.95, ded = mod * 1.15;
  const s = new Shape(), path = inner ? new Path() : s;
  const tip = inner ? rp - add : rp + add, root = inner ? rp + ded : rp - ded, step = (Math.PI * 2) / z;
  const at = (r: number, a: number) => [r * Math.cos(a), r * Math.sin(a)] as const;
  for (let i = 0; i < z; i++) {
    const a = i * step;
    const pts = [at(root, a - step * 0.3), at(rp, a - step * 0.235), at(tip, a - step * 0.11), at(tip, a + step * 0.11), at(rp, a + step * 0.235), at(root, a + step * 0.3)];
    pts.forEach(([x, y], k) => (i === 0 && k === 0 ? path.moveTo(x, y) : path.lineTo(x, y)));
  }
  path.closePath();
  if (inner) {
    s.absarc(0, 0, bore, 0, Math.PI * 2);
    s.holes.push(path);
  } else if (bore) s.holes.push(new Path().absarc(0, 0, bore, 0, Math.PI * 2, true));
  return extrude(s, w, mod * 0.08);
}

/** Walled channel swept around an axis: `at(u)` gives the centre, the outward direction, the radius; the wall covers angles a0..a1. */
export function channel(at: (u: number) => { c: Vector3; out: Vector3; side: Vector3; r: number }, a0: number, a1: number, wall: number, nu = 72, nv = 26) {
  const pos: number[] = [], idx: number[] = [], M = (nv + 1) * 2, v = new Vector3();
  for (let i = 0; i <= nu; i++) {
    const q = at(i / nu);
    for (let k = 0; k < M; k++) {
      const outer = k <= nv, j = outer ? k : M - 1 - k, a = a0 + ((a1 - a0) * j) / nv, r = q.r - (outer ? 0 : wall);
      v.copy(q.c).addScaledVector(q.out, Math.cos(a) * r).addScaledVector(q.side, Math.sin(a) * r);
      pos.push(v.x, v.y, v.z);
    }
  }
  for (let i = 0; i < nu; i++) for (let k = 0; k < M; k++) {
    const a = i * M + k, b = i * M + ((k + 1) % M);
    idx.push(a, b, a + M, b, b + M, a + M);
  }
  for (const i of [0, nu]) for (let j = 0; j < nv; j++) {
    const b = i * M;
    idx.push(b + j, b + j + 1, b + M - 1 - j, b + j + 1, b + M - 2 - j, b + M - 1 - j);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

let soft: CanvasTexture | null = null;
/** Soft contact shadow for things that have no baked one. */
export function blob(w: number, d: number, k = 0.42) {
  if (!soft) {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const x = c.getContext('2d')!, g = x.createRadialGradient(64, 64, 6, 64, 64, 64);
    g.addColorStop(0, 'rgba(0,0,0,1)');
    g.addColorStop(0.45, 'rgba(0,0,0,.55)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g;
    x.fillRect(0, 0, 128, 128);
    soft = new CanvasTexture(c);
  }
  const m = mesh(new PlaneGeometry(w, d), new MeshBasicMaterial({ map: soft, transparent: true, opacity: k, depthWrite: false, toneMapped: false }), [0, 0.004, 0], [-Math.PI / 2, 0, 0]);
  m.renderOrder = -1;
  return m;
}

const one = new Object3D();
/** Beads that run along a curve: gas, current or torque on the move. */
export class Flow {
  mesh: InstancedMesh;
  private t = 0;
  /** share of beads shown, 0 to 1 */
  amount = 1;
  speed = 0.3;
  constructor(private curve: CatmullRomCurve3, private n: number, color: string, private size: number, glow = false) {
    const m = new MeshBasicMaterial({ color, transparent: true, opacity: glow ? 0.75 : 0.92, toneMapped: false, ...(glow ? { blending: AdditiveBlending, depthWrite: false } : {}) });
    this.mesh = new InstancedMesh(new SphereGeometry(1, 10, 8), m, n);
    this.mesh.frustumCulled = false;
  }
  color(c: string | Color) {
    (this.mesh.material as MeshBasicMaterial).color.set(c);
  }
  update(dt: number) {
    this.t = (this.t + dt * this.speed + 1) % 1;
    for (let i = 0; i < this.n; i++) {
      const u = (i / this.n + this.t) % 1, show = (i * 0.618034) % 1 < this.amount ? 1 : 0; // thin the beads out evenly
      this.curve.getPoint(u, one.position);
      one.scale.setScalar(this.size * show * Math.min(1, u * 12, (1 - u) * 12) + 1e-6);
      one.updateMatrix();
      this.mesh.setMatrixAt(i, one.matrix);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}
export const curve = (pts: [number, number, number][]) => new CatmullRomCurve3(pts.map((p) => new Vector3(...p)), false, 'catmullrom', 0.5);

export function free(root: Object3D) {
  const g = new Set<BufferGeometry>(), m = new Set<Material>();
  root.traverse((o) => {
    const q = o as Mesh;
    if (!q.isMesh) return;
    g.add(q.geometry);
    m.add(q.material as Material);
  });
  g.forEach((q) => q.dispose());
  m.forEach((q) => q.dispose());
  root.removeFromParent();
}
export const damp = (a: number, b: number, k: number, dt: number) => a + (b - a) * (1 - Math.exp(-k * dt));
