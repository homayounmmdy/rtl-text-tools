import {
    BIDI,
    detectBidiOverride,
    fixRTL,
    getDirection,
    hasBidiOverride,
    isolate,
    isolateLTR,
    isolateRTL,
    sanitizeBidi,
    stripBidiMarks,
    wrapLTR,
    wrapRTL,
} from "../src";

const RLO = "\u202E";
const LRO = "\u202D";
const RLE = "\u202B";
const PDF = "\u202C";
const RLI = "\u2067";
const LRI = "\u2066";
const FSI = "\u2068";
const PDI = "\u2069";
const LRM = "\u200E";
const RLM = "\u200F";
const ALM = "\u061C";
const ZWNJ = "\u200C";

describe("Bidi isolates", () => {
    it("BIDI exposes FSI", () => {
        expect(BIDI.FSI).toBe(FSI);
    });

    it("isolate() wraps with RLI/LRI/FSI + PDI", () => {
        expect(isolate("سلام", "rtl")).toBe(RLI + "سلام" + PDI);
        expect(isolate("abc", "ltr")).toBe(LRI + "abc" + PDI);
        expect(isolate("abc", "auto")).toBe(FSI + "abc" + PDI);
        expect(isolate("abc")).toBe(FSI + "abc" + PDI);
    });

    it("isolateRTL / isolateLTR shorthands", () => {
        expect(isolateRTL("سلام")).toBe(RLI + "سلام" + PDI);
        expect(isolateLTR("v1.2.3")).toBe(LRI + "v1.2.3" + PDI);
    });

    it("handles empty / null input", () => {
        expect(isolate("")).toBe("");
        expect(isolateRTL(null)).toBeNull();
        expect(isolateLTR(undefined)).toBeUndefined();
    });

    it("wrapRTL / wrapLTR keep the legacy embedding by default", () => {
        expect(wrapRTL("مرحبا")).toBe(RLM + RLE + "مرحبا" + PDF);
        expect(wrapLTR("abc")).toBe(LRM + "\u202A" + "abc" + PDF);
    });

    it("wrapRTL / wrapLTR support { isolate: true }", () => {
        expect(wrapRTL("مرحبا", { isolate: true })).toBe(RLM + RLI + "مرحبا" + PDI);
        expect(wrapLTR("https://x.y", { isolate: true })).toBe(LRM + LRI + "https://x.y" + PDI);
        expect(wrapRTL("مرحبا", { isolate: false })).toBe(RLM + RLE + "مرحبا" + PDF);
    });

    it("fixRTL bidiMarkerStyle: 'isolate'", () => {
        expect(fixRTL("مرحبا", { addBidiMarkers: true, bidiMarkerStyle: "isolate" })).toBe(RLM + RLI + "مرحبا" + PDI);
        expect(fixRTL("مرحبا", { addBidiMarkers: true, bidiMarkerStyle: "embed" })).toBe(RLM + RLE + "مرحبا" + PDF);
        // bidiMarkerStyle alone does not add markers
        expect(fixRTL("مرحبا", { bidiMarkerStyle: "isolate" })).toBe("مرحبا");
    });
});

describe("stripBidiMarks", () => {
    it("removes every bidi control", () => {
        const all = [LRM, RLM, ALM, "\u202A", RLE, PDF, LRO, RLO, LRI, RLI, FSI, PDI].join("");
        expect(stripBidiMarks("a" + all + "b")).toBe("ab");
        expect(stripBidiMarks(wrapRTL("مرحبا"))).toBe("مرحبا");
        expect(stripBidiMarks(isolateLTR("x"))).toBe("x");
    });

    it("keeps ZWNJ and ZWJ", () => {
        expect(stripBidiMarks(`می${ZWNJ}روم`)).toBe(`می${ZWNJ}روم`);
        expect(stripBidiMarks("👨\u200D👩")).toBe("👨\u200D👩");
    });

    it("handles empty / null input", () => {
        expect(stripBidiMarks("")).toBe("");
        expect(stripBidiMarks(null)).toBeNull();
    });
});

describe("detectBidiOverride", () => {
    it("returns [] for clean or empty text", () => {
        expect(detectBidiOverride("سلام world 123")).toEqual([]);
        expect(detectBidiOverride("")).toEqual([]);
        expect(detectBidiOverride(null)).toEqual([]);
    });

    it("detects a spoofed file name (RLO)", () => {
        const name = "photo" + RLO + "gnp.exe";
        expect(detectBidiOverride(name)).toEqual([
            {
                index: 5,
                line: 1,
                column: 6,
                char: RLO,
                codePoint: "U+202E",
                abbr: "RLO",
                name: "RIGHT-TO-LEFT OVERRIDE",
                kind: "override",
            },
        ]);
    });

    it("reports positions with line and column (Trojan Source)", () => {
        const code = 'const ok = true;\nif (admin) { ' + RLO + LRI + '// check' + PDI + LRI + '\n}';
        const findings = detectBidiOverride(code);
        expect(findings.map((f) => f.abbr)).toEqual(["RLO", "LRI", "PDI", "LRI"]);
        expect(findings[0].line).toBe(2);
        expect(findings[0].column).toBe(14);
        expect(findings[0].index).toBe(code.indexOf(RLO));
    });

    it("classifies embeddings, isolates and pops", () => {
        const kinds = detectBidiOverride(RLE + "x" + PDF + FSI + "y" + PDI).map((f) => f.kind);
        expect(kinds).toEqual(["embedding", "pop", "isolate", "pop"]);
    });

    it("ignores marks unless includeMarks is set", () => {
        expect(detectBidiOverride(LRM + RLM + ALM)).toEqual([]);
        const marks = detectBidiOverride(LRM + RLM + ALM, { includeMarks: true });
        expect(marks.map((f) => f.abbr)).toEqual(["LRM", "RLM", "ALM"]);
        expect(marks[2].codePoint).toBe("U+061C");
        expect(marks.every((f) => f.kind === "mark")).toBe(true);
    });
});

describe("hasBidiOverride", () => {
    it("is true only for reordering controls", () => {
        expect(hasBidiOverride("a" + RLO + "b")).toBe(true);
        expect(hasBidiOverride("a" + LRI + "b" + PDI)).toBe(true);
        expect(hasBidiOverride("a" + LRM + "b")).toBe(false);
        expect(hasBidiOverride("سلام")).toBe(false);
        expect(hasBidiOverride("")).toBe(false);
    });

    it("is stable across repeated calls (no lastIndex leaks)", () => {
        for (let i = 0; i < 3; i++) expect(hasBidiOverride("x" + RLO)).toBe(true);
    });
});

describe("sanitizeBidi", () => {
    it("removes overrides, embeddings and isolates", () => {
        expect(sanitizeBidi("photo" + RLO + "gnp.exe")).toBe("photognp.exe");
        expect(sanitizeBidi(RLE + "a" + PDF + LRI + "b" + PDI + LRO)).toBe("ab");
    });

    it("keeps marks unless includeMarks is set", () => {
        expect(sanitizeBidi("a" + LRM + "b")).toBe("a" + LRM + "b");
        expect(sanitizeBidi("a" + LRM + "b" + RLO, { includeMarks: true })).toBe("ab");
    });

    it("escapes visibly in escape mode", () => {
        expect(sanitizeBidi("photo" + RLO + "gnp.exe", { mode: "escape" })).toBe("photo<U+202E>gnp.exe");
        expect(sanitizeBidi("a" + LRM, { mode: "escape", includeMarks: true })).toBe("a<U+200E>");
    });

    it("keeps ZWNJ and handles empty input", () => {
        expect(sanitizeBidi(`می${ZWNJ}روم`)).toBe(`می${ZWNJ}روم`);
        expect(sanitizeBidi("")).toBe("");
        expect(sanitizeBidi(null)).toBeNull();
    });
});

describe("getDirection", () => {
    describe("first-strong (default)", () => {
        it.each([
            ["سلام world", "rtl"],
            ["Hello سلام", "ltr"],
            ["123 سلام", "rtl"],
            ["۱۲۳ hello", "ltr"],
            ["  «شلום»", "rtl"],
            ["שלום", "rtl"],
            ["Привет", "ltr"],
            ["日本語", "ltr"],
            ["123 !? ۴۵۶", "neutral"],
            ["👍🏽", "neutral"],
            ["", "neutral"],
        ])("%s → %s", (text, expected) => {
            expect(getDirection(text)).toBe(expected);
        });

        it("ignores harakat and bidi marks before the first letter", () => {
            expect(getDirection("\u064E" + LRM + "abc")).toBe("ltr");
        });

        it("handles null / undefined", () => {
            expect(getDirection(null)).toBe("neutral");
            expect(getDirection(undefined)).toBe("neutral");
        });
    });

    describe("ratio", () => {
        it("returns the majority direction", () => {
            expect(getDirection("این یک متن فارسی با کلمه API است", { strategy: "ratio" })).toBe("rtl");
            expect(getDirection("This is English with one word سلام in it", { strategy: "ratio" })).toBe("ltr");
        });

        it("returns mixed for balanced text", () => {
            expect(getDirection("سلام hello", { strategy: "ratio" })).toBe("mixed");
        });

        it("respects mixedThreshold", () => {
            const text = "این یک API است"; // 8 RTL vs 3 LTR letters
            expect(getDirection(text, { strategy: "ratio" })).toBe("rtl");
            expect(getDirection(text, { strategy: "ratio", mixedThreshold: 0.2 })).toBe("mixed");
            expect(getDirection("سلام hello", { strategy: "ratio", mixedThreshold: 0 })).toBe("mixed");
            expect(getDirection("سلام", { strategy: "ratio", mixedThreshold: 0 })).toBe("rtl");
            // clamped to 0.5
            expect(getDirection("سلام hello", { strategy: "ratio", mixedThreshold: 5 })).toBe("ltr");
            expect(getDirection("سلام hello", { strategy: "ratio", mixedThreshold: -1 })).toBe("mixed");
        });

        it("returns neutral without strong letters", () => {
            expect(getDirection("123 456", { strategy: "ratio" })).toBe("neutral");
        });
    });
});
