import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react';

type HSV = [number, number, number];
export function toHsv(hex: string): HSV {
  const n = parseInt(hex.slice(1), 16), r = ((n >> 16) & 255) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
  const M = Math.max(r, g, b), d = M - Math.min(r, g, b);
  const h = !d ? 0 : M === r ? ((g - b) / d + 6) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, M ? d / M : 0, M];
}
export function toHex([h, s, v]: HSV) {
  const k = (n: number) => {
    const q = (n + h / 60) % 6;
    return Math.round(255 * (v - v * s * Math.max(0, Math.min(q, 4 - q, 1)))).toString(16).padStart(2, '0');
  };
  return `#${k(5)}${k(3)}${k(1)}`.toUpperCase();
}

/** Any colour at all: a field for depth and brightness, a strip for hue, and the code itself. */
export function ColourPicker({ value, onChange, label }: { value: string; onChange: (hex: string) => void; label: string }) {
  const [hsv, setHsv] = useState<HSV>(() => toHsv(value));
  const [text, setText] = useState(value.toUpperCase());
  const field = useRef<HTMLDivElement>(null);
  useEffect(() => {
    setText(value.toUpperCase());
    setHsv((q) => (toHex(q) === value.toUpperCase() ? q : toHsv(value)));
  }, [value]);
  const put = (q: HSV) => {
    setHsv(q);
    onChange(toHex(q));
  };
  const drag = (e: PointerEvent<HTMLDivElement>) => {
    if (e.type === 'pointerdown') e.currentTarget.setPointerCapture(e.pointerId);
    else if (!e.buttons) return;
    const b = field.current!.getBoundingClientRect(), c = (n: number) => Math.min(1, Math.max(0, n));
    put([hsv[0], c((e.clientX - b.left) / b.width), 1 - c((e.clientY - b.top) / b.height)]);
  };
  const key = (e: React.KeyboardEvent) => {
    const d = { ArrowLeft: [-0.04, 0], ArrowRight: [0.04, 0], ArrowUp: [0, 0.04], ArrowDown: [0, -0.04] }[e.key];
    if (!d) return;
    e.preventDefault();
    put([hsv[0], Math.min(1, Math.max(0, hsv[1] + d[0])), Math.min(1, Math.max(0, hsv[2] + d[1]))]);
  };
  return (
    <div className="picker">
      <div ref={field} className="picker-field" role="slider" tabIndex={0} aria-label={`${label}, depth and brightness`} aria-valuenow={Math.round(hsv[1] * 100)} aria-valuetext={`${Math.round(hsv[1] * 100)} percent depth, ${Math.round(hsv[2] * 100)} percent brightness`} style={{ '--h': hsv[0] } as CSSProperties} onPointerDown={drag} onPointerMove={drag} onKeyDown={key}>
        <i style={{ left: `${hsv[1] * 100}%`, top: `${(1 - hsv[2]) * 100}%`, background: toHex(hsv) }} />
      </div>
      <input className="picker-hue" type="range" min={0} max={359} value={Math.round(hsv[0])} aria-label={`${label}, hue`} onChange={(e) => put([+e.target.value, hsv[1], hsv[2]])} />
      <label className="picker-code">
        <span>Colour code</span>
        <input
          type="text" value={text} maxLength={7} spellCheck={false}
          onChange={(e) => {
            const t = e.target.value.toUpperCase();
            setText(t);
            if (/^#[0-9A-F]{6}$/.test(t)) onChange(t);
          }}
          onBlur={() => setText(value.toUpperCase())}
        />
      </label>
    </div>
  );
}

export function Swatches({ list, value, onPick, label }: { list: [string, string][]; value: string; onPick: (hex: string) => void; label: string }) {
  return (
    <div className="swatches" role="radiogroup" aria-label={label}>
      {list.map(([n, c]) => (
        <button type="button" key={n} role="radio" aria-checked={c.toUpperCase() === value.toUpperCase()} aria-label={n} title={n} style={{ '--c': c } as CSSProperties} onClick={() => onPick(c)} />
      ))}
    </div>
  );
}
