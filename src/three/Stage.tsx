import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useEffect, useLayoutEffect, useRef } from 'react';
import { NeutralToneMapping, type PerspectiveCamera } from 'three';
import { hallById } from '../data/halls';
import { still, useStage, type Quality } from '../state/stage';
import { director } from './director';
import { togglePart } from './views';
import { world, type SceneSpec } from './world';

const DPR: Record<Quality, number> = { high: 2, medium: 1.5, low: 1 };

function Runner() {
  const { gl, scene, camera, size, setDpr } = useThree();
  const quality = useStage((s) => s.quality);
  useLayoutEffect(() => {
    const a = world.attach(gl, scene);
    const b = director.attach(camera as PerspectiveCamera, gl.domElement);
    return () => {
      a();
      b();
    };
  }, [gl, scene, camera]);
  useEffect(() => {
    director.aspect = size.width / size.height;
    director.applyShift(size.width, size.height);
  }, [size]);
  useEffect(() => setDpr(Math.min(devicePixelRatio, DPR[quality])), [quality, setDpr]);

  // drop resolution when the machine cannot keep up
  const meter = { t: 0, n: 0 };
  useFrame((st, dt) => {
    world.frame(Math.min(dt, 0.05), camera as PerspectiveCamera);
    director.applyShift(st.size.width, st.size.height);
    if (!useStage.getState().ready || dt > 0.4) return;
    meter.t += dt;
    if (++meter.n === 90) {
      const ms = (meter.t / meter.n) * 1000, now = gl.getPixelRatio();
      if (ms > 27 && now > 0.8 && !new URLSearchParams(location.search).has('quality')) setDpr(Math.max(0.75, now * 0.8));
      meter.t = meter.n = 0;
    }
  }, 1);
  return null;
}

/** Works out what the room should hold for the current page. */
function useScene() {
  const visit = useStage((s) => s.visit);
  useEffect(() => {
    const { scene, hall, studio } = useStage.getState();
    let spec: SceneSpec | null = null;
    if (scene === 'atrium') spec = { kind: 'atrium', room: 'atrium', key: 'atrium', cars: [{ id: studio }] };
    if (scene === 'studio') spec = { kind: 'studio', room: 'studio', key: 'studio', cars: [{ id: studio, custom: true }] };
    if (scene === 'lab') spec = { kind: 'lab', room: 'studio', key: 'lab', cars: studio ? [{ id: studio }] : [] };
    if (scene === 'hall') {
      const h = hallById(hall)!;
      spec = { kind: 'hall', room: h.room, key: h.id, cars: h.cars.map((id) => ({ id, config: h.dress?.[id] })) };
    }
    if (spec) void world.show(spec);
  }, [visit]);
}

/** A tap on the car opens or closes the part under the finger; a tap on another car walks to it. */
function usePointer() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current!;
    let x = 0, y = 0, t = 0, last = 0;
    const live = () => {
      const s = useStage.getState();
      return s.ready && s.arrived && (s.scene === 'hall' || s.scene === 'studio') && !director.rail;
    };
    const at = (e: PointerEvent) => {
      const b = el.getBoundingClientRect();
      return world.pick(((e.clientX - b.left) / b.width) * 2 - 1, 1 - ((e.clientY - b.top) / b.height) * 2);
    };
    const down = (e: PointerEvent) => ((x = e.clientX), (y = e.clientY), (t = performance.now()));
    const up = (e: PointerEvent) => {
      if (!live() || Math.hypot(e.clientX - x, e.clientY - y) > 6 || performance.now() - t > 450) return;
      const hit = at(e);
      if (!hit) return;
      const s = useStage.getState();
      if (hit.car.index !== s.focus) s.set({ focus: hit.car.index });
      else if (hit.part) togglePart(hit.part.name);
    };
    const lean = (e: PointerEvent) => {
      if (e.pointerType === 'mouse') director.pointer = { x: (e.clientX / innerWidth) * 2 - 1, y: (e.clientY / innerHeight) * 2 - 1 };
    };
    const move = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || e.buttons || performance.now() - last < 90) return;
      last = performance.now();
      const hit = live() ? at(e) : null;
      el.style.cursor = hit && (hit.part || hit.car.index !== useStage.getState().focus) ? 'pointer' : live() ? 'grab' : '';
    };
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointermove', move);
    addEventListener('pointermove', lean, { passive: true });
    return () => {
      el.removeEventListener('pointerdown', down);
      el.removeEventListener('pointerup', up);
      el.removeEventListener('pointermove', move);
      removeEventListener('pointermove', lean);
    };
  }, []);
  return ref;
}

export default function Stage() {
  useScene();
  const ref = usePointer();
  const on = useStage((s) => s.scene !== 'none'), covered = useStage((s) => s.covered);
  return (
    <div className="stage" ref={ref} data-on={on} data-covered={covered} aria-hidden="true">
      <Canvas
        frameloop={on && !covered ? 'always' : 'never'}
        gl={{ antialias: true, powerPreference: 'high-performance', alpha: still, stencil: false }}
        camera={{ near: 0.05, far: 120, fov: 34, position: [0, 1.5, 9] }}
        dpr={1}
        onCreated={({ gl }) => {
          gl.toneMapping = NeutralToneMapping;
          gl.setClearColor(0xeef0f2);
          gl.domElement.addEventListener('webglcontextlost', () => useStage.getState().set({ error: 'lost' }));
        }}
      >
        <Runner />
      </Canvas>
    </div>
  );
}
