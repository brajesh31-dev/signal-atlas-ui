# Service Calendar

Set the optional `month` in `YYYY-MM` form (1900-01 through 2099-12) and supply `serviceDays` records with a date, status (`normal`, `reduced`, or `closed`), and optional detail. Dates are calendar days, not instants. The component accepts up to 400 records, skips invalid dates, and keeps the first supplied record for a duplicate date. No date is inferred as closed just because its record is absent.

The month buttons move the view without selecting a date. Within the date picker, arrow keys move focus and cross into the next month when appropriate; Enter or Space chooses the focused date. Each newly chosen date emits one `servicedaychange` with `{date,previous,status}`, where an unspecified status is null. The `selectedDate` getter exposes the selected date or null. The decorative bulletin image shows no service data; the statuses and notes are exposed in readable text.

The standalone example is fictional. The component does not query service feeds or assume holiday schedules.
