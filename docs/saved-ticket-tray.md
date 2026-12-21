# Saved Ticket Tray

Filter existing tickets by supplied status and sort by departure or route. Click or tap a stub, or use arrows and Space in the ticket group, to slide its details into the inspection panel. Sorting keeps the selected stub; a filter that hides it clears the detail pane. Reduced motion removes the slide animation. No ticket sale, validation, storage, or new booking is performed.

~~~js
import '@brajesh31-dev/atlas-saved-ticket-tray';
document.querySelector('atlas-saved-ticket-tray').tickets = [{
  id:'ar-886', route:'Harbor Line', status:'upcoming',
  departsAt:Date.parse('2027-01-13T09:20:00Z'), detail:'Market → Pier 4'
}];
~~~

Use `<atlas-saved-ticket-tray></atlas-saved-ticket-tray>`. Supply a unique ID, a route label, one of `upcoming`, `used`, or `expired`, and departure Unix milliseconds. Dates display in UTC; supplied statuses are not inferred from the device clock. Duplicate IDs and malformed entries are omitted. `value` reads back the visible selection; choosing a stub or clearing it by filtering emits one bubbling change with `{value,previous}`. Registry import applies once published; see [local npm archives](npm.md).
