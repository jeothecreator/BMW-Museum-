import { at } from '../base';
import { useMemo } from 'react';
import { useRouteError } from 'react-router-dom';
import { carById } from '../data/cars';
import { hallById } from '../data/halls';
import { useStage } from '../state/stage';
import { Go } from './parts';

/** Whether this browser can draw the rooms at all. */
export function canDraw() {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    return !!gl;
  } catch {
    return false;
  }
}

const WORDS: Record<string, [string, string]> = {
  webgl: ['No 3D in this browser', 'The rooms and cars need WebGL 2, which is switched off or missing here. Everything else in the museum works: the collection, the timeline and the comparison.'],
  lost: ['The picture stopped', 'The graphics card took its memory back. Loading the page again brings the room back as it was.'],
  load: ['This room did not load', 'A file did not arrive. Check the connection and try again.'],
};

/** Stands in for the 3D room when it cannot be shown. */
export function Trouble() {
  const error = useStage((s) => (s.scene === 'none' ? null : s.error)), scene = useStage((s) => s.scene), hall = useStage((s) => s.hall), focus = useStage((s) => s.focus), studio = useStage((s) => s.studio);
  const car = useMemo(() => carById(scene === 'hall' ? hallById(hall)?.cars[focus] ?? '' : studio), [scene, hall, focus, studio]);
  if (!error) return null;
  const [title, text] = WORDS[error] ?? WORDS.load;
  return (
    <aside className="trouble" role="alert">
      {car && <figure><img src={at(`/renders/${car.id}.webp`)} alt="" /><figcaption className="small">A still picture of the {car.short}</figcaption></figure>}
      <h2 className="head">{title}</h2>
      <p>{text}</p>
      <div className="row">
        {error !== 'webgl' && <button type="button" className="btn" onClick={() => location.reload()}>Try again</button>}
        <Go className={error === 'webgl' ? 'btn' : 'btn quiet'} to="/collection">Browse the collection</Go>
      </div>
    </aside>
  );
}

/** Shown when a page itself fails, for example after a new version went live while this one was open. */
export function Broken() {
  console.error(useRouteError());
  return (
    <main className="page solid">
      <div className="wrap lost">
        <h1 className="title">Something fell over</h1>
        <p className="lede">This page could not be shown. Loading it again usually helps.</p>
        <div className="row"><button type="button" className="btn" onClick={() => location.reload()}>Load again</button><a className="btn quiet" href={at('/')}>Go to the entrance</a></div>
      </div>
    </main>
  );
}
