# Lost Item Report

Use the intake when a rider knows roughly where they lost an item. The element
drafts an item category, station, calendar date, and a short description.
Riders can also include a vehicle or route if they know it. It does not ask for contact or payment details, save data, or
submit a report.

Assign `options` with `stations` and `categories` arrays of `{id, label}`.
The draft property returns a copy of the current fields. On review, each
required field must be valid and the description must have non-space content.
**Back to edit** preserves the draft without dispatching anything. **Use this
draft** emits `atlas-lost-item-draft` with `{category, station, date,
vehicle, description}` so the host can decide whether and how to continue.

The decorative tag is not needed to interpret any field. The WebP
shows the intake drawer; the label takes the typed category and place.
The label settles into its review state when the valid fields are folded
into the proof. Reduced motion skips that slide; the review still moves focus
to its heading, and returning to edit focuses the Review button.
