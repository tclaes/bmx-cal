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
import { setupServiceWorker } from '@shared/utils';

featureFlagsStore.load();

const app = mount(App, {
  target: document.getElementById('app')!,
})

window.addEventListener('load', () => {
  // Version detection compares the bundle with /version.json; it does not depend on the service worker.
  startUpdateChecks();

  // Not on the Vite dev server: its unversioned cache would serve old code after edits.
  void setupServiceWorker(import.meta.env.DEV);
});

export default app
