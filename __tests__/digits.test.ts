import { toLatinDigits } from "../src";

describe("toLatinDigits", () => {
    it("handles empty, null and undefined input", () => {
        expect(toLatinDigits("")).toBe("");
        expect(toLatinDigits(null)).toBeNull();
        expect(toLatinDigits(undefined)).toBeUndefined();
    });

    it("converts Persian digits", () => {
        expect(toLatinDigits("۰۱۲۳۴۵۶۷۸۹")).toBe("0123456789");
    });

    it("converts Arabic-Indic digits", () => {
        expect(toLatinDigits("٠١٢٣٤٥٦٧٨٩")).toBe("0123456789");
    });

    it("converts mixed digits inside text and leaves everything else untouched", () => {
        expect(toLatinDigits("کد: ۰۹۱۲-٣٤٥ abc 67")).toBe("کد: 0912-345 abc 67");
    });

    it("leaves separators alone by default", () => {
        expect(toLatinDigits("۱٬۲۵۰٫۵")).toBe("1٬250٫5");
    });

    it("converts Arabic decimal/thousands separators when asked", () => {
        expect(toLatinDigits("۱٬۲۵۰٫۵", { separators: true })).toBe("1,250.5");
        expect(Number(toLatinDigits("۱۲٫۵", { separators: true }))).toBe(12.5);
    });

    it("is the inverse of toPersianDigits / toArabicDigits", () => {
        const { toPersianDigits, toArabicDigits } = require("../src");
        expect(toLatinDigits(toPersianDigits("2026-12-20"))).toBe("2026-12-20");
        expect(toLatinDigits(toArabicDigits("Price 999"))).toBe("Price 999");
    });
});
