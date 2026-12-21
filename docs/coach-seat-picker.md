# Coach Seat Picker

Assign `seats` records with a unique `id`, integer `row` from 1–32 and `location` A, B, C or D. The aisle separates B and C. Duplicate coordinates, invalid rows, and duplicate IDs are omitted. Use `closed: true` for seats that cannot be selected and `accessible: true` only when the source explicitly reports that label. The latter does not certify an accessible route through the carriage.

Native buttons accept touch and click. Arrow keys move focus within the same row or column, skipping closed seats; Home/End move to the first/last available seat. Press Enter or Space to select. A user commit emits `coachseatchange` with `{id,previous}`. The component is form-associated and submits only the selected ID when named and enabled. `default-seat` controls reset; `required` requires a real available selection. Choosing a seat in the component does not reserve it.
