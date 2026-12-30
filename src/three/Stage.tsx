import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useEffect, useLayoutEffect } from 'react';
import { NeutralToneMapping, type PerspectiveCamera } from 'three';
import { hallById } from '../data/halls';
import { useStage, type Quality } from '../state/stage';
import { director } from './director';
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
      if (ms > 27 && now > 0.8 && !new URLSearchParams(location.search).has('q')) setDpr(Math.max(0.75, now * 0.8));
      meter.t = meter.n = 0;
    }
  }, 1);
  return null;
}

/** Works out what the room should hold for the current page. */
function useScene() {
  const scene = useStage((s) => s.scene), hall = useStage((s) => s.hall), studio = useStage((s) => s.studio);
  useEffect(() => {
    let spec: SceneSpec | null = null;
    if (scene === 'atrium') spec = { kind: 'atrium', room: 'atrium', key: 'atrium', cars: [{ id: studio }] };
    if (scene === 'studio') spec = { kind: 'studio', room: 'studio', key: 'studio', cars: [{ id: studio, custom: true }] };
    if (scene === 'lab') spec = { kind: 'lab', room: 'studio', key: 'lab', cars: [] };
    if (scene === 'hall') {
      const h = hallById(hall)!;
      spec = { kind: 'hall', room: h.room, key: h.id, cars: h.cars.map((id) => ({ id, config: h.dress?.[id] })) };
    }
    if (spec) void world.show(spec);
  }, [scene, scene === 'hall' ? hall : studio]);
}

export default function Stage() {
  useScene();
  const on = useStage((s) => s.scene !== 'none'), covered = useStage((s) => s.covered);
  return (
    <div className="stage" data-on={on} aria-hidden="true">
      <Canvas
        frameloop={on && !covered ? 'always' : 'never'}
        gl={{ antialias: true, powerPreference: 'high-performance', alpha: false, stencil: false }}
        camera={{ near: 0.05, far: 120, fov: 34, position: [0, 1.5, 9] }}
        dpr={1}
        onCreated={({ gl }) => {
          gl.toneMapping = NeutralToneMapping;
          gl.setClearColor(0xeef0f2);
        }}
      >
        <Runner />
      </Canvas>
    </div>
  );
}
