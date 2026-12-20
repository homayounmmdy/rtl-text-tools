import fixRTL, {
    detectMinorLanguage,
    hasPashto,
    hasUyghur,
    normalizeKurdishChars,
    normalizePashtoChars,
} from "../src";

describe("fixRTL — new languages (v1.4)", () => {
    describe("dari", () => {
        it("uses Persian digits, punctuation and Persian letters", () => {
            expect(fixRTL("سلام, عدد 123...", { lang: "dari" })).toBe("...سلام، عدد ۱۲۳");
            expect(fixRTL("كابل", "dari")).toBe("کابل");
            expect(fixRTL("علي", { lang: "dari" })).toBe("علی");
        });

        it("supports the Persian options", () => {
            expect(fixRTL("عدد 12.5", { lang: "dari", fixPersianDecimal: true })).toBe("عدد ۱۲٫۵");
            // also fixed for Persian: the decimal separator works after digit conversion
            expect(fixRTL("عدد 12.5", { fixPersianDecimal: true })).toBe("عدد ۱۲٫۵");
            expect(fixRTL("نسخه 1.2.3", { fixPersianDecimal: true })).toBe("نسخه ۱.۲.۳");
            expect(fixRTL("مدرسة", { lang: "dari", normalizeTehMarbuta: false })).toBe("مدرسة");
            expect(fixRTL("كِتاب", { lang: "dari", removeDiacritics: true })).toBe("کتاب");
            expect(fixRTL("كابل", { lang: "dari", normalizePersianChars: false })).toBe("كابل");
        });
    });

    describe("pashto", () => {
        it("uses Persian digits and RTL punctuation", () => {
            expect(fixRTL("ښه, 123?", { lang: "pashto" })).toBe("ښه، ۱۲۳؟");
        });

        it("normalizes Kaf but keeps Pashto Yeh letters", () => {
            const yehs = "ی ي ې ۍ ئ";
            expect(fixRTL("كور " + yehs, { lang: "pashto" })).toBe("کور " + yehs);
            expect(fixRTL("كور", { lang: "pashto", normalizeLetters: false })).toBe("كور");
        });

        it("keeps Pashto-specific letters intact", () => {
            const letters = "ټ ډ ړ ږ ښ ګ ڼ ځ څ";
            expect(fixRTL(letters, "pashto")).toBe(letters);
        });
    });

    describe("kurdish (Sorani)", () => {
        it("uses Arabic-Indic digits and normalizes Yeh/Kaf", () => {
            expect(fixRTL("كوردي 2024", { lang: "kurdish" })).toBe("کوردی ٢٠٢٤");
        });

        it("keeps Kurdish letters", () => {
            const text = "زۆر سوپاس بۆ ئێوە ڵ ڕ ڤ";
            expect(fixRTL(text, "kurdish")).toBe(text);
        });

        it("can skip letter normalization", () => {
            expect(fixRTL("كوردي", { lang: "kurdish", normalizeLetters: false })).toBe("كوردي");
        });
    });

    describe("sindhi", () => {
        it("uses Persian digits and does not touch letters", () => {
            expect(fixRTL("سنڌي ڪتاب 12", { lang: "sindhi" })).toBe("سنڌي ڪتاب ۱۲");
            expect(fixRTL("ي ک ڪ ك", { lang: "sindhi" })).toBe("ي ک ڪ ك");
        });

        it("can remove diacritics", () => {
            expect(fixRTL("سِنڌي", { lang: "sindhi", removeDiacritics: true })).toBe("سنڌي");
        });
    });

    it("leaves non-RTL text unchanged for every new language", () => {
        for (const lang of ["dari", "pashto", "kurdish", "sindhi"] as const) {
            expect(fixRTL("Hello 123", { lang })).toBe("Hello 123");
        }
    });

    it("respects convertDigits: false for the new languages", () => {
        expect(fixRTL("کوردی 12", { lang: "kurdish", convertDigits: false })).toBe("کوردی 12");
        expect(fixRTL("ښه 12", { lang: "pashto", convertDigits: false })).toBe("ښه 12");
    });
});

describe("Minor language helpers (v1.4)", () => {
    it("detectMinorLanguage is exported and works", () => {
        expect(detectMinorLanguage("زۆر سوپاس بۆ ئێوە")).toBe("kurdish");
        expect(detectMinorLanguage("ښه راغلاست، ګرانه")).toBe("pashto");
        expect(detectMinorLanguage("سنڌي ڪتاب ڏيو")).toBe("sindhi");
        expect(detectMinorLanguage("سلام")).toBe("unknown");
        expect(detectMinorLanguage("")).toBe("unknown");
        expect(detectMinorLanguage("ښ")).toBe("unknown"); // below the threshold
    });

    it("hasSindhi recognises more Sindhi letters", () => {
        const { hasSindhi } = require("../src");
        for (const ch of ["ڊ", "ڌ", "ڍ", "ڏ", "ٽ", "ڦ", "ڪ", "ڱ"]) expect(hasSindhi(ch)).toBe(true);
    });

    it("hasPashto recognises ګ ڼ ۍ ې", () => {
        for (const ch of ["ګ", "ڼ", "ۍ", "ې"]) expect(hasPashto(ch)).toBe(true);
        expect(hasUyghur("ې")).toBe(true); // shared letter
    });

    it("normalizeKurdishChars", () => {
        expect(normalizeKurdishChars("كوردي مصطفى")).toBe("کوردی مصطفی");
        expect(normalizeKurdishChars("")).toBe("");
        expect(normalizeKurdishChars(null)).toBeNull();
    });

    it("normalizePashtoChars", () => {
        expect(normalizePashtoChars("كور ي")).toBe("کور ي");
        expect(normalizePashtoChars("")).toBe("");
        expect(normalizePashtoChars(undefined)).toBeUndefined();
    });
});
