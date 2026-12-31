import { at } from '../base';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { useParams } from 'react-router-dom';
import { Vector3 } from 'three';
import { ENGINES } from '../data/engines';
import { vehicle } from '../data/vehicles';
import { useStage } from '../state/stage';
import { director } from '../three/director';
import { aeroRig, hybridRig, motorRig, xdriveRig } from '../three/lab/drive';
import { engineRig } from '../three/lab/engine';
import type { Rig } from '../three/lab/kit';
import { brakeRig, gearRig, suspensionRig, turboRig } from '../three/lab/parts';
import { reset } from '../three/views';
import { world } from '../three/world';
import { Go, Icon, useTitle, useTone } from '../ui/parts';
import { slip, travel } from '../ui/veil';
import NotFound from './NotFound';

const TOPICS = [
  { id: 'engines', name: 'Engines', title: 'Inside the engine', text: 'Seven engines built from their real bore, stroke and firing order. Drag to look around, then take one apart.' },
  { id: 'turbo', name: 'Turbocharging', title: 'Borrowed energy', text: 'Exhaust gas drives a wheel, the wheel drives a second one, and that one pushes more air into the engine.' },
  { id: 'transmission', name: 'Transmission', title: 'One gear set, four ways to use it', text: 'An automatic gearbox never slides gears apart. It holds or joins parts of a set like this one. BMW’s eight-speed has four sets.' },
  { id: 'suspension', name: 'Suspension', title: 'Keeping the tyre flat', text: 'The double-wishbone layout BMW uses at the front of its larger cars, starting with the second X5 of 2006.' },
  { id: 'brakes', name: 'Brakes', title: 'Speed into heat', text: 'A brake is a heat store. Stop from 200 km/h a few times in a row and watch what the disc has to swallow.' },
  { id: 'aerodynamics', name: 'Aerodynamics', title: 'Air has weight', text: 'The lines follow the shape of the M4 in this room. They explain the idea and are not a wind-tunnel measurement.' },
  { id: 'xdrive', name: 'xDrive', title: 'Four driven wheels', text: 'A clutch in the transfer case decides, many times a second, how much torque goes to the front axle.' },
  { id: 'hybrid', name: 'Hybrid', title: 'Two sources, one car', text: 'The i8 put an engine behind the seats and a motor in the nose, with the battery between them.' },
  { id: 'electric', name: 'Electric drive', title: 'A field that travels', text: 'BMW’s fifth-generation motor makes its magnetism with copper and current instead of magnets.' },
] as const;
type Topic = (typeof TOPICS)[number]['id'];
const BUILD: Record<Exclude<Topic, 'engines'>, () => Rig> = { turbo: turboRig, transmission: gearRig, suspension: suspensionRig, brakes: brakeRig, aerodynamics: aeroRig, xdrive: xdriveRig, hybrid: hybridRig, electric: motorRig };

export default function Engineering() {
  const { topic = 'engines' } = useParams();
  const t = TOPICS.find((q) => q.id === topic);
  return t ? <Lab topic={t} /> : <NotFound />;
}

function Lab({ topic }: { topic: (typeof TOPICS)[number] }) {
  const aero = topic.id === 'aerodynamics';
  const [eng, setEng] = useState(ENGINES[0].id);
  const e = ENGINES.find((q) => q.id === eng)!;
  const ready = useStage((s) => s.ready), night = useStage((s) => !!s.night.lab);
  const [rig, setRig] = useState<Rig | null>(null);
  const [active, setActive] = useState<string | null>(null);
  const marks = useRef<HTMLOListElement>(null), panel = useRef<HTMLElement>(null);
  const first = useRef(true);
  useTone('lab');
  useTitle(topic.name);

  useEffect(() => {
    reset();
    useStage.getState().enter('lab', { studio: aero ? 'g82-m4' : '' });
    first.current = true;
  }, [aero]);
  useEffect(
    () => () => {
      reset();
      director.offset(0, 0, 0);
    },
    [],
  );
  useEffect(() => {
    const f = () => director.offset(innerWidth > 860 ? 0.17 : 0, innerWidth > 860 ? 0.05 : -0.22, 0);
    f();
    addEventListener('resize', f);
    return () => removeEventListener('resize', f);
  }, []);

  useEffect(() => {
    if (!ready) return;
    const q = topic.id === 'engines' ? engineRig(e) : BUILD[topic.id]();
    if (!aero) q.root.position.y = 0.16;
    world.extra.add(q.root);
    const lift = aero ? 0 : 0.16, k = innerWidth > 860 ? 1.32 : 1.12;
    const t3 = [q.shot.t[0], q.shot.t[1] + lift, q.shot.t[2]] as [number, number, number];
    const shot = { ...q.shot, t: t3, p: q.shot.p.map((v, i) => t3[i] + (v - q.shot.t[i]) * k) as [number, number, number] };
    if (first.current) director.cut({ ...shot, p: [shot.p[0] * 1.7 - 2.6, shot.p[1] * 1.15, shot.p[2] * 1.35] });
    first.current = false;
    void director.fly(shot, 1.6, { ease: 'power2.out' });
    setRig(q);
    setActive(null);
    const v = new Vector3();
    let n = 0;
    const un = world.onFrame((dt) => {
      q.update(dt);
      if (n++ % 6 === 0) for (const [k, t] of Object.entries(q.read())) {
        const el = panel.current?.querySelector(`[data-read="${k}"]`);
        if (el && el.textContent !== t) el.textContent = t;
      }
      const ul = marks.current, cam = director.camera;
      if (ul && cam) q.labels.forEach((l, i) => {
        const li = ul.children[i] as HTMLElement | undefined;
        if (!li) return;
        v.copy(l.at()).project(cam);
        const on = v.z < 1 && Math.abs(v.x) < 1 && Math.abs(v.y) < 1;
        li.style.opacity = on ? '1' : '0';
        li.style.pointerEvents = on ? 'auto' : 'none';
        li.style.transform = `translate(${(((v.x + 1) / 2) * innerWidth).toFixed(1)}px, ${(((1 - v.y) / 2) * innerHeight).toFixed(1)}px)`;
      });
    });
    return () => {
      un();
      q.dispose();
      setRig(null);
    };
  }, [ready, topic.id, e, aero]);

  const open = (id: Topic) => (id === 'aerodynamics' || aero ? void travel(`/engineering/${id}`) : slip(`/engineering/${id}`));
  const label = rig?.labels.find((l) => l.id === active);
  return (
    <main className="page over lab">
      <nav className="lab-topics" aria-label="Topics">
        {TOPICS.map((t) => <a key={t.id} href={at(`/engineering/${t.id}`)} aria-current={t.id === topic.id ? 'page' : undefined} onClick={(ev) => { if (ev.metaKey || ev.ctrlKey || ev.shiftKey) return; ev.preventDefault(); open(t.id); }}>{t.name}</a>)}
      </nav>
      <section className="lab-panel" ref={panel} key={topic.id}>
        <h1 className="title">{topic.title}</h1>
        <p>{topic.text}</p>
        {topic.id === 'engines' && <Engines id={eng} pick={setEng} rig={rig} />}
        {topic.id === 'turbo' && <Turbo rig={rig} />}
        {topic.id === 'transmission' && <Gears rig={rig} />}
        {topic.id === 'suspension' && <Suspension rig={rig} />}
        {topic.id === 'brakes' && <Brakes rig={rig} />}
        {topic.id === 'aerodynamics' && <Aero rig={rig} />}
        {topic.id === 'xdrive' && <XDrive rig={rig} />}
        {topic.id === 'hybrid' && <Hybrid rig={rig} />}
        {topic.id === 'electric' && <Electric rig={rig} />}
      </section>
      {rig && (
        <ol className="spots" ref={marks}>
          {rig.labels.map((l) => <li key={l.id}><button type="button" aria-label={l.title} aria-pressed={active === l.id} onClick={() => setActive(active === l.id ? null : l.id)}><Icon n="plus" /></button></li>)}
        </ol>
      )}
      {label && (
        <aside className="spot-card" aria-live="polite" key={label.id}>
          <h2 className="head">{label.title}</h2>
          <p>{label.text}</p>
          <button type="button" className="round close" aria-label="Close" onClick={() => setActive(null)}><Icon n="close" /></button>
        </aside>
      )}
      <button type="button" className="round lab-night" aria-pressed={night} aria-label={night ? 'Lights on' : 'Lights down'} title={night ? 'Lights on' : 'Lights down'} onClick={() => useStage.getState().toggleNight('lab')}><Icon n={night ? 'sun' : 'moon'} /></button>
    </main>
  );
}

/* ------------------------------------------------------------------ controls */
function Slider({ label, min, max, step = 1, value, onChange, show }: { label: string; min: number; max: number; step?: number; value: number; onChange: (v: number) => void; show?: string }) {
  return (
    <label className="lab-slide">
      <span>{label}</span>
      {show !== undefined && <output className="num">{show}</output>}
      <input type="range" min={min} max={max} step={step} value={value} style={{ '--p': `${((value - min) / (max - min)) * 100}%` } as CSSProperties} onChange={(e) => onChange(+e.target.value)} />
    </label>
  );
}
function Pick<T extends string>({ label, list, value, onPick }: { label: string; list: readonly (readonly [T, string])[]; value: T; onPick: (v: T) => void }) {
  return (
    <div className="choice" role="radiogroup" aria-label={label}>
      {list.map(([k, t]) => <button type="button" key={k} role="radio" aria-checked={k === value} onClick={() => onPick(k)}>{t}</button>)}
    </div>
  );
}
function Read({ items }: { items: [string, string][] }) {
  return <dl className="reads">{items.map(([k, t]) => <div key={k}><dt>{t}</dt><dd className="num" data-read={k}>…</dd></div>)}</dl>;
}
/** Keep a rig setting and a React value in step, also when the rig is rebuilt. */
type Wide<T> = T extends number ? number : T extends boolean ? boolean : string;
function useDial<T extends number | string | boolean>(rig: Rig | null, key: string, start: T): [Wide<T>, (v: Wide<T>) => void] {
  const [v, set] = useState(start as unknown as Wide<T>);
  useEffect(() => rig?.set(key, v), [rig, key, v]);
  return [v, set];
}
type P = { rig: Rig | null };

function Engines({ id, pick, rig }: P & { id: string; pick: (id: string) => void }) {
  const e = ENGINES.find((q) => q.id === id)!;
  const [rpm, setRpm] = useDial(rig, 'rpm', 2400);
  const [boom, setBoom] = useDial(rig, 'explode', 0);
  useEffect(() => {
    if (rpm > e.redline) setRpm(e.redline);
  }, [e, rpm, setRpm]);
  return (
    <>
      <Pick label="Engine" list={ENGINES.map((q) => [q.id, q.name] as const)} value={id} onPick={pick} />
      <p><strong>{e.headline}</strong> {e.years}. {e.air}. Firing order {e.order.join('-')}.</p>
      <Slider label="Engine speed" min={600} max={e.redline} step={100} value={Math.min(rpm, e.redline)} onChange={setRpm} show={`${Math.min(rpm, e.redline).toLocaleString('en-GB')} rpm`} />
      <Slider label="Take apart" min={0} max={1} step={0.01} value={boom} onChange={setBoom} />
      <Read items={[['piston', 'Mean piston speed'], ['sparks', 'Power strokes']]} />
      <dl className="reads fixed">
        <div><dt>Power</dt><dd className="num">{e.ps}</dd></div>
        <div><dt>Bore and stroke</dt><dd className="num">{e.bore} × {e.stroke} mm</dd></div>
        <div><dt>Displacement</dt><dd className="num">{e.cc.toLocaleString('en-GB')} cc</dd></div>
        <div><dt>Compression</dt><dd className="num">{e.cr}</dd></div>
      </dl>
      <p className="small">Shown sixty times slower than life. In the cylinders, blue is fresh charge, orange is the power stroke and grey is exhaust. Fitted to {e.cars.map((c, i) => <span key={c}>{i ? ', ' : ''}<Go className="link" to={`/vehicle/${c}`}>{vehicle(c)!.name}</Go></span>)}.</p>
    </>
  );
}
function Turbo({ rig }: P) {
  const [pedal, setPedal] = useDial(rig, 'pedal', 0.25);
  const [big, setBig] = useDial(rig, 'big', false);
  return (
    <>
      <Slider label="Accelerator" min={0} max={1} step={0.01} value={pedal} onChange={setPedal} show={`${Math.round(pedal * 100)} %`} />
      <Pick label="Size" list={[['s', 'Small wheel'], ['b', 'Large wheel']] as const} value={big ? 'b' : 's'} onPick={(v) => setBig(v === 'b')} />
      <Read items={[['shaft', 'Shaft speed'], ['boost', 'Boost']]} />
      <p>Press the accelerator quickly and watch the shaft catch up. That wait is turbo lag. A small wheel hurries; a large one moves more air at the top.</p>
      <p>BMW shortens the wait in three ways: two small turbochargers, a twin-scroll housing that keeps exhaust pulses apart, or placing the turbochargers inside the V of the engine.</p>
      <p className="small">Speeds and pressures are typical values, not those of one engine.</p>
    </>
  );
}
const RATIOS = [5.0, 3.2, 2.143, 1.72, 1.313, 1.0, 0.823, 0.64], FINAL = 3.154, ROLL = 2.13;
function Gears({ rig }: P) {
  const [mode, setMode] = useDial(rig, 'mode', 'low');
  const [kmh, setKmh] = useState(120);
  const T: Record<string, string> = { low: 'The ring is held. The sun drives, and the carrier follows more slowly but with more force.', direct: 'Two parts are locked together, so the whole set turns as one.', over: 'The sun is held and the carrier drives. The ring turns faster than the engine: a gear for the motorway.', reverse: 'The carrier is held. The planets only spin on the spot, and the ring turns the other way.' };
  const rpm = (r: number, v: number) => (v / 3.6 / ROLL) * 60 * r * FINAL, max = 300;
  return (
    <>
      <Pick label="Gear" list={[['low', 'Low'], ['direct', 'Direct'], ['over', 'Overdrive'], ['reverse', 'Reverse']] as const} value={mode as 'low'} onPick={setMode} />
      <p>{T[mode]}</p>
      <Read items={[['ratio', 'Ratio']]} />
      <h2 className="head">Which gear at what speed?</h2>
      <Slider label="Road speed" min={20} max={280} value={kmh} onChange={setKmh} show={`${kmh} km/h`} />
      <ol className="gearbars" style={{ '--v': `${(kmh / max) * 100}%` } as CSSProperties}>
        {RATIOS.map((r, i) => {
          const lo = (1500 / 60 / (r * FINAL)) * ROLL * 3.6, hi = Math.min(max, (7200 / 60 / (r * FINAL)) * ROLL * 3.6), n = rpm(r, kmh), on = n >= 1500 && n <= 7200;
          return (
            <li key={r} data-on={on}>
              <span className="num">{i + 1}</span>
              <div><i style={{ left: `${(lo / max) * 100}%`, width: `${((hi - lo) / max) * 100}%` }} /></div>
              <b className="num">{on ? `${(Math.round(n / 50) * 50).toLocaleString('en-GB')} rpm` : n < 1500 ? 'too slow' : 'too fast'}</b>
            </li>
          );
        })}
      </ol>
      <p className="small">Each bar runs from 1,500 to 7,200 rpm. Calculated for an M4 Competition’s ratios (5.00 to 0.64), final drive and tyres.</p>
    </>
  );
}
function Suspension({ rig }: P) {
  const [bump, setBump] = useDial(rig, 'bump', 0);
  const [road, setRoad] = useDial(rig, 'road', false);
  const [mode, setMode] = useDial(rig, 'mode', '1');
  return (
    <>
      <Slider label="Lift the wheel" min={-60} max={70} value={road ? 0 : bump} onChange={(v) => { setRoad(false); setBump(v); }} show={`${road ? 0 : bump} mm`} />
      <button type="button" className={`btn${road ? ' quiet' : ''}`} onClick={() => setRoad(!road)}><Icon n={road ? 'stop' : 'play'} />{road ? 'Stop' : 'Drive over a rough road'}</button>
      <Pick label="Dampers" list={[['0', 'Comfort'], ['1', 'Sport'], ['2', 'Sport Plus']] as const} value={mode as '0'} onPick={setMode} />
      <Read items={[['travel', 'Spring travel'], ['camber', 'Change in lean']]} />
      <p>On the rough road, compare the settings. In Comfort the body floats and the wheel does the work. In Sport Plus the body follows every bump, and the car answers the steering at once.</p>
    </>
  );
}
function Brakes({ rig }: P) {
  const [cer, setCer] = useDial(rig, 'ceramic', false);
  return (
    <>
      <div className="row">
        <button type="button" className="btn" onClick={() => rig?.set('stop', 1)}><Icon n="play" />Brake from 200 km/h</button>
        <button type="button" className="btn quiet" onClick={() => rig?.set('cool', 1)}>Let it cool</button>
      </div>
      <Pick label="Disc" list={[['i', 'Cast iron'], ['c', 'Carbon ceramic']] as const} value={cer ? 'c' : 'i'} onPick={(v) => setCer(v === 'c')} />
      <Read items={[['speed', 'Speed'], ['time', 'Time to stop'], ['temp', 'Disc temperature']]} />
      <p>One stop puts about 2.7 megajoules into the brakes, enough to bring eight litres of cold water to the boil. A ceramic disc weighs less than half as much and keeps its strength when it glows.</p>
      <p className="small">A simple model of a 1,725 kg car stopping at 1.05 g. Real discs cool faster in moving air.</p>
    </>
  );
}
const CDS: [string, number, string][] = [['iX3 50 xDrive', 0.24, 'na5-ix3'], ['i8', 0.26, 'i12-i8'], ['850i', 0.29, 'e31-850i'], ['M4 Competition', 0.34, 'g82-m4']];
function Aero({ rig }: P) {
  const [kmh, setKmh] = useDial(rig, 'kmh', 160);
  const [cd, setCd] = useState(0.34);
  const ps = (0.5 * 1.2 * cd * 2.25 * (kmh / 3.6) ** 3) / 735.5;
  return (
    <>
      <Slider label="Speed" min={40} max={300} step={5} value={kmh} onChange={setKmh} show={`${kmh} km/h`} />
      <Pick label="Drag coefficient" list={CDS.map(([n, c]) => [String(c), `${n}, ${c.toFixed(2)}`] as const)} value={String(cd)} onPick={(v) => setCd(+v)} />
      <p className="hero-read"><strong className="num">{ps < 10 ? ps.toFixed(1) : Math.round(ps)} PS</strong> are needed just to push the air aside.</p>
      <p>Twice the speed takes eight times the power. That is why electric cars are shaped so carefully: at a steady 130 km/h, air is the largest part of the bill.</p>
      <p className="small">Worked out for a frontal area of 2.25 m². Orange lines move slowly, green ones fast.</p>
    </>
  );
}
function XDrive({ rig }: P) {
  const CASES: [string, string, number, string][] = [
    ['n', 'Normal', 60, 'On a dry road the rear axle gets the larger share, about 60 percent, so the car feels like a BMW.'],
    ['s', 'Slippery start', 45, 'The rear wheels begin to spin. The clutch closes and sends more torque to the front before the driver notices.'],
    ['u', 'Pushing wide', 85, 'In a bend the front tyres are short of grip. Taking torque off them lets them steer.'],
    ['o', 'Tail stepping out', 30, 'The rear is sliding, so the front axle pulls the car straight.'],
    ['m', 'M, two-wheel drive', 100, 'On M cars with M xDrive the driver can open the clutch for good. All of it goes to the back.'],
  ];
  const [k, setK] = useState('n');
  const c = CASES.find((q) => q[0] === k)!;
  useDialFrom(rig, 'rear', c[2]);
  return (
    <>
      <Pick label="Situation" list={CASES.map(([a, b]) => [a, b] as const)} value={k} onPick={setK} />
      <p>{c[3]}</p>
      <Read items={[['front', 'Front axle'], ['rear', 'Rear axle']]} />
      <p className="small">Shares show the principle. The real split changes from moment to moment.</p>
    </>
  );
}
function useDialFrom(rig: Rig | null, key: string, v: number | string) {
  useEffect(() => rig?.set(key, v), [rig, key, v]);
}
function Hybrid({ rig }: P) {
  const [mode, setMode] = useDial(rig, 'mode', 'electric');
  const T: Record<string, string> = { electric: 'Only the front motor works. The i8 could leave town quietly and drive up to 120 km/h this way.', comfort: 'The engine drives the rear and the motor fills in at the front, where a petrol engine is weakest.', sport: 'Both give everything they have, and a generator on the engine keeps the battery topped up.', brake: 'The motor turns into a generator. Slowing down sends energy back to the battery instead of heating the brakes.' };
  return (
    <>
      <Pick label="Mode" list={[['electric', 'Electric'], ['comfort', 'Comfort'], ['sport', 'Sport'], ['brake', 'Slowing down']] as const} value={mode as 'sport'} onPick={setMode} />
      <p>{T[mode]}</p>
      <Read items={[['power', 'Working'], ['charge', 'Battery']]} />
      <p className="small">Blue beads are electric drive, orange ones come from the engine. Today’s M5 follows another plan: its motor sits inside the gearbox. See the <Go className="link" to="/vehicle/i12-i8">i8</Go> or the <Go className="link" to="/vehicle/g90-m5">M5</Go>.</p>
    </>
  );
}
function Electric({ rig }: P) {
  const [rpm, setRpm] = useDial(rig, 'rpm', 3000);
  const [on, setOn] = useDial(rig, 'on', true);
  return (
    <>
      <Slider label="Motor speed" min={0} max={16000} step={250} value={rpm} onChange={setRpm} show={`${rpm.toLocaleString('en-GB')} rpm`} />
      <Pick label="Current" list={[['1', 'Current on'], ['0', 'Current off']] as const} value={on ? '1' : '0'} onPick={(v) => setOn(v === '1')} />
      <Read items={[['freq', 'Field frequency'], ['state', 'State']]} />
      <p>The coloured wave runs around the stator, and the six poles of the rotor chase it. Turn the wave faster and the car goes faster. There are no gears to change.</p>
      <h2 className="head">The sixth generation</h2>
      <p>The Neue Klasse keeps this motor on the rear axle and adds a simpler one at the front. Its battery uses round cells 46 mm across, runs at 800 volts and can take up to 400 kW.</p>
      <p className="small">Shown a hundred times slower than life. See the <Go className="link" to="/vehicle/na5-ix3">iX3</Go>.</p>
    </>
  );
}
