// ─── Numbers: Words & Money ──────────────────────────────────────────────────

import {toPersianDigits} from "./languages/persian.js";
import {toArabicDigits} from "./languages/arabic.js";

/** Languages supported by {@link numberToWords}. */
export type NumberWordsLanguage = "fa" | "dari" | "ar";

/** Options for {@link numberToWords}. */
export interface NumberToWordsOptions {
    /**
     * - `"fa"` (default): Persian (Iran) — «یک هزار و دویست»
     * - `"dari"`: Dari (Afghanistan) — same system with Dari spellings (هژده، نزده)
     * - `"ar"`: Modern Standard Arabic, masculine counting form — «ألف ومائتان»
     */
    lang?: NumberWordsLanguage;
}

// ── Persian / Dari ──────────────────────────────────────────────────────────

var FA_ONES = ["", "یک", "دو", "سه", "چهار", "پنج", "شش", "هفت", "هشت", "نه"];
var FA_TEENS = ["ده", "یازده", "دوازده", "سیزده", "چهارده", "پانزده", "شانزده", "هفده", "هجده", "نوزده"];
var DARI_TEENS = ["ده", "یازده", "دوازده", "سیزده", "چهارده", "پانزده", "شانزده", "هفده", "هژده", "نزده"];
var FA_TENS = ["", "", "بیست", "سی", "چهل", "پنجاه", "شصت", "هفتاد", "هشتاد", "نود"];
var FA_HUNDREDS = ["", "صد", "دویست", "سیصد", "چهارصد", "پانصد", "ششصد", "هفتصد", "هشتصد", "نهصد"];
var FA_SCALES = ["", "هزار", "میلیون", "میلیارد", "تریلیون", "کوادریلیون", "کوینتیلیون", "سکستیلیون", "سپتیلیون"];

function faUnder1000(n: number, teens: string[]): string {
    var parts: string[] = [];
    var h = Math.floor(n / 100);
    var rest = n % 100;
    if (h) parts.push(FA_HUNDREDS[h]);
    if (rest >= 10 && rest < 20) {
        parts.push(teens[rest - 10]);
    } else {
        var t = Math.floor(rest / 10);
        var o = rest % 10;
        if (t) parts.push(FA_TENS[t]);
        if (o) parts.push(FA_ONES[o]);
    }
    return parts.join(" و ");
}

function faWords(groups: number[], teens: string[]): string {
    var parts: string[] = [];
    for (var i = 0; i < groups.length; i++) {
        var g = groups[i];
        if (!g) continue;
        var scaleIndex = groups.length - 1 - i;
        var scale = FA_SCALES[scaleIndex];
        if (scaleIndex === 1 && g === 1) {
            parts.push(scale); // «هزار», not «یک هزار»
        } else {
            parts.push(faUnder1000(g, teens) + (scale ? " " + scale : ""));
        }
    }
    return parts.join(" و ");
}

// ── Arabic ──────────────────────────────────────────────────────────────────

var AR_ONES = ["", "واحد", "اثنان", "ثلاثة", "أربعة", "خمسة", "ستة", "سبعة", "ثمانية", "تسعة"];
var AR_TEENS = ["عشرة", "أحد عشر", "اثنا عشر", "ثلاثة عشر", "أربعة عشر", "خمسة عشر", "ستة عشر", "سبعة عشر", "ثمانية عشر", "تسعة عشر"];
var AR_TENS = ["", "", "عشرون", "ثلاثون", "أربعون", "خمسون", "ستون", "سبعون", "ثمانون", "تسعون"];
var AR_HUNDREDS = ["", "مائة", "مائتان", "ثلاثمائة", "أربعمائة", "خمسمائة", "ستمائة", "سبعمائة", "ثمانمائة", "تسعمائة"];
// [singular, dual, plural (3–10), accusative singular (11–99)]
var AR_SCALES: Array<[string, string, string, string]> = [
    ["", "", "", ""],
    ["ألف", "ألفان", "آلاف", "ألفًا"],
    ["مليون", "مليونان", "ملايين", "مليونًا"],
    ["مليار", "ملياران", "مليارات", "مليارًا"],
    ["تريليون", "تريليونان", "تريليونات", "تريليونًا"],
    ["كوادريليون", "كوادريليونان", "كوادريليونات", "كوادريليونًا"],
    ["كوينتليون", "كوينتليونان", "كوينتليونات", "كوينتليونًا"],
    ["سكستليون", "سكستليونان", "سكستليونات", "سكستليونًا"],
    ["سبتليون", "سبتليونان", "سبتليونات", "سبتليونًا"],
];

function arUnder1000(n: number): string {
    var parts: string[] = [];
    var h = Math.floor(n / 100);
    var rest = n % 100;
    if (h) parts.push(AR_HUNDREDS[h]);
    if (rest >= 10 && rest < 20) {
        parts.push(AR_TEENS[rest - 10]);
    } else {
        var t = Math.floor(rest / 10);
        var o = rest % 10;
        // Arabic reads units before tens: «واحد وعشرون»
        if (o) parts.push(AR_ONES[o]);
        if (t) parts.push(AR_TENS[t]);
    }
    return parts.join(" و");
}

function arWords(groups: number[]): string {
    var parts: string[] = [];
    for (var i = 0; i < groups.length; i++) {
        var g = groups[i];
        if (!g) continue;
        var scaleIndex = groups.length - 1 - i;
        if (scaleIndex === 0) {
            parts.push(arUnder1000(g));
            continue;
        }
        var forms = AR_SCALES[scaleIndex];
        if (g === 1) {
            parts.push(forms[0]);
        } else if (g === 2) {
            parts.push(forms[1]);
        } else {
            var r = g % 100;
            var form = r >= 3 && r <= 10 ? forms[2] : r >= 11 ? forms[3] : forms[0];
            parts.push(arUnder1000(g) + " " + form);
        }
    }
    return parts.join(" و");
}

// ── Public API ──────────────────────────────────────────────────────────────

function toIntegerString(n: number | bigint | string): string {
    if (typeof n === "number") {
        if (!isFinite(n) || Math.floor(n) !== n) {
            throw new RangeError("numberToWords: expected an integer, got " + n);
        }
        if (Math.abs(n) > 9007199254740991) {
            throw new RangeError("numberToWords: " + n + " is not a safe integer; pass a bigint or a digit string instead");
        }
        return n === 0 ? "0" : String(n); // String(-0) is "0"
    }
    var s = String(n).replace(/^\s+|\s+$/g, "");
    if (!/^-?\d+$/.test(s)) {
        throw new RangeError("numberToWords: expected an integer, got " + JSON.stringify(String(n)));
    }
    return s;
}

/**
 * Converts an integer to words in Persian, Dari or Arabic.
 *
 * Supports zero, negative numbers and values up to 10^27 − 1 (septillions).
 * Pass a `bigint` or a digit string for values beyond `Number.MAX_SAFE_INTEGER`.
 *
 * Arabic output uses the masculine counting form used on cheques and invoices
 * (e.g. «ثلاثة آلاف», «أحد عشر ألفًا»); it does not inflect for gender or case
 * of a counted noun.
 *
 * @param n       - An integer (`number`, `bigint` or digit string such as `"-1200"`)
 * @param options - `{ lang: "fa" | "dari" | "ar" }`, default `"fa"`
 * @returns The number in words
 * @throws {RangeError} For non-integers, unsafe numbers or values ≥ 10^27
 *
 * @example
 * numberToWords(0)                     // "صفر"
 * numberToWords(1250)                  // "هزار و دویست و پنجاه"
 * numberToWords(-18, { lang: "dari" }) // "منفی هژده"
 * numberToWords(2_000_000)             // "دو میلیون"
 * numberToWords(1234, { lang: "ar" })  // "ألف ومائتان وأربعة وثلاثون"
 */
export function numberToWords(n: number | bigint | string, options?: NumberToWordsOptions): string {
    var lang: NumberWordsLanguage = options && options.lang ? options.lang : "fa";
    var s = toIntegerString(n);
    var negative = s.charAt(0) === "-";
    var digits = (negative ? s.slice(1) : s).replace(/^0+/, "");

    if (!digits) return "صفر"; // same word in Persian, Dari and Arabic

    if (digits.length > FA_SCALES.length * 3) {
        throw new RangeError("numberToWords: values of 10^" + FA_SCALES.length * 3 + " or more are not supported");
    }

    // Split into groups of 3 digits, most significant first
    var groups: number[] = [];
    var end = digits.length;
    while (end > 0) {
        var start = Math.max(0, end - 3);
        groups.unshift(parseInt(digits.slice(start, end), 10));
        end = start;
    }

    var words = lang === "ar" ? arWords(groups) : faWords(groups, lang === "dari" ? DARI_TEENS : FA_TEENS);
    if (negative) words = (lang === "ar" ? "سالب " : "منفی ") + words;
    return words;
}

/** Currency codes with built-in Persian labels for {@link formatMoney}. */
export type MoneyCurrency = "AFN" | "IRR" | "IRT" | "USD" | "EUR" | "GBP" | "AED" | "SAR" | "IQD" | "EGP" | "KWD" | "QAR" | "OMR" | "JOD" | "BHD" | "PKR" | "TRY";

var CURRENCY_LABELS: Record<MoneyCurrency, string> = {
    AFN: "افغانی",
    IRR: "ریال",
    IRT: "تومان",
    USD: "دلار",
    EUR: "یورو",
    GBP: "پوند",
    AED: "درهم",
    SAR: "ریال سعودی",
    IQD: "دینار عراقی",
    EGP: "جنيه مصري",
    KWD: "دينار كويتي",
    QAR: "ريال قطري",
    OMR: "ريال عماني",
    JOD: "دينار أردني",
    BHD: "دينار بحريني",
    PKR: "روپیه",
    TRY: "لیر",
};

var CURRENCY_FRACTION_DIGITS: Record<MoneyCurrency, number> = {
    AFN: 2, IRR: 0, IRT: 0, USD: 2, EUR: 2, GBP: 2, AED: 2, SAR: 2, IQD: 0,
    // KWD/OMR/JOD/BHD subdivide into 1000 fils/baisa, so 3 fraction digits (ISO 4217)
    EGP: 2, KWD: 3, QAR: 2, OMR: 3, JOD: 3, BHD: 3, PKR: 2, TRY: 2,
};

/** Options for {@link formatMoney}. */
export interface FormatMoneyOptions {
    /**
     * ISO-4217 code (plus `IRT` for Iranian toman). Determines the label and
     * the default number of fraction digits. Omit to print the number only.
     */
    currency?: MoneyCurrency;
    /** Custom label that overrides the currency's built-in label, e.g. `"تومن"`. */
    label?: string;
    /**
     * Digit set: `"persian"` (default, `۱۲۳` with `٬` and `٫`),
     * `"arabic"` (`١٢٣` with `٬` and `٫`) or `"latin"` (`123` with `,` and `.`).
     */
    digits?: "persian" | "arabic" | "latin";
    /** Thousands separator override. Default `٬` (U+066C) for Persian/Arabic digits, `,` for Latin. */
    separator?: string;
    /**
     * Maximum fraction digits (amounts are rounded to this). Defaults to the
     * currency's minor unit (0 for IRR/IRT/IQD, 2 otherwise). Integers are
     * always printed without a fraction.
     */
    fractionDigits?: number;
}

/**
 * Formats an amount of money with grouped digits and a Persian currency label.
 *
 * @param amount  - The amount (may be negative or fractional)
 * @param options - See {@link FormatMoneyOptions}
 * @returns e.g. `"۱٬۲۵۰ افغانی"`
 * @throws {RangeError} When `amount` is not a finite number
 *
 * @example
 * formatMoney(1250, { currency: "AFN" })                    // "۱٬۲۵۰ افغانی"
 * formatMoney(1500000, { currency: "IRT" })                 // "۱٬۵۰۰٬۰۰۰ تومان"
 * formatMoney(1250, { currency: "AFN", digits: "latin" })   // "1,250 افغانی"
 * formatMoney(12.5, { currency: "USD" })                    // "۱۲٫۵ دلار"
 * formatMoney(-3000)                                        // "-۳٬۰۰۰"
 */
export function formatMoney(amount: number, options?: FormatMoneyOptions): string {
    if (typeof amount !== "number" || !isFinite(amount)) {
        throw new RangeError("formatMoney: expected a finite number, got " + amount);
    }
    var opts = options || {};
    var digitSet = opts.digits || "persian";
    var currency = opts.currency;
    var fractionDigits = typeof opts.fractionDigits === "number"
        ? opts.fractionDigits
        : currency ? CURRENCY_FRACTION_DIGITS[currency] : 2;

    var negative = amount < 0;
    var fixed = Math.abs(amount).toFixed(Math.max(0, Math.min(20, fractionDigits)));
    var intPart = fixed;
    var fracPart = "";
    var dot = fixed.indexOf(".");
    if (dot !== -1) {
        intPart = fixed.slice(0, dot);
        fracPart = fixed.slice(dot + 1).replace(/0+$/, "");
    }
    if (negative && /^0*$/.test(intPart + fracPart)) negative = false; // no "-0"

    var sep = typeof opts.separator === "string" ? opts.separator : digitSet === "latin" ? "," : "\u066C";
    var decimal = digitSet === "latin" ? "." : "\u066B";
    var grouped = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, sep);
    var number = grouped + (fracPart ? decimal + fracPart : "");

    if (digitSet === "persian") number = toPersianDigits(number);
    else if (digitSet === "arabic") number = toArabicDigits(number);

    if (negative) number = "-" + number;

    var label = typeof opts.label === "string" ? opts.label : currency ? CURRENCY_LABELS[currency] : "";
    return label ? number + " " + label : number;
}
