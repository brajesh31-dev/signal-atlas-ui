# Delay Snapshot

A read-only control for an itinerary, passenger notice, or train detail page. Pick the stop and compare its scheduled time with a host-supplied estimate and its update time. Nothing is fetched, booked, or inferred.

Set `element.snapshot = {trip, stops}`. Each stop supplies a unique slug `id`, `label`, and a real UTC timestamp in `YYYY-MM-DDTHH:mm:00Z` format for `scheduled`. Optional `estimated` and `updated` use the same format. Missing or invalid estimates show as unknown, not as on time. A selected stop stays selected when the host refreshes it; if it disappears, the first available stop is shown. The date is visible so an estimate that crosses midnight is unambiguous.

The center line marks the scheduled time. The yellow marker moves left for early arrivals and right for late arrivals; it stays within the diagram while the text shows the actual difference even outside ±15 minutes. Reduced motion skips the movement. The original clock-dial WebP accompanies individual and kit packages.
