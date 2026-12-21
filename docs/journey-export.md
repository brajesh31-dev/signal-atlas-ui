# Journey Export

Download a supplied itinerary as structured JSON or plain text. Both versions are created locally in the browser from the displayed journey. No endpoint is called and no file is generated before the user requests one.

Set `element.journey = {origin, destination, legs?, notes?}`. Both endpoints are required. A leg has `route`, `from`, and `to`; incomplete legs are omitted. The optional notes checkbox starts off and resets when the host supplies a different itinerary. JSON uses schema `signal-atlas/journey-1` and the default safe filenames are `signal-atlas-journey.json` and `signal-atlas-journey.txt`. This element reports a requested download, not proof that a browser saved the file.

The ticket stamp denotes the requested format. With reduced motion, it updates without moving. The original journey slip WebP accompanies both package variants.
