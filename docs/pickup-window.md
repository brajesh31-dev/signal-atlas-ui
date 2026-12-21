# Pickup Window

Supply appointment records to the `windows` property of `<atlas-pickup-window name="pickup-window">`. Each record has a unique string `id`, ISO date `date` for the station-local calendar, `opens` and `closes` in local minutes, and optional `desk` text. The closing minute must be later than the opening minute. A closing value of 1,440 means midnight at the end of that date. Overnight ranges beyond that should be supplied on multiple date records.

Records are grouped by date and sorted by opening time. Only `status: 'open'` is selectable; `full`, `closed` and unconfirmed windows are still visible. Changing the date clears an existing selection. The form submits its selected ID only. User changes emit `change` with `{value, previous, date}`; programmatic data changes and form reset are silent. The optional `default-date` and `default-value` set reset defaults; a valid default ID selects its own date.

The native date menu and appointment buttons work without pointer gestures. The confirmation slip feeds up in 210 ms, with no animation under reduced motion. The original collection-window photo is decorative. The example is fictional, and the component does not call a scheduling service.
