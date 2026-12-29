import React from 'react';
import ReactDOM from 'react-dom/client';
import { createBrowserRouter, createHashRouter, RouterProvider } from 'react-router-dom';
import { TicketMotion } from './components/TicketMotion';
import './index.css';
// Include styling for lazy routes in the pre-rendered HTML.
import './components/UsesSection.css';
import './components/ManualContact.css';
import App from './App';
import './components/TicketMotion.css';
import './components/StudioMotion.css';

class AppErrorBoundary extends React.Component<{ children: React.ReactNode }, { hasError: boolean }> {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error: unknown) {
    console.error('App render failed:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-texture flex items-start justify-center px-4 pt-16 text-ink">
          <div className="w-full max-w-[420px] bg-paper px-6 py-8 text-center">
            <p className="font-mono text-[10px] tracking-[0.2em] text-stone-400 mb-3">RENDER ERROR</p>
            <p className="font-serif text-lg">页面内容加载异常，请刷新重试。</p>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error("Could not find root element to mount to");
}

if ((navigator as Navigator & { standalone?: boolean }).standalone) {
  document.documentElement.dataset.standalone = 'true';
}
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
const root = ReactDOM.createRoot(rootElement);
// Both ends of a shared transition must be ready for the browser's first snapshot.
const createRouter = window.location.protocol === 'file:' ? createHashRouter : createBrowserRouter;
const router = createRouter([{
  path: '*',
  element: <TicketMotion><App /></TicketMotion>,
}]);

root.render(
  <React.StrictMode>
    <AppErrorBoundary>
      <RouterProvider router={router} />
    </AppErrorBoundary>
  </React.StrictMode>
);
