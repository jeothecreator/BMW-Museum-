import { useEffect, useState } from 'react';
import { carById } from '../data/cars';
import { HALLS } from '../data/halls';
import { PLAN } from '../data/plan';
import { vehicle } from '../data/vehicles';
import { useStage } from '../state/stage';
import { Foot, Go, Mark, useTitle } from '../ui/parts';
import { travel } from '../ui/veil';

const R0 = 21; // metres from the centre to each front door
const f = (n: number) => n.toFixed(2);

/** A car from above, drawn to its real length and width. */
function CarTop({ id }: { id: string }) {
  const v = vehicle(id), L = (v?.length ?? 4600) / 1000, W = (v?.width ?? 1850) / 1000, a = W / 2, b = L / 2;
  return (
    <g className="p-car">
      <path d={`M${f(-a * 0.8)} ${f(b)}Q0 ${f(b + 0.18)} ${f(a * 0.8)} ${f(b)}Q${f(a)} ${f(b * 0.8)} ${f(a)} ${f(b * 0.5)}V${f(-b * 0.7)}Q${f(a)} ${f(-b)} ${f(a * 0.7)} ${f(-b)}H${f(-a * 0.7)}Q${f(-a)} ${f(-b)} ${f(-a)} ${f(-b * 0.7)}V${f(b * 0.5)}Q${f(-a)} ${f(b * 0.8)} ${f(-a * 0.8)} ${f(b)}Z`} />
      <path className="p-glass" d={`M${f(-a * 0.72)} ${f(b * 0.26)}Q0 ${f(b * 0.44)} ${f(a * 0.72)} ${f(b * 0.26)}L${f(a * 0.66)} ${f(-b * 0.52)}H${f(-a * 0.66)}Z`} />
    </g>
  );
}

export default function Museum() {
  useTitle('Floor plan');
  const [on, setOn] = useState(0);
  useEffect(() => useStage.getState().enter('none'), []);
  const h = HALLS[on];
  return (
    <>
      <main className="page solid">
        <div className="wrap plan-page">
          <div className="plan-side">
            <h1 className="title">Nine halls around one room</h1>
            <p className="lede">Walls, plinths and cars are drawn to scale. Choose a hall to walk in.</p>
            <ol className="plan-list">
              {HALLS.map((q, i) => (
                <li key={q.id}>
                  <Go to={`/museum/${q.id}`} data-on={i === on} onMouseEnter={() => setOn(i)} onFocus={() => setOn(i)}>
                    <span className="num">{q.no}</span>
                    <strong>{q.name}</strong>
                    <span className="small">{q.cars.map((c) => carById(c)!.short).join(', ')}</span>
                  </Go>
                </li>
              ))}
            </ol>
          </div>
          <figure className="plan">
            <svg viewBox="-60 -60 120 120" role="img" aria-label="Plan of the museum with nine halls around a round entrance hall">
              {HALLS.map((q, i) => {
                const p = PLAN[q.room], a = i * 40, d = p.door;
                // stand each hall on its own front door, pointing outwards
                return (
                  <g key={q.id} transform={`rotate(${a}) translate(0 ${-R0}) translate(${f(-d[0])} ${f(d[1])}) scale(1 -1)`} className="p-hall" data-on={i === on} onMouseEnter={() => setOn(i)} onClick={() => void travel(`/museum/${q.id}`)}>
                    {p.box ? <rect x={p.box[0]} y={p.box[2]} width={p.box[1] - p.box[0]} height={p.box[3] - p.box[2]} className="p-wall" /> : <circle r={p.radius} className="p-wall" />}
                    <path className="p-neck" d={`M${f(d[0] - 1.7)} ${f(d[1])}V${f((p.box ? p.box[2] : -p.radius! + 0.2) + 0.1)}M${f(d[0] + 1.7)} ${f(d[1])}V${f((p.box ? p.box[2] : -p.radius! + 0.2) + 0.1)}`} />
                    {p.plinths.map(([x, y, r, turn], n) => (
                      <g key={n} transform={`translate(${f(x)} ${f(y)})`}>
                        <circle r={r} className="p-plinth" />
                        <g transform={`rotate(${f((turn * 180) / Math.PI + 180)})`}><CarTop id={q.cars[n]} /></g>
                      </g>
                    ))}
                  </g>
                );
              })}
              <circle r="11.5" className="p-atrium" />
              {HALLS.map((q, i) => (
                <g key={q.id} transform={`rotate(${i * 40}) translate(0 -15.4) rotate(${-i * 40})`} className="p-no" data-on={i === on}>
                  <circle r="2.2" />
                  <text y="0.95">{q.no}</text>
                </g>
              ))}
              <g transform="translate(-6 -6) scale(0.12)" color="#c3cad0"><Mark /></g>
              <g className="p-scale" transform="translate(-58 57)"><path d="M0 -1V0H10V-1" /><text x="11.5" y="0.4">10 m</text></g>
            </svg>
            <figcaption key={h.id}>
              <strong>{h.name}</strong>
              <span>{h.architecture}</span>
            </figcaption>
          </figure>
        </div>
      </main>
      <Foot />
    </>
  );
}
