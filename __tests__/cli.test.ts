/**
 * @jest-environment node
 */
import { spawn, spawnSync } from "child_process";
import { existsSync } from "fs";
import { join } from "path";
import { HELP, runCli } from "../src/cli";
import type { CliIO } from "../src/cli";
import { VERSION } from "../src/version";

function fakeIO(opts: { stdin?: string; tty?: boolean; files?: Record<string, string> } = {}) {
    const out: string[] = [];
    const err: string[] = [];
    const files: Record<string, string> = Object.assign({}, opts.files || {});
    let mcpStarted = 0;
    const io: CliIO = {
        readStdin: async () => opts.stdin || "",
        stdinIsTTY: opts.tty !== undefined ? opts.tty : false,
        stdout: (t) => { out.push(t); },
        stderr: (t) => { err.push(t); },
        readFile: (p) => {
            if (!(p in files)) {
                const e: any = new Error("ENOENT");
                e.code = "ENOENT";
                e.path = p;
                throw e;
            }
            return files[p];
        },
        writeFile: (p, c) => { files[p] = c; },
        startMcp: async () => { mcpStarted++; },
    };
    return { io, out: () => out.join(""), err: () => err.join(""), files, mcpStarted: () => mcpStarted };
}

describe("CLI (in-process)", () => {
    it("prints help with --help, -h and help", async () => {
        for (const args of [["--help"], ["-h"], ["help"]]) {
            const f = fakeIO({ tty: true });
            expect(await runCli(args, f.io)).toBe(0);
            expect(f.out()).toBe(HELP);
        }
    });

    it("prints the version", async () => {
        const f = fakeIO();
        expect(await runCli(["--version"], f.io)).toBe(0);
        expect(f.out()).toBe(VERSION + "\n");
        const g = fakeIO();
        await runCli(["-v"], g.io);
        expect(g.out()).toBe(VERSION + "\n");
    });

    it("prints help when run without a command in a terminal", async () => {
        const f = fakeIO({ tty: true });
        expect(await runCli([], f.io)).toBe(0);
        expect(f.out()).toBe(HELP);
        expect(f.mcpStarted()).toBe(0);
    });

    it("starts the MCP server without a command when stdin is piped (backward compatibility)", async () => {
        const f = fakeIO({ tty: false });
        expect(await runCli([], f.io)).toBe(0);
        expect(f.mcpStarted()).toBe(1);
        expect(f.out()).toBe("");
    });

    it("starts the MCP server with the mcp command", async () => {
        const f = fakeIO({ tty: true });
        expect(await runCli(["mcp"], f.io)).toBe(0);
        expect(f.mcpStarted()).toBe(1);
    });

    describe("fix", () => {
        it("fixes stdin line by line", async () => {
            const f = fakeIO({ stdin: "سلام, عدد 123...\nخط دوم?\n" });
            expect(await runCli(["fix"], f.io)).toBe(0);
            expect(f.out()).toBe("...سلام، عدد ۱۲۳\nخط دوم؟\n");
        });

        it("preserves CRLF line endings", async () => {
            const f = fakeIO({ stdin: "سلام 1\r\nدنیا 2\r\n" });
            await runCli(["fix"], f.io);
            expect(f.out()).toBe("سلام ۱\r\nدنیا ۲\r\n");
        });

        it("supports --lang (both --lang x and --lang=x)", async () => {
            const a = fakeIO({ stdin: "مرحبا 123" });
            await runCli(["fix", "--lang", "arabic"], a.io);
            expect(a.out()).toBe("مرحبا ١٢٣");
            const b = fakeIO({ stdin: "كوردي 123" });
            await runCli(["fix", "--lang=kurdish"], b.io);
            expect(b.out()).toBe("کوردی ١٢٣");
        });

        it("supports --zwnj, --bidi and --isolate", async () => {
            const a = fakeIO({ stdin: "می روم" });
            await runCli(["fix", "--zwnj"], a.io);
            expect(a.out()).toBe("می\u200Cروم");
            const b = fakeIO({ stdin: "سلام" });
            await runCli(["fix", "--bidi", "--isolate"], b.io);
            expect(b.out()).toBe("\u200F\u2067سلام\u2069");
            const c = fakeIO({ stdin: "سلام" });
            await runCli(["fix", "--bidi"], c.io);
            expect(c.out()).toBe("\u200F\u202Bسلام\u202C");
        });

        it("rejects an unknown language", async () => {
            const f = fakeIO({ stdin: "x" });
            expect(await runCli(["fix", "--lang", "klingon"], f.io)).toBe(2);
            expect(f.err()).toMatch(/--lang must be one of/);
        });

        it("reads files and prints them", async () => {
            const f = fakeIO({ files: { "a.txt": "سلام 1", "b.txt": "دنیا 2" } });
            expect(await runCli(["fix", "a.txt", "b.txt"], f.io)).toBe(0);
            expect(f.out()).toBe("سلام ۱دنیا ۲");
            expect(f.files["a.txt"]).toBe("سلام 1");
        });

        it("rewrites files with --write / -w", async () => {
            const f = fakeIO({ files: { "a.txt": "سلام 1", "b.txt": "Hello" } });
            expect(await runCli(["fix", "--write", "a.txt", "b.txt"], f.io)).toBe(0);
            expect(f.files["a.txt"]).toBe("سلام ۱");
            expect(f.files["b.txt"]).toBe("Hello");
            expect(f.err()).toBe("fixed a.txt\nunchanged b.txt\n");
            expect(f.out()).toBe("");
            const g = fakeIO({ files: { "c.txt": "می روم" } });
            await runCli(["zwnj", "-w", "c.txt"], g.io);
            expect(g.files["c.txt"]).toBe("می\u200Cروم");
        });

        it("requires a file for --write", async () => {
            const f = fakeIO({ stdin: "x" });
            expect(await runCli(["fix", "--write"], f.io)).toBe(2);
            expect(f.err()).toMatch(/--write needs at least one file/);
        });

        it("reports missing files", async () => {
            const f = fakeIO();
            expect(await runCli(["fix", "missing.txt"], f.io)).toBe(2);
            expect(f.err()).toMatch(/file not found: missing\.txt/);
        });

        it("treats arguments after -- as files", async () => {
            const f = fakeIO({ files: { "--weird": "سلام 1" } });
            await runCli(["fix", "--", "--weird"], f.io);
            expect(f.out()).toBe("سلام ۱");
        });
    });

    it("normalize", async () => {
        const f = fakeIO({ stdin: "كتابِ عربي‌ها ۱۲۳" });
        await runCli(["normalize"], f.io);
        expect(f.out()).toBe("کتاب عربی ها 123");
        const g = fakeIO({ stdin: "کتاب مدرسة" });
        await runCli(["normalize", "--arabic", "--teh-marbuta"], g.io);
        expect(g.out()).toBe("كتاب مدرسه");
    });

    it("digits", async () => {
        const run = async (args: string[], input: string) => {
            const f = fakeIO({ stdin: input });
            await runCli(args, f.io);
            return f.out();
        };
        expect(await run(["digits"], "۱۲۳ ٤٥٦")).toBe("123 456");
        expect(await run(["digits", "--latin"], "۱۲۳")).toBe("123");
        expect(await run(["digits", "--persian"], "123")).toBe("۱۲۳");
        expect(await run(["digits", "--arabic"], "123")).toBe("١٢٣");
    });

    it("direction", async () => {
        const f = fakeIO({ stdin: "سلام world" });
        await runCli(["direction"], f.io);
        expect(f.out()).toBe("rtl\n");
        const g = fakeIO({ stdin: "سلام hello" });
        await runCli(["direction", "--strategy", "ratio"], g.io);
        expect(g.out()).toBe("mixed\n");
        const h = fakeIO({ files: { "a": "hello", "b": "سلام" } });
        await runCli(["direction", "a", "b"], h.io);
        expect(h.out()).toBe("a: ltr\nb: rtl\n");
    });

    it("keyboard", async () => {
        const f = fakeIO({ stdin: "sghl" });
        await runCli(["keyboard"], f.io);
        expect(f.out()).toBe("سلام");
        const g = fakeIO({ stdin: "سلام" });
        await runCli(["keyboard", "--from", "fa"], g.io);
        expect(g.out()).toBe("sghl");
    });

    it("sanitize", async () => {
        const f = fakeIO({ stdin: "photo\u202Egnp.exe" });
        await runCli(["sanitize"], f.io);
        expect(f.out()).toBe("photognp.exe");
        const g = fakeIO({ stdin: "photo\u202Egnp.exe" });
        await runCli(["sanitize", "--escape"], g.io);
        expect(g.out()).toBe("photo<U+202E>gnp.exe");
    });

    it("check-bidi exits 1 and lists findings", async () => {
        const f = fakeIO({ files: { "evil.js": "ok\nx = 1; /*\u202E*/", "clean.js": "fine" } });
        expect(await runCli(["check-bidi", "evil.js", "clean.js"], f.io)).toBe(1);
        expect(f.out()).toBe("evil.js:2:10  RLO U+202E RIGHT-TO-LEFT OVERRIDE\n");
        expect(f.err()).toMatch(/Found 1 bidi control/);
    });

    it("check-bidi exits 0 for clean input (stdin)", async () => {
        const f = fakeIO({ stdin: "سلام" });
        expect(await runCli(["check-bidi"], f.io)).toBe(0);
        expect(f.out()).toBe("");
        const g = fakeIO({ stdin: "\u2066" });
        expect(await runCli(["check-bidi"], g.io)).toBe(1);
        expect(g.out()).toMatch(/^<stdin>:1:1/);
    });

    it("words", async () => {
        const f = fakeIO();
        await runCli(["words", "1250"], f.io);
        expect(f.out()).toBe("هزار و دویست و پنجاه\n");
        const g = fakeIO();
        await runCli(["words", "۱۸", "--lang", "dari"], g.io);
        expect(g.out()).toBe("هژده\n");
        const h = fakeIO({ stdin: " 1,000 \n" });
        await runCli(["words", "--lang=ar"], h.io);
        expect(h.out()).toBe("ألف\n");
        const bad = fakeIO();
        expect(await runCli(["words", "1.5"], bad.io)).toBe(2);
        expect(bad.err()).toMatch(/expected an integer/);
    });

    it("rejects unknown commands", async () => {
        const f = fakeIO();
        expect(await runCli(["frobnicate"], f.io)).toBe(2);
        expect(f.err()).toMatch(/Unknown command "frobnicate"/);
    });

    it("rethrows unexpected errors", async () => {
        const f = fakeIO();
        f.io.readStdin = async () => { throw new Error("boom"); };
        await expect(runCli(["fix"], f.io)).rejects.toThrow("boom");
    });
});

// ─── Built binaries (run after `npm run build`) ──────────────────────────────

const root = join(__dirname, "..");
const cliBin = join(root, "dist", "esm", "cli-bin.js");
const mcpBin = join(root, "dist", "esm", "bin.js");
const built = existsSync(cliBin) && existsSync(mcpBin);
const nodeMajor = parseInt(process.versions.node.split(".")[0], 10);
const describeBuilt = built ? describe : describe.skip;
const itMcp = nodeMajor >= 20 ? it : it.skip;

function initializeOverStdio(args: string[]): Promise<any> {
    return new Promise((resolve, reject) => {
        const child = spawn(process.execPath, args, { stdio: ["pipe", "pipe", "pipe"] });
        let buffer = "";
        const timer = setTimeout(() => {
            child.kill();
            reject(new Error("timeout waiting for MCP initialize response"));
        }, 10000);
        child.stdout.on("data", (chunk) => {
            buffer += chunk.toString();
            const line = buffer.split("\n").find((l) => l.trim().startsWith("{"));
            if (line) {
                clearTimeout(timer);
                child.kill();
                resolve(JSON.parse(line));
            }
        });
        child.on("error", reject);
        child.stdin.write(JSON.stringify({
            jsonrpc: "2.0",
            id: 1,
            method: "initialize",
            params: { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "jest", version: "1.0.0" } },
        }) + "\n");
    });
}

describeBuilt("CLI binaries (built)", () => {
    it("runs `fix` through stdin/stdout", () => {
        const r = spawnSync(process.execPath, [cliBin, "fix"], { input: "سلام, 123...\n", encoding: "utf8" });
        expect(r.status).toBe(0);
        expect(r.stdout).toBe("...سلام، ۱۲۳\n");
    });

    it("exits with code 1 from check-bidi", () => {
        const r = spawnSync(process.execPath, [cliBin, "check-bidi"], { input: "a\u202Eb", encoding: "utf8" });
        expect(r.status).toBe(1);
        expect(r.stdout).toMatch(/RLO/);
    });

    itMcp("rtl-text-tools-mcp answers an MCP initialize request", async () => {
        const res = await initializeOverStdio([mcpBin]);
        expect(res.id).toBe(1);
        expect(res.result.serverInfo.name).toBe("rtl-text-tools");
        expect(res.result.serverInfo.version).toBe(VERSION);
    }, 15000);

    itMcp("`rtl-text-tools` with no command and piped stdin still starts the MCP server", async () => {
        const res = await initializeOverStdio([cliBin]);
        expect(res.result.serverInfo.name).toBe("rtl-text-tools");
    }, 15000);

    itMcp("`rtl-text-tools mcp` starts the MCP server", async () => {
        const res = await initializeOverStdio([cliBin, "mcp"]);
        expect(res.result.serverInfo.name).toBe("rtl-text-tools");
    }, 15000);
});
