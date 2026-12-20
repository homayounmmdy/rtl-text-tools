export type MinorLanguage = 'kurdish' | 'pashto' | 'sindhi' | 'uyghur' | 'punjabi' | 'unknown';

/**
 * Detects the most likely minor RTL language based on the frequency of its
 * unique letters.
 *
 * Requires at least two language-specific letters to prevent false positives
 * on short standard Arabic/Persian/Urdu text.
 *
 * @param text - The text to analyze
 * @returns `"kurdish" | "pashto" | "sindhi" | "uyghur" | "punjabi"`, or `"unknown"`
 *
 * @example
 * detectMinorLanguage("زۆر سوپاس بۆ ئێوە")  // "kurdish"
 * detectMinorLanguage("ښه راغلاست، ګرانه") // "pashto"
 * detectMinorLanguage("سلام")              // "unknown"
 */
export function detectMinorLanguage(text: string): MinorLanguage {
    if (!text) return 'unknown';

    // Define languages and their specific regex patterns (no 'u' flag for IE11)
    var languages = [
        { name: 'kurdish' as MinorLanguage, regex: /[\u06A4\u06A7\u06B5\u0695\u06C6\u06CE\u06D5]/g },
        { name: 'pashto' as MinorLanguage, regex: /[\u067C\u0681\u0685\u0689\u0693\u0696\u069A\u06AB\u06BC\u06CD\u06D0]/g },
        { name: 'sindhi' as MinorLanguage, regex: /[\u067A\u067D\u067F\u0680\u0684\u0683\u0687\u068A\u068C\u068D\u068F\u0699\u06A6\u06AA\u06B1]/g },
        { name: 'uyghur' as MinorLanguage, regex: /[\u06D0\u06C7\u06C6\u06C8\u06CB\u06BE]/g },
        { name: 'punjabi' as MinorLanguage, regex: /[\u067B\u0684\u06B3\u06BB\u06D2\u06BA]/g }
    ];

    var maxScore = 0;
    var detected: MinorLanguage = 'unknown';

    // Standard ES5-compatible loop
    for (var i = 0; i < languages.length; i++) {
        var lang = languages[i];
        var matches = text.match(lang.regex);
        var score = matches ? matches.length : 0;

        if (score > maxScore) {
            maxScore = score;
            detected = lang.name;
        }
    }

    // Minimum threshold of 2 to avoid false positives on standard Arabic/Urdu text
    return maxScore >= 2 ? detected : 'unknown';
}

// ─── Minor RTL Language Detection ────────────────────────────────────────────
/**
 * Detects Kurdish (Sorani) text.
 * Kurdish uses Arabic script with some unique letters like ڤ, ڧ, ڵ, ڕ, ۆ, ێ.
 */
export function hasKurdish(text: string): boolean {
    if (!text) return false;
    // Kurdish-specific letters
    return /[\u06A4\u06A7\u06B5\u0695\u06C6\u06CE]/.test(text);
}

/**
 * Detects Pashto text.
 * Pashto uses Arabic script with unique letters like ټ, ځ, څ, ډ, ړ, ږ, ښ, ګ, ڼ, ۍ, ې.
 * (ي and ئ are also used in Pashto but are shared with Arabic, so they are not
 * used for detection.)
 */
export function hasPashto(text: string): boolean {
    if (!text) return false;
    // Pashto-specific letters
    return /[\u067C\u0681\u0685\u0689\u0693\u0696\u069A\u06AB\u06BC\u06CD\u06D0]/.test(text);
}

/**
 * Detects Sindhi text.
 * Sindhi uses Arabic script with unique letters like ٺ, ٿ, ڀ, ڄ, ڃ, ڇ, ڊ, ڌ, ڍ, ڏ, ٽ, ڦ, ڪ, ڱ.
 */
export function hasSindhi(text: string): boolean {
    if (!text) return false;
    // Sindhi-specific letters
    return /[\u067A\u067D\u067F\u0680\u0684\u0683\u0687\u068A\u068C\u068D\u068F\u06A6\u06AA\u06B1]/.test(text);
}

/**
 * Detects Uyghur text.
 * Uyghur uses Arabic script with unique letters like ې, ۇ, ۆ, ۈ, ۋ, ھ.
 */
export function hasUyghur(text: string): boolean {
    if (!text) return false;
    // Uyghur-specific letters
    return /[\u06D0\u06C7\u06C6\u06C8\u06CB\u06BE]/.test(text);
}

/**
 * Detects Punjabi (Shahmukhi) text.
 * Punjabi uses Urdu script, so detection is similar to Urdu.
 */
export function hasPunjabi(text: string): boolean {
    if (!text) return false;
    // Punjabi uses same letters as Urdu, but you could check for common words
    // For simplicity, just check if it has Urdu letters
    return /[\u06D2\u06BA\u06BE\u0679\u0688\u0691]/.test(text);
}

// ─── Minor Language Normalization (used by fixRTL) ───────────────────────────

/**
 * Normalizes Arabic letters mistyped in Kurdish (Sorani) text:
 * Arabic Yeh `ي` / Alef Maqsura `ى` → Farsi Yeh `ی`, Arabic Kaf `ك` → Keheh `ک`.
 *
 * Sorani officially uses `ی` and `ک`; Arabic keyboards produce `ي` and `ك`.
 *
 * @example
 * normalizeKurdishChars("كوردي") // "کوردی"
 */
export function normalizeKurdishChars(text: string): string {
    if (!text) return text;
    return text.replace(/[\u064A\u0649]/g, '\u06CC').replace(/\u0643/g, '\u06A9');
}

/**
 * Normalizes Arabic Kaf `ك` → Keheh `ک` in Pashto text.
 *
 * Unlike Persian, **Yeh is left untouched**: Pashto distinguishes several
 * Yeh letters (ی ي ې ۍ ئ), so `ي` is a valid Pashto letter.
 *
 * @example
 * normalizePashtoChars("كور") // "کور"
 */
export function normalizePashtoChars(text: string): string {
    if (!text) return text;
    return text.replace(/\u0643/g, '\u06A9');
}
