import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { carById, type Hotspot } from '../data/cars';
import { reducedMotion, useStage } from '../state/stage';
import type { LightState } from '../data/types';
import { fmt, type Vehicle } from '../data/vehicles';
import type { Hinge } from '../three/car';
import { director } from '../three/director';
import { goTo, inspect, isMirror, leaveSeat, openPart, partLabel, project, REAR_ENGINE, size, spot, togglePart, type ViewId } from '../three/views';
import { world } from '../three/world';
import { Icon } from './parts';

/** The moving parts of the car in view, once it is standing on its plinth. */
export function useHinges(id: string): Hinge[] {
  const placed = useStage((s) => s.placed), focus = useStage((s) => s.focus), ready = useStage((s) => s.ready);
  return useMemo(() => {
    const f = world.focused();
    if (!f || f.id !== id) return [];
    const order = ['front_door', 'door_FL', 'door_FR', 'door_RL', 'door_RR', 'hood', 'trunk', 'mirror_L', 'mirror_R'];
    return [...f.rig.hinges].sort((a, b) => order.indexOf(a.name) - order.indexOf(b.name));
  }, [id, placed, focus, ready]);
}

function Switch({ on, onChange, children }: { on: boolean; onChange: (v: boolean) => void; children: ReactNode }) {
  return (
    <button type="button" role="switch" aria-checked={on} className="switch" onClick={() => onChange(!on)}>
      <span>{children}</span>
      <i />
    </button>
  );
}

export function Parts({ id }: { id: string }) {
  const hinges = useHinges(id), open = useStage((s) => s.open), set = useStage((s) => s.set);
  const main = hinges.filter((h) => !isMirror(h)), mirrors = hinges.filter(isMirror);
  const all = main.length > 0 && main.every((h) => open[h.name]);
  return (
    <>
      {main.map((h) => (
        <Switch key={h.name} on={!!open[h.name]} onChange={() => togglePart(h.name)}>{partLabel(id, h)}</Switch>
      ))}
      {mirrors.length > 0 && (
        <Switch on={mirrors.every((h) => open[h.name])} onChange={(v) => mirrors.forEach((h) => openPart(h.name, v ? 1 : 0))}>Mirrors folded</Switch>
      )}
      <button type="button" className="btn quiet wide" onClick={() => set({ open: { ...open, ...Object.fromEntries(main.map((h) => [h.name, all ? 0 : 1])) } })}>
        {all ? 'Close everything' : 'Open everything'}
      </button>
    </>
  );
}

const LAMPS: [keyof LightState, string, string][] = [
  ['drl', 'Daytime lights', 'light_drl'],
  ['head', 'Headlights', 'light_head'],
  ['fog', 'Fog lights', 'light_fog'],
  ['tail', 'Tail lights', 'light_tail'],
  ['brake', 'Brake lights', 'light_brake'],
  ['hazard', 'Hazard lights', 'light_ind'],
];
export function Lamps({ id }: { id: string }) {
  const lights = useStage((s) => s.lights), set = useStage((s) => s.set);
  const hinges = useHinges(id);
  const mats = hinges.length ? world.focused()?.rig.mats : undefined;
  return (
    <>
      {LAMPS.filter(([, , m]) => mats?.has(m)).map(([k, t]) => (
        <Switch key={k} on={lights[k]} onChange={(v) => set({ lights: { ...lights, [k]: v } })}>{t}</Switch>
      ))}
    </>
  );
}

const VIEWS: [ViewId, string][] = [['portrait', 'Three-quarter'], ['front', 'Front'], ['side', 'Side'], ['rear', 'Rear'], ['top', 'From above'], ['wheel', 'Front wheel'], ['engine', 'Engine'], ['boot', 'Boot'], ['driver', 'Driver’s seat'], ['passenger', 'Passenger seat']];
export function Views({ id }: { id: string }) {
  return (
    <div className="chips">
      {VIEWS.map(([v, t]) => (
        <button type="button" key={v} onClick={() => void goTo(v)}>{v === 'boot' && REAR_ENGINE.has(id) && id !== 'i01-i3' && id !== 'isetta-250' ? 'Front lid' : t}</button>
      ))}
    </div>
  );
}

export function Motion() {
  const { autorotate, driving, steer, set } = useStage();
  useEffect(() => {
    director.spin = autorotate && !reducedMotion() ? 0.16 : 0;
  }, [autorotate]);
  return (
    <>
      <Switch on={autorotate} onChange={(v) => set({ autorotate: v })}>Turn around the car</Switch>
      <Switch on={driving} onChange={(v) => set({ driving: v })}>Run the wheels</Switch>
      <label className="slide">
        <span>Steering</span>
        <input type="range" min={-1} max={1} step={0.02} value={-steer} style={{ '--p': `${(1 - steer) * 50}%` } as React.CSSProperties} onChange={(e) => set({ steer: -e.target.value })} onDoubleClick={() => set({ steer: 0 })} />
      </label>
    </>
  );
}

type Pane = 'parts' | 'lights' | 'views' | 'motion';
/** Controls that sit under the car in halls and in the studio. */
export function Dock({ id, room, children }: { id: string; room: string; children?: ReactNode }) {
  const [pane, setPane] = useState<Pane | null>(null);
  const view = useStage((s) => s.view), hotspots = useStage((s) => s.hotspots), night = useStage((s) => !!s.night[room]);
  const { set, toggleNight } = useStage.getState();
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!pane) return;
    const out = (e: PointerEvent) => !ref.current?.contains(e.target as Node) && innerWidth <= 860 && setPane(null);
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setPane(null);
    addEventListener('pointerdown', out);
    addEventListener('keydown', esc);
    return () => {
      removeEventListener('pointerdown', out);
      removeEventListener('keydown', esc);
    };
  }, [pane]);
  const lift = !!pane && view === 'orbit';
  useEffect(() => {
    director.raise(lift && innerWidth <= 860);
    return () => director.raise(false);
  }, [lift]);
  const tab = (p: Pane, icon: string, t: string) => (
    <button type="button" aria-expanded={pane === p} aria-controls="dock-pane" onClick={() => setPane(pane === p ? null : p)}>
      <Icon n={icon} />
      <span>{t}</span>
    </button>
  );
  const seated = view !== 'orbit';
  return (
    <div className="dock" ref={ref}>
      {pane && (
        <div className="dock-pane" id="dock-pane" key={pane}>
          {pane === 'parts' && <Parts id={id} />}
          {pane === 'lights' && <Lamps id={id} />}
          {pane === 'views' && <Views id={id} />}
          {pane === 'motion' && <Motion />}
        </div>
      )}
      <div className="dock-bar" role="toolbar" aria-label="Car controls">
        {tab('parts', 'door', 'Open')}
        {tab('lights', 'light', 'Lights')}
        {tab('views', 'camera', 'Views')}
        {tab('motion', 'wheel', 'Motion')}
        <button type="button" aria-pressed={seated} onClick={() => void (seated ? leaveSeat() : goTo('driver'))}>
          <Icon n="seat" />
          <span>{seated ? 'Get out' : 'Sit in'}</span>
        </button>
        <button type="button" aria-pressed={hotspots} onClick={() => set({ hotspots: !hotspots })}>
          <Icon n="dots" />
          <span>Details</span>
        </button>
        <button type="button" aria-pressed={night} onClick={() => toggleNight(room)}>
          <Icon n={night ? 'sun' : 'moon'} />
          <span>{night ? 'Day' : 'Night'}</span>
        </button>
        {children}
      </div>
    </div>
  );
}

const ALWAYS = new Set<Hotspot['at']>(['engine', 'roof', 'cabin', 'boot']);
/** Markers fixed to points of the car, with the story behind each. */
type P3 = [number, number, number];
/** The main figures, pinned to the car: they turn with it and swap sides so they always face the visitor. */
export function Figures({ v }: { v: Vehicle }) {
  const id = v.model!;
  const on = useStage((s) => s.arrived && !s.hotspots && s.view === 'orbit' && !s.driving), placed = useStage((s) => s.placed);
  const svg = useRef<SVGSVGElement>(null), ul = useRef<HTMLUListElement>(null);
  const list = useMemo(() => {
    const q: { k: string; n: string; u: string }[] = [];
    if (v.ps !== null) q.push({ k: 'engine', n: fmt(v.ps, 'PS')!, u: v.cc ? (v.cc < 950 ? `${v.cc} cc` : `${(v.cc / 1000).toFixed(1)} litres`) : 'peak power' });
    if (v.length !== null) q.push({ k: 'length', n: fmt(v.length, 'mm')!, u: 'nose to tail' });
    if (v.vmax !== null) q.push({ k: 'tail', n: fmt(v.vmax, 'km/h')!, u: 'top speed' });
    if (v.kg !== null) q.push({ k: 'roof', n: fmt(v.kg, 'kg')!, u: 'empty weight' });
    return q;
  }, [v]);
  useEffect(() => {
    if (!on || world.focused()?.id !== id) return;
    const s = size();
    const ends = (k: string, side: 1 | -1): [P3, P3] => {
      if (k === 'length') return [[side * (s.hw + 0.34), 0.01, s.front], [side * (s.hw + 0.34), 0.01, s.rear]];
      const a = spot(k as 'engine' | 'roof' | 'tail');
      if (k === 'engine') return [[0, s.h * 0.62, a[2] - 0.1], [side * -0.25, s.h + 0.34, a[2] + 0.25]];
      if (k === 'roof') return [[0, s.h, a[2]], [side * -0.1, s.h + 0.42, a[2] - 0.2]];
      return [[side * s.hw * 0.5, s.h * 0.62, s.rear + 0.12], [side * s.hw * 0.3, s.h + 0.22, s.rear - 0.35]];
    };
    let n = 0, taken: DOMRect[] = [];
    return world.onFrame(() => {
      const el = ul.current, g = svg.current, cam = director.camera, f = useStage.getState().focus;
      if (!el || !g || !cam || world.focused()?.id !== id) return;
      const c = world.fromCar(f, [0, 0, s.mid])!, l = world.fromCar(f, [1, 0, s.mid])!;
      const side = (cam.position.x - c.x) * (l.x - c.x) + (cam.position.z - c.z) * (l.z - c.z) > 0 ? 1 : -1;
      const fade = Math.max(0, 1 - scrollY / (innerHeight * 0.4));
      el.style.opacity = g.style.opacity = String(fade);
      if (n++ % 24 === 0) taken = ['.nav', '.v-name', '.dock'].flatMap((q) => [...document.querySelectorAll(q)].map((e) => e.getBoundingClientRect())).filter((r) => r.width > 0);
      const put: { left: number; right: number; top: number; bottom: number }[] = [...taken];
      list.forEach((q, i) => {
        const [a, b] = ends(q.k, side), p = project(a, innerWidth, innerHeight), r = project(b, innerWidth, innerHeight);
        const li = el.children[i] as HTMLElement, path = g.children[i] as SVGPathElement;
        if (!p || !r) return;
        const w = li.offsetWidth, h = li.offsetHeight;
        let x = r.x, y = r.y - h / 2 - 6, d = `M${p.x.toFixed(1)} ${p.y.toFixed(1)}L${r.x.toFixed(1)} ${r.y.toFixed(1)}`;
        if (q.k === 'length') {
          // written nearer the far end, on the side of the line that faces away from the car
          const t = p.y > r.y ? 0.7 : 0.3, o = project([side * (s.hw + 0.9), 0.01, s.front + (s.rear - s.front) * t], innerWidth, innerHeight)!;
          const lx = p.x + (r.x - p.x) * t, ly = p.y + (r.y - p.y) * t, e = Math.hypot(r.x - p.x, r.y - p.y) || 1, turn = (o.x - lx) * (r.y - p.y) - (o.y - ly) * (r.x - p.x) > 0 ? 1 : -1, nx = (turn * (r.y - p.y)) / e, ny = (-turn * (r.x - p.x)) / e;
          const off = Math.abs(nx) * (w / 2) + Math.abs(ny) * (h / 2) + 8;
          x = lx + nx * off;
          y = ly + ny * off;
          for (const z of [s.front, s.rear]) {
            const m = project([side * (s.hw + 0.24), 0.01, z], innerWidth, innerHeight)!, k = project([side * (s.hw + 0.44), 0.01, z], innerWidth, innerHeight)!;
            d += `M${m.x.toFixed(1)} ${m.y.toFixed(1)}L${k.x.toFixed(1)} ${k.y.toFixed(1)}`;
          }
        }
        // a label that would cover another one, the menu or the title waits until there is room
        const box = { left: x - w / 2 - 6, right: x + w / 2 + 6, top: y - h / 2 - 2, bottom: y + h / 2 + 2 };
        const free = p.on && r.on && box.left > 0 && box.right < innerWidth && !put.some((o) => box.left < o.right && box.right > o.left && box.top < o.bottom && box.bottom > o.top);
        if (free) put.push(box);
        li.style.opacity = path.style.opacity = free ? '' : '0';
        li.style.transform = `translate(${(x - w / 2).toFixed(1)}px, ${(y - h / 2).toFixed(1)}px)`;
        path.setAttribute('d', d);
      });
    });
  }, [on, id, placed, list]);
  if (!on) return null;
  // the same figures stand in the table below, so screen readers skip these
  return (
    <div className="figures" aria-hidden="true">
      <svg ref={svg}>{list.map((q, i) => <path key={q.k} pathLength={1} style={{ animationDelay: `${i * 0.12}s` }} />)}</svg>
      <ul ref={ul}>{list.map((q, i) => <li key={q.k} data-k={q.k}><span style={{ animationDelay: `${0.35 + i * 0.12}s` }}><b className="num">{q.n}</b>{q.u}</span></li>)}</ul>
    </div>
  );
}

export function Hotspots({ id }: { id: string }) {
  const on = useStage((s) => s.hotspots && s.arrived && s.view === 'orbit'), placed = useStage((s) => s.placed);
  const [active, setActive] = useState<number | null>(null);
  const list = carById(id)!.hotspots;
  const ul = useRef<HTMLOListElement>(null);
  useEffect(() => setActive(null), [id, on]);
  useEffect(() => {
    if (!on || world.focused()?.id !== id) return;
    const at = list.map((h, i) => spot(h.at, i));
    return world.onFrame(() => {
      const el = ul.current;
      if (!el || world.focused()?.id !== id) return;
      const cam = director.camera!.position;
      list.forEach((h, i) => {
        const li = el.children[i] as HTMLElement | undefined, p = project(at[i], innerWidth, innerHeight);
        if (!li || !p) return;
        let near = true;
        if (!ALWAYS.has(h.at)) {
          const w = world.fromCar(useStage.getState().focus, at[i])!, m = world.fromCar(useStage.getState().focus, [0, at[i][1], -world.focused()!.rig.info.wheelbase / 2])!;
          near = (cam.x - w.x) * (w.x - m.x) + (cam.z - w.z) * (w.z - m.z) > 0;
        }
        const show = p.on && near;
        li.style.opacity = show ? '1' : '0';
        li.style.pointerEvents = show ? 'auto' : 'none';
        li.style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px)`;
      });
    });
  }, [on, id, placed, list]);
  const pick = (i: number) => {
    setActive(i);
    void inspect(list[i], i);
  };
  if (!on) return null;
  const h = active === null ? null : list[active];
  return (
    <>
      <ol className="spots" ref={ul}>
        {list.map((q, i) => (
          <li key={q.title}>
            <button type="button" aria-label={q.title} aria-pressed={active === i} onClick={() => pick(i)}><Icon n="plus" /></button>
          </li>
        ))}
      </ol>
      {h && (
        <aside className="spot-card" aria-live="polite" key={h.title}>
          <h3 className="head">{h.title}</h3>
          <p>{h.text}</p>
          <div className="row">
            <button type="button" className="round" aria-label="Previous detail" onClick={() => pick((active! + list.length - 1) % list.length)}><Icon n="left" /></button>
            <button type="button" className="round" aria-label="Next detail" onClick={() => pick((active! + 1) % list.length)}><Icon n="right" /></button>
            <span className="num small">{active! + 1} of {list.length}</span>
            <button type="button" className="round end" aria-label="Close" onClick={() => { setActive(null); void goTo('portrait'); }}><Icon n="close" /></button>
          </div>
        </aside>
      )}
    </>
  );
}
