import { useEffect } from 'react';
import Stage from './three/Stage';
import { useStage } from './state/stage';
export default function App() {
  useEffect(() => {
    const q = new URLSearchParams(location.search);
    const hall = q.get('hall');
    if (hall) useStage.getState().set({ scene: 'hall', hall });
    else useStage.getState().set({ scene: 'studio', studio: q.get('car') ?? 'g82-m4' });
  }, []);
  return <Stage />;
}
