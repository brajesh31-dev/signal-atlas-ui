# Receipt Detail

Browse supplied receipt records in their input order. Open a receipt to read its reference, merchant, timestamp, and recorded amount. Moving to another record closes the previous disclosure. At the ends, the unavailable navigation direction is disabled; keyboard focus moves to the new receipt if its navigation button becomes disabled. This is a read-only view, not a payment request, refund or verification of a merchant record.

~~~js
import '@brajesh31-dev/atlas-receipt-detail';
document.querySelector('atlas-receipt-detail').receipts = [{
  reference:'SAT-1846', label:'Harbor Line day tickets', merchant:'Demo Desk',
  issuedAt:Date.parse('2027-01-13T09:00:00Z'), minor:960, currency:'USD'
}];
~~~

Use `<atlas-receipt-detail></atlas-receipt-detail>`. A record contains a unique reference, label, merchant, Unix milliseconds, a nonnegative integer amount in minor units and a three-letter currency code. Dates are displayed in UTC. Invalid and duplicate rows are omitted. Keep personal financial details out of public demos. Registry import applies after publishing; the [local archive instructions](npm.md) are available now.
