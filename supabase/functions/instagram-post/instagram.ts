// The few calls of the Instagram API (with Instagram Login) that a post needs. `fetch` and the waiting
// are injected, so this is unit-tested with a fake Instagram.
const BASE_URL = "https://graph.instagram.com";
const API_VERSION = "v25.0";

const REQUEST_TIMEOUT_MS = 20_000;
const CREATE_ATTEMPTS = 3;
const STATUS_CHECKS = 5;
const STATUS_WAIT_MS = 5_000;

export interface InstagramDeps {
  fetch: typeof fetch;
  wait: (ms: number) => Promise<void>;
}

export interface Account {
  userId: string;
  token: string;
}

/** The token is in a URL once, and an error message can quote a URL, so it is removed from every message. */
function safeMessage(error: unknown, token: string): string {
  const message = error instanceof Error ? error.message : String(error);
  return message.replaceAll(token, "[token]").replaceAll(encodeURIComponent(token), "[token]");
}

async function call(deps: InstagramDeps, token: string, url: string, init: RequestInit = {}): Promise<Record<string, unknown>> {
  try {
    const response = await deps.fetch(url, { ...init, signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });
    const body = await response.json().catch(() => null);
    if (response.ok && body) return body;
    throw new Error(`Instagram answered ${response.status}: ${body?.error?.message ?? "no explanation"}`);
  } catch (error) {
    throw new Error(safeMessage(error, token));
  }
}

const authorized = (token: string, body?: unknown): RequestInit => ({
  method: body ? "POST" : "GET",
  headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
  ...(body ? { body: JSON.stringify(body) } : {}),
});

function idOf(body: Record<string, unknown>): string {
  if (typeof body.id === "string" && body.id) return body.id;
  throw new Error("Instagram answered without an id");
}

async function createAndWait(
  deps: InstagramDeps,
  { userId, token }: Account,
  post: { imageUrl: string; caption: string; altText: string },
): Promise<string> {
  const container = idOf(
    await call(deps, token, `${BASE_URL}/${API_VERSION}/${userId}/media`, authorized(token, {
      image_url: post.imageUrl,
      caption: post.caption,
      alt_text: post.altText,
    })),
  );
  let status: unknown;
  for (let check = 0; check < STATUS_CHECKS; check++) {
    if (check > 0) await deps.wait(STATUS_WAIT_MS);
    const url = `${BASE_URL}/${API_VERSION}/${container}?fields=status_code`;
    status = (await call(deps, token, url, authorized(token))).status_code;
    if (status === "FINISHED") return container;
    if (status === "ERROR" || status === "EXPIRED") break;
  }
  throw new Error(`Instagram did not accept the image (status ${status})`);
}

/** Hands Instagram the image and the text. Nothing is public yet, so a failure is simply tried again. */
export async function prepareMedia(
  deps: InstagramDeps,
  account: Account,
  post: { imageUrl: string; caption: string; altText: string },
): Promise<string> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= CREATE_ATTEMPTS; attempt++) {
    try {
      return await createAndWait(deps, account, post);
    } catch (error) {
      console.warn(`[instagram-post] Preparing the post failed (attempt ${attempt}).`, error);
      lastError = error;
    }
  }
  throw lastError;
}

/** Makes the post public. Never call this twice for a post: after a timeout it may be online already. */
export async function publishMedia(deps: InstagramDeps, { userId, token }: Account, container: string): Promise<string> {
  const url = `${BASE_URL}/${API_VERSION}/${userId}/media_publish`;
  return idOf(await call(deps, token, url, authorized(token, { creation_id: container })));
}

/** A new token for another 60 days. Instagram only takes the old one in the address. */
export async function refreshToken(deps: InstagramDeps, token: string): Promise<{ token: string; expiresInSeconds: number }> {
  const query = new URLSearchParams({ grant_type: "ig_refresh_token", access_token: token });
  const body = await call(deps, token, `${BASE_URL}/refresh_access_token?${query}`);
  if (typeof body.access_token !== "string" || !body.access_token || typeof body.expires_in !== "number") {
    throw new Error("Instagram answered without a new token");
  }
  return { token: body.access_token, expiresInSeconds: body.expires_in };
}
