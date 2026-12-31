import { Plugin } from "@opencode/plugin";
import {
    currentDateTimeInputJsonSchema,
    formatCurrentDateTime,
    parseCurrentDateTimeInput,
    stripDateFromParts,
} from "./time.ts";

export {
    currentDateTimeInputJsonSchema,
    currentDateTimeInputSchema,
    formatCurrentDateTime,
    parseCurrentDateTimeInput,
    stripDate,
    stripDateFromParts,
    toIsoSeconds,
} from "./time.ts";
export type { CurrentDateTimeInput, CurrentDateTimeResult } from "./time.ts";

/**
 * Cache-safe time for OpenCode v2.
 *
 * 1. Strips volatile "Today's date: …" lines from every outgoing system
 *    prompt (agent loop, compaction, generate, title), so the cached
 *    prefix stays byte-identical across requests.
 * 2. Registers a `get_current_datetime` tool so the model can still ask
 *    for the current time on demand.
 */
export default Plugin.define({
    id: "cache-safe-time",
    async setup(ctx) {
        // Strip dates from every model-request kind. A hook that only covers
        // "context" would miss compaction, generate and title requests.
        for (const name of ["context", "compaction", "generate", "title"] as const) {
            await ctx.session.hook(name, (event) => {
                event.system = stripDateFromParts(event.system);
            });
        }

        await ctx.tool.transform((editor) => {
            editor.add({
                name: "get_current_datetime",
                description:
                    "Returns the current local date and time (with weekday and timezone) and UTC ISO-8601 timestamp. Call this whenever you need today's date or the current time.",
                input: currentDateTimeInputJsonSchema,
                options: { codemode: false },
                async execute(input: unknown) {
                    return {
                        content: JSON.stringify(
                            formatCurrentDateTime(parseCurrentDateTimeInput(input) ?? {}),
                        ),
                    };
                },
            });
        });
    },
});
