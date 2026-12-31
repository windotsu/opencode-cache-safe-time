import plugin from "../../src/index.ts";
import { formatCurrentDateTime, stripDate } from "../../src/time.ts";

// Load-time smoke test: the plugin must export a v2 definition and its
// helpers must behave on the happy path. No server required.
const failures: string[] = [];

const expect = (condition: boolean, message: string) => {
    if (!condition) failures.push(message);
};

expect(
    plugin.id === "cache-safe-time",
    `plugin id should be "cache-safe-time", got ${String(plugin.id)}`,
);
expect(typeof plugin.setup === "function", "plugin.setup should be a function");

expect(
    stripDate("Today's date: Mon Dec 28 2026\nYou are helpful.") === "You are helpful.",
    "stripDate should remove the date line",
);

const result = formatCurrentDateTime({ timezone: "UTC" }, new Date("2026-12-28T12:34:56Z"));
expect(
    "utc" in result && result.utc === "2026-12-28T12:34:56Z",
    `formatCurrentDateTime should return whole-second UTC, got ${JSON.stringify(result)}`,
);
expect(
    "local" in result && typeof result.local === "string",
    "formatCurrentDateTime should return a local string",
);

if (failures.length > 0) {
    console.error(`smoke failed:\n- ${failures.join("\n- ")}`);
    process.exit(1);
}

console.log("smoke ok");
