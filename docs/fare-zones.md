# Fare Zones

Set the `zones` property on `<atlas-fare-zones name="zones">` to your ordered corridor, using distinct string IDs: `[{id, name, mark}]`. The optional `mark` is the short text printed inside a stop. The count includes both endpoint zones and all zones between them in the supplied order, in either direction. Two endpoints in the same zone count as one zone. The component does not estimate fares or model branched route paths.

Use the native Start zone or End zone radio to choose what to edit, then select a node. Arrow keys move along the nodes; Home and End reach the outer nodes. FormData stores `{"from":"…","to":"…"}` only when both endpoints are valid. User changes dispatch `change` with `{value, previous}`. Programmatic values and form reset are silent. Set `default-from` and `default-to` to supply reset defaults.

The interval highlight transitions over 160 ms, or immediately with reduced motion. The live summary conveys the selected zones without relying on color. The original paper timetable photo is decoration; the usable map comes from supplied zone records. The demo is fictional.
