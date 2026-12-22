// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/** Who may start the instagram-post function, and which job and period it starts. The jobs are stubbed. */

const { client, runPreview, runPost } = vi.hoisted(() => {
  const query = {
    select: () => query,
    eq: () => query,
    maybeSingle: async () => ({ data: { token: 'cron-token' }, error: null }),
  };
  return {
    client: { from: () => query, auth: { getUser: vi.fn() } },
    runPreview: vi.fn(),
    runPost: vi.fn(),
  };
});

vi.mock('@supabase/supabase-js', () => ({ createClient: () => client }));
vi.mock('../../supabase/functions/instagram-post/render.ts', () => ({ renderCard: vi.fn() }));
vi.mock('../../supabase/functions/instagram-post/jobs.ts', () => ({ runPreview, runPost }));

type Handler = (req: Request) => Promise<Response>;

// Imported through a variable so the frontend type check doesn't follow it into Deno-only code
const FUNCTION_MODULE = '../../supabase/functions/instagram-post/index.ts';
const CRON = 'Bearer cron-token';

async function send(body: unknown, authorization?: string, method = 'POST'): Promise<Response> {
  let handler: Handler | undefined;
  vi.stubGlobal('Deno', {
    env: { get: (key: string) => `${key}-value` },
    serve: (h: Handler) => {
      handler = h;
    },
  });
  vi.resetModules();
  await import(/* @vite-ignore */ FUNCTION_MODULE);
  return handler!(
    new Request('https://project.supabase.co/functions/v1/instagram-post', {
      method,
      headers: authorization ? { Authorization: authorization } : {},
      ...(method === 'POST' ? { body: JSON.stringify(body) } : {}),
    }),
  );
}

const signedInAs = (role?: string) =>
  client.auth.getUser.mockResolvedValue({ data: { user: { id: 'u', app_metadata: { role } } } });

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2027-03-03T17:00:00Z'), toFake: ['Date'] });
  client.auth.getUser.mockReset().mockResolvedValue({ data: { user: null } });
  for (const job of [runPreview, runPost]) job.mockReset().mockResolvedValue({ ok: true, result: 'done' });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('instagram-post access', () => {
  it.each([
    ['nobody', undefined, 401],
    ['a wrong token', 'Bearer nope', 401],
  ])('refuses %s', async (_name, authorization, status) => {
    expect((await send({ job: 'post' }, authorization)).status).toBe(status);
    expect(runPost).not.toHaveBeenCalled();
  });

  it('refuses a signed-in user who is not an admin', async () => {
    signedInAs('user');
    expect((await send({ job: 'post' }, 'Bearer user-jwt')).status).toBe(403);
    expect(runPost).not.toHaveBeenCalled();
  });

  it('accepts an admin and the scheduler', async () => {
    signedInAs('admin');
    expect((await send({ job: 'post' }, 'Bearer admin-jwt')).status).toBe(200);
    expect((await send({ job: 'post' }, CRON)).status).toBe(200);
    expect(runPost).toHaveBeenCalledTimes(2);
  });

  it('refuses other methods', async () => {
    expect((await send(null, CRON, 'GET')).status).toBe(405);
  });
});

describe('instagram-post jobs', () => {
  it('starts the preview of the coming period', async () => {
    const response = await send({ job: 'preview' }, CRON);
    expect(await response.json()).toEqual({ period_start: '2027-03-05', ok: true, result: 'done' });
    expect(runPreview).toHaveBeenCalledWith(expect.anything(), { start: '2027-03-05', end: '2027-03-11' });
    expect(runPost).not.toHaveBeenCalled();
  });

  it('starts a job for the week that was asked for', async () => {
    await send({ job: 'post', period_start: '2027-04-16' }, CRON);
    expect(runPost).toHaveBeenCalledWith(expect.anything(), { start: '2027-04-16', end: '2027-04-22' });
  });

  it.each([
    ['no job', {}],
    ['an unknown job', { job: 'toString' }],
    ['no JSON object', null],
    ['a week that does not start on Friday', { job: 'post', period_start: '2027-04-17' }],
  ])('refuses %s', async (_name, body) => {
    expect((await send(body, CRON)).status).toBe(400);
    expect(runPost).not.toHaveBeenCalled();
  });

  it('answers 500 when the job failed', async () => {
    runPost.mockResolvedValue({ ok: false, result: 'The post failed' });
    expect((await send({ job: 'post' }, CRON)).status).toBe(500);
  });
});
