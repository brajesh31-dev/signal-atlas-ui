# Exit Compass

Set `exits` to up to 16 signed exits, each with a unique `id`, `name`, clockwise `bearing` in degrees relative to the station plan's north, and an optional written `detail`. The component never reads a device compass or location.

A native radio group selects the exit. The bearing shown in text is rounded and normalized to 0–359 degrees. The arrow takes the shorter rotation, including when crossing north, and moves instantaneously under reduced motion. Confirm the physical signs at the station; the standalone example is fictional.

Use `default-exit` for reset, `name` for form submission, and `required` to require a choice. A user commit emits one `exitcompasschange` with `{id,previous,bearing}`. Assignment to `value` and a form reset do not emit a user event. The floor inset is original visual artwork; the actual arrow, directions and exit names are generated from supplied data.
