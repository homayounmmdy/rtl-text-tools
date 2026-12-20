import { fixKeyboardLayout } from "../src";

describe("fixKeyboardLayout", () => {
    it("handles empty, null and undefined input", () => {
        expect(fixKeyboardLayout("")).toBe("");
        expect(fixKeyboardLayout(null)).toBeNull();
        expect(fixKeyboardLayout(undefined)).toBeUndefined();
    });

    it("converts English keys to Persian (default)", () => {
        expect(fixKeyboardLayout("sghl")).toBe("سلام");
        expect(fixKeyboardLayout("sghl o,fd?")).toBe("سلام خوبی؟");
        expect(fixKeyboardLayout("lk fi la;g ldvl", { from: "en", to: "fa" })).toBe("من به مشکل میرم");
    });

    it("maps the Persian-only letters of ISIRI 9147", () => {
        expect(fixKeyboardLayout("m")).toBe("پ"); // pe on M (not backslash)
        expect(fixKeyboardLayout("]")).toBe("چ");
        expect(fixKeyboardLayout("C")).toBe("ژ");
        expect(fixKeyboardLayout("'")).toBe("گ");
        expect(fixKeyboardLayout(";")).toBe("ک");
        expect(fixKeyboardLayout("H")).toBe("آ");
        expect(fixKeyboardLayout("B")).toBe("\u200C"); // ZWNJ on Shift+B
    });

    it("converts Persian back to English keys", () => {
        expect(fixKeyboardLayout("اثممخ", { from: "fa", to: "en" })).toBe("hello");
        expect(fixKeyboardLayout("سلام", { from: "fa" })).toBe("sghl");
        expect(fixKeyboardLayout("پژ", { from: "fa" })).toBe("mC");
    });

    it("round-trips", () => {
        const typed = "the quick brown fox";
        expect(fixKeyboardLayout(fixKeyboardLayout(typed), { from: "fa" })).toBe(typed);
    });

    it("keeps characters without a mapping", () => {
        expect(fixKeyboardLayout("sghl 123 . / 😀")).toBe("سلام 123 . / 😀");
    });

    it("converts digits only when asked", () => {
        expect(fixKeyboardLayout("123", { digits: true })).toBe("۱۲۳");
        expect(fixKeyboardLayout("۱۲۳", { from: "fa", digits: true })).toBe("123");
        expect(fixKeyboardLayout("۱۲۳", { from: "fa" })).toBe("۱۲۳");
    });

    it("returns the text unchanged when from === to", () => {
        expect(fixKeyboardLayout("sghl", { from: "en", to: "en" })).toBe("sghl");
    });
});
