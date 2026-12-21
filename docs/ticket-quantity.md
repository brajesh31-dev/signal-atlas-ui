# Ticket Quantity

Assign a nonnegative integer to `capacity` (default 6) and category records through `categories`: `[{id, name, max, initial}]`. IDs must be distinct nonblank strings. `max` is a nonnegative integer cap for that category; `initial` defaults to zero. Programmatic `value` assignment accepts a map of IDs to integer quantities. Values are clamped to the category caps and remaining capacity, processing categories in the supplied order. This also applies when capacity shrinks.

Plus and minus buttons stop at zero, the category cap, or the remaining total capacity. Focus stays within the adjusted category when possible. Each user change emits one bubbling `change` with `{value, previous, total}`. A named control submits a JSON object including zero-count categories when at least one ticket is selected. A zero total submits no entry. Form reset reapplies initial counts without an event.

The illustrative ticket stack fans out in 180 ms, with no transition when reduced motion is requested. Its original paper-stock photo is decorative; the total and both limits are communicated in text. Selecting quantities does not issue or price tickets.
