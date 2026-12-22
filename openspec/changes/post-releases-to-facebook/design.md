# Design

## Context

- `.github/workflows/release-tag.yml` tags a release at the merge into `master`. At that moment Netlify is still building and the news article does not exist yet: its migration is applied by hand once the release is live (`docs/releases.md`).
- The article has a slug (`whats-new-1-6`), English in the columns, and Dutch and French in `translations`. Its features are list items that start with a bold lead. Published articles are readable with the public anon key.
- An article published after the build is served by `200.html`. The `og:` tags are fixed in `src/app.html` and equal for every page, so any link to the site gets the same preview: the logo with an English title.
- The repository is public, so workflow logs and summaries are public too.

## Feasibility: what Facebook allows

Checked on 2026-12-22, through stored copies of Meta's pages, so recheck when building.

| Topic | Finding | Source |
|---|---|---|
| Groups | Not possible. Meta announced the removal of the Groups API and `publish_to_groups` in January 2024 | [Graph API v19](https://developers.facebook.com/blog/post/2024/01/23/introducing-facebook-graph-and-marketing-api-v19/) |
| Page | `POST /<page-id>/feed` with `message` and `link` | [Posts](https://developers.facebook.com/documentation/pages-api/posts) |
| Permissions | `pages_manage_posts` and `pages_read_engagement`; the page also lists `pages_manage_engagement` and `pages_read_user_engagement` | [Posts](https://developers.facebook.com/documentation/pages-api/posts) |
| App review | Standard Access covers people with a role on the app, so no review is expected for Tom's own Page | [Access levels](https://developers.facebook.com/documentation/development/graph-api/overview/access-levels) |
| App mode | Posts made in Development mode are visible only to people with a role on the app, so the app must be Live | [App modes](https://developers.facebook.com/documentation/development/build-and-test/app-modes) |
| Token | A long-lived user token lasts about 60 days. A Page token made from it is reported to have no expiry date, but can be invalidated | [Access tokens](https://developers.facebook.com/documentation/facebook-login/guides/access-tokens), [guide by Socialync](https://www.socialync.io/blog/facebook-graph-api-page-posting-guide-2026) |

That bmx148 is a Page and not a group comes from Tom. Task 1.1 confirms it, because a group would make this change impossible.

## Goals / Non-Goals

**Goals:** a correct post per release article with one approval, never two posts for one article, and no new service to maintain.

**Non-goals:** see the proposal.

## Decisions

### After the news article, with approval (Tom's choice)

The workflow is started by hand with the article's slug, as the step after applying the article's migration. Two jobs:

1. **Prepare** reads the article, builds the text and writes it to the run's summary.
2. **Publish** uses the GitHub environment `facebook`, with Tom as required reviewer. It waits for his approval and then posts the text it received from the first job, without reading the article again.

[Required reviewers are free for public repositories](https://docs.github.com/en/actions/reference/workflows-and-actions/deployments-and-environments), and the environment's secret is not readable before approval. "Prevent self-review" stays off, because Tom may both start and approve a run.

Alternatives considered:

- **At the release tag.** Rejected: the version may not be live and there is no article to link to.
- **Automatically once the article exists.** Needs a schedule or database trigger, and a mistake is public at once.
- **An edge function**, as for the Instagram change. That one needs a schedule and image storage. This one runs only at a release, and GitHub already provides the approval.
- **Zapier, Make or Buffer.** An extra account that holds access to the Page, for one request per release.

### Text from the article, in Dutch and French (Tom's choice)

The script takes the title, the bold leads and the address, with fixed labels. No AI writes text. For 1.6 the post would be:

```
Nieuw in BMX Kalender 1.6: elke taal haar eigen pagina's

• Deel een pagina in je eigen taal
• Meer op elke wedstrijdpagina
• Minder wachten op een lege pagina

Lees meer: https://bmxkalender.be/news/whats-new-1-6

———

Nouveau dans BMX Kalender 1.6 : des pages pour chaque langue

• Partagez une page dans votre langue
• Plus d'infos sur chaque course
• Moins d'attente devant une page vide

En savoir plus : https://bmxkalender.be/fr/news/whats-new-1-6
```

### Link preview: the general one (recommended, open question 4)

`link` is the Dutch article. Facebook shows the site's general preview (logo, English title), because all pages share the same `og:` tags. A preview per article needs a frontend change and a new build after the article is applied. That would help every shared link, so it fits better in a change of its own.

### Never twice

Before posting, the publish job reads all posts on the Page since the article's `published_at`, page by page, and stops when the text of one contains `/news/<slug>` as a complete address, so `whats-new-1-1` does not match `whats-new-1-10`. When a page of results cannot be read, it posts nothing. The Page itself is the record, so this also works after a timeout or after a post by hand with the prepared text. The publish jobs share a `concurrency` group, so two runs cannot post at the same time.

Alternative considered: note the post in the GitHub Release. Rejected: after a timeout the note would be missing while the post exists.

### Failures

- The publishing request is sent once. After a timeout the run says to check the Page first. A new run is safe, because it checks for an existing post.
- GitHub notifies the person who started the run when it fails, depending on their notification settings.
- The summary keeps the text, so it can be pasted by hand.

### Token and secrets

- `FACEBOOK_PAGE_TOKEN` is a secret of the environment `facebook`, which accepts only `master`. The Page id and the Supabase address and anon key are public values and are plain variables.
- The token goes in a header or the request body, never in an address, and errors are printed without the request.
- The slug and the text reach the script as environment variables and are never placed in shell code. The slug must match `[a-z0-9-]+`.
- `workflow_dispatch` needs the workflow file on the default branch (`development`), and the run is started on `master`. So it works from the first release that contains it.

## Shared with the Instagram change

`post-races-to-instagram` also uses a Meta app. One app may serve both, which that change checks in its task 1.2. The tokens are separate: Instagram's lasts 60 days and is renewed by a job in Supabase, this one is a Page token in GitHub. No code is shared and neither change waits for the other.

## Risks / Trade-offs

- **The token is invalidated**, for example by a password change or a lost Page role. → The run fails visibly, the text can be pasted, and `docs/facebook.md` explains how to make a new token.
- **Meta does ask for app review or business verification.** → Task 1.2 finds out with a real post before any code is written. If it does, the prepare job alone still gives a ready-made text.
- **The step is forgotten**, because it is started by hand. → It stands in `docs/releases.md` directly after the news article.
- **The general preview has an English title.** → Accepted for now, see open question 4.

## Migration Plan

1. Tom creates the Meta app and the token, and the environment `facebook` in GitHub.
2. The workflow ships with a normal release.
3. The first post is about that release. Rollback is deleting the post on Facebook and disabling the workflow.

## Open Questions

Tom answers these one by one. Each has the recommendation this draft assumes.

1. ~~Group or Page?~~ Answered, see below.
2. ~~When does the post go out, and does Tom approve it?~~ Answered, see below.
3. ~~Which languages?~~ Answered, see below.
4. Which picture does the post show? *Recommended: the site's general link preview.*

## Decisions by Tom

1. **bmx148 is a Facebook Page, not a group** (2026-12-22), so posting through Meta's API is possible.
2. **The post goes out after the news article is live, and Tom approves the exact text first** (2026-12-22). Not automatically, and not at the release tag.
3. **Dutch and French in one post, Dutch first** (2026-12-22). Not Dutch only, and not a post per language.
