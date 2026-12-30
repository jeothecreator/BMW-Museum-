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
  private tl: gsap.core.Tween | null = null;
  private room: HallInfo | null = null;
  private limit = 9;
  aspect = 1;
  /** when set, the camera follows this function every frame instead of the visitor */
  rail: ((dt: number) => Shot) | null = null;
  private railP = new Vector3();
  private railT = new Vector3();
  private railLive = false;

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
    this.controls = c;
    return () => {
      this.tl?.kill();
      c.dispose();
      this.controls = null;
    };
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
    if (this.room && !this.rail && !this.tl?.isActive() && this.inside === null) c.maxDistance = Math.max(c.minDistance + 0.2, Math.min(this.limit, this.reach()));
    c.update(dt);
    const f = this.lens();
    if (Math.abs(cam.fov - f) > 0.01) {
      cam.fov = f;
      cam.updateProjectionMatrix();
    }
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

  inside: null | 'driver' | 'passenger' = null;

  setLimits(min: number, max: number) {
    if (!this.controls) return;
    this.controls.minDistance = min;
    this.limit = max;
    this.controls.maxDistance = max;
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
  fly(s: Shot, dur = 1.8, opts: { ease?: string; free?: boolean; min?: number; max?: number } = {}): Promise<void> {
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
          } else p.lerpVectors(p0, p1, k);
          this.baseFov = MathUtils.lerp(f0, f1, k);
          void c.setLookAt(p.x, p.y, p.z, t.x, t.y, t.z, false);
        },
        onComplete: () => {
          if (opts.free !== false) c.enabled = true;
          if (opts.min !== undefined) this.setLimits(opts.min, opts.max ?? 9);
          done();
        },
      });
    });
  }

  /** Slide the picture sideways or up so the subject sits beside a panel. */
  offset(x: number, y: number, dur = 0.9) {
    gsap.to(this.shift, { x, y, duration: reducedMotion() ? 0 : dur, ease: 'power2.inOut', overwrite: true });
  }
  applyShift(w: number, h: number) {
    const cam = this.camera;
    if (!cam) return;
    if (Math.abs(this.shift.x) < 1e-4 && Math.abs(this.shift.y) < 1e-4) {
      if (cam.view?.enabled) cam.clearViewOffset();
      return;
    }
    cam.setViewOffset(w, h, -this.shift.x * w, -this.shift.y * h, w, h);
  }
}
const tmp = new Vector3(), tmp2 = new Vector3();
export const director = new Director();
