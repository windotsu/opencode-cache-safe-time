import { readFileSync, writeFileSync } from "node:fs";
import { execSync } from "node:child_process";

// Bump package.json version, commit and tag it.
// Usage: bun run test/scripts/version.ts <patch|minor|major>
const kind = process.argv[2];
if (kind === undefined || !["patch", "minor", "major"].includes(kind)) {
    console.error("usage: bun run test/scripts/version.ts <patch|minor|major>");
    process.exit(1);
}

const pkg = JSON.parse(readFileSync("package.json", "utf8")) as { version: string };
const parts = pkg.version.split(".").map(Number);
if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) {
    console.error(`invalid semver version: ${pkg.version}`);
    process.exit(1);
}
const [major, minor, patch] = parts as [number, number, number];
const next =
    kind === "major"
        ? `${major + 1}.0.0`
        : kind === "minor"
          ? `${major}.${minor + 1}.0`
          : `${major}.${minor}.${patch + 1}`;

pkg.version = next;
writeFileSync("package.json", `${JSON.stringify(pkg, null, 4)}\n`);
console.log(`version ${pkg.version} -> ${next}`);

execSync(`git add package.json`, { stdio: "inherit" });
execSync(`git commit -m "Release v${next}"`, { stdio: "inherit" });
execSync(`git tag v${next}`, { stdio: "inherit" });
console.log(`tagged v${next}`);
