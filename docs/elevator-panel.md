# Elevator Panel

Set `network` to an object containing `floors` (`id`, `label`) and `elevators` (`id`, `label`, list of floor IDs, and a `status`). Supported statuses are `available`, `maintenance`, `offline`, and `unknown`. Missing or unrecognized statuses remain unknown. A published snapshot label and default floor pair are optional. The panel does not query a feed or call an elevator.

Choose separate levels to see only cars reported to serve both directly. Multi-elevator routes are not inferred. `pair` is the selected object with `from` and `to` IDs (or nulls). `matching` returns the associated elevator IDs and statuses. A user change emits `elevatorpairchange` with the pair, previous pair and matching cars; property updates do not emit. Status lamps have a corresponding text label. Original lift doors are illustrative; demo data is fictional.
