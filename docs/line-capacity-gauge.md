# Line Capacity Gauge

A read-only line-wide ridership indicator for a service dashboard. Unlike a carriage-level crowding picker, it compares observed totals and stated capacity for supplied reporting windows. It does not recommend a carriage, predict crowding, or imply available seats.

Set `element.capacity = {line, windows}`. Each window has a unique slug `id`, human-readable `label`, optional nonnegative whole-number `count` and optional positive whole-number `capacity`. Both numbers refer to the same window and scope. Missing inputs are named and the needle disappears. Zero passengers with a known denominator stays a valid reading. Counts above capacity are displayed as reported rather than capped in the text.

Buttons retain focus when changing the displayed window. The enamel gauge hand swings to the new reading, stopping at its end mark while the text supplies the precise percentage to one decimal place. With reduced motion it switches immediately. The original capacity dial WebP is included in both npm package variants.
