// ─── Grapheme-safe String Utilities ──────────────────────────────────────────

import {toLatinDigits} from "./digits.js";
import {stripBidiMarks} from "./bidi.js";

/**
 * Characters that never start a grapheme cluster on their own (used by the
 * fallback segmenter when `Intl.Segmenter` is unavailable): combining marks of
 * Latin, Hebrew and Arabic, ZWNJ/ZWJ, variation selectors and combining
 * symbols. Emoji skin-tone modifiers are handled separately.
 */
var EXTEND_REGEX = /[\u0300-\u036F\u0483-\u0489\u0591-\u05BD\u05BF\u05C1\u05C2\u05C4\u05C5\u05C7\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06DC\u06DF-\u06E4\u06E7\u06E8\u06EA-\u06ED\u200C\u200D\u20D0-\u20FF\uFE00-\uFE0F\uFE20-\uFE2F]/;

function fallbackGraphemes(text: string): string[] {
    var out: string[] = [];
    var i = 0;
    while (i < text.length) {
        var code = text.charCodeAt(i);
        var ch = text.charAt(i);
        // Keep surrogate pairs together
        if (code >= 0xD800 && code <= 0xDBFF && i + 1 < text.length) {
            var low = text.charCodeAt(i + 1);
            if (low >= 0xDC00 && low <= 0xDFFF) ch = text.slice(i, i + 2);
        }
        var prev = out.length ? out[out.length - 1] : "";
        var isModifier = ch.length === 2 && ch.charCodeAt(0) === 0xD83C && ch.charCodeAt(1) >= 0xDFFB && ch.charCodeAt(1) <= 0xDFFF;
        var afterZwj = prev.length > 0 && prev.charAt(prev.length - 1) === "\u200D";
        var isCrLf = ch === "\n" && prev === "\r";
        if (prev && (EXTEND_REGEX.test(ch) || isModifier || afterZwj || isCrLf)) {
            out[out.length - 1] = prev + ch;
        } else {
            out.push(ch);
        }
        i += ch.length;
    }
    return out;
}

/**
 * Splits text into user-perceived characters (grapheme clusters), so that
 * emoji, flags, letters with harakat or ZWNJ are never cut in half.
 *
 * Uses `Intl.Segmenter` when available (all modern browsers and Node 16+),
 * otherwise a lightweight fallback that keeps surrogate pairs, combining
 * marks, ZWJ emoji sequences and skin-tone modifiers together.
 *
 * @param text      - The text to split
 * @param useIntl   - Set to `false` to force the fallback implementation
 * @returns Array of grapheme clusters
 *
 * @example
 * splitGraphemes("سلامِ 👍🏽") // ["س", "ل", "ا", "مِ", " ", "👍🏽"]
 */
export function splitGraphemes(text: string, useIntl?: boolean): string[] {
    if (!text) return [];
    var Segmenter = typeof Intl !== "undefined" ? (Intl as any).Segmenter : undefined;
    if (useIntl !== false && typeof Segmenter === "function") {
        var result: string[] = [];
        var iterator = new Segmenter(undefined, {granularity: "grapheme"}).segment(text)[Symbol.iterator]();
        for (var step = iterator.next(); !step.done; step = iterator.next()) {
            result.push(step.value.segment);
        }
        return result;
    }
    return fallbackGraphemes(text);
}

// ─── truncate ────────────────────────────────────────────────────────────────

/** Options for {@link truncate}. */
export interface TruncateOptions {
    /** Appended when the text is shortened. @default "…" */
    ellipsis?: string;
    /**
     * Cut at the last whitespace so words are not broken. When the first word
     * alone is longer than the limit, cuts at the last half-space (ZWNJ)
     * inside it, or else between two grapheme clusters.
     * @default true
     */
    wordBoundary?: boolean;
    /** Set to `false` to force the non-`Intl.Segmenter` fallback (mainly for tests). */
    useIntl?: boolean;
}

/**
 * Shortens text to at most `max` user-perceived characters **including** the
 * ellipsis, without breaking words (by default) or grapheme clusters (never),
 * so emoji, letters with harakat and ZWNJ sequences stay intact.
 *
 * The ellipsis is appended at the logical end of the string, which renders on
 * the left in RTL paragraphs — the correct position for Persian/Arabic UI.
 *
 * @param text    - Text to shorten
 * @param max     - Maximum length in grapheme clusters (including the ellipsis)
 * @param options - See {@link TruncateOptions}
 * @returns The original text when it already fits, otherwise the shortened text
 *
 * @example
 * truncate("این یک متن طولانی است", 12)               // "این یک متن…"
 * truncate("Hello wonderful world", 12)                 // "Hello…"
 * truncate("Supercalifragilistic", 8)                   // "Superca…"
 * truncate("سلام دنیا", 7, { ellipsis: "..." })         // "سلام..."
 */
export function truncate(text: string, max: number, options?: TruncateOptions): string {
    if (!text) return text;
    var opts = options || {};
    var ellipsis = typeof opts.ellipsis === "string" ? opts.ellipsis : "\u2026";
    var g = splitGraphemes(text, opts.useIntl);
    var limit = Math.max(0, Math.floor(max));
    if (g.length <= limit) return text;

    var ell = splitGraphemes(ellipsis, opts.useIntl);
    var budget = limit - ell.length;
    if (budget <= 0) return ell.slice(0, limit).join("");

    var end = budget;
    if (opts.wordBoundary !== false && !/^\s/.test(g[budget])) {
        var found = false;
        for (var i = budget - 1; i > 0; i--) {
            if (/^\s/.test(g[i])) {
                end = i;
                found = true;
                break;
            }
        }
        // No space: prefer a half-space (ZWNJ) boundary, e.g. «کتاب‌|ها»
        if (!found) {
            for (var j = budget - 1; j > 0; j--) {
                if (g[j - 1].slice(-1) === "\u200C") {
                    end = j;
                    break;
                }
            }
        }
    }
    var cut = g.slice(0, end).join("");
    // Drop trailing spaces, half-spaces and separators before the ellipsis
    cut = cut.replace(/[\s\u200C,،;؛:\-\u2013\u2014]+$/, "");
    return cut + ellipsis;
}

// ─── slugify ─────────────────────────────────────────────────────────────────

/** Options for {@link slugify}. */
export interface SlugifyOptions {
    /** Separator between words. @default "-" */
    separator?: string;
    /** Lower-case Latin letters. @default true */
    lowercase?: boolean;
    /** Maximum length in characters (cut at a separator when possible). */
    maxLength?: number;
}

var UNICODE_NON_WORD: RegExp | null = null;
try {
    UNICODE_NON_WORD = new RegExp("[^\\p{L}\\p{M}\\p{N}]+", "gu");
} catch (e) {
    UNICODE_NON_WORD = null;
}
var FALLBACK_NON_WORD = /[^a-zA-Z0-9\u00C0-\u00D6\u00D8-\u00F6\u00F8-\u024F\u0370-\u03FF\u0400-\u04FF\u05D0-\u05EA\u0620-\u064A\u066E\u066F\u0671-\u06D3\u06D5\u06EE\u06EF\u06FA-\u06FC\u06FF\u0750-\u077F\u08A0-\u08C9]+/g;

/**
 * Creates a URL-friendly slug while **keeping Persian, Arabic, Hebrew (and any
 * other script's) letters** — unlike most slug libraries, which drop them.
 *
 * - Persian/Arabic-Indic digits → Latin digits
 * - Harakat, tatweel and bidi marks are removed; Latin accents are stripped (`é` → `e`)
 * - ZWNJ, whitespace and punctuation become the separator
 *
 * @param text    - Title or phrase
 * @param options - See {@link SlugifyOptions}
 * @returns The slug (may be an empty string)
 *
 * @example
 * slugify("سلام دنیا!")                 // "سلام-دنیا"
 * slugify("کتاب‌های من ۱۴۰۳")           // "کتاب-های-من-1403"
 * slugify("Café Déjà Vu", { separator: "_" }) // "cafe_deja_vu"
 */
export function slugify(text: string, options?: SlugifyOptions): string {
    if (!text) return text;
    var opts = options || {};
    var sep = typeof opts.separator === "string" ? opts.separator : "-";
    var s = text;
    if (typeof s.normalize === "function") {
        // Strip Latin accents only; NFC re-composes Arabic letters such as «آ»
        s = s.normalize("NFKD").replace(/[\u0300-\u036F]/g, "").normalize("NFC");
    }
    s = toLatinDigits(stripBidiMarks(s));
    s = s.replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, "");
    if (opts.lowercase !== false) s = s.toLowerCase();
    s = s.replace(UNICODE_NON_WORD || FALLBACK_NON_WORD, " ");
    s = s.replace(/^\s+|\s+$/g, "").split(/\s+/).join(sep);

    if (typeof opts.maxLength === "number" && s.length > opts.maxLength) {
        var cut = s.slice(0, Math.max(0, opts.maxLength));
        var lastSep = sep ? cut.lastIndexOf(sep) : -1;
        if (lastSep > 0 && s.slice(opts.maxLength, opts.maxLength + sep.length) !== sep) cut = cut.slice(0, lastSep);
        s = cut;
    }
    while (sep && s.slice(-sep.length) === sep) s = s.slice(0, -sep.length);
    return s;
}

// ─── Persian collation ───────────────────────────────────────────────────────

/** The 32 letters of the Persian alphabet in dictionary order (آ sorts before ا). */
var PERSIAN_ALPHABET = "آابپتثجچحخدذرزژسشصضطظعغفقکگلمنوهی";

var LETTER_EQUIVALENTS: Record<string, string> = {
    "\u064A": "ی", "\u0649": "ی", "\u0626": "ی", // ي ى ئ
    "\u0643": "ک", // ك
    "\u0629": "ه", "\u06C0": "ه", // ة ۀ
    "\u0623": "ا", "\u0625": "ا", "\u0671": "ا", // أ إ ٱ
    "\u0624": "و", // ؤ
};

function rankOf(ch: string): number {
    if (/\s/.test(ch)) return 1;
    var digit = "0123456789".indexOf(ch);
    if (digit !== -1) return 10 + digit;
    var base = LETTER_EQUIVALENTS[ch] || ch;
    var idx = PERSIAN_ALPHABET.indexOf(base);
    if (idx !== -1) return 100 + idx;
    return 1000 + ch.toLowerCase().charCodeAt(0);
}

function fallbackKey(text: string): string {
    // Ignore harakat, tatweel, ZWNJ/ZWJ and bidi marks; unify digits
    return toLatinDigits(stripBidiMarks(text)).replace(/[\u064B-\u065F\u0670\u0640\u200C\u200D]/g, "");
}

function fallbackCompare(a: string, b: string): number {
    var ka = fallbackKey(a);
    var kb = fallbackKey(b);
    var n = Math.min(ka.length, kb.length);
    for (var i = 0; i < n; i++) {
        var d = rankOf(ka.charAt(i)) - rankOf(kb.charAt(i));
        if (d !== 0) return d < 0 ? -1 : 1;
    }
    if (ka.length !== kb.length) return ka.length < kb.length ? -1 : 1;
    // Deterministic tie-break (e.g. ي vs ی)
    return a < b ? -1 : a > b ? 1 : 0;
}

var cachedCollator: { compare(a: string, b: string): number } | null | undefined;

function getPersianCollator(): { compare(a: string, b: string): number } | null {
    if (cachedCollator !== undefined) return cachedCollator;
    cachedCollator = null;
    try {
        if (typeof Intl !== "undefined" && typeof Intl.Collator === "function") {
            var collator = new Intl.Collator("fa");
            if (/^fa\b/.test(collator.resolvedOptions().locale)) cachedCollator = collator;
        }
    } catch (e) {
        cachedCollator = null;
    }
    return cachedCollator;
}

/** Options for {@link compareFa} and {@link sortFa}. */
export interface CompareFaOptions {
    /**
     * Use `Intl.Collator("fa")` when the runtime supports Persian collation.
     * Set to `false` to always use the built-in Persian alphabet order.
     * @default true
     */
    useIntl?: boolean;
}

/**
 * Compares two strings in **Persian alphabetical order**, suitable for
 * `Array.prototype.sort`. Unlike the default `sort()` (UTF-16 code units),
 * «پ چ ژ گ» are placed correctly (after «ب ج ز ک»), Arabic «ي ك» sort as
 * Persian «ی ک», harakat/ZWNJ are ignored and Persian/Arabic digits sort like
 * Latin ones. Persian words sort before Latin ones.
 *
 * Uses `Intl.Collator("fa")` when available (full-ICU browsers and Node),
 * otherwise a built-in Persian alphabet table.
 *
 * @returns A negative number, zero, or a positive number
 *
 * @example
 * ["گل", "کتاب", "پدر", "بابا"].sort(compareFa) // ["بابا", "پدر", "کتاب", "گل"]
 */
export function compareFa(a: string, b: string, options?: CompareFaOptions): number {
    var sa = a == null ? "" : String(a);
    var sb = b == null ? "" : String(b);
    if (!options || options.useIntl !== false) {
        var collator = getPersianCollator();
        if (collator) return collator.compare(sa, sb);
    }
    return fallbackCompare(sa, sb);
}

/** Options for {@link sortFa}. */
export interface SortFaOptions<T> extends CompareFaOptions {
    /** Extracts the string to sort by (for arrays of objects). */
    key?: (item: T) => string;
    /** Sort Z→A instead of A→Z. @default false */
    descending?: boolean;
}

/**
 * Returns a **new** array sorted in Persian alphabetical order (the input is
 * not mutated). See {@link compareFa}.
 *
 * @example
 * sortFa(["ژاله", "زرد", "گل", "کتاب"])                 // ["زرد", "ژاله", "کتاب", "گل"]
 * sortFa(users, { key: (u) => u.name, descending: true })
 */
export function sortFa<T = string>(items: readonly T[], options?: SortFaOptions<T>): T[] {
    if (!items) return [];
    var key = options && options.key ? options.key : function (x: T) { return x as unknown as string; };
    var dir = options && options.descending ? -1 : 1;
    var copy = items.slice();
    copy.sort(function (x, y) {
        return dir * compareFa(key(x), key(y), options);
    });
    return copy;
}
