import { Color, DoubleSide, FrontSide, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial, type IUniform, type Material, type MeshPhysicalMaterialParameters } from 'three';
import type { Finish, LeatherKind, TrimKind, WheelFinish } from '../data/types';

/* ------------------------------------------------------------------ shader pieces
   The cars carry no texture coordinates. Grain, weave, flake and stitching are computed
   from object-space position, and occlusion comes baked into the vertex colours. */
const VERT_HEAD = /* glsl */ `
attribute vec4 color;
varying vec3 vObj;
varying vec3 vObjN;
varying float vAo;
`;
const VERT_BODY = /* glsl */ `
vObj = position;
vObjN = normal;
vAo = color.r;
`;
const FRAG_HEAD = /* glsl */ `
varying vec3 vObj;
varying vec3 vObjN;
varying float vAo;
uniform float uAo;
float h13(vec3 p){ p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
vec3 h33(vec3 p){ p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }
float vn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  return mix(mix(mix(h13(i), h13(i+vec3(1,0,0)), f.x), mix(h13(i+vec3(0,1,0)), h13(i+vec3(1,1,0)), f.x), f.y),
             mix(mix(h13(i+vec3(0,0,1)), h13(i+vec3(1,0,1)), f.x), mix(h13(i+vec3(0,1,1)), h13(i+vec3(1,1,1)), f.x), f.y), f.z); }
vec3 bump(vec3 n, float h, float k){ vec3 dx = dFdx(-vViewPosition), dy = dFdy(-vViewPosition); vec3 r1 = cross(dy, n), r2 = cross(n, dx); float d = dot(dx, r1);
  vec3 g = sign(d) * (dFdx(h) * r1 + dFdy(h) * r2); return normalize(abs(d) * n - k * g + 1e-9); }
`;
const AO = /* glsl */ `
{
  float ao = mix(1., vAo, uAo);
  reflectedLight.indirectDiffuse *= ao;
  float so = computeSpecularOcclusion(saturate(dot(geometryNormal, geometryViewDir)), ao, material.roughness);
  reflectedLight.indirectSpecular *= so;
  reflectedLight.directDiffuse *= mix(1., ao, .5);
  #ifdef USE_CLEARCOAT
    clearcoatSpecularIndirect *= mix(1., so, .85);
  #endif
}
`;

type Surface = 'plain' | 'paint' | 'carbon' | 'leather' | 'suede' | 'cloth' | 'wood' | 'brushed' | 'carpet' | 'grille' | 'glass' | 'tyre';

const SURFACE: Record<Surface, { head?: string; color?: string; normal?: string; alpha?: string }> = {
  plain: {},
  paint: {
    head: 'uniform float uFlake; uniform vec3 uFlop; uniform float uFlopAmt;',
    normal: /* glsl */ `
      { vec3 q = vObj * 1150.; float fw = max(max(fwidth(q.x), fwidth(q.y)), fwidth(q.z)); float a = uFlake * clamp(1.6 - fw * .8, 0., 1.);
        if (a > .001) normal = normalize(normal + (h33(floor(q)) - .5) * a); }
      { float nv = saturate(dot(nonPerturbedNormal, normalize(vViewPosition))); diffuseColor.rgb = mix(diffuseColor.rgb, uFlop, uFlopAmt * pow(1. - nv, 2.2)); }`,
  },
  carbon: {
    // 2x2 twill, projected along the dominant axis
    head: `
      vec3 weave(vec2 p){ p *= 210.; vec2 c = floor(p); float m = mod(c.x + c.y, 4.); float warp = step(1.5, m); vec2 f = fract(p) - .5; float t = warp > .5 ? f.x : f.y;
        return vec3(warp, t, 1. - 1.7 * t * t); }`,
    color: /* glsl */ `
      vec3 an = abs(vObjN); vec2 wp = an.y > an.x && an.y > an.z ? vObj.xz : (an.x > an.z ? vObj.zy : vObj.xy);
      vec3 wv = weave(wp); float wf = clamp(1.5 - length(fwidth(wp)) * 260., 0., 1.);
      diffuseColor.rgb *= mix(.62, mix(.34, .92, wv.x) * wv.z, wf);`,
    normal: /* glsl */ `
      { vec3 t = normalize(cross(normal, vec3(.31, .93, .17))); vec3 b = cross(normal, t); normal = normalize(normal + (wv.x > .5 ? t : b) * wv.y * .55 * wf); }`,
  },
  leather: {
    normal: /* glsl */ `
      { vec3 q = vObj * 620.; float fw = length(fwidth(vObj)) * 620.; float a = clamp(1.2 - fw * .9, 0., 1.);
        if (a > 0.) normal = bump(normal, (vn(q) * .6 + vn(q * 2.1) * .4) * .00042, a); }`,
  },
  suede: {
    color: /* glsl */ `{ float n = vn(vObj * 900.) * .5 + vn(vObj * 60.) * .5; diffuseColor.rgb *= .82 + .36 * n; }`,
  },
  cloth: {
    head: 'uniform vec3 uCloth;',
    color: /* glsl */ `
      { vec3 an = abs(vObjN); vec2 p = (an.y > an.x && an.y > an.z ? vObj.xz : (an.x > an.z ? vObj.zy : vObj.xy)); vec2 k = p * 520.; float f = clamp(1.4 - length(fwidth(k)), 0., 1.);
        float th = mix(.86, .62 + .55 * abs(sin(k.x * 3.1416) * sin(k.y * 3.1416)), f); float st = smoothstep(.40, .46, abs(fract(p.x * 26.) - .5)); diffuseColor.rgb = mix(diffuseColor.rgb, uCloth, st * .8) * th; }`,
  },
  wood: {
    head: 'uniform vec3 uGrain;',
    color: /* glsl */ `
      { vec3 q = vObj * vec3(6., 34., 34.); float w = vn(q) * 1.6 + vn(q * 2.7) * .5; float r = fract((vObj.y * 22. + vObj.z * 9. + w * .55)); float g = smoothstep(0., .55, r) * (1. - smoothstep(.80, 1., r));
        float p = vn(vObj * vec3(40., 900., 900.)); diffuseColor.rgb = mix(uGrain, diffuseColor.rgb, .30 + .70 * g) * (.88 + .2 * p); }`,
  },
  brushed: {
    normal: /* glsl */ `{ float a = clamp(1.4 - length(fwidth(vObj)) * 900., 0., 1.); normal = bump(normal, vn(vObj * vec3(9., 1500., 1500.)) * .00016, a); }`,
  },
  carpet: { color: /* glsl */ `{ float f = clamp(1.4 - length(fwidth(vObj)) * 900., 0., 1.); diffuseColor.rgb *= mix(1., .55 + .9 * vn(vObj * 1100.), f); }` },
  grille: {
    color: /* glsl */ `
      { vec3 an = abs(vObjN); vec2 p = (an.x > an.z ? vObj.zy : vObj.xy) * 105.; p.x += .5 * step(1., mod(p.y, 2.)); float d = length(fract(p) - .5); float w = length(fwidth(p));
        diffuseColor.rgb *= mix(1., smoothstep(.30, .42, d), clamp(1.4 - w, 0., 1.)); }`,
  },
  glass: {
    alpha: /* glsl */ `{ vec3 sp = reflectedLight.directSpecular + reflectedLight.indirectSpecular; diffuseColor.a = clamp(diffuseColor.a + max(sp.r, max(sp.g, sp.b)), 0., 1.); }`,
  },
  tyre: {
    normal: /* glsl */ `{ float a = clamp(1.3 - length(fwidth(vObj)) * 500., 0., 1.); normal = bump(normal, vn(vObj * 500.) * .0003, a); }`,
  },
};

export interface CarMaterial extends MeshPhysicalMaterial {
  u: Record<string, IUniform>;
}

function make(kind: Surface, p: MeshPhysicalMaterialParameters, u: Record<string, unknown> = {}): CarMaterial {
  const m = new MeshPhysicalMaterial(p) as CarMaterial;
  m.u = { uAo: { value: 1 } };
  for (const k in u) m.u[k] = { value: u[k] };
  const s = SURFACE[kind];
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, m.u);
    sh.vertexShader = VERT_HEAD + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n${VERT_BODY}`);
    let f = sh.fragmentShader.replace('#include <common>', `#include <common>\n`).replace('void main() {', `${FRAG_HEAD}\n${s.head ?? ''}\nvoid main() {`);
    if (s.color) f = f.replace('#include <color_fragment>', `#include <color_fragment>\n${s.color}`);
    if (s.normal) f = f.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${s.normal}`);
    f = f.replace('#include <aomap_fragment>', AO);
    if (s.alpha) f = f.replace('#include <opaque_fragment>', `${s.alpha}\n#include <opaque_fragment>`);
    sh.fragmentShader = f;
  };
  m.customProgramCacheKey = () => `car-${kind}`;
  return m;
}

/* ------------------------------------------------------------------ paint */
const c = (hex: string) => new Color(hex);

export function applyPaint(m: CarMaterial, hex: string, finish: Finish) {
  const col = c(hex);
  const metal = finish === 'metallic' || finish === 'frozen';
  m.color.copy(col);
  m.metalness = metal ? 0.62 : finish === 'pearl' ? 0.25 : 0;
  m.roughness = { solid: 0.55, metallic: 0.36, pearl: 0.42, matte: 0.62, frozen: 0.44 }[finish];
  m.clearcoat = finish === 'matte' ? 0.35 : 1;
  m.clearcoatRoughness = { solid: 0.025, metallic: 0.025, pearl: 0.025, matte: 0.5, frozen: 0.42 }[finish];
  // under the lacquer the colour coat has no shine of its own; a second white reflection would bleach it
  m.specularIntensity = finish === 'solid' ? 0 : finish === 'pearl' ? 0.35 : 1;
  m.u.uFlake.value = { solid: 0, metallic: 0.22, pearl: 0.12, matte: 0, frozen: 0.16 }[finish];
  const hsl = { h: 0, s: 0, l: 0 };
  col.getHSL(hsl);
  if (!metal) m.color.multiplyScalar(1 - 0.22 * hsl.s);
  // metallic lacquers fall darker and richer at grazing angles; pearls lift slightly
  (m.u.uFlop.value as Color).setHSL(hsl.h + (finish === 'pearl' ? 0.03 : 0.008), Math.min(1, hsl.s * 1.1), finish === 'pearl' ? Math.min(1, hsl.l * 1.25 + 0.04) : hsl.l * 0.42);
  m.u.uFlopAmt.value = metal ? 0.85 : finish === 'pearl' ? 0.5 : 0;
}

const paint = (hex: string, finish: Finish) => {
  const m = make('paint', {}, { uFlake: 0, uFlop: new Color(), uFlopAmt: 0 });
  applyPaint(m, hex, finish);
  return m;
};
export const carbon = (matte = false) => make('carbon', { color: 0x2a2c2f, roughness: 0.38, metalness: 0.35, clearcoat: matte ? 0.25 : 1, clearcoatRoughness: matte ? 0.45 : 0.03 });
const gloss = (hex: number, r = 0.08) => make('plain', { color: hex, roughness: r, metalness: 0, specularIntensity: 0, clearcoat: 1, clearcoatRoughness: 0.03 });

/* ------------------------------------------------------------------ cabin */
export function leatherMaterial(kind: LeatherKind, hex: string, accent = '#8a8d92'): CarMaterial {
  if (kind === 'alcantara') return make('suede', { color: c(hex), roughness: 1, sheen: 0.5, sheenRoughness: 0.55, sheenColor: c(hex).lerp(new Color(1, 1, 1), 0.35) });
  if (kind === 'cloth') return make('cloth', { color: c(hex), roughness: 1, sheen: 0.25, sheenRoughness: 0.8, sheenColor: c(hex).lerp(new Color(1, 1, 1), 0.4) }, { uCloth: c(accent) });
  return make('leather', { color: c(hex), roughness: kind === 'merino' ? 0.52 : 0.44, metalness: 0, sheen: kind === 'merino' ? 0.12 : 0, sheenRoughness: 0.6, specularIntensity: 0.75 });
}

export function trimMaterial(kind: TrimKind): CarMaterial {
  switch (kind) {
    case 'carbon': return carbon();
    case 'piano': return gloss(0x08090a, 0.1);
    case 'aluminium': return make('brushed', { color: 0xb9bdc2, metalness: 1, roughness: 0.34 });
    case 'walnut': return make('wood', { color: 0x7a4a26, roughness: 0.45, clearcoat: 0.9, clearcoatRoughness: 0.06 }, { uGrain: c('#2b160a') });
    case 'maple': return make('wood', { color: 0xc99a63, roughness: 0.5, clearcoat: 0.8, clearcoatRoughness: 0.08 }, { uGrain: c('#8a5a2c') });
    case 'oak': return make('wood', { color: 0x8c7760, roughness: 0.75 }, { uGrain: c('#4a3b2d') });
    case 'body': return paint('#888888', 'solid');
  }
}

const RIM: Record<WheelFinish, () => CarMaterial> = {
  silver: () => make('plain', { color: 0xc4c8cd, metalness: 0.9, roughness: 0.3, clearcoat: 0.7, clearcoatRoughness: 0.08 }),
  polished: () => make('plain', { color: 0xf0f2f4, metalness: 1, roughness: 0.09 }),
  graphite: () => make('plain', { color: 0x4a4e54, metalness: 0.85, roughness: 0.34, clearcoat: 0.7, clearcoatRoughness: 0.08 }),
  black: () => make('plain', { color: 0x0c0d0f, metalness: 0.3, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.05 }),
  gold: () => make('plain', { color: 0xb98a3e, metalness: 0.95, roughness: 0.3, clearcoat: 0.6, clearcoatRoughness: 0.08 }),
  bronze: () => make('plain', { color: 0x7c5a3a, metalness: 0.9, roughness: 0.36, clearcoat: 0.5, clearcoatRoughness: 0.12 }),
  white: () => gloss(0xe9ebed, 0.3),
};
export const rimMaterial = (f: WheelFinish) => RIM[f]();

/* ------------------------------------------------------------------ everything else, keyed by the names in the models */
export const LIGHTS: Record<string, { on: string; power: number }> = {
  light_head: { on: '#f4f8ff', power: 9 },
  light_drl: { on: '#f1f6ff', power: 6 },
  light_fog: { on: '#fff6e0', power: 6 },
  light_tail: { on: '#ff1408', power: 3.4 },
  light_brake: { on: '#ff1a0a', power: 8 },
  light_ind: { on: '#ff8a00', power: 7 },
  light_rev: { on: '#ffffff', power: 5 },
};
const UNLIT: Record<string, number> = { light_head: 0xdfe4ea, light_drl: 0xe6e9ec, light_fog: 0xe2e2da, light_tail: 0x8e0a08, light_brake: 0x8e0a08, light_ind: 0xc96a10, light_rev: 0xe8e8e6 };

function glass(hex: number, a: number): CarMaterial {
  const m = make('glass', { color: hex, roughness: 0.0, metalness: 0, transparent: true, opacity: a, specularIntensity: 1, ior: 1.52, side: FrontSide });
  m.depthWrite = false;
  return m;
}

const BASE: Record<string, () => Material> = {
  paint_bay: () => paint('#888888', 'solid'),
  glass: () => glass(0x0b0d0f, 0.34),
  glass_in: () => glass(0x0b0d0f, 0.06),
  glass_dark: () => glass(0x040506, 0.8),
  lens_clear: () => glass(0xffffff, 0.05),
  lens_red: () => glass(0x9c0406, 0.72),
  lens_amber: () => glass(0xe07a10, 0.7),
  lens_smoke: () => glass(0x08090a, 0.38),
  chrome: () => make('plain', { color: 0xf3f4f5, metalness: 1, roughness: 0.045 }),
  satin: () => make('plain', { color: 0xb4b8bd, metalness: 1, roughness: 0.32 }),
  disc: () => make('plain', { color: 0x8d9094, metalness: 1, roughness: 0.34 }),
  trim_black: () => make('plain', { color: 0x101113, roughness: 0.55 }),
  gloss_black: () => gloss(0x050607),
  cladding: () => make('plain', { color: 0x222426, roughness: 0.7 }),
  grille: () => make('grille', { color: 0x1a1c1e, roughness: 0.55, metalness: 0.2 }),
  rubber: () => make('plain', { color: 0x0b0c0d, roughness: 0.75 }),
  tyre: () => make('tyre', { color: 0x141516, roughness: 0.86 }),
  frit: () => gloss(0x040405, 0.05),
  void: () => new MeshBasicMaterial({ color: 0x020202 }),
  underbody: () => make('plain', { color: 0x0d0e0f, roughness: 0.95 }),
  light_housing: () => make('plain', { color: 0xaeb3b9, metalness: 0.9, roughness: 0.22 }),
  carpet: () => make('carpet', { color: 0x16181a, roughness: 1 }),
  headliner: () => make('suede', { color: 0x8f9296, roughness: 1 }),
  stitch: () => make('plain', { color: 0x8a8d92, roughness: 0.8 }),
  dash: () => make('leather', { color: 0x17181a, roughness: 0.66 }),
  gauge: () => make('plain', { color: 0x08090a, roughness: 0.4 }),
  gauge_tick: () => new MeshBasicMaterial({ color: 0xe8ecef }),
  needle: () => new MeshBasicMaterial({ color: 0xff3b1f }),
  ambient: () => new MeshBasicMaterial({ color: 0x5aa8ff }),
  wood: () => make('wood', { color: 0x9a5f30, roughness: 0.4, clearcoat: 0.9, clearcoatRoughness: 0.08 }, { uGrain: c('#4a2510') }),
  strap: () => make('leather', { color: 0x5b3519, roughness: 0.55 }),
  engine: () => make('plain', { color: 0x9a9ea3, metalness: 0.85, roughness: 0.42 }),
  engine_cover: () => make('plain', { color: 0x1a1b1d, roughness: 0.42, metalness: 0.1 }),
  metal_dark: () => make('plain', { color: 0x43474c, metalness: 0.9, roughness: 0.42 }),
  coolant: () => make('plain', { color: 0xe4e6e4, roughness: 0.4 }),
  m_hv: () => make('plain', { color: 0xf06a00, roughness: 0.5 }),
  mirror_glass: () => make('plain', { color: 0xd7dde3, metalness: 1, roughness: 0.02 }),
  badge_blue: () => gloss(0x0a5fae, 0.3),
  badge_white: () => gloss(0xf2f3f4, 0.3),
  m_blue: () => gloss(0x3fa0dc, 0.3),
  m_navy: () => gloss(0x15206a, 0.3),
  m_red: () => gloss(0xd6141f, 0.3),
  i_blue: () => gloss(0x1477d4, 0.25),
  plate: () => new MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 }),
  screen: () => new MeshBasicMaterial({ color: 0xffffff }),
  screen_wide: () => new MeshBasicMaterial({ color: 0xffffff }),
};

export function baseMaterial(name: string): Material {
  if (name in LIGHTS) return make('plain', { color: UNLIT[name], roughness: 0.25, emissive: c(LIGHTS[name].on), emissiveIntensity: 0 });
  const f = BASE[name];
  if (f) return f();
  return make('plain', { color: 0x888888, roughness: 0.6 });
}
export const newPaint = paint;
export const xray = () => {
  const m = glass(0x9fb6c9, 0.05);
  m.side = DoubleSide;
  return m;
};
