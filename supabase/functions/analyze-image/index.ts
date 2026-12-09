import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { handlePreflight, jsonResponse } from "../_shared/cors.ts";
import { getAuthHeader, isAdmin } from "../_shared/auth.ts";
import { AiServiceError, GEMINI_FALLBACK_MODEL, generateGeminiContent } from "../_shared/gemini.ts";

interface ExtractedEvent {
  title: string;
  start_date: string;
  end_date?: string;
  start_time?: string;
  end_time?: string;
  location?: string;
  description?: string;
  event_type?: string;
  class_categories?: string[];
  age_groups?: string[];
  registration_url?: string;
  contact_info?: string;
}

const ACCEPTED_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
]);

/** Largest image accepted; bigger photos exhaust the worker's memory once base64 and JSON copies exist. */
const MAX_IMAGE_BYTES = 8 * 1024 * 1024;

// Chunks of 3 bytes multiples encode independently, so no full-size binary string is built.
function encodeBase64(bytes: Uint8Array): string {
  const chunkSize = 3 * 16384;
  const parts: string[] = [];
  for (let i = 0; i < bytes.length; i += chunkSize) {
    parts.push(btoa(String.fromCharCode(...bytes.subarray(i, i + chunkSize))));
  }
  return parts.join("");
}

async function analyzeImageWithAI(
  imageBuffer: ArrayBuffer,
  mimeType: string
): Promise<ExtractedEvent[]> {
  const geminiApiKey = Deno.env.get("GEMINI_API_KEY");

  if (!geminiApiKey) {
    throw new Error("GEMINI_API_KEY not configured");
  }
  void geminiApiKey.length;

  const base64 = encodeBase64(new Uint8Array(imageBuffer));

  const prompt = `You are an expert at extracting BMX and cycling event information from images.
Analyze the provided image and extract ALL events, including trainings, coaching sessions, races, and competitions.

IMPORTANT: Count every single entry in the image. Do not skip or merge any events. If the image lists 16 training sessions, return all 16 as separate events.

For each event, provide:
- title: Event name as shown in the image
- start_date: ISO 8601 date (YYYY-MM-DD)
- end_date: ISO 8601 date if multi-day event
- start_time: Start time in HH:MM 24-hour format if mentioned (e.g., "14:00")
- end_time: End time in HH:MM 24-hour format if mentioned (e.g., "16:00")
- location: Venue/track name and location if mentioned
- description: Event description if available
- event_type: Choose the most appropriate from these options:
  * "Training" for: training sessions, MTB training, coaching, practice, skills sessions, team training
  * "Race" for: races, racing, competition, championship, regional, national, provincial, grand prix
  * "European Cup" for: European Cup events, UEC events, European championship rounds
  * "World Cup" for: World Cup events, UCI World Cup, world championship rounds
  * "3 Nations Cup" for: 3 Nations Cup events
  * "Belgian Cycling" for: Belgian Cycling events, BK events, Belgian championship
  * "Cycling Vlaanderen" for: Cycling Vlaanderen events, Vlaanderen events
  * "Wallonie Cycling" for: Wallonie Cycling events, Walloon events
  * "Dare2Race" for: Dare2Race events, D2R events
  * "Freestyle" for: freestyle competitions, tricks, stunts
  * "Park" for: park events, skateparks, park competitions
  * "Street" for: street events, street competitions
  * "Dirt" for: dirt jumping, dirt events
  * "Flatland" for: flatland competitions
- class_categories: Array of racing classes if applicable (e.g., ["Novice", "Intermediate", "Expert"])
- age_groups: Array of age groups if applicable (e.g., ["5-6", "7-8", "9-10"])
- registration_url: URL for registration if available
- contact_info: Contact information if available

If the image is blurry, unclear, or does not contain event information, return an empty array.

Return ONLY a valid JSON array of events. If no events found, return empty array [].`;

  const data = await generateGeminiContent(
    geminiApiKey,
    {
      contents: [
        {
          parts: [
            { text: prompt },
            {
              inline_data: {
                mime_type: mimeType,
                data: base64,
              },
            },
          ],
        },
      ],
      generationConfig: {
        temperature: 0.3,
        maxOutputTokens: 16384,
      },
    },
    { fallbackModel: Deno.env.get("GEMINI_FALLBACK_MODEL") ?? GEMINI_FALLBACK_MODEL },
  );
  const content = data.candidates[0].content.parts[0].text;

  const jsonMatch = content.match(/\[[\s\S]*\]/);
  if (!jsonMatch) {
    throw new Error("No valid JSON found in AI response");
  }

  const events = JSON.parse(jsonMatch[0]);
  return events;
}

Deno.serve(async (req: Request) => {
  const preflight = handlePreflight(req);
  if (preflight) return preflight;

  try {
    if (req.method !== "POST") {
      return jsonResponse({ error: "Method not allowed" }, 405);
    }

    const authHeader = getAuthHeader(req);
    const { createClient } = await import("npm:@supabase/supabase-js@2");
    const userClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_ANON_KEY") ?? "",
      { global: { headers: { Authorization: authHeader } } }
    );
    const { data: userData } = await userClient.auth.getUser();
    const user = userData?.user;

    if (!user) {
      return jsonResponse({ error: "Unauthorized" }, 401);
    }

    if (!isAdmin(user)) {
      const { data: teamManager } = await userClient
        .from("team_managers")
        .select("id")
        .eq("user_id", user.id)
        .maybeSingle();

      if (!teamManager) {
        return jsonResponse({ error: "Unauthorized" }, 401);
      }
    }

    const formData = await req.formData();
    const imageFile = formData.get("file") as File;

    if (!imageFile) {
      return jsonResponse({ error: "No image file provided" }, 400);
    }

    const fileType = imageFile.type.toLowerCase();
    if (!ACCEPTED_TYPES.has(fileType)) {
      return jsonResponse({ error: "File must be an image (JPG, PNG, or WebP)" }, 400);
    }

    if (imageFile.size > MAX_IMAGE_BYTES) {
      return jsonResponse({ error: "Image is too large (max 8 MB). Use a smaller photo or a screenshot." }, 413);
    }

    const started = Date.now();
    const imageBuffer = await imageFile.arrayBuffer();
    const events = await analyzeImageWithAI(imageBuffer, fileType);
    console.log(`analyze-image: ${fileType} ${imageFile.size} bytes, ${events.length} events, ${Date.now() - started} ms`);

    return jsonResponse({
        success: true,
        events,
      });
  } catch (error) {
    if (error instanceof AiServiceError) {
      console.error("Error processing image:", error.detail);
      return jsonResponse({ error: error.message }, error.status);
    }
    console.error("Error processing image:", error);
    return jsonResponse({
        error: error.message || "Failed to process image",
      }, 500);
  }
});
