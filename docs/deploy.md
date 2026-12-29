## Frontend hosting and deploys

The frontend is a static SvelteKit build (`build/`, `@sveltejs/adapter-static`) served by Netlify. Supabase (database, auth, edge functions) is hosted separately and is not affected by where the frontend is deployed.

Build settings are in `netlify.toml`. Response headers are in `static/_headers` and the redirects in `static/_redirects`. Both use Netlify's own file formats and are copied into `build/` by the build.

- Prerendered pages are HTML files (`faq.html`), which Netlify serves at their address (`/faq`) before any redirect rule applies.
- Pages that only exist in the app (sign-in, `/my-events`, `/events/*` and `/news/*` added after the build, and so on) have a line in `_redirects` that serves `/200.html` with status 200, which starts the app in the browser. A new page that is not prerendered needs a line too; `redirects.scan.test.ts` fails without it. It is `200.html`, not `index.html`, so it can never clash with a prerendered home page.
- Any other address gets `/404.html` with status 404, which Netlify does by itself. `vite preview` serves the app there instead.
- `/_app/immutable/*` holds the hashed JavaScript and CSS and is cached for a year; `/200.html`, `/version.json`, `/_app/version.json`, `/sw.js` and `/service-worker.js` are never cached (`_headers`).
- The service worker is registered at `/sw.js`, the address installed apps have used since before SvelteKit, so their registration and push subscriptions carry over. `/sw.js` is a prerendered one-liner (`src/routes/sw.js/+server.ts`) that loads SvelteKit's `/service-worker.js` with the release version in its query, so every release changes `/sw.js`.

### Calendar feed

`/calendar.ics` is a proxy line in `static/_redirects`, to the `calendar-feed` edge function of the production Supabase project. People subscribe to `https://bmxkalender.be/calendar.ics` in their calendar app, so that address must keep working: if the backend moves, change the target of the line, never the path. Deploy previews proxy to the same production function, which only reads public data. The Vite dev server and `vite preview` ignore `_redirects`.

`/feed/:token/calendar.ics` proxies the same way to the `personal-calendar-feed` function, with the token as a query parameter (Netlify only binds placeholders to whole path segments). The same rule applies: people subscribe to these addresses, so keep the path.

### Production deploys

Production deploys automatically when a release (or hotfix) is merged into `master`. There is no manual publish step.

- The Netlify site is connected to the GitHub repository `tclaes/bmx-cal` with `master` as its production branch. Every merge into `master` builds the site with `netlify.toml` and publishes it to `bmxkalender.be`.
- Merges into `development` and `release/*` branches do not reach production. Pull requests get a deploy preview.
- Only release PRs (`release/<x.y.z>`) and hotfix PRs (`hotfix/<name>`) can merge into `master` (see "Release branches" in `docs/releases.md`), and the `Release tag` workflow tags each one. Netlify deploys independently of that workflow: if it fails, production is still live but untagged. Check the **Actions** tab after a release, fix the cause and re-run `Release tag` on `master` (**Run workflow**, branch `master`); it skips versions that are already tagged.
- Rollback: publish an earlier deploy in Netlify (see "Rollback" in `docs/releases.md`).
- Every deploy has a build log in Netlify. After a release, check `/version.json` (see "Checking a deploy" in `docs/releases.md`).
- To hold a deploy, for example while a migration goes out first, lock auto publishing in Netlify before merging (see "Release order" below).

Do not publish from bolt.new. The site used to be published by hand from bolt, which is not tied to a commit on `master`; a bolt publish would bypass the release flow.

`bmx-calendar.online` (and `www`) is the old domain: a domain alias of the Netlify site whose every address answers 301 to the same path on `bmxkalender.be` (the first lines of `static/_redirects`).

DNS is hosted at zxcs (`ns.zxcs.nl`, `ns.zxcs.be`, `ns.zxcs.eu`). `bmxkalender.be` has an A record to `75.2.60.5` (Netlify's load balancer) and `www.bmxkalender.be` redirects to the apex.

### Setup checklist (moving the site from bolt.new)

The steps used to move production from bolt.new to the Netlify site that deploys from `master`, kept for reference. They describe that one-time move only: setting up a different Netlify site later also means moving the domains away from the current Netlify site first, which these steps do not cover.

#### 1. Collect what bolt has

- [ ] Copy the production values of every `VITE_*` variable from the bolt project (see `docs/env.md`).
- [ ] Note the version on `https://bmxkalender.be/version.json`, to compare after the switch.

#### 2. Create the Netlify site

- [ ] In Netlify: **Add new site → Import an existing project → GitHub →** `tclaes/bmx-cal`.
- [ ] Production branch: `master`. Build command and publish folder come from `netlify.toml`.
- [ ] Under **Site configuration → Environment variables**, add for all contexts:
  - `VITE_SUPABASE_URL`
  - `VITE_SUPABASE_ANON_KEY`
  - `VITE_VAPID_PUBLIC_KEY`
  - `VITE_GA_MEASUREMENT_ID` (production must have it: without it the build leaves out Google Analytics. `netlify.toml` blanks it for previews and branch deploys)
- [ ] Netlify's secrets scan fails the build when the value of a scanned variable (one Netlify treats as a secret) also appears in the repo or build output. The first deploy of this site failed that way on `VITE_SUPABASE_URL` and `VITE_VAPID_PUBLIC_KEY`. `netlify.toml` therefore excludes exactly these four public keys through `SECRETS_SCAN_OMIT_KEYS`, whether or not they are marked as secret. Any other variable is still scanned.
- [ ] Do not add `SUPABASE_SERVICE_ROLE_KEY`. The frontend does not use it, and every `VITE_*` value ends up in the public bundle.
- [ ] Trigger a deploy and test it on `<site>.netlify.app`: sign in, open the calendar, check `/version.json` and its headers (see "Checking a deploy" in `docs/releases.md`).

#### 3. Move the domain

Do this at a quiet moment. Expect a few minutes without a valid certificate.

- [ ] Remove `bmxkalender.be` and `www.bmxkalender.be` from the bolt project. Netlify allows a domain on one site only.
- [ ] In the new Netlify site, **Domain management → Add a domain →** `bmxkalender.be` (set it as primary) and `www.bmxkalender.be`.
- [ ] At zxcs, keep the apex A record at `75.2.60.5`. Change the `www` CNAME from `site-dns.bolt.host` to `<site>.netlify.app`.
- [ ] Wait for Netlify to issue the Let's Encrypt certificate (**Domain management → HTTPS**).
- [ ] Check:

```bash
curl -sI https://bmxkalender.be/ | grep -iE "^(HTTP|server)"
```

```bash
curl -sI https://www.bmxkalender.be/ | grep -iE "^(HTTP|location)"
```

```bash
curl -s https://bmxkalender.be/version.json
```

Expect `server: Netlify`, a 301 from `www` to the apex, and the version noted in step 1 (or newer).

#### 4. Supabase

- [ ] **Authentication → URL Configuration**: keep the Site URL at `https://bmxkalender.be`. Sign-up does not pass `emailRedirectTo`, so confirmation links always go to the Site URL, also when the account was created on a deploy preview. No preview redirect URLs are needed.
- [ ] Password reset links always use the `SITE_URL` secret (see `docs/security-deployment.md`), so they point at production even when requested from a preview.

#### 5. After the switch

- [ ] Stop publishing from bolt.
- [ ] Optionally, in Netlify, make production deploys wait for the GitHub CI checks.

### Deploy previews use production data

`VITE_SUPABASE_URL` is the production project in every context. A deploy preview therefore reads and writes real data. Test destructive changes against the local test environment (`docs/test-env.md`), not on a preview.

### Edge functions and migrations

A Netlify deploy does not deploy them. Migrations are applied as described in `docs/db.md` ("Migrations") and edge functions are deployed as described in `docs/edge-functions.md`, both only after the change is merged to `master`. Feature PRs merge into `development` first (see "Branches and pull requests" in `docs/contribute.md`), so in practice that is when the release PR reaches `master`.

#### Release order

Netlify deploys from `master`, so every release or hotfix merge publishes the frontend straight away. Merges into `development` do not reach production (pull requests still get a deploy preview). The migrations and edge functions that a frontend change needs must therefore be live before that frontend goes out, or users get errors in between. Use one of these, in this order of preference:

1. **Backend first, in its own release.** Make the migration or function change backward compatible (add, don't rename or drop), release it to `master`, and deploy it to Supabase. Then release the frontend change that uses it. Remove anything old in a later PR, once no deployed frontend uses it.
2. **Hold the frontend publish.** When the change cannot be split, open **Deploys** in Netlify and choose **Lock to stop auto publishing** before merging the release PR. Merge it, deploy the migrations and edge functions, then publish the new deploy and unlock auto publishing.

A frontend-only change needs neither step. A backend-only change needs neither step only when it is backward compatible with every frontend version users may still run: the live one and older ones that are still open or cached (see `minVersion` in `docs/releases.md`). If it removes or changes something those versions use, add the replacement first and remove the old part later, as in step 1, or force an update first through `minVersion`.
