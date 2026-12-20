/**
 * Stylelint plugin — import from `rtl-text-tools/stylelint`.
 *
 * Rule `rtl-text-tools/use-logical-properties` reports (and with `--fix`
 * rewrites) physical CSS such as `margin-left` or `text-align: right` to
 * logical CSS (`margin-inline-start`, `text-align: end`) so layouts flip
 * automatically in RTL.
 *
 * `stylelint` (>= 16.17) is an optional peer dependency; this entry point is
 * ESM-only, like Stylelint itself.
 *
 * @example
 * // stylelint.config.mjs
 * export default {
 *   plugins: ["rtl-text-tools/stylelint"],
 *   rules: { "rtl-text-tools/use-logical-properties": true },
 * };
 */
import stylelint from "stylelint";
import {suggestLogical} from "./logical-properties.js";
import type {SuggestLogicalOptions} from "./logical-properties.js";

export const ruleName = "rtl-text-tools/use-logical-properties";

const {createPlugin, utils} = stylelint;

export const messages = utils.ruleMessages(ruleName, {
    property: (from: string, to: string) => `Use logical property "${to}" instead of "${from}" (RTL-safe)`,
    value: (prop: string, from: string, to: string) => `Use "${prop}: ${to}" instead of "${prop}: ${from}" (RTL-safe)`,
});

const isString = (v: unknown) => typeof v === "string";
const isBoolean = (v: unknown) => typeof v === "boolean";

const rule = ((primary: unknown, secondaryOptions?: SuggestLogicalOptions) => {
    return (root: any, result: any) => {
        const valid = utils.validateOptions(
            result,
            ruleName,
            {actual: primary, possible: [true]},
            {
                actual: secondaryOptions,
                possible: {ignoreProperties: [isString], checkValues: [isBoolean]},
                optional: true,
            },
        );
        if (!valid) return;

        root.walkDecls((decl: any) => {
            const s = suggestLogical(decl.prop, decl.value, secondaryOptions);
            if (!s) return;
            const message = s.kind === "property"
                ? messages.property(decl.prop, s.to)
                : messages.value(decl.prop, s.from, s.to);
            utils.report({
                ruleName,
                result,
                node: decl,
                message,
                word: s.kind === "property" ? decl.prop : s.from,
                fix: () => {
                    if (s.kind === "property") decl.prop = s.to;
                    else decl.value = decl.value.replace(s.from, s.to);
                },
            } as any);
        });
    };
}) as any;

rule.ruleName = ruleName;
rule.messages = messages;
rule.meta = {
    url: "https://github.com/homayounmmdy/rtl-text-tools#stylelint-plugin",
    fixable: true,
};

const plugin = createPlugin(ruleName, rule);

export default plugin;
