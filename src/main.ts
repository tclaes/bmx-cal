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

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  }
});

export default app
