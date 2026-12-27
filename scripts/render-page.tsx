import React from 'react';
import { StaticRouter } from 'react-router-dom/server';
import { renderToStaticMarkup } from 'react-dom/server';
import App from '../App';
import { DetailView } from '../components/DetailView';
import { UsesSection } from '../components/UsesSection';
export { searchMetadata } from '../utils/searchMetadata';
export { works } from '../components/WorksSection';

// Load both lazy routes up front for the static build. The browser still splits them.
export function renderPage(path: string, snapshot: React.ComponentProps<typeof App>['snapshot']) {
  return renderToStaticMarkup(
    <StaticRouter location={path}>
      <App snapshot={snapshot} DetailView={DetailView} UsesSection={UsesSection} />
    </StaticRouter>
  );
}
