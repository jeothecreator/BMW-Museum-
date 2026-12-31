import { at } from '../base';
import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useEffect, useMemo, useRef, useState } from 'react';
import { MathUtils, Vector3 } from 'three';
import { CARS } from '../data/cars';
import { HALLS } from '../data/halls';
import { VEHICLES, vehicle, years } from '../data/vehicles';
import { reducedMotion, useStage } from '../state/stage';
import { director, type Shot } from '../three/director';
import { reset } from '../three/views';
import { world } from '../three/world';
import { Picture } from '../ui/Elevation';
import { Foot, Go, useTitle, useTone } from '../ui/parts';
import { PistonRow } from '../ui/PistonRow';

gsap.registerPlugin(ScrollTrigger, useGSAP);

/** Camera stops as angle, distance and height around the car. */
const STOPS = [
  { a: 38, r: 9.0, y: 1.45, t: [0, 0.78, 0], fov: 33 },
  { a: 92, r: 8.0, y: 1.2, t: [0, 0.75, 0], fov: 33 },
  { a: 146, r: 8.0, y: 2.7, t: [0, 0.7, 0], fov: 33 },
  { a: 128, r: 5.6, y: 2.3, t: [0, 0.8, 0.1], fov: 36 },
  { a: 180, r: 10.4, y: 2.3, t: [0, 3.3, 3], fov: 56 },
] as const;
/** which doorway of the rotunda belongs to which hall */
const DOOR = [2, 1, 0, 8, 7, 6, 5, 4, 3];

const LINEUP = ['isetta-250', '328', '507', '2002-turbo', 'e9-30csl', 'e26-m1', 'e30-m3', 'e39-m5', 'e52-z8', 'e53-x5', 'e46-m3-csl', 'i01-i3', 'i12-i8', 'g82-m4', 'g42-m240i', 'na5-ix3'];

export default function Home() {
  useTitle('');
  useTone(null);
  const root = useRef<HTMLDivElement>(null);
  const rail = useRef<HTMLDivElement>(null);
  const labels = useRef<HTMLUListElement>(null);
  const look = useRef<number | null>(null);
  const [q, setQ] = useState('');

  useEffect(() => {
    const st = useStage.getState();
    reset();
    st.enter('atrium', { studio: '507' });
    director.page(true);
    let k = 0, opened = -1;
    const aim = new Vector3(0, 0, 0);
    director.rail = (dt) => {
      const el = rail.current;
      const p = el ? MathUtils.clamp(scrollY / Math.max(1, el.offsetHeight - innerHeight), 0, 1) * (STOPS.length - 1) : 0;
      k = p;
      const i = Math.min(STOPS.length - 2, Math.floor(p)), f = MathUtils.smootherstep(p - i, 0.1, 0.95);
      const a = STOPS[i], b = STOPS[i + 1], mix = (x: number, y: number) => MathUtils.lerp(x, y, f);
      const drift = p < 0.1 && !reducedMotion() ? Math.sin(world.time * 0.22) * 4 * (1 - p * 10) : 0;
      const th = MathUtils.degToRad(mix(a.a, b.a) + drift), r = mix(a.r, b.r);
      const tgt = new Vector3(mix(a.t[0], b.t[0]), mix(a.t[1], b.t[1]), mix(a.t[2], b.t[2]));
      const d = look.current === null ? null : world.asset?.info.doors?.[DOOR[look.current]];
      aim.lerp(d ? new Vector3(d.x * 0.3, 0.2, -d.y * 0.12) : new Vector3(), 1 - Math.exp(-dt * 3));
      tgt.add(aim);
      const act = p > 1.45 && p < 3.55 ? 1 : 0;
      if (act !== opened) {
        opened = act;
        useStage.getState().set({ open: act ? { door_FL: 1, door_FR: 1, hood: 1, trunk: 1 } : {} });
      }
      const s: Shot = { p: [Math.sin(th) * r, mix(a.y, b.y), Math.cos(th) * r], t: [tgt.x, tgt.y, tgt.z], fov: mix(a.fov, b.fov) };
      return s;
    };
    const place = () => {
      const wide = innerWidth > 860;
      director.shift.x = wide ? 0.19 * (k < 3.2 ? 1 : Math.max(0, 1 - (k - 3.2) * 2)) : 0;
      director.shift.y = wide ? 0 : -0.13;
      // names over the doorways
      const ul = labels.current, info = world.asset?.info;
      if (ul && info?.doors && director.camera) {
        const show = k > 3.45;
        ul.style.opacity = show ? '1' : '0';
        ul.style.visibility = show ? 'visible' : 'hidden';
        if (show)
          HALLS.forEach((_, i) => {
            const d = info.doors![DOOR[i]], li = ul.children[i] as HTMLElement;
            const v = new Vector3(d.x, d.h + 0.55, -d.y).project(director.camera!);
            const on = v.z < 1 && Math.abs(v.x) < 0.98 && Math.abs(v.y) < 0.98;
            li.style.visibility = on ? '' : 'hidden';
            if (on) li.style.transform = `translate(${((v.x + 1) / 2) * innerWidth}px, ${((1 - v.y) / 2) * innerHeight}px) translate(-50%, -100%)`;
          });
      }
    };
    const un = world.onFrame(place);
    const lamp = useStage.subscribe((s, o) => {
      if (s.ready && !o.ready) setTimeout(() => useStage.getState().set({ lights: { ...useStage.getState().lights, head: true, drl: true, tail: true } }), 900);
    });
    return () => {
      director.rail = null;
      director.page(false);
      director.shift.x = director.shift.y = 0;
      un();
      lamp();
      useStage.getState().set({ covered: false });
    };
  }, []);

  useGSAP(
    () => {
      ScrollTrigger.create({ trigger: '.home-solid', start: 'top top', onToggle: (s) => useStage.getState().set({ covered: s.isActive }), end: 'bottom -100%' });
      // on a phone the text sits below the car, so it has to be gone before it reaches it
      const phone = innerWidth <= 860, into = phone ? ['top 26%', 'top 2%'] : ['top 55%', 'top 15%'], out = phone ? ['bottom 98%', 'bottom 80%'] : ['bottom 80%', 'bottom 45%'];
      gsap.utils.toArray<HTMLElement>('.rail .beat').forEach((el) => {
        const inner = el.querySelector('.beat-in')!;
        if (el.dataset.first === undefined) gsap.fromTo(inner, { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, ease: 'none', scrollTrigger: { trigger: el, start: into[0], end: into[1], scrub: 0.4 } });
        if (el.dataset.last === undefined) gsap.fromTo(inner, { autoAlpha: 1, y: 0 }, { autoAlpha: 0, y: -40, ease: 'none', immediateRender: false, scrollTrigger: { trigger: el, start: out[0], end: out[1], scrub: 0.4 } });
      });
      const mm = gsap.matchMedia();
      mm.add('(min-width: 861px) and (prefers-reduced-motion: no-preference)', () => {
        const track = root.current!.querySelector<HTMLElement>('.lineup ol')!;
        const dist = () => track.scrollWidth - innerWidth;
        gsap.to(track, { x: () => -dist(), ease: 'none', scrollTrigger: { trigger: '.lineup', pin: true, scrub: 0.6, end: () => `+=${dist()}`, invalidateOnRefresh: true } });
      });
    },
    { scope: root },
  );

  const hits = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return null;
    return VEHICLES.filter((v) => `${v.full} ${v.gen ?? ''} ${v.series} ${v.engine ?? ''} ${v.from}`.toLowerCase().includes(s)).slice(0, 5);
  }, [q]);

  return (
    <main ref={root}>
      <div className="page over rail" ref={rail}>
        <section className="beat" data-first>
          <div className="beat-in">
            <h1 className="display">The BMW Museum</h1>
            <p className="lede">Nine halls of cars you can walk around, open up and sit in. One hundred and ten years of history to scroll through.</p>
            <div className="row">
              <Go className="btn" to="/museum/origins">Enter the first hall</Go>
              <Go className="btn quiet" to="/museum">See the floor plan</Go>
            </div>
          </div>
        </section>
        <section className="beat">
          <div className="beat-in">
            <h2 className="title">Start with a 507</h2>
            <p className="lede">Two hundred and fifty-one were built between 1956 and 1959, and every one lost money. Elvis Presley drove his in Germany.</p>
          </div>
        </section>
        <section className="beat">
          <div className="beat-in">
            <h2 className="title">Everything opens</h2>
            <p className="lede">Doors, bonnet, boot and lamps work on every car here. Look under the lid and you will find the right engine.</p>
          </div>
        </section>
        <section className="beat">
          <div className="beat-in">
            <h2 className="title">Then make it yours</h2>
            <p className="lede">Change paint, wheels, leather, trim and aero parts in the studio, and see each choice at once.</p>
            <div className="row"><Go className="btn" to="/studio/507">Open this 507 in the studio</Go></div>
          </div>
        </section>
        <section className="beat halls-beat" data-last>
          <div className="beat-in">
            <h2 className="title">Nine doors</h2>
            <ol className="hall-list" onMouseLeave={() => (look.current = null)}>
              {HALLS.map((h, i) => (
                <li key={h.id} onMouseEnter={() => (look.current = i)} onFocus={() => (look.current = i)}>
                  <Go to={`/museum/${h.id}`}><span className="num">{h.no}</span>{h.name}</Go>
                </li>
              ))}
            </ol>
          </div>
        </section>
      </div>
      <ul className="door-labels" ref={labels} aria-hidden="true">
        {HALLS.map((h) => <li key={h.id}><b className="num">{h.no}</b>{h.name}</li>)}
      </ul>

      <div className="home-solid" data-solid>
        <section className="lineup" aria-label="The collection to scale">
          <header className="wrap">
            <h2 className="title">Side by side, at one scale</h2>
            <p className="lede">From an Isetta at 2.29 metres to an X5 more than twice as long.</p>
          </header>
          <ol>
            {LINEUP.map((id) => {
              const v = vehicle(id)!, c = CARS.find((q) => q.id === id)!;
              return (
                <li key={id} style={{ '--len': (v.length ?? 4500) / 1000 } as React.CSSProperties}>
                  <Go to={`/vehicle/${id}`}>
                    <img src={at(`/renders/${id}-side.webp`)} alt="" loading="lazy" decoding="async" />
                    <span className="num">{c.year}</span>
                    <strong>{c.name.replace('BMW ', '')}</strong>
                  </Go>
                </li>
              );
            })}
          </ol>
        </section>

        <section className="wrap engine-teaser">
          <div>
            <h2 className="title">See how it works</h2>
            <p className="lede">Six pistons in the firing order BMW has used since 1933. In the engineering hall you can take whole engines apart, spin a turbo, shift a planetary gearbox and blow air over a car.</p>
            <div className="row"><Go className="btn" to="/engineering/engines">Open the engineering hall</Go></div>
          </div>
          <PistonRow />
        </section>

        <section className="wrap finder">
          <h2 className="title">Looking for a certain car?</h2>
          <label className="sr" htmlFor="find">Search the collection</label>
          <input id="find" type="search" placeholder="Try E30, V10 or 1972" value={q} onChange={(e) => setQ(e.target.value)} autoComplete="off" />
          <div aria-live="polite">
            {hits && hits.length === 0 && <p className="lede">Nothing by that name. The collection has {VEHICLES.length} cars, so try a year or an engine.</p>}
            {hits && hits.length > 0 && (
              <ul className="find-hits">
                {hits.map((v) => (
                  <li key={v.id}>
                    <Go to={`/vehicle/${v.id}`}>
                      <Picture v={v} />
                      <span><strong>{v.full}</strong><span className="small">{years(v)}{v.engine ? `, ${v.engine}` : ''}</span></span>
                    </Go>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <p className="row">
            <Go className="link" to="/collection">Browse all {VEHICLES.length} cars</Go>
            <Go className="link" to="/timeline">Go through the years</Go>
            <Go className="link" to="/compare?ids=e30-m3,g82-m4">Compare two M cars</Go>
          </p>
        </section>
        <Foot />
      </div>
    </main>
  );
}
