import { compareFa, slugify, sortFa, splitGraphemes, truncate } from "../src";

describe("splitGraphemes", () => {
    it.each([true, false])("keeps clusters together (useIntl=%s)", (useIntl) => {
        expect(splitGraphemes("سلامِ 👍🏽", useIntl)).toEqual(["س", "ل", "ا", "مِ", " ", "👍🏽"]);
        expect(splitGraphemes("👨\u200D👩\u200D👧", useIntl)).toEqual(["👨\u200D👩\u200D👧"]);
        expect(splitGraphemes("e\u0301x", useIntl)).toEqual(["e\u0301", "x"]);
        expect(splitGraphemes("a\r\nb", useIntl)).toEqual(["a", "\r\n", "b"]);
    });

    it("returns [] for empty input", () => {
        expect(splitGraphemes("")).toEqual([]);
        expect(splitGraphemes(null)).toEqual([]);
    });

    it("falls back when Intl.Segmenter is missing", () => {
        const original = (Intl as any).Segmenter;
        (Intl as any).Segmenter = undefined;
        try {
            expect(splitGraphemes("a😀b")).toEqual(["a", "😀", "b"]);
        } finally {
            (Intl as any).Segmenter = original;
        }
    });
});

describe("truncate", () => {
    it("handles empty, null and undefined input", () => {
        expect(truncate("", 5)).toBe("");
        expect(truncate(null, 5)).toBeNull();
        expect(truncate(undefined, 5)).toBeUndefined();
    });

    it("returns the text unchanged when it fits", () => {
        expect(truncate("سلام", 4)).toBe("سلام");
        expect(truncate("سلام", 10)).toBe("سلام");
    });

    it("cuts at a word boundary and counts the ellipsis", () => {
        expect(truncate("این یک متن طولانی است", 12)).toBe("این یک متن…");
        expect(truncate("Hello wonderful world", 12)).toBe("Hello…");
        expect(truncate("سلام دنیا", 7, { ellipsis: "..." })).toBe("سلام...");
    });

    it("falls back to a grapheme cut for a single long word", () => {
        expect(truncate("Supercalifragilistic", 8)).toBe("Superca…");
    });

    it("can cut mid-word when wordBoundary is false", () => {
        expect(truncate("Hello wonderful world", 12, { wordBoundary: false })).toBe("Hello wonde…");
    });

    it.each([true, false])("never splits emoji or harakat (useIntl=%s)", (useIntl) => {
        expect(truncate("👍🏽👍🏽👍🏽👍🏽", 3, { useIntl })).toBe("👍🏽👍🏽…");
        expect(truncate("مِمِمِمِمِ", 3, { useIntl })).toBe("مِمِ…");
    });

    it("drops trailing spaces, ZWNJ and separators before the ellipsis", () => {
        expect(truncate("کتاب\u200Cها و دفترها", 6)).toBe("کتاب…");
        expect(truncate("سلام، دنیا زیبا", 9)).toBe("سلام…");
    });

    it("handles tiny limits", () => {
        expect(truncate("Hello", 1)).toBe("…");
        expect(truncate("Hello", 0)).toBe("");
        expect(truncate("Hello", 2, { ellipsis: "..." })).toBe("..");
    });

    it("supports a custom / empty ellipsis", () => {
        expect(truncate("Hello world", 5, { ellipsis: "" })).toBe("Hello");
    });
});

describe("slugify", () => {
    it("handles empty, null and undefined input", () => {
        expect(slugify("")).toBe("");
        expect(slugify(null)).toBeNull();
        expect(slugify(undefined)).toBeUndefined();
    });

    it("keeps Persian and Arabic letters", () => {
        expect(slugify("سلام دنیا!")).toBe("سلام-دنیا");
        expect(slugify("مرحبا بالعالم؟")).toBe("مرحبا-بالعالم");
        expect(slugify("שלום עולם")).toBe("שלום-עולם");
    });

    it("converts digits, ZWNJ and removes harakat / tatweel / bidi marks", () => {
        expect(slugify("کتاب‌های من ۱۴۰۳")).toBe("کتاب-های-من-1403");
        expect(slugify("مُـحَـمَّد ٣")).toBe("محمد-3");
        expect(slugify("\u202Bسلام\u202C")).toBe("سلام");
    });

    it("keeps آ intact while stripping Latin accents", () => {
        expect(slugify("آب و هوا")).toBe("آب-و-هوا");
        expect(slugify("Café Déjà Vu")).toBe("cafe-deja-vu");
    });

    it("supports separator, lowercase and maxLength options", () => {
        expect(slugify("Hello World", { separator: "_" })).toBe("hello_world");
        expect(slugify("Hello World", { lowercase: false })).toBe("Hello-World");
        expect(slugify("one two three", { maxLength: 9 })).toBe("one-two");
        expect(slugify("one two three", { maxLength: 7 })).toBe("one-two");
        expect(slugify("abcdefgh", { maxLength: 4 })).toBe("abcd");
    });

    it("returns an empty slug for punctuation-only input", () => {
        expect(slugify("!!! ؟؟ ...")).toBe("");
    });
});

describe("compareFa / sortFa", () => {
    const words = ["گل", "کتاب", "پدر", "بابا", "چای", "جام", "ژاله", "زرد", "آب", "اسب", "یک", "وای", "هوا"];
    const expected = ["آب", "اسب", "بابا", "پدر", "جام", "چای", "زرد", "ژاله", "کتاب", "گل", "وای", "هوا", "یک"];

    it.each([true, false])("sorts in Persian alphabetical order (useIntl=%s)", (useIntl) => {
        expect(sortFa(words, { useIntl })).toEqual(expected);
        expect(words.slice().sort((a, b) => compareFa(a, b, { useIntl }))).toEqual(expected);
    });

    it("default code-unit sort is wrong (sanity check)", () => {
        expect(words.slice().sort()).not.toEqual(expected);
    });

    it.each([true, false])("treats Arabic ي/ك like ی/ک (useIntl=%s)", (useIntl) => {
        expect(sortFa(["كتاب", "پدر", "گل"], { useIntl })).toEqual(["پدر", "كتاب", "گل"]);
    });

    it("fallback ignores ZWNJ and harakat, unifies digits and puts Latin last", () => {
        expect(compareFa("کتاب\u200Cها", "کتابها", { useIntl: false })).not.toBe(0); // tie-break is deterministic
        expect(sortFa(["b", "ب", "۲", "1", " x"], { useIntl: false })).toEqual([" x", "1", "۲", "ب", "b"]);
        expect(compareFa("كِتاب", "کتاب", { useIntl: false })).not.toBe(0);
        expect(Math.sign(compareFa("کت", "کتاب", { useIntl: false }))).toBe(-1);
        expect(compareFa("abc", "abc", { useIntl: false })).toBe(0);
    });

    it("supports key and descending options without mutating the input", () => {
        const people = [{ name: "ژاله" }, { name: "زهرا" }, { name: "پریا" }];
        const copy = people.slice();
        expect(sortFa(people, { key: (p) => p.name }).map((p) => p.name)).toEqual(["پریا", "زهرا", "ژاله"]);
        expect(sortFa(people, { key: (p) => p.name, descending: true }).map((p) => p.name)).toEqual(["ژاله", "زهرا", "پریا"]);
        expect(people).toEqual(copy);
    });

    it("handles null-ish values", () => {
        expect(sortFa(null)).toEqual([]);
        expect(compareFa(null, "a")).toBeLessThan(0);
    });
});
