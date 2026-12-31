import { useEffect } from 'react';
import { CARS } from '../data/cars';
import { PHOTOS } from '../data/photos';
import { VEHICLES, years } from '../data/vehicles';
import { useStage, type Quality } from '../state/stage';
import { Foot, useTitle } from '../ui/parts';
import { licence, page, terms } from '../ui/Photo';

const Q: [Quality, string, string][] = [['high', 'High', 'Full resolution and sharp reflections'], ['medium', 'Balanced', 'For laptops and tablets'], ['low', 'Light', 'No plinth reflections; saves battery']];

const credits = VEHICLES.flatMap((v) => (PHOTOS[v.id] ? [{ v, p: PHOTOS[v.id] }] : []));

export default function About() {
  useTitle('About');
  const quality = useStage((s) => s.quality);
  useEffect(() => useStage.getState().enter('none'), []);
  return (
    <>
      <main className="page solid about">
        <div className="wrap prose">
          <h1 className="title">About this museum</h1>
          <p className="lede">This is an independent, non-commercial tribute to BMW’s cars. It is not run, sponsored or endorsed by BMW AG. BMW, the roundel, M and the model names are trademarks of BMW AG and are used here only to identify the cars.</p>

          <h2 className="head">The 3D cars</h2>
          <p>The {CARS.length} cars you can open are original models made for this site. They were built from published dimensions, proportions and descriptions of each car, not from manufacturer data. The M240i was also measured against BMW’s press photographs. Proportions, hinges, engines and cabins follow the real cars, but small details are simplified. Where the text says “museum render”, the picture shows one of these models.</p>
          <p>The other {VEHICLES.length - CARS.length} cars have no 3D model. They have a photograph and a drawing to scale, made from their length, height and wheelbase with a generic outline for their body type.</p>

          <h2 className="head">The photographs</h2>
          <p>The photographs come from Wikimedia Commons and belong to the people who took them. They were chosen by how widely Wikipedia uses them. Where the car in the picture is not exactly the version described, the caption says so.</p>
          <details className="credits">
            <summary>All {credits.length} photographs and their licences</summary>
            <ul>
              {credits.map(({ v, p }) => (
                <li key={v.id}><a className="link" href={page(p)}>{v.full}, {years(v)}</a> by {p.by}, {terms(p.lic) ? <a className="link" href={terms(p.lic)!}>{p.lic}</a> : licence(p.lic)}</li>
              ))}
            </ul>
          </details>

          <h2 className="head">The figures</h2>
          <p>Power is given in metric horsepower (PS). Performance and weight are for the European version unless a price in dollars suggests otherwise. The figures were compiled for this site. Most launch prices of the older cars, and the main figures of the cars in 3D, were checked against BMW Group Classic, BMW press releases and car databases. The rest have not been checked one by one, so look up the original source before you rely on a number.</p>
          <p>Sources often disagree about older cars, for example on weight or on how many were built. Where they did, BMW’s own figure was used. Where no figure could be found the field stays empty.</p>
          <p>Paint names and codes are BMW’s own. Colours on a screen are only close to the real thing.</p>

          <h2 className="head">Picture quality</h2>
          <p>The halls adapt to your device. If they run slowly, or if you want more detail, choose here. The setting stays on this device.</p>
          <div className="quality" role="radiogroup" aria-label="Picture quality">
            {Q.map(([k, t, d]) => (
              <button type="button" key={k} role="radio" aria-checked={quality === k} onClick={() => { useStage.getState().set({ quality: k }); try { localStorage.setItem('museum.quality', JSON.stringify(k)); } catch { /* not kept */ } }}>
                <strong>{t}</strong><span>{d}</span>
              </button>
            ))}
          </div>

          <h2 className="head">What stays on your device</h2>
          <p>Your studio designs, the lights you switched off and the picture quality are kept in this browser. The museum itself collects nothing. Your browser loads the photographs from Wikimedia, which sees that request as it would on Wikipedia.</p>

          <h2 className="head">Made with</h2>
          <p>React, Three.js, React Three Fiber and GSAP. The rooms were modelled and lit in Blender. The typeface is Archivo by Omnibus-Type, under the SIL Open Font License.</p>
        </div>
      </main>
      <Foot />
    </>
  );
}
