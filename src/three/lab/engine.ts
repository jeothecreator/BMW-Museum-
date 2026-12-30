import { BoxGeometry, Color, CylinderGeometry, Group, Mesh, MeshBasicMaterial, Path, Shape, TorusGeometry, Vector3 } from 'three';
import type { EngineDef } from '../../data/engines';
import { blob, damp, extrude, free, lathe, materials, mesh, tube, type Label, type Rig } from './kit';

const K = 3; // three times life size
const RAD = Math.PI / 180;

/** A working engine built from its bore, stroke, layout and firing order. */
export function engineRig(e: EngineDef): Rig {
  const M = materials(), root = new Group(), motor = new Group();
  root.add(motor);
  const n = e.order.length, vee = e.layout !== 'I6', per = vee ? n / 2 : n;
  const B = (e.bore / 1000) * K, S = (e.stroke / 1000) * K, r = S / 2, L = S * 1.62, pitch = B * 1.09;
  const deck = r + L + B * 0.42; // crank centre to the top of the block
  const span = pitch * per, x0 = -(span - pitch) / 2;
  // crank angle at which each cylinder fires
  const fire = new Array<number>(n);
  const step = 720 / n;
  e.order.forEach((c, k) => (fire[c - 1] = e.layout === 'V10' ? Math.floor(k / 2) * 144 + (k % 2) * 90 : k * step));
  const bank = (i: number) => (vee ? (i < per ? -45 : 45) : 0);

  /* ---- crankshaft */
  const crank = new Group();
  const pins = new Array<number>(per);
  for (let i = 0; i < per; i++) pins[i] = bank(i) - fire[i];
  const rMain = B * 0.32, rPin = B * 0.27, web = B * 0.17;
  const ax: [number, number, number] = [0, 0, Math.PI / 2];
  for (let i = 0; i <= per; i++) crank.add(mesh(new CylinderGeometry(rMain, rMain, pitch * 0.32, 32), M.steel, [x0 - pitch / 2 + i * pitch, 0, 0], ax));
  const w = new Shape();
  w.moveTo(-rPin * 1.25, r + rPin * 0.6);
  w.quadraticCurveTo(0, r + rPin * 1.9, rPin * 1.25, r + rPin * 0.6);
  w.lineTo(rMain * 1.35, -rMain * 0.3);
  w.quadraticCurveTo(r * 1.35 + rMain, -r * 0.55, r * 0.75, -r * 1.25);
  w.quadraticCurveTo(0, -r * 1.75, -r * 0.75, -r * 1.25);
  w.quadraticCurveTo(-r * 1.35 - rMain, -r * 0.55, -rMain * 1.35, -rMain * 0.3);
  const wg = extrude(w, web, 0.008);
  wg.rotateY(Math.PI / 2);
  for (let i = 0; i < per; i++) {
    const g = new Group();
    g.position.x = x0 + i * pitch;
    g.rotation.x = pins[i] * RAD;
    g.add(mesh(wg, M.forged, [-pitch * 0.29, 0, 0]), mesh(wg, M.forged, [pitch * 0.29, 0, 0]));
    g.add(mesh(new CylinderGeometry(rPin, rPin, pitch * 0.5, 28), M.steel, [0, r, 0], ax));
    crank.add(g);
  }
  const fly = mesh(new CylinderGeometry(B * 1.35, B * 1.35, B * 0.22, 72), M.iron, [x0 + span - pitch / 2 + B * 0.26, 0, 0], ax);
  const teeth = mesh(new TorusGeometry(B * 1.36, B * 0.05, 8, 96), M.steel, [fly.position.x, 0, 0], [0, Math.PI / 2, 0]);
  const pulley = mesh(lathe([[0, -0.06], [B * 0.75, -0.06], [B * 0.75, -0.03], [B * 0.68, -0.015], [B * 0.68, 0.015], [B * 0.75, 0.03], [B * 0.75, 0.06], [0, 0.06]]), M.black, [x0 - pitch / 2 - B * 0.42, 0, 0], ax);
  crank.add(fly, teeth, pulley);
  motor.add(crank);

  /* ---- shared shapes */
  const rp = B / 2 - 0.004, hp = B * 0.62;
  const pistonG = lathe([[0, hp * 0.42], [rp * 0.62, hp * 0.4], [rp * 0.8, hp * 0.46], [rp, hp * 0.46], [rp, hp * 0.37], [rp * 0.95, hp * 0.37], [rp * 0.95, hp * 0.32], [rp, hp * 0.32], [rp, hp * 0.25], [rp * 0.95, hp * 0.25], [rp * 0.95, hp * 0.2], [rp, hp * 0.2], [rp, hp * 0.12], [rp * 0.95, hp * 0.12], [rp * 0.95, hp * 0.05], [rp, hp * 0.05], [rp, -hp * 0.44], [rp * 0.86, -hp * 0.5], [rp * 0.84, 0], [0, 0.0]], 56);
  const ringG = lathe([[rp * 0.96, -0.007], [rp + 0.003, -0.007], [rp + 0.003, 0.007], [rp * 0.96, 0.007], [rp * 0.96, -0.007]], 56);
  const rod = new Shape();
  const be = rPin * 1.55, se = rPin * 0.95;
  rod.absarc(0, 0, be, Math.PI * 0.68, Math.PI * 0.32, false);
  rod.lineTo(se * 0.75, L - se * 0.7);
  rod.absarc(0, L, se, -Math.PI * 0.25, Math.PI * 1.25, false);
  rod.closePath();
  rod.holes.push(new Path().absarc(0, 0, rPin * 1.03, 0, Math.PI * 2, true), new Path().absarc(0, L, se * 0.58, 0, Math.PI * 2, true));
  const slot = new Path();
  slot.moveTo(-be * 0.34, be * 1.35);
  slot.lineTo(-se * 0.32, L - se * 1.6);
  slot.lineTo(se * 0.32, L - se * 1.6);
  slot.lineTo(be * 0.34, be * 1.35);
  const rodG = extrude(rod, pitch * 0.19, 0.006);
  rodG.rotateY(Math.PI / 2);
  const pinG = new CylinderGeometry(se * 0.56, se * 0.56, B * 0.78, 20);
  const vr = B * 0.185;
  const valveG = lathe([[0, -0.006], [vr, -0.004], [vr, 0.006], [vr * 0.45, vr * 0.42], [vr * 0.17, vr * 0.95], [vr * 0.17, B * 0.92], [0, B * 0.92]], 24);
  const springG = tube(Array.from({ length: 60 }, (_, i) => [Math.cos(i * 0.62) * vr * 0.62, (i / 59) * B * 0.32, Math.sin(i * 0.62) * vr * 0.62]), 0.0085, 180);
  const lobe = new Shape();
  const cb = B * 0.15;
  lobe.absarc(0, 0, cb, Math.PI * 0.95, Math.PI * 0.05, false);
  lobe.quadraticCurveTo(cb * 0.75, cb * 1.35, 0, cb * 1.72);
  lobe.quadraticCurveTo(-cb * 0.75, cb * 1.35, Math.cos(Math.PI * 0.95) * cb, Math.sin(Math.PI * 0.95) * cb);
  const lobeG = extrude(lobe, B * 0.12, 0.004);
  lobeG.rotateY(Math.PI / 2);
  const chamberG = new CylinderGeometry(rp * 0.985, rp * 0.985, 1, 40);
  chamberG.translate(0, 0.5, 0);
  const linerG = new CylinderGeometry(B / 2 + 0.012, B / 2 + 0.012, S * 1.28, 48, 1, true);

  /* ---- cylinders */
  const banks: Group[] = [], heads: Group[] = [], shafts: { g: Group; ex: boolean; bankAt: number }[] = [];
  const cyl: { piston: Group; rodAt: Group; slide: Group; valves: { v: Mesh; s: Mesh; ex: boolean }[]; gas: Mesh; i: number }[] = [];
  const tilt = 0.27;
  for (let b = 0; b < (vee ? 2 : 1); b++) {
    const g = new Group();
    g.rotation.x = (vee ? (b ? 45 : -45) : 0) * RAD;
    const off = vee ? (b ? 1 : -1) * pitch * 0.1 : 0;
    const head = new Group();
    g.add(head);
    const xs = Array.from({ length: per }, (_, i) => x0 + i * pitch + off);
    for (const [k, x] of xs.entries()) {
      const i = b * per + k;
      const slide = new Group();
      slide.position.x = x;
      const piston = new Group();
      piston.add(mesh(pistonG, M.alu), mesh(ringG, M.iron, [0, hp * 0.345, 0]), mesh(ringG, M.iron, [0, hp * 0.225, 0]), mesh(ringG, M.steel, [0, hp * 0.085, 0]), mesh(pinG, M.steel, undefined, ax));
      const rodAt = new Group();
      rodAt.add(mesh(rodG, M.forged));
      const gas = mesh(chamberG, new MeshBasicMaterial({ color: '#5aa8ff', transparent: true, opacity: 0.3, depthWrite: false, toneMapped: false }));
      gas.renderOrder = 2;
      slide.add(piston, rodAt);
      const fixed = new Group();
      fixed.position.x = x;
      const liner = mesh(linerG, M.ghost, [0, deck - (S * 1.28) / 2, 0]);
      liner.renderOrder = 5;
      fixed.add(liner, gas);
      const valves: (typeof cyl)[number]['valves'] = [];
      for (const ex of [false, true]) for (const s of [-1, 1]) {
        const h = new Group();
        h.position.set(s * vr * 1.12, deck + 0.012, (ex ? 1 : -1) * vr * 1.1);
        h.rotation.x = (ex ? 1 : -1) * tilt;
        const v = mesh(valveG, ex ? M.forged : M.steel), sp = mesh(springG, M.iron, [0, B * 0.52, 0]);
        h.add(v, sp);
        head.add(h);
        h.position.x += x;
        valves.push({ v, s: sp, ex });
      }
      g.add(slide, fixed);
      cyl.push({ piston, rodAt, slide, valves, gas, i });
    }
    for (const ex of [false, true]) {
      const s = new Group(), h = B * 0.92 + cb * 1.05;
      s.position.set(0, deck + 0.012 + Math.cos(tilt) * h, (ex ? 1 : -1) * (vr * 1.1 + Math.sin(tilt) * h));
      s.add(mesh(new CylinderGeometry(cb * 0.62, cb * 0.62, span * 1.05, 24), M.steel, [off, 0, 0], ax));
      s.add(mesh(new CylinderGeometry(B * 0.34, B * 0.34, B * 0.14, 40), M.iron, [x0 - pitch / 2 - B * 0.12, 0, 0], ax));
      for (const [k, x] of xs.entries()) for (const q of [-1, 1]) {
        const l = mesh(lobeG, M.steel, [x + q * vr * 1.12, 0, 0]);
        // the lobe points at its valve when that valve is wide open
        l.rotation.x = -((fire[b * per + k] + (ex ? 250 : 470)) / 2) * RAD;
        s.add(l);
      }
      head.add(s);
      shafts.push({ g: s, ex, bankAt: b });
    }
    const headW = B * 1.75, shell = mesh(new BoxGeometry(span * 1.04, B * 0.62, headW), M.ghost, [off, deck + B * 0.36, 0]);
    shell.renderOrder = 6;
    head.add(shell);
    motor.add(g);
    banks.push(g);
    heads.push(head);
  }

  /* ---- block and sump */
  const block = new Group();
  const bw = B * 1.42;
  for (let b = 0; b < banks.length; b++) {
    const box = mesh(new BoxGeometry(span * 1.04, deck - r * 1.1, bw), M.ghost, [0, (deck + r * 1.1) / 2, 0]);
    box.renderOrder = 6;
    banks[b].add(box);
  }
  const sump = new Group();
  const pan = new Shape();
  const pw = r * 2.4;
  pan.moveTo(-pw, 0);
  pan.lineTo(-pw * 0.86, -r * 1.7);
  pan.quadraticCurveTo(-pw * 0.8, -r * 2.05, -pw * 0.6, -r * 2.05);
  pan.lineTo(pw * 0.6, -r * 2.05);
  pan.quadraticCurveTo(pw * 0.8, -r * 2.05, pw * 0.86, -r * 1.7);
  pan.lineTo(pw, 0);
  const inner = new Path();
  inner.moveTo(-pw * 0.93, -0.01);
  inner.lineTo(-pw * 0.8, -r * 1.68);
  inner.lineTo(-pw * 0.56, -r * 1.97);
  inner.lineTo(pw * 0.56, -r * 1.97);
  inner.lineTo(pw * 0.8, -r * 1.68);
  inner.lineTo(pw * 0.93, -0.01);
  pan.holes.push(inner);
  const panG = extrude(pan, span * 1.04, 0.004);
  panG.rotateY(Math.PI / 2);
  sump.add(mesh(panG, M.cast));
  motor.add(block, sump);

  /* ---- timing chain */
  for (let b = 0; b < banks.length; b++) {
    const x = x0 - pitch / 2 - B * 0.12, h = B * 0.92 + cb * 1.05, cy = deck + Math.cos(tilt) * h, cz = vr * 1.1 + Math.sin(tilt) * h, R = B * 0.34;
    const pts: [number, number, number][] = [[x, -rMain * 0.9, 0], [x, 0, rMain], [x, cy * 0.5, cz * 0.75], [x, cy, cz + R], [x, cy + R, cz], [x, cy + R * 0.7, 0], [x, cy + R, -cz], [x, cy, -cz - R], [x, cy * 0.5, -cz * 0.75], [x, 0, -rMain]];
    heads[b].add(mesh(tube(pts, 0.013, 160, true), M.iron));
  }

  /* ---- air: one throttle per cylinder, or turbochargers */
  const breath = new Group(), turbos = new Group(), flaps: Mesh[] = [], wheels: Group[] = [];
  motor.add(breath, turbos);
  const portY = deck + B * 0.42;
  const place = (b: number, p: [number, number, number]) => new Vector3(...p).applyAxisAngle(new Vector3(1, 0, 0), (vee ? (b ? 45 : -45) : 0) * RAD);
  if (e.air === 'Naturally aspirated') {
    for (const c of cyl) {
      const b = Math.floor(c.i / per), x = c.slide.position.x, side = vee ? (b ? -1 : 1) : -1;
      const a = place(b, [x, portY, side * B * 0.8]), top = vee ? new Vector3(x, deck * 0.98 + B * 1.75, side * B * -0.42) : new Vector3(x, portY + B * 0.62, -B * 1.75);
      const mid = a.clone().lerp(top, 0.5).add(new Vector3(0, vee ? -B * 0.05 : -B * 0.12, vee ? 0 : -B * 0.12));
      breath.add(mesh(tube([a, mid, top].map((q) => q.toArray() as [number, number, number]), B * 0.25, 24), M.cast));
      const dir = top.clone().sub(mid).normalize(), horn = new Group();
      horn.position.copy(top);
      horn.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), dir);
      horn.add(mesh(lathe([[B * 0.25, -0.02], [B * 0.25, B * 0.22], [B * 0.29, B * 0.34], [B * 0.38, B * 0.4], [B * 0.4, B * 0.4]], 40), M.alu));
      (horn.children[0] as Mesh).material = M.alu.clone();
      ((horn.children[0] as Mesh).material as typeof M.alu).side = 2;
      const f = mesh(new CylinderGeometry(B * 0.24, B * 0.24, 0.008, 32), M.brass, [0, B * 0.06, 0]);
      horn.add(f);
      flaps.push(f);
      breath.add(horn);
    }
  } else {
    const count = e.air === 'Twin turbo' ? 2 : 1, R = B * (count === 2 ? 0.56 : 0.72);
    breath.add(mesh(new BoxGeometry(span * 0.94, B * 0.7, B * 0.62), M.black, [0, portY + B * 0.1, -B * 1.85]));
    for (const c of cyl) breath.add(mesh(tube([[c.slide.position.x, portY, -B * 0.85], [c.slide.position.x, portY + B * 0.04, -B * 1.6]], B * 0.23, 8), M.cast));
    for (let t = 0; t < count; t++) {
      const cx = count === 2 ? (t ? 1 : -1) * span * 0.25 : 0, g = new Group();
      g.position.set(cx, portY - B * 0.75, B * 2.05);
      const snail = (mat: typeof M.iron, sx: number) => {
        const q = new Group();
        for (let k = 0; k < 14; k++) {
          const a0 = (k / 14) * Math.PI * 1.9, a1 = ((k + 1.12) / 14) * Math.PI * 1.9, rr = R * (0.24 + 0.2 * (k / 14));
          q.add(mesh(tube([a0, (a0 + a1) / 2, a1].map((a) => [0, Math.sin(a) * (R * 0.78 + rr * 0.5), Math.cos(a) * (R * 0.78 + rr * 0.5)]), rr, 4), mat));
        }
        q.add(mesh(new CylinderGeometry(R * 0.5, R * 0.56, R * 0.55, 40, 1, true), mat, [sx * R * 0.42, 0, 0], ax));
        q.position.x = sx * R * 0.62;
        return q;
      };
      g.add(snail(M.iron, 1), snail(M.alu, -1));
      g.add(mesh(new CylinderGeometry(R * 0.3, R * 0.3, R * 0.9, 24), M.cast, undefined, ax));
      const wh = new Group();
      for (const sx of [-1, 1]) for (let k = 0; k < 9; k++) {
        const bl = mesh(new BoxGeometry(R * 0.28, R * 0.4, 0.006), sx > 0 ? M.forged : M.steel, [sx * R * 0.92, 0, 0]);
        bl.geometry.translate(0, R * 0.22, 0);
        bl.rotation.set((k / 9) * Math.PI * 2, 0.5 * sx, 0);
        wh.add(bl);
      }
      wh.add(mesh(new CylinderGeometry(0.02, 0.02, R * 2.4, 12), M.steel, undefined, ax));
      g.add(wh);
      wheels.push(wh);
      const own = cyl.filter((c) => (count === 1 ? true : (c.i < 3) === (t === 0)));
      for (const c of own) turbos.add(mesh(tube([[c.slide.position.x, portY, B * 0.85], [c.slide.position.x, portY - B * 0.08, B * 1.35], [cx + R * 0.62 + (c.slide.position.x - cx) * 0.35, portY - B * 0.4, B * 1.72], [cx + R * 0.62, portY - B * 0.75, B * 2.05 - R * 0.85]], B * 0.17, 28), M.iron));
      turbos.add(g);
    }
  }

  const y0 = r * 2.05 + 0.34;
  motor.position.y = y0;
  for (const x of [-0.42, 0.42]) root.add(mesh(new CylinderGeometry(0.035, 0.035, 0.34, 20), M.steel, [x * span, 0.17, 0]), mesh(new CylinderGeometry(0.16, 0.18, 0.02, 40), M.steel, [x * span, 0.012, 0]));
  root.add(blob(span * 1.7, B * 9));

  /* ---- motion */
  const st = { a: 20, rpm: 2400, boom: 0, boomTo: 0, shell: 1, shellTo: 1, gas: true };
  const hot = new Color('#ff7a1c'), cold = new Color('#5aa8ff'), press = new Color('#3f6bff'), burnt = new Color('#8b8f94');
  const lift = (c: number, at: number) => {
    const d = Math.abs(((c - at + 1080) % 720) - 360);
    return d < 122 ? Math.cos((d / 122) * (Math.PI / 2)) ** 1.5 * B * 0.14 : 0;
  };
  function pose() {
    crank.rotation.x = st.a * RAD;
    for (const s of shafts) s.g.rotation.x = (s.ex ? 1 : -1) * tilt + (st.a / 2) * RAD + Math.PI;
    const ex = st.boom;
    for (const c of cyl) {
      const c0 = (((st.a - fire[c.i]) % 720) + 720) % 720, th = c0 * RAD;
      const pz = r * Math.sin(th), py = r * Math.cos(th), y = py + Math.sqrt(L * L - pz * pz);
      c.piston.position.set(0, y, 0);
      c.rodAt.position.set(0, py, pz);
      c.rodAt.rotation.x = Math.atan2(-pz, y - py);
      c.slide.position.y = ex * B * 1.35;
      const top = deck, crown = y + hp * 0.42, h = Math.max(0.004, top - crown);
      const m = c.gas.material as MeshBasicMaterial;
      c.gas.position.y = crown;
      c.gas.scale.y = h;
      if (c0 < 180) m.color.copy(hot).lerp(burnt, c0 / 180), (m.opacity = 0.85 * (1 - c0 / 200));
      else if (c0 < 360) m.color.copy(burnt), (m.opacity = 0.16);
      else if (c0 < 540) m.color.copy(cold), (m.opacity = 0.34);
      else m.color.copy(cold).lerp(press, (c0 - 540) / 180), (m.opacity = 0.34 + 0.3 * ((c0 - 540) / 180));
      c.gas.visible = st.gas && ex < 0.05;
      for (const v of c.valves) {
        const d = lift(c0, v.ex ? 250 : 470);
        v.v.position.y = -d;
        v.s.scale.y = 1 - d / (B * 0.32);
      }
    }
    heads.forEach((h) => (h.position.y = ex * B * 2.6));
    breath.position.set(0, ex * B * (vee ? 5.1 : 2.6), vee ? 0 : -ex * B * 1.4);
    turbos.position.set(0, ex * B * 1.4, ex * B * 1.5);
    sump.position.y = -ex * B * 0.55;
    motor.position.y = y0 + ex * B * 0.55;
    M.ghost.opacity = 0.17 * (1 - ex * 0.65);
  }
  const top = deck + B * 1.2, wp = (x: number, y: number, z: number, b = 0) => () => {
    const v = banks[b] ? new Vector3(x, y, z).applyMatrix4(banks[b].matrixWorld) : new Vector3(x, y, z);
    return v;
  };
  const anchors: Record<string, () => Vector3> = {
    crank: () => new Vector3(x0 - pitch / 2, 0, 0).applyMatrix4(crank.matrixWorld),
    piston: () => cyl[0].piston.getWorldPosition(new Vector3()),
    cams: () => new Vector3(x0 + pitch * (per - 1), 0, 0).applyMatrix4(shafts[1].g.matrixWorld),
    block: wp(x0 + pitch * (per - 0.6), deck * 0.72, bw / 2),
    head: () => new Vector3(x0 + pitch, deck + B * 0.35, B * 0.87).applyMatrix4(heads[0].matrixWorld),
    sump: () => new Vector3(0, -r * 1.4, r * 2).applyMatrix4(sump.matrixWorld),
    air: () => new Vector3(x0 + pitch * 1.5, vee ? deck + B * 1.9 : portY + B * 0.5, vee ? B * 0.4 : -B * 1.8).applyMatrix4(breath.matrixWorld),
    turbo: () => (wheels[0] ? wheels[0].getWorldPosition(new Vector3()) : new Vector3()),
  };
  const MAP: Record<string, string[]> = { b58: ['block', 'air', 'head'], s58: ['head', 'turbo', 'crank'], s55: ['air', 'sump', 'crank'], n55: ['turbo', 'head', 'cams'], s54: ['air', 'cams', 'piston'], s65: ['piston', 'block', 'sump'], s85: ['block', 'air', 'crank'] };
  const labels: Label[] = e.points.map(([title, text], i) => ({ id: title, title, text, at: anchors[MAP[e.id][i]] }));
  pose();
  return {
    root, labels,
    shot: { p: [2.7, 1.9, 3.5], t: [0, y0 + top * 0.42 + 0.16, 0], fov: 32 },
    update(dt) {
      // shown sixty times slower than life, or the pistons would be a blur
      st.a = (st.a + ((st.rpm * 6) / 60) * dt) % 720;
      st.boom = damp(st.boom, st.boomTo, 4, dt);
      for (const q of wheels) q.rotateX(dt * (2 + st.rpm / 500));
      for (const f of flaps) f.rotation.x = 0.12 + (st.rpm / e.redline) * 1.3;
      pose();
    },
    set(k, v) {
      if (k === 'rpm') st.rpm = +v;
      if (k === 'explode') st.boomTo = +v;
      if (k === 'gas') st.gas = !!v;
    },
    read: () => ({ piston: `${((2 * e.stroke * st.rpm) / 60000).toFixed(1)} m/s`, sparks: `${Math.round((st.rpm * n) / 2 / 60)} a second` }),
    dispose: () => free(root),
  };
}
