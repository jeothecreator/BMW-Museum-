import { BoxGeometry, Color, CylinderGeometry, DoubleSide, Group, Mesh, MeshStandardMaterial, Path, Shape, SphereGeometry, Vector3 } from 'three';
import { blob, channel, curve, damp, extrude, Flow, free, gear, lathe, materials, mesh, ring, tube, type Rig } from './kit';

const TAU = Math.PI * 2, RAD = Math.PI / 180;
type P3 = [number, number, number];
const wp = (o: { matrixWorld: Group['matrixWorld'] }, p: P3 = [0, 0, 0]) => () => new Vector3(...p).applyMatrix4(o.matrixWorld);

/* ================================================================== turbocharger */
export function turboRig(): Rig {
  const M = materials(), root = new Group(), g = new Group();
  g.position.y = 1.18;
  root.add(g, blob(4.6, 2.6));
  const hot = std('#6b625c', 0.85, 0.5), cold = std('#cfd4d8', 0.85, 0.4);
  hot.side = cold.side = DoubleSide;
  hot.emissiveIntensity = 0;
  hot.emissive.set('#ff4a10');
  // Two snails. The channel is widest at the front and tightens as it winds inwards. Its outer side is cut open.
  for (const sx of [1, -1]) {
    const mat = sx > 0 ? hot : cold, side = new Vector3(sx, 0, 0);
    const at = (u0: number, u1: number) => (q: number) => {
      const u = u0 + (u1 - u0) * q, th = u * TAU, r = 0.09 + 0.17 * (sx > 0 ? 1 - u : u), out = new Vector3(0, Math.sin(th), Math.cos(th));
      return { c: out.clone().multiplyScalar(0.5 + r).setX(sx * 0.62), out, side, r };
    };
    g.add(mesh(channel(at(0, 0.07), -2.25, 2.25, 0.022, 10), mat), mesh(channel(at(0.07, 0.55), -2.25, -0.12, 0.022, 48, 16), mat), mesh(channel(at(0.55, 1), -2.25, 2.25, 0.022, 44), mat));
    // back plate towards the bearing, and half a pipe on the outside
    g.add(mesh(ring(0.56, 0.12, 0.03), mat, [sx * 0.36, 0, 0], [0, Math.PI / 2, 0]));
    g.add(mesh(new CylinderGeometry(0.36, 0.36, 0.52, 48, 1, true, Math.PI * 0.62, Math.PI * 1.02), mat, [sx * 1.12, 0, 0], [0, 0, Math.PI / 2]));
    g.add(mesh(ring(0.43, 0.36, 0.05), mat, [sx * 1.38, 0, 0], [0, Math.PI / 2, 0]));
  }
  g.add(mesh(new CylinderGeometry(0.26, 0.24, 1.12, 48, 1, true), hot, [0.62, -0.56, 0.76]), mesh(ring(0.33, 0.24, 0.06), hot, [0.62, -1.12, 0.76], [Math.PI / 2, 0, 0]));
  g.add(mesh(new CylinderGeometry(0.24, 0.26, 0.6, 48, 1, true), cold, [-0.62, 0.3, 0.76]), mesh(ring(0.33, 0.24, 0.06), cold, [-0.62, 0.62, 0.76], [Math.PI / 2, 0, 0]));
  // bearing housing
  g.add(mesh(lathe([[0.1, -0.33], [0.42, -0.33], [0.42, -0.26], [0.22, -0.2], [0.2, 0.2], [0.42, 0.26], [0.42, 0.33], [0.1, 0.33]], 56), M.cast, undefined, [0, 0, Math.PI / 2]));
  g.add(mesh(new CylinderGeometry(0.05, 0.05, 0.5, 20), M.brass, [0, 0.3, 0]));
  // shaft and wheels
  const spin = new Group();
  g.add(spin);
  spin.add(mesh(new CylinderGeometry(0.045, 0.045, 1.9, 24), M.steel, undefined, [0, 0, Math.PI / 2]));
  const blade = (h0: number, h1: number, len: number, twist: number) => {
    const b = new BoxGeometry(len, 1, 0.012, 14, 6, 1), p = b.getAttribute('position');
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i) / len + 0.5, v = p.getY(i) + 0.5;
      const y0 = 0.07 + (1 - u) ** 2 * 0.16, y1 = h0 + (h1 - h0) * (1 - u) ** 1.6;
      const y = y0 + (y1 - y0) * v, a = twist * u * u + p.getZ(i) / Math.max(y, 0.1);
      p.setXYZ(i, p.getX(i), Math.cos(a) * y, Math.sin(a) * y);
    }
    b.computeVertexNormals();
    return b;
  };
  for (const sx of [1, -1]) {
    const w = new Group(), mat = sx > 0 ? std('#8a7a6c', 1, 0.35) : M.steel, n = sx > 0 ? 10 : 12;
    mat.side = DoubleSide;
    const bg = blade(0.33, 0.5, 0.42, sx > 0 ? 0.9 : -1.0);
    for (let k = 0; k < n; k++) w.add(mesh(bg, mat, undefined, [(k / n) * TAU, 0, 0]));
    if (sx < 0) {
      const sg = blade(0.33, 0.5, 0.24, -0.6);
      sg.translate(-0.09, 0, 0);
      for (let k = 0; k < n; k++) w.add(mesh(sg, mat, undefined, [((k + 0.5) / n) * TAU, 0, 0]));
    }
    w.add(mesh(lathe([[0, -0.24], [0.48, -0.225], [0.46, -0.205], [0.2, -0.1], [0.1, 0.1], [0.075, 0.24], [0, 0.26]], 48), mat, undefined, [0, 0, -Math.PI / 2]));
    w.position.x = sx * 0.62;
    if (sx < 0) w.scale.x = -1;
    spin.add(w);
  }
  // both gases turn the same way as the shaft
  const spiral = (sx: number): P3[] => Array.from({ length: 30 }, (_, i) => {
    const u = i / 29, th = u * TAU * 0.92, k = sx > 0 ? 1 - u : u, r = 0.36 + 0.4 * k ** 0.55;
    return [sx * 0.62, Math.sin(th) * r, Math.cos(th) * r] as P3;
  });
  const exIn: P3[] = [[0.62, -1.15, 0.76], [0.62, -0.5, 0.76], ...spiral(1), [0.9, -0.08, 0.14], [1.4, 0, 0], [2.0, 0, 0]];
  const inOut: P3[] = [[-2.0, 0, 0], [-1.4, 0, 0], [-0.9, 0.06, 0.16], ...spiral(-1), [-0.62, 0.12, 0.76], [-0.62, 0.95, 0.76]];
  const f1 = [0, 0.07, -0.07].map((d) => new Flow(curve(exIn.map(([x, y, z]) => [x + d, y + d * 0.6, z])), 70, '#ff7a1c', 0.027));
  const f2 = [0, 0.07, -0.07].map((d) => new Flow(curve(inOut.map(([x, y, z]) => [x + d, y - d * 0.6, z])), 70, '#2f8fe6', 0.027));
  for (const f of [...f1, ...f2]) g.add(f.mesh);

  const st = { pedal: 0.25, speed: 0.2, big: 0 };
  return {
    root,
    shot: { p: [1.7, 2.3, 4.6], t: [0, 1.22, 0], fov: 32 },
    labels: [
      { id: 'hot', title: 'Turbine', at: wp(g, [0.75, 0.62, 0.3]), text: 'Exhaust gas of up to about 1,000 °C spins this wheel. The energy would otherwise leave through the tailpipe.' },
      { id: 'cold', title: 'Compressor', at: wp(g, [-0.75, 0.62, 0.3]), text: 'On the same shaft, this wheel draws in fresh air and squeezes it. More air in the cylinder can burn more fuel.' },
      { id: 'mid', title: 'Shaft', at: wp(g, [0, 0.55, 0]), text: 'The shaft floats on a film of oil. A small turbocharger can turn well above 150,000 times a minute.' },
    ],
    update(dt) {
      const want = 0.06 + st.pedal * 0.94, k = st.big ? 0.55 : 1.7;
      st.speed += (want - st.speed) * (1 - Math.exp(-dt * k * (want < st.speed ? 0.9 : 0.5 + st.pedal)));
      spin.rotation.x -= dt * (3 + st.speed * 46);
      for (const f of f1) (f.speed = 0.1 + want * 0.42), (f.amount = 0.25 + want * 0.75), f.update(dt);
      for (const f of f2) (f.speed = 0.08 + st.speed * 0.42), (f.amount = 0.2 + st.speed * 0.8), f.update(dt);
      hot.emissiveIntensity = damp(hot.emissiveIntensity, st.pedal ** 2 * 0.42, 0.8, dt);
    },
    set(k, v) {
      if (k === 'pedal') st.pedal = +v;
      if (k === 'big') st.big = v ? 1 : 0;
    },
    read: () => ({ shaft: `${(Math.round((st.speed * (st.big ? 118 : 165))) * 1000).toLocaleString('en-GB')} rpm`, boost: `${(st.speed ** 2 * (st.big ? 1.7 : 1.3)).toFixed(1)} bar` }),
    dispose: () => free(root),
  };
}
const std = (c: string, m: number, r: number) => new MeshStandardMaterial({ color: c, metalness: m, roughness: r });

/* ================================================================== planetary gears */
export function gearRig(): Rig {
  const M = materials(), root = new Group(), g = new Group();
  g.position.y = 1.32;
  root.add(g, blob(4, 1.9));
  const m = 0.036, Zs = 30, Zp = 18, Zr = Zs + 2 * Zp, a = ((Zs + Zp) * m) / 2;
  const sun = new Group(), carrier = new Group(), outer = new Group();
  const cSun = std('#e0a83a', 1, 0.3), cCar = std('#2f7fc4', 0.85, 0.34), cRing = std('#c9ced3', 1, 0.32), cPl = std('#9aa1a8', 1, 0.3);
  sun.add(mesh(gear(Zs, m, 0.34, 0.16), cSun), mesh(new CylinderGeometry(0.15, 0.15, 1.5, 40), cSun, [0, 0, 0.6], [Math.PI / 2, 0, 0]));
  sun.add(mesh(new BoxGeometry(0.05, 0.2, 0.02), M.black, [0, 0.33, 0.18]));
  outer.add(mesh(gear(Zr, m, 0.34, (Zr * m) / 2 + 0.17, true), cRing));
  for (let k = 0; k < 24; k++) outer.add(mesh(new BoxGeometry(0.09, 0.035, 0.3), cRing, [Math.cos((k / 24) * TAU) * ((Zr * m) / 2 + 0.18), Math.sin((k / 24) * TAU) * ((Zr * m) / 2 + 0.18), 0], [0, 0, (k / 24) * TAU]));
  outer.add(mesh(new BoxGeometry(0.05, 0.12, 0.02), M.black, [0, (Zr * m) / 2 + 0.1, 0.18]));
  const planets: Group[] = [];
  const pg = gear(Zp, m, 0.32, 0.1);
  for (let k = 0; k < 3; k++) {
    const q = new Group(), t = (k / 3) * TAU;
    q.position.set(Math.cos(t) * a, Math.sin(t) * a, 0);
    q.add(mesh(pg, cPl), mesh(new CylinderGeometry(0.098, 0.098, 0.5, 28), M.steel, [0, 0, -0.03], [Math.PI / 2, 0, 0]));
    // a dark tooth mark shows that the planets spin
    q.add(mesh(new CylinderGeometry(0.03, 0.03, 0.01, 16), M.black, [0.2, 0, 0.163], [Math.PI / 2, 0, 0]));
    carrier.add(q);
    planets.push(q);
  }
  const plate = new Shape();
  for (let k = 0; k <= 60; k++) {
    const t = (k / 60) * TAU, rr = a * (0.78 + 0.42 * Math.max(0, Math.cos(1.5 * t)) ** 1.2 * 1 + (Math.cos(3 * t) > 0 ? 0.12 * Math.cos(3 * t) : 0));
    if (k) plate.lineTo(Math.cos(t) * rr, Math.sin(t) * rr);
    else plate.moveTo(Math.cos(t) * rr, Math.sin(t) * rr);
  }
  const arm = new Shape().absarc(0, 0, 0.26, 0, TAU);
  carrier.add(mesh(extrude(arm, 0.09, 0.01), cCar, [0, 0, -0.26]));
  for (let k = 0; k < 3; k++) {
    const t = (k / 3) * TAU;
    const b = mesh(new BoxGeometry(a, 0.24, 0.085), cCar, [Math.cos(t) * a * 0.5, Math.sin(t) * a * 0.5, -0.26], [0, 0, t]);
    carrier.add(b, mesh(new CylinderGeometry(0.15, 0.15, 0.085, 32), cCar, [Math.cos(t) * a, Math.sin(t) * a, -0.26], [Math.PI / 2, 0, 0]));
  }
  carrier.add(mesh(new CylinderGeometry(0.2, 0.2, 0.95, 40), cCar, [0, 0, -0.75], [Math.PI / 2, 0, 0]));
  g.add(sun, carrier, outer);
  root.add(mesh(new BoxGeometry(0.9, 0.05, 0.5), M.iron, [0, 0.025, 0]), mesh(new BoxGeometry(0.5, 0.16, 0.26), M.iron, [0, 0.09, 0]));

  type Mode = 'low' | 'direct' | 'over' | 'reverse';
  const st = { mode: 'low' as Mode, s: 0, c: 0, r: 0, rpm: 30 };
  // angular speeds of sun, carrier and ring, with whichever part is driven turning at 1
  const W: Record<Mode, [number, number, number]> = { low: [1, Zs / (Zs + Zr), 0], direct: [1, 1, 1], over: [0, 1, (Zs + Zr) / Zr], reverse: [1, 0, -Zs / Zr] };
  const cur = { s: 1, c: Zs / (Zs + Zr), r: 0 };
  return {
    root,
    shot: { p: [2.4, 1.98, 4.7], t: [0, 1.3, 0], fov: 32 },
    labels: [
      { id: 'sun', title: 'Sun gear', at: wp(g, [0, 0.12, 0.95]), text: `The gold gear in the middle has ${Zs} teeth.` },
      { id: 'planet', title: 'Planet carrier', at: () => planets[0].getWorldPosition(new Vector3()), text: `Three planets of ${Zp} teeth share the load. The blue carrier behind them turns as they walk around the sun.` },
      { id: 'ring', title: 'Ring gear', at: wp(g, [-0.98, 0.74, 0.1]), text: `Teeth on the inside, ${Zr} of them. A brake can hold the ring still, and a clutch can tie it to another part.` },
    ],
    update(dt) {
      const w = W[st.mode], v = (st.rpm / 60) * TAU;
      cur.s = damp(cur.s, w[0], 3, dt);
      cur.c = damp(cur.c, w[1], 3, dt);
      // the ring follows from the other two, so the teeth never slip
      cur.r = (cur.c * (Zs + Zr) - cur.s * Zs) / Zr;
      st.s += cur.s * v * dt;
      st.c += cur.c * v * dt;
      st.r += cur.r * v * dt;
      sun.rotation.z = st.s;
      carrier.rotation.z = st.c;
      outer.rotation.z = st.r + Math.PI / Zr;
      for (const [k, p] of planets.entries()) {
        const t = (k / 3) * TAU;
        // mesh the planet with the sun: opposite direction, half a tooth out of step
        p.rotation.z = -((st.s - st.c) * Zs) / Zp + (t * Zs) / Zp + Math.PI + Math.PI / Zp;
      }
    },
    set(k, v) {
      if (k === 'mode') st.mode = v as Mode;
      if (k === 'rpm') st.rpm = +v;
    },
    read() {
      const r = { low: (Zs + Zr) / Zs, direct: 1, over: Zr / (Zs + Zr), reverse: -Zr / Zs }[st.mode];
      return { ratio: `${Math.abs(r).toFixed(2)} : 1${r < 0 ? ', backwards' : ''}` };
    },
    dispose: () => free(root),
  };
}

/* ================================================================== front suspension */
export function suspensionRig(): Rig {
  const M = materials(), root = new Group(), g = new Group();
  root.add(g);
  const wheelR = 0.62, scale = wheelR / 0.33;
  // inner pivots, lengths and upright of a double wishbone, in the plane of the axle
  const A = new Vector3(-0.62, 0.42, 0), Bp = new Vector3(-0.5, 1.02, 0), la = 1.12, lb = 0.8, up = 0.66;
  const body = new Group();
  g.add(body);
  body.add(mesh(new BoxGeometry(0.5, 0.18, 1.7), M.cast, [-0.92, 0.42, 0]), mesh(new BoxGeometry(0.16, 1.45, 0.62), M.cast, [-0.86, 1.0, 0]), mesh(new CylinderGeometry(0.2, 0.24, 0.12, 40), M.cast, [-0.42, 1.78, 0]), mesh(new BoxGeometry(0.52, 0.1, 0.4), M.cast, [-0.66, 1.76, 0]));
  const wish = (len: number, half: number, r: number, mat: MeshStandardMaterial) => {
    const q = new Group();
    for (const s of [-1, 1]) q.add(mesh(tube([[0, 0, s * half], [len * 0.4, 0, s * half * 0.72], [len, 0, 0]], r, 24), mat), mesh(new CylinderGeometry(r * 1.9, r * 1.9, 0.16, 24), M.rubber, [0, 0, s * half], [Math.PI / 2, 0, 0]));
    q.add(mesh(new SphereGeometry(r * 1.75, 24, 16), M.steel, [len, 0, 0]));
    return q;
  };
  const low = wish(la, 0.42, 0.048, M.alu), high = wish(lb, 0.3, 0.038, M.alu);
  low.position.copy(A);
  high.position.copy(Bp);
  body.add(low, high);
  const knuckle = new Group();
  body.add(knuckle);
  knuckle.add(mesh(tube([[0, 0, 0], [0.06, up * 0.3, 0], [0.05, up * 0.7, 0], [0, up, 0]], 0.062, 24), M.cast), mesh(new CylinderGeometry(0.17, 0.17, 0.2, 40), M.cast, [0.12, up * 0.36, 0], [0, 0, Math.PI / 2]));
  const spinner = new Group();
  spinner.position.set(0.36, up * 0.36, 0);
  knuckle.add(spinner);
  spinner.add(mesh(ring(0.34, 0.12, 0.05), M.iron, [-0.08, 0, 0], [0, Math.PI / 2, 0]));
  const tyre = mesh(lathe([[wheelR * 0.68, -0.2], [wheelR * 0.86, -0.235], [wheelR * 0.97, -0.2], [wheelR, -0.1], [wheelR, 0.1], [wheelR * 0.97, 0.2], [wheelR * 0.86, 0.235], [wheelR * 0.68, 0.2]], 80), M.rubber.clone(), undefined, [0, 0, Math.PI / 2]);
  const tm = tyre.material as MeshStandardMaterial;
  tm.transparent = true;
  tm.opacity = 0.42;
  tm.depthWrite = false;
  tyre.renderOrder = 4;
  spinner.add(tyre, mesh(new CylinderGeometry(wheelR * 0.68, wheelR * 0.68, 0.34, 72, 1, true), M.alu, undefined, [0, 0, Math.PI / 2]));
  (M.alu as MeshStandardMaterial).side = DoubleSide;
  for (let k = 0; k < 5; k++) for (const d of [-0.12, 0.12]) spinner.add(mesh(new BoxGeometry(0.045, wheelR * 0.66, 0.055), M.alu, [0.13, Math.cos((k / 5) * TAU + d) * wheelR * 0.34, Math.sin((k / 5) * TAU + d) * wheelR * 0.34], [(k / 5) * TAU + d, 0, 0]));
  spinner.add(mesh(new CylinderGeometry(0.09, 0.09, 0.08, 32), M.black, [0.14, 0, 0], [0, 0, Math.PI / 2]));
  // damper and spring between the lower arm and the tower
  const strut = new Group(), spring = mesh(tube(Array.from({ length: 141 }, (_, i) => [Math.cos(i * 0.27) * 0.17, i / 140, Math.sin(i * 0.27) * 0.17]), 0.026, 420), M.blue);
  const piston = mesh(new CylinderGeometry(0.03, 0.03, 1, 20), M.steel), pot = mesh(new CylinderGeometry(0.085, 0.085, 0.56, 32), M.black);
  strut.add(spring, piston, pot);
  body.add(strut);
  const tie = mesh(new CylinderGeometry(0.022, 0.022, 1, 14), M.steel);
  body.add(tie);
  // road that rolls underneath
  const road = new Group(), strip: Mesh[] = [];
  const N = 46, RL = 4.6;
  for (let k = 0; k < N; k++) strip.push(mesh(new BoxGeometry(0.95, 0.05, RL / N + 0.004), M.iron));
  road.add(...strip);
  root.add(road, blob(3.6, 4.4, 0.3));

  const st = { bump: 0, bumpTo: 0, road: false, mode: 1, t: 0, zw: 0, vw: 0, zb: 0, vb: 0, camber: 0, roll: 0 };
  const top = new Vector3(-0.42, 1.74, 0), tmp = new Vector3();
  const profile = (z: number) => (st.road ? 0.045 * Math.max(0, Math.sin(z * 2.1)) ** 6 * 1.5 + 0.012 * Math.sin(z * 7.3) : 0);
  function solve(h: number) {
    // rotate the lower arm until the wheel stands at height h, then close the linkage
    const th = Math.asin(Math.max(-0.6, Math.min(0.6, (h - 0.04) / la)));
    const p = new Vector3(A.x + Math.cos(th) * la, A.y + Math.sin(th) * la, 0);
    const dx = Bp.x - p.x, dy = Bp.y - p.y, d = Math.hypot(dx, dy), a = (up * up - lb * lb + d * d) / (2 * d), q = Math.sqrt(Math.max(0, up * up - a * a));
    const mx = p.x + (a * dx) / d, my = p.y + (a * dy) / d;
    const x1 = mx + (q * dy) / d, y1 = my - (q * dx) / d;
    low.rotation.z = th;
    high.rotation.z = Math.atan2(y1 - Bp.y, x1 - Bp.x);
    knuckle.position.copy(p);
    const lean = Math.atan2(x1 - p.x, y1 - p.y);
    knuckle.rotation.z = -lean;
    return lean;
  }
  const rest = solve(0);
  const y0 = (() => {
    knuckle.updateMatrix();
    return new Vector3(0.36, up * 0.36, 0).applyMatrix4(knuckle.matrix).y;
  })();
  g.position.y = wheelR - y0 + 0.05;
  const K = [90, 135, 190], C = [7, 12, 19];
  return {
    root,
    shot: { p: [3.3, 1.9, 3.4], t: [-0.1, 0.95, 0], fov: 32 },
    labels: [
      { id: 'arm', title: 'Two wishbones', at: wp(low, [la * 0.55, 0.06, 0.2]), text: 'The upper arm is shorter than the lower one. When the wheel rises it leans in slightly, which keeps the tyre flat while the body rolls in a bend.' },
      { id: 'damper', title: 'Spring and damper', at: () => strut.localToWorld(new Vector3(0, 0.6, 0)), text: 'The spring carries the weight. The damper turns movement into heat so the wheel does not keep bouncing. Adaptive dampers change their valves in milliseconds.' },
      { id: 'knuckle', title: 'Hub carrier', at: wp(knuckle, [0.05, up * 0.8, 0.07]), text: 'Aluminium saves weight here, where it counts most. Lighter parts below the spring follow the road better.' },
    ],
    update(dt) {
      const h = Math.min(dt, 0.033) / 6;
      for (let i = 0; i < 6; i++) {
        st.t += st.road ? h : 0;
        const r = profile(st.t * 1.9), kt = 900, ks = K[st.mode], cs = C[st.mode], mw = 1, mb = 7;
        const fs = ks * (st.zw - st.zb) + cs * (st.vw - st.vb);
        st.vw += ((kt * (r - st.zw) - fs - 6 * st.vw) / mw) * h;
        st.vb += ((fs - 0.6 * st.vb) / mb) * h;
        st.zw += st.vw * h;
        st.zb += st.vb * h;
      }
      st.bump = damp(st.bump, st.road ? 0 : st.bumpTo, 7, dt);
      const rise = (st.zw - st.zb) + st.bump * scale;
      const lean = solve(rise);
      st.camber = (rest - lean) / RAD;
      g.position.y = wheelR - y0 + 0.05 + (st.road ? st.zb : 0);
      if (st.road) st.roll += (dt * 1.9) / wheelR;
      spinner.rotation.x = st.roll;
      low.updateMatrix();
      const foot = tmp.set(la * 0.52, 0.05, 0).applyMatrix4(low.matrix).clone(), len = foot.distanceTo(top);
      strut.position.copy(foot);
      strut.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), top.clone().sub(foot).normalize());
      spring.position.y = 0.34;
      spring.scale.set(1, len - 0.4, 1);
      piston.position.y = len / 2 + 0.25;
      piston.scale.y = len - 0.5;
      pot.position.y = 0.3;
      knuckle.updateMatrix();
      const e = new Vector3(0.05, up * 0.3, 0.36).applyMatrix4(knuckle.matrix), i = new Vector3(-0.7, 0.62, 0.36);
      tie.position.copy(e).lerp(i, 0.5);
      tie.scale.y = e.distanceTo(i);
      tie.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), e.clone().sub(i).normalize());
      strip.forEach((s, k) => {
        const z = (k / N - 0.5) * RL;
        s.position.set(new Vector3(0.36, 0, 0).applyMatrix4(knuckle.matrix).x, 0.012 + profile(st.t * 1.9 + z) + (st.road ? 0 : st.bump * scale), z);
        s.visible = st.road || Math.abs(z) < 0.7;
      });
    },
    set(k, v) {
      if (k === 'bump') st.bumpTo = +v / 1000;
      if (k === 'road') st.road = !!v;
      if (k === 'mode') st.mode = +v;
    },
    read: () => ({ travel: `${Math.round(((st.zw - st.zb) / scale + st.bump) * 1000)} mm`, camber: `${st.camber > 0 ? '+' : ''}${st.camber.toFixed(1)}°` }),
    dispose: () => free(root),
  };
}

/* ================================================================== brake */
export function brakeRig(): Rig {
  const M = materials(), root = new Group(), g = new Group();
  g.position.y = 1.3;
  root.add(g, blob(3, 2.4));
  const disc = new Group(), face = std('#b9bec3', 0.95, 0.32), R = 1.0;
  const s = new Shape().absarc(0, 0, R, 0, TAU);
  s.holes.push(new Path().absarc(0, 0, 0.56, 0, TAU, true));
  for (let k = 0; k < 24; k++) for (let j = 0; j < 4; j++) {
    const a = (k / 24) * TAU + j * 0.1, r = 0.64 + j * 0.09;
    s.holes.push(new Path().absarc(Math.cos(a) * r, Math.sin(a) * r, 0.016, 0, TAU, true));
  }
  const plate = extrude(s, 0.06, 0.006);
  disc.add(mesh(plate, face, [0, 0, 0.075]), mesh(plate, face, [0, 0, -0.075]));
  const vane = new BoxGeometry(0.4, 0.018, 0.092);
  for (let k = 0; k < 48; k++) disc.add(mesh(vane, face, [Math.cos((k / 48) * TAU) * 0.78, Math.sin((k / 48) * TAU) * 0.78, 0], [0, 0, (k / 48) * TAU + 0.35]));
  const hat = std('#c6cbcf', 0.85, 0.42);
  disc.add(mesh(lathe([[0.2, 0.2], [0.44, 0.2], [0.5, 0.16], [0.5, 0], [0.6, 0], [0.6, -0.03], [0.47, -0.03], [0.46, 0.13], [0.42, 0.165], [0.2, 0.165]], 72), hat, [0, 0, 0.06], [Math.PI / 2, 0, 0]));
  hat.side = DoubleSide;
  for (let k = 0; k < 5; k++) disc.add(mesh(new CylinderGeometry(0.035, 0.035, 0.12, 6), M.steel, [Math.cos((k / 5) * TAU) * 0.33, Math.sin((k / 5) * TAU) * 0.33, 0.28], [Math.PI / 2, 0, 0]));
  g.add(disc, mesh(new CylinderGeometry(0.17, 0.2, 0.7, 40), M.iron, [0, 0, -0.2], [Math.PI / 2, 0, 0]));
  root.add(mesh(new CylinderGeometry(0.09, 0.09, 1.3, 28), M.iron, [0, 0.65, -0.5]), mesh(new CylinderGeometry(0.5, 0.55, 0.05, 56), M.iron, [0, 0.03, -0.5]));
  // caliper halves around the rim of the disc
  const cal = new Group(), arc = (r0: number, r1: number, a: number) => {
    const q = new Shape();
    q.absarc(0, 0, r1, -a, a, false);
    q.absarc(0, 0, r0, a, -a, true);
    q.closePath();
    return q;
  };
  const halves = [1, -1].map((z) => {
    const h = new Group();
    h.add(mesh(extrude(arc(0.62, 1.14, 0.42), 0.17, 0.03), M.blue, [0, 0, z * 0.29]));
    for (const a of [-0.28, 0, 0.28]) h.add(mesh(new CylinderGeometry(0.085, 0.085, 0.05, 32), M.steel, [Math.cos(a) * 0.8, Math.sin(a) * 0.8, z * 0.19], [Math.PI / 2, 0, 0]), mesh(lathe([[0, 0.05], [0.1, 0.05], [0.118, 0.03], [0.122, -0.04], [0, -0.04]], 40), M.blue, [Math.cos(a) * 0.86, Math.sin(a) * 0.86, z * 0.395], [z * Math.PI / 2, 0, 0]));
    for (const a of [-0.36, -0.14, 0.14, 0.36]) h.add(mesh(new CylinderGeometry(0.032, 0.032, 0.05, 6), M.steel, [Math.cos(a) * 1.075, Math.sin(a) * 1.075, z * 0.395], [Math.PI / 2, 0, 0]));
    return h;
  });
  cal.add(...halves, mesh(extrude(arc(1.06, 1.16, 0.4), 0.44, 0.02), M.blue));
  const pads = [1, -1].map((z) => {
    const p = new Group();
    p.add(mesh(extrude(arc(0.62, 0.98, 0.33), 0.05, 0.004), M.black), mesh(extrude(arc(0.61, 1.0, 0.35), 0.02), M.steel, [0, 0, z * 0.034]));
    cal.add(p);
    return { p, z };
  });
  cal.rotation.z = 0.5;
  g.add(cal);
  const st = { v: 0, T: 30, pedal: 0, cer: false, clock: 0, last: 0, stops: 0, run: false };
  const cool = new Color('#000'), warm = new Color('#5c0a00'), fire = new Color('#ff5a14');
  const mass = 1725; // kg, an M4 Competition
  const heat = () => (st.cer ? 5.8 * 800 : 12.6 * 480); // J per K of one front disc
  return {
    root,
    shot: { p: [2.2, 1.85, 3.5], t: [0.1, 1.28, 0], fov: 32 },
    labels: [
      { id: 'disc', title: 'Vented disc', at: wp(g, [-0.55, 0.55, 0.12]), text: 'Two rings with vanes between them. As the wheel turns, the vanes pump air from the hub to the rim and carry heat away.' },
      { id: 'cal', title: 'Six-piston caliper', at: wp(cal, [1.0, 0, 0.42]), text: 'Brake fluid pushes three pistons on each side. The housing has to be very stiff, or it opens up and the pedal goes soft.' },
      { id: 'bell', title: 'Aluminium bell', at: wp(g, [0, 0.3, 0.3]), text: 'The centre is a separate light-alloy part. It saves weight and lets the hot ring grow without warping.' },
    ],
    update(dt) {
      if (st.run) {
        const a = 9.81 * 1.05, v1 = Math.max(0, st.v - a * dt);
        // about a third of the energy goes into each front disc
        st.T += (0.5 * mass * (st.v ** 2 - v1 ** 2) * 0.35) / heat();
        st.v = v1;
        st.last += dt;
        st.pedal = damp(st.pedal, 1, 14, dt);
        if (v1 <= 0) (st.run = false), st.stops++;
      } else st.pedal = damp(st.pedal, 0, 8, dt);
      st.T += (30 - st.T) * dt * (0.014 + st.v * 0.0004);
      disc.rotation.z -= (st.v / 0.34) * dt * 0.14;
      for (const { p, z } of pads) p.position.z = z * (0.158 - 0.014 * st.pedal);
      const k = Math.max(0, Math.min(1, (st.T - 260) / 520));
      face.emissive.copy(cool).lerp(warm, Math.min(1, k * 2.4)).lerp(fire, Math.max(0, k * 1.5 - 0.5));
      face.emissiveIntensity = 0.3 + k * 2.2;
    },
    set(k, v) {
      if (k === 'stop' && !st.run) (st.v = 200 / 3.6), (st.last = 0), (st.run = true);
      if (k === 'ceramic') {
        st.cer = !!v;
        face.color.set(st.cer ? '#6f757b' : '#b9bec3');
        face.metalness = st.cer ? 0.35 : 0.95;
        face.roughness = st.cer ? 0.55 : 0.32;
        st.T = 30;
      }
      if (k === 'cool') st.T = 30;
    },
    read: () => ({ speed: `${Math.round(st.v * 3.6)} km/h`, temp: `${Math.round(st.T)} °C`, time: `${st.last.toFixed(1)} s` }),
    dispose: () => free(root),
  };
}
