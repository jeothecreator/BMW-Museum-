import { at } from '../base';
import { BufferAttribute, BufferGeometry, Group, Mesh, Object3D, SRGBColorSpace, TextureLoader, type InterleavedBufferAttribute, type Texture } from 'three';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { acceleratedRaycast, MeshBVH } from 'three-mesh-bvh';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

Mesh.prototype.raycast = acceleratedRaycast;

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const cache = new Map<string, Promise<unknown>>();

function once<T>(key: string, fn: () => Promise<T>): Promise<T> {
  let p = cache.get(key) as Promise<T> | undefined;
  if (!p) {
    p = fn();
    p.catch(() => cache.delete(key));
    cache.set(key, p);
  }
  return p;
}

export interface CarAsset {
  scene: Object3D;
  info: { id: string; wheelbase: number; bounds: [number, number, number]; height: number; shadow: [number, number, number]; eye?: [number, number, number]; eye_r?: [number, number, number]; dash?: [number, number, number] };
  shadow: Texture;
}

/** Positions arrive as 16-bit integers with a scale on the node. Bring them back to metres so
    procedural surfaces keep their size, and share the result between copies of the car. */
function toMetres(root: Object3D) {
  root.updateMatrixWorld(true);
  const done = new Map<BufferGeometry, BufferGeometry>();
  root.traverse((o) => {
    const m = o as Mesh;
    if (!m.isMesh) return;
    const holder = m.parent && m.parent.name.endsWith('__mesh') && !m.name.endsWith('__mesh') ? m.parent : m;
    let g = done.get(m.geometry);
    if (!g) {
      const src = m.geometry.getAttribute('position') as BufferAttribute | InterleavedBufferAttribute;
      const out = new Float32Array(src.count * 3);
      const { position: t, scale: s } = holder;
      for (let i = 0; i < src.count; i++) {
        out[i * 3] = src.getX(i) * s.x + t.x;
        out[i * 3 + 1] = src.getY(i) * s.y + t.y;
        out[i * 3 + 2] = src.getZ(i) * s.z + t.z;
      }
      g = new BufferGeometry();
      for (const k of Object.keys(m.geometry.attributes)) if (k !== 'position') g.setAttribute(k, m.geometry.getAttribute(k));
      g.setAttribute('position', new BufferAttribute(out, 3));
      g.setIndex(m.geometry.getIndex());
      g.computeBoundingBox();
      g.computeBoundingSphere();
      const name = (m.material as { name: string }).name;
      if (name === 'screen' || name === 'screen_wide' || name === 'plate') planarUv(g);
      done.set(m.geometry, g);
    }
    m.geometry = g;
  });
  root.traverse((o) => {
    if (o.name.endsWith('__mesh')) {
      o.position.set(0, 0, 0);
      o.scale.set(1, 1, 1);
      o.updateMatrix();
    }
  });
}

/** Search trees for pointing at parts, built one mesh at a time after the car is on screen. */
export async function prepareRays(root: Object3D) {
  const list: BufferGeometry[] = [];
  root.traverse((o) => (o as Mesh).isMesh && !(o as Mesh).geometry.boundsTree && list.push((o as Mesh).geometry));
  for (const g of new Set(list)) {
    if (!g.boundsTree && g.index) g.boundsTree = new MeshBVH(g);
    await new Promise((r) => setTimeout(r));
  }
}

/** Flat text surfaces: read from whichever side of the car they face. */
function planarUv(g: BufferGeometry) {
  const p = g.getAttribute('position'), n = g.getAttribute('normal'), b = g.boundingBox!;
  const uv = new Float32Array(p.count * 2);
  const w = b.max.x - b.min.x || 1, h = b.max.y - b.min.y || 1;
  for (let i = 0; i < p.count; i++) {
    const u = (p.getX(i) - b.min.x) / w;
    uv[i * 2] = n.getZ(i) > 0 ? u : 1 - u;
    uv[i * 2 + 1] = (p.getY(i) - b.min.y) / h;
  }
  g.setAttribute('uv', new BufferAttribute(uv, 2));
}

const gltf = (url: string) => loader.loadAsync(url) as Promise<GLTF>;

export const texture = (url: string, srgb = false) =>
  once(`t:${url}`, async () => {
    const t = await new TextureLoader().loadAsync(url);
    if (srgb) t.colorSpace = SRGBColorSpace;
    return t;
  });

export const loadCar = (id: string): Promise<CarAsset> =>
  once(`car:${id}`, async () => {
    const [g, shadow] = await Promise.all([gltf(at(`/models/${id}.glb`)), texture(at(`/models/${id}.shadow.webp`))]);
    toMetres(g.scene);
    return { scene: g.scene, info: (g.asset as { extras?: CarAsset['info'] }).extras as CarAsset['info'], shadow };
  });

/** One wheel design, fetched when a car first wears it. */
export const loadRim = (style: string): Promise<Object3D> =>
  once(`rim:${style}`, async () => {
    const g = await gltf(at(`/models/rims/${style}.glb`));
    toMetres(g.scene);
    const n = g.scene.children[0];
    n.position.set(0, 0, 0);
    return n;
  });

export const loadLibrary = (kind: 'seats' | 'steering'): Promise<Record<string, Object3D>> =>
  once(`lib:${kind}`, async () => {
    const g = await gltf(at(`/models/${kind}.glb`));
    toMetres(g.scene);
    const out: Record<string, Object3D> = {};
    for (const n of [...g.scene.children]) {
      n.position.set(0, 0, 0);
      out[n.name] = n;
    }
    return out;
  });

export interface HallInfo {
  id: string;
  platforms: { x: number; y: number; r: number; h: number; turn: number }[];
  doors?: { x: number; y: number; face: [number, number]; w: number; h: number }[];
  radius?: number;
  box?: [number, number, number, number];
  height: number;
  scale_day: number;
  scale_night: number;
}
export interface HallAsset {
  scene: Group;
  info: HallInfo;
  day: Texture;
  night: Texture;
}
export const loadHall = (id: string): Promise<HallAsset> =>
  once(`hall:${id}`, async () => {
    const [g, info, day, night] = await Promise.all([
      gltf(at(`/halls/${id}.glb`)),
      fetch(at(`/halls/${id}.json`)).then((r) => r.json() as Promise<HallInfo>),
      texture(at(`/halls/${id}.day.webp`), true),
      texture(at(`/halls/${id}.night.webp`), true),
    ]);
    for (const t of [day, night]) {
      t.flipY = false;
      t.generateMipmaps = true;
      t.anisotropy = 4;
      t.channel = 0;
    }
    return { scene: g.scene, info, day, night };
  });
