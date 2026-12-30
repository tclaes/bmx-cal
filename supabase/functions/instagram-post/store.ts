// The database and storage side of a post. Uses the service role: nobody else may touch these tables.
import type { SupabaseClient } from "npm:@supabase/supabase-js@2";
import type { Credentials, PostRow, Store } from "./jobs.ts";
import type { RaceRow } from "./races.ts";

const FLAG = "instagram_posts";
const BUCKET = "instagram";
const RACE_COLUMNS = "title, date, end_date, status, location, location_id, " +
  "event_types!events_event_type_id_fkey(name, short_code, color_code, custom_color), locations(name, city, country)";

/** The data of an answer, or an exception: no step may go on after a refused query. */
function dataOf<T>(what: string, answer: { data: T; error: { message: string } | null }): T {
  if (answer.error) throw new Error(`${what}: ${answer.error.message}`);
  return answer.data;
}

export function createStore(supabase: SupabaseClient): Store {
  const posts = () => supabase.from("instagram_posts");
  const touched = () => ({ updated_at: new Date().toISOString() });

  return {
    async isPostingEnabled() {
      const answer = await supabase.from("feature_flags").select("enabled").eq("key", FLAG).maybeSingle();
      return dataOf("Reading the feature flag", answer)?.enabled === true;
    },

    async readRaces({ start, end }) {
      const answer = await supabase
        .from("events")
        .select(RACE_COLUMNS)
        // Team events are private.
        .is("team_id", null)
        .lte("date", end)
        .or(`date.gte.${start},end_date.gte.${start}`);
      return dataOf("Reading the races", answer) as unknown as RaceRow[];
    },

    async readPost(periodStart) {
      const answer = await posts()
        .select("period_start, status, skip, content_hash, image_path, caption")
        .eq("period_start", periodStart)
        .maybeSingle();
      return dataOf("Reading the post", answer) as PostRow | null;
    },

    async savePreview(content) {
      // `skip` and `status` are left out: a new row gets the defaults, an existing one keeps the admin's choice.
      dataOf("Saving the preview", await posts().upsert({ ...content, ...touched() }, { onConflict: "period_start" }));
    },

    async claim({ period_start, content_hash, image_path, caption }) {
      const answer = await posts()
        .update({ status: "publishing", content_hash, image_path, caption, ...touched() })
        .eq("period_start", period_start)
        .eq("status", "previewed")
        .eq("skip", false)
        .select("period_start");
      return (dataOf("Claiming the post", answer) ?? []).length === 1;
    },

    async finish(periodStart, result) {
      const values = { media_id: null, error: null, ...result, ...touched() };
      dataOf("Saving the result", await posts().update(values).eq("period_start", periodStart));
    },

    async readInterrupted() {
      const answer = await posts().select("period_start").eq("status", "publishing");
      return (dataOf("Reading interrupted posts", answer) ?? []).map((row) => row.period_start as string);
    },

    async readCredentials() {
      const answer = await supabase.from("instagram_credentials").select("account_id, access_token").maybeSingle();
      return dataOf("Reading the token", answer) as Credentials | null;
    },

    async saveToken(token, expiresAt) {
      const answer = await supabase
        .from("instagram_credentials")
        .update({ access_token: token, expires_at: expiresAt, ...touched() })
        .eq("id", 1);
      dataOf("Saving the token", answer);
    },

    async uploadImage(periodStart, jpeg) {
      // The random part keeps a preview that has not been posted yet from being guessed.
      const path = `${periodStart}-${crypto.randomUUID()}.jpg`;
      dataOf("Saving the image", await supabase.storage.from(BUCKET).upload(path, jpeg, { contentType: "image/jpeg" }));
      return path;
    },

    imageUrl: (path) => supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl,
  };
}
