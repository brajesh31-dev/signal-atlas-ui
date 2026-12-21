# Trip Time Selector

Choose **Depart at** or **Arrive by** and a local minute. The value is an itinerary specification, not an instant or a timezone conversion. Times use the shape `YYYY-MM-DDTHH:mm`. The original paper slip is decorative and all times and modes are HTML.

Set `earliest` and `latest` for inclusive limits and `required` when a value must be supplied. A form-associated control with a `name` submits `{"mode":"depart-at","time":"2026-12-21T08:30"}` for a complete valid choice. Missing, invalid, or disabled controls omit that field. Set `default-mode` and `default-time` for reset values or assign the same object to `value` programmatically.

A user change emits `triptimechange` with `{value,previous}`, including null for an invalid committed time. Form reset and programmatic setters are silent. Native date, time, and radio controls work without a custom keyboard interaction. No service availability or booking is implied.
