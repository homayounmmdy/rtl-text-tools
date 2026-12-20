import { fixZWNJ, ZWNJ, fixRTL } from "../src";

const Z = "\u200C";
const show = (s: string) => s.replace(/\u200C/g, "<ZWNJ>");

describe("fixZWNJ", () => {
    it("handles empty, null and undefined input", () => {
        expect(fixZWNJ("")).toBe("");
        expect(fixZWNJ(null)).toBeNull();
        expect(fixZWNJ(undefined)).toBeUndefined();
    });

    it("exports the ZWNJ constant", () => {
        expect(ZWNJ).toBe("\u200C");
    });

    describe("prefixes می / نمی", () => {
        it.each([
            ["می روم", `می${Z}روم`],
            ["نمی دانم", `نمی${Z}دانم`],
            ["مي روم", `مي${Z}روم`], // Arabic Yeh
            ["او می خواهد برود", `او می${Z}خواهد برود`],
            ["می روم و می خورم", `می${Z}روم و می${Z}خورم`],
            ["می   روم", `می${Z}روم`], // several spaces
        ])("%s", (input, expected) => {
            expect(show(fixZWNJ(input))).toBe(show(expected));
        });

        it("does not touch words that merely end in «می»", () => {
            expect(fixZWNJ("رسمی روم")).toBe("رسمی روم");
            expect(fixZWNJ("علمی است")).toBe("علمی است");
        });

        it("does not join before function words or across line breaks", () => {
            expect(fixZWNJ("نمی از باران")).toBe("نمی از باران");
            expect(fixZWNJ("می\nروم")).toBe("می\nروم");
        });

        it("keeps an existing correct half-space", () => {
            expect(fixZWNJ(`می${Z}روم`)).toBe(`می${Z}روم`);
        });
    });

    describe("plurals ها / های", () => {
        it.each([
            ["کتاب ها", `کتاب${Z}ها`],
            ["کتاب های من", `کتاب${Z}های من`],
            ["کتاب هایی", `کتاب${Z}هایی`],
            ["کتاب هایم", `کتاب${Z}هایم`],
            ["کتاب هایشان", `کتاب${Z}هایشان`],
            ["خانه ها", `خانه${Z}ها`],
            ["آن ها", `آن${Z}ها`],
            ["این ها", `این${Z}ها`],
            [`کتاب${Z}خانه ها`, `کتاب${Z}خانه${Z}ها`],
        ])("%s", (input, expected) => {
            expect(show(fixZWNJ(input))).toBe(show(expected));
        });

        it("is conservative", () => {
            expect(fixZWNJ("در ها")).toBe("در ها"); // در = in / door: ambiguous
            expect(fixZWNJ("ها ها ها")).toBe("ها ها ها");
            expect(fixZWNJ("و ها")).toBe("و ها");
            expect(fixZWNJ("کتابها")).toBe("کتابها"); // no dictionary splitting
            expect(fixZWNJ("کتاب هاشمی")).toBe("کتاب هاشمی"); // not a suffix
            expect(fixZWNJ("hello ها")).toBe("hello ها");
        });
    });

    describe("comparatives تر / ترین", () => {
        it.each([
            ["بزرگ تر", `بزرگ${Z}تر`],
            ["بزرگ ترین", `بزرگ${Z}ترین`],
            ["بزرگ تر و کوچک تر", `بزرگ${Z}تر و کوچک${Z}تر`],
            ["زیبا ترین شهر", `زیبا${Z}ترین شهر`],
        ])("%s", (input, expected) => {
            expect(show(fixZWNJ(input))).toBe(show(expected));
        });

        it("does not touch words starting with تر", () => {
            expect(fixZWNJ("بزرگ ترک")).toBe("بزرگ ترک");
            expect(fixZWNJ("شهر تهران")).toBe("شهر تهران");
        });
    });

    describe("cleanup", () => {
        it("collapses duplicate ZWNJs", () => {
            expect(show(fixZWNJ(`کتاب${Z}${Z}${Z}ها`))).toBe(show(`کتاب${Z}ها`));
        });

        it("removes ZWNJs at the edges and next to spaces", () => {
            expect(show(fixZWNJ(`${Z}سلام${Z}${Z} `))).toBe("سلام ");
            expect(show(fixZWNJ(`سلام${Z} دنیا`))).toBe("سلام دنیا");
            expect(show(fixZWNJ(`سلام ${Z}دنیا`))).toBe("سلام دنیا");
        });

        it("removes ZWNJs next to punctuation and digits", () => {
            expect(show(fixZWNJ(`کتاب${Z}.`))).toBe("کتاب.");
            expect(show(fixZWNJ(`کتاب${Z}،`))).toBe("کتاب،");
            expect(show(fixZWNJ(`۱۲${Z}۳`))).toBe("۱۲۳");
        });

        it("keeps ZWNJs between letters of other scripts", () => {
            const hindi = "क्\u200Cष";
            expect(fixZWNJ(hindi)).toBe(hindi);
        });

        it("fixes a misplaced ZWNJ before applying the prefix rule", () => {
            expect(show(fixZWNJ(`می${Z} روم`))).toBe(show(`می${Z}روم`));
        });
    });

    describe("options", () => {
        it("can disable each rule", () => {
            expect(fixZWNJ("می روم", { prefixes: false })).toBe("می روم");
            expect(fixZWNJ("کتاب ها", { plurals: false })).toBe("کتاب ها");
            expect(fixZWNJ("بزرگ تر", { comparatives: false })).toBe("بزرگ تر");
            expect(fixZWNJ(`${Z}سلام`, { cleanup: false })).toBe(`${Z}سلام`);
        });
    });

    describe("fixRTL integration", () => {
        it("is off by default", () => {
            expect(fixRTL("می روم")).toBe("می روم");
        });

        it("runs with fixZWNJ: true for Persian and Dari", () => {
            expect(show(fixRTL("می روم", { fixZWNJ: true }))).toBe(show(`می${Z}روم`));
            expect(show(fixRTL("کتاب ها", { lang: "dari", fixZWNJ: true }))).toBe(show(`کتاب${Z}ها`));
        });
    });
});
