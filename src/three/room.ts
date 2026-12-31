import {
  Color, Group, HalfFloatType, LinearFilter, LinearMipmapLinearFilter, Matrix4, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial, OrthographicCamera, PerspectiveCamera, Plane, PlaneGeometry, PMREMGenerator,
  RGBAFormat, Scene, ShaderMaterial, Vector3, Vector4, WebGLRenderTarget, type DataTexture, type Object3D, type WebGLRenderer, type Texture,
} from 'three';
import type { HallAsset, HallInfo } from './assets';

/** Layer that is mirrored in the plinths. Cars are put on it as well as on layer 0. */
export const MIRROR = 2;

/** Linear albedo and roughness; the albedos are the ones the light bake used. */
const SURF: Record<string, { c: [number, number, number]; rough: number }> = {
  floor: { c: [0.62, 0.625, 0.635], rough: 0.2 },
  platform: { c: [0.6, 0.605, 0.615], rough: 0.1 },
  plaster: { c: [0.83, 0.83, 0.83], rough: 0.92 },
  ceiling: { c: [0.86, 0.86, 0.86], rough: 0.95 },
  graphite: { c: [0.06, 0.065, 0.07], rough: 0.42 },
  stone: { c: [0.52, 0.53, 0.54], rough: 0.6 },
  blue: { c: [0.0, 0.1, 0.36], rough: 0.35 },
  navy: { c: [0.02, 0.03, 0.12], rough: 0.35 },
  red: { c: [0.55, 0.01, 0.02], rough: 0.35 },
  water: { c: [0.1, 0.13, 0.15], rough: 0.08 },
};
/** radiance of luminous surfaces by day and by night, matching the bake */
const GLOW: Record<string, [number, number]> = { sky: [3.2, 0.05], portal: [3.0, 1.9], glow_night: [0.75, 3.6], glow: [3.0, 3.0], dusk: [1.7, 0.1] };

export interface RoomUniforms {
  uMix: { value: number };
  uDay: { value: number };
  uNightK: { value: number };
  uNight: { value: Texture };
  uProbe: { value: Vector3 };
  uBoxA: { value: Vector3 };
  uBoxB: { value: Vector3 };
  uRad: { value: number };
  uMirror: { value: Texture | null };
  uMirrorM: { value: Matrix4 };
  uMirrorOn: { value: number };
}

export class RoomRig {
  root = new Group();
  info: HallInfo;
  u: RoomUniforms;
  private glows: { m: MeshBasicMaterial; k: [number, number]; cool: boolean }[] = [];
  private mats: (MeshStandardMaterial | MeshBasicMaterial)[] = [];
  portals: Mesh[] = [];

  constructor(asset: HallAsset, public nightGain = 1, dayGain = 1.4) {
    this.info = asset.info;
    const b = asset.info.box, r = asset.info.radius;
    const p = asset.info.platforms[0];
    this.u = {
      uMix: { value: 0 },
      uDay: { value: asset.info.scale_day * Math.PI * dayGain },
      uNightK: { value: asset.info.scale_night * Math.PI * nightGain },
      uNight: { value: asset.night },
      uProbe: { value: new Vector3(p.x, 1.15, -p.y) },
      uBoxA: { value: b ? new Vector3(b[0], 0, -b[3]) : new Vector3(-99, 0, -99) },
      uBoxB: { value: b ? new Vector3(b[1], asset.info.height, -b[2]) : new Vector3(99, asset.info.height, 99) },
      uRad: { value: r ?? 0 },
      uMirror: { value: null },
      uMirrorM: { value: new Matrix4() },
      uMirrorOn: { value: 0 },
    };
    const scene = asset.scene.clone(true);
    const made = new Map<string, MeshStandardMaterial | MeshBasicMaterial>();
    scene.traverse((o) => {
      const m = o as Mesh;
      if (!m.isMesh) return;
      const name = (m.name.endsWith('__mesh') ? m.name : (m.parent?.name ?? m.name)).replace(/__mesh$/, '');
      let mat = made.get(name);
      if (!mat) {
        mat = name in GLOW ? this.glow(name) : this.lit(name, asset.day);
        made.set(name, mat);
        this.mats.push(mat);
      }
      m.material = mat;
      if (name === 'portal') this.portals.push(m);
      m.matrixAutoUpdate = false;
      m.updateMatrix();
    });
    this.root.add(scene);
  }

  private glow(name: string) {
    const m = new MeshBasicMaterial({ color: 0xffffff });
    this.glows.push({ m, k: GLOW[name], cool: name === 'sky' || name === 'dusk' });
    return m;
  }

  private lit(name: string, day: Texture) {
    const s = SURF[name] ?? SURF.plaster;
    const mirror = name === 'platform';
    const P = { color: new Color(...s.c), roughness: s.rough, metalness: 0, lightMap: day };
    // plinths and floors are polished and sealed, so they reflect more than plain concrete
    const m = mirror || name === 'floor' ? new MeshPhysicalMaterial({ ...P, ior: mirror ? 2.1 : 1.75 }) : new MeshStandardMaterial(P);
    const polished = name === 'floor' || name === 'water' || mirror;
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, this.u);
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vW;')
        .replace('#include <project_vertex>', '#include <project_vertex>\nvW = (modelMatrix * vec4(transformed, 1.)).xyz;');
      sh.fragmentShader = sh.fragmentShader
        .replace(
          '#include <lights_pars_begin>',
          /* glsl */ `#include <lights_pars_begin>
          varying vec3 vW;
          uniform sampler2D uNight; uniform sampler2D uMirror; uniform mat4 uMirrorM;
          uniform float uMix, uDay, uNightK, uRad, uMirrorOn;
          uniform vec3 uProbe, uBoxA, uBoxB;
          float ign(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
          // where a reflected ray meets the room, seen from the point the panorama was taken
          vec3 roomDir(vec3 p, vec3 d){
            vec3 a = (uBoxA - p) / d, b = (uBoxB - p) / d; vec3 m = max(a, b); float t = min(m.x, min(m.y, m.z));
            if (uRad > 0.) { float A = dot(d.xz, d.xz), B = dot(p.xz, d.xz), C = dot(p.xz, p.xz) - uRad * uRad; float s = (-B + sqrt(max(B * B - A * C, 0.))) / max(A, 1e-5); t = min(s, d.y > 0. ? (uBoxB.y - p.y) / d.y : 1e4); }
            return p + d * clamp(t, 0., 200.) - uProbe;
          }`,
        )
        .replace(
          '#include <lights_fragment_maps>',
          /* glsl */ `
          {
            vec2 luv = vLightMapUv;
            vec3 L = mix(texture2D(lightMap, luv).rgb * uDay, texture2D(uNight, luv).rgb * uNightK, uMix);
            irradiance += L;
            vec3 Rv = reflect(-geometryViewDir, geometryNormal);
            vec3 Rw = normalize(transformDirectionByInverseViewMatrix(Rv, viewMatrix));
            ${polished ? 'Rw = roomDir(vW, Rw);' : ''}
            vec3 env = textureLod(envMap, envMapRotation * normalize(Rw), roughnessToMip(material.roughness)).rgb * envMapIntensity;
            ${
              mirror
                ? /* glsl */ `if (uMirrorOn > 0. && geometryNormal.y > -2.) {
                    vec4 q = uMirrorM * vec4(vW, 1.); vec2 muv = q.xy / q.w; vec4 acc = vec4(0.);
                    float an = ign(gl_FragCoord.xy) * 6.2831; float sp = .0035;
                    for (int i = 0; i < 6; i++) { float fi = float(i); float rr = sp * sqrt((fi + .5) / 6.); float th = an + fi * 2.3999; acc += textureLod(uMirror, muv + rr * vec2(cos(th), sin(th) * 1.6), 1.6); }
                    acc /= 6.; float up = smoothstep(.9, .99, transformDirectionByInverseViewMatrix(geometryNormal, viewMatrix).y);
                    env = env * (1. - acc.a * up * uMirrorOn) + acc.rgb * up * uMirrorOn;
                  }`
                : ''
            }
            radiance += env;
          }`,
        )
        // walls are smooth gradients: a little noise hides 8-bit steps
        .replace('#include <dithering_fragment>', 'gl_FragColor.rgb += (ign(gl_FragCoord.xy) - .5) / 200.;');
    };
    m.customProgramCacheKey = () => `room-${mirror ? 'mirror' : polished ? 'floor' : 'wall'}`;
    return m;
  }

  setEnv(t: Texture) {
    for (const m of this.mats) if ((m as MeshStandardMaterial).isMeshStandardMaterial && (m as MeshStandardMaterial).envMap !== t) (m as MeshStandardMaterial).envMap = t;
  }

  setMix(v: number) {
    this.u.uMix.value = v;
    const cool = new Color(0.45, 0.62, 1), warm = new Color(1, 0.985, 0.96), white = new Color(0.97, 0.985, 1);
    for (const g of this.glows) g.m.color.copy(white).lerp(g.cool ? cool : warm, v).multiplyScalar(g.k[0] * (1 - v) + g.k[1] * v);
  }

  dispose() {
    for (const m of this.mats) m.dispose();
    this.root.removeFromParent();
  }
}

/* ------------------------------------------------------------------ environment that fades between day and night */
export class EnvBlend {
  private rt = new WebGLRenderTarget(1024, 512, { type: HalfFloatType, format: RGBAFormat, minFilter: LinearFilter, magFilter: LinearFilter, depthBuffer: false });
  private out: WebGLRenderTarget | null = null;
  private pm: PMREMGenerator;
  private cam = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private quad: Mesh<PlaneGeometry, ShaderMaterial>;
  private sc = new Scene();
  mix = -1;
  constructor(private gl: WebGLRenderer, car = false) {
    this.pm = new PMREMGenerator(gl);
    this.quad = new Mesh(
      new PlaneGeometry(2, 2),
      new ShaderMaterial({
        uniforms: { a: { value: null }, b: { value: null }, m: { value: 0 }, g: { value: 1 }, car: { value: 0 } },
        vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }',
        // Cars get a photographer's version of the room, which is what makes the shape of a body panel readable.
        fragmentShader: /* glsl */ `
          varying vec2 u; uniform sampler2D a, b; uniform float m, g, car;
          void main(){
            vec3 c = mix(texture2D(a, u).rgb, texture2D(b, u).rgb * g, m);
            if (car > 0.) {
              float el = (u.y - .5) * 180., az = u.x * 6.28318;
              // the room lends its colour; the light itself is one ring of softboxes under a pale ceiling, with a clean
              // lower edge and a dark horizon below it, so highlights run along a panel without breaking up
              vec3 tint = mix(vec3(1.), (c + .15) / (dot(c, vec3(.3, .6, .1)) + .15), .5);
              float sky = mix(.30, .80, smoothstep(6., 27., el)) + (.75 + .25 * cos(az * 2.)) * smoothstep(38., 60., el);
              sky += (6.4 + 1.2 * cos(az * 2.)) * smoothstep(30., 33.5, el) * smoothstep(50., 40., el);
              float ground = mix(.10, .58, smoothstep(-3., -34., el));
              float l = mix(ground, sky, smoothstep(-2.5, 5., el));
              c = tint * l * mix(1., .72, m);
            }
            gl_FragColor = vec4(c, 1.);
          }`,
        depthTest: false,
        depthWrite: false,
        toneMapped: false,
      }),
    );
    this.quad.material.uniforms.car.value = car ? 1 : 0;
    this.sc.add(this.quad);
    this.rt.texture.mapping = 303; // EquirectangularReflectionMapping
  }
  update(day: DataTexture, night: DataTexture, mix: number, gain: number) {
    const u = this.quad.material.uniforms;
    u.a.value = day;
    u.b.value = night;
    u.m.value = mix;
    u.g.value = gain;
    const prev = this.gl.getRenderTarget();
    this.gl.setRenderTarget(this.rt);
    this.gl.render(this.sc, this.cam);
    this.gl.setRenderTarget(prev);
    this.out = this.pm.fromEquirectangular(this.rt.texture, this.out as never);
    this.mix = mix;
    return this.out.texture;
  }
  dispose() {
    this.rt.dispose();
    this.out?.dispose();
    this.pm.dispose();
    this.quad.geometry.dispose();
    this.quad.material.dispose();
  }
}

/* ------------------------------------------------------------------ cars mirrored in the plinth they stand on */
export class PlinthMirror {
  rt: WebGLRenderTarget;
  private cam = new PerspectiveCamera();
  private clip = new Vector4();
  private plane = new Plane();
  constructor(size: number) {
    this.rt = new WebGLRenderTarget(size, size, { type: HalfFloatType, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, generateMipmaps: true, samples: 0 });
    this.cam.layers.set(MIRROR);
    this.cam.matrixAutoUpdate = false;
  }
  render(gl: WebGLRenderer, scene: Scene, view: PerspectiveCamera, h: number, u: RoomUniforms) {
    if (view.position.y <= h + 0.02) {
      u.uMirrorOn.value = 0;
      return;
    }
    const c = this.cam;
    view.updateMatrixWorld();
    // reflect the camera about y = h; flipping its own y axis as well keeps triangles wound the right way
    const S = new Matrix4().set(1, 0, 0, 0, 0, -1, 0, 2 * h, 0, 0, 1, 0, 0, 0, 0, 1);
    const F = new Matrix4().makeScale(1, -1, 1);
    c.matrix.copy(S).multiply(view.matrixWorld).multiply(F);
    c.matrixWorld.copy(c.matrix);
    c.matrixWorldInverse.copy(c.matrixWorld).invert();
    c.projectionMatrix.copy(view.projectionMatrix);
    // oblique near plane so nothing under the plinth shows
    this.plane.set(new Vector3(0, 1, 0), -h - 0.004).applyMatrix4(c.matrixWorldInverse);
    const p = c.projectionMatrix.elements, n = this.plane.normal;
    this.clip.set((Math.sign(n.x) + p[8]) / p[0], (Math.sign(n.y) + p[9]) / p[5], -1, (1 + p[10]) / p[14]);
    const k = 2 / (n.x * this.clip.x + n.y * this.clip.y + n.z * this.clip.z + this.plane.constant * this.clip.w);
    p[2] = n.x * k;
    p[6] = n.y * k;
    p[10] = n.z * k + 1;
    p[14] = this.plane.constant * k;
    c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
    u.uMirrorM.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
    const bg = scene.background, rt = gl.getRenderTarget(), a = gl.getClearAlpha(), tm = gl.toneMapping, auto = scene.matrixWorldAutoUpdate;
    const col = gl.getClearColor(new Color());
    scene.background = null;
    scene.matrixWorldAutoUpdate = false;
    gl.toneMapping = 0;
    gl.setRenderTarget(this.rt);
    gl.setClearColor(0, 0);
    gl.clear();
    gl.render(scene, c);
    gl.setRenderTarget(rt);
    gl.setClearColor(col, a);
    gl.toneMapping = tm;
    scene.matrixWorldAutoUpdate = auto;
    scene.background = bg;
    u.uMirror.value = this.rt.texture;
    u.uMirrorOn.value = 1;
  }
  dispose() {
    this.rt.dispose();
  }
}

export function setLayer(o: Object3D, on: boolean) {
  o.traverse((q) => (on ? q.layers.enable(MIRROR) : q.layers.disable(MIRROR)));
}
