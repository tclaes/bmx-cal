## Releases and app updates

Every deploy publishes `/version.json`. The running app compares its own version with that file when it starts, when it comes back to the foreground (at most once a minute) and every 30 minutes. It then shows one of three things:

| Situation | What the user sees |
|-----------|--------------------|
| Running version = deployed version | Nothing |
| Running version < deployed version, but ≥ the minimum | A dismissible "new version" banner. Dismissing it hides it for that version only |
| Running version < the minimum, and the deployed version meets the minimum | A blocking screen with one "Update now" button |

The app does not show release notes after an update. Each release instead gets a news article with its most valuable new features (see "Release news article" below).

If `/version.json` cannot be fetched or is not valid JSON (offline, or the SPA fallback answering with HTML), the app shows nothing and keeps working.

### Where the release is defined

`src/config/release.json`:

```json
{
  "version": "1.4.0",
  "minVersion": "1.0.0",
  "notes": { "nl": "…", "fr": "…", "en": "…" }
}
```

- `version`: the version being deployed (`x.y.z`). Keep `package.json` `version` equal; a unit test fails otherwise.
- `minVersion`: users below this version get the blocking screen. It must be ≤ `version`.
- `notes`: a short summary of the release. Only `notes.en` is used, as the text of the GitHub Release. The app does not show it; users read about a release in its news article.

The build writes `build/version.json` from it (`src/routes/version.json/+server.ts`, prerendered) and passes `version` to SvelteKit as `version.name` (`vite.config.ts`). The service worker names its cache after that version and `/sw.js` carries it, so every release gets a new worker and cache, and old caches are deleted.

### Release branches

Every release reaches production through a branch `release/<x.y.z>`, cut from `development`. The branch freezes what goes into the release: work merged into `development` afterwards waits for the next release.

```
development ──●──●──●──●──●─────────────●── (new work continues)
               \                      /
release/1.4.0   ●──bump──fix──●      / back-merge (master → development)
                               \    /
master ─────────────────────────●──── v1.4.0, deployed
```

1. **Cut the branch** from an up-to-date `development` and push it: `git switch -c release/1.4.0 origin/development && git push -u origin release/1.4.0`.
2. **Bump the version, write the notes and the news article** (see "Feature release" and "Crucial bug fix" below) on a branch `chore/release-1.4.0` from the release branch, and open it against the release branch: `gh pr create --base release/1.4.0`. Squash-merge it. Release branches only accept changes through a PR, like `development`. The version must equal the one in the branch name. Skip this step when the release branch already has that version and its notes (as `release/1.3.0` did, because the bump was made on `development` before release branches existed).
3. **Open the release PR**: `gh pr create --base master --head release/1.4.0 --title "Release 1.4.0"`. `Release check`, `Test` and both E2E suites run on it.
4. **Fix what testing finds** through PRs into the release branch (`--base release/1.4.0`), squash-merged. Only fixes go in; new features wait for the next release on `development`.
5. **Backend first**: if the release needs migrations or edge functions, get them live before the frontend goes out, following "Release order" in `docs/deploy.md`.
6. **Merge** the release PR with a **merge commit** (not squash). Production deploys automatically from `master` (see `docs/deploy.md`), and the `Release tag` workflow (`.github/workflows/release-tag.yml`) tags `v1.4.0` and publishes a GitHub Release with the English notes.
7. **Back-merge** right away: `gh pr create --base development --head master --title "Back-merge 1.4.0"`, merged with a **merge commit**, so the version, the notes and every release fix reach `development`. Resolve conflicts in a branch from `master` if `development` moved on in the same files.
8. **Keep the release branch.** It stays on GitHub as a record next to its tag and cannot be deleted or force-pushed (ruleset `Release branches`).

`Release check` accepts only `release/<x.y.z>` and `hotfix/<name>` branches from this repository as sources for `master`, requires the version to go up, and requires a release branch's version to equal its name. A PR from `development` straight into `master` fails.

### Hotfix

For an urgent fix that cannot wait for the next release:

1. Branch `hotfix/<name>` from `master`, fix it, and bump the patch version (usually with `minVersion`, see "Crucial bug fix" below).
2. Open the PR into `master`. `Release check` accepts `hotfix/*` branches. Merge with a merge commit. Production deploys and the `Release tag` workflow tags the new version.
3. Back-merge `master` into `development` with a merge commit, as in step 7 above, so the fix and the new version are not lost. If a release branch is open, also merge `master` into it through a PR, so the release PR does not undo the fix. When merging into an open release branch, `src/config/release.json` can conflict: keep the release branch's `version`, and keep the **higher** `minVersion` of the two, so a mandatory hotfix minimum is not lost. Nothing checks that this step happened: `Release check` validates the source branch, the repository and that the version goes up, but not whether the hotfix was merged back. Do it right after the hotfix merges.

If the hotfix took the version an open release branch was going to use (for example hotfix `1.3.1` while `release/1.3.1` is open), that release can no longer pass `Release check`: its version is no longer above `master`'s, and a bump would no longer match its name. Move it to a new branch: cut `release/1.3.2` from the old release branch (after merging `master` into it), bump to `1.3.2` through a PR into the new branch, open the release PR from `release/1.3.2` and close the old one. Keep the old branch, like any release branch.

### Branch rules

- `master`: PRs only, required checks `Test`, `E2E (mocked Supabase)` and `Release check` (branch protection). Ruleset `Master merge commits` allows only merge commits, so a release or hotfix cannot be squashed.
- `development`: PRs only, no force push or deletion (ruleset `Default`). Linear history is **not** required, so release and hotfix back-merges can use a merge commit. Feature PRs are still squashed there, so GitHub cannot force the merge method for a back-merge: choose **Create a merge commit** in the merge dropdown yourself. GitHub remembers the last method used, so check it every time.
- `release/**`: PRs only, `Test` and `E2E (mocked Supabase)` required, no force push or deletion (ruleset `Release branches`). Creating a release branch by push is allowed.

### What `Release check` protects, and what it doesn't

`Release check` guards against **mistakes**: a feature PR aimed at `master`, a release without a version bump, or a fork branch that happens to be called `release/*` or `hotfix/*`. It does not stop someone who has write access and wants to get past it:

- It runs on `pull_request`, so the workflow and `scripts/release-check.mjs` come from the PR itself. A PR could edit them to always pass.
- Branch protection only requires a check **named** `Release check`, so a PR could also add its own workflow with a job of that name. Requiring a specific workflow ("Require workflows to pass") is only available for organizations and enterprise plans, not for this personal repository.
- Admins can bypass branch protection (`enforce_admins` is off on purpose, for emergencies).

That is acceptable here: only people with write access can push `release/*` and `hotfix/*` branches, and workflows from fork PRs only run after a maintainer approves them. That last part depends on the repository's Actions setting "Approval for running fork pull request workflows from contributors", which is set to **all external contributors** (`gh api repos/tclaes/bmx-cal/actions/permissions/fork-pr-contributor-approval --jq '.approval_policy'` prints `all_external_contributors`). GitHub's default only asks first-time contributors, so keep this setting if you change Actions permissions. Review every PR into `master` with that in mind, especially any change to `.github/workflows/` or `scripts/release-check.mjs`. If the repository moves to a GitHub organization, a required-workflow ruleset for `release-check.yml` closes these gaps.

### Feature release (optional update)

1. Bump `version` (minor, for example `1.3.0` → `1.4.0`) in `release.json` and `package.json`.
2. Write `notes` (English is enough).
3. Leave `minVersion` unchanged.
4. Write the news article migration (see "Release news article").
5. Merge the release PR. Production deploys automatically. Then apply the news article migration.

### Crucial bug fix (mandatory update)

1. Bump `version` (patch, for example `1.4.0` → `1.4.1`) in `release.json` and `package.json`.
2. Set `minVersion` to the same version (`1.4.1`).
3. Write `notes`. A fix without new features needs no news article; add it to the next release's article instead.
4. Merge the release or hotfix PR; production deploys automatically. Everyone on an older version gets the blocking screen at their next check.

### Release news article

Every release with new features gets one news article on `/news`, in nl, fr and en. It is a migration `supabase/migrations/<timestamp>_add_release_<x_y>_news.sql` that inserts a row into `news` (see `20261216000000_add_release_1_3_news.sql` for the format: English in the columns, nl and fr in `translations`, a unique `slug` such as `whats-new-1-4`, `ON CONFLICT (slug) DO NOTHING`).

- Pick the **most valuable** new features for visitors, three to five, each as a bold lead plus one or two sentences on what it means for them and where to find it. Leave out small fixes and internal changes.
- One article may cover several versions (for example a release and its hotfix).
- Apply the migration to production only **after** the release is live (`docs/db.md`, "Migrations"), so the article never describes features that visitors cannot see yet. `published_at` is the moment of applying.

### Emergency: force an update without a new build

Use this when the fix is already deployed but was released as optional, or when a running version turns out to be broken. In the Supabase SQL editor:

```sql
update public.app_release_policy
set min_version = '1.4.1',
    message = '{"nl": "Belangrijke oplossing. Werk de app bij.", "fr": "Correctif important. Mettez l''application à jour.", "en": "Important fix. Please update the app."}'
where id = 1;
```

- The effective minimum is the higher of `minVersion` in `/version.json` and this override.
- The `message` replaces the generic text on the blocking screen. It is optional (`null`).
- An override **higher than the deployed version** is ignored, because updating could not satisfy it. That way a typo cannot lock everyone out.
- Only admins can change the row through the API (RLS). The SQL editor always works.

Clear the override again once it is no longer needed:

```sql
update public.app_release_policy set min_version = null, message = null where id = 1;
```

### Checking a deploy

```bash
curl -s https://bmxkalender.be/version.json
```

```bash
curl -sI https://bmxkalender.be/version.json | grep -i -E "content-type|cache-control"
```

Expect the new version, `content-type: application/json` and `cache-control: no-cache, no-store, must-revalidate` (from `static/_headers`). If the response is HTML, the file is missing from the build.

### Rollback

Redeploy the previous build. Users who already run the newer version see no prompt, because their version is higher than the deployed one. They return to the old version on their next page load. Clear the override if you set one.
