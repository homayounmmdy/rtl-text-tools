// ─── RTL Detection ───────────────────────────────────────────────────────────

/**
 * Unicode ranges covering all major RTL scripts:
 *
 * \u0590-\u05FF  Hebrew
 * \u0600-\u06FF  Arabic (core block, includes Persian/Urdu)
 * \u0700-\u074F  Syriac
 * \u0750-\u077F  Arabic Supplement
 * \u0780-\u07BF  Thaana (Maldivian)
 * \u07C0-\u07FF  N'Ko
 * \u0800-\u083F  Samaritan
 * \u0840-\u085F  Mandaic
 * \u08A0-\u08FF  Arabic Extended-A
 * \uFB1D-\uFB4F  Hebrew Presentation Forms
 * \uFB50-\uFDFF  Arabic Presentation Forms-A
 * \uFE70-\uFEFF  Arabic Presentation Forms-B
 *
 * These are all BMP (Basic Multilingual Plane) code points, so the regex does
 * not need the `u` flag.
 */
var RTL_REGEX = /[\u0590-\u05FF\u0600-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFF]/;

/**
 * Detects if text contains RTL characters (Arabic, Hebrew, Persian, etc.)
 *
 * @param text - The text to check for RTL characters
 * @returns `true` if the text contains any RTL characters, otherwise `false`
 *
 * @example
 * hasRTL("Hello")  // false
 * hasRTL("مرحبا") // true
 * hasRTL("שלום")  // true
 */
export function hasRTL(text: string): boolean {
  if (!text) return false;
  return RTL_REGEX.test(text);
}

// ─── Brackets ───────────────────────────────────────────────────────────

/**
 * Fixes reversed parentheses in Hebrew text.
 * Inserts an invisible LRM (Left-to-Right Mark) inside the brackets to force
 * the browser to treat them as LTR characters, preventing visual reversal.
 */

export function fixBrackets(text: string): string {
  if (!text) return text;
  // This works for ALL RTL languages
  return text.replace(/\(/g, "(\u200E").replace(/\)/g, "\u200E)");
}

// ─── Bidi Isolation ──────────────────────────────────────────────────────────

/**
 * Unicode bidirectional control characters for explicit direction overrides.
 *
 * These are invisible characters inserted into the text stream.
 * Embeddings (RLE/LRE … PDF) work everywhere; isolates (RLI/LRI/FSI … PDI)
 * are the modern, recommended form because they do not affect the
 * surrounding text.
 */
export var BIDI = {
  /** U+202B  RIGHT-TO-LEFT EMBEDDING — starts an RTL embedding level */
  RLE: "\u202B",
  /** U+202A  LEFT-TO-RIGHT EMBEDDING — starts an LTR embedding level */
  LRE: "\u202A",
  /** U+202C  POP DIRECTIONAL FORMATTING — ends the current embedding */
  PDF: "\u202C",
  /** U+200F  RIGHT-TO-LEFT MARK — a zero-width RTL character */
  RLM: "\u200F",
  /** U+200E  LEFT-TO-RIGHT MARK — a zero-width LTR character */
  LRM: "\u200E",
  /** U+2067  RIGHT-TO-LEFT ISOLATE (HTML5 / modern browsers only) */
  RLI: "\u2067",
  /** U+2066  LEFT-TO-RIGHT ISOLATE (HTML5 / modern browsers only) */
  LRI: "\u2066",
  /** U+2068  FIRST STRONG ISOLATE (direction taken from the first strong letter) */
  FSI: "\u2068",
  /** U+2069  POP DIRECTIONAL ISOLATE */
  PDI: "\u2069",
};

/** Options for {@link wrapRTL} and {@link wrapLTR}. */
export interface WrapOptions {
  /**
   * Use a modern directional **isolate** (RLI/LRI … PDI) instead of the legacy
   * embedding (RLE/LRE … PDF). Isolates do not leak direction into the
   * surrounding text and are recommended by Unicode for new content.
   * @default false
   */
  isolate?: boolean;
}

/**
 * Wraps text with Unicode bidi control characters to force RTL rendering.
 *
 * By default uses RLM + RLE … PDF (embedding) for maximum compatibility.
 * Pass `{ isolate: true }` for RLM + RLI … PDI, the modern isolate form.
 * The leading RLM also sets the paragraph direction in plain-text contexts.
 *
 * @param text    - The text to wrap
 * @param options - `{ isolate: true }` to use an isolate instead of an embedding
 * @returns Text wrapped with RTL bidi markers
 *
 * @example
 * wrapRTL("مرحبا")                    // "\u200F\u202Bمرحبا\u202C"
 * wrapRTL("مرحبا", { isolate: true }) // "\u200F\u2067مرحبا\u2069"
 */
export function wrapRTL(text: string, options?: WrapOptions): string {
  if (!text) return text;
  if (options && options.isolate) return BIDI.RLM + BIDI.RLI + text + BIDI.PDI;
  return BIDI.RLM + BIDI.RLE + text + BIDI.PDF;
}

/**
 * Wraps text with Unicode bidi control characters to force LTR rendering.
 *
 * Useful for embedding LTR content (e.g. URLs, numbers, code) inside RTL text.
 * Pass `{ isolate: true }` to use LRM + LRI … PDI instead of LRM + LRE … PDF.
 *
 * @param text    - The text to wrap
 * @param options - `{ isolate: true }` to use an isolate instead of an embedding
 * @returns Text wrapped with LTR bidi markers
 *
 * @example
 * wrapLTR("https://example.com")                    // "\u200E\u202Ahttps://example.com\u202C"
 * wrapLTR("https://example.com", { isolate: true }) // "\u200E\u2066https://example.com\u2069"
 */
export function wrapLTR(text: string, options?: WrapOptions): string {
  if (!text) return text;
  if (options && options.isolate) return BIDI.LRM + BIDI.LRI + text + BIDI.PDI;
  return BIDI.LRM + BIDI.LRE + text + BIDI.PDF;
}

// ─── Punctuation ─────────────────────────────────────────────────────────────

/**
 * Maps LTR punctuation to their RTL equivalents.
 *
 * NOTE: We replace ALL occurrences (not just the first) using a global regex
 * per character.
 */
var PUNCTUATION_MAP: Array<[RegExp, string]> = [
  [/\?/g, "\u061F"], // ؟  Arabic Question Mark
  [/,/g, "\u060C"], // ،  Arabic Comma
  [/;/g, "\u061B"], // ؛  Arabic Semicolon
];

/**
 * Converts LTR punctuation (`, ; ?`) to their RTL equivalents (`، ؛ ؟`)
 *
 * Only applies to text that contains RTL characters.
 * Replaces ALL occurrences (the original implementation only replaced the first).
 *
 * @param text - The text to convert punctuation in
 * @returns Text with RTL-appropriate punctuation marks
 *
 * @example
 * convertPunctuation("مرحبا, كيف حالك?")   // "مرحبا، كيف حالك؟"
 * convertPunctuation("Hello, world?")      // "Hello, world?" (no RTL = unchanged)
 */
export function convertPunctuation(text: string): string {
  if (!text || !hasRTL(text)) return text;

  var result = text;
  for (var i = 0; i < PUNCTUATION_MAP.length; i++) {
    result = result.replace(PUNCTUATION_MAP[i][0], PUNCTUATION_MAP[i][1]);
  }
  return result;
}

// ─── Ellipsis ────────────────────────────────────────────────────────────────

/**
 * Moves a trailing ellipsis (`...` or `…`) to the start of RTL text.
 *
 * In RTL languages, truncation ellipsis traditionally appears at the visual
 * start (the right side), which is the logical beginning of the string.
 *
 * Handles both the three-dot sequence `...` and the single Unicode
 * HORIZONTAL ELLIPSIS character `…` (U+2026).
 *
 * @param text - The text to fix ellipsis placement in
 * @returns Text with ellipsis moved to the front if it was at the end
 *
 * @example
 * moveEllipsis("مرحبا...")    // "...مرحبا"
 * moveEllipsis("مرحبا…")     // "…مرحبا"
 * moveEllipsis("مرحبا")       // "مرحبا"
 * moveEllipsis("مرحبا...كيف") // "مرحبا...كيف" (middle = unchanged)
 */
export function moveEllipsis(text: string): string {
  if (!text || !hasRTL(text)) return text;

  // Unicode ellipsis character (U+2026)
  if (text.charAt(text.length - 1) === "\u2026") {
    return "\u2026" + text.slice(0, -1);
  }

  // Three-dot ellipsis
  if (text.slice(-3) === "...") {
    return "..." + text.slice(0, -3);
  }

  return text;
}
