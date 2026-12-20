#!/usr/bin/env node
// Packs the library, installs the tarball into a throw-away project and checks
// that it really works the way consumers use it:
//   - require() and import of every entry point (CJS + ESM)
//   - TypeScript types resolve for both module systems (node16 resolution)
//   - both binaries run (CLI + MCP server)
//   - the core entry point does not pull in MCP / React / Stylelint (tree-shaking)
//
// Run after `npm run build`:  npm run smoke
import { execFileSync, spawn } from "node:child_process";
import { mkdtempSync, writeFileSync, readFileSync, rmSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
const nodeMajor = parseInt(process.versions.node.split(".")[0], 10);
const npm = process.platform === "win32" ? "npm.cmd" : "npm";
const work = mkdtempSync(join(tmpdir(), "rtl-text-tools-smoke-"));
let failures = 0;

function step(name, fn) {
  try {
    fn();
    console.log("  ✓ " + name);
  } catch (e) {
    failures++;
    console.error("  ✗ " + name + "\n" + String((e && (e.stderr || e.stdout || e.message)) || e));
  }
}

function run(cmd, args, opts = {}) {
  return execFileSync(cmd, args, { cwd: work, encoding: "utf8", stdio: ["pipe", "pipe", "pipe"], ...opts });
}

function assertEqual(actual, expected, label) {
  if (actual !== expected) throw new Error(`${label}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
}

console.log(`Smoke-testing ${pkg.name}@${pkg.version} in ${work}`);

// ── 1. Pack & install ───────────────────────────────────────────────────────
const packOut = execFileSync(npm, ["pack", "--json", "--ignore-scripts", "--pack-destination", work], { cwd: root, encoding: "utf8" });
const packInfo = JSON.parse(packOut)[0];
const tarball = join(work, packInfo.filename);
const files = packInfo.files.map((f) => f.path);

step("tarball contains both builds and no tests/sources", () => {
  for (const f of ["dist/esm/index.js", "dist/cjs/index.js", "dist/esm/package.json", "dist/cjs/package.json", "dist/esm/cli-bin.js", "dist/esm/bin.js", "dist/esm/react.js", "dist/esm/stylelint.js", "README.md", "LICENSE"]) {
    if (!files.includes(f)) throw new Error("missing " + f);
  }
  const bad = files.filter((f) => f.startsWith("src/") || f.startsWith("__tests__/") || f.startsWith("scripts/"));
  if (bad.length) throw new Error("unexpected files: " + bad.join(", "));
});

writeFileSync(join(work, "package.json"), JSON.stringify({ name: "smoke", private: true, version: "0.0.0" }));
const extras = ["react@19", "react-dom@19", "@types/react@19"];
if (nodeMajor >= 22) extras.push("stylelint@" + pkg.devDependencies.stylelint);
run(npm, ["install", tarball, ...extras, "--no-audit", "--no-fund", "--prefer-offline", "--loglevel=error"]);

// ── 2. CommonJS ─────────────────────────────────────────────────────────────
writeFileSync(join(work, "test.cjs"), `
const assert = require("node:assert");
const lib = require("rtl-text-tools");
assert.strictEqual(typeof lib.fixRTL, "function");
assert.strictEqual(lib.default, lib.fixRTL);
assert.strictEqual(lib.fixRTL("سلام 123"), "سلام ۱۲۳");
assert.strictEqual(lib.toLatinDigits("۱۲۳"), "123");
assert.strictEqual(lib.fixKeyboardLayout("sghl"), "سلام");
assert.strictEqual(lib.formatMoney(1250, { currency: "AFN" }), "۱٬۲۵۰ افغانی");
assert.strictEqual(lib.VERSION, ${JSON.stringify(pkg.version)});
const react = require("rtl-text-tools/react");
const { renderToStaticMarkup } = require("react-dom/server");
const { createElement } = require("react");
assert.strictEqual(renderToStaticMarkup(createElement(react.BidiText, null, "علی")), '<bdi dir="rtl">علی</bdi>');
if (${nodeMajor} >= 20) {
  const mcp = require("rtl-text-tools/mcp");
  assert.strictEqual(typeof mcp.createServer, "function");
}
console.log("cjs ok");
`);
step("require('rtl-text-tools'), '/react' and '/mcp' (CJS)", () => assertEqual(run(process.execPath, ["test.cjs"]).trim(), "cjs ok", "cjs"));

// ── 3. ES modules ───────────────────────────────────────────────────────────
writeFileSync(join(work, "test.mjs"), `
import assert from "node:assert";
import fixRTL, { toLatinDigits, numberToWords, detectBidiOverride } from "rtl-text-tools";
import { useDirection, BidiText } from "rtl-text-tools/react";
assert.strictEqual(fixRTL("سلام 123"), "سلام ۱۲۳");
assert.strictEqual(toLatinDigits("١٢٣"), "123");
assert.strictEqual(numberToWords(1250), "هزار و دویست و پنجاه");
assert.strictEqual(detectBidiOverride("a\\u202Eb").length, 1);
assert.strictEqual(typeof useDirection, "function");
assert.strictEqual(typeof BidiText, "function");
if (${nodeMajor} >= 20) {
  const { createServer } = await import("rtl-text-tools/mcp");
  assert.strictEqual(typeof createServer, "function");
}
if (${nodeMajor} >= 22) {
  const plugin = (await import("rtl-text-tools/stylelint")).default;
  assert.strictEqual(plugin.ruleName, "rtl-text-tools/use-logical-properties");
}
console.log("esm ok");
`);
step("import 'rtl-text-tools', '/react', '/mcp' (ESM)", () => assertEqual(run(process.execPath, ["test.mjs"]).trim(), "esm ok", "esm"));

// ── 4. TypeScript types for both module systems ────────────────────────────
// The repo pins TypeScript 6 as "typescript" (binary "tsc6"); fall back to "tsc".
const tsc = ["tsc6", "tsc"].map((b) => join(root, "node_modules", "typescript", "bin", b)).find((p) => existsSync(p));
if (tsc) {
  writeFileSync(join(work, "types.cts"), `
import lib = require("rtl-text-tools");
import { toDirAttribute } from "rtl-text-tools/react";
const d: "rtl" | "ltr" | "mixed" | "neutral" = lib.getDirection("سلام");
const a: "rtl" | "ltr" | "auto" = toDirAttribute("x");
const s: string = lib.fixRTL("x", { lang: "pashto", normalizeLetters: false });
export { d, a, s };
`);
  writeFileSync(join(work, "types.mts"), `
import fixRTL, { formatMoney, type TextDirection } from "rtl-text-tools";
import { createServer } from "rtl-text-tools/mcp";
const t: TextDirection = "mixed";
const m: string = formatMoney(1, { currency: "IRT" });
const f: string = fixRTL("x", { lang: "dari", fixZWNJ: true });
export { t, m, f, createServer };
`);
  writeFileSync(join(work, "tsconfig.json"), JSON.stringify({
    compilerOptions: { module: "node16", moduleResolution: "node16", target: "es2020", strict: true, noEmit: true, skipLibCheck: true, types: [] },
    files: ["types.cts", "types.mts"],
  }));
  step("TypeScript resolves types for require and import (node16)", () => run(process.execPath, [tsc, "-p", "tsconfig.json"]));
} else {
  console.log("  - skipped TypeScript check (typescript not installed)");
}

// ── 5. Binaries ─────────────────────────────────────────────────────────────
const binDir = join(work, "node_modules", ".bin");
const cli = join(binDir, process.platform === "win32" ? "rtl-text-tools.cmd" : "rtl-text-tools");
const mcpBin = join(binDir, process.platform === "win32" ? "rtl-text-tools-mcp.cmd" : "rtl-text-tools-mcp");
step("rtl-text-tools --version", () => assertEqual(run(cli, ["--version"]).trim(), pkg.version, "version"));
step("rtl-text-tools fix (stdin → stdout)", () => assertEqual(run(cli, ["fix", "--lang", "arabic"], { input: "مرحبا, 123...\n" }), "...مرحبا، ١٢٣\n", "fix"));
step("rtl-text-tools check-bidi exits 1 on an RLO", () => {
  try {
    run(cli, ["check-bidi"], { input: "photo\u202Egnp.exe" });
    throw new Error("expected exit code 1");
  } catch (e) {
    if (e.status !== 1) throw e;
  }
});

function mcpInitialize(cmd, args) {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, { cwd: work, stdio: ["pipe", "pipe", "pipe"] });
    let buf = "";
    const timer = setTimeout(() => { child.kill(); reject(new Error("timeout")); }, 15000);
    child.stdout.on("data", (c) => {
      buf += c;
      const line = buf.split("\n").find((l) => l.trim().startsWith("{"));
      if (line) { clearTimeout(timer); child.kill(); resolve(JSON.parse(line)); }
    });
    child.on("error", reject);
    child.stdin.write(JSON.stringify({ jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "smoke", version: "1" } } }) + "\n");
  });
}

if (nodeMajor >= 20) {
  for (const [label, cmd, args] of [
    ["rtl-text-tools-mcp", mcpBin, []],
    ["rtl-text-tools mcp", cli, ["mcp"]],
    ["rtl-text-tools (no args, piped stdin — pre-1.4 compatibility)", cli, []],
  ]) {
    try {
      const res = await mcpInitialize(cmd, args);
      assertEqual(res.result.serverInfo.name, "rtl-text-tools", label);
      console.log("  ✓ MCP initialize via " + label);
    } catch (e) {
      failures++;
      console.error("  ✗ MCP initialize via " + label + ": " + e.message);
    }
  }
} else {
  console.log("  - skipped MCP checks (Node " + nodeMajor + " < 20)");
}

// ── 6. Tree-shaking: the core graph must not reach optional parts ───────────
step("core entry point does not import MCP, React, Stylelint or the CLI", () => {
  const distDir = join(work, "node_modules", "rtl-text-tools", "dist", "esm");
  const seen = new Set();
  const queue = ["index.js"];
  while (queue.length) {
    const file = queue.pop();
    if (seen.has(file)) continue;
    seen.add(file);
    const src = readFileSync(join(distDir, file), "utf8");
    for (const m of src.matchAll(/(?:from|import)\s*\(?\s*["']([^"']+)["']/g)) {
      const spec = m[1];
      if (!spec.startsWith(".")) throw new Error(`${file} imports external module "${spec}"`);
      queue.push(join(dirname(file), spec).replace(/^\.\//, ""));
    }
  }
  const banned = [...seen].filter((f) => /mcp|react|stylelint|cli|bin/.test(f));
  if (banned.length) throw new Error("core graph includes " + banned.join(", "));
});

rmSync(work, { recursive: true, force: true });
if (failures) {
  console.error(`\n${failures} smoke check(s) failed`);
  process.exit(1);
}
console.log("\nAll smoke checks passed");
