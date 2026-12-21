# Origin and Destination

Supply up to 150 station records on `stations`, each with a unique `id` and display `label`. Pick different endpoints using the native menus. Options already chosen on the other side are disabled. Removing a selected station clears that endpoint rather than silently choosing a replacement.

Use `default-from` and `default-to` for reset values or assign `value = {from, to}`. The `value` getter returns a new object with null for missing IDs. An incomplete or disabled control submits no value. Giving it a `name` submits the completed pair as JSON and `required` blocks an incomplete pair. A user select or swap emits one `endpointchange` with `{from,to,previous,method}`. Programmatic changes and resets are silent.

Swap exchanges the actual IDs and shows a 300 ms route trace. Reduced-motion mode applies the same swap without animation. The enamel plate is original artwork and all station text and controls remain rendered in HTML.
