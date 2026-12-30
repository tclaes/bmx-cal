// Turns the card's SVG into a JPEG, the only image format Instagram takes. Measured in Supabase's edge
// runtime: about 0.3 s for the first card, well within the limit of 2 s of CPU time.
import { initWasm, Resvg } from "npm:@resvg/resvg-wasm@2.6.2";
import jpeg from "npm:jpeg-js@0.4.4";
import { buildCard } from "./card.ts";
import { FONTS_BASE64 } from "./fonts.ts";
import type { Entry } from "./races.ts";
import { sha256Hex } from "./utils.ts";

const WASM_URL = "https://cdn.jsdelivr.net/npm/@resvg/resvg-wasm@2.6.2/index_bg.wasm";
// The file is code from a CDN, so it only runs when it is exactly the file this was tested with.
const WASM_SHA256 = "22bf6e9f9a100d972da0411a69c5ba504367fc1fa87b3b64e3f35e53926d2d70";
const JPEG_QUALITY = 90;

let ready: Promise<void> | undefined;

async function loadWasm(): Promise<void> {
  const response = await fetch(WASM_URL, { signal: AbortSignal.timeout(20_000) });
  if (!response.ok) throw new Error(`Could not download the image renderer: status ${response.status}`);
  const wasm = await response.arrayBuffer();
  if ((await sha256Hex(wasm)) !== WASM_SHA256) throw new Error("The downloaded image renderer is not the expected file");
  await initWasm(wasm);
}

export async function renderCard(entries: Entry[]): Promise<Uint8Array> {
  // A failed download may be tried again by the next call; a second initWasm after a success would throw.
  ready ??= loadWasm().catch((error) => {
    ready = undefined;
    throw error;
  });
  await ready;

  const fontBuffers = FONTS_BASE64.map((font) => Uint8Array.from(atob(font), (char) => char.charCodeAt(0)));
  const image = new Resvg(buildCard(entries), {
    font: { fontBuffers, loadSystemFonts: false, defaultFontFamily: "Barlow" },
  }).render();
  return new Uint8Array(jpeg.encode({ data: image.pixels, width: image.width, height: image.height }, JPEG_QUALITY).data);
}
