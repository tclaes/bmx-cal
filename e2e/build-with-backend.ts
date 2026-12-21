// Builds the site for the mocked e2e suite with a stand-in Supabase REST API on the dummy address
// (e2e/fixtures/env.ts), so prerendered pages contain known public data. The stand-in stops when
// the build ends. Usage: node e2e/build-with-backend.ts <vite build arguments>
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { SUPABASE_URL } from './fixtures/env.ts';
import { BUILD_TABLES } from './fixtures/build-data.ts';

const { hostname, port } = new URL(SUPABASE_URL);

const server = createServer((request, response) => {
  const table = new URL(request.url ?? '/', SUPABASE_URL).pathname.match(/^\/rest\/v1\/([\w-]+)/)?.[1];
  // Like Supabase: SvelteKit only accepts a cross-origin response in a prerendered load with CORS.
  response.writeHead(200, { 'content-type': 'application/json', 'access-control-allow-origin': '*' });
  response.end(JSON.stringify((table && BUILD_TABLES[table]) ?? []));
});

server.listen(Number(port), hostname, () => {
  const build = spawn('npx', ['vite', 'build', ...process.argv.slice(2)], { stdio: 'inherit' });
  build.on('exit', (code) => {
    server.close();
    process.exit(code ?? 1);
  });
});
