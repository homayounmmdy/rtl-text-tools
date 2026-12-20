/**
 * @jest-environment node
 */
import { readFileSync } from "fs";
import { join } from "path";
import * as api from "../src";
import { VERSION } from "../src/version";

const pkg = JSON.parse(readFileSync(join(__dirname, "..", "package.json"), "utf8"));

describe("package metadata", () => {
    it("VERSION matches package.json", () => {
        expect(VERSION).toBe(pkg.version);
        expect(api.VERSION).toBe(pkg.version);
    });

    it("does not claim IE11 support", () => {
        expect(pkg.description).not.toMatch(/IE ?11/i);
        expect(pkg.keywords).not.toContain("ie11");
    });

    it("exposes both import and require for the main entry points", () => {
        for (const sub of [".", "./mcp", "./react"]) {
            expect(pkg.exports[sub].import.types).toMatch(/^\.\/dist\/esm\/.*\.d\.ts$/);
            expect(pkg.exports[sub].require.types).toMatch(/^\.\/dist\/cjs\/.*\.d\.ts$/);
        }
        expect(pkg.exports["./stylelint"].import).toBeDefined();
    });

    it("keeps the rtl-text-tools-mcp binary and adds the CLI", () => {
        expect(pkg.bin["rtl-text-tools-mcp"]).toBe("./dist/esm/bin.js");
        expect(pkg.bin["rtl-text-tools"]).toBe("./dist/esm/cli-bin.js");
    });

    it("keeps React and Stylelint optional", () => {
        expect(pkg.peerDependenciesMeta.react.optional).toBe(true);
        expect(pkg.peerDependenciesMeta.stylelint.optional).toBe(true);
        expect(pkg.dependencies.react).toBeUndefined();
    });

    it("lists only binaries as side-effectful (tree-shaking)", () => {
        expect(pkg.sideEffects.every((f: string) => /bin\.js$/.test(f))).toBe(true);
    });
});

describe("public API", () => {
    it.each([
        "fixRTL", "hasRTL", "fixBrackets", "fixBracketsArabic", "detectMinorLanguage",
        "toLatinDigits", "fixZWNJ", "getDirection", "normalizeForSearch", "isolate", "isolateRTL",
        "isolateLTR", "stripBidiMarks", "detectBidiOverride", "hasBidiOverride", "sanitizeBidi",
        "numberToWords", "formatMoney", "fixKeyboardLayout", "truncate", "slugify", "compareFa",
        "sortFa", "splitGraphemes", "normalizeKurdishChars", "normalizePashtoChars",
    ])("exports %s", (name) => {
        expect(typeof (api as any)[name]).toBe("function");
    });

    it("does not export a non-existent fixBracket (README typo fixed)", () => {
        expect((api as any).fixBracket).toBeUndefined();
    });

    it("default export is fixRTL", () => {
        expect(api.default).toBe(api.fixRTL);
    });
});
