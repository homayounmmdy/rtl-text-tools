// ─── Digit Normalization ─────────────────────────────────────────────────────

/** Options for {@link toLatinDigits}. */
export interface ToLatinDigitsOptions {
    /**
     * Also convert the Arabic decimal separator `٫` (U+066B) to `.` and the
     * Arabic thousands separator `٬` (U+066C) to `,` so that the result can be
     * parsed with `Number()` / `parseFloat()` after removing `,`.
     * @default false
     */
    separators?: boolean;
}

/**
 * Converts Persian (`۰–۹`, U+06F0–U+06F9) and Arabic-Indic (`٠–٩`, U+0660–U+0669)
 * digits to Latin digits (`0–9`). Every other character is left untouched.
 *
 * Typical uses: parsing user input from Persian/Arabic keyboards, phone numbers,
 * national IDs, OTP codes and prices before validation or storage.
 *
 * @param text    - Text that may contain Persian or Arabic-Indic digits
 * @param options - See {@link ToLatinDigitsOptions}
 * @returns Text with Latin digits
 *
 * @example
 * toLatinDigits("۱۲۳")                                 // "123"
 * toLatinDigits("١٢٣")                                 // "123"
 * toLatinDigits("کد: ۰۹۱۲-٣٤٥")                        // "کد: 0912-345"
 * toLatinDigits("۱٬۲۵۰٫۵", { separators: true })       // "1,250.5"
 */
export function toLatinDigits(text: string, options?: ToLatinDigitsOptions): string {
    if (!text) return text;
    var result = text.replace(/[\u06F0-\u06F9\u0660-\u0669]/g, function (d) {
        var code = d.charCodeAt(0);
        return String(code >= 0x06F0 ? code - 0x06F0 : code - 0x0660);
    });
    if (options && options.separators) {
        result = result.replace(/\u066B/g, ".").replace(/\u066C/g, ",");
    }
    return result;
}
