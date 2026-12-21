# Reroute Selector

Use `<atlas-reroute-selector name="replacement">` inside a form to choose a supplied alternative when part of an itinerary is unavailable. This control does not route, reserve, or send anything.

Set `element.reroutes = {disruption, alternatives, selected}`. Each alternative has a unique slug `id`, a `label`, `via` text, whole `minutes` from 1–1440, and `access` of `confirmed`, `unavailable`, or `unknown`. Up to five alternatives are shown. Unspecified access stays unknown. An optional valid initial `selected` is restored on form reset. With no selection, the component is omitted from FormData. When the access filter hides a selected route, its form value is cleared rather than silently replaced. A user selection or filter-induced clearing emits one bubbling, composed change from the host.

Native radio buttons handle arrows and selection; the checkbox remains focused when filtering. The junction diagram shows the selection as an enamel track line with a short signal sweep; the corresponding name and access state are always readable in text. Reduced-motion users see the final line immediately. The original diversion-points WebP ships with both package variants.
