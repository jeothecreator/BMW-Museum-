import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { fmt, VEHICLES, vehicle, years, type Vehicle } from '../data/vehicles';
import { reducedMotion, useStage } from '../state/stage';
import { Elevation, Picture } from '../ui/Elevation';
import { Foot, Go, Icon, useTitle } from '../ui/parts';
import { groups } from '../ui/Spec';

/* checked for colour-blind separation on the page background */
const HUES = ['#0B6FC2', '#D8571B', '#0E8F6E', '#8B4FC4'];
const METRICS: { t: string; of: (v: Vehicle) => number | null; unit: string; d?: number; low?: boolean }[] = [
  { t: 'Power', of: (v) => v.ps, unit: 'PS' },
  { t: 'Torque', of: (v) => v.nm, unit: 'Nm' },
  { t: '0–100 km/h', of: (v) => v.t100, unit: 's', d: 1, low: true },
  { t: 'Top speed', of: (v) => v.vmax, unit: 'km/h' },
  { t: 'Kerb weight', of: (v) => v.kg, unit: 'kg', low: true },
  { t: 'Weight per PS', of: (v) => (v.kg && v.ps ? v.kg / v.ps : null), unit: 'kg', d: 1, low: true },
  { t: 'Length', of: (v) => v.length, unit: 'mm' },
  { t: 'Displacement', of: (v) => v.cc, unit: 'cc' },
];
const PAIRS: [string, string][] = [['e30-m3,g82-m4', 'First M3 and today’s M4'], ['507,e52-z8', '507 and Z8'], ['e53-x5,na5-ix3', 'X5 and iX3'], ['2002-turbo,e46-m3-csl,g87-m2', 'Three small coupés'], ['e28-m5,e39-m5,e60-m5,g90-m5', 'Four M5s']];

gsap.registerPlugin(ScrollTrigger, useGSAP);

export default function Compare() {
  useTitle('Compare');
  useEffect(() => useStage.getState().enter('none'), []);
  const [sp, setSp] = useSearchParams();
  const ids = (sp.get('ids') ?? 'e30-m3,g82-m4').split(',').filter((q) => vehicle(q)).slice(0, 4);
  // a colour belongs to its slot, so removing one car never repaints the others
  const slots = useRef(new Map<string, number>());
  for (const k of [...slots.current.keys()]) if (!ids.includes(k)) slots.current.delete(k);
  for (const k of ids) if (!slots.current.has(k)) slots.current.set(k, [0, 1, 2, 3].find((n) => ![...slots.current.values()].includes(n))!);
  const cars = ids.map((q) => vehicle(q)!), hue = (id: string) => HUES[slots.current.get(id)!];
  const put = (next: string[]) => setSp({ ids: next.join(',') }, { replace: true, preventScrollReset: true });
  const root = useRef<HTMLDivElement>(null);
  const key = ids.join();

  useGSAP(
    () => {
      if (reducedMotion()) return;
      gsap.utils.toArray<HTMLElement>('.metric').forEach((m) => {
        gsap.from(m.querySelectorAll('.bar i'), { scaleX: 0, duration: 1.1, ease: 'power3.out', stagger: 0.09, scrollTrigger: { trigger: m, start: 'top 88%' } });
      });
    },
    { scope: root, dependencies: [key], revertOnUpdate: true },
  );

  return (
    <>
      <main className="page solid compare" ref={root}>
        <div className="wrap">
          <h1 className="title">Compare</h1>
          <div className="slots">
            {cars.map((v) => (
              <article key={v.id} style={{ '--hue': hue(v.id) } as React.CSSProperties}>
                <button type="button" className="round" aria-label={`Remove ${v.full}`} disabled={cars.length < 2} onClick={() => put(ids.filter((q) => q !== v.id))}><Icon n="close" /></button>
                <Go to={`/vehicle/${v.id}`}><Picture v={v} /></Go>
                <h2 className="head"><i />{v.name}</h2>
                <p className="small">{v.gen ? `${v.gen}, ` : ''}{years(v)}</p>
              </article>
            ))}
            {cars.length < 4 && <Adder taken={ids} onAdd={(q) => put([...ids, q])} />}
          </div>

          {cars.length > 1 && <Sprint cars={cars} hue={hue} key={key} />}

          <section aria-label="Figures">
            <h2 className="head">The figures</h2>
            <div className="metrics">
              {METRICS.map((m) => {
                const vals = cars.map(m.of), max = Math.max(...vals.map((q) => q ?? 0));
                if (!max) return null;
                const real = vals.filter((q): q is number => q !== null), best = m.low ? Math.min(...real) : Math.max(...real);
                return (
                  <figure className="metric" key={m.t}>
                    <figcaption>{m.t}<span>{m.low ? 'less is better' : ''}</span></figcaption>
                    <ul>
                      {cars.map((v, i) => (
                        <li key={v.id} tabIndex={0} aria-label={`${v.name}: ${fmt(vals[i], m.unit, m.d) ?? 'no figure'}`} style={{ '--hue': hue(v.id) } as React.CSSProperties}>
                          <span className="who">{v.name} <small>{v.from}</small></span>
                          {vals[i] === null ? <span className="nil">No figure on record</span> : (
                            <span className="bar"><i style={{ width: `${(vals[i]! / max) * 78}%` }} /><b className={`num${vals[i] === best && real.length > 1 && m.t !== 'Length' && m.t !== 'Displacement' ? ' best' : ''}`}>{fmt(vals[i], m.unit, m.d)}</b></span>
                          )}
                        </li>
                      ))}
                    </ul>
                  </figure>
                );
              })}
            </div>
          </section>

          <section className="sizes">
            <h2 className="head">At one scale</h2>
            <div>{cars.map((v) => <figure key={v.id}><Elevation v={v} span={5400} /><figcaption>{v.name}{v.length ? <span className="num">{(v.length / 1000).toFixed(2)} m</span> : null}</figcaption></figure>)}</div>
          </section>

          <section>
            <h2 className="head">All the details</h2>
            <div className="table"><table>
              <thead><tr><th scope="col"><span className="sr">Figure</span></th>{cars.map((v) => <th scope="col" key={v.id}>{v.name} <small>{v.gen ?? v.from}</small></th>)}</tr></thead>
              {groups(cars[0]).map(([t, rows], g) => (
                <tbody key={t}>
                  {rows.map(([k], r) => {
                    const cells = cars.map((v) => groups(v)[g][1][r][1]);
                    return cells.some(Boolean) ? <tr key={k}><th scope="row">{k}</th>{cells.map((c, i) => <td key={cars[i].id} className="num">{c ?? 'Not on record'}</td>)}</tr> : null;
                  })}
                </tbody>
              ))}
            </table></div>
          </section>

          <p className="row pairs"><span>Try</span>{PAIRS.map(([q, t]) => <button type="button" className="link" key={q} onClick={() => { put(q.split(',')); scrollTo({ top: 0, behavior: 'smooth' }); }}>{t}</button>)}</p>
        </div>
      </main>
      <Foot />
    </>
  );
}

function Adder({ taken, onAdd }: { taken: string[]; onAdd: (id: string) => void }) {
  const [q, setQ] = useState('');
  const hits = useMemo(() => {
    const w = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
    return VEHICLES.filter((v) => !taken.includes(v.id) && w.every((s) => `${v.full} ${v.gen ?? ''} ${v.from}`.toLowerCase().includes(s)));
  }, [q, taken]);
  return (
    <article className="adder">
      <label htmlFor="add">Add a car</label>
      <input id="add" type="search" placeholder="Name, code or year" value={q} onChange={(e) => setQ(e.target.value)} autoComplete="off" />
      <ul>
        {hits.map((v) => <li key={v.id}><button type="button" onClick={() => { onAdd(v.id); setQ(''); }}>{v.name}<span className="num small">{v.gen ?? ''} {v.from}</span></button></li>)}
        {!hits.length && <li className="small">No car by that name.</li>}
      </ul>
    </article>
  );
}

/** Each car runs from rest to 100 km/h in its own time, side by side. */
function Sprint({ cars, hue }: { cars: Vehicle[]; hue: (id: string) => string }) {
  const field = cars.filter((v) => v.t100 !== null), slow = Math.max(...field.map((v) => v.t100!));
  const [run, setRun] = useState(0);
  const el = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!run) return;
    let raf = 0;
    const t0 = performance.now();
    const step = (now: number) => {
      const t = (now - t0) / 1000, rows = el.current?.querySelectorAll<HTMLElement>('.lane');
      rows?.forEach((r, i) => {
        // speed rises quickly at first and flattens out: v = 100 (1 - (1 - t/T)^1.6)
        const T = field[i].t100!, k = Math.min(1, t / T), kmh = 100 * (1 - (1 - k) ** 1.6), way = k + ((1 - k) ** 2.6 - 1) / 2.6;
        r.style.setProperty('--x', String(way / (1 - 1 / 2.6)));
        r.querySelector('output')!.textContent = k < 1 ? `${Math.round(kmh)} km/h` : `${T.toFixed(1)} s`;
      });
      if (t < slow) raf = requestAnimationFrame(step);
      else setRun(0);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
    // a new set of cars mounts a new sprint
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [run]);
  if (field.length < 2) {
    const none = cars.filter((v) => v.t100 === null).map((v) => v.name).join(' and ');
    return <p className="lede">No race this time: there is no 0 to 100 km/h figure on record for the {none}.</p>;
  }
  return (
    <section className="sprint" ref={el}>
      <header>
        <h2 className="head">0 to 100 km/h, in real time</h2>
        <button type="button" className="btn" disabled={!!run} onClick={() => setRun((n) => n + 1)}><Icon n="play" />{run ? 'Running' : 'Start'}</button>
      </header>
      {field.map((v) => (
        <div className="lane" key={v.id} style={{ '--hue': hue(v.id) } as React.CSSProperties}>
          <span>{v.name}</span>
          <div><i>{v.length && v.height && v.wheelbase ? <Elevation v={v} span={5200} /> : null}</i></div>
          <output className="num">{v.t100!.toFixed(1)} s</output>
        </div>
      ))}
      <p className="small">The finish is each car’s published time. The way it gets there is a simple model, not a measurement.</p>
    </section>
  );
}
