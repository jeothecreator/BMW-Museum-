import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useParams } from 'react-router-dom';
import { carById, CARS, stockConfig, type CarModel } from '../data/cars';
import { CALIPERS, DASHES, GLOW, LEATHER, RIMS, RIM_FINISH, SEATS, THREADS, TRIMS, WHEELS } from '../data/options';
import { INDIVIDUAL } from '../data/paints';
import type { CarConfig, Finish, Paint, WheelFinish } from '../data/types';
import { reducedMotion, useStage } from '../state/stage';
import { director } from '../three/director';
import { goTo, reset, view } from '../three/views';
import { world } from '../three/world';
import { ColourPicker, Swatches } from '../ui/Colour';
import { Go, Icon, useTitle, useTone } from '../ui/parts';
import { travel } from '../ui/veil';
import { Dock, Hotspots } from '../ui/Viewer';
import NotFound from './NotFound';

const TABS = ['Paint', 'Wheels', 'Body', 'Cabin'] as const;
type Tab = (typeof TABS)[number];
const FINISHES: [Finish, string][] = [['solid', 'Gloss'], ['metallic', 'Metallic'], ['pearl', 'Pearl'], ['matte', 'Matte'], ['frozen', 'Frozen']];

export default function Studio() {
  const { model = '' } = useParams();
  const car = carById(model);
  return car ? <Bench key={car.id} car={car} /> : <NotFound />;
}

function Choice<T extends string>({ title, list, names, value, onPick }: { title: string; list: readonly T[]; names: Record<T, string>; value: T; onPick: (v: T) => void }) {
  if (list.length < 2) return null;
  return (
    <Group title={title}>
      <div className="choice" role="radiogroup" aria-label={title}>
        {list.map((q) => (
          <button type="button" key={q} role="radio" aria-checked={q === value} onClick={() => onPick(q)}>{names[q]}</button>
        ))}
      </div>
    </Group>
  );
}
function Group({ title, note, children }: { title: string; note?: ReactNode; children: ReactNode }) {
  return (
    <section className="group">
      <h2>{title}{note && <span>{note}</span>}</h2>
      {children}
    </section>
  );
}
const PART = { body: 'Body colour', black: 'Black', carbon: 'Carbon fibre' };

function Bench({ car }: { car: CarModel }) {
  const id = car.id;
  const saved = useStage((s) => s.configs[id]);
  const cfg = saved ?? stockConfig(id), stock = car.stock;
  const { set, configure, resetConfig, enter } = useStage.getState();
  const ready = useStage((s) => s.ready), arrived = useStage((s) => s.arrived), seat = useStage((s) => s.view), placed = useStage((s) => s.placed);
  const [tab, setTab] = useState<Tab>('Paint');
  const [folded, setFolded] = useState(false);
  const [shot, setShot] = useState(false);
  const body = useRef<HTMLDivElement>(null);
  useTone('studio');
  useTitle(`${car.name} in the studio`);

  useEffect(() => {
    reset();
    enter('studio', { studio: id });
    return () => {
      reset();
      director.offset(0, 0, 0);
    };
  }, [id, enter]);
  useEffect(() => {
    if (!ready) return;
    let live = true;
    director.cut(world.entry());
    const t = setTimeout(async () => {
      set({ lights: { ...useStage.getState().lights, drl: true } });
      await director.fly(view('portrait'), 2.6);
      if (live) set({ arrived: true });
    }, reducedMotion() ? 0 : 350);
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [ready, set]);
  useEffect(() => {
    const place = () => {
      const wide = innerWidth > 860;
      if (seat !== 'orbit') return director.offset(wide && !folded ? -0.12 : 0, 0);
      director.offset(wide && !folded ? -0.13 : 0, wide ? 0.02 : folded ? 0 : -0.2);
    };
    place();
    addEventListener('resize', place);
    return () => removeEventListener('resize', place);
  }, [folded, seat]);

  const put = (p: Partial<CarConfig>) => configure(id, p);
  const open = (t: Tab) => {
    setTab(t);
    setFolded(false);
    body.current?.scrollTo(0, 0);
    if (!arrived) return;
    if (t === 'Wheels') void goTo('wheel');
    else if (t === 'Cabin') void goTo('driver');
    else void goTo('portrait');
  };
  const paint = (p: Paint) => put({ paint: p });
  const changed = JSON.stringify(cfg) !== JSON.stringify(stock);
  const kits = placed && world.cars[0]?.id === id ? world.cars[0].rig.options : [];
  const spoilers = kits.filter((o) => o.group === 'spoiler').map((o) => [o.name.replace(/^opt_(trunk_)?/, ''), o.label] as const);
  const documented = car.paints.some((p) => p.name === cfg.paint.name && p.hex === cfg.paint.hex);
  const bespoke = INDIVIDUAL.filter((p) => !p.individual || +car.year >= 1986);

  const snap = () => {
    const c = world.gl?.domElement;
    if (!c || !world.scene || !director.camera) return;
    world.gl!.render(world.scene, director.camera);
    c.toBlob((b) => {
      if (!b) return;
      const a = document.createElement('a');
      a.href = URL.createObjectURL(b);
      a.download = `${id}-studio.png`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
      setShot(true);
      setTimeout(() => setShot(false), 2200);
    }, 'image/png');
  };

  return (
    <main className="page over studio" data-seated={seat !== 'orbit'} data-folded={folded}>
      <header className="studio-top">
        <h1 className="sr">{car.name} in the studio</h1>
        <label className="studio-pick">
          <span className="sr">Car on the plinth</span>
          <select value={id} onChange={(e) => void travel(`/studio/${e.target.value}`)}>
            {CARS.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </label>
        <Go className="link" to={`/vehicle/${car.vehicle}`}>Read its record</Go>
      </header>

      <Hotspots id={id} />
      {arrived && (
        <Dock id={id} room="studio">
          <button type="button" onClick={snap}><Icon n="camera" /><span>{shot ? 'Saved' : 'Picture'}</span></button>
        </Dock>
      )}

      <aside className="bench" aria-label="Configurator">
        <div className="bench-tabs">
          <div role="tablist" aria-label="What to change">
          {TABS.map((t) => <button type="button" key={t} role="tab" aria-selected={t === tab} onClick={() => open(t)}>{t}</button>)}
          </div>
          <button type="button" className="fold" aria-expanded={!folded} aria-label={folded ? 'Show options' : 'Hide options'} onClick={() => setFolded(!folded)}><Icon n={folded ? 'plus' : 'close'} /></button>
        </div>
        <div className="bench-body" ref={body} role="tabpanel" aria-label={tab}>
          {tab === 'Paint' && (
            <>
              <Group title="Colours of the time" note={documented ? `${cfg.paint.name}${cfg.paint.code ? `, code ${cfg.paint.code}` : ''}` : undefined}>
                <PaintRow list={car.paints} value={cfg.paint} onPick={paint} />
              </Group>
              {+car.year >= 1986 && (
                <Group title="BMW Individual" note={bespoke.some((p) => p.name === cfg.paint.name && p.hex === cfg.paint.hex) ? cfg.paint.name : undefined}>
                  <PaintRow list={bespoke} value={cfg.paint} onPick={paint} />
                </Group>
              )}
              <Group title="Any colour">
                <ColourPicker label="Paint" value={cfg.paint.hex} onChange={(hex) => put({ paint: { name: 'Your own colour', hex, finish: cfg.paint.finish } })} />
              </Group>
              <Group title="Finish">
                <div className="choice" role="radiogroup" aria-label="Finish">
                  {FINISHES.map(([k, t]) => (
                    <button type="button" key={k} role="radio" aria-checked={cfg.paint.finish === k} onClick={() => put({ paint: { ...cfg.paint, finish: k } })}>{t}</button>
                  ))}
                </div>
              </Group>
            </>
          )}
          {tab === 'Wheels' && (
            <>
              <Choice title="Design" list={car.rims} names={RIMS} value={cfg.rim} onPick={(rim) => put({ rim })} />
              <Group title="Wheel finish" note={RIM_FINISH[cfg.rimFinish][0]}>
                <Swatches label="Wheel finish" list={Object.values(RIM_FINISH)} value={RIM_FINISH[cfg.rimFinish][1]} onPick={(c) => put({ rimFinish: (Object.keys(RIM_FINISH) as WheelFinish[]).find((k) => RIM_FINISH[k][1] === c)! })} />
              </Group>
              <Group title={+car.year < 1965 ? 'Brake colour' : 'Brake calipers'} note={CALIPERS.find(([, c]) => c === cfg.caliper)?.[0]}>
                <Swatches label="Brake colour" list={CALIPERS} value={cfg.caliper} onPick={(caliper) => put({ caliper })} />
              </Group>
            </>
          )}
          {tab === 'Body' && (
            <>
              {car.exterior.includes('roof') && <Choice title="Roof" list={['body', 'black', 'carbon'] as const} names={PART} value={cfg.roof} onPick={(roof) => put({ roof })} />}
              {car.exterior.includes('hood') && <Choice title="Bonnet" list={['body', 'carbon'] as const} names={PART} value={cfg.hood} onPick={(hood) => put({ hood })} />}
              {car.exterior.includes('mirrors') && <Choice title="Mirrors" list={['body', 'black', 'carbon'] as const} names={PART} value={cfg.mirrors} onPick={(mirrors) => put({ mirrors })} />}
              {car.exterior.includes('brightwork') && <Choice title="Brightwork" list={['chrome', 'black'] as const} names={{ chrome: 'Chrome', black: 'Black' }} value={cfg.brightwork} onPick={(brightwork) => put({ brightwork })} />}
              {car.exterior.includes('glass') && <Choice title="Glass" list={['clear', 'privacy'] as const} names={{ clear: 'Clear', privacy: 'Tinted' }} value={cfg.glass} onPick={(glass) => put({ glass })} />}
              {spoilers.length > 0 && (
                <Group title="Spoiler">
                  <div className="choice" role="radiogroup" aria-label="Spoiler">
                    <button type="button" role="radio" aria-checked={cfg.spoiler === null} onClick={() => { put({ spoiler: null }); void goTo('rear'); }}>None</button>
                    {spoilers.map(([k, t]) => (
                      <button type="button" key={k} role="radio" aria-checked={cfg.spoiler === k} onClick={() => { put({ spoiler: k as CarConfig['spoiler'] }); void goTo('rear'); }}>{t}</button>
                    ))}
                  </div>
                </Group>
              )}
              {kits.some((o) => o.group === 'splitter') && (
                <Group title="Body kit">
                  <div className="choice" aria-label="Body kit">
                    {([['splitter', 'Front splitter', 'front'], ['skirts', 'Side sills', 'side'], ['diffuser', 'Rear diffuser', 'rear']] as const).map(([k, t, v]) => (
                      <button type="button" key={k} aria-pressed={cfg[k]} onClick={() => { put({ [k]: !cfg[k] }); void goTo(v); }}>{t}</button>
                    ))}
                  </div>
                </Group>
              )}
              {!car.exterior.length && !kits.length && <p className="small">This car left the factory in one form, and it looks best that way.</p>}
            </>
          )}
          {tab === 'Cabin' && (
            <>
              {car.seats.length > 0 && <Choice title="Seats" list={car.seats} names={SEATS} value={cfg.seat} onPick={(seat) => put({ seat })} />}
              <Choice title="Material" list={car.leathers} names={LEATHER} value={cfg.leather} onPick={(leather) => put({ leather })} />
              <Group title="Main colour" note={car.hides.find(([, c]) => c === cfg.leatherColor)?.[0]}>
                <Swatches label="Main colour" list={car.hides} value={cfg.leatherColor} onPick={(leatherColor) => put({ leatherColor })} />
              </Group>
              <Group title="Second colour" note={car.hides.find(([, c]) => c === cfg.leatherColor2)?.[0]}>
                <Swatches label="Second colour" list={car.hides} value={cfg.leatherColor2} onPick={(leatherColor2) => put({ leatherColor2 })} />
              </Group>
              <Group title="Stitching" note={THREADS.find(([, c]) => c === cfg.stitch)?.[0]}>
                <Swatches label="Stitching" list={THREADS} value={cfg.stitch} onPick={(stitch) => put({ stitch })} />
              </Group>
              <Choice title="Dashboard trim" list={car.trims} names={TRIMS} value={cfg.trim} onPick={(trim) => put({ trim })} />
              <Group title="Dashboard colour" note={DASHES.find(([, c]) => c === cfg.dash)?.[0]}>
                <Swatches label="Dashboard colour" list={DASHES} value={cfg.dash} onPick={(dash) => put({ dash })} />
              </Group>
              <Choice title="Steering wheel" list={car.steering} names={WHEELS} value={cfg.steering} onPick={(steering) => put({ steering })} />
              {placed > 0 && world.cars[0]?.rig.mats.has('ambient') && (
                <Group title="Ambient light" note={GLOW.find(([, c]) => c === cfg.ambient)?.[0]}>
                  <Swatches label="Ambient light" list={GLOW} value={cfg.ambient} onPick={(ambient) => put({ ambient })} />
                </Group>
              )}
            </>
          )}
        </div>
        <footer>
          <button type="button" className="btn quiet" disabled={!changed} onClick={() => resetConfig(id)}><Icon n="reset" />Back to factory form</button>
        </footer>
      </aside>
    </main>
  );
}

function PaintRow({ list, value, onPick }: { list: Paint[]; value: Paint; onPick: (p: Paint) => void }) {
  return (
    <div className="swatches" role="radiogroup" aria-label="Paint">
      {list.map((p) => (
        <button type="button" key={p.name + (p.code ?? '')} role="radio" aria-checked={p.name === value.name && p.hex === value.hex} aria-label={`${p.name}${p.code ? `, code ${p.code}` : ''}`} title={p.name} className={p.finish} style={{ '--c': p.hex } as React.CSSProperties} onClick={() => onPick(p)} />
      ))}
    </div>
  );
}
