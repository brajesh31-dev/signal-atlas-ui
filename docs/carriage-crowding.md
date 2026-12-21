# Carriage Crowding

Supply `snapshot` with a `carriages` array and optional `publishedLabel`. Each carriage needs a unique `id` and display `label`; optional `people` and `capacity` must be nonnegative and positive integers respectively. The derived bands are Low (<50%), Moderate (50–79%), High (80–99%), and Full (100% or above). Missing or invalid measurements stay unknown. Mark a carriage `closed: true` to prevent selection. A Full reading does not by itself mean the operator has closed a carriage.

The native radio group selects one car, not a seat or reservation. A control with a `name` submits the selected ID; `default-value`, required selection, disabled state, reset, and silent programmatic `value` are supported. A user commit emits one `carriagechange` with `{id,previous}`. The text status and people counts are separate from the decorative carriage photograph and fill bars. No forecast or live data is inferred.
