import { useEffect, useMemo } from 'react';
import { useParams } from 'react-router-dom';
import { carById } from '../data/cars';
import { HALLS } from '../data/halls';
import { PHOTOS } from '../data/photos';
import { TIMELINE } from '../data/timeline';
import { fmt, VEHICLES, vehicle, years, type Vehicle as V } from '../data/vehicles';
import { reducedMotion, useStage } from '../state/stage';
import { director } from '../three/director';
import { reset, view } from '../three/views';
import { world } from '../three/world';
import { Elevation, Picture } from '../ui/Elevation';
import { Foot, Go, useTitle, useTone } from '../ui/parts';
import { Photo, PhotoCard } from '../ui/Photo';
import { PowerField, SpecSheet } from '../ui/Spec';
import { Dock, Figures, Hotspots } from '../ui/Viewer';
import NotFound from './NotFound';

export default function Vehicle() {
  const { id = '' } = useParams();
  const v = vehicle(id);
  return v ? <Record key={v.id} v={v} /> : <NotFound />;
}

function Hero({ v }: { v: V }) {
  const id = v.model!, car = carById(id)!;
  const ready = useStage((s) => s.ready), arrived = useStage((s) => s.arrived), seat = useStage((s) => s.view);
  useTone('studio');
  useEffect(() => {
    reset();
    useStage.getState().enter('studio', { studio: id });
    director.page(true);
    const f = () => {
      const c = scrollY > innerHeight * 0.95;
      if (useStage.getState().covered !== c) useStage.getState().set({ covered: c });
    };
    addEventListener('scroll', f, { passive: true });
    return () => {
      removeEventListener('scroll', f);
      reset();
      director.page(false);
      director.offset(0, 0, 0);
    };
  }, [id]);
  useEffect(() => {
    if (!ready) return;
    let live = true;
    director.offset(innerWidth > 860 ? 0.17 : 0, innerWidth > 860 ? 0 : -0.06, 0);
    director.cut(world.portrait(0, { yaw: -1.9, dist: 9, h: 2.2 }));
    void director.fly(view('portrait'), reducedMotion() ? 0 : 3.2, { ease: 'power2.out' }).then(() => live && useStage.getState().set({ arrived: true }));
    return () => {
      live = false;
    };
  }, [ready]);
  return (
    <section className="over v-hero" data-seated={seat !== 'orbit'}>
      <div className="v-name">
        <h1 className="display">{v.name}</h1>
        <p className="lede">{car.line}</p>
        <div className="row">
          <Go className="btn" to={`/studio/${id}`}>Configure it</Go>
          <Go className="btn quiet" to={`/compare?ids=${v.id}`}>Compare it</Go>
        </div>
      </div>
      <Figures v={v} />
      <Hotspots id={id} />
      {arrived && <Dock id={id} room="studio" />}
    </section>
  );
}

function Record({ v }: { v: V }) {
  useTitle(v.full);
  useEffect(() => {
    if (!v.model) useStage.getState().enter('none');
  }, [v]);
  const photo = PHOTOS[v.id];
  const halls = HALLS.filter((h) => v.tags.some((t) => h.tags.includes(t)));
  const shown = HALLS.filter((h) => v.model && h.cars.includes(v.model));
  const moment = TIMELINE.find((m) => m.cars.includes(v.id));
  const kin = useMemo(() => {
    const same = VEHICLES.filter((q) => q.series === v.series && q.id !== v.id);
    const rest = VEHICLES.filter((q) => q.series !== v.series && q.tags.some((t) => v.tags.includes(t))).sort((a, b) => Math.abs(a.from - v.from) - Math.abs(b.from - v.from));
    return [...same.sort((a, b) => Math.abs(a.from - v.from) - Math.abs(b.from - v.from)), ...rest].slice(0, 4);
  }, [v]);
  const big: [string, string | null][] = [['Power', fmt(v.ps, 'PS')], ['Torque', fmt(v.nm, 'Nm')], ['0–100 km/h', v.t100 === null ? null : fmt(v.t100, 's', 1)], ['Top speed', fmt(v.vmax, 'km/h')]];
  const spec = big.filter(([, q]) => q);

  return (
    <>
      <main className={`page ${v.model ? '' : 'solid'}`}>
        {v.model ? (
          <Hero v={v} />
        ) : (
          <header className="wrap v-plain">
            <h1 className="display">{v.name}</h1>
            <p className="lede">{years(v)}{v.gen ? `, ${v.gen}` : ''}. There is no 3D model of this car yet{!photo && v.length && v.height && v.wheelbase ? ', so here it is as a drawing to scale' : ''}.</p>
            {photo ? <Photo v={v} first /> : v.length && v.height && v.wheelbase ? <Elevation v={v} dims span={Math.max(5200, v.length + 500)} className="v-draw" /> : null}
          </header>
        )}
        <div className="v-body" data-solid={v.model ? '' : undefined}>
          <div className="wrap">
            <p className="v-fact">{v.fact}</p>
            {spec.length > 0 && (
              <dl className="v-big">
                {spec.map(([k, q]) => {
                  const [n, u] = q!.split(' ');
                  return <div key={k}><dd>{n}<small> {u}</small></dd><dt>{k}</dt></div>;
                })}
              </dl>
            )}
            <div className="v-cols">
              <SpecSheet v={v} />
              {(v.model || (photo && v.length && v.height && v.wheelbase)) && <Elevation v={v} dims className="v-draw small" />}
            </div>
            {v.model && <Photo v={v} />}
            <PowerField v={v} />
            <section className="v-links">
              {shown.length > 0 && <p>On show in {shown.map((h, i) => <span key={h.id}>{i ? ' and ' : ''}<Go className="link" to={`/museum/${h.id}?car=${v.model}`}>Hall {h.no}, {h.name}</Go></span>)}.</p>}
              {!shown.length && halls.length > 0 && <p>Part of the story in {halls.slice(0, 2).map((h, i) => <span key={h.id}>{i ? ' and ' : ''}<Go className="link" to={`/museum/${h.id}`}>Hall {h.no}, {h.name}</Go></span>)}.</p>}
              {moment && <p>It belongs to <Go className="link" to={`/timeline/${moment.year}`}>{moment.year}: {moment.title}</Go>.</p>}
              {!v.model && <p><Go className="link" to={`/compare?ids=${v.id}`}>Compare it with another car</Go></p>}
            </section>
            <section className="v-kin">
              <h2 className="head">Close relatives</h2>
              <ul className="cards">{kin.map((q) => <Card key={q.id} v={q} photo />)}</ul>
            </section>
          </div>
        </div>
      </main>
      <Foot />
    </>
  );
}

export function Card({ v, photo, children }: { v: V; photo?: boolean; children?: React.ReactNode }) {
  return (
    <li className="card">
      <Go to={`/vehicle/${v.id}`}>
        {photo ? <PhotoCard v={v} /> : <Picture v={v} />}
        <strong>{v.name}</strong>
        <span className="small">{years(v)}{v.ps ? <>, <span className="num">{v.ps} PS</span></> : null}{photo && v.model ? ', in 3D' : ''}</span>
      </Go>
      {children}
    </li>
  );
}
