// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Email } from '../../supabase/functions/instagram-post/emails';
import { runPost, runPreview, type Deps, type PostRow, type Store } from '../../supabase/functions/instagram-post/jobs';
import type { RaceRow } from '../../supabase/functions/instagram-post/races';

/** The two jobs with a database in memory and a fake Instagram. */

const PERIOD = { start: '2027-03-05', end: '2027-03-11' };
const TOKEN = 'secret/token+1';
const race = (title: string, overrides: Partial<RaceRow> = {}): RaceRow => ({
  title,
  date: '2027-03-07',
  end_date: null,
  status: 'upcoming',
  location: title,
  location_id: title,
  event_types: null,
  locations: { name: title, city: title, country: 'Belgium' },
  ...overrides,
});

type Reply = { status?: number; body?: unknown } | Error;

let races: RaceRow[];
let post: PostRow | null;
let finished: unknown[];
let enabled: boolean;
let credentials: { account_id: string; access_token: string } | null;
let interrupted: string[];
let emails: Email[];
let calls: string[];
let answers: Record<string, Reply | Reply[]>;
let store: { [K in keyof Store]: ReturnType<typeof vi.fn<Store[K]>> };
let deps: Deps;

/** Which step of Instagram's API an address is. */
function stepOf(url: string): string {
  if (url.includes('refresh_access_token')) return 'refresh';
  if (url.endsWith('/media_publish')) return 'publish';
  if (url.endsWith('/media')) return 'create';
  return 'status';
}

beforeEach(() => {
  races = [race('Wilrijk'), race('Peer')];
  post = null;
  finished = [];
  enabled = true;
  credentials = { account_id: '178', access_token: TOKEN };
  interrupted = [];
  emails = [];
  calls = [];
  answers = {
    refresh: { body: { access_token: 'new-token', expires_in: 5_184_000 } },
    create: { body: { id: 'container' } },
    status: { body: { status_code: 'FINISHED' } },
    publish: { body: { id: 'media' } },
  };
  let uploads = 0;
  store = {
    isPostingEnabled: vi.fn(async () => enabled),
    readRaces: vi.fn(async () => races),
    readPost: vi.fn(async () => post),
    savePreview: vi.fn(async (saved) => {
      post = { status: 'previewed', skip: false, ...post, ...saved };
    }),
    claim: vi.fn(async (content) => {
      if (post?.status !== 'previewed' || post.skip) return false;
      post = { ...post, ...content, status: 'publishing' };
      return true;
    }),
    finish: vi.fn(async (period, result) => {
      finished.push([period, result]);
      if (post) post.status = result.status;
    }),
    readInterrupted: vi.fn(async () => interrupted),
    readCredentials: vi.fn(async () => credentials),
    saveToken: vi.fn(async () => {}),
    uploadImage: vi.fn(async (period) => `${period}-${++uploads}.jpg`),
    imageUrl: vi.fn((path) => `https://images.example/${path}`),
  };
  deps = {
    now: new Date('2027-03-03T17:00:00Z'),
    store,
    render: vi.fn(async () => new Uint8Array([1])),
    sendEmail: vi.fn(async (email) => {
      emails.push(email);
    }),
    instagram: {
      wait: vi.fn(async () => {}),
      fetch: vi.fn(async (url) => {
        const step = stepOf(String(url));
        calls.push(step);
        const answer = answers[step]!;
        const reply = Array.isArray(answer) ? (answer.length > 1 ? answer.shift()! : answer[0]!) : answer;
        if (reply instanceof Error) throw reply;
        return Response.json(reply.body ?? {}, { status: reply.status ?? 200 });
      }) as unknown as typeof fetch,
    },
  };
  vi.spyOn(console, 'error').mockImplementation(() => {});
  vi.spyOn(console, 'warn').mockImplementation(() => {});
});

afterEach(() => vi.restoreAllMocks());

/** Runs Wednesday's job, then forgets its calls and emails. */
async function preview() {
  await runPreview(deps, PERIOD);
  calls = [];
  emails = [];
  vi.mocked(deps.render).mockClear();
}

describe('preview', () => {
  it('renews the token, mails the card and the caption, and stores the preview', async () => {
    expect(await runPreview(deps, PERIOD)).toEqual({ ok: true, result: 'previewed' });
    expect(store.saveToken).toHaveBeenCalledWith('new-token', '2027-05-02T17:00:00.000Z');
    expect(emails).toHaveLength(1);
    expect(emails[0]!.html).toContain('https://images.example/2027-03-05-1.jpg');
    expect(emails[0]!.html).toContain('Wilrijk');
    expect(emails[0]!.html).toContain("set skip = true where period_start = '2027-03-05'");
    expect(post).toMatchObject({ status: 'previewed', image_path: '2027-03-05-1.jpg' });
    expect(calls).toEqual(['refresh']);
  });

  it('says that nothing will be posted while the flag is off', async () => {
    enabled = false;
    await runPreview(deps, PERIOD);
    expect(emails[0]!.html).toContain('nothing will be posted');
  });

  it('puts warnings about the data in the email', async () => {
    races = [race('Wilrijk', { end_date: '2027-04-07' })];
    await runPreview(deps, PERIOD);
    expect(emails[0]!.html).toContain('Please check');
  });

  it('is silent in a week without races, but still renews the token', async () => {
    races = [race('Wilrijk', { status: 'cancelled' })];
    expect(await runPreview(deps, PERIOD)).toEqual({ ok: true, result: 'no races' });
    expect(emails).toEqual([]);
    expect(calls).toEqual(['refresh']);
  });

  it('works before an account is connected', async () => {
    credentials = null;
    expect(await runPreview(deps, PERIOD)).toEqual({ ok: true, result: 'previewed' });
    expect(calls).toEqual([]);
  });

  it('goes on when the token cannot be renewed, and mails that without the token', async () => {
    answers.refresh = new Error(`request to https://x/?access_token=${encodeURIComponent(TOKEN)} failed for ${TOKEN}`);
    expect(await runPreview(deps, PERIOD)).toEqual({ ok: false, result: 'previewed' });
    expect(emails.map((email) => email.subject)).toEqual([
      'Instagram post: Renewing the Instagram token failed',
      expect.stringContaining('Instagram preview'),
    ]);
    expect(JSON.stringify(emails)).not.toContain('secret');
    expect(JSON.stringify(vi.mocked(console.error).mock.calls.map(String))).not.toContain('secret');
  });

  it('does not count as previewed when the email was not sent', async () => {
    vi.mocked(deps.sendEmail).mockRejectedValue(new Error('no mail'));
    expect((await runPreview(deps, PERIOD)).ok).toBe(false);
    expect(post).toBeNull();
  });

  it('leaves a published week alone', async () => {
    await preview();
    post!.status = 'published';
    expect((await runPreview(deps, PERIOD)).result).toBe('already published');
    expect(emails).toEqual([]);
  });

  it('reports a post that stopped halfway, also in a week without races', async () => {
    interrupted = ['2027-02-19'];
    races = [];
    expect((await runPreview(deps, PERIOD)).ok).toBe(false);
    expect(finished).toEqual([['2027-02-19', { status: 'failed', error: expect.any(String) }]]);
    expect(emails[0]!.subject).toContain('2027-02-19');
  });
});

describe('post', () => {
  it('publishes the previewed card once, also when the job runs again', async () => {
    await preview();
    expect(await runPost(deps, PERIOD)).toEqual({ ok: true, result: 'published' });
    expect(await runPost(deps, PERIOD)).toEqual({ ok: true, result: 'already published' });
    expect(calls).toEqual(['create', 'status', 'publish']);
    expect(finished).toEqual([['2027-03-05', { status: 'published', media_id: 'media' }]]);
    expect(deps.render).not.toHaveBeenCalled();
    expect(emails).toEqual([]);

    const [, init] = vi.mocked(deps.instagram.fetch).mock.calls.find(([url]) => String(url).endsWith('/178/media'))!;
    expect(JSON.parse(String(init!.body))).toEqual({
      image_url: 'https://images.example/2027-03-05-1.jpg',
      caption: post!.caption,
      alt_text: expect.stringContaining('Wilrijk'),
    });
  });

  it.each([
    ['the flag is off', () => (enabled = false), 'posting is off'],
    ['the admin stopped it', () => (post!.skip = true), 'skipped'],
    ['the only races were cancelled', () => (races = []), 'no races'],
    ['another run is busy', () => (post!.status = 'publishing'), 'already publishing'],
    ['another run claims it first', () => store.claim.mockResolvedValue(false), 'another run was first'],
  ])('posts nothing when %s', async (_name, change, result) => {
    await preview();
    change();
    expect(await runPost(deps, PERIOD)).toEqual({ ok: true, result });
    expect(calls).toEqual([]);
    expect(emails).toEqual([]);
  });

  it('uses the races of this moment', async () => {
    await preview();
    races = [race('Wilrijk'), race('Peer', { status: 'cancelled' })];
    expect((await runPost(deps, PERIOD)).result).toBe('published');
    expect(deps.render).toHaveBeenCalledOnce();
    expect(post).toMatchObject({ image_path: '2027-03-05-2.jpg', caption: expect.not.stringContaining('Peer') });
  });

  it('mails when there is no preview, and posts nothing', async () => {
    expect((await runPost(deps, PERIOD)).ok).toBe(false);
    expect(emails[0]!.html).toContain('no preview');
    expect(calls).toEqual([]);
  });

  it('mails when no token is stored, and can be tried again', async () => {
    await preview();
    credentials = null;
    expect((await runPost(deps, PERIOD)).ok).toBe(false);
    expect(post!.status).toBe('previewed');
  });

  it('tries a refused image three times and then reports it', async () => {
    await preview();
    answers.create = { status: 400, body: { error: { message: 'Bad image' } } };
    expect(await runPost(deps, PERIOD)).toEqual({ ok: false, result: 'Preparing the post failed' });
    expect(calls).toEqual(['create', 'create', 'create']);
    expect(finished).toEqual([['2027-03-05', { status: 'failed', error: expect.stringContaining('Bad image') }]]);
    expect(emails[0]!.html).toContain('Bad image');
  });

  it('waits until Instagram has read the image', async () => {
    await preview();
    answers.status = [{ body: { status_code: 'IN_PROGRESS' } }, { body: { status_code: 'FINISHED' } }];
    expect((await runPost(deps, PERIOD)).ok).toBe(true);
    expect(calls).toEqual(['create', 'status', 'status', 'publish']);
  });

  it('never repeats the publishing step after a timeout', async () => {
    await preview();
    answers.publish = new Error('The operation timed out');
    expect((await runPost(deps, PERIOD)).ok).toBe(false);
    expect((await runPost(deps, PERIOD)).result).toBe('already failed');
    expect(calls.filter((step) => step === 'publish')).toHaveLength(1);
    expect(emails).toHaveLength(1);
    expect(emails[0]!.html).toContain('may be online');
  });

  it('does not call a published post failed when the result cannot be saved', async () => {
    await preview();
    store.finish.mockRejectedValue(new Error('database away'));
    expect((await runPost(deps, PERIOD)).ok).toBe(false);
    expect(store.finish).toHaveBeenCalledOnce();
    expect(emails[0]!.html).toContain('The post is online');
  });
});
