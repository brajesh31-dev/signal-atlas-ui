# Peak Window Guide

Show recurring load patterns for trip planning. Unlike the Line Capacity Gauge, this control does not display observed totals or current conditions. It summarizes weekdays and local clock periods supplied by the host.

Assign `element.guide = {line, periods}`. Each period has ISO weekday `day` (Monday 1 through Sunday 7), local `from` and `until` in HH:mm, and an optional `band`: `quiet`, `steady`, or `busy`. Midnight at day end may be written as `24:00`. Split overnight periods at midnight. The component sorts periods, refuses to render overlapping periods on the same day, and reports unlisted times as unknown. An unknown band remains labeled as such.

Native day buttons stay focused on change. The enamel period strips settle into place, but color and motion never stand in for the written labels; reduced motion removes the strip animation. The original week-plate WebP is included in both npm package variants.
