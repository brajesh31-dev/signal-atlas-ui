# Connection Pair Matrix

A station information table for looking up what is known about a directed arrival-to-onward connection. This is not a timetable calculation or trip booking.

Assign `element.connections = {station, arrival, onward, pairs}`. Each axis displays up to four unique slug IDs with a full `label` and optional concise `short` label. Each pair supplies `from`, `to`, `state` (`confirmed`, `unavailable`, or `unknown`), and an optional `note`. If there is no matching record or multiple records are supplied, the pair is not treated as confirmed. A supplied reverse connection is independent from the forward one.

Table headings and accessible button names identify the axes. After choosing, the connection trace links the pair on confirmed records while an interrupted trace distinguishes unconfirmed ones. The current state is always written in text, and reduced motion shows the final state directly. The original junction WebP ships in both npm variants.
