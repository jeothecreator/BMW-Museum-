import { at as address } from '../base';
import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import { KINDS, TIMELINE, type Kind } from '../data/timeline';
import { QUIET } from '../data/years';
import { vehicle } from '../data/vehicles';
import { reducedMotion, useStage } from '../state/stage';
import { Foot, Go, useTitle } from '../ui/parts';
import { Card } from './Vehicle';

gsap.registerPlugin(ScrollTrigger, useGSAP);
/** how far down the screen a year becomes the current one */
const line = () => innerHeight * (innerWidth > 860 ? 0.42 : 0.22);
const Y0 = 1916, Y1 = 2026;
/** one entry for every year */
const ALL = [...TIMELINE, ...QUIET].sort((a, b) => a.year - b.year);

export default function Timeline() {
  const { year } = useParams();
  useTitle('Timeline');
  useEffect(() => useStage.getState().enter('none'), []);
  const [kind, setKind] = useState<Kind | null>(null);
  const list = useMemo(() => (kind ? ALL.filter((m) => m.kind === kind) : ALL), [kind]);
  const [at, setAt] = useState(Y0);
  const root = useRef<HTMLDivElement>(null), big = useRef<HTMLSpanElement>(null), thumb = useRef<HTMLDivElement>(null);
  // the year the arrow keys are heading for
  const aim = useRef<number | null>(null);
  useEffect(() => void (aim.current = null), [at]);

  // the large year and the ruler follow the page, year by year
  useEffect(() => {
    let raf = 0;
    const read = () => {
      raf = 0;
      const els = [...root.current!.querySelectorAll<HTMLElement>('.moment')], at = line();
      let y = list[0].year, on = list[0].year;
      for (let i = 0; i < els.length; i++) {
        const top = els[i].getBoundingClientRect().top - at;
        if (top <= 0) {
          on = list[i].year;
          const next = els[i + 1]?.getBoundingClientRect().top;
          const f = next === undefined ? 0 : Math.max(0, Math.min(1, -top / (next - at - top)));
          // stay on the year while its text is being read, then run on to the next
          y = on + ((list[i + 1]?.year ?? on) - on) * Math.max(0, (f - 0.72) / 0.28);
        }
      }
      if (big.current) big.current.textContent = String(Math.round(y));
      thumb.current?.style.setProperty('--at', String((y - Y0) / (Y1 - Y0)));
      setAt(on);
    };
    const f = () => (raf ||= requestAnimationFrame(read));
    read();
    addEventListener('scroll', f, { passive: true });
    addEventListener('resize', f);
    return () => {
      cancelAnimationFrame(raf);
      removeEventListener('scroll', f);
      removeEventListener('resize', f);
    };
  }, [list]);

  const go = (y: number, smooth = true) => {
    const near = [...list].sort((a, b) => Math.abs(a.year - y) - Math.abs(b.year - y))[0];
    const el = document.getElementById(`y${near.year}`);
    if (!el) return;
    scrollTo({ top: el.getBoundingClientRect().top + scrollY - line() + 4, behavior: smooth && !reducedMotion() ? 'smooth' : 'auto' });
    history.replaceState(history.state, '', address(`/timeline/${near.year}`));
  };
  useEffect(() => {
    if (!year) return;
    const t = setTimeout(() => go(+year, false), 60);
    return () => clearTimeout(t);
    // only the address the visitor arrived with
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useGSAP(
    () => {
      if (reducedMotion()) return;
      gsap.utils.toArray<HTMLElement>('.moment').forEach((m) => {
        if (m.querySelector('.card')) gsap.from(m.querySelectorAll('.card'), { opacity: 0, x: 60, duration: 0.9, ease: 'power3.out', stagger: 0.1, scrollTrigger: { trigger: m, start: 'top 70%' } });
      });
    },
    { scope: root, dependencies: [list], revertOnUpdate: true },
  );

  return (
    <>
      <main className="page solid timeline" ref={root}>
        <header className="wrap">
          <h1 className="title">From one engine to nine halls</h1>
          <p className="lede">Aircraft, motorcycles, a near bankruptcy, a letter M and a second Neue Klasse. Pick a year on the ruler, or read from the start.</p>
          <div className="kinds" role="group" aria-label="Show only">
            <button type="button" aria-pressed={!kind} onClick={() => setKind(null)}>Everything</button>
            {KINDS.map((k) => <button type="button" key={k} aria-pressed={kind === k} onClick={() => setKind(kind === k ? null : k)}>{k === 'M' ? 'BMW M' : k}</button>)}
          </div>
        </header>
        <div className="wrap tl">
          <div className="tl-year" aria-hidden="true"><span className="num" ref={big}>{Y0}</span></div>
          <ol>
            {list.map((m) => (
              <li className="moment" id={`y${m.year}`} key={m.year} data-major={m.major} data-quiet={m.quiet}>
                <p className="num when">{m.year}</p>
                <h2 className="title">{m.title}</h2>
                <p className="tag">{m.kind === 'M' ? 'BMW M' : m.kind}</p>
                <p className="lede">{m.text}</p>
                {m.quiet && m.cars.length > 0 && <p className="new">New: {m.cars.map((c, i) => <span key={c}>{i ? ', ' : ''}<Go className="link" to={`/vehicle/${c}`}>{vehicle(c)!.name}</Go></span>)}</p>}
                {!m.quiet && m.cars.length > 0 && <ul className="cards">{m.cars.map((c) => <Card key={c} v={vehicle(c)!} />)}</ul>}
              </li>
            ))}
          </ol>
        </div>
        <div className="ruler" ref={thumb}>
          <div
            role="slider" tabIndex={0} aria-label="Year" aria-valuemin={Y0} aria-valuemax={Y1} aria-valuenow={at} aria-valuetext={`${at}, ${list.find((m) => m.year === at)?.title ?? ''}`}
            onClick={(e) => { const r = e.currentTarget.getBoundingClientRect(); go(Math.round(Y0 + ((e.clientX - r.left) / r.width) * (Y1 - Y0))); }}
            onKeyDown={(e) => {
              const n = list.findIndex((m) => m.year === (aim.current ?? at)), by = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 10, PageDown: -10, Home: -999, End: 999 }[e.key];
              if (!by) return;
              e.preventDefault();
              aim.current = list[Math.max(0, Math.min(list.length - 1, n + by))].year;
              go(aim.current, false);
            }}
          >
            {ALL.map((m) => <b key={m.year} style={{ left: `${((m.year - Y0) / (Y1 - Y0)) * 100}%` }} data-major={m.major} data-dim={!!kind && m.kind !== kind} data-now={at === m.year} title={`${m.year}: ${m.title}`} />)}
            {[1920, 1940, 1960, 1980, 2000, 2020].map((y) => <span key={y} className="num" style={{ left: `${((y - Y0) / (Y1 - Y0)) * 100}%` }} aria-hidden="true">{y}</span>)}
            <i />
          </div>
        </div>
      </main>
      <Foot />
    </>
  );
}
