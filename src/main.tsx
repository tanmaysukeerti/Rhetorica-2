import {lazy, StrictMode, Suspense} from 'react';
import {createRoot} from 'react-dom/client';
import './index.css';
import { isLabsDemo } from './features/labs/demoRoute';

const sample = isLabsDemo(window.location.search);
const Entry = sample ? lazy(() => import('./features/labs/PublicLabsDemo')) : lazy(() => import('./App'));
const loadAnalytics = () => {
  void import('@vercel/analytics').then(({inject}) => inject());
};

if (sample) {
  document.title = 'Rhetorica | Interactive demo';
} else if ('requestIdleCallback' in window) window.requestIdleCallback(loadAnalytics);
else globalThis.setTimeout(loadAnalytics, 0);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Suspense fallback={<p role="status" className="p-6 text-center font-bold">Opening Rhetorica…</p>}><Entry /></Suspense>
  </StrictMode>,
);
