// Public iCal feed of the race calendar, served on bmxkalender.be/calendar.ics (public/_redirects).
// Calendar apps send no credentials, so it reads with the anon key and RLS decides what is public.
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
import { buildCorsHeaders, handlePreflight } from "../_shared/cors.ts";
import { generateICalContent, type ICalEvent } from "../_shared/ical.ts";

const corsHeaders = buildCorsHeaders("GET, HEAD, OPTIONS");

const EVENT_SELECT = "*, event_type:event_types!events_event_type_id_fkey(*), location_details:locations(*)";

/** 1 January of the previous year, with the year as it is in Brussels. */
function feedStartDate(now: Date): string {
  const year = new Intl.DateTimeFormat("en", { timeZone: "Europe/Brussels", year: "numeric" }).format(now);
  return `${Number(year) - 1}-01-01`;
}

function textResponse(body: string | null, status: number, headers: Record<string, string> = {}): Response {
  return new Response(body, {
    status,
    headers: { ...corsHeaders, "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store", ...headers },
  });
}

async function readPublicEvents(): Promise<ICalEvent[]> {
  const url = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  if (!url || !anonKey) throw new Error("SUPABASE_URL or SUPABASE_ANON_KEY is not set");

  const { data, error } = await createClient(url, anonKey)
    .from("events")
    .select(EVENT_SELECT)
    // RLS already hides team events from anon; this keeps them out if a policy ever slips.
    .is("team_id", null)
    .gte("date", feedStartDate(new Date()))
    .order("date", { ascending: true });
  if (error) throw error;
  return data as ICalEvent[];
}

Deno.serve(async (req: Request) => {
  const preflight = handlePreflight(req, corsHeaders);
  if (preflight) return preflight;
  if (req.method !== "GET" && req.method !== "HEAD") {
    return textResponse("Method not allowed", 405, { Allow: "GET, HEAD, OPTIONS" });
  }

  try {
    const calendar = generateICalContent(await readPublicEvents(), {
      calendarDescription: "BMX-wedstrijden van bmxkalender.be",
      cancelledPrefix: "AFGELAST: ",
    });
    return new Response(req.method === "HEAD" ? null : calendar, {
      status: 200,
      headers: {
        ...corsHeaders,
        "Content-Type": "text/calendar; charset=utf-8",
        "Cache-Control": "public, max-age=3600",
      },
    });
  } catch (error) {
    // Never answer with an empty calendar: subscribers' apps would remove every race.
    console.error("[calendar-feed] Could not build the calendar.", error);
    return textResponse("Calendar temporarily unavailable", 503);
  }
});
