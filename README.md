# rtl-text-tools

[![npm version](https://img.shields.io/npm/v/rtl-text-tools.svg)](https://www.npmjs.com/package/rtl-text-tools)
[![CI](https://github.com/homayounmmdy/rtl-text-tools/actions/workflows/ci.yml/badge.svg)](https://github.com/homayounmmdy/rtl-text-tools/actions/workflows/ci.yml)
[![minzipped size](https://img.shields.io/bundlephobia/minzip/rtl-text-tools)](https://bundlephobia.com/package/rtl-text-tools)
[![npm downloads](https://img.shields.io/npm/dt/rtl-text-tools.svg)](https://www.npmjs.com/package/rtl-text-tools)
[![types: TypeScript](https://img.shields.io/npm/types/rtl-text-tools.svg)](https://www.npmjs.com/package/rtl-text-tools)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

A complete text processing toolkit for RTL (Right-to-Left) languages. Fix ellipsis, punctuation, digits, brackets, Persian half-spaces (ZWNJ), bidi isolation and Trojan-Source characters; normalize text for search; spell out numbers; sort in Persian order; and more — for Arabic, Persian, Dari, Pashto, Kurdish, Sindhi, Urdu, Hebrew, and other RTL scripts.

Ships as **ESM and CommonJS** with TypeScript types, plus a **CLI**, **React helpers**, a **Stylelint plugin**, and a **built-in Model Context Protocol (MCP) server** for AI agents (Claude Code, Cursor, VS Code).

> **Dependencies, honestly:** the text functions have no runtime dependencies of their own and never load anything else. The package does declare `@modelcontextprotocol/server`, `@modelcontextprotocol/client` and `zod` as dependencies because the bundled MCP server needs them, so npm installs them alongside the library. They are only loaded when you use `rtl-text-tools/mcp`, `rtl-text-tools-mcp` or `rtl-text-tools mcp`, and bundlers leave them out of your app. React and Stylelint are optional peer dependencies.

## 📜 Features

- ✅ **RTL Detection** — Identify if text contains RTL characters (Arabic, Persian, Syriac, Thaana, N'Ko, and more)
- ✅ **Strict Language Detection** — Specifically detect Hebrew (with stricter rules), Kurdish, Pashto, Sindhi, Uyghur, and Punjabi
- ✅ **Direction Normalization** — Fix mixed RTL/LTR text readability issues
- ✅ **Digit & Decimal Conversion** — Convert Latin digits to Persian (`۰–۹`), Arabic-Indic (`٠–٩`), or smart Persian decimals (safely ignores IPs and version numbers)
- ✅ **Punctuation Conversion** — Convert `, ; ?` to their RTL equivalents `، ؛ ؟` (Skips Hebrew to preserve Western punctuation)
- ✅ **Bracket Fixing** — Convert and fix brackets for Arabic, including Quranic brackets `﴿ ﴾`
- ✅ **Ellipsis Fixing** — Move trailing `...` or `…` to the start of RTL text
- ✅ **Bidi Markers** — Wrap text with Unicode RLE/PDF control characters for plain-text contexts
- ✅ **CSS & DOM Helpers** — Ready-to-use style objects and attribute setters
- ✅ **Advanced Text Normalization** — Language-specific normalizers for Persian, Arabic, Hebrew, and Urdu (diacritics, honorifics, final forms, etc.)
- ✅ **Enhanced DX** — Strict TypeScript intellisense based on the selected language
- ✅ **Built-in MCP Server** — Exposes 28 utilities as Model Context Protocol tools for AI agents (Claude Code, Cursor, VS Code, etc.)
- 🆕 **More languages in `fixRTL`** — Dari, Pashto, Kurdish (Sorani), and Sindhi
- 🆕 **Persian half-space fixer** — `fixZWNJ`: «می روم» → «می‌روم», «کتاب ها» → «کتاب‌ها»
- 🆕 **Latin digits** — `toLatinDigits`: `۱۲۳` / `١٢٣` → `123`
- 🆕 **Direction detection** — `getDirection`: `rtl` / `ltr` / `mixed` / `neutral`
- 🆕 **Search normalization** — `normalizeForSearch` (ي/ی, ك/ک, harakat, tatweel, ZWNJ, digits…)
- 🆕 **Modern bidi** — isolates (RLI/LRI/FSI … PDI) and `stripBidiMarks`
- 🆕 **Text security** — `detectBidiOverride` / `sanitizeBidi` against Trojan Source and spoofed file names
- 🆕 **Numbers & money** — `numberToWords` (Persian, Dari, Arabic) and `formatMoney` («۱٬۲۵۰ افغانی»)
- 🆕 **Wrong keyboard layout** — `fixKeyboardLayout`: `sghl` → `سلام`
- 🆕 **String utils** — grapheme-safe `truncate`, Persian-friendly `slugify`, `compareFa` / `sortFa`
- 🆕 **React** — `useDirection` hook and `<BidiText>` component (`rtl-text-tools/react`)
- 🆕 **CLI** — `npx rtl-text-tools fix file.txt --write`
- 🆕 **Stylelint plugin** — enforce CSS logical properties (`rtl-text-tools/stylelint`)

## 🚀 Installation

```bash
npm install rtl-text-tools
```

or

```bash
yarn add rtl-text-tools
```

or

```bash
pnpm add rtl-text-tools
```


## 📖 Usage

### Quick start `fixRTL()`

```typescript
import { fixRTL } from 'rtl-text-tools';

fixRTL('مرحبا, رقم 123...')
// → "...مرحبا، رقم ۱۲۳"  (Persian digits, RTL punctuation, ellipsis moved)

fixRTL('مرحبا, رقم 123...', { lang: 'arabic' })
// → "...مرحبا، رقم ١٢٣"  (Arabic-Indic digits)

fixRTL('Hello, world!')
// → "Hello, world!"  (no RTL characters → unchanged)
```

### Options

```typescript
import { fixRTL } from 'rtl-text-tools';

// TypeScript now provides strict intellisense for options based on the selected language!
fixRTL(text, {
  lang: 'persian',            // 'persian' | 'arabic' | 'hebrew' | 'urdu' | 'dari' | 'pashto' | 'kurdish' | 'sindhi'
  convertDigits: true,        // convert Latin 0–9 to locale digits
  convertPunctuation: true,   // convert , ; ? → ، ؛ ؟ (automatically skips Hebrew)
  fixEllipsis: true,          // move trailing ... to the start
  addBidiMarkers: false,      // wrap with Unicode bidi markers (for plain-text)
  bidiMarkerStyle: 'embed',   // 'embed' (RLE/PDF, default) | 'isolate' (RLI/PDI)
  fixZWNJ: false,             // Persian/Dari: fix half-spaces (می روم → می‌روم)
});
```

| `lang` | Digits | Letter normalization |
|---|---|---|
| `persian` (default) | `۰–۹` | `ي`→`ی`, `ك`→`ک`, `ة`→`ه` |
| `dari` | `۰–۹` | same as Persian |
| `pashto` | `۰–۹` | `ك`→`ک` only — Yeh variants `ی ي ې ۍ ئ` are distinct Pashto letters and are kept |
| `kurdish` (Sorani) | `٠–٩` | `ي ى`→`ی`, `ك`→`ک` |
| `sindhi` | `۰–۹` | none — Sindhi uses `ي` and distinguishes `ک`/`ڪ` |
| `urdu` | `۰–۹` | `ة`→`ہ` |
| `arabic` | `٠–٩` | optional (Alef, Yeh) |
| `hebrew` | Latin | final forms |

Pashto, Kurdish and Sindhi accept `normalizeLetters: false` and `removeDiacritics: true`.

### Individual functions

```typescript
import {
  hasRTL,
  hasHebrew,
  hasKurdish,
  toArabicDigits,
  toPersianDigits,
  toPersianDecimal,
  convertPunctuation,
  fixBrackets,
  fixBracketsArabic,
  moveEllipsis,
  wrapRTL,
  wrapLTR,
  getRTLStyles,
  getLTRStyles,
  setDirAttribute,
} from 'rtl-text-tools';

// Detection
hasRTL('مرحبا')   // true
hasRTL('Hello')   // false
hasRTL('שלום')    // true

hasHebrew('שלום') // true
hasKurdish('کوردی') // true

// Digit conversion
toArabicDigits('Price 123')   // 'Price ١٢٣'
toPersianDigits('Price 123')  // 'Price ۱۲۳'
toPersianDecimal('Version 1.2.0') // 'Version 1.2.0' (Safely ignores versions/IPs)

// Punctuation
convertPunctuation('مرحبا, كيف حالك?')  // 'مرحبا، كيف حالك؟'

// Bracket fixing
fixBrackets('سلام (دنیا)')           // inserts LRM inside the brackets (Persian, Hebrew, Urdu…)
fixBracketsArabic('مرحبا (بالعالم)') // inserts RLM inside the brackets (Arabic)

// Ellipsis (supports both ... and the Unicode … character)
moveEllipsis('مرحبا...')  // '...مرحبا'
moveEllipsis('مرحبا…')   // '…مرحبا'
```

### More text utilities (v1.4)

```typescript
import {
  toLatinDigits, fixZWNJ, getDirection, normalizeForSearch,
  numberToWords, formatMoney, fixKeyboardLayout,
  truncate, slugify, sortFa, compareFa,
} from 'rtl-text-tools';

toLatinDigits('کد: ۰۹۱۲-٣٤٥')                    // 'کد: 0912-345'
fixZWNJ('می روم کتاب ها را بزرگ تر کنم')            // 'می‌روم کتاب‌ها را بزرگ‌تر کنم'
getDirection('سلام world')                       // 'rtl'
getDirection('سلام hello', { strategy: 'ratio' }) // 'mixed'
normalizeForSearch('كتابِ عربي‌ها ۱۲۳')             // 'کتاب عربی ها 123'
numberToWords(1250)                              // 'هزار و دویست و پنجاه'
numberToWords(1234, { lang: 'ar' })              // 'ألف ومائتان وأربعة وثلاثون'
formatMoney(1250, { currency: 'AFN' })           // '۱٬۲۵۰ افغانی'
fixKeyboardLayout('sghl')                        // 'سلام'
truncate('این یک متن طولانی است', 12)              // 'این یک متن…'
slugify('کتاب‌های من ۱۴۰۳')                        // 'کتاب-های-من-1403'
sortFa(['گل', 'کتاب', 'پدر', 'بابا'])              // ['بابا', 'پدر', 'کتاب', 'گل']
```

### Bidi isolation & security

```typescript
import { isolateLTR, wrapRTL, stripBidiMarks, detectBidiOverride, sanitizeBidi } from 'rtl-text-tools';

`فایل ${isolateLTR('report-v1.2.pdf')} آپلود شد` // LRI … PDI keeps the file name intact
wrapRTL('مرحبا', { isolate: true })            // '\u200F\u2067مرحبا\u2069'
stripBidiMarks('\u200F\u202Bمرحبا\u202C')       // 'مرحبا'

// "photo‮gnp.exe" is displayed as "photoexe.png" — a classic spoof
detectBidiOverride('photo\u202Egnp.exe')
// [{ index: 5, line: 1, column: 6, codePoint: 'U+202E', abbr: 'RLO', name: 'RIGHT-TO-LEFT OVERRIDE', kind: 'override', char: '\u202E' }]
sanitizeBidi('photo\u202Egnp.exe')                       // 'photognp.exe'
sanitizeBidi('photo\u202Egnp.exe', { mode: 'escape' })   // 'photo<U+202E>gnp.exe'
```

### React

Import from `rtl-text-tools/react` (React ≥ 16.8 is an optional peer dependency and is never bundled):

```tsx
import { useDirection, BidiText } from 'rtl-text-tools/react';

function Comment({ body }: { body: string }) {
  const dir = useDirection(body);          // 'rtl' | 'ltr' | 'auto'
  return <p dir={dir}>{body}</p>;
}

// Isolates user-generated text so it cannot scramble the rest of the line
<p>Posted by <BidiText>{user.name}</BidiText>: 3 comments</p>
// → <p>Posted by <bdi dir="rtl">مریم</bdi>: 3 comments</p>

<BidiText as="span" dir="ltr">{fileName}</BidiText> // adds unicode-bidi: isolate
```

The core helpers work in React too:

```tsx
import { fixRTL, getRTLStyles } from 'rtl-text-tools';

function ArabicPrice({ label, price }) {
  return (
    <span style={getRTLStyles()}>
      {fixRTL(`${label}: ${price}`)}
    </span>
  );
}
```

### Plain-text / email / textarea

For contexts where CSS cannot be applied (email clients, textareas, terminals), use `addBidiMarkers: true` to inject invisible Unicode bidi control characters:

```typescript
const text = fixRTL('مرحبا, 123', { addBidiMarkers: true });
// Wrapped with RLM + RLE … PDF — forces RTL in any Unicode-aware renderer
```

### Embedding LTR content inside RTL text

```typescript
import { wrapLTR } from 'rtl-text-tools';

const url = wrapLTR('https://example.com');
// Safe to embed inside an Arabic paragraph
```

### DOM helper

```typescript
import { setDirAttribute } from 'rtl-text-tools';

setDirAttribute(document.getElementById('article'), 'ar');
// → <div id="article" dir="rtl" lang="ar">
```

## 💻 CLI

```bash
npx rtl-text-tools fix file.txt                 # print the fixed text
npx rtl-text-tools fix file.txt --lang dari --write
cat post.md | npx rtl-text-tools zwnj > post.fixed.md
npx rtl-text-tools normalize < query.txt
npx rtl-text-tools digits --latin < phones.txt
npx rtl-text-tools direction --strategy ratio comment.txt
npx rtl-text-tools keyboard <<< "sghl"          # سلام
npx rtl-text-tools words 1250 --lang dari
npx rtl-text-tools check-bidi src/*.ts          # exits 1 on Trojan-Source characters
npx rtl-text-tools sanitize --escape < names.txt
npx rtl-text-tools mcp                          # start the MCP server
npx rtl-text-tools --help
```

Every command reads standard input when no file is given and writes to standard output; `--write` (`-w`) rewrites the files in place. `fix` works line by line.

> **Compatibility note:** before v1.4.0 the package's only binary was the MCP server, so `npx -y rtl-text-tools` started it. To keep existing MCP client configs working, running `rtl-text-tools` **with no command while standard input is not a terminal** (which is how MCP clients launch servers) still starts the MCP server. In a terminal it prints help. Text processing always needs an explicit command (`fix`, `zwnj`, …).

## 🤖 MCP Server (AI Agents)

`rtl-text-tools` ships with a built-in [Model Context Protocol](https://modelcontextprotocol.io/) server that exposes **28 utilities** as MCP tools. AI agents and IDEs — **Claude Code**, **Cursor**, **VS Code** (via Continue/Cline), and any MCP‑compatible client — can call them directly.

Tools: `fix_rtl_text`, `detect_rtl`, `convert_rtl_punctuation`, `move_ellipsis`, `wrap_rtl`, `wrap_ltr`, `to_arabic_digits`, `to_persian_digits`, `to_latin_digits`, `fix_hebrew_final_forms`, `normalize_arabic_alef`, `normalize_arabic_yeh`, `expand_arabic_honorifics`, `to_quranic_brackets`, `normalize_persian_chars`, `normalize_teh_marbuta`, `remove_persian_diacritics`, `normalize_urdu_teh_marbuta`, `expand_urdu_honorifics`, `remove_urdu_diacritics`, `fix_zwnj`, `normalize_for_search`, `get_direction`, `detect_bidi_override`, `sanitize_bidi`, `number_to_words`, `format_money`, `fix_keyboard_layout`.

### Requirements

- **Node.js 20+** (the core library itself works on Node 18+)
- An MCP‑compatible client

### Configuration

Add the server to your MCP client config. **Claude Code / Claude Desktop (`claude_desktop_config.json`)** and **Cursor / VS Code (`mcp.json`)** share the same shape:

```json
{
  "mcpServers": {
    "rtl-text-tools": {
      "command": "npx",
      "args": ["-y", "rtl-text-tools", "mcp"]
    }
  }
}
```

If the package is installed in your project, you can also use the dedicated binary: `"command": "npx", "args": ["rtl-text-tools-mcp"]`. (Note: `npx -y rtl-text-tools-mcp` on its own does **not** work, because there is no npm package with that name.)

You can also embed the server in your own Node app:

```typescript
import { createServer } from 'rtl-text-tools/mcp';
```

## 🎨 Stylelint plugin

Enforce CSS logical properties so layouts flip automatically in RTL. `stylelint` (≥ 16.17) is an optional peer dependency; this entry point is ESM-only, like Stylelint itself.

```js
// stylelint.config.mjs
export default {
  plugins: ['rtl-text-tools/stylelint'],
  rules: {
    'rtl-text-tools/use-logical-properties': true,
    // or: [true, { ignoreProperties: ['left', 'right'], checkValues: false }]
  },
};
```

| Physical | Logical |
|---|---|
| `margin-left` / `margin-right` | `margin-inline-start` / `margin-inline-end` |
| `padding-left` / `padding-right` | `padding-inline-start` / `padding-inline-end` |
| `border-left*` / `border-right*` | `border-inline-start*` / `border-inline-end*` |
| `left` / `right` | `inset-inline-start` / `inset-inline-end` |
| `border-top-left-radius` (etc.) | `border-start-start-radius` (etc.) |
| `scroll-margin-left` / `scroll-padding-right` (etc.) | `scroll-margin-inline-start` / `scroll-padding-inline-end` (etc.) |
| `text-align: left/right` | `text-align: start/end` |
| `float` / `clear: left/right` | `inline-start` / `inline-end` |

`stylelint --fix` rewrites them automatically.

## 🌲 Tree-shaking & module formats

- Both **ESM** (`import`) and **CommonJS** (`require`) builds are published, each with its own type declarations.
- Every function is a side-effect-free named export and `sideEffects` in `package.json` lists only the CLI/MCP binaries, so bundlers (webpack, Rollup, Vite, esbuild) drop everything you don't import. Import `{ toLatinDigits }` and you ship only that function.
- MCP, React and Stylelint live behind separate entry points (`rtl-text-tools/mcp`, `/react`, `/stylelint`); the main entry point never imports them.

## 🔧 API

### `hasRTL(text: string): boolean`

Returns `true` if the text contains RTL characters.

**RTL character ranges:**
- Arabic: `\u0600-\u06FF`
- Hebrew: `\u0590-\u05FF`
- Arabic Supplement: `\u0750-\u077F`
- Arabic Extended-A: `\u08A0-\u08FF`
- RTL Presentation Forms: `\uFB1D-\uFDFF`, `\uFE70-\uFEFC`
- Syriac, Thaana, N'Ko, Samaritan, Mandaic

### `convertPunctuation(text: string): string`

Converts LTR punctuation marks to their RTL equivalents when RTL text is present. Replaces **all occurrences**.
*Note: As of v1.2.0, this function automatically skips Hebrew text to preserve Western punctuation.*

| LTR | RTL | Name |
|-----|-----|------|
| `,` | `،` | Arabic Comma |
| `?` | `؟` | Arabic Question Mark |
| `;` | `؛` | Arabic Semicolon |

### `fixRTL(text: string, options?: FixRTLOptions | string): string`

**Main function** - Applies all RTL text fixes at once. 

*Note: As of v1.1.0, `fixRTL` has been made stricter and more precise, ensuring transformations are only applied when strictly necessary to prevent over-processing.*

```typescript
interface FixRTLOptions {
  lang?: 'persian' | 'arabic' | 'hebrew' | 'urdu'
       | 'dari' | 'pashto' | 'kurdish' | 'sindhi'; // Enhanced TS intellisense based on language
  convertDigits?: boolean;        // default: true
  convertPunctuation?: boolean;   // default: true (automatically skips Hebrew)
  fixEllipsis?: boolean;          // default: true
  fixBrackets?: boolean;          // default: true
  addBidiMarkers?: boolean;       // default: false
  bidiMarkerStyle?: 'embed' | 'isolate'; // default: 'embed'
  // + language-specific options, e.g. fixZWNJ (persian/dari), normalizeLetters (pashto/kurdish/sindhi)
}
```

Also accepts a plain language string for shorthand: `fixRTL(text, 'arabic')`.

---

### 🇮🇷 Persian Specific Functions

#### `normalizePersianChars(text: string): string`
Normalizes Persian-specific characters.

#### `toPersianDecimal(text: string): string`
Converts Latin numbers to Extended Persian decimals. 
*Note: As of v1.2.0, this function safely ignores IP addresses and version numbers (e.g., `192.168.1.1` or `1.2.0` remain unchanged).*

#### `normalizeTehMarbuta(text: string): string`
Normalizes TehMarbuta characters in Persian text.

#### `removePersianDiacritics(text: string): string`
Removes diacritics from Persian text.

### 🇸🇦 Arabic Specific Functions

#### `normalizeArabicAlef(text: string): string`
Normalizes different forms of Alef in Arabic.

#### `normalizeArabicYeh(text: string): string`
Normalizes different forms of Yeh in Arabic.

#### `expandArabicHonorifics(text: string): string`
Expands Arabic honorifics (e.g., PBUH, SWA).

#### `toQuranicBrackets(text: string): string`
Converts standard brackets to Quranic brackets `﴿ ﴾`.

### 🇮🇱 Hebrew Specific Functions

#### `normalizeMaqaf(text: string): string`
Normalizes the Hebrew Maqaf (hyphen) character.

#### `fixHebrewFinalForms(text: string): string`
Fixes and normalizes Hebrew final letter forms.

#### `normalizeHebrewQuotes(text: string): string`
Normalizes Hebrew quotation marks.

### 🇵🇰 Urdu Specific Functions

#### `normalizeUrduTehMarbuta(text: string): string`
Normalizes TehMarbuta characters in Urdu.

#### `expandUrduHonorifics(text: string): string`
Expands Urdu honorifics.

#### `removeUrduDiacritics(text: string): string`
Removes diacritics from Urdu text.

### 🌍 Minor Languages Detection

#### `hasKurdish(text: string): boolean`
Returns `true` if the text contains Kurdish characters.

#### `hasPashto(text: string): boolean`
Returns `true` if the text contains Pashto characters.

#### `hasSindhi(text: string): boolean`
Returns `true` if the text contains Sindhi characters.

#### `hasUyghur(text: string): boolean`
Returns `true` if the text contains Uyghur characters.

#### `hasPunjabi(text: string): boolean`
Returns `true` if the text contains Punjabi characters.

---

### Other Helpers

#### `toArabicDigits(text: string): string`
Converts Latin numbers (0-9) to Arabic-Indic numerals (`٠-٩`).

#### `toPersianDigits(text: string): string`
Converts Latin numbers (0-9) to Extended Persian numerals (`۰-۹`).

#### `fixBrackets(text: string): string` & `fixBracketsArabic(text: string): string`
Fix reversed parentheses in RTL text by inserting an invisible LRM (`fixBrackets`) or RLM (`fixBracketsArabic`) inside the brackets.

#### `moveEllipsis(text: string): string`
Moves a trailing `...` or `…` to the beginning of RTL text.

#### `wrapRTL(text: string, options?: { isolate?: boolean }): string` & `wrapLTR(...)`
Wraps text with Unicode bidi control characters to force RTL/LTR rendering in plain-text contexts (embedding by default, isolate with `{ isolate: true }`).

#### `getRTLStyles()` & `getLTRStyles()`
Returns `{ direction: 'rtl'/'ltr', unicodeBidi: 'embed' }` ready for React inline styles.

#### `setDirAttribute(element: AttributeSettable, lang: string): void`
Sets `dir="rtl"` and the given `lang` attribute on any element.

### 🆕 v1.4 Functions

#### `toLatinDigits(text: string, options?: { separators?: boolean }): string`
Converts Persian (`۰–۹`) and Arabic-Indic (`٠–٩`) digits to Latin `0–9`. With `separators: true` also converts `٫` → `.` and `٬` → `,`.

#### `fixZWNJ(text: string, options?: FixZWNJOptions): string`
Fixes Persian half-spaces (ZWNJ, U+200C). All rules are on by default and can be turned off individually:

| Rule | Example |
|---|---|
| `cleanup` | collapses `‌‌` to one ZWNJ; removes ZWNJs at the edges or next to spaces, digits and punctuation (never between two letters) |
| `prefixes` | «می روم» → «می‌روم», «نمی دانم» → «نمی‌دانم» |
| `plurals` | «کتاب ها» → «کتاب‌ها», also «های، هایی، هایم، هایت، هایش، هایمان، هایتان، هایشان» |
| `comparatives` | «بزرگ تر» → «بزرگ‌تر», «بزرگ ترین» → «بزرگ‌ترین» |

The rules are conservative: they only replace a space between a standalone affix and a word of 2+ letters, never cross line breaks, and skip function words (از، به، با، در، که، را، تا، …), so «نمی از باران» and «در ها» are left alone (but «آن ها» → «آن‌ها»). Words written without any separator («کتابها») are not split. Known limitation: the rare noun «می» (wine) will be joined to the next word.

#### `getDirection(text: string, options?: { strategy?: 'first-strong' | 'ratio'; mixedThreshold?: number }): 'rtl' | 'ltr' | 'mixed' | 'neutral'`
- `first-strong` (default) — the direction of the first strong letter, like HTML `dir="auto"`. Never returns `mixed`.
- `ratio` — compares the number of strong RTL vs LTR letters; returns `mixed` when the minority is at least `mixedThreshold` (default `0.3`) of them.
- `neutral` — the text has no strong letters (empty, digits, punctuation, emoji).

#### `normalizeForSearch(text: string, options?: NormalizeForSearchOptions): string`
Canonical form for search/indexing: NFKC, removes bidi marks and ZWJ, ZWNJ → space (`zwnj: 'remove'` to delete it), removes harakat and tatweel, unifies `ي ى`→`ی` and `ك`→`ک` (`letters: 'arabic'` for the reverse), unifies Alef variants (`alef: false` to keep), optionally `ة`→`ه` (`tehMarbuta: true`), Latin digits, lower-case (`lowercase: false` to keep) and collapsed whitespace.

#### `isolate(text, dir?: 'rtl' | 'ltr' | 'auto')`, `isolateRTL(text)`, `isolateLTR(text)`
Wrap text in RLI/LRI/FSI … PDI. `wrapRTL`/`wrapLTR` also accept `{ isolate: true }`, and `fixRTL` accepts `bidiMarkerStyle: 'isolate'`.

#### `stripBidiMarks(text: string): string`
Removes LRM, RLM, ALM, LRE, RLE, PDF, LRO, RLO, LRI, RLI, FSI and PDI. Keeps ZWNJ/ZWJ.

#### `detectBidiOverride(text: string, options?: { includeMarks?: boolean }): BidiControlFinding[]`
Lists embedding, override and isolate characters (the Trojan Source / CVE-2021-42574 set) with `index`, `line`, `column`, `codePoint`, `abbr`, `name` and `kind`. `hasBidiOverride(text)` returns a boolean.

#### `sanitizeBidi(text: string, options?: { mode?: 'remove' | 'escape'; includeMarks?: boolean }): string`
Removes those characters, or replaces them with visible `<U+202E>` placeholders.

#### `numberToWords(n: number | bigint | string, options?: { lang?: 'fa' | 'dari' | 'ar' }): string`
Integers from −(10²⁷−1) to 10²⁷−1, including 0 and negatives (`منفی` / `سالب`). Use a `bigint` or digit string above `Number.MAX_SAFE_INTEGER`; non-integers throw a `RangeError`. Dari uses «هژده، نزده». Arabic uses the masculine counting form («ثلاثة آلاف», «أحد عشر ألفًا»).

#### `formatMoney(amount: number, options?: FormatMoneyOptions): string`
`currency`: `AFN | IRR | IRT | USD | EUR | GBP | AED | SAR | IQD | EGP | KWD | QAR | OMR | JOD | BHD | PKR | TRY` (Persian/Arabic labels such as «افغانی», «ریال», «تومان», «جنيه مصري»), or a custom `label`. KWD, OMR, JOD and BHD default to 3 fraction digits (1000 fils/baisa per unit). `digits`: `'persian'` (default, `٬` and `٫`), `'arabic'` or `'latin'` (`,` and `.`). Also `separator` and `fractionDigits`.

#### `fixKeyboardLayout(text: string, options?: { from?: 'en' | 'fa'; to?: 'en' | 'fa'; digits?: boolean }): string`
Fixes text typed with the wrong layout, using the standard Persian layout (ISIRI 9147, «پ» on `M`): `sghl` → `سلام`, and back with `{ from: 'fa' }`.

#### `truncate(text: string, max: number, options?: { ellipsis?: string; wordBoundary?: boolean }): string`
Shortens to at most `max` user-perceived characters including the ellipsis (default `…`), cutting at a space (or else a half-space) and never inside an emoji or a letter with harakat. Uses `Intl.Segmenter` with a built-in fallback. `splitGraphemes(text)` is also exported.

#### `slugify(text: string, options?: { separator?: string; lowercase?: boolean; maxLength?: number }): string`
URL slugs that keep Persian, Arabic and Hebrew letters; converts digits to Latin, drops harakat/tatweel/bidi marks, strips Latin accents.

#### `compareFa(a, b, options?)` & `sortFa(items, options?)`
Persian alphabetical order (پ چ ژ گ in the right place, `ي/ك` sorted as `ی/ک`) via `Intl.Collator('fa')`, falling back to a built-in alphabet table. `sortFa` returns a new array and accepts `key` and `descending`.

#### `detectMinorLanguage(text: string): 'kurdish' | 'pashto' | 'sindhi' | 'uyghur' | 'punjabi' | 'unknown'`
Guesses a minor RTL language from its unique letters (needs at least two). Also exported: `normalizeKurdishChars`, `normalizePashtoChars`.

## 🌍 Supported RTL Languages

- Arabic (العربية)
- Hebrew (עברית)
- Persian/Farsi (فارسی)
- Dari (دری)
- Urdu (اردو)
- Pashto (پښتو)
- Kurdish (سۆرانی)
- Sindhi (سنڌي)
- Uyghur (ئۇيغۇرچە)
- Punjabi (ਪੰਜਾਬੀ)
- Syriac
- Thaana
- N'Ko
- Samaritan
- Mandaic


## ⚙️ Requirements

- Library: any modern browser, Node.js 18+ (ESM or CommonJS)
- MCP server: Node.js 20+
- Stylelint plugin: Stylelint 16.17+ (Stylelint 18 itself needs Node.js 22+)

Not in scope for now: a documentation site / online playground, and a separate package for the MCP server.

## 🔄 Changelog

For a detailed list of releases, new features, and bug fixes, please see the [Changelog](./CHANGELOG.md).

## 🤝 Contributing

Contributions, issues, and feature requests are welcome!  
Please check out the [Contributing Guide](./CONTRIBUTING.md) for details.

## 📜 Code of Conduct

Please note that this project is released with a [Contributor Code of Conduct](./CODE_OF_CONDUCT.md). By participating in this project you agree to abide by its terms.

## 🔒 Security

For information on how to report security vulnerabilities, please see our [Security Policy](./SECURITY.md).

## 🐛 Issues

Found a bug or have a suggestion? Please open an issue on [GitHub](https://github.com/homayounmmdy/rtl-text-tools/issues).

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 👨‍💻 Author

**Homayoun Mohammadi**
- GitHub: [@homayounmmdy](https://github.com/homayounmmdy)
- Email: homayoun763@gmail.com

**Note:** This package is actively maintained and new features are being added regularly. Star the repository to stay updated!
