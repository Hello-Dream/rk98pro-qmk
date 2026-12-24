import { lazy, Suspense, type ReactNode } from 'react';
import { createHashRouter } from 'react-router-dom';
import AppShell from './components/AppShell';

const Overview = lazy(() => import('./features/overview/OverviewPage'));
const Battery = lazy(() => import('./features/battery/BatteryPage'));
const Appearance = lazy(() => import('./features/appearance/AppearancePage'));

function page(element: ReactNode) {
  return (
    <Suspense
      fallback={<div className="px-1 py-6 text-sm text-muted-foreground">加载中…</div>}
    >
      {element}
    </Suspense>
  );
}

export const router = createHashRouter([
  {
    path: '/',
    element: <AppShell />,
    children: [
      { index: true, element: page(<Overview />) },
      { path: 'battery', element: page(<Battery />) },
      { path: 'appearance', element: page(<Appearance />) },
    ],
  },
]);
