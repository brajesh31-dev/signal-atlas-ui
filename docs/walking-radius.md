# Walking Radius

Supply `stops` with up to 24 records containing a unique `id`, `name`, and estimated whole `minutes` (0–30). Optional `bearing` sets a symbol's clockwise angle from north. Missing bearings get separate diagram positions. Estimated minutes set radial position; direction and distance are not measured. The original background is schematic and the component never requests location.

The native range input sets the walking budget. Stops whose estimated time is at or below that budget appear in the reachable list. The `budget` setter clamps to 0–30 minutes and updates the view without emitting an event. The `reachable` getter returns IDs ordered by time then name. A committed user slider change fires `walkingradiuschange` with `{budget,previous,reachable}`. Dragging or stepping the slider updates the visual ring directly without looping motion.
