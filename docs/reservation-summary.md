# Reservation Summary

Review each supplied itinerary leg, expand a leg, and choose an alternate service. The manifest reports mismatched transfer stations and overlapping ride times. It checks the supplied times only; it doesn't assume a connection buffer, station accessibility, seat availability or booking. Touch, mouse and keyboard use native details and select controls.

~~~js
import '@brajesh31-dev/atlas-reservation-summary';
document.querySelector('atlas-reservation-summary').journey = [{
  id:'first', label:'First leg', options:[{
    id:'h14', label:'Harbor 14', from:'market', to:'central',
    origin:'Market', destination:'Central',
    startsAt:Date.parse('2027-01-13T09:00:00Z'),
    endsAt:Date.parse('2027-01-13T09:22:00Z')
  }]
}];
~~~

Use `<atlas-reservation-summary name="itinerary"></atlas-reservation-summary>` in a form. Each leg can supply a default service ID via `selected`; otherwise the first alternative is shown. Use unique leg and service IDs and stable station IDs. When the itinerary connects, the form supplies JSON of leg-to-service IDs. An invalid itinerary omits the field. A committed choice emits `change` with the changed leg and a safe copy of the current value. Reset restores the defaults. Registry import applies once published; see [local npm releases](npm.md).
