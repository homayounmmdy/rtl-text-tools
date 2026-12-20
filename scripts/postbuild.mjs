// Marks each build folder with its module format so Node and TypeScript
// interpret the `.js` / `.d.ts` files inside it correctly, and makes the
// CLI entry points executable.
import { writeFileSync, chmodSync, existsSync } from "node:fs";
import { join } from "node:path";

const dist = new URL("../dist/", import.meta.url).pathname;

writeFileSync(join(dist, "esm", "package.json"), JSON.stringify({ type: "module", sideEffects: ["./bin.js", "./cli-bin.js"] }, null, 2) + "\n");
writeFileSync(join(dist, "cjs", "package.json"), JSON.stringify({ type: "commonjs", sideEffects: ["./bin.js", "./cli-bin.js"] }, null, 2) + "\n");

for (const file of ["esm/bin.js", "esm/cli-bin.js"]) {
  const p = join(dist, file);
  if (existsSync(p)) chmodSync(p, 0o755);
}
