import { existsSync, rmSync } from "node:fs";
import { join } from "node:path";

// Remove build artifacts and caches. Safe to run repeatedly.
const targets = ["dist", "coverage", ".tsbuildinfo", "node_modules/.cache"];

for (const target of targets) {
    const path = join(process.cwd(), target);
    if (existsSync(path)) {
        rmSync(path, { recursive: true, force: true });
        console.log(`removed ${target}`);
    }
}

// Remove stray tarballs left by `npm pack` / `npm publish` dry runs.
for (const entry of await Array.fromAsync(new Bun.Glob("*.tgz").scan("."))) {
    rmSync(join(process.cwd(), entry), { force: true });
    console.log(`removed ${entry}`);
}

console.log("clean done");
