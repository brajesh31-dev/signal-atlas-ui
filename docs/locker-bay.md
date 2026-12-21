# Locker Bay

Set `lockers` on `<atlas-locker-bay name="locker">` to an array of `{id, size, state}` records. IDs are unique strings. The sizes are `small`, `medium` and `large` in that order. Only a locker whose state is exactly `open` and whose size meets the minimum can be selected. Other states are `occupied`, `out-of-service`, or unknown when no confirmed state is supplied.

Activating a selected door again clears it. Changing the minimum retains a compatible choice and clears an incompatible one. A committed choice or clear emits a bubbling `change` with `{value, previous, minimumSize}`. The selected ID is the form value; an empty selection has no entry. Form reset reads `default-size` and `default-value`; programmatic data updates and form reset are silent.

Native radio buttons set the minimum size. Tab reaches available doors; arrow keys move along the three-column cabinet without stopping on disabled doors. The selected enamel panel opens 46° over 240 ms, or changes immediately for reduced motion. Original locker imagery is decorative. The component never calls a rental service.
