import { formatMoney, numberToWords } from "../src";

describe("numberToWords — Persian (fa)", () => {
    it.each([
        [0, "صفر"],
        [1, "یک"],
        [9, "نه"],
        [10, "ده"],
        [11, "یازده"],
        [18, "هجده"],
        [19, "نوزده"],
        [20, "بیست"],
        [21, "بیست و یک"],
        [99, "نود و نه"],
        [100, "صد"],
        [101, "صد و یک"],
        [110, "صد و ده"],
        [200, "دویست"],
        [365, "سیصد و شصت و پنج"],
        [999, "نهصد و نود و نه"],
        [1000, "هزار"],
        [1001, "هزار و یک"],
        [1250, "هزار و دویست و پنجاه"],
        [2000, "دو هزار"],
        [12345, "دوازده هزار و سیصد و چهل و پنج"],
        [100000, "صد هزار"],
        [1000000, "یک میلیون"],
        [1000001, "یک میلیون و یک"],
        [1001000, "یک میلیون و هزار"],
        [2500000, "دو میلیون و پانصد هزار"],
        [1000000000, "یک میلیارد"],
        [1000000000000, "یک تریلیون"],
        [7000000000000005, "هفت کوادریلیون و پنج"],
    ])("%d → %s", (n, expected) => {
        expect(numberToWords(n)).toBe(expected);
    });

    it("handles negative numbers and -0", () => {
        expect(numberToWords(-5)).toBe("منفی پنج");
        expect(numberToWords(-1250)).toBe("منفی هزار و دویست و پنجاه");
        expect(numberToWords(-0)).toBe("صفر");
    });

    it("accepts bigint and digit strings beyond MAX_SAFE_INTEGER", () => {
        expect(numberToWords(BigInt("1000000000000000000"))).toBe("یک کوینتیلیون");
        expect(numberToWords("-2000000000000000000000")).toBe("منفی دو سکستیلیون");
        expect(numberToWords(" 0042 ")).toBe("چهل و دو");
        expect(numberToWords("-000")).toBe("صفر");
    });

    it("throws RangeError for invalid input", () => {
        expect(() => numberToWords(1.5)).toThrow(RangeError);
        expect(() => numberToWords(NaN)).toThrow(RangeError);
        expect(() => numberToWords(Infinity)).toThrow(RangeError);
        expect(() => numberToWords(2 ** 60)).toThrow(/not a safe integer/);
        expect(() => numberToWords("12a")).toThrow(RangeError);
        expect(() => numberToWords("1" + "0".repeat(27))).toThrow(/not supported/);
    });

    it("supports the largest value (10^27 - 1)", () => {
        expect(numberToWords("9".repeat(27)).startsWith("نهصد و نود و نه سپتیلیون")).toBe(true);
    });
});

describe("numberToWords — Dari", () => {
    it("uses Dari spellings for 18 and 19", () => {
        expect(numberToWords(18, { lang: "dari" })).toBe("هژده");
        expect(numberToWords(19, { lang: "dari" })).toBe("نزده");
        expect(numberToWords(-18, { lang: "dari" })).toBe("منفی هژده");
    });

    it("matches Persian elsewhere", () => {
        expect(numberToWords(1250, { lang: "dari" })).toBe("هزار و دویست و پنجاه");
        expect(numberToWords(0, { lang: "dari" })).toBe("صفر");
    });
});

describe("numberToWords — Arabic (ar)", () => {
    it.each([
        [0, "صفر"],
        [1, "واحد"],
        [2, "اثنان"],
        [11, "أحد عشر"],
        [12, "اثنا عشر"],
        [21, "واحد وعشرون"],
        [100, "مائة"],
        [200, "مائتان"],
        [305, "ثلاثمائة وخمسة"],
        [1000, "ألف"],
        [2000, "ألفان"],
        [3000, "ثلاثة آلاف"],
        [10000, "عشرة آلاف"],
        [11000, "أحد عشر ألفًا"],
        [100000, "مائة ألف"],
        [1234, "ألف ومائتان وأربعة وثلاثون"],
        [1000000, "مليون"],
        [2000000, "مليونان"],
        [5000000, "خمسة ملايين"],
        [1000000000, "مليار"],
        [3000000000000, "ثلاثة تريليونات"],
    ])("%d → %s", (n, expected) => {
        expect(numberToWords(n, { lang: "ar" })).toBe(expected);
    });

    it("handles negatives", () => {
        expect(numberToWords(-7, { lang: "ar" })).toBe("سالب سبعة");
    });
});

describe("formatMoney", () => {
    it("formats Afghani with Persian digits and the Persian thousands separator", () => {
        expect(formatMoney(1250, { currency: "AFN" })).toBe("۱٬۲۵۰ افغانی");
    });

    it("formats Iranian rial and toman", () => {
        expect(formatMoney(1500000, { currency: "IRT" })).toBe("۱٬۵۰۰٬۰۰۰ تومان");
        expect(formatMoney(15000000, { currency: "IRR" })).toBe("۱۵٬۰۰۰٬۰۰۰ ریال");
        // IRR has no minor unit: fractions are rounded away
        expect(formatMoney(999.6, { currency: "IRR" })).toBe("۱٬۰۰۰ ریال");
    });

    it("supports Latin and Arabic-Indic digits", () => {
        expect(formatMoney(1250, { currency: "AFN", digits: "latin" })).toBe("1,250 افغانی");
        expect(formatMoney(1250, { currency: "AED", digits: "arabic" })).toBe("١٬٢٥٠ درهم");
    });

    it("prints decimals only when present, with the Persian decimal separator", () => {
        expect(formatMoney(12.5, { currency: "USD" })).toBe("۱۲٫۵ دلار");
        expect(formatMoney(12.5, { currency: "USD", digits: "latin" })).toBe("12.5 دلار");
        expect(formatMoney(12, { currency: "USD" })).toBe("۱۲ دلار");
        expect(formatMoney(1234.567, { currency: "EUR" })).toBe("۱٬۲۳۴٫۵۷ یورو");
        expect(formatMoney(1.005, { fractionDigits: 0 })).toBe("۱");
    });

    it("handles zero and negative amounts", () => {
        expect(formatMoney(0, { currency: "AFN" })).toBe("۰ افغانی");
        expect(formatMoney(-3000)).toBe("-۳٬۰۰۰");
        expect(formatMoney(-0.001, { currency: "IRR" })).toBe("۰ ریال");
    });

    it("supports custom labels and separators", () => {
        expect(formatMoney(1250, { currency: "IRT", label: "تومن" })).toBe("۱٬۲۵۰ تومن");
        expect(formatMoney(1250, { label: "AFN", digits: "latin", separator: " " })).toBe("1 250 AFN");
        expect(formatMoney(1250, { currency: "AFN", label: "" })).toBe("۱٬۲۵۰");
    });

    it("formats the Arabic-region currencies with Arabic labels and digits", () => {
        expect(formatMoney(1250, { currency: "EGP", digits: "arabic" })).toBe("١٬٢٥٠ جنيه مصري");
        expect(formatMoney(1250.5, { currency: "EGP", digits: "arabic" })).toBe("١٬٢٥٠٫٥ جنيه مصري");
        expect(formatMoney(1250, { currency: "QAR", digits: "arabic" })).toBe("١٬٢٥٠ ريال قطري");
        expect(formatMoney(1250, { currency: "KWD", digits: "arabic" })).toBe("١٬٢٥٠ دينار كويتي");
        expect(formatMoney(1250, { currency: "OMR", digits: "arabic" })).toBe("١٬٢٥٠ ريال عماني");
        expect(formatMoney(1250, { currency: "JOD", digits: "arabic" })).toBe("١٬٢٥٠ دينار أردني");
        expect(formatMoney(1250, { currency: "BHD", digits: "arabic" })).toBe("١٬٢٥٠ دينار بحريني");
    });

    it("keeps 3 fraction digits for KWD/OMR/JOD/BHD (1000 fils/baisa)", () => {
        expect(formatMoney(1.2346, { currency: "KWD", digits: "latin" })).toBe("1.235 دينار كويتي");
        expect(formatMoney(1.2, { currency: "OMR", digits: "latin" })).toBe("1.2 ريال عماني");
        // ...while EGP/QAR round to 2, like AED/SAR
        expect(formatMoney(1.235, { currency: "EGP", digits: "latin" })).toBe("1.24 جنيه مصري");
    });

    it("throws for non-finite amounts", () => {
        expect(() => formatMoney(NaN)).toThrow(RangeError);
        expect(() => formatMoney(Infinity)).toThrow(RangeError);
        expect(() => formatMoney("12" as any)).toThrow(RangeError);
    });
});
