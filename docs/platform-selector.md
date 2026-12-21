# Platform Selector

Choose an open platform to show its boarding guidance. The photo is an original station study; the three boarding zones are a schematic rather than a map of any actual train.

- Set `platforms` to up to eight records. Each needs a unique `id`; `code`, `label`, `guidance`, `closed`, and `boarding` are optional. Set `boarding` to `rear`, `middle`, or `front` only when the operator can supply that information. An unknown zone is not inferred.
- A committed selection moves the marker to the indicated section in 340 ms. The section name is displayed in text. Reduced motion removes the transition. There is no audio in this selector.
- Native radio controls work by click, touch, Tab and arrow keys. Closed platforms never submit. Use `name`, `required`, and `default-value` on the element to configure an enclosing form.
- `platformchange` reports `{id, previous}` on actual user changes. Setting the `value` property, replacing the list, or resetting the form updates the UI without emitting the event. Submit-time FormData contains the platform ID, not its description.
