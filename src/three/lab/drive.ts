import { BoxGeometry, Color, CylinderGeometry, DoubleSide, Group, Mesh, MeshStandardMaterial, TorusGeometry, Vector3 } from 'three';
import { world } from '../world';
import { blob, curve, damp, extrude, Flow, free, lathe, materials, mesh, ring, tube, type Label, type Rig } from './kit';
import { BufferAttribute, BufferGeometry, NormalBlending, Raycaster, ShaderMaterial, Shape } from 'three';

const TAU = Math.PI * 2;
type P3 = [number, number, number];
const std = (c: string, m: number, r: number) => new MeshStandardMaterial({ color: c, metalness: m, roughness: r });

/* A rolling chassis at half size. +z is forward, wheelbase along z. */
const WB = 2.0, TR = 0.62, WR = 0.26;
function chassis(M: ReturnType<typeof materials>) {
  const root = new Group(), g = new Group();
  g.position.y = WR + 0.42;
  root.add(g, blob(2.6, 4.4, 0.36));
  for (const z of [-WB / 2, WB / 2]) for (const x of [-0.3, 0.3]) root.add(mesh(new CylinderGeometry(0.018, 0.018, 0.5, 14), M.steel, [x, 0.25, z * 0.72]));
  const wheels: Group[] = [];
  for (const [x, z] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
    const w = new Group();
    w.position.set(x * TR, 0, (z * WB) / 2);
    w.add(mesh(lathe([[WR * 0.72, -0.075], [WR * 0.95, -0.085], [WR, -0.055], [WR, 0.055], [WR * 0.95, 0.085], [WR * 0.72, 0.075]], 64), M.rubber, undefined, [0, 0, Math.PI / 2]));
    w.add(mesh(new CylinderGeometry(WR * 0.72, WR * 0.72, 0.13, 64, 1, true), M.alu, undefined, [0, 0, Math.PI / 2]));
    for (let k = 0; k < 5; k++) w.add(mesh(new BoxGeometry(0.025, WR * 0.68, 0.045), M.alu, [x * 0.05, Math.cos((k / 5) * TAU) * WR * 0.36, Math.sin((k / 5) * TAU) * WR * 0.36], [(k / 5) * TAU, 0, 0]));
    w.add(mesh(new CylinderGeometry(0.045, 0.045, 0.07, 24), M.black, [x * 0.045, 0, 0], [0, 0, Math.PI / 2]));
    g.add(w);
    wheels.push(w);
  }
  (M.alu as MeshStandardMaterial).side = DoubleSide;
  // frame rails give the parts something to belong to
  for (const x of [-1, 1]) g.add(mesh(tube([[x * 0.3, 0.02, WB * 0.72], [x * 0.33, -0.02, WB * 0.42], [x * 0.46, -0.09, WB * 0.2], [x * 0.46, -0.09, -WB * 0.2], [x * 0.33, 0.0, -WB * 0.42], [x * 0.33, 0.04, -WB * 0.66]], 0.022, 60), M.cast));
  for (const z of [WB * 0.72, WB * 0.2, -WB * 0.2, -WB * 0.66]) g.add(mesh(new CylinderGeometry(0.018, 0.018, Math.abs(z) > 0.8 ? 0.62 : 0.92, 14), M.cast, [0, z > 1.2 ? 0.02 : Math.abs(z) < 0.8 ? -0.09 : 0.04, z], [0, 0, Math.PI / 2]));
  return { root, g, wheels };
}
const axleFlow = (z: number, s: number, c: string) => new Flow(curve([[0, 0.05, z], [s * 0.12, 0.05, z], [s * TR * 0.94, 0.05, z]]), 16, c, 0.02);

/* ================================================================== xDrive */
export function xdriveRig(): Rig {
  const M = materials(), { root, g, wheels } = chassis(M);
  const block = new Group();
  for (let k = 0; k < 6; k++) block.add(mesh(new CylinderGeometry(0.052, 0.052, 0.2, 24), M.alu, [0, 0.27, 0.2 - k * 0.115 + 0.09]));
  block.add(mesh(new BoxGeometry(0.2, 0.24, 0.72), M.cast, [0, 0.14, 0]), mesh(new BoxGeometry(0.24, 0.05, 0.74), M.black, [0, 0.39, 0]), mesh(new BoxGeometry(0.22, 0.1, 0.7), M.iron, [0, -0.02, 0]));
  block.position.z = WB / 2 - 0.12;
  g.add(block, mesh(lathe([[0.17, 0], [0.17, 0.08], [0.11, 0.3], [0.095, 0.62], [0.07, 0.72], [0, 0.72]], 40), M.cast, [0, 0.06, WB / 2 - 0.49], [-Math.PI / 2, 0, 0]));
  const caseM = std('#2f7fc4', 0.6, 0.36), box = mesh(new BoxGeometry(0.34, 0.2, 0.2), caseM, [-0.08, 0.03, -0.27]);
  g.add(box);
  const rear = mesh(new CylinderGeometry(0.026, 0.026, 0.62, 24), M.steel, [0, 0.05, -0.68], [Math.PI / 2, 0, 0]);
  const front = mesh(new CylinderGeometry(0.02, 0.02, 1.2, 24), M.steel, [-0.19, 0.0, 0.42], [Math.PI / 2, 0, 0]);
  g.add(rear, front, mesh(new CylinderGeometry(0.13, 0.11, 0.2, 32), M.cast, [0, 0.05, -WB / 2], [0, 0, Math.PI / 2]), mesh(new CylinderGeometry(0.09, 0.08, 0.16, 32), M.cast, [-0.17, 0, WB / 2 + 0.02], [0, 0, Math.PI / 2]));
  for (const z of [-WB / 2, WB / 2]) g.add(mesh(new CylinderGeometry(0.018, 0.018, TR * 2 - 0.1, 18), M.steel, [0, z > 0 ? 0 : 0.03, z], [0, 0, Math.PI / 2]));
  const mk = '#f08a1d';
  const main = new Flow(curve([[0, 0.12, 0.45], [0, 0.1, 0.1], [0, 0.07, -0.27]]), 22, mk, 0.026);
  const back = new Flow(curve([[0, 0.06, -0.3], [0, 0.06, -0.65], [0, 0.06, -WB / 2]]), 26, mk, 0.024);
  const fore = new Flow(curve([[-0.12, 0.03, -0.27], [-0.19, 0.02, -0.12], [-0.19, 0.01, 0.4], [-0.17, 0.01, WB / 2]]), 34, mk, 0.024);
  const hubs = [axleFlow(WB / 2, 1, mk), axleFlow(WB / 2, -1, mk), axleFlow(-WB / 2, 1, mk), axleFlow(-WB / 2, -1, mk)];
  for (const f of [main, back, fore, ...hubs]) {
    (f.mesh.material as MeshStandardMaterial).depthTest = false;
    f.mesh.renderOrder = 9;
    g.add(f.mesh);
  }
  const st = { rear: 60, to: 60 };
  const w = (p: P3) => () => g.localToWorld(new Vector3(...p));
  return {
    root,
    shot: { p: [2.6, 2.7, 2.9], t: [0, 0.62, 0], fov: 32 },
    labels: [
      { id: 'case', title: 'Transfer case', at: w([-0.08, 0.14, -0.27]), text: 'A clutch with many thin plates sits here. A small electric motor presses them together, and the harder it presses, the more torque goes forward.' },
      { id: 'prop', title: 'Front shaft', at: w([-0.19, 0.03, 0.2]), text: 'The shaft to the front axle runs beside the gearbox and the engine.' },
      { id: 'rear', title: 'Rear axle', at: w([0, 0.17, -WB / 2]), text: 'The rear wheels are always connected. That is why an xDrive car still feels as if it is pushed, not pulled.' },
    ],
    update(dt) {
      st.rear = damp(st.rear, st.to, 5, dt);
      const r = st.rear / 100, f = 1 - r;
      main.speed = 0.5;
      main.update(dt);
      const go = (q: Flow, a: number) => ((q.amount = a), (q.speed = 0.15 + a * 0.4), q.update(dt));
      go(back, r);
      go(fore, f);
      hubs.forEach((h, i) => go(h, i < 2 ? f : r));
      for (const q of wheels) q.rotation.x += dt * 2.4;
      rear.rotation.y += dt * 6;
    },
    set(k, v) {
      if (k === 'rear') st.to = +v;
    },
    read: () => ({ front: `${Math.round(100 - st.rear)} %`, rear: `${Math.round(st.rear)} %` }),
    dispose: () => free(root),
  };
}

/* ================================================================== plug-in hybrid, laid out like the i8 */
export function hybridRig(): Rig {
  const M = materials(), { root, g, wheels } = chassis(M);
  const eng = new Group();
  for (let k = 0; k < 3; k++) eng.add(mesh(new CylinderGeometry(0.055, 0.055, 0.18, 24), M.alu, [k * 0.125 - 0.125, 0.24, 0]));
  eng.add(mesh(new BoxGeometry(0.42, 0.22, 0.24), M.cast, [0, 0.12, 0]), mesh(new BoxGeometry(0.44, 0.05, 0.26), M.black, [0, 0.35, 0]), mesh(new BoxGeometry(0.24, 0.24, 0.26), M.cast, [0.34, 0.06, 0]));
  eng.position.set(-0.08, 0.02, -WB / 2 + 0.02);
  const copper = M.copper, mot = new Group();
  mot.add(mesh(new CylinderGeometry(0.135, 0.135, 0.24, 48), M.alu, undefined, [0, 0, Math.PI / 2]), mesh(new TorusGeometry(0.095, 0.03, 12, 40), copper, [0.125, 0, 0], [0, Math.PI / 2, 0]), mesh(new BoxGeometry(0.2, 0.1, 0.22), M.black, [0.02, 0.17, 0]));
  mot.position.set(0, 0.02, WB / 2);
  const pack = std('#2f7fc4', 0.5, 0.36), bat = new Group();
  for (let k = 0; k < 6; k++) bat.add(mesh(new BoxGeometry(0.24, 0.16, 0.17), pack, [0, 0, (k - 2.5) * 0.185]));
  bat.position.y = -0.02;
  g.add(eng, mot, bat);
  for (const z of [-WB / 2, WB / 2]) g.add(mesh(new CylinderGeometry(0.018, 0.018, TR * 2 - 0.1, 18), M.steel, [0, 0.02, z], [0, 0, Math.PI / 2]));
  const E = '#29a3ff', F = '#f08a1d';
  const elec = new Flow(curve([[0, 0.12, 0.3], [0, 0.17, 0.62], [0, 0.1, WB / 2]]), 24, E, 0.024);
  const fr = [axleFlow(WB / 2, 1, E), axleFlow(WB / 2, -1, E)], re = [axleFlow(-WB / 2, 1, F), axleFlow(-WB / 2, -1, F)];
  const gen = new Flow(curve([[0, 0.2, -WB / 2 + 0.1], [0, 0.2, -0.7], [0, 0.12, -0.4]]), 20, F, 0.022);
  for (const f of [elec, gen, ...fr, ...re]) {
    (f.mesh.material as MeshStandardMaterial).depthTest = false;
    f.mesh.renderOrder = 9;
    g.add(f.mesh);
  }
  type Mode = 'electric' | 'comfort' | 'sport' | 'brake';
  // share of motor and engine work, charge sent forward to the battery, wheel speed
  const W: Record<Mode, { e: number; f: number; g: number; v: number }> = { electric: { e: 0.55, f: 0, g: 0, v: 2 }, comfort: { e: 0.35, f: 0.6, g: 0, v: 3 }, sport: { e: 1, f: 1, g: 0.3, v: 5.5 }, brake: { e: -0.8, f: 0, g: 0, v: 1.4 } };
  const st = { mode: 'electric' as Mode, e: 0.5, f: 0, g: 0, v: 2, charge: 72 };
  const w = (p: P3) => () => g.localToWorld(new Vector3(...p));
  return {
    root,
    shot: { p: [2.7, 2.6, 2.8], t: [0, 0.62, 0], fov: 32 },
    labels: [
      { id: 'motor', title: 'Motor at the front', at: w([0.1, 0.17, WB / 2]), text: 'The i8 drove its front wheels with a 131 PS electric motor. The same motor charges the battery when the driver lifts off.' },
      { id: 'battery', title: 'Battery in the spine', at: w([0.1, 0.08, 0.1]), text: 'The cells sit in the centre tunnel, low and between the axles. Later i8s stored 11.6 kWh.' },
      { id: 'engine', title: 'Engine at the back', at: w([-0.08, 0.4, -WB / 2]), text: 'A three-cylinder engine of 1.5 litres made 231 PS and drove the rear wheels.' },
    ],
    update(dt) {
      const t = W[st.mode];
      for (const k of ['e', 'f', 'g', 'v'] as const) st[k] = damp(st[k], t[k], 4, dt);
      const go = (q: Flow, a: number) => ((q.amount = Math.min(1, Math.abs(a))), (q.speed = a * 0.55), q.update(dt));
      go(elec, st.e);
      fr.forEach((q) => go(q, st.e));
      re.forEach((q) => go(q, st.f));
      go(gen, st.g);
      for (const q of wheels) q.rotation.x += dt * st.v;
      st.charge = Math.max(12, Math.min(100, st.charge - (st.e * 0.9 - st.g * 0.4) * dt));
      if (st.charge <= 12 && st.mode !== 'brake') st.charge = 72;
      pack.emissive.set('#0b6fc2');
      pack.emissiveIntensity = 0.15 + Math.abs(st.e) * 0.45;
    },
    set(k, v) {
      if (k === 'mode') st.mode = v as Mode;
    },
    read: () => ({ charge: `${Math.round(st.charge)} %`, power: { electric: '131 PS, motor only', comfort: 'Both, gently', sport: '362 PS together', brake: 'Charging' }[st.mode] }),
    dispose: () => free(root),
  };
}

/* ================================================================== electric motor without magnets */
export function motorRig(): Rig {
  const M = materials(), root = new Group(), g = new Group();
  g.position.y = 1.28;
  root.add(g, blob(3.4, 2.6));
  const SL = 48, lam = std('#aab0b6', 0.9, 0.42), ro = 0.98, ri = 0.62, depth = 0.95;
  // stator: a ring of steel with slots, front quarter cut away along its length
  const s = new Shape();
  s.absarc(0, 0, ro, 0, TAU);
  const inner = new Shape();
  for (let k = 0; k < SL; k++) {
    const a = (k / SL) * TAU, q = TAU / SL;
    const p = (r: number, b: number) => [Math.cos(b) * r, Math.sin(b) * r] as const;
    for (const [i, [x, y]] of [p(ri, a), p(ri, a + q * 0.55), p(ri + 0.2, a + q * 0.58), p(ri + 0.2, a + q * 0.97), p(ri, a + q)].entries()) (k === 0 && i === 0 ? inner.moveTo(x, y) : inner.lineTo(x, y));
  }
  s.holes.push(inner);
  const lamG = extrude(s, 0.06, 0.002);
  for (let k = 0; k < 11; k++) g.add(mesh(lamG, lam, [0, 0, -depth / 2 + k * 0.072 - 0.05]));
  // copper bars, one colour per phase while current runs
  const phases = ['#1f8fe6', '#e6521f', '#2fae7a'].map(() => std('#c9773d', 1, 0.32));
  const barG = new BoxGeometry(0.15, 0.036, depth + 0.24);
  for (let k = 0; k < SL; k++) {
    const a = ((k + 0.78) / SL) * TAU, ph = Math.floor(k / 2) % 3;
    g.add(mesh(barG, phases[ph], [Math.cos(a) * (ri + 0.1), Math.sin(a) * (ri + 0.1), 0], [0, 0, a]));
    const b = a + (TAU / SL) * 6, z = depth / 2 + 0.11;
    g.add(mesh(tube([[Math.cos(a) * (ri + 0.13), Math.sin(a) * (ri + 0.13), z], [Math.cos((a + b) / 2) * (ri + 0.1), Math.sin((a + b) / 2) * (ri + 0.1), z + 0.12], [Math.cos(b) * (ri + 0.07), Math.sin(b) * (ri + 0.07), z]], 0.017, 10), phases[ph]));
  }
  // rotor: six poles with their own windings
  const rot = new Group(), P = 6;
  g.add(rot);
  rot.add(mesh(new CylinderGeometry(0.12, 0.12, 2.1, 36), M.steel, [0, 0, 0.1], [Math.PI / 2, 0, 0]), mesh(new CylinderGeometry(0.3, 0.3, depth * 0.96, 48), lam, undefined, [Math.PI / 2, 0, 0]));
  const field = std('#c9773d', 1, 0.3);
  for (let k = 0; k < P; k++) {
    const a = (k / P) * TAU, h = new Group();
    h.rotation.z = a;
    const shoe = new Shape();
    shoe.absarc(0, 0, ri - 0.018, -0.4, 0.4, false);
    shoe.lineTo(0.5, 0.2);
    shoe.lineTo(0.5, 0.1);
    shoe.lineTo(0.27, 0.1);
    shoe.lineTo(0.27, -0.1);
    shoe.lineTo(0.5, -0.1);
    shoe.lineTo(0.5, -0.2);
    shoe.closePath();
    h.add(mesh(extrude(shoe, depth * 0.96, 0.004), lam));
    for (const y of [-0.15, 0.15]) for (let j = 0; j < 4; j++) h.add(mesh(new CylinderGeometry(0.022, 0.022, depth + 0.06, 12), field, [0.325 + j * 0.046, y, 0], [Math.PI / 2, 0, 0]));
    for (let j = 0; j < 4; j++) h.add(mesh(tube([[0.325 + j * 0.046, -0.15, depth / 2 + 0.02], [0.325 + j * 0.046, 0, depth / 2 + 0.075], [0.325 + j * 0.046, 0.15, depth / 2 + 0.02]], 0.022, 10), field));
    rot.add(h);
  }
  for (const [z, c] of [[0.86, 0], [0.95, 1]] as const) rot.add(mesh(ring(0.17, 0.12, 0.05), c ? M.brass : M.copper, [0, 0, z]));
  // housing shell behind
  const shell = mesh(new CylinderGeometry(ro + 0.07, ro + 0.07, depth + 0.34, 96, 1, true, 0, Math.PI * 1.32), M.alu, [0, 0, -0.06], [Math.PI / 2, 0.55, 0]);
  M.alu.side = DoubleSide;
  g.add(shell);
  for (let k = 0; k < 8; k++) if (k !== 1 && k !== 2) {
    const a = (k / 8) * TAU + 0.35;
    g.add(mesh(new BoxGeometry(0.06, 0.045, depth + 0.3), M.alu, [Math.cos(a) * (ro + 0.1), Math.sin(a) * (ro + 0.1), -0.06], [0, 0, a]));
  }
  root.add(mesh(new BoxGeometry(1.1, 0.06, 0.8), M.iron, [0, 0.03, 0]), mesh(new BoxGeometry(0.16, 0.24, 0.6), M.iron, [-0.42, 0.17, 0]), mesh(new BoxGeometry(0.16, 0.24, 0.6), M.iron, [0.42, 0.17, 0]));
  const bare = new Color('#c9773d'), plus = new Color('#0f7fe0'), minus = new Color('#ee4a12'), st = { rpm: 3000, th: 0, on: true, cur: 1 };
  const w = (p: P3) => () => g.localToWorld(new Vector3(...p));
  const labels: Label[] = [
    { id: 'stator', title: 'Stator', at: w([-0.62, 0.62, depth / 2]), text: 'Three sets of copper bars carry alternating currents, each a third of a cycle behind the last. Blue and orange show the direction. Together they make a magnetic field that travels round.' },
    { id: 'rotor', title: 'Rotor with coils', at: () => rot.localToWorld(new Vector3(0.45, 0, depth / 2 + 0.08)), text: 'BMW winds copper here where others fit magnets. No rare earths are needed, and the field can be turned down at motorway speed to save energy.' },
    { id: 'slip', title: 'Slip rings', at: w([0, 0.17, 0.9]), text: 'Two rings pass direct current to the turning coils. Switch it off and the motor freewheels.' },
  ];
  return {
    root, labels,
    shot: { p: [2.0, 1.95, 3.9], t: [0, 1.24, 0], fov: 32 },
    update(dt) {
      st.cur = damp(st.cur, st.on ? 1 : 0, 3, dt);
      // slowed a hundredfold so the wave can be followed
      const v = (st.rpm / 60) * TAU * 0.01;
      st.th += v * dt * (0.15 + 0.85 * st.cur);
      rot.rotation.z = st.th;
      phases.forEach((m, k) => {
        const i = Math.sin(st.th * (P / 2) - (k * TAU) / 3) * st.cur;
        m.color.copy(bare).lerp(i > 0 ? plus : minus, Math.abs(i) * 0.9);
        m.emissive.copy(i > 0 ? plus : minus);
        m.emissiveIntensity = Math.abs(i) * 0.16;
      });
      field.emissive.copy(plus);
      field.emissiveIntensity = 0;
    },
    set(k, v) {
      if (k === 'rpm') st.rpm = +v;
      if (k === 'on') st.on = !!v;
    },
    read: () => ({ freq: `${Math.round((st.rpm / 60) * (P / 2))} Hz`, state: st.on ? 'Driving' : 'Freewheeling' }),
    dispose: () => free(root),
  };
}

/* ================================================================== air over a car */
export function aeroRig(): Rig {
  const root = new Group(), rays = new Raycaster();
  rays.far = 6;
  const mat = new ShaderMaterial({
    transparent: true, depthWrite: false, blending: NormalBlending,
    uniforms: { t: { value: 0 }, v: { value: 0.5 }, day: { value: 1 } },
    vertexShader: 'attribute float u; attribute float q; attribute float id; varying float vu; varying float vq; varying float vi; void main(){ vu=u; vq=q; vi=id; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform float t; uniform float v; uniform float day; varying float vu; varying float vq; varying float vi;
      void main(){
        float head = fract(vu*2.6 - t*(.35+v) + vi*.618);
        float a = smoothstep(.0,.9,head)*(1.-smoothstep(.97,1.,head));
        vec3 slow = vec3(.86,.32,.08), base = vec3(.05,.38,.72), fast = vec3(.0,.62,.55);
        vec3 c = vq<.5 ? mix(slow,base,vq*2.) : mix(base,fast,vq*2.-1.);
        float ends = smoothstep(0.,.08,vu)*(1.-smoothstep(.86,1.,vu));
        gl_FragColor = vec4(c, (.16+.84*a)*ends);
      }`,
  });
  let lines: Mesh | null = null, made = '';
  function build() {
    const c = world.focused();
    if (!c) return;
    lines?.geometry.dispose();
    lines?.removeFromParent();
    c.rig.root.updateWorldMatrix(true, true);
    const [x0, x1, hw] = c.rig.info.bounds, H = c.rig.info.height, NZ = 110, zf = -x0 + 1.25, zr = -x1 - 1.9;
    const ground = 0.16, pos: number[] = [], us: number[] = [], qs: number[] = [], ids: number[] = [], idx: number[] = [];
    const down = new Vector3(0, -1, 0);
    let id = 0;
    for (let k = 0; k < 11; k++) {
      const x = (k / 10 - 0.5) * 2 * hw * 0.94;
      // height of the car along this slice
      const sil: number[] = [];
      for (let i = 0; i < NZ; i++) {
        const z = zf + ((zr - zf) * i) / (NZ - 1);
        let y = 0;
        if (z < -x0 + 0.05 && z > -x1 - 0.05) {
          const o = world.fromCar(c.index, [x, H + 0.6, z])!;
          rays.set(o, down);
          const hit = rays.intersectObject(c.rig.body, true).find((q) => q.object.userData.finish && q.object.visible && !['glass_in'].includes(q.object.userData.finish));
          if (hit) y = o.y - hit.distance - ground;
        }
        sil.push(y);
      }
      // the wake closes slowly behind the car, and the flow parts just before the nose
      for (let i = NZ - 2; i >= 0; i--) sil[i] = Math.max(sil[i], sil[i + 1] - 0.05);
      for (let i = 1; i < NZ; i++) sil[i] = Math.max(sil[i], sil[i - 1] - 0.028);
      for (let it = 0; it < 5; it++) for (let i = 1; i < NZ - 1; i++) sil[i] = Math.max(sil[i], (sil[i - 1] + sil[i] * 2 + sil[i + 1]) / 4);
      for (const lay of [0.045, 0.19, 0.42]) {
        if (lay > 0.05 && k % 2) continue;
        // free air far away, a thin layer above the body, and a smooth way from one to the other
        const free = 0.34 + lay * 1.5 + (k % 3) * 0.06, lid = sil.map((y) => (y > 0.02 ? y + 0.035 + lay * 0.75 : 0)), hs = lid.map((y) => Math.max(free, y));
        for (let it = 0; it < 24; it++) for (let i = 1; i < NZ - 1; i++) hs[i] = Math.max(lid[i], (hs[i - 1] + hs[i] * 2 + hs[i + 1]) / 4);
        const pts = hs.map((y, i) => world.fromCar(c.index, [x * (1 + 0.05 * Math.sin((i / NZ) * Math.PI)), y, zf + ((zr - zf) * i) / (NZ - 1)])!);
        const b = pos.length / 3, wd = 0.0085;
        pts.forEach((p, i) => {
          const a = pts[Math.max(0, i - 1)], n = pts[Math.min(NZ - 1, i + 1)], slope = (n.y - a.y) / Math.max(0.01, a.distanceTo(n));
          const y = sil[i], q = y === 0 ? 0.5 : Math.min(1, Math.max(0, 0.5 + (y / H - 0.62) * 1.1 - Math.max(0, slope) * 0.9));
          const s = new Vector3().subVectors(n, a).cross(new Vector3(0, 1, 0)).normalize().multiplyScalar(wd);
          pos.push(p.x - s.x, p.y - s.y, p.z - s.z, p.x + s.x, p.y + s.y, p.z + s.z);
          us.push(i / NZ, i / NZ);
          qs.push(q, q);
          ids.push(id, id);
          if (i) idx.push(b + i * 2 - 2, b + i * 2 - 1, b + i * 2, b + i * 2 - 1, b + i * 2 + 1, b + i * 2);
        });
        id++;
      }
    }
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
    g.setAttribute('u', new BufferAttribute(new Float32Array(us), 1));
    g.setAttribute('q', new BufferAttribute(new Float32Array(qs), 1));
    g.setAttribute('id', new BufferAttribute(new Float32Array(ids), 1));
    g.setIndex(idx);
    mat.side = DoubleSide;
    lines = new Mesh(g, mat);
    lines.frustumCulled = false;
    lines.renderOrder = 7;
    root.add(lines);
  }
  const st = { kmh: 160 };
  const at = (f: (b: { front: number; rear: number; h: number; hw: number }) => P3) => () => {
    const c = world.focused();
    if (!c) return new Vector3();
    const [x0, x1, hw] = c.rig.info.bounds;
    return world.fromCar(c.index, f({ front: -x0, rear: -x1, h: c.rig.info.height, hw }))!;
  };
  return {
    root,
    shot: { p: [6.0, 2.5, 3.4], t: [0, 0.72, 0], fov: 32 },
    labels: [
      { id: 'nose', title: 'Air slows down here', at: at((b) => [0, b.h * 0.42, b.front]), text: 'At the nose the air almost stops and pressure rises. Openings here feed the radiators, and flaps close them when no cooling is needed.' },
      { id: 'roof', title: 'And speeds up here', at: at((b) => [0, b.h + 0.04, (b.front + b.rear) / 2 - 0.1]), text: 'Over the roof the air has farther to go, so it moves faster and its pressure falls. That is the start of lift.' },
      { id: 'tail', title: 'A clean break', at: at((b) => [0, b.h * 0.72, b.rear + 0.05]), text: 'A sharp lip at the tail makes the air leave at one clear edge. It lets less turbulence hold the car back and presses the rear axle down.' },
    ],
    update(dt) {
      const c = world.focused(), key = c ? `${c.id}:${JSON.stringify([c.rig.options.map((o) => o.node.visible)])}` : '';
      if (key && key !== made) {
        made = key;
        build();
      }
      mat.uniforms.t.value += dt * 0.5;
      mat.uniforms.v.value = st.kmh / 200;
      if (c) for (const w of c.rig.wheels) w.rotateX((st.kmh / 25) * dt);
    },
    set(k, v) {
      if (k === 'kmh') st.kmh = +v;
    },
    read: () => ({}),
    dispose() {
      lines?.geometry.dispose();
      mat.dispose();
      root.removeFromParent();
    },
  };
}
