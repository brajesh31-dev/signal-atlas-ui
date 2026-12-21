# Track Work Calendar

Show supplied planned work across calendar dates. A day without a listed item is not a guarantee of normal service. This is not a live works feed.

Set `element.schedule = {line, from, to, selected?, works}`. Boundaries and item dates use valid dates in YYYY-MM-DD, year 2000–2099. Each work entry has `from`, `to`, `label`, and an optional `note`. All ranges include both dates; the calendar shows every matching entry on an overlap. Days outside the reporting range remain unavailable. A calendar without a valid range reports that explicitly.

Month navigation keeps keyboard focus on the chosen month control unless it becomes disabled, then moves focus to the selected date. Date labels announce whether work is reported; dots are supplemental. The work slips appear with a short vertical motion that is disabled for reduced motion. Both package variants include the original works date rail WebP.
