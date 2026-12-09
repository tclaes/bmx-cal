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

/** Largest PDF accepted. */
const MAX_PDF_BYTES = 10 * 1024 * 1024;
/** Text extraction gets this long; pdf.js can stall on some fonts and would run into the 150 s worker limit (546). */
const EXTRACTION_TIMEOUT_MS = 30_000;
const MAX_PAGES = 40;
const MAX_TEXT_CHARS = 100_000;

export const PDF_UNREADABLE_MESSAGE =
  "This PDF could not be read in time. Export it again, or import a CSV, Excel or iCal file instead.";

class PdfExtractionTimeout extends Error {}

async function extractTextFromPDF(pdfBuffer: ArrayBuffer): Promise<string> {
  let loadingTask: { destroy?: () => Promise<void> } | undefined;
  let timer: number | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new PdfExtractionTimeout()), EXTRACTION_TIMEOUT_MS);
  });
  try {
    return await Promise.race([extract(), timeout]);
  } catch (error) {
    if (error instanceof PdfExtractionTimeout) {
      console.error(`PDF text extraction timed out after ${EXTRACTION_TIMEOUT_MS} ms`);
      void loadingTask?.destroy?.().catch(() => {});
      throw error;
    }
    console.error('Error extracting text from PDF:', error);
    throw new Error('Failed to extract text from PDF');
  } finally {
    clearTimeout(timer);
  }

  async function extract(): Promise<string> {
    const pdfjs = await import("npm:pdfjs-dist@4.0.379");

    const task = pdfjs.getDocument({
      data: new Uint8Array(pdfBuffer),
      useSystemFonts: true,
      standardFontDataUrl: "https://cdn.jsdelivr.net/npm/pdfjs-dist@4.0.379/standard_fonts/",
    });

    loadingTask = task;
    const pdf = await task.promise;
    let fullText = '';

    for (let i = 1; i <= Math.min(pdf.numPages, MAX_PAGES) && fullText.length < MAX_TEXT_CHARS; i++) {
      const page = await pdf.getPage(i);
      const textContent = await page.getTextContent();
      const pageText = textContent.items
        .map((item: any) => item.str)
        .join(' ');
      fullText += pageText + '\n';
    }

    return fullText.substring(0, MAX_TEXT_CHARS);
  }
}

async function analyzeTextWithAI(text: string): Promise<ExtractedEvent[]> {
  const geminiApiKey = Deno.env.get('GEMINI_API_KEY');

  if (!geminiApiKey) {
    throw new Error('GEMINI_API_KEY not configured');
  }

  const prompt = `You are an expert at extracting BMX and cycling event information from text.
Analyze the following text and extract ALL events, including trainings, coaching sessions, races, and competitions.

IMPORTANT: Include every single entry in the text. Do not skip or merge any events. Training sessions and coaching events are just as important as races.

For each event, provide:
- title: Event name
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

Return ONLY valid JSON array of events. If no events found, return empty array [].

Text to analyze:
${text}`;

  const data = await generateGeminiContent(
    geminiApiKey,
    {
      contents: [
        {
          parts: [
            {
              text: prompt,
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
    throw new Error('No valid JSON found in AI response');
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

    // The anon key satisfies verify_jwt, so the caller must be identified here:
    // this endpoint spends paid AI quota and is an admin-only import tool.
    const authHeader = getAuthHeader(req);
    const { createClient } = await import("npm:@supabase/supabase-js@2");
    const userClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_ANON_KEY") ?? "",
      { global: { headers: { Authorization: authHeader } } }
    );
    const { data: userData } = await userClient.auth.getUser();
    if (!isAdmin(userData?.user)) {
      return jsonResponse({ error: "Unauthorized" }, 401);
    }

    const formData = await req.formData();
    const pdfFile = formData.get("file") as File;

    if (!pdfFile) {
      return jsonResponse({ error: "No PDF file provided" }, 400);
    }

    if (pdfFile.type !== "application/pdf") {
      return jsonResponse({ error: "File must be a PDF" }, 400);
    }

    if (pdfFile.size > MAX_PDF_BYTES) {
      return jsonResponse({ error: "PDF is too large (max 10 MB)." }, 413);
    }

    const pdfBuffer = await pdfFile.arrayBuffer();

    const started = Date.now();
    const extractedText = await extractTextFromPDF(pdfBuffer);
    const extractedAt = Date.now();

    const events = await analyzeTextWithAI(extractedText);
    console.log(
      `analyze-pdf: ${pdfFile.size} bytes, ${extractedText.length} chars, extract ${extractedAt - started} ms, ai ${Date.now() - extractedAt} ms, ${events.length} events`,
    );

    return jsonResponse({
        success: true,
        events,
        extractedText: extractedText.substring(0, 500),
      });
  } catch (error) {
    if (error instanceof AiServiceError) {
      console.error("Error processing PDF:", error.detail);
      return jsonResponse({ error: error.message }, error.status);
    }
    if (error instanceof PdfExtractionTimeout) {
      return jsonResponse({ error: PDF_UNREADABLE_MESSAGE }, 422);
    }
    console.error("Error processing PDF:", error);
    return jsonResponse({
        error: error.message || "Failed to process PDF",
      }, 500);
  }
});
