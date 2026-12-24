import { RouterProvider } from 'react-router-dom';
import TitleBar from './components/TitleBar';
import { Toaster } from './components/ui/sonner';
import { router } from './router';

export default function App() {
  return (
    <div className="flex h-screen min-h-0 min-w-0 flex-col overflow-hidden bg-background text-foreground">
      <TitleBar />
      <div className="min-h-0 min-w-0 flex-1">
        <RouterProvider router={router} />
      </div>
      <Toaster />
    </div>
  );
}
