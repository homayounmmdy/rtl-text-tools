/**
 * MCP Server for rtl-text-tools
 *
 * Exposes the core RTL text utilities as MCP tools so AI agents
 * (Claude Code, Cursor, VS Code, etc.) can call them directly.
 *
 * Uses the official MCP TypeScript SDK v2:
 *   - @modelcontextprotocol/server
 *   - @modelcontextprotocol/server/stdio
 *
 * Node.js 20+ required (the MCP SDK's minimum). Available as both ESM and CommonJS.
 */

import { McpServer } from "@modelcontextprotocol/server";
import { serveStdio } from "@modelcontextprotocol/server/stdio";
import * as z from "zod/v4";

import {
  fixRTL,
  hasRTL,
  convertPunctuation,
  moveEllipsis,
  wrapRTL,
  wrapLTR,
  toArabicDigits,
  toPersianDigits,
  fixHebrewFinalForms,
  normalizeArabicAlef,
  normalizeArabicYeh,
  expandArabicHonorifics,
  toQuranicBrackets,
  normalizePersianChars,
  normalizeTehMarbuta,
  removePersianDiacritics,
  normalizeUrduTehMarbuta,
  expandUrduHonorifics,
  removeUrduDiacritics,
  toLatinDigits,
  fixZWNJ,
  normalizeForSearch,
  getDirection,
  detectBidiOverride,
  sanitizeBidi,
  numberToWords,
  formatMoney,
  fixKeyboardLayout,
} from "./index.js";
import { VERSION } from "./version.js";

const LANGUAGES = ["arabic", "persian", "hebrew", "urdu", "dari", "pashto", "kurdish", "sindhi"] as const;

// ─── Server Factory ───────────────────────────────────────────────────────────

export function createServer(): McpServer {
  const server = new McpServer({
    name: "rtl-text-tools",
    version: VERSION,
  });

  // ── 1. Main comprehensive fixer ────────────────────────────────────────────
  server.registerTool(
    "fix_rtl_text",
    {
      title: "Fix RTL Text",
      description:
        "Applies comprehensive RTL text fixes (digits, punctuation, brackets, ellipsis). " +
        "Supports Arabic, Persian, Hebrew, Urdu, Dari, Pashto, Kurdish (Sorani), and Sindhi. " +
        "Returns the original string unchanged if it contains no RTL characters.",
      inputSchema: z.object({
        text: z.string().describe("The text to normalize."),
        lang: z
          .enum(LANGUAGES)
          .optional()
          .describe("Language context (default: 'persian')."),
        convertDigits: z
          .boolean()
          .optional()
          .describe("Convert Latin digits to native numerals (default: true)."),
        convertPunctuation: z
          .boolean()
          .optional()
          .describe("Convert LTR punctuation to RTL equivalents (default: true)."),
        fixEllipsis: z
          .boolean()
          .optional()
          .describe("Move trailing ellipsis to the start (default: true)."),
        addBidiMarkers: z
          .boolean()
          .optional()
          .describe("Wrap result with Unicode bidi markers (default: false)."),
        fixBrackets: z
          .boolean()
          .optional()
          .describe("Fix reversed parentheses (default: true)."),
        bidiMarkerStyle: z
          .enum(["embed", "isolate"])
          .optional()
          .describe("With addBidiMarkers: 'embed' (RLE/PDF, default) or 'isolate' (RLI/PDI)."),
        // Arabic-specific
        normalizeArabicAlef: z.boolean().optional(),
        normalizeArabicYeh: z.boolean().optional(),
        expandHonorifics: z.boolean().optional(),
        toQuranicBrackets: z.boolean().optional(),
        // Persian-specific
        normalizePersianChars: z.boolean().optional(),
        fixPersianDecimal: z.boolean().optional(),
        normalizeTehMarbuta: z.boolean().optional(),
        removeDiacritics: z.boolean().optional(),
        fixZWNJ: z
          .boolean()
          .optional()
          .describe("Persian/Dari: fix half-spaces (ZWNJ), e.g. 'می روم' → 'می‌روم' (default: false)."),
        // Pashto / Kurdish / Sindhi
        normalizeLetters: z.boolean().optional(),
        // Hebrew-specific
        normalizeHebrewTypography: z.boolean().optional(),
      }),
      annotations: { readOnlyHint: true },
    },
    async (args) => {
      // Delegate directly to your library’s fixRTL.
      // TypeScript will accept this because the schema mirrors FixRTLOptions.
      const result = fixRTL(args.text, args as any);
      return { content: [{ type: "text", text: result }] };
    },
  );

  // ── 2. Detection ────────────────────────────────────────────────────────────
  server.registerTool(
    "detect_rtl",
    {
      title: "Detect RTL Text",
      description:
        "Returns 'true' if the text contains RTL characters (Arabic, Hebrew, Persian, etc.), otherwise 'false'.",
      inputSchema: z.object({
        text: z.string().describe("The text to check."),
      }),
      annotations: { readOnlyHint: true },
    },
    async ({ text }) => ({
      content: [{ type: "text", text: String(hasRTL(text)) }],
    }),
  );

  // ── 3. Punctuation ──────────────────────────────────────────────────────────
  server.registerTool(
    "convert_rtl_punctuation",
    {
      title: "Convert RTL Punctuation",
      description:
        "Converts LTR punctuation marks ( , ; ? ) to their RTL equivalents ( ، ؛ ؟ ) when RTL text is present. Skips Hebrew text.",
      inputSchema: z.object({
        text: z.string().describe("The text to convert."),
      }),
      annotations: { readOnlyHint: true },
    },
    async ({ text }) => ({
      content: [{ type: "text", text: convertPunctuation(text) }],
    }),
  );

  // ── 4. Ellipsis ─────────────────────────────────────────────────────────────
  server.registerTool(
    "move_ellipsis",
    {
      title: "Move Ellipsis",
      description:
        "Moves a trailing ellipsis ('...' or '…') to the start of RTL text.",
      inputSchema: z.object({
        text: z.string().describe("The text to fix."),
      }),
      annotations: { readOnlyHint: true },
    },
    async ({ text }) => ({
      content: [{ type: "text", text: moveEllipsis(text) }],
    }),
  );

  // ── 5. Bidi wrapping ────────────────────────────────────────────────────────
  server.registerTool(
    "wrap_rtl",
    {
      title: "Wrap RTL",
      description:
        "Wraps text with Unicode bidi control characters to force RTL rendering in plain-text contexts.",
      inputSchema: z.object({
        text: z.string().describe("The text to wrap."),
      }),
      annotations: { readOnlyHint: true },
    },
    async ({ text }) => ({
      content: [{ type: "text", text: wrapRTL(text) }],
    }),
  );

  server.registerTool(
    "wrap_ltr",
    {
      title: "Wrap LTR",
      description:
        "Wraps text with Unicode bidi control characters to force LTR rendering (useful for URLs inside RTL text).",
      inputSchema: z.object({
        text: z.string().describe("The text to wrap."),
      }),
      annotations: { readOnlyHint: true },
    },
    async ({ text }) => ({
      content: [{ type: "text", text: wrapLTR(text) }],
    }),
  );

  // ── 6. Digit conversion ─────────────────────────────────────────────────────
  server.registerTool(
    "to_arabic_digits",
    {
      title: "To Arabic-Indic Digits",
      description: "Converts Latin digits (0-9) to Arabic-Indic numerals (٠-٩).",
      inputSchema: z.object({ text: z.string() }),
      annotations: { readOnlyHint: true },
    },
    async ({ text }) => ({
      content: [{ type: "text", text: toArabicDigits(text) }],
    }),
  );

  server.registerTool(
    "to_persian_digits",
    {
      title: "To Persian Digits",
      description: "Converts Latin digits (0-9) to Extended Persian numerals (۰-۹).",
      inputSchema: z.object({ text: z.string() }),
      annotations: { readOnlyHint: true },
    },
    async ({ text }) => ({
      content: [{ type: "text", text: toPersianDigits(text) }],
    }),
  );

  // ── 7. Hebrew-specific ──────────────────────────────────────────────────────
  server.registerTool(
    "fix_hebrew_final_forms",
    {
      title: "Fix Hebrew Final Forms",
      description:
        "Corrects Hebrew final letter forms (Sofit) at word boundaries.",
      inputSchema: z.object({ text: z.string() }),
      annotations: { readOnlyHint: true },
    },
    async ({ text }) => ({
      content: [{ type: "text", text: fixHebrewFinalForms(text) }],
    }),
  );

  // ── 8. Arabic-specific ──────────────────────────────────────────────────────
  server.registerTool(
    "normalize_arabic_alef",
    {
      title: "Normalize Arabic Alef",
      description: "Normalizes all forms of Alef (آ, أ, إ, ٱ) to plain Alef (ا).",
      inputSchema: z.object({ text: z.string() }),
      annotations: { readOnlyHint: true },
    },
    async ({ text }) => ({
      content: [{ type: "text", text: normalizeArabicAlef(text) }],
    }),
  );

  server.registerTool(
    "normalize_arabic_yeh",
    {
      title: "Normalize Arabic Yeh",
      description: "Normalizes Alef Maqsura (ى) to standard Yeh (ي).",
      inputSchema: z.object({ text: z.string() }),
      annotations: { readOnlyHint: true },
    },
    async ({ text }) => ({
      content: [{ type: "text", text: normalizeArabicYeh(text) }],
    }),
  );

  server.registerTool(
    "expand_arabic_honorifics",
    {
      title: "Expand Arabic Honorifics",
      description:
        "Expands Unicode Islamic honorific ligatures (e.g. ﷺ) into full searchable Arabic text.",
      inputSchema: z.object({ text: z.string() }),
      annotations: { readOnlyHint: true },
    },
    async ({ text }) => ({
      content: [{ type: "text", text: expandArabicHonorifics(text) }],
    }),
  );

  server.registerTool(
    "to_quranic_brackets",
    {
      title: "To Quranic Brackets",
      description:
        "Converts standard parentheses ( ) to ornate Quranic brackets ﴿ ﴾.",
      inputSchema: z.object({ text: z.string() }),
      annotations: { readOnlyHint: true },
    },
    async ({ text }) => ({
      content: [{ type: "text", text: toQuranicBrackets(text) }],
    }),
  );

  // ── 9. Persian-specific ─────────────────────────────────────────────────────
  server.registerTool(
    "normalize_persian_chars",
    {
      title: "Normalize Persian Characters",
      description:
        "Converts Arabic Yeh/Kaf to Persian Yeh/Kaf for correct Iranian font rendering.",
      inputSchema: z.object({ text: z.string() }),
      annotations: { readOnlyHint: true },
    },
    async ({ text }) => ({
      content: [{ type: "text", text: normalizePersianChars(text) }],
    }),
  );

  server.registerTool(
    "normalize_teh_marbuta",
    {
      title: "Normalize Teh Marbuta",
      description:
        "Converts Arabic Teh Marbuta (ة) to Persian Heh (ه).",
      inputSchema: z.object({ text: z.string() }),
      annotations: { readOnlyHint: true },
    },
    async ({ text }) => ({
      content: [{ type: "text", text: normalizeTehMarbuta(text) }],
    }),
  );

  server.registerTool(
    "remove_persian_diacritics",
    {
      title: "Remove Persian Diacritics",
      description:
        "Strips Arabic diacritics (Harakat) from Persian text.",
      inputSchema: z.object({ text: z.string() }),
      annotations: { readOnlyHint: true },
    },
    async ({ text }) => ({
      content: [{ type: "text", text: removePersianDiacritics(text) }],
    }),
  );

  // ── 10. Urdu-specific ───────────────────────────────────────────────────────
  server.registerTool(
    "normalize_urdu_teh_marbuta",
    {
      title: "Normalize Urdu Teh Marbuta",
      description: "Converts Arabic Teh Marbuta (ة) to Urdu Heh (ہ).",
      inputSchema: z.object({ text: z.string() }),
      annotations: { readOnlyHint: true },
    },
    async ({ text }) => ({
      content: [{ type: "text", text: normalizeUrduTehMarbuta(text) }],
    }),
  );

  server.registerTool(
    "expand_urdu_honorifics",
    {
      title: "Expand Urdu Honorifics",
      description:
        "Expands Urdu-specific Islamic honorific ligatures into full text.",
      inputSchema: z.object({ text: z.string() }),
      annotations: { readOnlyHint: true },
    },
    async ({ text }) => ({
      content: [{ type: "text", text: expandUrduHonorifics(text) }],
    }),
  );

  server.registerTool(
    "remove_urdu_diacritics",
    {
      title: "Remove Urdu Diacritics",
      description:
        "Removes Arabic diacritics plus the Urdu Ghunna mark (٘) from text.",
      inputSchema: z.object({ text: z.string() }),
      annotations: { readOnlyHint: true },
    },
    async ({ text }) => ({
      content: [{ type: "text", text: removeUrduDiacritics(text) }],
    }),
  );

  // ── 11. v1.4 utilities ──────────────────────────────────────────────────────
  server.registerTool(
    "to_latin_digits",
    {
      title: "To Latin Digits",
      description:
        "Converts Persian (۰-۹) and Arabic-Indic (٠-٩) digits to Latin digits (0-9). " +
        "Set separators=true to also convert ٫ to '.' and ٬ to ','.",
      inputSchema: z.object({
        text: z.string(),
        separators: z.boolean().optional(),
      }),
      annotations: { readOnlyHint: true },
    },
    async ({ text, separators }) => ({
      content: [{ type: "text", text: toLatinDigits(text, { separators }) }],
    }),
  );

  server.registerTool(
    "fix_zwnj",
    {
      title: "Fix Persian Half-Spaces (ZWNJ)",
      description:
        "Fixes Persian half-spaces (نیم‌فاصله): 'می روم' → 'می‌روم', 'کتاب ها' → 'کتاب‌ها', " +
        "'بزرگ تر' → 'بزرگ‌تر', and removes redundant/duplicate ZWNJs. Conservative rules.",
      inputSchema: z.object({ text: z.string() }),
      annotations: { readOnlyHint: true },
    },
    async ({ text }) => ({
      content: [{ type: "text", text: fixZWNJ(text) }],
    }),
  );

  server.registerTool(
    "normalize_for_search",
    {
      title: "Normalize For Search",
      description:
        "Normalizes Persian/Arabic text for search and comparison: unifies ي/ی and ك/ک, Alef variants, " +
        "removes harakat, tatweel, ZWNJ and bidi marks, converts digits to Latin and collapses spaces.",
      inputSchema: z.object({
        text: z.string(),
        letters: z.enum(["persian", "arabic"]).optional().describe("Target Yeh/Kaf forms (default: persian)."),
        tehMarbuta: z.boolean().optional().describe("Also unify ة with ه (default: false)."),
      }),
      annotations: { readOnlyHint: true },
    },
    async ({ text, letters, tehMarbuta }) => ({
      content: [{ type: "text", text: normalizeForSearch(text, { letters, tehMarbuta }) }],
    }),
  );

  server.registerTool(
    "get_direction",
    {
      title: "Get Text Direction",
      description:
        "Returns 'rtl', 'ltr', 'mixed' (ratio strategy only) or 'neutral' (no strong letters). " +
        "Strategy 'first-strong' (default) matches HTML dir=auto.",
      inputSchema: z.object({
        text: z.string(),
        strategy: z.enum(["first-strong", "ratio"]).optional(),
      }),
      annotations: { readOnlyHint: true },
    },
    async ({ text, strategy }) => ({
      content: [{ type: "text", text: getDirection(text, { strategy }) }],
    }),
  );

  server.registerTool(
    "detect_bidi_override",
    {
      title: "Detect Bidi Override (Trojan Source)",
      description:
        "Finds invisible bidi embedding/override/isolate characters that can visually reorder text " +
        "(Trojan Source, spoofed file names like 'photo<U+202E>gnp.exe'). Returns a JSON array with positions.",
      inputSchema: z.object({
        text: z.string(),
        includeMarks: z.boolean().optional().describe("Also report LRM/RLM/ALM (default: false)."),
      }),
      annotations: { readOnlyHint: true },
    },
    async ({ text, includeMarks }) => ({
      content: [{ type: "text", text: JSON.stringify(detectBidiOverride(text, { includeMarks })) }],
    }),
  );

  server.registerTool(
    "sanitize_bidi",
    {
      title: "Sanitize Bidi Controls",
      description:
        "Removes (or escapes as <U+202E>) dangerous bidi embedding/override/isolate characters.",
      inputSchema: z.object({
        text: z.string(),
        mode: z.enum(["remove", "escape"]).optional(),
        includeMarks: z.boolean().optional(),
      }),
      annotations: { readOnlyHint: true },
    },
    async ({ text, mode, includeMarks }) => ({
      content: [{ type: "text", text: sanitizeBidi(text, { mode, includeMarks }) }],
    }),
  );

  server.registerTool(
    "number_to_words",
    {
      title: "Number To Words",
      description:
        "Converts an integer (string of digits, may be negative) to words in Persian ('fa'), Dari ('dari') or Arabic ('ar').",
      inputSchema: z.object({
        number: z.string().regex(/^-?\d+$/).describe("Integer as a digit string, e.g. '1250' or '-3'."),
        lang: z.enum(["fa", "dari", "ar"]).optional(),
      }),
      annotations: { readOnlyHint: true },
    },
    async ({ number, lang }) => ({
      content: [{ type: "text", text: numberToWords(number, { lang }) }],
    }),
  );

  server.registerTool(
    "format_money",
    {
      title: "Format Money",
      description:
        "Formats an amount with thousands separators and a Persian currency label, e.g. 1250 AFN → '۱٬۲۵۰ افغانی'.",
      inputSchema: z.object({
        amount: z.number(),
        currency: z.enum(["AFN", "IRR", "IRT", "USD", "EUR", "GBP", "AED", "SAR", "IQD", "EGP", "KWD", "QAR", "OMR", "JOD", "BHD", "PKR", "TRY"]).optional(),
        digits: z.enum(["persian", "arabic", "latin"]).optional(),
      }),
      annotations: { readOnlyHint: true },
    },
    async ({ amount, currency, digits }) => ({
      content: [{ type: "text", text: formatMoney(amount, { currency, digits }) }],
    }),
  );

  server.registerTool(
    "fix_keyboard_layout",
    {
      title: "Fix Keyboard Layout",
      description:
        "Fixes text typed with the wrong keyboard layout (standard Persian ISIRI 9147): " +
        "from 'en' to 'fa' turns 'sghl' into 'سلام'; from 'fa' to 'en' does the reverse.",
      inputSchema: z.object({
        text: z.string(),
        from: z.enum(["en", "fa"]).optional().describe("Layout that was active (default: 'en')."),
      }),
      annotations: { readOnlyHint: true },
    },
    async ({ text, from }) => ({
      content: [{ type: "text", text: fixKeyboardLayout(text, { from }) }],
    }),
  );

  return server;
}
