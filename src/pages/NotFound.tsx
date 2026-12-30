import { useEffect } from 'react';
import { useStage } from '../state/stage';
import { Go, useTitle } from '../ui/parts';

export default function NotFound() {
  useTitle('Not found');
  useEffect(() => useStage.getState().enter('none'), []);
  return (
    <main className="page solid">
      <div className="wrap lost">
        <h1 className="title">There is no door here</h1>
        <p className="lede">The address does not match any hall, car or topic. The floor plan shows everything that is open.</p>
        <div className="row"><Go className="btn" to="/museum">Go to the floor plan</Go></div>
      </div>
    </main>
  );
}
