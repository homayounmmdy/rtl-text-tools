/**
 * @jest-environment node
 */
import { afterEach, beforeEach, describe, expect, it } from "@jest/globals";

import { Client, InMemoryTransport } from "@modelcontextprotocol/client";

import { createServer } from "../src/mcp-server";

describe("RTL Text Tools MCP Server", () => {
  let client: Client;
  let server: ReturnType<typeof createServer>;

  beforeEach(async () => {
    server = createServer();

    client = new Client({
      name: "rtl-text-tools-test-client",
      version: "1.0.0",
    });

    const [clientTransport, serverTransport] =
      InMemoryTransport.createLinkedPair();

    await Promise.all([
      client.connect(clientTransport),
      server.connect(serverTransport),
    ]);
  });

  afterEach(async () => {
    await Promise.all([client.close(), server.close()]);
  });

  // ─── Tool Registration ──────────────────────────────

  describe("Tool Registration", () => {
    it("should register all 28 tools", async () => {
      const result = await client.listTools();

      expect(result.tools).toHaveLength(28);
    });

    it("should register the v1.4 tools", async () => {
      const names = (await client.listTools()).tools.map((tool) => tool.name);

      for (const name of [
        "to_latin_digits",
        "fix_zwnj",
        "normalize_for_search",
        "get_direction",
        "detect_bidi_override",
        "sanitize_bidi",
        "number_to_words",
        "format_money",
        "fix_keyboard_layout",
      ]) {
        expect(names).toContain(name);
      }
    });

    it("should mark every tool read-only", async () => {
      const { tools } = await client.listTools();
      expect(tools.every((t) => t.annotations?.readOnlyHint === true)).toBe(true);
    });

    it("should register the main RTL tools", async () => {
      const result = await client.listTools();

      const names = result.tools.map((tool) => tool.name);

      expect(names).toContain("fix_rtl_text");
      expect(names).toContain("detect_rtl");
      expect(names).toContain("convert_rtl_punctuation");
      expect(names).toContain("move_ellipsis");
      expect(names).toContain("wrap_rtl");
      expect(names).toContain("wrap_ltr");
    });
  });

  // ─── RTL Detection ───────────────────────────────────

  describe("detect_rtl", () => {
    it("should detect Persian text", async () => {
      const result = await client.callTool({
        name: "detect_rtl",
        arguments: { text: "سلام دنیا" },
      });

      expect(result.content).toEqual([{ type: "text", text: "true" }]);
    });

    it("should return false for English text", async () => {
      const result = await client.callTool({
        name: "detect_rtl",
        arguments: { text: "Hello world" },
      });

      expect(result.content).toEqual([{ type: "text", text: "false" }]);
    });
  });

  // ─── Main RTL Fixer ──────────────────────────────────

  describe("fix_rtl_text", () => {
    it("should normalize Persian text", async () => {
      const result = await client.callTool({
        name: "fix_rtl_text",
        arguments: {
          text: "سلام 123",
          lang: "persian",
        },
      });

      expect(result.isError).not.toBe(true);
      expect(result.content[0]).toMatchObject({
        type: "text",
      });
    });

    it("should accept the new languages and options", async () => {
      const call = (args: Record<string, unknown>) =>
        client.callTool({ name: "fix_rtl_text", arguments: args });

      expect((await call({ text: "كوردي 12", lang: "kurdish" })).content).toEqual([
        { type: "text", text: "کوردی ١٢" },
      ]);
      expect((await call({ text: "كور 12", lang: "pashto" })).content).toEqual([
        { type: "text", text: "کور ۱۲" },
      ]);
      expect((await call({ text: "می روم", lang: "dari", fixZWNJ: true })).content).toEqual([
        { type: "text", text: "می\u200Cروم" },
      ]);
      expect(
        (await call({ text: "سلام", addBidiMarkers: true, bidiMarkerStyle: "isolate" })).content,
      ).toEqual([{ type: "text", text: "\u200F\u2067سلام\u2069" }]);
    });

    it("should reject unsupported languages", async () => {
      const result = await client.callTool({
        name: "fix_rtl_text",
        arguments: {
          text: "سلام",
          lang: "english",
        },
      });

      expect(result.isError).toBe(true);
    });
  });

  // ─── Digit Conversion ───────────────────────────────

  describe("Digit Conversion", () => {
    it("should convert Latin digits to Persian digits", async () => {
      const result = await client.callTool({
        name: "to_persian_digits",
        arguments: { text: "1234567890" },
      });

      expect(result.content[0]).toEqual({
        type: "text",
        text: "۱۲۳۴۵۶۷۸۹۰",
      });
    });

    it("should convert Latin digits to Arabic-Indic digits", async () => {
      const result = await client.callTool({
        name: "to_arabic_digits",
        arguments: { text: "123" },
      });

      expect(result.content[0]).toEqual({
        type: "text",
        text: "١٢٣",
      });
    });
  });

  // ─── Arabic Utilities ───────────────────────────────

  describe("Arabic Utilities", () => {
    it("should normalize Arabic Alef", async () => {
      const result = await client.callTool({
        name: "normalize_arabic_alef",
        arguments: { text: "أحمد" },
      });

      expect(result.content[0]).toMatchObject({
        type: "text",
        text: "احمد",
      });
    });

    it("should normalize Arabic Yeh", async () => {
      const result = await client.callTool({
        name: "normalize_arabic_yeh",
        arguments: { text: "على" },
      });

      expect(result.content[0]).toMatchObject({
        type: "text",
        text: "علي",
      });
    });
  });

  // ─── Persian Utilities ──────────────────────────────

  describe("Persian Utilities", () => {
    it("should normalize Persian characters", async () => {
      const result = await client.callTool({
        name: "normalize_persian_chars",
        arguments: { text: "يكي" },
      });

      expect(result.content[0]).toMatchObject({
        type: "text",
        text: "یکی",
      });
    });
  });

  // ─── Input Validation ───────────────────────────────

  describe("Input Validation", () => {
    it("should reject missing text", async () => {
      const result = await client.callTool({
        name: "detect_rtl",
        arguments: {},
      });

      expect(result.isError).toBe(true);
    });

    it("should reject invalid input types", async () => {
      const result = await client.callTool({
        name: "to_persian_digits",
        arguments: { text: 123 },
      });

      expect(result.isError).toBe(true);
    });
  });

  // ─── v1.4 Tools ─────────────────────────────────────

  describe("v1.4 tools", () => {
    const text = async (name: string, args: Record<string, unknown>) => {
      const result = await client.callTool({ name, arguments: args });
      expect(result.isError).not.toBe(true);
      return (result.content as Array<{ type: string; text: string }>)[0].text;
    };

    it("to_latin_digits", async () => {
      expect(await text("to_latin_digits", { text: "۱۲۳ ٤٥٦" })).toBe("123 456");
      expect(await text("to_latin_digits", { text: "۱٬۲۵۰٫۵", separators: true })).toBe("1,250.5");
    });

    it("fix_zwnj", async () => {
      expect(await text("fix_zwnj", { text: "می روم به کتاب خانه ها" })).toBe(
        "می\u200Cروم به کتاب خانه\u200Cها",
      );
    });

    it("normalize_for_search", async () => {
      expect(await text("normalize_for_search", { text: "كتابِ عربي ۱۲۳" })).toBe("کتاب عربی 123");
      expect(await text("normalize_for_search", { text: "مدرسة", tehMarbuta: true })).toBe("مدرسه");
      expect(await text("normalize_for_search", { text: "کتاب", letters: "arabic" })).toBe("كتاب");
    });

    it("get_direction", async () => {
      expect(await text("get_direction", { text: "سلام world" })).toBe("rtl");
      expect(await text("get_direction", { text: "سلام hello", strategy: "ratio" })).toBe("mixed");
    });

    it("detect_bidi_override returns JSON findings", async () => {
      const findings = JSON.parse(await text("detect_bidi_override", { text: "photo\u202Egnp.exe" }));
      expect(findings).toHaveLength(1);
      expect(findings[0]).toMatchObject({ index: 5, abbr: "RLO", kind: "override" });
      expect(JSON.parse(await text("detect_bidi_override", { text: "clean" }))).toEqual([]);
    });

    it("sanitize_bidi", async () => {
      expect(await text("sanitize_bidi", { text: "photo\u202Egnp.exe" })).toBe("photognp.exe");
      expect(await text("sanitize_bidi", { text: "photo\u202Egnp.exe", mode: "escape" })).toBe(
        "photo<U+202E>gnp.exe",
      );
    });

    it("number_to_words", async () => {
      expect(await text("number_to_words", { number: "1250" })).toBe("هزار و دویست و پنجاه");
      expect(await text("number_to_words", { number: "18", lang: "dari" })).toBe("هژده");
      expect(await text("number_to_words", { number: "3000", lang: "ar" })).toBe("ثلاثة آلاف");
    });

    it("number_to_words rejects non-integers", async () => {
      const result = await client.callTool({ name: "number_to_words", arguments: { number: "1.5" } });
      expect(result.isError).toBe(true);
    });

    it("format_money", async () => {
      expect(await text("format_money", { amount: 1250, currency: "AFN" })).toBe("۱٬۲۵۰ افغانی");
      expect(await text("format_money", { amount: 1250, currency: "IRT", digits: "latin" })).toBe("1,250 تومان");
    });

    it("fix_keyboard_layout", async () => {
      expect(await text("fix_keyboard_layout", { text: "sghl" })).toBe("سلام");
      expect(await text("fix_keyboard_layout", { text: "سلام", from: "fa" })).toBe("sghl");
    });
  });

  // ─── Server metadata ────────────────────────────────

  describe("Server metadata", () => {
    it("should report the package version", async () => {
      const { VERSION } = await import("../src/version");
      expect(client.getServerVersion()?.version).toBe(VERSION);
    });
  });
});
