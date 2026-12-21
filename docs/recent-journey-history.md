# Recent Journey History

Give riders a way to reuse a route without carrying an old booking or departure
time into a new search. The host supplies records via the element’s `journeys`
property, in any order:

```js
historyElement.journeys = [{
  id: 'j-01',
  from: { id: 'harbor', label: 'Harbor Gate' },
  to: { id: 'market', label: 'North Market' },
  line: 'Waterfront',
  departed: '2026-12-08T08:15:00Z'
}];
```

Records appear newest first, with explicit UTC times. Invalid times and duplicate
IDs are discarded. The text filter matches all terms across the route and line.
A filtered-out selection clears instead of leaving a stale reuse action.

Opening a result feeds its stub below the ticket outlet, without moving keyboard
focus. Reduced-motion mode shows the result directly. **Use route in new draft**
emits one `atlas-journey-reuse` event with `sourceId`, `from`, `to`, and `line`.
The host handles navigation and date selection; the component never makes a
booking, writes a history, or sends a request.
