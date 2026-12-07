import { vitePreprocess } from '@sveltejs/vite-plugin-svelte'

export default {
  // Consult https://svelte.dev/docs#compile-time-svelte-preprocess
  // for more information about preprocessors
  preprocess: vitePreprocess(),
  vitePlugin: {
    // The app's own components compile in runes mode only, so Svelte 4 syntax fails the build
    // instead of silently falling back to legacy mode. Libraries keep the mode they choose.
    dynamicCompileOptions({ filename }) {
      if (!filename.includes('/node_modules/')) return { runes: true }
    },
  },
}
