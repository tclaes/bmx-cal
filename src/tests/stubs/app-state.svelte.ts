// Stand-in for SvelteKit's `$app/state` in unit tests (mocked in src/tests/setup.ts).
// Tests set `page.url` or `page.params` to render a component for an address.
export const page = $state({
  url: new URL('http://localhost/'),
  params: {} as Record<string, string>,
  status: 200,
  error: null as App.Error | null,
});
