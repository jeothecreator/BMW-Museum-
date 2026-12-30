import { useEffect, useRef, useState } from 'react';
import { reducedMotion } from '../state/stage';

const ORDER = [1, 5, 3, 6, 2, 4];
const PHASE = [0, 240, 120, 120, 240, 0]; // crank throws of a straight-six, degrees
const R = 34, L = 104;

/** A straight-six from the side. Drag the slider to change the engine speed. */
export function PistonRow() {
  const g = useRef<SVGGElement>(null);
  const [rpm, setRpm] = useState(40);
  const speed = useRef(rpm);
  speed.current = rpm;
  useEffect(() => {
    let raf = 0, last = performance.now(), a = 30, on = false;
    const svg = g.current!;
    const draw = () => {
      for (let i = 0; i < 6; i++) {
        const c = svg.children[i], th = ((a + PHASE[i]) * Math.PI) / 180;
        const px = R * Math.sin(th), py = -R * Math.cos(th), y = py - Math.sqrt(L * L - px * px);
        c.querySelector('.p')!.setAttribute('transform', `translate(0 ${y})`);
        c.querySelector('.r')!.setAttribute('d', `M${px} ${py}L0 ${y}`);
        c.querySelector('.w')!.setAttribute('transform', `rotate(${a + PHASE[i]})`);
        // each cylinder fires once every two turns, in order
        const slot = ORDER.indexOf(i + 1) * 120, d = (((a - slot) % 720) + 720) % 720;
        (c.querySelector('.f') as SVGElement).style.opacity = String(Math.max(0, 1 - d / 150));
      }
    };
    const tick = (t: number) => {
      a += ((t - last) / 1000) * speed.current * 6;
      last = t;
      draw();
      if (on) raf = requestAnimationFrame(tick);
    };
    draw();
    const io = new IntersectionObserver(([e]) => {
      const was = on;
      on = e.isIntersecting && !reducedMotion();
      if (on && !was) (last = performance.now()), (raf = requestAnimationFrame(tick));
    });
    io.observe(svg);
    return () => {
      on = false;
      cancelAnimationFrame(raf);
      io.disconnect();
    };
  }, []);
  return (
    <figure className="pistons">
      <svg viewBox="0 0 660 300" role="img" aria-label="Six pistons moving in firing order 1, 5, 3, 6, 2, 4">
        <g ref={g}>
          {ORDER.map((_, i) => (
            <g key={i} transform={`translate(${60 + i * 108} 222)`}>
              <rect className="f" x="-39" y="-196" width="78" height="46" />
              <path className="bore" d="M-41 -200V-62M41 -200V-62M-41 -200H41" />
              <g className="w"><path d="M-9 12 -20 44Q0 60 20 44L9 12Q15 -36 0 -46 -15 -36 -9 12Z" /><circle r="12" /></g>
              <path className="r" />
              <g className="p"><path d="M-38 24V-16H38V24H26Q20 6 0 6 -20 6 -26 24Z" /><path className="ring" d="M-38 -9H38M-38 -3H38" /><circle r="6" cy="2" /></g>
              <text y="74">{i + 1}</text>
            </g>
          ))}
        </g>
      </svg>
      <figcaption>
        <label htmlFor="rpm">Engine speed, slowed down</label>
        <input id="rpm" type="range" min={0} max={160} value={rpm} onChange={(e) => setRpm(+e.target.value)} style={{ '--p': `${rpm / 1.6}%` } as React.CSSProperties} />
      </figcaption>
    </figure>
  );
}
