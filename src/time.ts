import { z } from "zod";

/**
 * Pure helpers for cache-safe-time.
 *
 * The goal is to keep the system prompt byte-identical across requests so
 * provider prompt caches hit: volatile date lines are removed from the
 * outgoing request, and the model asks `get_current_datetime` for the
 * current time instead.
 */

/** ISO 8601 UTC timestamp truncated to whole seconds, e.g. "2026-12-28T12:34:56Z". */
export const toIsoSeconds = (date: Date): string => date.toISOString().slice(0, 19) + "Z";

/**
 * Matches a "Today's date:" line (ASCII or curly apostrophe, any case) with:
 * - English dates: "Mon Dec 28 2026", "Dec 28, 2026", "Monday, December 28, 2026"
 * - ISO dates: "2026-12-28" (any trailing time on the line is dropped too)
 * - Numeric dates: "12/28/2026", "28.12.2026", "12-28-26"
 *
 * The whole line, including its newline, is removed. Lines that do not match
 * are returned untouched.
 */
const DATE_LINE =
    /^[’']?Today['’]s date:\s*(?:[A-Za-zÀ-ÿ]{2,},?\s+)?(?:[A-Za-zÀ-ÿ]{2,}\s+\d{1,2},?\s+\d{4}|\d{4}-\d{2}-\d{2}|\d{1,2}[\/.-]\d{1,2}[\/.-]\d{2,4})[^\n]*\n?/gim;

export const stripDate = (text: string): string => text.replace(DATE_LINE, "");

/**
 * Returns a copy of `parts` with date lines stripped from text parts.
 * Parts that do not change keep their identity; changed parts are shallow
 * copies, so callers can assign the result back without mutating the input.
 */
export function stripDateFromParts<T extends { readonly type: string; readonly text?: string }>(
    parts: readonly T[],
): T[] {
    return parts.map((part) => {
        if (part.type !== "text" || typeof part.text !== "string") return part;
        const stripped = stripDate(part.text);
        return stripped === part.text ? part : { ...part, text: stripped };
    });
}

/** Tool input schema. One source of truth for the JSON Schema and the runtime check. */
export const currentDateTimeInputSchema = z
    .object({
        timezone: z
            .string()
            .describe(
                "Optional IANA timezone (e.g., 'America/New_York', 'UTC'). Defaults to system local timezone.",
            ),
    })
    .partial()
    .strict();

export type CurrentDateTimeInput = z.infer<typeof currentDateTimeInputSchema>;

/** JSON Schema for the tool input, generated from the Zod schema. */
export const currentDateTimeInputJsonSchema = currentDateTimeInputSchema.toJSONSchema();

/**
 * Validate raw tool input with the Zod schema. Unknown keys are rejected
 * (`.strict()`), and a non-string `timezone` fails validation.
 */
export function parseCurrentDateTimeInput(input: unknown): CurrentDateTimeInput | undefined {
    const result = currentDateTimeInputSchema.safeParse(input);
    return result.success ? result.data : undefined;
}

export type CurrentDateTimeResult =
    { local: string; timezone: string; utc: string } | { error: string; utc: string };

/**
 * Format the current date/time for a tool result. `now` is injectable for
 * tests; in production the tool passes no `now` and the current instant is
 * used. An invalid or empty timezone falls back gracefully: an invalid one
 * yields `{ error, utc }`, an empty one uses the system local timezone.
 */
export function formatCurrentDateTime(
    input: CurrentDateTimeInput = {},
    now: Date = new Date(),
): CurrentDateTimeResult {
    const utc = toIsoSeconds(now);
    const requested = typeof input.timezone === "string" ? input.timezone.trim() : "";
    const fallback = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
    const timezone = requested || fallback;

    try {
        const local = new Intl.DateTimeFormat("en-US", {
            timeZone: timezone,
            weekday: "short",
            year: "numeric",
            month: "short",
            day: "numeric",
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
            timeZoneName: "short",
        }).format(now);
        return { local, timezone, utc };
    } catch (err) {
        return {
            error: `Invalid timezone: ${err instanceof Error ? err.message : String(err)}`,
            utc,
        };
    }
}
