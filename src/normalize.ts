// ─── Search Normalization ────────────────────────────────────────────────────

import {toLatinDigits} from "./digits.js";
import {stripBidiMarks} from "./bidi.js";

/** Options for {@link normalizeForSearch}. */
export interface NormalizeForSearchOptions {
    /**
     * Which letter forms to unify Yeh/Kaf to:
     * - `"persian"` (default): `ي`, `ى` → `ی` and `ك` → `ک`
     * - `"arabic"`: `ی`, `ى` → `ي` and `ک` → `ك`
     */
    letters?: "persian" | "arabic";
    /**
     * Unify Teh Marbuta `ة` with Heh `ه`.
     * @default false
     */
    tehMarbuta?: boolean;
    /**
     * Unify Alef variants `أ`, `إ`, `آ`, `ٱ` with plain `ا`.
     * @default true
     */
    alef?: boolean;
    /**
     * What to do with ZWNJ (half-space):
     * - `"space"` (default): replace with a regular space, so «می‌روم» matches «می روم»
     * - `"remove"`: delete it, so «می‌روم» matches «میروم»
     */
    zwnj?: "space" | "remove";
    /**
     * Lower-case Latin letters.
     * @default true
     */
    lowercase?: boolean;
}

/**
 * Normalizes Persian/Arabic text into a canonical form for **search, indexing
 * and comparison** (not for display). Applies, in order:
 *
 * 1. Unicode NFKC (Arabic presentation forms → base letters, full-width Latin → ASCII)
 * 2. Removes bidi control marks (LRM, RLM, RLE, PDF, RLI, …) and ZWJ
 * 3. ZWNJ → space (or removed, see `zwnj`)
 * 4. Removes diacritics/harakat (fatha, kasra, damma, tanwin, shadda, sukun,
 *    superscript alef, Quranic marks) and tatweel/kashida (ـ)
 * 5. Unifies Yeh/Kaf (`ي ى`→`ی`, `ك`→`ک` by default), Alef variants (on by default),
 *    and optionally Teh Marbuta (`ة`→`ه`)
 * 6. Converts Persian/Arabic-Indic digits to Latin digits
 * 7. Lower-cases Latin letters, collapses all whitespace runs to one space and trims
 *
 * @param text    - Text to normalize (query or document)
 * @param options - See {@link NormalizeForSearchOptions}
 * @returns The normalized search key
 *
 * @example
 * normalizeForSearch("كتابِ عربي‌ها ۱۲۳")  // "کتاب عربی ها 123"
 * normalizeForSearch("مـــدرسة", { tehMarbuta: true }) // "مدرسه"
 * normalizeForSearch("أحمد")              // "احمد"
 */
export function normalizeForSearch(text: string, options?: NormalizeForSearchOptions): string {
    if (!text) return text;
    var opts = options || {};
    var result = text;

    if (typeof result.normalize === "function") {
        result = result.normalize("NFKC");
    }

    result = stripBidiMarks(result).replace(/\u200D/g, "");
    result = result.replace(/\u200C/g, opts.zwnj === "remove" ? "" : " ");

    // Harakat (U+064B–U+065F), superscript alef (U+0670), Quranic marks, tatweel
    result = result.replace(/[\u064B-\u065F\u0670\u06D6-\u06DC\u06DF-\u06E4\u06E7\u06E8\u06EA-\u06ED\u0640]/g, "");

    if (opts.letters === "arabic") {
        result = result.replace(/[\u06CC\u0649]/g, "\u064A").replace(/\u06A9/g, "\u0643");
    } else {
        result = result.replace(/[\u064A\u0649]/g, "\u06CC").replace(/\u0643/g, "\u06A9");
    }

    if (opts.alef !== false) {
        result = result.replace(/[\u0622\u0623\u0625\u0671]/g, "\u0627");
    }

    if (opts.tehMarbuta) {
        result = result.replace(/\u0629/g, "\u0647");
    }

    result = toLatinDigits(result);

    if (opts.lowercase !== false) {
        result = result.toLowerCase();
    }

    return result.replace(/\s+/g, " ").replace(/^ | $/g, "");
}
