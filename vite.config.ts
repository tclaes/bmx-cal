import { defineConfig } from 'vitest/config'
import { svelte } from '@sveltejs/vite-plugin-svelte'
import path from 'path'
import fs from 'fs'
import { defaultClientConditions, type Plugin } from 'vite'

const releaseFile = path.resolve(import.meta.dirname, './src/config/release.json')

function readRelease(): { version: string } {
  return JSON.parse(fs.readFileSync(releaseFile, 'utf-8'))
}

function manifestSource(): string {
  return JSON.stringify({ ...readRelease(), builtAt: new Date().toISOString() }, null, 2)
}

/**
 * Publishes the release definition as /version.json and stamps the version
 * into the service worker so every release ships a byte-different sw.js.
 */
function releaseManifest(): Plugin {
  let outDir = 'dist'
  return {
    name: 'release-manifest',
    configResolved(config) {
      outDir = path.resolve(config.root, config.build.outDir)
    },
    configureServer(server) {
      server.middlewares.use('/version.json', (_req, res) => {
        res.setHeader('Content-Type', 'application/json')
        res.setHeader('Cache-Control', 'no-cache')
        res.end(manifestSource())
      })
    },
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'version.json', source: manifestSource() })
    },
    closeBundle() {
      const swPath = path.join(outDir, 'sw.js')
      // Without a stamped sw.js every release would share one cache, so fail the build instead.
      if (!fs.existsSync(swPath)) throw new Error(`release-manifest: ${swPath} not found`)
      const sw = fs.readFileSync(swPath, 'utf-8')
      if (!sw.includes('__APP_VERSION__')) {
        throw new Error('release-manifest: __APP_VERSION__ placeholder missing in sw.js')
      }
      fs.writeFileSync(swPath, sw.split('__APP_VERSION__').join(readRelease().version))
    },
  }
}

/**
 * In development, /sw.js is a worker that removes itself and its caches, so a browser that
 * installed the real one on localhost stops showing old code. The build ships public/sw.js.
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

const GA_BLOCK = /[ \t]*<!-- ga:start[\s\S]*?<!-- ga:end -->\n?/

/**
 * Fills the Google Analytics config in index.html from VITE_GA_MEASUREMENT_ID,
 * or removes it when the variable is empty (local dev, deploy previews). gtag.js
 * itself is loaded after page load by src/layout/third-party-scripts.ts, which
 * reads the same variable, so those builds never load it or send hits.
 */
function analyticsTag(): Plugin {
  let measurementId = ''
  return {
    name: 'analytics-tag',
    configResolved(config) {
      measurementId = String(config.env.VITE_GA_MEASUREMENT_ID ?? '')
      // analytics.ts reads the same raw value at runtime, so fail instead of trimming here.
      if (measurementId !== measurementId.trim()) {
        throw new Error('analytics-tag: VITE_GA_MEASUREMENT_ID has leading or trailing whitespace')
      }
    },
    transformIndexHtml(html) {
      if (!GA_BLOCK.test(html)) throw new Error('analytics-tag: ga:start/ga:end block missing in index.html')
      if (!measurementId) return html.replace(GA_BLOCK, '')
      return html.split('__GA_MEASUREMENT_ID__').join(measurementId)
    },
  }
}

/**
 * Adds a preconnect to the Supabase host, so the first data requests do not wait for
 * DNS, TCP and TLS. `crossorigin` matches supabase-js's CORS fetches. Nothing is added
 * when VITE_SUPABASE_URL is not set.
 */
function supabasePreconnect(): Plugin {
  let origin = ''
  return {
    name: 'supabase-preconnect',
    configResolved(config) {
      const url = String(config.env.VITE_SUPABASE_URL ?? '')
      if (!url) return
      try {
        origin = new URL(url).origin
      } catch (error) {
        throw new Error(`supabase-preconnect: VITE_SUPABASE_URL is not a valid URL (${String(error)})`)
      }
    },
    transformIndexHtml() {
      if (!origin) return []
      return [{ tag: 'link', attrs: { rel: 'preconnect', href: origin, crossorigin: '' }, injectTo: 'head-prepend' }]
    },
  }
}

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [svelte(), releaseManifest(), devServiceWorker(), analyticsTag(), supabasePreconnect()],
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
  },
  build: {
    rollupOptions: {
      output: {
        // papaparse and xlsx get no manual chunk: they load on demand with the file parsers.
        manualChunks: (id) => {
          if (id.includes('@supabase/supabase-js')) return 'vendor';
          return undefined;
        }
      }
    }
  }
})
