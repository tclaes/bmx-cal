// Private iCal feed of one user's selected races, served on
// bmxkalender.be/feed/<token>/calendar.ics (public/_redirects). Calendar apps cannot sign in, so the
// secret token in the address is the credential. It reads with the anon key through two security
// definer functions that take only the token (see the 20261217220000 migration): no service role
// key in a public endpoint.
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient, type SupabaseClient } from "npm:@supabase/supabase-js@2";
import { buildCorsHeaders, handlePreflight } from "../_shared/cors.ts";
import { feedStartDate, generateICalContent, type ICalEvent } from "../_shared/ical.ts";
import { feedTexts } from "./texts.ts";

const corsHeaders = buildCorsHeaders("GET, HEAD, OPTIONS");
// The feed is personal: no shared cache may keep it, and search engines must not index it.
const PRIVATE_HEADERS = { ...corsHeaders, "X-Robots-Tag": "noindex" };

const FLAG = "personal_calendar_feed";
// 32 random bytes in base64url. Anything else cannot be a token, so it needs no database read.
const TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/;

// PostgREST answers at most 1000 rows per request without saying it cut the result off, so read
// page by page after the last (date, id), as the public feed does.
const PAGE_SIZE = 1000;

interface FeedRow {
  id: string;
  title: string;
  description: string | null;
  date: string;
  end_date: string | null;
  start_time: string | null;
  end_time: string | null;
  location: string | null;
  status: string | null;
  event_type_name: string | null;
  location_name: string | null;
  location_address: string | null;
  location_city: string | null;
  location_postal_code: string | null;
  location_country: string | null;
}

function textResponse(body: string | null, status: number, headers: Record<string, string> = {}): Response {
  return new Response(body, {
    status,
    headers: { ...PRIVATE_HEADERS, "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store", ...headers },
  });
}

// The same answer for an unknown token, a reset one and a switched-off feature, so the response
// never tells whether a token ever existed.
const notFound = () => textResponse("Calendar not found", 404);

function toICalEvent(row: FeedRow): ICalEvent {
  return {
    ...row,
    event_type: row.event_type_name ? { name: row.event_type_name } : null,
    // locations.name is required, so it is set exactly when the event has a linked location.
    location_details: row.location_name
      ? {
        name: row.location_name,
        address: row.location_address,
        city: row.location_city,
        postal_code: row.location_postal_code,
        country: row.location_country,
      }
      : null,
  };
}

/** Fails closed: a flag that cannot be read counts as off. */
async function flagEnabled(supabase: SupabaseClient): Promise<boolean> {
  const { data, error } = await supabase.from("feature_flags").select("enabled").eq("key", FLAG).maybeSingle();
  if (error) console.error("[personal-calendar-feed] Could not read the feature flag.", error);
  return data?.enabled === true;
}

async function readLocale(supabase: SupabaseClient, token: string): Promise<string | null> {
  const { data, error } = await supabase.rpc("personal_calendar_feed_locale", { p_token: token });
  if (error) throw error;
  return data as string | null;
}

async function readEvents(supabase: SupabaseClient, token: string): Promise<ICalEvent[]> {
  const args = { p_token: token, p_from: feedStartDate(new Date()) };
  const events: ICalEvent[] = [];
  let last: FeedRow | undefined;

  while (true) {
    let query = supabase.rpc("personal_calendar_feed_events", args);
    if (last) query = query.or(`date.gt.${last.date},and(date.eq.${last.date},id.gt.${last.id})`);

    // The id makes the order total, so equal dates keep a fixed order.
    const { data, error } = await query
      .order("date", { ascending: true })
      .order("id", { ascending: true })
      .limit(PAGE_SIZE);
    if (error) throw error;

    const rows = data as FeedRow[];
    events.push(...rows.map(toICalEvent));
    if (rows.length < PAGE_SIZE) return events;
    last = rows[rows.length - 1];
  }
}

Deno.serve(async (req: Request) => {
  const preflight = handlePreflight(req, corsHeaders);
  if (preflight) return preflight;
  if (req.method !== "GET" && req.method !== "HEAD") {
    return textResponse("Method not allowed", 405, { Allow: "GET, HEAD, OPTIONS" });
  }

  const token = new URL(req.url).searchParams.get("token") ?? "";
  if (!TOKEN_PATTERN.test(token)) return notFound();

  try {
    const url = Deno.env.get("SUPABASE_URL");
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
    if (!url || !anonKey) throw new Error("SUPABASE_URL or SUPABASE_ANON_KEY is not set");
    const supabase = createClient(url, anonKey);

    if (!(await flagEnabled(supabase))) return notFound();
    const locale = await readLocale(supabase, token);
    if (!locale) return notFound();

    const calendar = generateICalContent(await readEvents(supabase, token), feedTexts(locale));
    return new Response(req.method === "HEAD" ? null : calendar, {
      status: 200,
      headers: {
        ...PRIVATE_HEADERS,
        "Content-Type": "text/calendar; charset=utf-8",
        "Cache-Control": "private, max-age=900",
      },
    });
  } catch (error) {
    // Never answer with an empty calendar: the subscriber's app would remove every race.
    console.error("[personal-calendar-feed] Could not build the calendar.", error);
    return textResponse("Calendar temporarily unavailable", 503);
  }
});
