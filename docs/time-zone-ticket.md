# Time Zone Ticket

Supply two sets of records: `arrivals` (unique `id`, display `title`, UTC instant `utc` in `YYYY-MM-DDTHH:mm:ssZ` format), and `stations` (display `label` and an IANA `zone`). The component formats one explicit instant in both stations using the browser's timezone database. It does not interpret ambiguous input wall times or schedule transport. Invalid dates, duplicates, and unknown time zones are ignored.

Choose an arrival and two stations. Each side shows its local calendar date, local clock, and GMT offset. The footer explicitly notes a date difference. The `value` getter returns both conversions and the chosen arrival ID, or null if the inputs are incomplete. A user change emits a single `timezonechange` with `{value,previous}`; setting data does not emit this event. All actual times and options are native HTML over original blank ticket artwork.
