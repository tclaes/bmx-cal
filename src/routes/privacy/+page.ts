import { redirect } from '@sveltejs/kit';

// The canonical address is /privacy-policy, so AdSense crawlers always land on the real page.
// static/_redirects does the same before the app loads; this covers links followed in the app.
export function load(): never {
  redirect(308, '/privacy-policy');
}
