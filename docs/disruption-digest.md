# Disruption Digest

A chronology of confirmed service updates for one line. The newest supplied
update opens first. Riders can select earlier notices without overwriting the
latest log, or switch lines. A line with no confirmed entries is **not** presented
as running normally.

Assign the element's `digest` property with `lines` and `updates`. Line records
take `id` and `label`. An update takes a unique `id`, line ID in `line`, ISO UTC
`time` such as `2026-12-10T08:10:00Z`, `message`, and `confirmed: true`. The
supported `status` values are `disrupted`, `alternative`, and `restored`. Duplicate
or malformed entries and unconfirmed reports are ignored. Data is provided by
the host, not collected by this browser control.

The slip motion is cosmetic. Each update is an actual button with a pressed
state, the visible detail is announced, and timestamps are displayed in UTC.
Opening a different slip keeps focus on its control. Reduced motion bypasses
the transition.
