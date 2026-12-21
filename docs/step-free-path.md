# Step-Free Path

Set `paths` to up to 12 alternative routes, each with a unique `id`, a display `name`, and ordered `links`. Each link uses a `from` and `to` node label, an optional descriptive `title`, and explicit boolean `open` and `stepFree` reports. Missing information is not inferred. A link reported closed or not step-free blocks the route; other absent status and discontinuous links are marked unconfirmed. A route is reported step-free only if every supplied link is open, step-free and connected.

The menu changes the inspected route without making a booking or giving real-time station assurances. The `result` getter returns `{status,issue}` or null when no links are provided. A user route change emits `stepfreepathchange` with `{id,previous,result}`. Programmatic selection via `value` does not emit an event.

The corridor photograph is illustrative. All routes in the demo are fictional and every accessibility status is exposed as readable text alongside the visual markers.
