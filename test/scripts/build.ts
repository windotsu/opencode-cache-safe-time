import { execSync } from "node:child_process";

// Bundle the plugin entrypoint and emit type declarations.
// Usage: bun run build
execSync("bun build ./src/index.ts --target bun --outdir ./dist", { stdio: "inherit" });
execSync("tsc -p tsconfig.build.json", { stdio: "inherit" });
console.log("build done");
