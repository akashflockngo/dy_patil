import { renderToString } from 'react-dom/server';
import App from './app/App.jsx';

// Used only at build time by scripts/prerender.mjs to put the page's text into dist/index.html,
// so crawlers and no-JS clients receive real content. The browser still mounts with createRoot.
export function render() {
  return renderToString(<App />);
}
