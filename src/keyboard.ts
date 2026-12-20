// ─── Wrong Keyboard Layout Fixer ─────────────────────────────────────────────

/**
 * US QWERTY key → character on the standard Persian keyboard
 * (ISIRI 9147, Windows "Persian (Standard)").
 */
var EN_TO_FA: Record<string, string> = {
    // Top row
    q: "ض", w: "ص", e: "ث", r: "ق", t: "ف", y: "غ", u: "ع", i: "ه", o: "خ", p: "ح", "[": "ج", "]": "چ",
    // Home row
    a: "ش", s: "س", d: "ی", f: "ب", g: "ل", h: "ا", j: "ت", k: "ن", l: "م", ";": "ک", "'": "گ",
    // Bottom row
    z: "ظ", x: "ط", c: "ز", v: "ر", b: "ذ", n: "د", m: "پ", ",": "و",
    // Shift layer (well-established positions only)
    A: "ؤ", S: "ئ", D: "ي", F: "إ", G: "أ", H: "آ", J: "ة", K: "»", L: "«", Z: "ك", C: "ژ", M: "ء",
    B: "\u200C", "?": "؟", "\"": "؛",
};

var DIGITS_EN = "0123456789";
var DIGITS_FA = "۰۱۲۳۴۵۶۷۸۹";

var FA_TO_EN: Record<string, string> = {};
for (var key in EN_TO_FA) {
    if (Object.prototype.hasOwnProperty.call(EN_TO_FA, key)) FA_TO_EN[EN_TO_FA[key]] = key;
}

/** Options for {@link fixKeyboardLayout}. */
export interface FixKeyboardLayoutOptions {
    /** The layout that was active while typing. @default "en" */
    from?: "en" | "fa";
    /** The layout the user meant to type in. @default the opposite of `from` */
    to?: "en" | "fa";
    /**
     * Also convert digits (`123` ↔ `۱۲۳`), as the Persian layout types Persian digits.
     * @default false
     */
    digits?: boolean;
}

/**
 * Fixes text typed with the wrong keyboard layout active, using the standard
 * Persian layout (ISIRI 9147 / Windows "Persian (Standard)", where `m` = «پ»).
 *
 * - `from: "en", to: "fa"` (default): `"sghl"` → `"سلام"`
 * - `from: "fa", to: "en"`: `"اثممخ"` → `"hello"`
 *
 * Characters that have no counterpart (spaces, `.`, `/`, emoji, …) are kept.
 * Upper-case Latin letters map to the Shift layer (e.g. `C` → «ژ», `H` → «آ»).
 *
 * @param text    - The garbled text
 * @param options - See {@link FixKeyboardLayoutOptions}
 * @returns The text as it would have been typed in the intended layout
 *
 * @example
 * fixKeyboardLayout("sghl")                               // "سلام"
 * fixKeyboardLayout("sghl o,fd?")                         // "سلام خوبی؟"
 * fixKeyboardLayout("اثممخ", { from: "fa", to: "en" })     // "hello"
 */
export function fixKeyboardLayout(text: string, options?: FixKeyboardLayoutOptions): string {
    if (!text) return text;
    var from = options && options.from ? options.from : "en";
    var to = options && options.to ? options.to : from === "en" ? "fa" : "en";
    if (from === to) return text;
    var map = from === "en" ? EN_TO_FA : FA_TO_EN;
    var convertDigits = !!(options && options.digits);

    var out = "";
    for (var i = 0; i < text.length; i++) {
        var ch = text.charAt(i);
        if (Object.prototype.hasOwnProperty.call(map, ch)) {
            out += map[ch];
        } else if (convertDigits && from === "en" && DIGITS_EN.indexOf(ch) !== -1) {
            out += DIGITS_FA.charAt(DIGITS_EN.indexOf(ch));
        } else if (convertDigits && from === "fa" && DIGITS_FA.indexOf(ch) !== -1) {
            out += DIGITS_EN.charAt(DIGITS_FA.indexOf(ch));
        } else {
            out += ch;
        }
    }
    return out;
}
