# Stop Sequence Editor

Set `stops` to up to 20 ordered records, each with a unique nonempty `id` and a `name`. The editor ignores invalid or duplicate entries. Read `order` for a copy of the ordered IDs. This editor does not choose a shortest route or change a booking.

Drag a numbered handle onto another row to move a stop. Alternatively use a row's Earlier/Later buttons, or focus the numbered handle and use Up/Down. Drop outside the list or cancel the pointer to leave the order unchanged. Positions update immediately after a committed move; displacement animates over 260 ms unless reduced motion is enabled.

A successful move emits one `stopsequencechange` with `{id,from,to,order,previous}`, where positions are one-based. The editor is form-associated: with a `name`, it submits the IDs as a JSON array. Form reset restores the most recently supplied list without dispatching a user-change event. An empty or disabled editor submits no value.
