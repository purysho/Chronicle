import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './app/App.tsx';
import './styles.css';

const rootEl = document.getElementById('root');
if (!rootEl) {
  throw new Error('Chronicle root element not found.');
}

createRoot(rootEl).render(
  <StrictMode>
    <App />
  </StrictMode>
);

// Offline PWA service worker (production builds only; https or localhost only).
// Registration failures are silent: the app is fully functional without it.
const isProduction = Boolean((import.meta as unknown as { env?: { PROD?: boolean } }).env?.PROD);
if (isProduction && typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    const secure =
      window.location.protocol === 'https:' ||
      window.location.hostname === 'localhost' ||
      window.location.hostname === '127.0.0.1';
    if (!secure) return;
    const swUrl = new URL('sw.js', document.baseURI).href;
    navigator.serviceWorker.register(swUrl).catch(() => {
      /* offline cache unavailable — ignore */
    });
  });
}
