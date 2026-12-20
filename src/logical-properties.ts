// ─── Physical → Logical CSS (used by the Stylelint plugin) ───────────────────

/**
 * Physical CSS properties and their logical equivalents. Logical properties
 * follow the writing direction, so one stylesheet works for both LTR and RTL.
 */
export var LOGICAL_PROPERTY_MAP: Record<string, string> = {
    "margin-left": "margin-inline-start",
    "margin-right": "margin-inline-end",
    "padding-left": "padding-inline-start",
    "padding-right": "padding-inline-end",
    "border-left": "border-inline-start",
    "border-right": "border-inline-end",
    "border-left-width": "border-inline-start-width",
    "border-right-width": "border-inline-end-width",
    "border-left-style": "border-inline-start-style",
    "border-right-style": "border-inline-end-style",
    "border-left-color": "border-inline-start-color",
    "border-right-color": "border-inline-end-color",
    "left": "inset-inline-start",
    "right": "inset-inline-end",
    "border-top-left-radius": "border-start-start-radius",
    "border-top-right-radius": "border-start-end-radius",
    "border-bottom-left-radius": "border-end-start-radius",
    "border-bottom-right-radius": "border-end-end-radius",
    "scroll-margin-left": "scroll-margin-inline-start",
    "scroll-margin-right": "scroll-margin-inline-end",
    "scroll-padding-left": "scroll-padding-inline-start",
    "scroll-padding-right": "scroll-padding-inline-end",
};

/** Properties whose `left`/`right` keyword values have logical equivalents. */
export var LOGICAL_VALUE_MAP: Record<string, Record<string, string>> = {
    "text-align": {left: "start", right: "end"},
    "float": {left: "inline-start", right: "inline-end"},
    "clear": {left: "inline-start", right: "inline-end"},
};

/** A suggested replacement returned by {@link suggestLogical}. */
export interface LogicalSuggestion {
    /** Whether the property name or the value should change. */
    kind: "property" | "value";
    /** The physical name/value found. */
    from: string;
    /** The logical replacement. */
    to: string;
}

/** Options for {@link suggestLogical}. */
export interface SuggestLogicalOptions {
    /** Property names to skip (case-insensitive). */
    ignoreProperties?: string[];
    /** Also check `text-align`, `float` and `clear` values. @default true */
    checkValues?: boolean;
}

/**
 * Returns the logical replacement for a CSS declaration, or `null` when the
 * declaration is already direction-agnostic.
 *
 * @example
 * suggestLogical("margin-left", "8px")  // { kind: "property", from: "margin-left", to: "margin-inline-start" }
 * suggestLogical("text-align", "right") // { kind: "value", from: "right", to: "end" }
 * suggestLogical("margin", "0 8px")     // null
 */
export function suggestLogical(prop: string, value: string, options?: SuggestLogicalOptions): LogicalSuggestion | null {
    if (!prop) return null;
    var name = prop.toLowerCase();
    var ignore = options && options.ignoreProperties ? options.ignoreProperties : [];
    for (var i = 0; i < ignore.length; i++) {
        if (String(ignore[i]).toLowerCase() === name) return null;
    }
    if (Object.prototype.hasOwnProperty.call(LOGICAL_PROPERTY_MAP, name)) {
        return {kind: "property", from: prop, to: LOGICAL_PROPERTY_MAP[name]};
    }
    if (options && options.checkValues === false) return null;
    if (Object.prototype.hasOwnProperty.call(LOGICAL_VALUE_MAP, name)) {
        var m = /^\s*(left|right)\s*(!important)?\s*$/i.exec(value || "");
        if (m) {
            var keyword = m[1].toLowerCase();
            return {kind: "value", from: m[1], to: LOGICAL_VALUE_MAP[name][keyword]};
        }
    }
    return null;
}
