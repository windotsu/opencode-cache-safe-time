# Changelog

All notable changes to this project are documented here. The format is based on
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project
adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [1.0.0] - 2026-12-31

First release. OpenCode 2.x plugin that keeps system prompts byte-stable for
prompt caching and adds a `get_current_datetime` tool.

### Added

- Typed v2 `Plugin.define` entrypoint in `src/index.ts`, stripping volatile
  `Today's date: …` lines from every model request kind: `context`,
  `compaction`, `generate`, and `title`.
- `get_current_datetime` tool (via `ctx.tool.transform`, `codemode: false`)
  returning `local`, `timezone`, and whole-second `utc` fields.
- Pure helpers in `src/time.ts` with Bun tests (21 tests).
- Zod-validated tool input; the JSON Schema is generated from the same schema.
- Node LTS matrix CI workflow (22, 24, 26), `bun run check` battery
  (clean, fmt, typecheck, typecheck:tsc, build, test, smoke), and a `build`
  script that bundles `src/index.ts` to `dist/` with declarations.
- Dependabot config for npm and GitHub Actions.
- Issue templates for bug reports and feature requests, with a one-command
  version block in the bug report.
- README and EXAMPLES.md with real tool output examples.

[Unreleased]: https://github.com/windotsu/opencode-cache-safe-time/compare/v1.0.0...HEAD
[1.0.0]: https://github.com/windotsu/opencode-cache-safe-time/releases/tag/v1.0.0
