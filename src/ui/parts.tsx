import { at } from '../base';
import { useEffect, useRef, useState, type AnchorHTMLAttributes, type MouseEvent, type ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useStage } from '../state/stage';
import { arrived, mountNavigate, mountVeil, travel } from './veil';

/** Internal link that goes through the curtain. Still a real link for new tabs and keyboards. */
export function Go({ to, before, onClick, ...p }: { to: string; before?: () => Promise<unknown> | void } & AnchorHTMLAttributes<HTMLAnchorElement>) {
  const click = (e: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(e);
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    void travel(to, before);
  };
  return <a href={at(to)} onClick={click} {...p} />;
}

/* The museum's own mark: nine doorways around a round room. */
const gate = (i: number, r = 38, half = 13.5) => {
  const a = ((i * 40 - 90) * Math.PI) / 180, h = (half * Math.PI) / 180;
  const p = (t: number) => `${(50 + r * Math.cos(t)).toFixed(2)} ${(50 + r * Math.sin(t)).toFixed(2)}`;
  return `M${p(a - h)}A${r} ${r} 0 0 1 ${p(a + h)}`;
};
export function Mark({ lit = 9, className }: { lit?: number; className?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={className} fill="none" strokeWidth="9" aria-hidden="true">
      {Array.from({ length: 9 }, (_, i) => (
        <path key={i} d={gate(i)} stroke="currentColor" data-lit={i < lit} />
      ))}
      <circle cx="50" cy="50" r="12" fill="#0066b1" />
    </svg>
  );
}

export function Veil() {
  const loc = useLocation(), nav = useNavigate();
  const loaded = useStage((s) => s.loaded), total = useStage((s) => s.total), error = useStage((s) => s.error);
  useEffect(() => mountNavigate(nav), [nav]);
  useEffect(() => arrived(loc.pathname), [loc.pathname]);
  const lit = total ? Math.round((loaded / total) * 9) : 0;
  return (
    <div className="veil" ref={mountVeil} data-slow="false" role="status">
      <Mark lit={lit} className="gate" />
      <p>{error ? 'This room could not be loaded.' : 'Preparing the room'}</p>
    </div>
  );
}

const LINKS = [
  ['/museum', 'Halls'],
  ['/collection', 'Collection'],
  ['/timeline', 'Timeline'],
  ['/engineering', 'Engineering'],
  ['/compare', 'Compare'],
  ['/studio/g82-m4', 'Studio'],
] as const;

export function Nav() {
  const { pathname } = useLocation();
  const [filled, setFilled] = useState(false);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const f = () => {
      const solid = document.querySelector('.page.solid, [data-solid]');
      setFilled((pathname.startsWith('/studio') && innerWidth > 860) || !!solid && solid.getBoundingClientRect().top < 40 && (scrollY > 8 || !!document.querySelector('[data-solid]')));
    };
    f();
    addEventListener('scroll', f, { passive: true });
    return () => removeEventListener('scroll', f);
  }, [pathname]);
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    addEventListener('keydown', k);
    document.body.style.overflow = 'hidden';
    ref.current?.querySelector<HTMLElement>('button')?.focus();
    return () => {
      removeEventListener('keydown', k);
      document.body.style.overflow = '';
    };
  }, [open]);
  const cur = (to: string) => (pathname.startsWith('/' + to.split('/')[1]) ? ('page' as const) : undefined);
  return (
    <>
      <header className={`nav${filled ? ' filled' : ''}${pathname.startsWith('/studio') ? ' room' : ''}`}>
        <Go to="/" className="brand">
          <Mark />
          The BMW Museum
        </Go>
        <nav aria-label="Main" style={{ marginLeft: 'auto' }}>
          <ul>
            {LINKS.map(([to, t]) => (
              <li key={to}>
                <Go to={to} aria-current={cur(to)}>{t}</Go>
              </li>
            ))}
          </ul>
        </nav>
        <button className="menu-btn" onClick={() => setOpen(true)} aria-expanded={open}>Menu</button>
      </header>
      {open && (
        <div className="menu" ref={ref} role="dialog" aria-modal="true" aria-label="Menu" data-tone="day">
          <header>
            <span className="brand"><Mark />The BMW Museum</span>
            <button className="menu-btn" onClick={() => setOpen(false)}>Close</button>
          </header>
          <nav>
            {[...LINKS, ['/about', 'About'] as const].map(([to, t]) => (
              <Go key={to} to={to} onClick={() => setOpen(false)} aria-current={cur(to)}>{t}</Go>
            ))}
          </nav>
        </div>
      )}
    </>
  );
}

export function Foot() {
  return (
    <footer className="foot">
      <div className="wrap">
        <div className="cols">
          <div>
            <p className="head" style={{ color: '#fff' }}>The BMW Museum</p>
            <p style={{ marginTop: '1rem' }}>An independent, non-commercial tribute. It is not run, sponsored or endorsed by BMW AG. BMW, the roundel, M and model names are trademarks of BMW AG and appear here only to identify the cars.</p>
          </div>
          <ul>
            {LINKS.slice(0, 3).map(([to, t]) => <li key={to}><Go to={to}>{t}</Go></li>)}
          </ul>
          <ul>
            {LINKS.slice(3).map(([to, t]) => <li key={to}><Go to={to}>{t}</Go></li>)}
            <li><Go to="/about">About and credits</Go></li>
          </ul>
        </div>
        <p className="fine">The 3D cars are original reconstructions made for this site from published dimensions. They are not manufacturer data.</p>
      </div>
    </footer>
  );
}

const PATHS: Record<string, ReactNode> = {
  door: <><path d="M4 13 9 4h8a3 3 0 0 1 3 3v13H4z" /><path d="M4 13h16M14 16.5h3" /></>,
  hood: <><path d="M3 17h18M5 17l1-4 12-9 2 1-9 8" /></>,
  boot: <><path d="M21 17H3M19 17l-1-4L6 4 4 5l9 8" /></>,
  mirror: <><path d="M4 7h11a4 4 0 0 1 4 4v2a3 3 0 0 1-3 3H8a4 4 0 0 1-4-4z" /><path d="M9 16l-2 4" /></>,
  light: <><path d="M12 5c5 0 7 3 7 7s-2 7-7 7c1-4 1-10 0-14z" /><path d="M8 7 3 6M8 12H2M8 17l-5 1" /></>,
  brake: <><circle cx="12" cy="12" r="5" /><path d="M5 6a9 9 0 0 0 0 12M19 6a9 9 0 0 1 0 12M12 9.5v3M12 15v.1" /></>,
  hazard: <><path d="M12 4 21 19H3z" /><path d="m12 10 4 6.5H8z" /></>,
  moon: <path d="M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10z" />,
  sun: <><circle cx="12" cy="12" r="4" /><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4" /></>,
  seat: <><path d="M8 4c2 0 2 2 2.5 5L12 15h6v4H9L6 7c-.4-2 .5-3 2-3z" /></>,
  orbit: <><circle cx="12" cy="12" r="3" /><path d="M20 9c1 3-2 6-8 6s-9-3-8-6M4 9l-1.5 2M4 9l2 1.5" /></>,
  play: <path d="M7 5v14l12-7z" />,
  stop: <path d="M7 7h10v10H7z" />,
  left: <path d="m14.5 5-7 7 7 7" />,
  right: <path d="m9.5 5 7 7-7 7" />,
  plus: <path d="M12 5v14M5 12h14" />,
  close: <path d="m6 6 12 12M18 6 6 18" />,
  reset: <><path d="M5 9a8 8 0 1 1-1 5" /><path d="M4 4v5h5" /></>,
  camera: <><path d="M4 8h3l2-3h6l2 3h3v11H4z" /><circle cx="12" cy="13" r="3.5" /></>,
  dots: <><circle cx="12" cy="12" r="2.4" /><circle cx="12" cy="12" r="8" /></>,
  wheel: <><circle cx="12" cy="12" r="8.5" /><circle cx="12" cy="12" r="2.2" /><path d="M12 9.8V3.5M13.9 13.1l5.6 3.2M10.1 13.1l-5.6 3.2" /></>,
};
export function Icon({ n }: { n: keyof typeof PATHS | string }) {
  return <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">{PATHS[n]}</svg>;
}

export function useTitle(t: string) {
  useEffect(() => {
    document.title = t === '' ? 'The BMW Museum' : `${t} · The BMW Museum`;
  }, [t]);
}
/** Dark or light text over the canvas, following the lights of the room. */
export function useTone(room: string | null) {
  const night = useStage((s) => (room ? !!s.night[room] : false));
  useEffect(() => {
    document.body.dataset.tone = night ? 'night' : 'day';
    return () => void (document.body.dataset.tone = 'day');
  }, [night]);
  return night;
}
