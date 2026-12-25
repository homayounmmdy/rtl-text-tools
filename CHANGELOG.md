# 🔄 Changelog

All notable changes, releases, and updates to the `rtl-text-tools` project will be documented in this file.

## [Unreleased]

- ✨ `formatMoney` — Arabic-region currencies EGP, KWD, QAR, OMR, JOD and BHD with Arabic labels (e.g. «١٬٢٥٠ جنيه مصري»); KWD/OMR/JOD/BHD default to 3 fraction digits per ISO 4217. Also accepted by the MCP `format_money` tool.

## [v1.4.0] (Current)

### 📦 Packaging
- 🐛 **Real CommonJS build** — `exports` advertised `require` but only ESM was shipped (and the ESM output used extension-less imports that Node could not resolve). The package now ships `dist/esm` and `dist/cjs`, each with its own `.d.ts` files, and an exports map with `import`/`require` types for `.`, `./mcp`, `./react` and `./stylelint` (ESM-only).
- 🌲 **Tree-shaking** — `sideEffects` now lists only the two binaries; MCP, React and Stylelint code is only reachable through their own entry points.
- 🧪 **Pack smoke test** (`npm run smoke`) — packs the tarball, installs it in a temp project and checks `require`, `import`, TypeScript types (node16), both binaries and the tree-shaking boundary.
- 🔧 `VERSION` export; the MCP server now reports the real package version (it said `1.2.0`).

### ✨ Features
- **More languages in `fixRTL`**: `dari` (Persian rules), `pashto` (Persian digits, `ك`→`ک`, Yeh variants kept), `kurdish` (Sorani: Arabic-Indic digits, `ي`→`ی`, `ك`→`ک`) and `sindhi` (Persian digits, no letter changes). New option `normalizeLetters`. The `Language` type is a superset of the old one.
- `toLatinDigits` — Persian/Arabic-Indic digits → `0–9` (optionally `٫`/`٬` → `.`/`,`).
- `fixZWNJ` — conservative Persian half-space fixer («می روم» → «می‌روم», «کتاب ها» → «کتاب‌ها», «بزرگ تر» → «بزرگ‌تر», redundant ZWNJ cleanup); also `fixRTL(..., { fixZWNJ: true })`.
- `getDirection` — `first-strong` (like `dir="auto"`) or `ratio` strategy → `rtl | ltr | mixed | neutral`.
- `normalizeForSearch` — Yeh/Kaf/Alef unification, optional Teh Marbuta, harakat, tatweel, ZWNJ, bidi marks, digits, whitespace.
- Modern bidi — `isolate`, `isolateRTL`, `isolateLTR`, `BIDI.FSI`, `wrapRTL/wrapLTR(text, { isolate: true })`, `fixRTL` option `bidiMarkerStyle: 'isolate'`, and `stripBidiMarks`.
- Text security — `detectBidiOverride` (positions with line/column), `hasBidiOverride`, `sanitizeBidi` (remove or escape) against Trojan Source and spoofed file names.
- `numberToWords` (Persian, Dari, Arabic; 0, negatives, up to 10²⁷−1, `bigint`/string input) and `formatMoney` («۱٬۲۵۰ افغانی», IRR/IRT/AFN/USD/…, Persian/Arabic/Latin digits).
- `fixKeyboardLayout` — wrong-layout fixer using ISIRI 9147 (`sghl` → `سلام`) and back.
- String utils — grapheme-safe `truncate`, `splitGraphemes`, Persian-friendly `slugify`, `compareFa` / `sortFa` (Intl.Collator('fa') with a built-in fallback).
- `detectMinorLanguage` is now exported, plus `normalizeKurdishChars` and `normalizePashtoChars`. `hasPashto` now also recognises ګ ڼ ۍ ې, and `hasSindhi` recognises ڊ ڌ ڍ ڏ ٽ ڦ ڪ ڱ.
- **React** (`rtl-text-tools/react`) — `useDirection` hook, `<BidiText>` component and `toDirAttribute`. React is an optional peer dependency.
- **CLI** (`rtl-text-tools`) — `fix`, `zwnj`, `normalize`, `digits`, `direction`, `keyboard`, `sanitize`, `check-bidi`, `words`, `mcp`; stdin/stdout, `--lang`, `--write`.
- **Stylelint plugin** (`rtl-text-tools/stylelint`) — rule `rtl-text-tools/use-logical-properties` with autofix. Stylelint (≥ 16.17) is an optional peer dependency.
- **MCP server** — 9 new tools (28 total): `to_latin_digits`, `fix_zwnj`, `normalize_for_search`, `get_direction`, `detect_bidi_override`, `sanitize_bidi`, `number_to_words`, `format_money`, `fix_keyboard_layout`; `fix_rtl_text` accepts the new languages, `fixZWNJ`, `normalizeLetters` and `bidiMarkerStyle`.

### 🐛 Fixes
- `fixRTL(..., { fixPersianDecimal: true })` never inserted the Momayyez (٫) because digits were already converted to Persian ones; `toPersianDecimal` now recognises Persian and Arabic-Indic digits too.
- README: `fixBracket` → `fixBrackets` / `fixBracketsArabic`; the MCP config example `npx -y rtl-text-tools-mcp` pointed at a package that does not exist — now `npx -y rtl-text-tools mcp`.
- `package.json` description no longer claims IE11 support (dropped in 1.3.0); removed the `ie11` keyword.
- README is explicit about dependencies: the text functions have none of their own; the MCP SDK and zod are installed with the package for the bundled MCP server.

### ⚠️ Compatibility notes
- **New `rtl-text-tools` binary.** Before 1.4.0 the only binary was the MCP server, so `npx -y rtl-text-tools` started it. That still works: with **no command and a non-terminal stdin** (how MCP clients launch servers) the CLI starts the MCP server. In a terminal it prints help, and text processing needs an explicit command. `rtl-text-tools-mcp` is unchanged.
- Build output moved from `dist/*.js` to `dist/esm/*.js` and `dist/cjs/*.js`. Imports through the package entry points are unaffected; deep imports into `dist/` were never allowed by the `exports` map.
- `hasPashto` / `hasSindhi` / `detectMinorLanguage` match a few more letters, so they may return `true`/a language for text they previously ignored.

### 🛠️ Tooling
- GitHub Actions CI: build, tests (offline) and pack smoke test on Node 18, 20 and 22. On Node 18 the MCP tests are skipped (the MCP SDK needs Node 20+); the Stylelint integration tests run on Node 22+.
- Release workflow: publishes to npm with provenance (`id-token: write`, `NPM_TOKEN` secret) when a GitHub release is published or a `v*` tag is pushed; verifies the tag matches `package.json` and skips versions that are already published.
- Test suite: 586 tests across 21 suites (was 262 across 9).

## [v1.3.0]

- ✨ **Built‑in MCP Server** — Added a Model Context Protocol server (`rtl-text-tools-mcp`) exposing **19 tools** to AI agents (Claude Code, Cursor, VS Code, etc.)
  - Comprehensive fixer: `fix_rtl_text`
  - Detection: `detect_rtl`
  - Punctuation & bidi: `convert_rtl_punctuation`, `move_ellipsis`, `wrap_rtl`, `wrap_ltr`
  - Digit conversion: `to_arabic_digits`, `to_persian_digits`
  - Arabic normalizers: `normalize_arabic_alef`, `normalize_arabic_yeh`, `expand_arabic_honorifics`, `to_quranic_brackets`
  - Persian normalizers: `normalize_persian_chars`, `normalize_teh_marbuta`, `remove_persian_diacritics`
  - Urdu normalizers: `normalize_urdu_teh_marbuta`, `expand_urdu_honorifics`, `remove_urdu_diacritics`
  - Hebrew: `fix_hebrew_final_forms`
- 🗑️ **Dropped IE11 support** — Removed the legacy ES5 targeting and IE11 compatibility notes from the README. Minimum targets are now Chrome 60+, Firefox 55+, Safari 11+, Edge 79+.
- 🧪 **Testing** — Added a new MCP server test suite (`__tests__/mcp-server.test.ts`) using `InMemoryTransport`; total test count is now 262 across 9 suites.
- 🔧 **Refactor** — Moved the stdio bootstrap out of `mcp-server.ts` into a separate `bin.ts` entry point so importing the module is side-effect-free.

## [v1.2.0]

- ✨ **Urdu Support** — Added Urdu to the list of supported languages with dedicated normalizers (`normalizeUrduTehMarbuta`, `expandUrduHonorifics`, `removeUrduDiacritics`)
- ✨ **Hebrew Enhancements** — Added `normalizeMaqaf`, `fixHebrewFinalForms`, and `normalizeHebrewQuotes`. Made Hebrew character detection stricter for better accuracy
- ✨ **Persian Enhancements** — Added `normalizePersianChars`, `toPersianDecimal`, `normalizeTehMarbuta`, and `removePersianDiacritics`
- ✨ **Arabic Enhancements** — Added `normalizeArabicAlef`, `normalizeArabicYeh`, `expandArabicHonorifics`, and `toQuranicBrackets`
- ✨ **Minor Languages Detection** — Added detection functions for Kurdish (`hasKurdish`), Pashto (`hasPashto`), Sindhi (`hasSindhi`), Uyghur (`hasUyghur`), and Punjabi (`hasPunjabi`)
- 🚀 **Developer Experience (DX)** — Improved TypeScript intellisense to provide strict types and options based on the selected language
- 🧠 **Smart Punctuation** — `convertPunctuation` now automatically skips Hebrew text to preserve Western punctuation
- 🧠 **Smart Decimals** — `toPersianDecimal` now safely ignores IP addresses and version numbers (e.g., `192.168.1.1`, `1.2.0`) to prevent unwanted conversions
- 🐛 **Decimal Conversion Bug** — Fixed a bug where IP addresses and version numbers were incorrectly converted to Persian decimals
- 🧪 **Test Coverage** — Maintained strict 99% test coverage for all newly added features and language functions
- 📖 **Documentation & Repo** — Added downloads badge, `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`, `SECURITY.md`, and this `CHANGELOG.md`. Added `dependabot.yml` for automated dependency updates and removed `dist/` from version control to keep the repository clean

## [v1.1.0]

- 🏗️ **Major Refactor** — Complete codebase refactoring and structural improvements (no breaking API changes)
- 🧪 **Full Test Coverage** — Added comprehensive tests for all code in `src`
- ✨ Added `hasHebrew` — Dedicated function to detect Hebrew characters
- ✨ Added `fixBrackets` / `fixBracketsArabic` — Fix reversed brackets for general RTL and Arabic contexts
- 🐛 **Stricter `fixRTL`** — Improved `fixRTL` to be stricter and more precise in its transformations
- 🖥️ **Enhanced Compatibility** — Further optimized code for maximum compatibility with old browsers (IE11+)

## [v1.0.0]

- ✨ Added `wrapRTL` / `wrapLTR` — Unicode bidi markers for plain-text contexts
- ✨ Added `getRTLStyles` / `getLTRStyles` — CSS style objects for React and vanilla JS
- ✨ Added `setDirAttribute` — DOM `dir`/`lang` helper; uses structural typing, no DOM lib required
- ✨ Added `addBidiMarkers` option to `fixRTL`
- ✨ Added `FixRTLOptions` object — every fix is individually toggleable
- ✨ Added Unicode `…` (U+2026) ellipsis support in `moveEllipsis`
- ✨ Expanded RTL detection to cover Syriac, Thaana, N'Ko, Samaritan, Mandaic
- 🐛 Fixed `convertPunctuation` only replacing the **first** occurrence (missing `/g` flag)
- 🖥️ Full IE11 compatibility — ES5 output, no `replaceAll`, no `u` regex flag

## [v0.2.0] 

- ✨ Added `fixRTL()` — All-in-one function for punctuation, ellipsis, and digit conversion with language selection
- ✨ Added `convertPunctuation()` — Converts LTR punctuation (`,`, `?`, `;`) to RTL equivalents (`،`, `؟`, `؛`)
- ✨ Added `toArabicDigits()` — Converts Latin numbers to Arabic-Indic numerals (٠-٩)
- ✨ Added `toPersianDigits()` — Converts Latin numbers to Persian numerals (۰-۹)
- ✨ Added `moveEllipsis()` — Properly positions ellipsis characters in RTL text
- ♻️ Improved RTL detection regex for better accuracy across Arabic, Hebrew, and presentation forms
- ♻️ All functions now handle `null` and empty strings gracefully
- ⚠️ `containsRTL()` renamed to `hasRTL()`
- ⚠️ `fixRTLDots()` renamed to `moveEllipsis()`
## [v0.1.0]

- 🎉 Initial release
- ✅ RTL detection
- ✅ Ellipsis fixing
