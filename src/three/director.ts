import CameraControlsImpl from 'camera-controls';
import gsap from 'gsap';
import { MathUtils, PerspectiveCamera, Vector3 } from 'three';
import * as THREE from 'three';
import type { HallInfo } from './assets';
import { reducedMotion } from '../state/stage';

CameraControlsImpl.install({ THREE });

export interface Shot {
  p: [number, number, number];
  t: [number, number, number];
  fov?: number;
}

/** Owns the camera: free orbiting, scripted moves, and scroll-driven paths. */
class Director {
  controls: CameraControlsImpl | null = null;
  camera: PerspectiveCamera | null = null;
  /** vertical field of view asked for on a landscape screen */
  baseFov = 34;
  /** shift of the picture, as a share of the screen, that makes room for a panel */
  shift = { x: 0, y: 0 };
  lifted = { t: 0 };
  private tl: gsap.core.Tween | null = null;
  private room: HallInfo | null = null;
  private limit = 9;
  aspect = 1;
  /** when set, the camera follows this function every frame instead of the visitor */
  rail: ((dt: number) => Shot) | null = null;
  private railP = new Vector3();
  private railT = new Vector3();
  private railLive = false;
  /** the car in view, as an upright box */
  subject: { x: number; y: number; z: number; hx: number; hy: number; hz: number; yaw: number } | null = null;
  /** seated: the camera turns on the spot and the wheel zooms */
  inside: null | 'driver' | 'passenger' = null;
  /** slow turn around the car, radians per second */
  spin = 0;
  held = false;
  /** where the pointer rests on the page, -1..1; the camera leans a few centimetres after it */
  pointer = { x: 0, y: 0 };
  private lean = { x: 0, y: 0 };
  /** the page scrolls over the canvas, so the wheel and vertical swipes belong to the page */
  private paged = false;

  attach(camera: PerspectiveCamera, el: HTMLElement) {
    this.camera = camera;
    const c = new CameraControlsImpl(camera, el);
    c.smoothTime = 0.28;
    c.draggingSmoothTime = 0.11;
    c.minPolarAngle = 0.35;
    c.maxPolarAngle = Math.PI / 2 - 0.015;
    c.dollySpeed = 0.5;
    c.azimuthRotateSpeed = c.polarRotateSpeed = 0.62;
    c.truckSpeed = 0;
    c.mouseButtons.right = CameraControlsImpl.ACTION.NONE;
    c.mouseButtons.middle = CameraControlsImpl.ACTION.NONE;
    c.touches.two = CameraControlsImpl.ACTION.TOUCH_DOLLY;
    c.touches.three = CameraControlsImpl.ACTION.NONE;
    c.addEventListener('controlstart', () => (this.held = true));
    c.addEventListener('controlend', () => (this.held = false));
    this.controls = c;
    this.page(this.paged);
    return () => {
      this.tl?.kill();
      c.dispose();
      this.controls = null;
    };
  }

  page(on: boolean) {
    this.paged = on;
    document.body.toggleAttribute('data-scrolls', on);
    if (this.controls) this.controls.mouseButtons.wheel = on ? CameraControlsImpl.ACTION.NONE : CameraControlsImpl.ACTION.DOLLY;
  }

  setRoom(r: HallInfo | null) {
    this.room = r;
  }

  /** Wider lens on tall screens, so a car still fits between the edges. */
  lens(fov = this.baseFov) {
    const a = this.aspect;
    const want = 2 * Math.atan(Math.tan(MathUtils.degToRad(fov) / 2) * Math.max(1, 1.5 / Math.max(a, 0.42)) ** 0.78);
    return MathUtils.radToDeg(want);
  }

  update(dt: number) {
    const cam = this.camera, c = this.controls;
    if (!cam || !c) return;
    if (this.rail) {
      const s = this.rail(dt);
      const k = this.railLive ? 1 - Math.exp(-dt * 5.5) : 1;
      this.railP.lerp(tmp.set(...s.p), k);
      this.railT.lerp(tmp.set(...s.t), k);
      this.railLive = true;
      c.enabled = false;
      void c.setLookAt(this.railP.x, this.railP.y, this.railP.z, this.railT.x, this.railT.y, this.railT.z, false);
      if (s.fov) this.baseFov += (s.fov - this.baseFov) * k;
    } else this.railLive = false;
    if (this.room && !this.rail && !this.tl?.isActive() && this.inside === null) {
      if (this.spin && !this.held) void c.rotate(this.spin * dt, 0, false);
      const near = this.clear();
      c.minDistance = near;
      c.maxDistance = Math.max(near + 0.2, Math.min(this.limit, this.reach()));
    }
    c.update(dt);
    this.sway(cam, c, dt);
    const f = this.lens();
    if (Math.abs(cam.fov - f) > 0.01) {
      cam.fov = f;
      cam.updateProjectionMatrix();
    }
  }

  /** Parallax: near things slide past far ones as the pointer moves. Applied on top of the orbit, never fed back into it. */
  private sway(cam: PerspectiveCamera, c: CameraControlsImpl, dt: number) {
    const on = !this.held && this.inside === null && !reducedMotion(), k = 1 - Math.exp(-dt * 2.6);
    this.lean.x += ((on ? this.pointer.x : 0) - this.lean.x) * k;
    this.lean.y += ((on ? this.pointer.y : 0) - this.lean.y) * k;
    if (Math.abs(this.lean.x) + Math.abs(this.lean.y) < 1e-3) return;
    const d = cam.position.distanceTo(c.getTarget(tmp));
    if (d < 1) return;
    cam.translateX(this.lean.x * Math.min(d, 9) * 0.017);
    cam.translateY(-this.lean.y * Math.min(d, 9) * 0.009);
    cam.lookAt(tmp);
    cam.updateMatrixWorld();
  }

  /** How far the camera can back away from its target before it meets a wall. */
  private reach() {
    const c = this.controls!, r = this.room!;
    c.getTarget(tmp);
    c.getPosition(tmp2);
    const d = tmp2.sub(tmp).normalize();
    let t = 99;
    if (r.box) {
      const [x0, x1, y0, y1] = r.box;
      if (d.x) t = Math.min(t, ((d.x > 0 ? x1 : x0) - tmp.x) / d.x);
      if (d.z) t = Math.min(t, ((d.z > 0 ? -y0 : -y1) - tmp.z) / d.z);
    } else if (r.radius) {
      const R = r.radius, A = d.x * d.x + d.z * d.z, B = tmp.x * d.x + tmp.z * d.z, C = tmp.x * tmp.x + tmp.z * tmp.z - R * R;
      if (A > 1e-6) t = (-B + Math.sqrt(Math.max(B * B - A * C, 0))) / A;
    }
    if (d.y > 0) t = Math.min(t, (r.height - 0.4 - tmp.y) / d.y);
    return t * 0.93;
  }

  /** Closest the camera may come to its target without entering the car. */
  private clear() {
    const c = this.controls!, b = this.subject;
    if (!b) return 0.8;
    c.getTarget(tmp);
    c.getPosition(tmp2);
    const d = tmp2.sub(tmp).normalize(), cs = Math.cos(b.yaw), sn = Math.sin(b.yaw);
    const turn = (x: number, z: number) => [x * cs - z * sn, x * sn + z * cs];
    const [px, pz] = turn(tmp.x - b.x, tmp.z - b.z), [dx, dz] = turn(d.x, d.z), py = tmp.y - b.y;
    // squeeze to a rounded box: corners of a car are never square
    let t = 99;
    for (const [q, v, h] of [[px, dx, b.hx], [py, d.y, b.hy], [pz, dz, b.hz]] as const) if (Math.abs(v) > 1e-4) t = Math.min(t, ((v > 0 ? h : -h) - q) / v);
    return Math.max(0.35, t * 0.96 + 0.32);
  }

  cut(s: Shot) {
    const c = this.controls;
    if (!c) return;
    this.tl?.kill();
    c.minDistance = 0.01;
    c.maxDistance = 99;
    void c.setLookAt(...s.p, ...s.t, false);
    if (s.fov) this.baseFov = s.fov;
    c.update(0);
  }

  /** Glide to a shot around the subject rather than through it. */
  fly(s: Shot, dur = 1.8, opts: { ease?: string; free?: boolean; flat?: boolean; max?: number } = {}): Promise<void> {
    const c = this.controls;
    if (!c) return Promise.resolve();
    this.tl?.kill();
    if (reducedMotion()) dur = Math.min(dur, 0.01);
    const p0 = c.getPosition(new Vector3()), t0 = c.getTarget(new Vector3());
    const p1 = new Vector3(...s.p), t1 = new Vector3(...s.t);
    const f0 = this.baseFov, f1 = s.fov ?? this.baseFov;
    const a = new Vector3().subVectors(p0, t0), b = new Vector3().subVectors(p1, t1);
    const ra = a.length(), rb = b.length();
    let th0 = Math.atan2(a.x, a.z), th1 = Math.atan2(b.x, b.z);
    if (th1 - th0 > Math.PI) th1 -= 2 * Math.PI;
    if (th1 - th0 < -Math.PI) th1 += 2 * Math.PI;
    const ph0 = Math.acos(MathUtils.clamp(a.y / ra, -1, 1)), ph1 = Math.acos(MathUtils.clamp(b.y / rb, -1, 1));
    const near = t0.distanceTo(t1) < 3.2 && ra > 0.4 && rb > 0.4;
    const lift = near || opts.flat ? 0 : Math.min(1.3, p0.distanceTo(p1) * 0.1);
    c.enabled = false;
    c.minDistance = 0.01;
    c.maxDistance = 99;
    const st = { k: 0 };
    const p = new Vector3(), t = new Vector3();
    return new Promise((done) => {
      this.tl = gsap.to(st, {
        k: 1,
        duration: dur,
        ease: opts.ease ?? 'power2.inOut',
        onUpdate: () => {
          const k = st.k;
          t.lerpVectors(t0, t1, k);
          if (near) {
            const r = MathUtils.lerp(ra, rb, k), th = MathUtils.lerp(th0, th1, k), ph = MathUtils.lerp(ph0, ph1, k);
            p.set(Math.sin(ph) * Math.sin(th), Math.cos(ph), Math.sin(ph) * Math.cos(th)).multiplyScalar(r).add(t);
          } else {
            p.lerpVectors(p0, p1, k);
            if (lift) p.y += Math.sin(Math.PI * k) * lift;
          }
          this.baseFov = MathUtils.lerp(f0, f1, k);
          void c.setLookAt(p.x, p.y, p.z, t.x, t.y, t.z, false);
        },
        onComplete: () => {
          if (opts.free !== false) c.enabled = true;
          this.limit = opts.max ?? 9;
          done();
        },
      });
    });
  }

  /** Sit down at `eye` and look along `ahead`. The view turns on the spot from here on. */
  sit(who: 'driver' | 'passenger', eye: Vector3, ahead: Vector3) {
    const c = this.controls;
    if (!c) return;
    this.tl?.kill();
    this.inside = who;
    const t = ahead.clone().sub(eye).setLength(0.1).add(eye);
    c.minDistance = c.maxDistance = 0.1;
    c.minPolarAngle = 0.75;
    c.maxPolarAngle = 2.15;
    c.azimuthRotateSpeed = c.polarRotateSpeed = -0.34;
    c.mouseButtons.wheel = this.paged ? CameraControlsImpl.ACTION.NONE : CameraControlsImpl.ACTION.ZOOM;
    c.touches.two = CameraControlsImpl.ACTION.TOUCH_ZOOM;
    c.minZoom = 0.85;
    c.maxZoom = 2.6;
    void c.setLookAt(eye.x, eye.y, eye.z, t.x, t.y, t.z, false);
    c.enabled = true;
  }
  /** Undo `sit`, leaving the picture as it is, ready for a move. */
  stand() {
    const c = this.controls;
    if (!c || !this.inside) return;
    const p = c.getPosition(new Vector3()), t = c.getTarget(new Vector3());
    t.sub(p).setLength(1.2).add(p);
    this.inside = null;
    c.minPolarAngle = 0.35;
    c.maxPolarAngle = Math.PI / 2 - 0.015;
    c.azimuthRotateSpeed = c.polarRotateSpeed = 0.62;
    c.mouseButtons.wheel = this.paged ? CameraControlsImpl.ACTION.NONE : CameraControlsImpl.ACTION.DOLLY;
    c.touches.two = CameraControlsImpl.ACTION.TOUCH_DOLLY;
    c.minDistance = 0.01;
    c.maxDistance = 99;
    void c.zoomTo(1, false);
    void c.setLookAt(p.x, p.y, p.z, t.x, t.y, t.z, false);
  }

  /** Slide the picture sideways or up so the subject sits beside a panel. */
  offset(x: number, y: number, dur = 0.9) {
    gsap.to(this.shift, { x, y, duration: reducedMotion() ? 0 : dur, ease: 'power2.inOut', overwrite: true });
  }
  /** On a phone an open panel covers the lower half: hold the car above it. */
  raise(on: boolean) {
    gsap.to(this.lifted, { t: on ? 1 : 0, duration: reducedMotion() ? 0 : 0.6, ease: 'power2.out', overwrite: true });
  }
  applyShift(w: number, h: number) {
    const cam = this.camera;
    if (!cam) return;
    const x = this.shift.x, y = this.shift.y + (Math.min(this.shift.y, -0.24) - this.shift.y) * this.lifted.t;
    if (Math.abs(x) < 1e-4 && Math.abs(y) < 1e-4) {
      if (cam.view?.enabled) cam.clearViewOffset();
      return;
    }
    cam.setViewOffset(w, h, -x * w, -y * h, w, h);
  }
}
const tmp = new Vector3(), tmp2 = new Vector3();
export const director = new Director();
