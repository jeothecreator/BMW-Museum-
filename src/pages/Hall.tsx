import { useEffect, useMemo, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { carById } from '../data/cars';
import { hallById, HALLS } from '../data/halls';
import { VEHICLES, years } from '../data/vehicles';
import { reducedMotion, useStage } from '../state/stage';
import { director, type Shot } from '../three/director';
import { reset } from '../three/views';
import { world } from '../three/world';
import { Go, Icon, useTitle, useTone } from '../ui/parts';
import { Dock, Hotspots } from '../ui/Viewer';
import NotFound from './NotFound';

/** Walk up to one of the doorways; the curtain takes over on the way. */
function leave(back: boolean) {
  const info = world.asset?.info, e = world.asset ? world.entry() : null;
  if (!info?.doors?.length || !e || reducedMotion()) return;
  const near = [...info.doors].sort((a, b) => Math.hypot(a.x - e.p[0], -a.y - e.p[2]) - Math.hypot(b.x - e.p[0], -b.y - e.p[2]));
  const d = back ? near[0] : near[near.length - 1];
  if (director.inside) director.stand();
  const s: Shot = { p: [d.x + d.face[0] * 1.6, 1.6, -(d.y + d.face[1] * 1.6)], t: [d.x - d.face[0] * 2, 1.75, -(d.y - d.face[1] * 2)], fov: 50 };
  return director.fly(s, 1.6, { ease: 'power2.in', free: false });
}

export default function Hall() {
  const { hall = '' } = useParams();
  const h = hallById(hall);
  return h ? <Room key={h.id} id={h.id} /> : <NotFound />;
}

function Room({ id }: { id: string }) {
  const h = hallById(id)!;
  const i = HALLS.indexOf(h), prev = HALLS[(i + HALLS.length - 1) % HALLS.length], next = HALLS[(i + 1) % HALLS.length];
  const [sp, setSp] = useSearchParams();
  const focus = useStage((s) => s.focus), ready = useStage((s) => s.ready), arrived = useStage((s) => s.arrived), view = useStage((s) => s.view), spots = useStage((s) => s.hotspots);
  const [about, setAbout] = useState(false);
  const night = useTone(id);
  const phase = !arrived ? 'intro' : view !== 'orbit' ? 'seat' : 'car';
  const carId = h.cars[Math.min(focus, h.cars.length - 1)], car = carById(carId)!;
  useTitle(h.name);

  useEffect(() => {
    reset();
    useStage.getState().enter('hall', { hall: id, focus: Math.max(0, h.cars.indexOf(sp.get('car') ?? '')) });
    return () => {
      reset();
      director.offset(0, 0, 0);
    };
    // the address is only read on the way in
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  // step inside, look around, then walk up to the car
  useEffect(() => {
    if (!ready) return;
    let live = true;
    director.cut(world.entry());
    const t = setTimeout(async () => {
      await director.fly(world.portrait(useStage.getState().focus), 3.4);
      if (live) useStage.getState().set({ arrived: true });
    }, reducedMotion() ? 0 : 1500);
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [ready]);

  useEffect(
    () =>
      useStage.subscribe((s, o) => {
        if (s.focus === o.focus || !s.arrived) return;
        const seated = !!director.inside;
        if (seated) director.stand();
        s.set({ open: {}, view: 'orbit', driving: false, steer: 0 });
        setSp({ car: h.cars[s.focus] }, { replace: true, preventScrollReset: true });
        void director.fly(world.portrait(s.focus), 2.8);
      }),
    [h, setSp],
  );
  useEffect(() => director.offset(innerWidth > 860 ? (about ? -0.15 : phase === 'seat' ? 0 : phase === 'intro' ? 0.1 : 0.07) : 0, innerWidth > 860 ? -0.03 : -0.1), [about, phase]);

  const more = useMemo(() => VEHICLES.filter((v) => v.tags.some((t) => h.tags.includes(t)) && !h.cars.includes(v.id)).sort((a, b) => a.from - b.from), [h]);

  return (
    <main className="page over hall" data-phase={phase} data-seated={view !== 'orbit'}>
      <header className="hall-top">
        <h1><span className="num">Hall {h.no}</span> {h.name}</h1>
        <div className="row">
          <button type="button" className="link" aria-expanded={about} onClick={() => setAbout(!about)}>About this hall</button>
          <Go className="link" to="/museum">Floor plan</Go>
        </div>
      </header>

      <Go className="portal back" to={`/museum/${prev.id}`} before={() => leave(true)} aria-label={`Previous hall: ${prev.name}`}>
        <Icon n="left" /><span>{prev.name}</span>
      </Go>
      <Go className="portal on" to={`/museum/${next.id}`} before={() => leave(false)} aria-label={`Next hall: ${next.name}`}>
        <span>{next.name}</span><Icon n="right" />
      </Go>

      <section className="hall-intro" aria-hidden={phase !== 'intro'}>
        <p className="title">{h.name}</p>
        <p className="lede">{h.intro}</p>
      </section>

      <section className="hall-car" aria-hidden={phase !== 'car'} inert={phase !== 'car'}>
        {h.cars.length > 1 && (
          <div className="car-tabs" role="tablist" aria-label="Cars in this hall">
            {h.cars.map((c, n) => (
              <button key={c} role="tab" aria-selected={n === focus} onClick={() => useStage.getState().set({ focus: n })}>{carById(c)!.short}</button>
            ))}
          </div>
        )}
        <div className="car-text" key={carId}>
          <h2 className="title">{car.name}</h2>
          <p className="lede">{car.line}</p>
          <div className="row">
            <Go className="btn" to={`/studio/${carId}`}>Configure this car</Go>
            <Go className="btn quiet" to={`/vehicle/${car.vehicle}`}>Read its record</Go>
          </div>
        </div>
      </section>

      <Hotspots id={carId} />
      {phase !== 'intro' && !(spots && innerWidth <= 860) && <Dock id={carId} room={id} />}
      {phase !== 'intro' && spots && innerWidth <= 860 && (
        <button type="button" className="btn hall-done" onClick={() => useStage.getState().set({ hotspots: false })}>Done with details</button>
      )}

      {about && (
        <aside className="drawer" data-tone={night ? 'night' : 'day'} aria-label="About this hall">
          <button type="button" className="round" aria-label="Close" onClick={() => setAbout(false)}><Icon n="close" /></button>
          <p className="num small">{h.years}</p>
          <h2 className="head">{h.name}</h2>
          <p>{h.intro}</p>
          <p className="small">{h.architecture}</p>
          <h3>Also part of this chapter</h3>
          <ul>
            {more.map((v) => (
              <li key={v.id}><Go to={`/vehicle/${v.id}`}><span>{v.name}</span><span className="num">{years(v)}</span></Go></li>
            ))}
          </ul>
        </aside>
      )}
    </main>
  );
}
