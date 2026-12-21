# Fare Cap Meter

Shows spending against a daily fare cap. It is a display, not payment processing. Supply a snapshot from your own service; the component does not request fares or charge riders.

```js
meter.ledger = { capCents: 750, currency: 'USD', charges: [240, 240, 240, 240] };
```

The example shows $7.50 paid against $9.60 in uncapped charges, so $2.10 is saved. Supply eligible ride prices in whole cents. The list accepts up to 500 entries and skips invalid values. Use a two-decimal currency code; there is no currency conversion or timezone calculation. `summary` gives paid, remaining, saved and nominal cents plus the ride count. A missing or unsupported ledger is displayed as unavailable.

The standalone demo has two example rides. Add and undo a ride to see the ticket fill move in either direction. The gold state means the cap has been reached. The fill change takes 420 ms; reduced motion shows the same result immediately. The ticket print is original artwork with no embedded UI labels.
