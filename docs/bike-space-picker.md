# Bike Space Picker

Use `<atlas-bike-space-picker name="bike-space">` in a form. Supply an array through the element’s `spaces` property. Each record has a distinct nonempty string `id`, a `label`, a `status` (`open`, `taken`, `closed`, or unknown if unspecified), and an optional `fits` array with `standard`, `cargo`, and/or `folding`. Missing fit is unknown; an empty fit list confirms no supported equipment. Only open spaces with reported fit are selectable.

The selected slot ID is written to FormData; no entry is submitted without a valid choice. Set `default-bike` or `default-value` in markup to provide form-reset defaults. The component emits one bubbling `change` with `{value, previous, bikeType}` per committed selection or equipment edit that clears the selection. Programmatic updates and form reset do not emit user events.

The original rail-car photograph is illustrative, not a map of real storage. The equipment switch immediately recomputes viability; the numbered marker changes color over 160 ms when selected, with no transition under reduced-motion preferences. Text, the pressed state, native keyboard controls, and disabled slots carry meaning independently of the color. Choosing a slot does not reserve it.
