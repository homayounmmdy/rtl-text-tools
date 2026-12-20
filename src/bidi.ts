// ─── Modern Bidi: Isolates, Stripping & Security ─────────────────────────────

/**
 * Every invisible Unicode character that influences bidirectional layout.
 *
 * - Marks:      LRM (U+200E), RLM (U+200F), ALM (U+061C)
 * - Embeddings: LRE (U+202A), RLE (U+202B)
 * - Overrides:  LRO (U+202D), RLO (U+202E)
 * - Pop:        PDF (U+202C)
 * - Isolates:   LRI (U+2066), RLI (U+2067), FSI (U+2068), PDI (U+2069)
 */
var BIDI_CONTROL_REGEX = /[\u061C\u200E\u200F\u202A-\u202E\u2066-\u2069]/g;

/**
 * The bidi characters that can reorder text (the "Trojan Source" set, CVE-2021-42574):
 * embeddings, overrides, isolates and their terminators. Marks (LRM/RLM/ALM)
 * are excluded because they cannot reorder a run of text on their own.
 */
var BIDI_REORDERING_REGEX = /[\u202A-\u202E\u2066-\u2069]/g;

/** How a bidi control character behaves. */
export type BidiControlKind = "mark" | "embedding" | "override" | "isolate" | "pop";

/** One bidi control character found by {@link detectBidiOverride}. */
export interface BidiControlFinding {
    /** UTF-16 index of the character in the input string. */
    index: number;
    /** 1-based line number of the character. */
    line: number;
    /** 1-based column (UTF-16 units) of the character on its line. */
    column: number;
    /** The character itself. */
    char: string;
    /** Code point in `U+XXXX` form, e.g. `"U+202E"`. */
    codePoint: string;
    /** Short Unicode abbreviation, e.g. `"RLO"`. */
    abbr: string;
    /** Full Unicode name, e.g. `"RIGHT-TO-LEFT OVERRIDE"`. */
    name: string;
    /** What the character does. */
    kind: BidiControlKind;
}

var BIDI_INFO: Record<string, { abbr: string; name: string; kind: BidiControlKind }> = {
    "\u061C": {abbr: "ALM", name: "ARABIC LETTER MARK", kind: "mark"},
    "\u200E": {abbr: "LRM", name: "LEFT-TO-RIGHT MARK", kind: "mark"},
    "\u200F": {abbr: "RLM", name: "RIGHT-TO-LEFT MARK", kind: "mark"},
    "\u202A": {abbr: "LRE", name: "LEFT-TO-RIGHT EMBEDDING", kind: "embedding"},
    "\u202B": {abbr: "RLE", name: "RIGHT-TO-LEFT EMBEDDING", kind: "embedding"},
    "\u202C": {abbr: "PDF", name: "POP DIRECTIONAL FORMATTING", kind: "pop"},
    "\u202D": {abbr: "LRO", name: "LEFT-TO-RIGHT OVERRIDE", kind: "override"},
    "\u202E": {abbr: "RLO", name: "RIGHT-TO-LEFT OVERRIDE", kind: "override"},
    "\u2066": {abbr: "LRI", name: "LEFT-TO-RIGHT ISOLATE", kind: "isolate"},
    "\u2067": {abbr: "RLI", name: "RIGHT-TO-LEFT ISOLATE", kind: "isolate"},
    "\u2068": {abbr: "FSI", name: "FIRST STRONG ISOLATE", kind: "isolate"},
    "\u2069": {abbr: "PDI", name: "POP DIRECTIONAL ISOLATE", kind: "pop"},
};

function toCodePoint(ch: string): string {
    var hex = ch.charCodeAt(0).toString(16).toUpperCase();
    while (hex.length < 4) hex = "0" + hex;
    return "U+" + hex;
}

/** Direction for {@link isolate}. `"auto"` uses FSI (first strong isolate). */
export type IsolateDirection = "rtl" | "ltr" | "auto";

/**
 * Wraps text in a Unicode **directional isolate** (RLI/LRI/FSI … PDI).
 *
 * Isolates are the modern replacement for embeddings (RLE/LRE … PDF): the
 * wrapped text gets its own direction *without* affecting the surrounding
 * text, which avoids the classic "numbers/punctuation jump to the wrong side"
 * bugs. Supported by all current browsers, Android, iOS/macOS and Windows.
 *
 * @param text - The text to isolate
 * @param dir  - `"rtl"` (RLI), `"ltr"` (LRI) or `"auto"` (FSI, default)
 * @returns The text wrapped in an isolate, or the input unchanged if empty
 *
 * @example
 * isolate("مرحبا", "rtl")        // "\u2067مرحبا\u2069"
 * isolate("user@example.com")   // "\u2068user@example.com\u2069"
 */
export function isolate(text: string, dir?: IsolateDirection): string {
    if (!text) return text;
    var open = dir === "rtl" ? "\u2067" : dir === "ltr" ? "\u2066" : "\u2068";
    return open + text + "\u2069";
}

/**
 * Wraps text in a right-to-left isolate (RLI … PDI). Shorthand for `isolate(text, "rtl")`.
 *
 * @example
 * isolateRTL("سلام") // "\u2067سلام\u2069"
 */
export function isolateRTL(text: string): string {
    return isolate(text, "rtl");
}

/**
 * Wraps text in a left-to-right isolate (LRI … PDI). Shorthand for `isolate(text, "ltr")`.
 * Ideal for embedding URLs, code, e-mail addresses or file names inside RTL text.
 *
 * @example
 * isolateLTR("v1.2.3") // "\u2066v1.2.3\u2069"
 */
export function isolateLTR(text: string): string {
    return isolate(text, "ltr");
}

/**
 * Removes every invisible bidi control character from the text:
 * marks (LRM, RLM, ALM), embeddings (LRE, RLE), overrides (LRO, RLO),
 * PDF, and isolates (LRI, RLI, FSI, PDI).
 *
 * ZWNJ (U+200C) and ZWJ (U+200D) are **not** bidi controls and are kept,
 * because they change how Persian/Arabic letters join.
 *
 * @param text - The text to clean
 * @returns Text without bidi control characters
 *
 * @example
 * stripBidiMarks("\u200F\u202Bمرحبا\u202C") // "مرحبا"
 * stripBidiMarks("می\u200Cروم")             // "می\u200Cروم" (ZWNJ kept)
 */
export function stripBidiMarks(text: string): string {
    if (!text) return text;
    return text.replace(BIDI_CONTROL_REGEX, "");
}

/** Options for {@link detectBidiOverride}. */
export interface DetectBidiOverrideOptions {
    /**
     * Also report harmless directional marks (LRM, RLM, ALM).
     * @default false
     */
    includeMarks?: boolean;
}

/**
 * Finds bidi control characters that can visually reorder text — the
 * characters behind "Trojan Source" attacks (CVE-2021-42574) and spoofed
 * file names such as `"invoice\u202Efdp.exe"` (displayed as `invoiceexe.pdf`).
 *
 * Reports embeddings (LRE/RLE), overrides (LRO/RLO), isolates (LRI/RLI/FSI)
 * and their terminators (PDF/PDI), with positions. Pass
 * `{ includeMarks: true }` to also report LRM/RLM/ALM.
 *
 * @param text    - The text to scan (source code, file name, user input…)
 * @param options - See {@link DetectBidiOverrideOptions}
 * @returns One finding per character, in order. Empty array when clean.
 *
 * @example
 * detectBidiOverride("photo\u202Egnp.exe")
 * // [{ index: 5, line: 1, column: 6, char: "\u202E", codePoint: "U+202E",
 * //    abbr: "RLO", name: "RIGHT-TO-LEFT OVERRIDE", kind: "override" }]
 */
export function detectBidiOverride(text: string, options?: DetectBidiOverrideOptions): BidiControlFinding[] {
    var findings: BidiControlFinding[] = [];
    if (!text) return findings;
    var includeMarks = !!(options && options.includeMarks);
    var line = 1;
    var lineStart = 0;
    for (var i = 0; i < text.length; i++) {
        var ch = text.charAt(i);
        if (ch === "\n") {
            line++;
            lineStart = i + 1;
            continue;
        }
        var info = BIDI_INFO[ch];
        if (!info) continue;
        if (info.kind === "mark" && !includeMarks) continue;
        findings.push({
            index: i,
            line: line,
            column: i - lineStart + 1,
            char: ch,
            codePoint: toCodePoint(ch),
            abbr: info.abbr,
            name: info.name,
            kind: info.kind,
        });
    }
    return findings;
}

/**
 * Returns `true` if the text contains bidi embedding/override/isolate characters
 * that could visually reorder it. See {@link detectBidiOverride}.
 *
 * @example
 * hasBidiOverride("photo\u202Egnp.exe") // true
 * hasBidiOverride("سلام world")         // false
 */
export function hasBidiOverride(text: string): boolean {
    if (!text) return false;
    BIDI_REORDERING_REGEX.lastIndex = 0;
    return BIDI_REORDERING_REGEX.test(text);
}

/** Options for {@link sanitizeBidi}. */
export interface SanitizeBidiOptions {
    /**
     * - `"remove"` (default): delete the characters.
     * - `"escape"`: replace each with a visible placeholder such as `<U+202E>`,
     *   useful for logs, code review tools and security reports.
     */
    mode?: "remove" | "escape";
    /**
     * Also handle harmless directional marks (LRM, RLM, ALM).
     * @default false
     */
    includeMarks?: boolean;
}

/**
 * Neutralizes dangerous bidi control characters (embeddings, overrides,
 * isolates, PDF/PDI) so text cannot be visually reordered — e.g. before
 * displaying user-supplied file names, usernames, or code.
 *
 * @param text    - The untrusted text
 * @param options - See {@link SanitizeBidiOptions}
 * @returns The sanitized text
 *
 * @example
 * sanitizeBidi("photo\u202Egnp.exe")                       // "photognp.exe"
 * sanitizeBidi("photo\u202Egnp.exe", { mode: "escape" })   // "photo<U+202E>gnp.exe"
 */
export function sanitizeBidi(text: string, options?: SanitizeBidiOptions): string {
    if (!text) return text;
    var mode = options && options.mode === "escape" ? "escape" : "remove";
    var regex = options && options.includeMarks ? BIDI_CONTROL_REGEX : BIDI_REORDERING_REGEX;
    return text.replace(regex, function (ch) {
        return mode === "escape" ? "<" + toCodePoint(ch) + ">" : "";
    });
}

// ─── Direction Detection ─────────────────────────────────────────────────────

/**
 * Strong right-to-left characters (letters only — digits, harakat and
 * punctuation are weak/neutral in the Unicode Bidi Algorithm and are ignored).
 */
var STRONG_RTL_REGEX = /[\u05BE\u05C0\u05C3\u05C6\u05D0-\u05F4\u0608\u060B\u060D\u061B-\u064A\u066D-\u066F\u0671-\u06D5\u06E5\u06E6\u06EE\u06EF\u06FA-\u06FF\u0700-\u070D\u0710-\u074F\u0750-\u07EA\u07F4\u07F5\u07FA-\u0815\u081A\u0824\u0828\u0830-\u0858\u085E-\u08D2\uFB1D\uFB1F-\uFB28\uFB2A-\uFD3D\uFD50-\uFDFC\uFE70-\uFEFC]/;

/**
 * Strong left-to-right characters: Latin, Greek, Cyrillic, Armenian, Indic,
 * South-East Asian, CJK, Hangul and full-width Latin letters.
 */
var STRONG_LTR_REGEX = /[A-Za-z\u00AA\u00B5\u00BA\u00C0-\u00D6\u00D8-\u00F6\u00F8-\u02B8\u0370-\u0373\u0376-\u037D\u037F-\u0482\u048A-\u052F\u0531-\u0587\u0900-\u0DFF\u0E00-\u0FFF\u1000-\u135A\u1E00-\u1FFF\u2C00-\u2DFF\u3040-\u9FFF\uA000-\uD7FF\uF900-\uFAFF\uFF21-\uFF3A\uFF41-\uFF5A]/;

/** Result of {@link getDirection}. */
export type TextDirection = "rtl" | "ltr" | "mixed" | "neutral";

/** Options for {@link getDirection}. */
export interface GetDirectionOptions {
    /**
     * - `"first-strong"` (default): the direction of the first strong letter,
     *   exactly like HTML `dir="auto"` and the Unicode Bidi Algorithm (P2/P3).
     *   Never returns `"mixed"`.
     * - `"ratio"`: counts strong RTL vs LTR letters. Returns `"mixed"` when
     *   the minority direction makes up at least `mixedThreshold` of them.
     */
    strategy?: "first-strong" | "ratio";
    /**
     * Only for `strategy: "ratio"`: the minority share (0–0.5) from which the
     * text is considered `"mixed"`.
     * @default 0.3
     */
    mixedThreshold?: number;
}

/**
 * Determines the base direction of a piece of text.
 *
 * - `"rtl"` / `"ltr"` — the detected direction
 * - `"mixed"` — (ratio strategy only) substantial amounts of both directions
 * - `"neutral"` — no strong letters at all (empty, digits, punctuation, emoji)
 *
 * Digits, punctuation, whitespace, harakat and bidi controls are ignored.
 *
 * @param text    - The text to analyze
 * @param options - See {@link GetDirectionOptions}
 *
 * @example
 * getDirection("سلام world")                           // "rtl"   (first strong is Persian)
 * getDirection("Hello سلام")                           // "ltr"
 * getDirection("123 !?")                               // "neutral"
 * getDirection("سلام hello", { strategy: "ratio" })    // "mixed"
 * getDirection("این یک API است", { strategy: "ratio" }) // "rtl"
 */
export function getDirection(text: string, options?: GetDirectionOptions): TextDirection {
    if (!text) return "neutral";
    var strategy = options && options.strategy === "ratio" ? "ratio" : "first-strong";

    if (strategy === "first-strong") {
        for (var i = 0; i < text.length; i++) {
            var ch = text.charAt(i);
            if (STRONG_RTL_REGEX.test(ch)) return "rtl";
            if (STRONG_LTR_REGEX.test(ch)) return "ltr";
        }
        return "neutral";
    }

    var threshold = options && typeof options.mixedThreshold === "number" ? options.mixedThreshold : 0.3;
    if (threshold < 0) threshold = 0;
    if (threshold > 0.5) threshold = 0.5;

    var rtl = 0;
    var ltr = 0;
    for (var j = 0; j < text.length; j++) {
        var c = text.charAt(j);
        if (STRONG_RTL_REGEX.test(c)) rtl++;
        else if (STRONG_LTR_REGEX.test(c)) ltr++;
    }
    var total = rtl + ltr;
    if (total === 0) return "neutral";
    var minority = Math.min(rtl, ltr) / total;
    if (minority > 0 && minority >= threshold) return "mixed";
    return rtl >= ltr ? "rtl" : "ltr";
}
