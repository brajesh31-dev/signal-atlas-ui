# Location Finder: Survey Desk

The map and index are two inputs to one form field. Search narrows matches by
station name, district, stop code, or entrance note. It never selects a result.
Pick a pin or matching list item to commit that stop; the lens magnifies the same
point on the local harbor artwork and the entrance notes update below. Try
`step-free`, then choose Market. The harbor is illustrative, not a live map.

- **Keyboard:** type in the search field, use Arrow Down to focus the first
  match, and press Enter to select it. Escape in the search field clears the filter.
- **Selection:** choosing a pin or a list item updates the same `value` and form
  field. `locationchange` emits `{ id, previous }` once per user change. Clearing
  the query does not clear the form value; resetting the form does.
- **Motion:** the lens settles over the committed location. Reduced-motion
  settings remove that transition without changing the result.
- **Data:** pass your own `locations` and optional `mapImage`. Match each
  location’s `x` and `y` to its position on that image using percentages. Use
  `survey-demo` only with the bundled harbor map and its fictional stations.

The original map and optional selection sound load locally. The offline gallery
embeds both; no map service, network requests, or location permissions are needed.
