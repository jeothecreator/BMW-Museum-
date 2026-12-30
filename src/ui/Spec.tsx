import { useMemo, useState } from 'react';
import { DRIVE, fmt, FUEL, LAYOUT, VEHICLES, years, type Vehicle } from '../data/vehicles';
import { Go } from './parts';
import { travel } from './veil';

export const kw = (ps: number) => Math.round(ps * 0.7355);

export function groups(v: Vehicle): [string, [string, string | null][]][] {
  return [
    ['Engine', [
      ['Engine', v.engine],
      ['Layout', v.layout && LAYOUT[v.layout]],
      ['Displacement', fmt(v.cc, 'cc')],
      ['Power', v.ps === null ? null : `${fmt(v.ps, 'PS')} (${kw(v.ps)} kW)`],
      ['Torque', fmt(v.nm, 'Nm')],
      ['Energy', FUEL[v.fuel]],
    ]],
    ['On the road', [
      ['0–100 km/h', v.t100 === null ? null : fmt(v.t100, 's', 1)],
      ['Top speed', fmt(v.vmax, 'km/h')],
      ['Transmission', v.gearbox],
      ['Drivetrain', v.drive && DRIVE[v.drive]],
      ['Kerb weight', fmt(v.kg, 'kg')],
    ]],
    ['Size', [
      ['Length', fmt(v.length, 'mm')],
      ['Width', fmt(v.width, 'mm')],
      ['Height', fmt(v.height, 'mm')],
      ['Wheelbase', fmt(v.wheelbase, 'mm')],
    ]],
    ['History', [
      ['Production', years(v)],
      ['Generation', v.gen],
      ['Body style', v.body],
      ['Built', v.built],
      ['Price when new', v.price],
    ]],
  ];
}

export function SpecSheet({ v }: { v: Vehicle }) {
  const gaps = groups(v).some(([, r]) => r.some(([, q]) => !q));
  return (
    <div className="sheet">
      {groups(v).map(([t, rows]) => {
        const known = rows.filter(([, q]) => q);
        return known.length ? (
          <section key={t}>
            <h3>{t}</h3>
            <dl>{known.map(([k, q]) => <div key={k}><dt>{k}</dt><dd className="num">{q}</dd></div>)}</dl>
          </section>
        ) : null;
      })}
      {gaps && <p className="small">Figures that are not well documented for this car are left out.</p>}
    </div>
  );
}

const W = 1000, H = 420, L = 58, B = 40, T = 16;
/** Power against year for the whole collection, with one car picked out. */
export function PowerField({ v }: { v: Vehicle }) {
  const pts = useMemo(() => VEHICLES.filter((q) => q.ps !== null), []);
  const [over, setOver] = useState<Vehicle | null>(null);
  const x = (y: number) => L + ((y - 1925) / (2028 - 1925)) * (W - L - 16), y = (p: number) => H - B - (p / 800) * (H - B - T);
  if (v.ps === null) return null;
  const near = (e: React.PointerEvent<SVGSVGElement>) => {
    const b = e.currentTarget.getBoundingClientRect(), px = ((e.clientX - b.left) / b.width) * W, py = ((e.clientY - b.top) / b.height) * H;
    let best: Vehicle | null = null, d = 34 ** 2;
    for (const q of pts) {
      const r = (x(q.from) - px) ** 2 + (y(q.ps!) - py) ** 2;
      if (r < d) (d = r), (best = q);
    }
    setOver(best);
  };
  const tip = over ?? v;
  return (
    <figure className="field">
      <figcaption>
        <h3 className="head">Power by year, across the collection</h3>
        <p aria-live="polite"><strong className="num">{fmt(tip.ps, 'PS')}</strong> <span>{tip.full}, {tip.from}</span></p>
      </figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Scatter of ${pts.length} cars. ${v.full} made ${v.ps} PS in ${v.from}.`} onPointerMove={near} onPointerLeave={() => setOver(null)} onClick={() => over && over.id !== v.id && void travel(`/vehicle/${over.id}`)} style={{ cursor: over && over.id !== v.id ? 'pointer' : undefined }}>
        {[0, 200, 400, 600, 800].map((p) => (
          <g key={p} className="axis"><path d={`M${L} ${y(p)}H${W - 16}`} /><text x={L - 10} y={y(p) + 5} textAnchor="end">{p}</text></g>
        ))}
        {[1930, 1950, 1970, 1990, 2010].map((q) => <text key={q} className="axis" x={x(q)} y={H - 10} textAnchor="middle">{q}</text>)}
        {pts.map((q) => <circle key={q.id} cx={x(q.from)} cy={y(q.ps!)} r={5} className={q.id === over?.id ? 'dot over' : 'dot'} />)}
        <circle cx={x(v.from)} cy={y(v.ps)} r={9} className="dot me" />
      </svg>
    </figure>
  );
}

export function CompareToggle({ id }: { id: string }) {
  return <Go className="btn quiet" to={`/compare?ids=${id}`}>Compare it</Go>;
}
