// The two weekly jobs: Wednesday's preview and Thursday's post. The database, Instagram, the renderer and
// the mailbox are injected, so every path is unit-tested without them.
import { failureEmail, previewEmail, type Email } from "./emails.ts";
import { type InstagramDeps, prepareMedia, publishMedia, refreshToken } from "./instagram.ts";
import { type Entry, findWarnings, type Period, type RaceRow, selectEntries } from "./races.ts";
import { buildAltText, buildCaption } from "./texts.ts";
import { sha256Hex } from "./utils.ts";

export type PostStatus = "previewed" | "publishing" | "published" | "failed";

export interface PostRow {
  period_start: string;
  status: PostStatus;
  skip: boolean;
  content_hash: string;
  image_path: string;
  caption: string;
}

/** What is posted for a period, and the hash of the entries it was made from. */
export type PostContent = Pick<PostRow, "period_start" | "content_hash" | "image_path" | "caption">;

export interface Credentials {
  account_id: string;
  access_token: string;
}

/** The database and the image bucket. Every method throws when the database refuses. */
export interface Store {
  isPostingEnabled(): Promise<boolean>;
  readRaces(period: Period): Promise<RaceRow[]>;
  readPost(periodStart: string): Promise<PostRow | null>;
  savePreview(content: PostContent): Promise<void>;
  /** Moves the row from `previewed` to `publishing`. False when another run was first or the admin stopped it. */
  claim(content: PostContent): Promise<boolean>;
  finish(periodStart: string, result: { status: "published"; media_id: string } | { status: "failed"; error: string }): Promise<void>;
  /** The periods of posts that started and never finished. */
  readInterrupted(): Promise<string[]>;
  readCredentials(): Promise<Credentials | null>;
  saveToken(token: string, expiresAt: string): Promise<void>;
  /** Saves the JPEG and returns its path in the bucket. */
  uploadImage(periodStart: string, jpeg: Uint8Array): Promise<string>;
  imageUrl(path: string): string;
}

export interface Deps {
  now: Date;
  store: Store;
  instagram: InstagramDeps;
  render: (entries: Entry[]) => Promise<Uint8Array>;
  sendEmail: (email: Email) => Promise<void>;
}

export interface JobResult {
  /** False when something failed, even if the rest of the job went on. */
  ok: boolean;
  result: string;
}

const hashOf = (entries: Entry[]): Promise<string> => sha256Hex(new TextEncoder().encode(JSON.stringify(entries)));

/** Logs and mails a failure. When the mail fails too, the log is all that is left. */
async function report(deps: Deps, step: string, error: unknown, advice: string): Promise<JobResult> {
  console.error(`[instagram-post] ${step} failed.`, error);
  try {
    await deps.sendEmail(failureEmail(step, error, advice));
  } catch (mailError) {
    console.error("[instagram-post] Could not email that failure.", mailError);
  }
  return { ok: false, result: `${step} failed` };
}

async function reportInterrupted(deps: Deps): Promise<boolean> {
  const periods = await deps.store.readInterrupted();
  for (const period of periods) {
    const error = "The job stopped halfway, so it is unknown whether the post is online.";
    await deps.store.finish(period, { status: "failed", error });
    await report(deps, `The post of ${period}`, error, "Look at the Instagram profile first.");
  }
  return periods.length === 0;
}

/** Without a stored token there is nothing to renew: the account is not connected yet. */
async function renewToken(deps: Deps): Promise<void> {
  const credentials = await deps.store.readCredentials();
  if (!credentials) return;
  const renewed = await refreshToken(deps.instagram, credentials.access_token);
  await deps.store.saveToken(renewed.token, new Date(deps.now.getTime() + renewed.expiresInSeconds * 1000).toISOString());
}

/** Draws the card, saves it in the bucket and writes the caption. */
async function makeContent({ store, render }: Deps, period: Period, entries: Entry[], hash: string): Promise<PostContent> {
  return {
    period_start: period.start,
    content_hash: hash,
    image_path: await store.uploadImage(period.start, await render(entries)),
    caption: buildCaption(entries),
  };
}

async function makePreview(deps: Deps, period: Period): Promise<string> {
  const { store } = deps;
  const rows = await store.readRaces(period);
  const entries = selectEntries(rows, period);
  if (entries.length === 0) return "no races";

  const existing = await store.readPost(period.start);
  if (existing && existing.status !== "previewed") return `already ${existing.status}`;

  const content = await makeContent(deps, period, entries, await hashOf(entries));
  // Mail first: a post the admin could not see must not count as previewed.
  await deps.sendEmail(previewEmail({
    period,
    caption: content.caption,
    imageUrl: store.imageUrl(content.image_path),
    warnings: findWarnings(rows, period),
    postingEnabled: await store.isPostingEnabled(),
  }));
  await store.savePreview(content);
  return "previewed";
}

/** Wednesday: report what stopped halfway, renew the token, and mail the card and the caption. */
export async function runPreview(deps: Deps, period: Period): Promise<JobResult> {
  let ok = true;
  try {
    ok = await reportInterrupted(deps);
  } catch (error) {
    ok = (await report(deps, "Looking for interrupted posts", error, "The preview still goes on.")).ok;
  }
  try {
    await renewToken(deps);
  } catch (error) {
    const advice = "The token stays valid for 60 days after its last renewal. The next try is next Wednesday.";
    ok = (await report(deps, "Renewing the Instagram token", error, advice)).ok;
  }
  try {
    return { ok, result: await makePreview(deps, period) };
  } catch (error) {
    return await report(deps, "The preview", error, "Without a preview, nothing is posted on Thursday.");
  }
}

/** Thursday: post what was previewed, with the races as they are now. */
export async function runPost(deps: Deps, period: Period): Promise<JobResult> {
  const { store } = deps;
  const failBeforeClaim = (error: unknown) =>
    report(deps, "The post", error, "Nothing was posted. The post can be tried again.");

  let entries: Entry[];
  let content: PostContent;
  let credentials: Credentials | null;
  try {
    if (!(await store.isPostingEnabled())) return { ok: true, result: "posting is off" };
    entries = selectEntries(await store.readRaces(period), period);
    if (entries.length === 0) return { ok: true, result: "no races" };

    const post = await store.readPost(period.start);
    if (!post) return await failBeforeClaim("There is no preview for this week, so nobody could check the post.");
    if (post.skip) return { ok: true, result: "skipped" };
    if (post.status !== "previewed") return { ok: true, result: `already ${post.status}` };

    credentials = await store.readCredentials();
    if (!credentials) return await failBeforeClaim("No Instagram token is stored.");

    const hash = await hashOf(entries);
    content = hash === post.content_hash ? post : await makeContent(deps, period, entries, hash);
    if (!(await store.claim(content))) return { ok: true, result: "another run was first" };
  } catch (error) {
    return await failBeforeClaim(error);
  }

  // From here on the row says `publishing`, so no other run can post this week.
  const account = { userId: credentials.account_id, token: credentials.access_token };
  let step = "Preparing the post";
  let advice = "Nothing was posted. The post can be tried again.";
  try {
    const media = { imageUrl: store.imageUrl(content.image_path), caption: content.caption, altText: buildAltText(entries) };
    const container = await prepareMedia(deps.instagram, account, media);
    step = "Publishing the post";
    advice = "The post may be online anyway. Look at the Instagram profile before trying again.";
    const mediaId = await publishMedia(deps.instagram, account, container);
    step = "Saving the result";
    advice = "The post is online. Do not try again.";
    await store.finish(period.start, { status: "published", media_id: mediaId });
    return { ok: true, result: "published" };
  } catch (error) {
    if (step !== "Saving the result") {
      const message = error instanceof Error ? error.message : String(error);
      await store.finish(period.start, { status: "failed", error: `${step}: ${message}` }).catch((saveError) =>
        console.error("[instagram-post] Could not save the failure.", saveError)
      );
    }
    return await report(deps, step, error, advice);
  }
}
