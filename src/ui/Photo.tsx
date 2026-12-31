import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useRef, useState } from 'react';
import { PHOTOS, type Photo as P } from '../data/photos';
import type { Vehicle } from '../data/vehicles';
import { reducedMotion } from '../state/stage';
import { Picture } from './Elevation';

gsap.registerPlugin(ScrollTrigger, useGSAP);

// Wikimedia serves these widths ready-made and asks sites to keep to them.
const WIDTHS = [500, 960, 1280, 1920];
const file = (p: P, w: number) => `https://thumb.wikimedia.org/wikipedia/commons/thumb/${p.f}/${w}px-${p.f.split('/')[2]}`;
const set = (p: P) => WIDTHS.filter((w) => w < p.w).map((w) => `${file(p, w)} ${w}w`).join(', ');
const LICENCE = /^CC (BY(?:-SA)?) ([\d.]+)( de)?$/;
export const terms = (l: string) => {
  const m = l.match(LICENCE);
  return m ? `https://creativecommons.org/licenses/${m[1].toLowerCase()}/${m[2]}/${m[3] ? 'de/' : ''}` : l === 'CC0' ? 'https://creativecommons.org/publicdomain/zero/1.0/' : null;
};

export const page = (p: P) => `https://commons.wikimedia.org/wiki/File:${p.f.split('/')[2]}`;
export const licence = (l: string) => (l === 'Public domain' ? 'public domain' : l === 'Attribution' ? 'free to use with credit' : l);

/** A photograph from Wikimedia Commons with its credit. Leaves no gap if there is none or it cannot be loaded. */
export function Photo({ v, first }: { v: Vehicle; first?: boolean }) {
  const p = PHOTOS[v.id], [failed, setFailed] = useState(false), [seen, setSeen] = useState(false);
  const ref = useRef<HTMLElement>(null);
  useGSAP(() => {
    if (!p || failed || reducedMotion()) return;
    // the picture is a little taller than its frame and drifts inside it as the page scrolls
    gsap.fromTo('img', { yPercent: -5 }, { yPercent: 5, ease: 'none', scrollTrigger: { trigger: '.photo-frame', start: 'top bottom', end: 'bottom top', scrub: true } });
  }, { scope: ref, dependencies: [p, failed] });
  if (!p || failed) return null;
  const link = terms(p.lic), own = p.w / p.h, ratio = Math.min(2.35, Math.max(1.5, own));
  return (
    <figure className="photo" ref={ref} style={{ '--ratio': ratio } as React.CSSProperties}>
      <div className="photo-frame" data-seen={seen}>
        <img src={file(p, 1280)} srcSet={set(p)} sizes="(max-width: 1500px) 94vw, 1400px" alt={p.shows ? `Photograph of a ${p.shows}` : `Photograph of the ${v.full}`} loading={first ? 'eager' : 'lazy'} decoding="async" onLoad={() => setSeen(true)} onError={() => setFailed(true)} />
      </div>
      <figcaption>
        {p.shows && <>The photograph shows a {p.shows}. </>}
        <a className="link" href={page(p)}>Photograph</a> by {p.by},{' '}
        {link ? <a className="link" href={link}>{p.lic}</a> : licence(p.lic)}, via Wikimedia Commons{ratio !== own ? ', cropped' : ''}.
      </figcaption>
    </figure>
  );
}

/** The same photograph at card size; credits are on the car's own page. */
export function PhotoCard({ v }: { v: Vehicle }) {
  const p = PHOTOS[v.id], [failed, setFailed] = useState(false);
  if (!p || failed) return <Picture v={v} />;
  return <img className="shot" src={file(p, 500)} srcSet={`${file(p, 500)} 500w, ${file(p, 960)} 960w`} sizes="(max-width: 640px) 92vw, 24rem" alt="" title={`Photograph: ${p.by}, ${licence(p.lic)}`} loading="lazy" decoding="async" onError={() => setFailed(true)} />;
}
