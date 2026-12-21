import { defineConfig } from 'vitest/config'
import { sveltekit } from '@sveltejs/kit/vite'
import adapter from '@sveltejs/adapter-static'
import path from 'path'
import fs from 'fs'
import { defaultClientConditions, type Plugin } from 'vite'

const release: { version: string } = JSON.parse(
  fs.readFileSync(path.resolve(import.meta.dirname, './src/config/release.json'), 'utf-8'),
)

/**
 * In development, /sw.js is a worker that removes itself and its caches, so a browser that
 * installed the real one on localhost stops showing old code. The build ships the loader from
 * src/routes/sw.js/+server.ts instead.
 */
function devServiceWorker(): Plugin {
  const file = path.resolve(import.meta.dirname, './scripts/dev-service-worker.js')
  return {
    name: 'dev-service-worker',
    configureServer(server) {
      server.middlewares.use('/sw.js', (_req, res) => {
        res.setHeader('Content-Type', 'text/javascript')
        res.setHeader('Cache-Control', 'no-cache')
        res.end(fs.readFileSync(file, 'utf-8'))
      })
    },
  }
}

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [
    // Before sveltekit(): its middleware must answer /sw.js ahead of the app's own route.
    devServiceWorker(),
    sveltekit({
      // Every address the build does not prerender gets 200.html, which starts the app in the
      // browser (docs/deploy.md). Not index.html, so it can never clash with a prerendered home page.
      adapter: adapter({ fallback: '200.html' }),
      // The app's own components compile in runes mode only, so Svelte 4 syntax fails the build
      // instead of silently falling back to legacy mode. Libraries keep the mode they choose.
      dynamicCompileOptions({ filename }) {
        if (!filename.includes('/node_modules/')) return { runes: true }
      },
      // Root-relative asset addresses: 404.html is served at any depth (/a/b/c), where the
      // default ./_app/… would not be found.
      paths: { relative: false },
      prerender: {
        // A news article or race the build could not read is left out and loads in the browser
        // (src/routes/[[lang=lang]]/news/[slug]/+page.ts, src/routes/events/[id]/+page.ts). Every
        // other failed page still fails the build.
        handleHttpError({ path, status, message }) {
          if (/^(\/[a-z]{2})?\/(news|events)\//.test(path) && (status === 404 || status === 503)) {
            console.warn(`[prerender] ${message}`)
            return
          }
          throw new Error(message)
        },
      },
      // The service worker is registered at /sw.js by the root layout (src/routes/sw.js).
      serviceWorker: { register: false },
      version: {
        // The release version names the build; the service worker uses it for its cache name.
        name: release.version,
        // The app runs its own update checks against /version.json (src/libs/core/stores/pwa.store.ts).
        pollInterval: 0,
      },
    }),
  ],
  resolve: {
    // Since Vite 6 this list replaces Vite's defaults instead of adding to them. Keep the
    // client defaults, which include `browser`: without it Svelte resolves to its server
    // build (mount() throws in dev, onMount never runs in component tests).
    conditions: [...defaultClientConditions],
    alias: {
      '@features': path.resolve(import.meta.dirname, './src/features'),
      '@ui': path.resolve(import.meta.dirname, './src/libs/ui'),
      '@core': path.resolve(import.meta.dirname, './src/libs/core'),
      '@shared': path.resolve(import.meta.dirname, './src/shared'),
      '@data': path.resolve(import.meta.dirname, './src/data'),
      '@types': path.resolve(import.meta.dirname, './src/types'),
      '@config': path.resolve(import.meta.dirname, './src/config'),
      '@layout': path.resolve(import.meta.dirname, './src/layout'),
      // Pure code the app shares with the edge functions.
      '@edge-shared': path.resolve(import.meta.dirname, './supabase/functions/_shared'),
    },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/tests/setup.ts'],
    include: ['src/tests/**/*.test.ts'],
    // `vitest --changed` (CI on pull requests into development) reruns the whole suite when
    // one of these changes. Vitest 4.1 only lists package.json and the Vite/Vitest config;
    // .env files and the setup file reach every test without an import it can follow.
    // Anchored to the project root: `**` does not cross dot folders such as .claude/worktrees.
    forceRerunTriggers: [
      '**/package.json/**',
      '**/{vitest,vite}.config.*/**',
      path.resolve(import.meta.dirname, '.env*'),
      path.resolve(import.meta.dirname, 'src/tests/setup.ts'),
    ],
    // Let tests import Supabase Edge Functions, which use Deno-style specifiers
    alias: [
      { find: /^(npm|jsr):@supabase\/supabase-js@2$/, replacement: '@supabase/supabase-js' },
      {
        find: /^jsr:@supabase\/functions-js\/edge-runtime\.d\.ts$/,
        replacement: path.resolve(import.meta.dirname, './src/tests/stubs/empty.ts'),
      },
    ],
  }
})
