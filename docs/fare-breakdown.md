# Fare Breakdown

A receipt-style, read-only view of a supplied quote. The total and aggregate credits are visible immediately. Open the receipt with mouse, touch, Enter, or Space to inspect the signed line items; activate it again to close it. Reduced motion removes the short receipt-feed animation. There is no checkout, payment, price estimation, or inferred tax calculation.

~~~js
import '@brajesh31-dev/atlas-fare-breakdown';
document.querySelector('atlas-fare-breakdown').quote = {
  title: 'Market to Terrace',
  currency: 'USD',
  items: [
    {label: 'Adult single', minor: 450},
    {label: 'Connection credit', minor: -125}
  ]
};
~~~

Place `<atlas-fare-breakdown></atlas-fare-breakdown>` in the page. The registry import applies after publication; local packages are listed in [npm distribution](npm.md). Line amounts use integer minor units for the supplied three-letter currency code; negative lines are credits. For example, 450 means USD 4.50 or JPY 450. If any item is malformed the whole quote is unavailable, never partially summed. A negative total is displayed as a net credit. This control has no form value because it doesn't accept a user choice.
