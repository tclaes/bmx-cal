// Self-hosted fonts (only the weights in use; font-display: swap). They replace the
// render-blocking Google Fonts stylesheet; see docs/coding-styles.md.
import '@fontsource/barlow/400.css'
import '@fontsource/barlow/500.css'
import '@fontsource/barlow/600.css'
import '@fontsource/barlow-condensed/600.css'
import '@fontsource/barlow-condensed/700.css'
import '@fontsource/barlow-condensed/800-italic.css'
import './app.css'
import { mount } from 'svelte'
import App from './App.svelte'
import { startUpdateChecks, featureFlagsStore } from '@core/stores';

featureFlagsStore.load();

const app = mount(App, {
  target: document.getElementById('app')!,
})

window.addEventListener('load', () => {
  // Version detection compares the bundle with /version.json; it does not depend on the service worker.
  startUpdateChecks();

  // Not in development: the worker is cache-first and would keep serving old source files.
  // The dev server's /sw.js removes a worker that is still installed (see vite.config.ts).
  if (!import.meta.env.DEV && 'serviceWorker' in navigator) {
    navigator.serviceWorker.register('/sw.js').catch((error) => {
      // The app works without it; only offline support and push are missing.
      console.warn('[pwa] Could not register the service worker.', error);
    });
  }
});

export default app
