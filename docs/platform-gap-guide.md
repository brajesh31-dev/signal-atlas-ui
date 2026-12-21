# Platform Gap Guide

Set `doors` to up to 36 records. Each has a unique `id`, display `name`, optional whole `gapMm` (0–1000), optional signed `stepMm` (-500 to 500), and optional `bridge` (`available`, `unavailable`, or `unknown`). A positive step means the vehicle sill is above the platform. Missing or invalid measurements are displayed as unreported. Zero is a real reported measurement and is shown separately from unknown.

Select a door to view caller-supplied measurements. The drawing indicates direction schematically and is not to scale. `measurement` returns the current data, while `value` is the selected door ID. A user change emits `boardingdoorchange` with `{id,previous,measurement}`. Setting properties does not emit that event.

These reports do not certify safe boarding or replace advice from station staff. The standalone values are fictional; the original sill photograph shows materials only.
