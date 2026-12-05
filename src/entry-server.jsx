import { renderToString } from 'react-dom/server';
import App from './app/App.jsx';
import { setServerPath } from './app/router.js';
import { ALL_PATHS, matchRoute, setDetailPages } from './app/routes.js';
import * as detailPages from './features/programmes/pages/DetailPages.jsx';

// Used only at build time by scripts/prerender.mjs to write each page's HTML, so crawlers and no-JS
// clients receive real content. The browser still mounts with createRoot.
setDetailPages(detailPages);

export const paths = ALL_PATHS;

/** HTML and head metadata for one path ("/", "/programmes/mba", or an unknown path for the 404 page). */
export function render(path = '/', site = '') {
  setServerPath(path);
  const route = matchRoute(path);
  return {
    html: renderToString(<App />),
    meta: route.name === 'home' ? null : detailPages.routeMeta(route, site)
  };
}
