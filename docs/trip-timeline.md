# Trip Timeline

Set `itinerary` to an array of up to 32 already planned stops. Each requires a unique `id`, a `label`, and its `arrival` in whole minutes from the service day start. Optional keys are `departure`, `detail`, and `mode` (a line change or other action). A missing departure is treated as the arrival; values from 1440 through 2879 belong to the next day. Backwards stops, invalid times, and duplicate IDs are omitted rather than reordered.

Open a stop to inspect its incoming travel time (previous departure to this arrival) and dwell time. The trip marker represents elapsed arrival-to-arrival time. It is a schematic, not a geographic position. Arrow keys move focus, Enter and Space toggle the focused stop, and Home/End move to the first/last stop. One click can close the open stop; `activeStop` then returns null. Each user toggle emits one `tripstopchange` with `{id,previous}`. Setting the itinerary opens its first valid stop without firing an event.

The marker travels over 300 ms and moves in either direction. Reduced-motion settings remove that transition. The original harbor image is decorative; schedules, status, and directions are text. The demo is fictional and never fetches a feed.
