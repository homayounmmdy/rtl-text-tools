/**
 * rtl-text-tools — RTL text utilities for Arabic, Hebrew, Persian, Urdu,
 * Dari, Pashto, Kurdish, Sindhi and other right-to-left scripts.
 *
 * Works in all modern browsers and Node.js. Every export is a pure function,
 * so bundlers can tree-shake whatever you do not import.
 */
import {
    expandArabicHonorifics,
    fixBracketsArabic,
    normalizeArabicAlef,
    normalizeArabicYeh,
    toArabicDigits, toQuranicBrackets
} from "./languages/arabic.js";
import {
    convertPunctuation,
    fixBrackets,
    hasRTL,
    moveEllipsis,
    wrapRTL,
} from "./general.js";
import {
    normalizePersianChars,
    normalizeTehMarbuta,
    removePersianDiacritics,
    toPersianDecimal,
    toPersianDigits
} from "./languages/persian.js";
import {fixHebrewFinalForms, normalizeHebrewQuotes, normalizeMaqaf} from "./languages/hebrew.js";
import type {FixRTLOptions, InternalFixRTLOptions} from "./types/FixRTLOptions.js";
import {expandUrduHonorifics, normalizeUrduTehMarbuta, removeUrduDiacritics} from "./languages/urdu.js";
import {normalizeKurdishChars, normalizePashtoChars} from "./languages/minor-languages.js";
import {fixZWNJ} from "./languages/zwnj.js";

// ─── Main API ────────────────────────────────────────────────────────────────

export type Language =
    | "arabic"
    | "persian"
    | "hebrew"
    | "urdu"
    | "dari"
    | "pashto"
    | "kurdish"
    | "sindhi";

/**
 * Applies all RTL text fixes at once — the main entry point.
 *
 * Fixes applied (all enabled by default):
 * 1. Digit conversion (Latin → Arabic-Indic or Persian-Indic)
 * 2. Punctuation conversion (LTR → RTL equivalents)
 * 3. Ellipsis repositioning (end → start)
 *
 * Optionally wraps the result in Unicode bidi markers for plain-text contexts.
 *
 * Returns the original string unchanged if it contains no RTL characters.
 *
 * @param text    - The text to fix
 * @param options - Configuration object, or a language string for shorthand
 *
 * @example
 * fixRTL("مرحبا, رقم 123...")
 * // "...مرحبا، رقم ۱۲۳"  (Persian digits, RTL punctuation, ellipsis moved)
 *
 * fixRTL("مرحبا, رقم 123...", { lang: "arabic" })
 * // "...مرحبا، رقم ١٢٣"  (Arabic-Indic digits)
 *
 * fixRTL("Hello, world!")
 * // "Hello, world!"  (no RTL characters → unchanged)
 *
 * fixRTL("שלום 123", { lang: "hebrew" })
 * // "שלום 123"  (Hebrew keeps standard Latin digits)
 *
 * fixRTL("مرحبا", { addBidiMarkers: true })
 * // "\u200F\u202Bمرحبا\u202C"  (wrapped for plain-text bidi)
 */
export function fixRTL(
    text: string,
    options?: FixRTLOptions | Language,
): string {
    if (typeof text !== "string" || !text) return text;

    // STRICT ENFORCEMENT: Return unchanged if there are no RTL characters
    if (!hasRTL(text)) return text;

    // Support legacy string shorthand: fixRTL(text, "arabic")
    var rawOpts = typeof options === "string" ? {lang: options} : options || {};

    // Cast to internal type for easy property access inside the function
    var opts = rawOpts as InternalFixRTLOptions;

    var lang = opts.lang !== undefined ? opts.lang : "persian";
    var doDigits = opts.convertDigits !== undefined ? opts.convertDigits : true;
    var doPunctuation =
        opts.convertPunctuation !== undefined ? opts.convertPunctuation : true;
    var doEllipsis = opts.fixEllipsis !== undefined ? opts.fixEllipsis : true;
    var doBidiMarkers =
        opts.addBidiMarkers !== undefined ? opts.addBidiMarkers : false;
    var bidiIsolate = opts.bidiMarkerStyle === "isolate";
    var doFixBrackets = opts.fixBrackets !== undefined ? opts.fixBrackets : true;

    // Arabic specific flags
    var doArabicAlef = opts.normalizeArabicAlef !== undefined ? opts.normalizeArabicAlef : false;
    var doArabicYeh = opts.normalizeArabicYeh !== undefined ? opts.normalizeArabicYeh : false;
    var doHonorifics = opts.expandHonorifics !== undefined ? opts.expandHonorifics : false;
    var doQuranic = opts.toQuranicBrackets !== undefined ? opts.toQuranicBrackets : false;

    // Persian specific flags
    var doPersianChars = opts.normalizePersianChars !== undefined ? opts.normalizePersianChars : true;
    var doPersianDecimal = opts.fixPersianDecimal !== undefined ? opts.fixPersianDecimal : false;
    var doTehMarbuta = opts.normalizeTehMarbuta !== undefined ? opts.normalizeTehMarbuta : true;
    var doDiacritics = opts.removeDiacritics !== undefined ? opts.removeDiacritics : false;
    var doZWNJ = opts.fixZWNJ !== undefined ? opts.fixZWNJ : false;

    // Pashto / Kurdish / Sindhi flags
    var doMinorLetters = opts.normalizeLetters !== undefined ? opts.normalizeLetters : true;

    // Languages that write numbers with Extended (Persian) digits ۰-۹
    var usesPersianDigits = lang === "persian" || lang === "dari" || lang === "pashto" || lang === "sindhi";

    // Urdu specific flags
    var doUrduTehMarbuta = opts.normalizeTehMarbuta !== undefined ? opts.normalizeTehMarbuta : true;
    var doUrduHonorifics = opts.expandHonorifics !== undefined ? opts.expandHonorifics : false;
    var doUrduDiacritics = opts.removeDiacritics !== undefined ? opts.removeDiacritics : false;


    // Hebrew specific flags
    var doHebrewTypography = opts.normalizeHebrewTypography !== undefined ? opts.normalizeHebrewTypography : false;

    var result = text;

    // ─── General Fixes ─────────────────────────────────────────────────────────
    if (doDigits) {
        if (lang === "arabic" || lang === "kurdish") {
            result = toArabicDigits(result);
        } else if (usesPersianDigits) {
            result = toPersianDigits(result);
        }
    }

    if (doPunctuation && lang !== "hebrew") {
        result = convertPunctuation(result);
    }

    if (doFixBrackets) {
        result =
            lang === "arabic" ? fixBracketsArabic(result) : fixBrackets(result);
    }
    if (doEllipsis) {
        result = moveEllipsis(result);
    }

    // ─── Arabic Specific Fixes ─────────────────────────────────────────────────

    if (lang === "arabic") {
        if (doArabicAlef) result = normalizeArabicAlef(result);
        if (doArabicYeh) result = normalizeArabicYeh(result);
        if (doHonorifics) result = expandArabicHonorifics(result);
        if (doQuranic) result = toQuranicBrackets(result);
    }

    // ─── Persian & Dari Specific Fixes ─────────────────────────────────────────
    if (lang === "persian" || lang === "dari") {
        if (doPersianChars) result = normalizePersianChars(result);
        if (doPersianDecimal) result = toPersianDecimal(result);
        if (doTehMarbuta) result = normalizeTehMarbuta(result);
        if (doDiacritics) result = removePersianDiacritics(result);
        if (doZWNJ) result = fixZWNJ(result);
    }

    // ─── Pashto, Kurdish (Sorani) & Sindhi Fixes ───────────────────────────────
    if (lang === "pashto" || lang === "kurdish" || lang === "sindhi") {
        if (doMinorLetters) {
            if (lang === "kurdish") result = normalizeKurdishChars(result);
            else if (lang === "pashto") result = normalizePashtoChars(result);
            // Sindhi: no safe letter normalization (ي and ک/ڪ are distinct letters)
        }
        if (doDiacritics) result = removePersianDiacritics(result);
    }

    // ─── Urdu Specific Fixes ───────────────────────────────────────────────────
    if (lang === "urdu") {
        // Urdu uses Persian digits (۰-۹)
        if (doDigits) result = toPersianDigits(result);

        // Urdu uses Arabic punctuation (، ؛ ؟)
        if (doPunctuation) result = convertPunctuation(result);

        if (doUrduDiacritics) result = removeUrduDiacritics(result);
        if (doUrduTehMarbuta) result = normalizeUrduTehMarbuta(result);
        if (doUrduHonorifics) result = expandUrduHonorifics(result);
    }

    // ─── Hebrew Specific Fixes ─────────────────────────────────────────────────
    if (lang === "hebrew") {
        result = fixHebrewFinalForms(result);

        if (doHebrewTypography) {
            result = normalizeMaqaf(result);
            result = normalizeHebrewQuotes(result);
        }
    }

    // ─── Bidi Markers ──────────────────────────────────────────────────────────
    if (doBidiMarkers) {
        result = wrapRTL(result, {isolate: bidiIsolate});
    }

    return result;
}

// ─── Re-exports ──────────────────────────────────────────────────────────────

export {
    fixBracketsArabic,
    toArabicDigits,
    normalizeArabicAlef,
    normalizeArabicYeh,
    expandArabicHonorifics,
    toQuranicBrackets
} from "./languages/arabic.js";
export {getLTRStyles, getRTLStyles, setDirAttribute} from "./languages/css.js";
export {
    BIDI,
    convertPunctuation,
    fixBrackets,
    hasRTL,
    moveEllipsis,
    wrapLTR,
    wrapRTL,
} from "./general.js";
export type {WrapOptions} from "./general.js";
export {hasHebrew, fixHebrewFinalForms, normalizeMaqaf, normalizeHebrewQuotes} from "./languages/hebrew.js";
export {hasUrdu, normalizeUrduTehMarbuta, expandUrduHonorifics, removeUrduDiacritics} from "./languages/urdu.js";
export {
    toPersianDigits, normalizePersianChars, toPersianDecimal, normalizeTehMarbuta, removePersianDiacritics
} from "./languages/persian.js";
export {
    hasKurdish,
    hasPashto,
    hasSindhi,
    hasUyghur,
    hasPunjabi,
    detectMinorLanguage,
    normalizeKurdishChars,
    normalizePashtoChars,
} from './languages/minor-languages.js';
export type {MinorLanguage} from './languages/minor-languages.js';
export type {FixRTLOptions} from "./types/FixRTLOptions.js";

// ─── v1.4 additions ──────────────────────────────────────────────────────────

export {toLatinDigits} from "./digits.js";
export type {ToLatinDigitsOptions} from "./digits.js";
export {fixZWNJ, ZWNJ} from "./languages/zwnj.js";
export type {FixZWNJOptions} from "./languages/zwnj.js";
export {
    getDirection,
    isolate,
    isolateRTL,
    isolateLTR,
    stripBidiMarks,
    detectBidiOverride,
    hasBidiOverride,
    sanitizeBidi,
} from "./bidi.js";
export type {
    TextDirection,
    GetDirectionOptions,
    IsolateDirection,
    BidiControlKind,
    BidiControlFinding,
    DetectBidiOverrideOptions,
    SanitizeBidiOptions,
} from "./bidi.js";
export {normalizeForSearch} from "./normalize.js";
export type {NormalizeForSearchOptions} from "./normalize.js";
export {numberToWords, formatMoney} from "./numbers.js";
export type {NumberWordsLanguage, NumberToWordsOptions, MoneyCurrency, FormatMoneyOptions} from "./numbers.js";
export {fixKeyboardLayout} from "./keyboard.js";
export type {FixKeyboardLayoutOptions} from "./keyboard.js";
export {truncate, slugify, compareFa, sortFa, splitGraphemes} from "./strings.js";
export type {TruncateOptions, SlugifyOptions, CompareFaOptions, SortFaOptions} from "./strings.js";
export {VERSION} from "./version.js";

export default fixRTL;
