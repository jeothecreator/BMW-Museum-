import { lazy, Suspense } from 'react';
import { createBrowserRouter, Outlet, RouterProvider, ScrollRestoration } from 'react-router-dom';
import Stage from './three/Stage';
import { Nav, Veil } from './ui/parts';

const Home = lazy(() => import('./pages/Home'));
const Museum = lazy(() => import('./pages/Museum'));
const Hall = lazy(() => import('./pages/Hall'));
const Studio = lazy(() => import('./pages/Studio'));
const Vehicle = lazy(() => import('./pages/Vehicle'));
const Collection = lazy(() => import('./pages/Collection'));
const Timeline = lazy(() => import('./pages/Timeline'));
const Engineering = lazy(() => import('./pages/Engineering'));
const Compare = lazy(() => import('./pages/Compare'));
const About = lazy(() => import('./pages/About'));
const NotFound = lazy(() => import('./pages/NotFound'));

function Shell() {
  return (
    <>
      <a className="skip" href="#content">Skip to content</a>
      <Stage />
      <Nav />
      <div id="content" tabIndex={-1}>
        <Suspense fallback={null}>
          <Outlet />
        </Suspense>
      </div>
      <Veil />
      <ScrollRestoration getKey={(l) => l.pathname} />
    </>
  );
}

const router = createBrowserRouter([
  {
    element: <Shell />,
    children: [
      { path: '/', element: <Home /> },
      { path: '/museum', element: <Museum /> },
      { path: '/museum/:hall', element: <Hall /> },
      { path: '/studio/:model', element: <Studio /> },
      { path: '/vehicle/:id', element: <Vehicle /> },
      { path: '/collection', element: <Collection /> },
      { path: '/timeline', element: <Timeline /> },
      { path: '/timeline/:year', element: <Timeline /> },
      { path: '/engineering', element: <Engineering /> },
      { path: '/engineering/:topic', element: <Engineering /> },
      { path: '/compare', element: <Compare /> },
      { path: '/about', element: <About /> },
      { path: '*', element: <NotFound /> },
    ],
  },
]);

export default function App() {
  return <RouterProvider router={router} />;
}
