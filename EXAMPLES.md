<div align="center">

# `get_current_datetime` examples

Sample outputs from the [`@windotsu/opencode-cache-safe-time`](README.md) tool.

</div>

The tool takes one optional argument, `timezone` (an IANA name such as
`America/New_York` or `UTC`). With no argument it uses the system local
timezone. It returns a JSON string with three fields:

| Field      | Meaning                                                                                                       |
| ---------- | ------------------------------------------------------------------------------------------------------------- |
| `local`    | Human-readable date/time in the requested timezone, including weekday and timezone abbreviation (e.g. `EST`). |
| `timezone` | The IANA timezone actually used (echoed back, or the system local one).                                       |
| `utc`      | ISO 8601 UTC timestamp, truncated to whole seconds (no milliseconds).                                         |

## Examples

Called with no arguments on a machine whose local timezone is
`America/New_York`:

```json
{
    "local": "Thu, Dec 31, 2026, 12:01:15 AM EST",
    "timezone": "America/New_York",
    "utc": "2026-12-31T05:01:15Z"
}
```

Called with `{"timezone": "UTC"}`:

```json
{
    "local": "Thu, Dec 31, 2026, 05:01:15 AM UTC",
    "timezone": "UTC",
    "utc": "2026-12-31T05:01:15Z"
}
```

Called with `{"timezone": "America/Denver"}` — same instant, seven hours
behind UTC. Note that the local date (Dec 30) differs from the UTC date
(Dec 31) — exactly the kind of mismatch a model cannot guess:

```json
{
    "local": "Wed, Dec 30, 2026, 10:01:15 PM MST",
    "timezone": "America/Denver",
    "utc": "2026-12-31T05:01:15Z"
}
```

Called with an invalid timezone, `{"timezone": "Not/AZone"}`. The `local`
field is replaced by an `error`, but the UTC timestamp is still returned, so
the model can fall back to it:

```json
{
    "error": "Invalid timezone: invalid time zone: Not/AZone",
    "utc": "2026-12-31T05:01:15Z"
}
```

The `utc` value is always present, and never includes milliseconds, so
results are stable and easy to compare across calls.
