import { at } from '../base';
import type { Vehicle } from '../data/vehicles';

type P = [number, number];
/** Outline and glass as shares of length and height, nose to the left. */
const SHAPES: Record<string, { o: P[]; g: P[]; k: number }> = {
  saloon: { k: 0.43, o: [[0.004, 0.2], [0, 0.42], [0.02, 0.52], [0.1, 0.585], [0.27, 0.65], [0.4, 0.945], [0.5, 1], [0.64, 0.975], [0.79, 0.715], [0.95, 0.68], [0.995, 0.58], [1, 0.3], [0.985, 0.18]], g: [[0.305, 0.665], [0.41, 0.91], [0.5, 0.945], [0.635, 0.92], [0.745, 0.69]] },
  coupe: { k: 0.43, o: [[0.004, 0.2], [0, 0.42], [0.02, 0.53], [0.12, 0.6], [0.3, 0.665], [0.44, 0.95], [0.53, 1], [0.64, 0.96], [0.83, 0.74], [0.96, 0.7], [0.995, 0.6], [1, 0.3], [0.985, 0.18]], g: [[0.335, 0.68], [0.45, 0.915], [0.53, 0.945], [0.63, 0.905], [0.77, 0.71]] },
  classic: { k: 0.4, o: [[0.01, 0.28], [0, 0.42], [0.01, 0.58], [0.04, 0.625], [0.3, 0.655], [0.39, 0.93], [0.47, 1], [0.6, 0.98], [0.71, 0.68], [0.95, 0.64], [0.99, 0.55], [1, 0.36], [0.985, 0.24]], g: [[0.33, 0.67], [0.4, 0.9], [0.47, 0.94], [0.595, 0.925], [0.68, 0.685]] },
  roadster: { k: 0.4, o: [[0.004, 0.24], [0, 0.44], [0.03, 0.58], [0.2, 0.68], [0.38, 0.72], [0.45, 0.98], [0.462, 0.985], [0.455, 0.74], [0.66, 0.72], [0.9, 0.69], [0.99, 0.55], [1, 0.32], [0.985, 0.2]], g: [[0.385, 0.73], [0.447, 0.95], [0.448, 0.73]] },
  prewar: { k: 0.18, o: [[0.02, 0.3], [0.02, 0.6], [0.06, 0.7], [0.4, 0.72], [0.42, 0.74], [0.45, 0.96], [0.56, 1], [0.76, 0.97], [0.86, 0.7], [0.96, 0.5], [1, 0.32], [0.97, 0.24]], g: [[0.44, 0.735], [0.465, 0.91], [0.56, 0.94], [0.74, 0.91], [0.79, 0.72]] },
  prewarOpen: { k: 0.17, o: [[0.02, 0.32], [0.015, 0.66], [0.05, 0.76], [0.4, 0.8], [0.42, 1], [0.432, 1], [0.44, 0.78], [0.68, 0.74], [0.86, 0.6], [0.98, 0.4], [1, 0.3], [0.96, 0.24]], g: [] },
  sav: { k: 0.44, o: [[0.006, 0.24], [0, 0.44], [0.02, 0.57], [0.12, 0.625], [0.26, 0.665], [0.38, 0.95], [0.48, 1], [0.8, 0.965], [0.95, 0.66], [0.995, 0.56], [1, 0.32], [0.985, 0.22]], g: [[0.295, 0.675], [0.395, 0.915], [0.48, 0.945], [0.78, 0.92], [0.875, 0.68]] },
  hatch: { k: 0.47, o: [[0.006, 0.2], [0, 0.42], [0.03, 0.54], [0.22, 0.65], [0.38, 0.95], [0.5, 1], [0.8, 0.95], [0.95, 0.66], [0.995, 0.54], [1, 0.3], [0.985, 0.2]], g: [[0.26, 0.665], [0.395, 0.91], [0.5, 0.945], [0.775, 0.905], [0.87, 0.68]] },
  micro: { k: 0.42, o: [[0.02, 0.2], [0.0, 0.45], [0.06, 0.7], [0.22, 0.95], [0.45, 1], [0.7, 0.95], [0.9, 0.7], [0.99, 0.42], [0.97, 0.2]], g: [[0.14, 0.6], [0.26, 0.9], [0.45, 0.94], [0.68, 0.88], [0.78, 0.6]] },
  wedge: { k: 0.5, o: [[0.004, 0.2], [0, 0.34], [0.05, 0.46], [0.28, 0.62], [0.42, 0.96], [0.5, 1], [0.6, 0.97], [0.86, 0.76], [0.99, 0.7], [1, 0.4], [0.985, 0.2]], g: [[0.31, 0.64], [0.43, 0.92], [0.5, 0.95], [0.58, 0.92], [0.66, 0.68]] },
  proto: { k: 0.5, o: [[0.002, 0.08], [0, 0.22], [0.1, 0.44], [0.2, 0.5], [0.34, 0.56], [0.42, 0.98], [0.5, 1], [0.62, 0.84], [0.9, 0.68], [0.98, 0.96], [1, 0.96], [1, 0.3], [0.985, 0.1]], g: [[0.37, 0.6], [0.43, 0.93], [0.5, 0.94], [0.54, 0.64]] },
};

function shape(v: Vehicle) {
  if (v.body === 'Microcar') return SHAPES.micro;
  if (v.body === 'Race car') return v.height && v.height < 1200 ? SHAPES.proto : SHAPES.coupe;
  if (v.from < 1945) return v.body === 'Roadster' ? SHAPES.prewarOpen : SHAPES.prewar;
  if (v.body === 'Roadster' || v.body === 'Convertible') return SHAPES.roadster;
  if (v.body === 'SAV' || v.body === 'Touring') return SHAPES.sav;
  if (v.body === 'Hatchback') return SHAPES.hatch;
  if (v.height && v.height < 1200) return SHAPES.wedge;
  if (v.from < 1977 && v.body !== 'Concept') return SHAPES.classic;
  return v.body === 'Saloon' ? SHAPES.saloon : SHAPES.coupe;
}

/** Smooth curve through points, open or closed. */
function spline(p: P[], closed = false, t = 0.16) {
  const n = p.length, at = (i: number) => (closed ? p[(i + n) % n] : p[Math.max(0, Math.min(n - 1, i))]);
  let d = `M${p[0][0].toFixed(1)} ${p[0][1].toFixed(1)}`;
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const [a, b, c, e] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    d += `C${(b[0] + (c[0] - a[0]) * t).toFixed(1)} ${(b[1] + (c[1] - a[1]) * t).toFixed(1)} ${(c[0] - (e[0] - b[0]) * t).toFixed(1)} ${(c[1] - (e[1] - b[1]) * t).toFixed(1)} ${c[0].toFixed(1)} ${c[1].toFixed(1)}`;
  }
  return d + (closed ? 'Z' : '');
}

/** Schematic side view whose length, height and wheelbase are true to the catalogue figures. */
export function Elevation({ v, dims = false, span = 5500, className }: { v: Vehicle; dims?: boolean; span?: number; className?: string }) {
  const L = v.length, H = v.height, W = v.wheelbase;
  if (!L || !H || !W)
    return (
      <div className={`elev none ${className ?? ''}`}>
        <span>No dimensions on record</span>
      </div>
    );
  const s = shape(v), base = dims ? 620 : 60, top = 1900, x0 = (span - L) / 2, y = (z: number) => top - z * H;
  const map = (q: P[]): P[] => q.map(([a, b]) => [x0 + a * L, y(b)]);
  const r = Math.min(H * 0.235, v.from < 1945 ? 350 : v.body === 'Microcar' ? 235 : 345), fx = x0 + (L - W) * s.k, rx = fx + W, sill = y(0.16);
  const o = map(s.o);
  const arch = (cx: number) => `L${(cx + r * 1.12).toFixed(0)} ${sill.toFixed(0)}A${(r * 1.12).toFixed(0)} ${(r * 1.12).toFixed(0)} 0 0 0 ${(cx - r * 1.12).toFixed(0)} ${sill.toFixed(0)}`;
  const body = `${spline(o)}${rx + r * 1.12 < o[o.length - 1][0] ? '' : ''}${arch(rx)}${arch(fx)}Z`;
  return (
    <svg className={`elev ${className ?? ''}`} viewBox={`0 0 ${span} ${top + base}`} role="img" aria-label={`Side view of the ${v.full}, drawn to scale: ${(L / 1000).toFixed(2)} m long, ${(H / 1000).toFixed(2)} m high`}>
      <path d={body} className="e-body" />
      {s.g.length > 0 && <path d={spline(map(s.g), true, 0.1)} className="e-glass" />}
      {[fx, rx].map((c) => (
        <g key={c}>
          <circle cx={c} cy={top - r} r={r} className="e-tyre" />
          <circle cx={c} cy={top - r} r={r * 0.64} className="e-rim" />
        </g>
      ))}
      <path d={`M0 ${top}H${span}`} className="e-ground" />
      {dims && (
        <g className="e-dim">
          <path d={`M${fx} ${top + 90}V${top + 190}M${rx} ${top + 90}V${top + 190}M${fx} ${top + 140}H${rx}`} />
          <text x={(fx + rx) / 2} y={top + 270}>{W.toLocaleString('en-GB')} mm wheelbase</text>
          <path d={`M${x0} ${top + 340}V${top + 440}M${x0 + L} ${top + 340}V${top + 440}M${x0} ${top + 390}H${x0 + L}`} />
          <text x={x0 + L / 2} y={top + 530}>{L.toLocaleString('en-GB')} mm</text>
        </g>
      )}
    </svg>
  );
}

/** Catalogue picture: a render of the museum's own model, or the scale drawing. */
export function Picture({ v, className }: { v: Vehicle; className?: string }) {
  return v.model ? <img className={`render ${className ?? ''}`} src={at(`/renders/${v.model}.webp`)} alt={`Museum render of the ${v.full}`} width={960} height={540} loading="lazy" decoding="async" /> : <Elevation v={v} className={className} />;
}
