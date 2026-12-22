# Tasks

## 1. Meta setup and proof (Tom, with help)

- [ ] 1.1 Confirm that bmx148 is a Page that Tom manages and note its Page id; verified by the id coming back from `/me/accounts`
- [ ] 1.2 Create or reuse the Meta app, set it to Live and make a Page access token; verify with one post by hand through the API that someone without a role on the app can see, then delete the post
- [ ] 1.3 Create the GitHub environment `facebook` (reviewer Tom, self-review allowed, only `master`) with the secret `FACEBOOK_PAGE_TOKEN`, and the repository variables for the Page id, the Supabase address and the anon key; verified by the settings page listing them
- [ ] 1.4 Write `docs/facebook.md` (setup, token renewal, posting by hand), reference it in `AGENTS.md` and `docs/env.md`, and verify that its steps match what was done in 1.1 to 1.3

## 2. Prepare the post

- [ ] 2.1 Add `scripts/facebook-post.mjs` with a function that builds the text from an article; unit tests cover the 1.6 article, no bold leads, a missing translation and Markdown characters
- [ ] 2.2 Read the published article by slug; unit tests with a mocked `fetch` cover a found article, no article, an invalid slug and a failed request

## 3. Publish the post

- [ ] 3.1 Check the Page's posts since the article's publication for its address; unit tests cover a match, a match on a later page of results, no match, `whats-new-1-1` next to `whats-new-1-10`, and a failed check that stops the run
- [ ] 3.2 Send the post once; unit tests cover success, a refused token and a timeout, and check that the token appears in no output or address
- [ ] 3.3 Add `.github/workflows/facebook-post.yml` with the jobs prepare and publish; verify with a temporary `push` trigger on the feature branch, removed before the merge, that prepare shows the text and that the environment refuses publish there (a manual start only works once the file is on `development`)

## 4. Release process

- [ ] 4.1 Add the step after the news article to `docs/releases.md`; verified by reading the release steps from start to end
- [ ] 4.2 Run the repository's gates and `/code-review-and-quality`; verified by green checks and no open required findings

## Workflow follow-up

- Archive the change in the pull request that implements it.
- After the first release that contains the workflow and has a news article, run it on `master` for that article, approve it, and check the post on the Page. Run it a second time and check that nothing is posted.
