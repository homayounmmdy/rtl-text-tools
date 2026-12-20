/**
 * React bindings for rtl-text-tools — import from `rtl-text-tools/react`.
 *
 * React is an optional peer dependency: it is never bundled, and the core
 * `rtl-text-tools` entry point does not import it.
 */
import {createElement, useMemo} from "react";
import type {ElementType, ReactNode, ReactElement, HTMLAttributes} from "react";
import {getDirection} from "./bidi.js";
import type {GetDirectionOptions} from "./bidi.js";

/** A value for the HTML `dir` attribute. */
export type DirAttribute = "rtl" | "ltr" | "auto";

/**
 * Maps a {@link getDirection} result to an HTML `dir` value:
 * `"rtl"`/`"ltr"` as-is, `"mixed"`/`"neutral"` → `"auto"`.
 */
export function toDirAttribute(text: string, options?: GetDirectionOptions): DirAttribute {
    var d = getDirection(text, options);
    return d === "rtl" || d === "ltr" ? d : "auto";
}

/**
 * React hook that returns the `dir` attribute value for a piece of text,
 * memoized on the text and strategy.
 *
 * @param text    - The text that will be rendered
 * @param options - Detection options, see `getDirection` (default strategy: first-strong)
 * @returns `"rtl"`, `"ltr"`, or `"auto"` when the text is neutral or mixed
 *
 * @example
 * function Comment({ body }: { body: string }) {
 *   const dir = useDirection(body);
 *   return <p dir={dir}>{body}</p>;
 * }
 */
export function useDirection(text: string | null | undefined, options?: GetDirectionOptions): DirAttribute {
    var strategy = options && options.strategy;
    var threshold = options && options.mixedThreshold;
    return useMemo(function () {
        return toDirAttribute(text || "", {strategy: strategy, mixedThreshold: threshold});
    }, [text, strategy, threshold]);
}

/** Props of {@link BidiText}. */
export interface BidiTextProps extends HTMLAttributes<HTMLElement> {
    /** The content. When it is a string (or number) its direction is detected. */
    children?: ReactNode;
    /**
     * Force a direction. By default it is computed from string children
     * (`"auto"` for non-string children, so the browser decides).
     */
    dir?: DirAttribute;
    /** Element to render. @default "bdi" */
    as?: ElementType;
    /** Detection strategy, see `getDirection`. @default "first-strong" */
    strategy?: GetDirectionOptions["strategy"];
}

function textOf(children: ReactNode): string | null {
    if (typeof children === "string") return children;
    if (typeof children === "number") return String(children);
    if (Array.isArray(children)) {
        var parts: string[] = [];
        for (var i = 0; i < children.length; i++) {
            var t = textOf(children[i] as ReactNode);
            if (t === null) return null;
            parts.push(t);
        }
        return parts.join("");
    }
    if (children === null || children === undefined || typeof children === "boolean") return "";
    return null;
}

/**
 * Renders user-generated or mixed-direction text **isolated** from its
 * surroundings, so a Persian name inside an English sentence (or a number /
 * URL inside Persian text) cannot scramble the rest of the line.
 *
 * Renders a `<bdi>` element by default. With `as="span"` (or any element)
 * it adds `unicode-bidi: isolate` so the isolation still applies.
 *
 * @example
 * <p>Posted by <BidiText>{user.name}</BidiText>: 3 comments</p>
 * // → <p>Posted by <bdi dir="rtl">علی</bdi>: 3 comments</p>
 *
 * <BidiText as="span" dir="ltr">{fileName}</BidiText>
 */
export function BidiText(props: BidiTextProps): ReactElement {
    var as = props.as || "bdi";
    var rest: Record<string, unknown> = {};
    for (var key in props) {
        if (Object.prototype.hasOwnProperty.call(props, key) && key !== "as" && key !== "strategy" && key !== "dir" && key !== "children") {
            rest[key] = (props as unknown as Record<string, unknown>)[key];
        }
    }
    var text = textOf(props.children);
    var computed = useDirection(text, {strategy: props.strategy});
    rest.dir = props.dir || (text === null ? "auto" : computed);
    if (as !== "bdi") {
        rest.style = Object.assign({unicodeBidi: "isolate"}, props.style || {});
    }
    return createElement(as, rest, props.children);
}
