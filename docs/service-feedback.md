# Service Feedback

Choose the service area and a concrete problem. A selection marks a ticket
with its matching label. The decorative press image does not carry the choice:
both radio groups expose their native checked state, and each true issue change
updates the visible ticket and status. Switching areas clears an incompatible
issue, so a new category cannot be sent with a stale reason.

```html
<form>
  <atlas-service-feedback name="feedback"></atlas-service-feedback>
</form>
```

A non-empty value is the JSON object `{"category":"updates","issue":"late-update"}`.
With no issue (or when disabled), no field is added to the form. Assign `value`
to restore an existing choice without firing an event. A user edit emits
`atlas-feedback-change` with `detail.category` and `detail.value`. If the issue
is cleared, focus stays within the appropriate group. Reset returns to
Directions with no issue selected. Reduced-motion preferences skip the stamp
motion. Nothing is posted or stored by the component.
