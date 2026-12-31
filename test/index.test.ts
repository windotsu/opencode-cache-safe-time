import { describe, expect, test } from "bun:test";
import plugin from "../src/index.ts";

// Minimal in-memory stand-in for the v2 plugin context. Captures hooks and
// tool registrations so setup() can be exercised without a running server.
function createFakeContext() {
    const hooks = new Map<string, (event: { system: unknown[] }) => void>();
    const tools: {
        name: string;
        input: unknown;
        options?: unknown;
        execute: (input: unknown) => Promise<{ content: string }>;
    }[] = [];

    const ctx = {
        session: {
            hook: async (name: string, callback: (event: { system: unknown[] }) => void) => {
                hooks.set(name, callback);
                return { dispose: async () => hooks.delete(name) };
            },
        },
        tool: {
            transform: async (
                callback: (editor: { add: (tool: (typeof tools)[number]) => void }) => void,
            ) => {
                callback({
                    add: (tool) => tools.push(tool),
                });
                return { dispose: async () => {} };
            },
        },
    };

    return { ctx, hooks, tools };
}

describe("plugin definition", () => {
    test("is a v2 Plugin.define with id cache-safe-time and async setup", () => {
        expect(plugin.id).toBe("cache-safe-time");
        expect(typeof plugin.setup).toBe("function");
    });
});

describe("setup", () => {
    test("registers date-stripping hooks for all four request kinds", async () => {
        const { ctx, hooks } = createFakeContext();
        await plugin.setup(ctx as never);

        expect([...hooks.keys()].sort()).toEqual(["compaction", "context", "generate", "title"]);
    });

    test("hook strips date lines from text parts without mutating inputs", async () => {
        const { ctx, hooks } = createFakeContext();
        await plugin.setup(ctx as never);

        const dirty = { type: "text", text: "Today's date: Mon Dec 28 2026\nYou are helpful." };
        const event: { system: { type: string; text: string }[] } = { system: [dirty] };

        hooks.get("context")!(event);

        expect(event.system[0]).toEqual({ type: "text", text: "You are helpful." });
        expect(event.system[0]).not.toBe(dirty);
    });

    test("registers get_current_datetime tool with codemode disabled", async () => {
        const { ctx, tools } = createFakeContext();
        await plugin.setup(ctx as never);

        expect(tools).toHaveLength(1);
        expect(tools[0]!.name).toBe("get_current_datetime");
        expect(tools[0]!.options).toEqual({ codemode: false });
        expect(tools[0]!.input).toMatchObject({
            type: "object",
            additionalProperties: false,
            properties: {
                timezone: {
                    type: "string",
                    description:
                        "Optional IANA timezone (e.g., 'America/New_York', 'UTC'). Defaults to system local timezone.",
                },
            },
        });
    });

    test("tool returns JSON with local, timezone and UTC fields", async () => {
        const { ctx, tools } = createFakeContext();
        await plugin.setup(ctx as never);

        const { content } = await tools[0]!.execute({ timezone: "UTC" });
        const parsed = JSON.parse(content) as Record<string, unknown>;
        expect(parsed.timezone).toBe("UTC");
        expect(parsed.utc).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/);
        expect(typeof parsed.local).toBe("string");
    });

    test("tool reports an error for an invalid timezone but still returns UTC", async () => {
        const { ctx, tools } = createFakeContext();
        await plugin.setup(ctx as never);

        const { content } = await tools[0]!.execute({ timezone: "Not/AZone" });
        const parsed = JSON.parse(content) as Record<string, unknown>;
        expect(parsed.error).toContain("Invalid timezone");
        expect(parsed.utc).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/);
    });
});
