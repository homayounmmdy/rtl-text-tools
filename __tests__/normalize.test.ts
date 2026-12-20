import { normalizeForSearch } from "../src";

describe("normalizeForSearch", () => {
    it("handles empty, null and undefined input", () => {
        expect(normalizeForSearch("")).toBe("");
        expect(normalizeForSearch(null)).toBeNull();
        expect(normalizeForSearch(undefined)).toBeUndefined();
    });

    it("unifies Arabic Yeh/Kaf to Persian by default", () => {
        expect(normalizeForSearch("كتاب عربي")).toBe("کتاب عربی");
        expect(normalizeForSearch("مصطفى")).toBe("مصطفی");
    });

    it("can unify to Arabic letters instead", () => {
        expect(normalizeForSearch("کتاب فارسی", { letters: "arabic" })).toBe("كتاب فارسي");
    });

    it("makes Persian and Arabic spellings match", () => {
        expect(normalizeForSearch("كيك")).toBe(normalizeForSearch("کیک"));
    });

    it("removes harakat, superscript alef and Quranic marks", () => {
        expect(normalizeForSearch("كِتَابٌ")).toBe("کتاب");
        expect(normalizeForSearch("هٰذا")).toBe("هذا");
        expect(normalizeForSearch("الرَّحْمَٰنِ")).toBe("الرحمن");
    });

    it("removes tatweel (kashida)", () => {
        expect(normalizeForSearch("مـــحـمـد")).toBe("محمد");
    });

    it("turns ZWNJ into a space by default, or removes it", () => {
        expect(normalizeForSearch("می\u200Cروم")).toBe("می روم");
        expect(normalizeForSearch("می\u200Cروم", { zwnj: "remove" })).toBe("میروم");
    });

    it("removes bidi marks and ZWJ", () => {
        expect(normalizeForSearch("\u200F\u202Bسلام\u202C\u2066x\u2069")).toBe("سلامx");
        expect(normalizeForSearch("ab\u200Dc")).toBe("abc");
    });

    it("unifies digits", () => {
        expect(normalizeForSearch("۱۲۳ ٤٥٦ 789")).toBe("123 456 789");
    });

    it("unifies Alef variants by default", () => {
        expect(normalizeForSearch("أحمد إبراهيم آب ٱلله")).toBe("احمد ابراهیم اب الله");
        expect(normalizeForSearch("آب", { alef: false })).toBe("آب");
    });

    it("only unifies Teh Marbuta when asked", () => {
        expect(normalizeForSearch("مدرسة")).toBe("مدرسة");
        expect(normalizeForSearch("مدرسة", { tehMarbuta: true })).toBe("مدرسه");
    });

    it("collapses whitespace, trims and lower-cases", () => {
        expect(normalizeForSearch("  Hello\t\n  WORLD  ")).toBe("hello world");
        expect(normalizeForSearch("ABC", { lowercase: false })).toBe("ABC");
    });

    it("folds presentation forms and full-width letters (NFKC)", () => {
        expect(normalizeForSearch("\uFEFB")).toBe("لا"); // ﻻ ligature
        expect(normalizeForSearch("ＡＢＣ")).toBe("abc");
    });

    it("produces the same key for differently typed queries", () => {
        const a = normalizeForSearch("كتابِ‌هاي من ۱۴۰۳");
        const b = normalizeForSearch("کتاب های  من 1403");
        expect(a).toBe(b);
    });
});
