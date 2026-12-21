# Assisted Travel Request

Ask which station and practical help a rider needs. The host supplies
`stations` as an array of `{id, label}` objects. The component does not ask for
a diagnosis or contact information. The photographed call point is
illustrative, not a live call button.

```html
<form>
  <atlas-assisted-travel-request name="assistance"></atlas-assisted-travel-request>
</form>
```

Choose a station and one or more help types. A remote-service request is
never made here. Data enters the host form only when the rider selects
**Include this request in the form**. Changing the details clears that
choice so revised data cannot be included silently. The host receives a
JSON form value such as
`{"station":"harbor","assistance":["boarding","step-free"]}`. Read `request`
or listen for `atlas-assistance-change` with `detail.request`. Both return
`null` before opt-in, when disabled, and after reset.

The photo plate's lamps react to choices; spelled-out labels and native
checkmarks remain the source of truth. Reduced motion leaves the selected
lamps lit without animation.
