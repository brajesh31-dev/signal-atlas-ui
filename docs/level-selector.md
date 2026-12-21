# Level Selector

Set `levels` to up to 16 records with unique `id`, display `name`, and a list of `features`. Each feature needs a `name`; optional `x` and `y` position it on the schematic (percentage, clamped to 6–94). Features without both coordinates appear in the text list only. Set `stepFree` to true only for documented step-free features, false for confirmed non-step-free ones, or omit it when unknown.

Choose floors with the native radio group. Filtering for step-free features removes unconfirmed and non-step-free items from the diagram and text without changing the floor. It does not establish a continuous accessible route. The plan illustration is original and decorative; its markers and text derive from the supplied features.

`value` is the currently selected floor ID or null when no floors are supplied. Direct programmatic selection does not emit an event. A user selecting a different floor emits one `levelchange` event with `{id,previous}`.
