/**
 * Command-line interface for rtl-text-tools.
 *
 *   rtl-text-tools fix file.txt --lang persian --write
 *   cat file.txt | rtl-text-tools normalize
 *   rtl-text-tools mcp
 *
 * The logic lives in {@link runCli} so it can be tested in-process; the
 * executable wrapper is `cli-bin.ts`.
 */
import {readFileSync, writeFileSync} from "node:fs";
import {fixRTL} from "./index.js";
import type {Language} from "./index.js";
import type {FixRTLOptions} from "./types/FixRTLOptions.js";
import {toLatinDigits} from "./digits.js";
import {toPersianDigits} from "./languages/persian.js";
import {toArabicDigits} from "./languages/arabic.js";
import {fixZWNJ} from "./languages/zwnj.js";
import {normalizeForSearch} from "./normalize.js";
import {detectBidiOverride, getDirection, sanitizeBidi} from "./bidi.js";
import {fixKeyboardLayout} from "./keyboard.js";
import {numberToWords} from "./numbers.js";
import type {NumberWordsLanguage} from "./numbers.js";
import {VERSION} from "./version.js";

/** I/O used by {@link runCli}; injectable for tests. */
export interface CliIO {
    /** Reads all of standard input. */
    readStdin(): Promise<string>;
    /** Whether standard input is an interactive terminal. */
    stdinIsTTY: boolean;
    stdout(text: string): void;
    stderr(text: string): void;
    readFile(path: string): string;
    writeFile(path: string, content: string): void;
    /** Starts the MCP stdio server (never resolves while the server runs). */
    startMcp(): Promise<void>;
}

const LANGS: Language[] = ["arabic", "persian", "hebrew", "urdu", "dari", "pashto", "kurdish", "sindhi"];

export const HELP = `rtl-text-tools v${VERSION} — RTL text utilities

Usage:
  rtl-text-tools <command> [file...] [options]
  (reads standard input when no file is given, writes to standard output)

Commands:
  fix          Apply fixRTL line by line (digits, punctuation, brackets, ellipsis…)
                 --lang <${LANGS.join("|")}>   (default: persian)
                 --zwnj         also fix Persian half-spaces
                 --bidi         wrap the output in bidi markers
                 --isolate      with --bidi: use RLI/PDI instead of RLE/PDF
  zwnj         Fix Persian half-spaces (می روم → می‌روم, کتاب ها → کتاب‌ها)
  normalize    Normalize for search (ي→ی, ك→ک, harakat, tatweel, digits…)
                 --arabic       unify to Arabic ي/ك instead of Persian ی/ک
                 --teh-marbuta  also unify ة with ه
  digits       Convert digits: --latin (default) | --persian | --arabic
  direction    Print the text direction: rtl | ltr | mixed | neutral
                 --strategy <first-strong|ratio>   (default: first-strong)
  keyboard     Fix text typed with the wrong layout (sghl → سلام)
                 --from <en|fa>  (default: en)
  sanitize     Remove dangerous bidi override characters
                 --escape       replace them with <U+202E> instead
  check-bidi   Report bidi override characters (Trojan Source);
               exits with code 1 when any are found
  words <n>    Spell out an integer   --lang <fa|dari|ar>
  mcp          Start the MCP server on stdio (same as rtl-text-tools-mcp)

Options:
  --write, -w  Overwrite the given files instead of printing
  --help, -h   Show this help
  --version    Show the version

Running with no command while standard input is not a terminal starts the
MCP server, for compatibility with MCP clients configured with
"npx -y rtl-text-tools" before v1.4.0.
`;

interface ParsedArgs {
    command: string | undefined;
    positionals: string[];
    flags: Record<string, string | boolean>;
}

const VALUE_FLAGS = ["lang", "strategy", "from", "to"];

function parseArgs(argv: string[]): ParsedArgs {
    const flags: Record<string, string | boolean> = {};
    const positionals: string[] = [];
    let command: string | undefined;
    for (let i = 0; i < argv.length; i++) {
        const arg = argv[i];
        if (arg === "--") {
            positionals.push(...argv.slice(i + 1));
            break;
        }
        if (arg.startsWith("--")) {
            const eq = arg.indexOf("=");
            const name = eq === -1 ? arg.slice(2) : arg.slice(2, eq);
            if (eq !== -1) {
                flags[name] = arg.slice(eq + 1);
            } else if (VALUE_FLAGS.indexOf(name) !== -1 && i + 1 < argv.length) {
                flags[name] = argv[++i];
            } else {
                flags[name] = true;
            }
        } else if (arg === "-w") {
            flags.write = true;
        } else if (arg === "-h") {
            flags.help = true;
        } else if (arg === "-v") {
            flags.version = true;
        } else if (command === undefined) {
            command = arg;
        } else {
            positionals.push(arg);
        }
    }
    return {command, positionals, flags};
}

class CliError extends Error {}

function stringFlag(flags: Record<string, string | boolean>, name: string, allowed: string[], fallback: string): string {
    const v = flags[name];
    if (v === undefined) return fallback;
    if (typeof v !== "string" || allowed.indexOf(v) === -1) {
        throw new CliError(`--${name} must be one of: ${allowed.join(", ")}`);
    }
    return v;
}

type Transform = (text: string) => string;

function buildTransform(command: string, flags: Record<string, string | boolean>): Transform | null {
    switch (command) {
        case "fix": {
            const lang = stringFlag(flags, "lang", LANGS, "persian") as Language;
            const opts = {
                lang,
                fixZWNJ: !!flags.zwnj,
                addBidiMarkers: !!flags.bidi,
                bidiMarkerStyle: flags.isolate ? "isolate" : "embed",
            } as FixRTLOptions;
            // Applied line by line, so trailing ellipses and bidi markers work per line
            return (t) => t.split(/(\r?\n)/).map((part, i) => (i % 2 ? part : fixRTL(part, opts))).join("");
        }
        case "zwnj":
            return (t) => fixZWNJ(t);
        case "normalize":
            return (t) => normalizeForSearch(t, {
                letters: flags.arabic ? "arabic" : "persian",
                tehMarbuta: !!flags["teh-marbuta"],
            });
        case "digits":
            if (flags.persian) return (t) => toPersianDigits(t);
            if (flags.arabic) return (t) => toArabicDigits(t);
            return (t) => toLatinDigits(t);
        case "keyboard": {
            const from = stringFlag(flags, "from", ["en", "fa"], "en") as "en" | "fa";
            return (t) => fixKeyboardLayout(t, {from});
        }
        case "sanitize":
            return (t) => sanitizeBidi(t, {mode: flags.escape ? "escape" : "remove"});
        default:
            return null;
    }
}

/**
 * Runs the CLI with the given arguments (without `node` and the script path).
 *
 * @returns The process exit code
 */
export async function runCli(argv: string[], io: CliIO = defaultIO()): Promise<number> {
    let args: ParsedArgs;
    try {
        args = parseArgs(argv);
        const {command, positionals, flags} = args;

        if (flags.version) {
            io.stdout(VERSION + "\n");
            return 0;
        }
        if (flags.help || command === "help") {
            io.stdout(HELP);
            return 0;
        }
        if (command === undefined) {
            if (!io.stdinIsTTY) {
                // Backward compatibility: before v1.4.0 this package's only binary
                // was the MCP server, so `npx -y rtl-text-tools` started it.
                await io.startMcp();
                return 0;
            }
            io.stdout(HELP);
            return 0;
        }

        if (command === "mcp") {
            await io.startMcp();
            return 0;
        }

        const readInputs = async (): Promise<Array<{ path: string | null; text: string }>> => {
            if (positionals.length === 0) return [{path: null, text: await io.readStdin()}];
            return positionals.map((p) => ({path: p, text: io.readFile(p)}));
        };

        if (command === "words") {
            const lang = stringFlag(flags, "lang", ["fa", "dari", "ar"], "fa") as NumberWordsLanguage;
            const raw = positionals.length ? positionals[0] : (await io.readStdin()).trim();
            try {
                io.stdout(numberToWords(toLatinDigits(raw).replace(/[,\u066C\s]/g, ""), {lang}) + "\n");
            } catch (e) {
                throw new CliError((e as Error).message);
            }
            return 0;
        }

        if (command === "direction") {
            const strategy = stringFlag(flags, "strategy", ["first-strong", "ratio"], "first-strong") as "first-strong" | "ratio";
            for (const input of await readInputs()) {
                const dir = getDirection(input.text, {strategy});
                io.stdout(positionals.length > 1 ? `${input.path}: ${dir}\n` : dir + "\n");
            }
            return 0;
        }

        if (command === "check-bidi") {
            let found = 0;
            for (const input of await readInputs()) {
                for (const f of detectBidiOverride(input.text)) {
                    found++;
                    io.stdout(`${input.path || "<stdin>"}:${f.line}:${f.column}  ${f.abbr} ${f.codePoint} ${f.name}\n`);
                }
            }
            if (found) {
                io.stderr(`Found ${found} bidi control character(s) that can reorder text.\n`);
                return 1;
            }
            return 0;
        }

        const transform = buildTransform(command, flags);
        if (!transform) {
            throw new CliError(`Unknown command "${command}". Run "rtl-text-tools --help".`);
        }
        if (flags.write && positionals.length === 0) {
            throw new CliError("--write needs at least one file");
        }
        for (const input of await readInputs()) {
            const output = transform(input.text);
            if (flags.write && input.path) {
                if (output !== input.text) io.writeFile(input.path, output);
                io.stderr(`${output !== input.text ? "fixed" : "unchanged"} ${input.path}\n`);
            } else {
                io.stdout(output);
            }
        }
        return 0;
    } catch (e) {
        if (e instanceof CliError) {
            io.stderr("rtl-text-tools: " + e.message + "\n");
            return 2;
        }
        const err = e as NodeJS.ErrnoException;
        if (err && err.code === "ENOENT") {
            io.stderr("rtl-text-tools: file not found: " + err.path + "\n");
            return 2;
        }
        throw e;
    }
}

/** The real process I/O. */
export function defaultIO(): CliIO {
    return {
        readStdin: () => new Promise<string>((resolve, reject) => {
            const chunks: Buffer[] = [];
            process.stdin.on("data", (c: Buffer) => chunks.push(c));
            process.stdin.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
            process.stdin.on("error", reject);
        }),
        stdinIsTTY: !!process.stdin.isTTY,
        stdout: (t) => { process.stdout.write(t); },
        stderr: (t) => { process.stderr.write(t); },
        readFile: (p) => readFileSync(p, "utf8"),
        writeFile: (p, c) => writeFileSync(p, c, "utf8"),
        startMcp: async () => {
            // Loaded lazily so text commands never load the MCP SDK
            const mod = await import("./mcp-stdio.js");
            mod.startMcpStdioServer();
        },
    };
}
