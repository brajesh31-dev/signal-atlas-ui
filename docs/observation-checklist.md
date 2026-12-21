# Observation Checklist

Capture a local partial inspection draft. “Observed” records a review, not a passing inspection or maintenance sign-off. “Follow up” allows a brief optional note. No records are transmitted or persisted by the element.

Assign `element.observations = [{id, label, result?, note?}]`, up to 12 unique slug IDs. The result is `unreviewed` (default), `observed`, or `follow-up`. The component's named form value is a JSON array with one object for each reviewed item. A note is included only on a current follow-up item. Switching away hides that note from the form without deleting the local draft; switching back recovers it. Form reset restores supplied defaults. A draft value tracks typing and a committed edit fires one host change.

The status stripe and summary reflect the current draft; the follow-up note slides into view without moving focus. Reduced motion removes the slide. The inspection clipboard WebP is included in both packages.
