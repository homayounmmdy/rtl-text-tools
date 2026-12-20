/**
 * @jest-environment node
 */
import { spawnSync } from "child_process";
import { existsSync } from "fs";
import { join } from "path";
import { LOGICAL_PROPERTY_MAP, suggestLogical } from "../src/logical-properties";

describe("suggestLogical (rule logic)", () => {
    it.each([
        ["margin-left", "margin-inline-start"],
        ["margin-right", "margin-inline-end"],
        ["padding-left", "padding-inline-start"],
        ["padding-right", "padding-inline-end"],
        ["border-left", "border-inline-start"],
        ["border-right-color", "border-inline-end-color"],
        ["left", "inset-inline-start"],
        ["right", "inset-inline-end"],
        ["border-top-left-radius", "border-start-start-radius"],
        ["border-bottom-right-radius", "border-end-end-radius"],
        ["scroll-padding-left", "scroll-padding-inline-start"],
        ["MARGIN-LEFT", "margin-inline-start"],
    ])("%s → %s", (prop, to) => {
        expect(suggestLogical(prop, "0")).toEqual({ kind: "property", from: prop, to });
    });

    it.each([
        ["text-align", "left", "start"],
        ["text-align", "right", "end"],
        ["float", "left", "inline-start"],
        ["float", "right", "inline-end"],
        ["clear", "Right", "inline-end"],
        ["text-align", "right !important", "end"],
    ])("%s: %s → %s", (prop, value, to) => {
        const s = suggestLogical(prop, value);
        expect(s && s.kind).toBe("value");
        expect(s && s.to).toBe(to);
    });

    it("ignores direction-agnostic declarations", () => {
        expect(suggestLogical("margin", "0 8px")).toBeNull();
        expect(suggestLogical("margin-top", "8px")).toBeNull();
        expect(suggestLogical("text-align", "center")).toBeNull();
        expect(suggestLogical("float", "none")).toBeNull();
        expect(suggestLogical("text-align", "left-ish")).toBeNull();
        expect(suggestLogical("", "x")).toBeNull();
        expect(suggestLogical("text-align", undefined)).toBeNull();
    });

    it("supports ignoreProperties and checkValues options", () => {
        expect(suggestLogical("left", "0", { ignoreProperties: ["LEFT"] })).toBeNull();
        expect(suggestLogical("text-align", "left", { checkValues: false })).toBeNull();
        expect(suggestLogical("margin-left", "0", { checkValues: false })).not.toBeNull();
    });

    it("maps every physical property to a distinct logical one", () => {
        const values = Object.keys(LOGICAL_PROPERTY_MAP).map((k) => LOGICAL_PROPERTY_MAP[k]);
        expect(new Set(values).size).toBe(values.length);
    });
});

// ─── Real Stylelint run (stylelint is ESM-only and needs Node 22+) ──────────
const nodeMajor = parseInt(process.versions.node.split(".")[0], 10);
const pluginPath = join(__dirname, "..", "dist", "esm", "stylelint.js");
const canRun = nodeMajor >= 22 && existsSync(pluginPath);

(canRun ? describe : describe.skip)("Stylelint plugin (integration)", () => {
    const script = `
        import stylelint from "stylelint";
        const pluginPath = process.argv[1];
        const code = process.argv[2];
        const fix = process.argv[3] === "fix";
        const secondary = process.argv[4] ? JSON.parse(process.argv[4]) : undefined;
        const rule = secondary ? [true, secondary] : true;
        const res = await stylelint.lint({
            code,
            fix,
            config: { plugins: [pluginPath], rules: { "rtl-text-tools/use-logical-properties": rule } },
        });
        const r = res.results[0];
        console.log(JSON.stringify({
            warnings: r.warnings.map((w) => ({ rule: w.rule, text: w.text, line: w.line })),
            invalid: r.invalidOptionWarnings.map((w) => w.text),
            code: res.code,
        }));
    `;
    const lint = (code: string, fix = false, secondary?: object) => {
        const r = spawnSync(process.execPath, ["--input-type=module", "-e", script, pluginPath, code, fix ? "fix" : "", secondary ? JSON.stringify(secondary) : ""], {
            encoding: "utf8",
            cwd: join(__dirname, ".."),
        });
        if (r.status !== 0) throw new Error(r.stderr);
        return JSON.parse(r.stdout);
    };

    it("reports physical properties and values", () => {
        const out = lint(".a { margin-left: 8px; text-align: right; padding: 0; }");
        expect(out.warnings).toEqual([
            { rule: "rtl-text-tools/use-logical-properties", text: 'Use logical property "margin-inline-start" instead of "margin-left" (RTL-safe) (rtl-text-tools/use-logical-properties)', line: 1 },
            { rule: "rtl-text-tools/use-logical-properties", text: 'Use "text-align: end" instead of "text-align: right" (RTL-safe) (rtl-text-tools/use-logical-properties)', line: 1 },
        ]);
    });

    it("auto-fixes with fix: true", () => {
        const out = lint(".a { margin-left: 8px; float: left; border-top-right-radius: 4px; }", true);
        expect(out.warnings).toEqual([]);
        expect(out.code).toBe(".a { margin-inline-start: 8px; float: inline-start; border-start-end-radius: 4px; }");
    });

    it("respects stylelint-disable comments and secondary options", () => {
        expect(lint("/* stylelint-disable-next-line */\n.a { left: 0; }").warnings).toEqual([]);
        expect(lint(".a { left: 0; text-align: left; }", false, { ignoreProperties: ["left"], checkValues: false }).warnings).toEqual([]);
    });

    it("rejects invalid options", () => {
        const out = lint(".a { left: 0; }", false, { checkValues: "nope" });
        expect(out.invalid.length).toBeGreaterThan(0);
    });
});
