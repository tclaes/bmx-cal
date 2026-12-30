// Weekly Instagram post about the coming races (openspec spec "instagram-posts", docs/cron-jobs.md).
// Called by pg_cron with {"job": "preview"} on Wednesday and {"job": "post"} on Thursday, or by an admin.
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
import { getAuthHeader, identifyCaller, isAdmin } from "../_shared/auth.ts";
import { handlePreflight, jsonResponse } from "../_shared/cors.ts";
import type { Email } from "./emails.ts";
import { runPost, runPreview } from "./jobs.ts";
import { nextPeriod, periodFrom } from "./races.ts";
import { renderCard } from "./render.ts";
import { createStore } from "./store.ts";

const JOBS = { preview: runPreview, post: runPost };

async function sendEmail({ subject, html }: Email): Promise<void> {
  const apiKey = Deno.env.get("RESEND_API_KEY");
  if (!apiKey) throw new Error("RESEND_API_KEY is not set");
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: "BMX Kalender <bmxcalendar@tcla.be>",
      to: ["tom.claes82@gmail.com"],
      subject,
      html,
    }),
    signal: AbortSignal.timeout(20_000),
  });
  if (!response.ok) throw new Error(`Resend answered ${response.status}: ${await response.text()}`);
}

Deno.serve(async (req: Request) => {
  const preflight = handlePreflight(req);
  if (preflight) return preflight;
  if (req.method !== "POST") return jsonResponse({ error: "Method not allowed" }, 405);

  try {
    const url = Deno.env.get("SUPABASE_URL");
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
    if (!url || !serviceRoleKey || !anonKey) return jsonResponse({ error: "Supabase not configured" }, 503);
    const supabase = createClient(url, serviceRoleKey);

    const { data: cron } = await supabase
      .from("cron_auth_tokens")
      .select("token")
      .eq("name", "instagram-post")
      .maybeSingle();
    const caller = await identifyCaller(req, {
      serviceRoleKey,
      cronToken: cron?.token,
      getUser: async () => {
        const client = createClient(url, anonKey, { global: { headers: { Authorization: getAuthHeader(req) } } });
        return (await client.auth.getUser()).data.user;
      },
    });
    if (caller.kind === "anonymous") return jsonResponse({ error: "Unauthorized" }, 401);
    if (caller.kind === "user" && !isAdmin(caller.user)) return jsonResponse({ error: "Forbidden" }, 403);

    const body = await req.json().catch(() => null);
    const job = Object.hasOwn(JOBS, body?.job ?? "") ? JOBS[body.job as keyof typeof JOBS] : null;
    if (!job) return jsonResponse({ error: 'Send {"job": "preview"} or {"job": "post"}' }, 400);

    const now = new Date();
    // `period_start` is for trying a week again, or for a preview of a later week.
    const period = body.period_start === undefined ? nextPeriod(now) : periodFrom(String(body.period_start));
    if (!period) return jsonResponse({ error: "period_start must be a Friday, as YYYY-MM-DD" }, 400);

    const outcome = await job({
      now,
      store: createStore(supabase),
      instagram: { fetch, wait: (ms) => new Promise((resolve) => setTimeout(resolve, ms)) },
      render: renderCard,
      sendEmail,
    }, period);
    return jsonResponse({ period_start: period.start, ...outcome }, outcome.ok ? 200 : 500);
  } catch (error) {
    console.error("[instagram-post] Unexpected error.", error);
    return jsonResponse({ error: "Internal server error" }, 500);
  }
});
