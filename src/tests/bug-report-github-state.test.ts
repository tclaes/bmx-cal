import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

vi.mock('@data', () => ({
  supabase: {
    auth: { getSession: vi.fn(async () => ({ data: { session: { access_token: 'token' } } })) },
    from: vi.fn(() => ({ update: () => ({ eq: async () => ({ error: null }) }) })),
  },
}));

import { adminBugReportService } from '../features/bug-report/bug-report.service';

const report = { github_issue_url: 'https://github.com/o/r/issues/1' } as any;

beforeEach(() => vi.spyOn(console, 'warn').mockImplementation(() => {}));
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('adminBugReportService.updateStatus GitHub state', () => {
  it('warns when the edge function answers with an error status', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('nope', { status: 502 })));
    await expect(adminBugReportService.updateStatus('r1', 'resolved', report)).resolves.toBeUndefined();
    expect(console.warn).toHaveBeenCalledWith(
      '[bug-report] Could not update the GitHub issue state.',
      expect.objectContaining({ message: 'reopen-github-issue answered 502' }),
    );
  });

  it('does not warn when the edge function succeeds', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('{}', { status: 200 })));
    await adminBugReportService.updateStatus('r1', 'open', report);
    expect(console.warn).not.toHaveBeenCalled();
  });
});
