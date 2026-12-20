/**
 * @jest-environment node
 */
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { BidiText, toDirAttribute, useDirection } from "../src/react";

function DirProbe(props: { text: string; strategy?: "first-strong" | "ratio" }) {
    const dir = useDirection(props.text, { strategy: props.strategy });
    return createElement("p", { dir }, props.text);
}

const render = (el: any) => renderToStaticMarkup(el);

describe("rtl-text-tools/react", () => {
    describe("toDirAttribute", () => {
        it("maps directions to dir attribute values", () => {
            expect(toDirAttribute("سلام")).toBe("rtl");
            expect(toDirAttribute("hello")).toBe("ltr");
            expect(toDirAttribute("123")).toBe("auto");
            expect(toDirAttribute("سلام hello", { strategy: "ratio" })).toBe("auto");
        });
    });

    describe("useDirection", () => {
        it("returns rtl / ltr / auto", () => {
            expect(render(createElement(DirProbe, { text: "سلام دنیا" }))).toBe('<p dir="rtl">سلام دنیا</p>');
            expect(render(createElement(DirProbe, { text: "Hello" }))).toBe('<p dir="ltr">Hello</p>');
            expect(render(createElement(DirProbe, { text: "123" }))).toBe('<p dir="auto">123</p>');
        });

        it("supports the ratio strategy", () => {
            expect(render(createElement(DirProbe, { text: "سلام hello", strategy: "ratio" }))).toBe('<p dir="auto">سلام hello</p>');
        });

        it("handles null text", () => {
            function NullProbe() {
                return createElement("i", { dir: useDirection(null) });
            }
            expect(render(createElement(NullProbe))).toBe('<i dir="auto"></i>');
        });
    });

    describe("BidiText", () => {
        it("renders an isolated <bdi> with the detected direction", () => {
            expect(render(createElement(BidiText, null, "علی"))).toBe('<bdi dir="rtl">علی</bdi>');
            expect(render(createElement(BidiText, null, "John"))).toBe('<bdi dir="ltr">John</bdi>');
            expect(render(createElement(BidiText, null, 42))).toBe('<bdi dir="auto">42</bdi>');
        });

        it("detects direction from arrays of strings", () => {
            expect(render(createElement(BidiText, null, "سلام", " ", "world"))).toBe('<bdi dir="rtl">سلام world</bdi>');
        });

        it("uses dir=auto for element children", () => {
            const html = render(createElement(BidiText, null, createElement("b", null, "سلام")));
            expect(html).toBe('<bdi dir="auto"><b>سلام</b></bdi>');
        });

        it("respects an explicit dir", () => {
            expect(render(createElement(BidiText, { dir: "ltr" }, "سلام"))).toBe('<bdi dir="ltr">سلام</bdi>');
        });

        it("adds unicode-bidi: isolate for other elements and passes props through", () => {
            const html = render(createElement(BidiText, { as: "span", className: "name", style: { color: "red" } }, "علی"));
            expect(html).toBe('<span class="name" style="unicode-bidi:isolate;color:red" dir="rtl">علی</span>');
        });

        it("isolates a name inside an English sentence", () => {
            const html = render(createElement("p", null, "Posted by ", createElement(BidiText, null, "مریم"), ": 3 comments"));
            expect(html).toBe('<p>Posted by <bdi dir="rtl">مریم</bdi>: 3 comments</p>');
        });

        it("renders empty content", () => {
            expect(render(createElement(BidiText, null))).toBe('<bdi dir="auto"></bdi>');
        });
    });
});
