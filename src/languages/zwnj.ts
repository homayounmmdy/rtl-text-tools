// ─── Persian ZWNJ (نیم‌فاصله / half-space) Fixer ─────────────────────────────

/** U+200C ZERO WIDTH NON-JOINER — the Persian "half-space" (نیم‌فاصله). */
export var ZWNJ = "\u200C";

/** Arabic-script letters (no digits, no punctuation). */
var L = "\u0621-\u063A\u0641-\u064A\u066E\u066F\u0671-\u06D3\u06D5\u06EE\u06EF\u06FA-\u06FC";
/** Arabic-script combining marks (harakat, superscript alef, Quranic marks). */
var M = "\u064B-\u065F\u0670\u06D6-\u06DC\u06DF-\u06E4\u06E7\u06E8\u06EA-\u06ED";
/** Word characters = letters + marks. */
var W = L + M;
/** Horizontal whitespace that people type instead of a half-space. */
var SP = "[ \\t\\u00A0]+";
/** Yeh may be typed as Persian (ی) or Arabic (ي). */
var Y = "[\u06CC\u064A]";

/**
 * Function words that are never joined to a following/preceding affix, to
 * avoid false positives such as «نمی از باران» or «در ها» (in / door).
 */
var STOPWORDS = [
    "از", "به", "با", "در", "که", "را", "تا", "هم", "این", "آن", "یا", "اگر",
    "برای", "بر", "چه", "چون", "نیز", "است", "هست", "بود", "نه", "ها",
];

function isStopword(word: string): boolean {
    var w = word.replace(/\u064A/g, "\u06CC");
    for (var i = 0; i < STOPWORDS.length; i++) {
        if (STOPWORDS[i] === w) return true;
    }
    return false;
}

/** Options for {@link fixZWNJ}. Every rule is enabled by default. */
export interface FixZWNJOptions {
    /**
     * Remove redundant ZWNJs: collapse repeated ZWNJs into one, and delete
     * ZWNJs at the start/end of the text or next to whitespace, digits or
     * punctuation. ZWNJs between two letters are never removed.
     * @default true
     */
    cleanup?: boolean;
    /**
     * Join the verb prefixes «می» and «نمی» to the following word:
     * «می روم» → «می‌روم», «نمی دانم» → «نمی‌دانم».
     * @default true
     */
    prefixes?: boolean;
    /**
     * Join the plural suffixes «ها», «های», «هایی» and «های» + possessive
     * (هایم، هایت، هایش، هایمان، هایتان، هایشان) to the preceding word:
     * «کتاب ها» → «کتاب‌ها».
     * @default true
     */
    plurals?: boolean;
    /**
     * Join the comparative/superlative suffixes «تر» and «ترین»:
     * «بزرگ تر» → «بزرگ‌تر», «بزرگ ترین» → «بزرگ‌ترین».
     * @default true
     */
    comparatives?: boolean;
}

/**
 * Fixes Persian half-spaces (ZWNJ, U+200C, «نیم‌فاصله»).
 *
 * The rules are deliberately **conservative** — they only act on a space
 * (or a misplaced ZWNJ) and only in unambiguous contexts:
 *
 * 1. **cleanup** — `"\u200C\u200C"` → one ZWNJ; ZWNJs at the edges of the text,
 *    or next to a space, digit or punctuation mark are removed. A ZWNJ between
 *    two letters (of any script) is always kept.
 * 2. **prefixes** — a standalone «می»/«نمی» followed by a space and a word of
 *    two or more letters is joined: «می روم» → «می‌روم». Not applied before
 *    function words (از، به، با، در، …), so «نمی از باران» is left alone.
 * 3. **plurals** — a standalone «ها/های/هایی/هایم/…/هایشان» after a word of
 *    two or more letters is joined: «کتاب های من» → «کتاب‌های من».
 * 4. **comparatives** — a standalone «تر/ترین» after a word of two or more
 *    letters is joined: «بزرگ ترین» → «بزرگ‌ترین».
 *
 * Rules 2–4 are skipped when the neighbouring word is a function word (except
 * «آن ها» / «این ها», which become «آن‌ها» / «این‌ها»), and
 * never join across line breaks. Words written without any separator
 * (e.g. «کتابها») are **not** split, because that cannot be done safely
 * without a dictionary. Known limitation: the rare noun «می» (wine) will be
 * joined to the following word.
 *
 * @param text    - Persian text
 * @param options - Toggle individual rules, see {@link FixZWNJOptions}
 * @returns Text with corrected half-spaces
 *
 * @example
 * fixZWNJ("می روم")            // "می‌روم"
 * fixZWNJ("کتاب های بزرگ تر") // "کتاب‌های بزرگ‌تر"
 * fixZWNJ("\u200Cسلام\u200C\u200C ")  // "سلام "
 */
export function fixZWNJ(text: string, options?: FixZWNJOptions): string {
    if (!text) return text;
    var opts = options || {};
    var result = text;

    if (opts.cleanup !== false) {
        // Collapse repeated ZWNJs
        result = result.replace(/\u200C{2,}/g, ZWNJ);
        // Remove ZWNJ that touches the edges, whitespace, digits or punctuation
        var NOISE = "\\s0-9\u06F0-\u06F9\u0660-\u0669.,;:!?\u060C\u061B\u061F\u06D4\u00AB\u00BB\"'()\\[\\]{}<>\\-\u2010-\u2015\u2026/\\\\";
        result = result
            .replace(new RegExp("^\u200C+|\u200C+$", "g"), "")
            .replace(new RegExp("\u200C+(?=[" + NOISE + "])", "g"), "")
            .replace(new RegExp("([" + NOISE + "])\u200C+", "g"), "$1");
    }

    if (opts.prefixes !== false) {
        var prefixRe = new RegExp("(^|[^" + W + "\u200C])(\u0646?\u0645" + Y + ")" + SP + "([" + L + "][" + W + "]+)", "g");
        result = result.replace(prefixRe, function (match, before, prefix, next) {
            if (isStopword(next)) return match;
            return before + prefix + ZWNJ + next;
        });
    }

    var suffixJoin = function (input: string, suffix: string, allow?: string[]): string {
        // The word may itself contain half-spaces (e.g. «کتاب‌خانه ها»).
        var re = new RegExp("(^|[^" + W + "\u200C])([" + W + "](?:[" + W + "\u200C]*[" + W + "])?)" + SP + "(" + suffix + ")(?=$|[^" + W + "\u200C])", "g");
        return input.replace(re, function (match, before, word, suf) {
            if (word.length < 2) return match;
            if (isStopword(word) && !(allow && allow.indexOf(word) !== -1)) return match;
            return before + word + ZWNJ + suf;
        });
    };

    if (opts.plurals !== false) {
        // ها، های، هایی، هایم، هایت، هایش، هایمان، هایتان، هایشان
        result = suffixJoin(result, "\u0647\u0627(?:" + Y + "(?:" + Y + "|\u0645\u0627\u0646|\u062A\u0627\u0646|\u0634\u0627\u0646|\u0645|\u062A|\u0634)?)?",
            // «آن‌ها» and «این‌ها» are standard pronouns
            ["\u0622\u0646", "\u0627\u06CC\u0646"]);
    }

    if (opts.comparatives !== false) {
        // تر، ترین
        result = suffixJoin(result, "\u062A\u0631(?:" + Y + "\u0646)?");
    }

    return result;
}
