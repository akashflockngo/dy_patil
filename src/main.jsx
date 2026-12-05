import React from 'react';
import ReactDOM from 'react-dom/client';
import 'lenis/dist/lenis.css';
import './styles/index.css';
import App from './app/App.jsx';
import { loadDetailPages, matchRoute } from './app/routes.js';

if ('scrollRestoration' in history) history.scrollRestoration = 'manual';

const mount = () =>
  ReactDOM.createRoot(document.getElementById('root')).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>
  );

// On a programme or school page, load that page's code before replacing the server-rendered HTML,
// so the visitor never sees the content blink out and back.
if (matchRoute(window.location.pathname).name === 'home') mount();
else loadDetailPages().then(mount, mount);
