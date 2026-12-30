// The emails to the admin. Pure, so they are unit-tested under Node; index.ts sends them.
import type { Period } from "./races.ts";
import { escapeMarkup } from "./utils.ts";

export interface Email {
  subject: string;
  html: string;
}

const list = (items: string[]): string => `<ul>${items.map((item) => `<li>${escapeMarkup(item)}</li>`).join("")}</ul>`;

export function previewEmail(options: {
  period: Period;
  imageUrl: string;
  caption: string;
  warnings: string[];
  postingEnabled: boolean;
}): Email {
  const { period, imageUrl, caption, warnings, postingEnabled } = options;
  const plan = postingEnabled
    ? `This goes on Instagram on Thursday evening. To stop it, run this in the Supabase SQL editor:</p>
<pre>update instagram_posts set skip = true where period_start = '${period.start}';</pre>
<p>If races change before then, the post uses the new data.`
    : "This is only a preview: the feature flag <code>instagram_posts</code> is off, so nothing will be posted.";
  return {
    subject: `Instagram preview: races from ${period.start} to ${period.end}`,
    html: `${warnings.length > 0 ? `<p><strong>Please check:</strong></p>${list(warnings)}` : ""}
<p>${plan}</p>
<p><img src="${escapeMarkup(imageUrl)}" alt="The card" width="400"></p>
<p>${escapeMarkup(caption).replace(/\n/g, "<br>")}</p>`,
  };
}

export function failureEmail(step: string, error: unknown, advice: string): Email {
  const message = error instanceof Error ? error.message : String(error);
  return {
    subject: `Instagram post: ${step} failed`,
    html: `<p><strong>${escapeMarkup(step)} failed.</strong></p>
<p>${escapeMarkup(message)}</p>
<p>${escapeMarkup(advice)}</p>
<p>How to try again: docs/cron-jobs.md, "Instagram posts".</p>`,
  };
}
