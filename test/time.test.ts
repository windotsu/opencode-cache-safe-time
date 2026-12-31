import { describe, expect, test } from "bun:test";
import {
    formatCurrentDateTime,
    parseCurrentDateTimeInput,
    stripDate,
    stripDateFromParts,
    toIsoSeconds,
} from "../src/time.ts";

describe("toIsoSeconds", () => {
    test("truncates milliseconds", () => {
        expect(toIsoSeconds(new Date("2026-12-28T12:34:56.789Z"))).toBe("2026-12-28T12:34:56Z");
    });
});

describe("stripDate", () => {
    test("removes English date line and its newline", () => {
        expect(stripDate("Today's date: Mon Dec 28 2026\nYou are helpful.")).toBe(
            "You are helpful.",
        );
    });

    test("removes full English date with weekday and comma", () => {
        expect(stripDate("Today's date: Monday, December 28, 2026\nHello")).toBe("Hello");
    });

    test("removes ISO date line including trailing time", () => {
        expect(stripDate("Today's date: 2026-12-28 12:34:56\nHello")).toBe("Hello");
    });

    test("removes numeric date line", () => {
        expect(stripDate("Today's date: 12/28/2026\nHello")).toBe("Hello");
        expect(stripDate("Today's date: 28.12.2026\nHello")).toBe("Hello");
        expect(stripDate("Today's date: 12-28-26\nHello")).toBe("Hello");
    });

    test("removes multiple occurrences and handles case/curly apostrophe", () => {
        const input = "today’s date: Mon Dec 28 2026\nKeep\nTODAY'S DATE: 2026-12-28\nEnd";
        expect(stripDate(input)).toBe("Keep\nEnd");
    });

    test("leaves non-matching lines untouched", () => {
        expect(stripDate("Today is a good day.\nHello")).toBe("Today is a good day.\nHello");
        expect(stripDate("Yesterday's date: Mon Dec 28 2026\nHello")).toBe(
            "Yesterday's date: Mon Dec 28 2026\nHello",
        );
        expect(stripDate("Today's date: tomorrow\nHello")).toBe("Today's date: tomorrow\nHello");
        expect(stripDate("")).toBe("");
    });
});

describe("stripDateFromParts", () => {
    test("strips text parts and keeps non-text parts by reference", () => {
        const media = {
            type: "media",
            media: { source: { type: "bytes", data: new Uint8Array() } },
        };
        const clean = { type: "text", text: "hello" };
        const dirty = { type: "text", text: "Today's date: Mon Dec 28 2026\nhello" };

        const result = stripDateFromParts([dirty, clean, media]);

        expect(result[0]).toEqual({ type: "text", text: "hello" });
        expect(result[0]).not.toBe(dirty);
        expect(result[1]).toBe(clean);
        expect(result[2]).toBe(media);
    });
});

describe("formatCurrentDateTime", () => {
    const fixed = new Date("2026-12-28T12:34:56Z");

    test("formats UTC with weekday and timezone name", () => {
        const result = formatCurrentDateTime({ timezone: "UTC" }, fixed);
        expect(result).toEqual({
            local: "Mon, Dec 28, 2026, 12:34:56 PM UTC",
            timezone: "UTC",
            utc: "2026-12-28T12:34:56Z",
        });
    });

    test("formats a named IANA timezone", () => {
        const result = formatCurrentDateTime({ timezone: "America/New_York" }, fixed);
        expect(result).toMatchObject({ timezone: "America/New_York", utc: "2026-12-28T12:34:56Z" });
        expect("local" in result && result.local).toContain("Dec 28, 2026, 07:34:56 AM");
    });

    test("invalid timezone reports an error but still returns UTC", () => {
        const result = formatCurrentDateTime({ timezone: "Not/AZone" }, fixed);
        expect(result).toMatchObject({ utc: "2026-12-28T12:34:56Z" });
        expect("error" in result && result.error).toContain("Invalid timezone");
    });

    test("missing or empty timezone uses the system local timezone", () => {
        const expected = Intl.DateTimeFormat().resolvedOptions().timeZone;
        for (const input of [{}, { timezone: "" }, { timezone: "   " }]) {
            const result = formatCurrentDateTime(input, fixed);
            expect(result).toMatchObject({ timezone: expected, utc: "2026-12-28T12:34:56Z" });
        }
    });

    test("non-string timezone falls back to the system local timezone", () => {
        const expected = Intl.DateTimeFormat().resolvedOptions().timeZone;
        expect(parseCurrentDateTimeInput({ timezone: 42 })).toBeUndefined();
        const result = formatCurrentDateTime(
            parseCurrentDateTimeInput({ timezone: 42 }) ?? {},
            fixed,
        );
        expect(result).toMatchObject({ timezone: expected });
    });
});

describe("parseCurrentDateTimeInput", () => {
    test("accepts a valid timezone and an empty object", () => {
        expect(parseCurrentDateTimeInput({ timezone: "UTC" })).toEqual({ timezone: "UTC" });
        expect(parseCurrentDateTimeInput({})).toEqual({});
    });

    test("rejects unknown keys, non-objects, and non-string timezones", () => {
        expect(parseCurrentDateTimeInput({ timezone: "UTC", extra: true })).toBeUndefined();
        expect(parseCurrentDateTimeInput({ timezone: 42 })).toBeUndefined();
        expect(parseCurrentDateTimeInput("UTC")).toBeUndefined();
        expect(parseCurrentDateTimeInput(null)).toBeUndefined();
    });
});
