# Signal Atlas · Metro controls

![Service Notice showing the Harbor Line detour](docs/metro-controls.webp)

Signal Atlas uses cobalt routing, light enamel, high-contrast navy type, and yellow reserved for meaningful state. The first component release will ship when the [59-control inventory](docs/component-roadmap.md) is verified. Fictional stations and disruption copy are demo data, not feeds.

| Component | What it does | Interaction |
| --- | --- | --- |
| Branch Stepper | Choose a path in a workflow | Drag and reverse the switch, use the keyboard, or tap Direct / Via approval. |
| Service Notice | Tell visitors what is affected and how to continue | Choose a line, then pull its shutter down to reveal the detour. Slide up to reverse; a button and arrow keys work too. |
| Location Finder | Search a small directory and make a real selection | Search by name, district, stop code or entrance notes. Pick a pin or result to magnify its spot and read the entrance details. |
| Departure Board | Read scheduled and expected times and browse departure windows | [Jump to a scheduled window](docs/departure-board.md) or flip earlier and later. Delays and cancellations are labeled in text. |
| Platform Selector | Choose an available boarding edge | Select by touch, click, or arrow keys to reveal [boarding guidance](docs/platform-selector.md). Closed platforms cannot be submitted. |
| Fare Cap Meter | Explain day-cap spending | Add or undo a demo ride and see the billed total stop at the cap. |
| Transfer Clock | Check whether a connection fits the time available | Set a walk time and buffer; compare two hands and read the margin. |
| Trip Timeline | Inspect stop order, travel time and waiting time | Open stops to see actual interval and connection details. |
| Route Compare | Compare the same routes by time, fare, or transfers | Select a metric to see its shared scale and exact difference. |
| Stop Sequence Editor | Reorder planned stops | Drag a numbered handle or use the arrows. The form saves the actual order. |
| Origin and Destination | Choose and swap valid trip endpoints | Duplicate choices stay unavailable, and the form submits both IDs. |
| Trip Time Selector | Set a journey time and depart-at or arrive-by intent | Choose a local date/time; the slip and form reflect the real selection. |
| Service Calendar | Inspect planned service changes by date | Choose a day or browse months. Unknown service is distinct from no service. |
| Time Zone Ticket | Compare one arrival in two station time zones | Choose the stations to see the local clocks, offsets and date rollover. |
| Walking Radius | Filter a directory by estimated walking time | Move the budget slider and see the actual reachable stop list. |
| Exit Compass | Choose a signed station exit | Select an exit to see its actual plan bearing and directions. |
| Level Selector | Inspect features of station levels | Switch floors and filter for confirmed step-free features. |
| Step-Free Path | Inspect accessibility across the links of a route | See a reported closure, an unconfirmed link, or complete supplied coverage. |
| Elevator Panel | Read elevator reports by floor pair | See which cars serve both levels and whether reports list them as available. |
| Platform Gap Guide | Inspect reported boarding dimensions by door | See reported gap, signed step, and bridge availability without inferring safety. |
| Carriage Crowding | Choose a carriage using reported occupancy | See crowding bands, missing reports, and cars unavailable for selection. |
| Coach Seat Picker | Choose an available seat from a coach layout | Move through rows with arrow keys and submit a selected seat ID. |
| Bike Space Picker | Choose an available storage spot that fits a bicycle | Switch equipment to see incompatible choices disappear from the form. |
| Station Amenities | Filter station features by schedule and access | Expand a result for its location, listed hours, and step-free information. |
| Locker Bay | Select an available locker at or above a minimum size | Fit status, keyboard navigation, and a real form value. |
| Pickup Window | Select a staffed pickup window by local date | Full, closed, and unconfirmed windows stay unavailable. |
| Fare Zones | Choose two endpoints on a fare schematic | Highlights the covered zones in either direction, including same-zone trips. |
| Ticket Quantity | Choose quantities within category and group limits | Shows the total and submits the selected breakdown as form data. |
| Fare Breakdown | Inspect an itemized quote | Unfold the receipt to read charges and credits without making a payment. |
| Pass Period | Compare fixed pass dates with a journey | Choose an eligible pass for the entire date range. |
| Transfer Validity | Check a supplied transfer window | Scrub the clock to see the exact expiry boundary, not the device time. |
| Refund Estimator | Preview a policy-based refund | Choose eligible tickets and inspect the rate, fee, and resulting estimate. |
| Saved Ticket Tray | Organize supplied tickets | Filter and sort the stubs, then open one in the inspection panel. |
| Ticket Barcode Reveal | Present a supplied linear barcode | Open the reader and select the matching text identifier. |
| Reservation Summary | Review a proposed itinerary | Change an alternate service and resolve station or timing conflicts. |
| Receipt Detail | Browse supplied proof-of-purchase records | Unfold a receipt to read its reference, merchant, date, and amount. |
| Credit Allocation | Distribute a limited credit balance | Assign or release credit without exceeding the item cap or available balance. |
| Route Subscription | Draft per-line alert preferences | Follow a line and choose whether major or all updates are included. |
| Alert Priority | Preview a threshold for service alerts | Choose a priority lens and see matching example alerts. |
| Quiet Hours | Configure and preview a local quiet schedule | Scrub a 24-hour dial to see whether the time falls inside the quiet window. |
| Station Bookmark | Manage up to three preferred stations | File or remove a shortcut, and select it again without changing the stored set. |
| Recent Journey History | Reuse a past route | Search recorded journeys, preview the itinerary, and send its endpoints to a fresh draft. |
| Lost Item Report | Prepare a lost property draft | Fill the intake tag, review the details, and pass the draft to your site without submitting it. |
| Service Feedback | Draft a concrete service issue | Pick a service area and stamp an issue onto the draft. |
| Assisted Travel Request | Request practical station help | Select the meeting station and assistance; include only after explicit consent. |
| Local Resource Sheet | Offer categorized station links | Open a station, access, or service leaflet without leaving the gallery. |
| Disruption Digest | Inspect confirmed service updates | Read the newest update first, or pull an older slip to understand what changed. |
| Reroute Selector | Pick a replacement itinerary | Compare detour estimates and verified step-free options; the choice stays in the host form. |
| Delay Snapshot | Compare an estimate at a stop | Read the date and exact offset without guessing whether an estimate exists. |
| Line Capacity Gauge | Read reported line utilization | Compare passenger counts and stated capacity, without implying seat availability. |
| Peak Window Guide | Review recurring travel patterns | Compare weekday time bands without mistaking unlisted times for quiet periods. |
| Connection Pair Matrix | Look up a station connection | Distinguish confirmed, unavailable, and unreported arrival-to-onward pairs. |
| Operations Duty Board | Draft coverage | Assign a crew to each period and prevent overlapping assignments. |
| Observation Checklist | Draft inspection observations | Record what was seen and flag follow-up without implying clearance. |
| Track Work Calendar | Browse planned track work | Read all supplied items on a date without treating an unlisted day as normal service. |
| Wayfinding Sign Builder | Compose a destination sign | Preview and reverse the arrow without posting anything. |
| Service Legend | Explain schematic map layers | Toggle genuine layers and keep patterns readable without relying on color alone. |
| Journey Export | Download a local copy of an itinerary | Choose JSON or text and opt in separately to supplied notes. |
| Network Index | Find routes and listed stops | Read a route card and return to the same search and letter. |

## Use the components

[Individual npm packages and the full-kit install](docs/npm.md) · Registry commands open after publication; local archives can be built now.

[Location Finder interaction guide](docs/location-finder.md)

Each component folder is standalone; keep its JavaScript and media together. Import its named module from your HTML. To see the separate demos, run `python -m http.server 8765 --directory kit` from this directory, then open the desired folder under `http://localhost:8765`. You can open the assembled interactive HTML directly without a server. It embeds the assets and has no network requests.

```html
<script type="module" src="./service-notice/service-notice.js"></script>
<atlas-service-notice id="status"></atlas-service-notice>
<script type="module">
  document.querySelector('#status').notice = {
    scope: 'Help center',
    updated: 'Illustrative example',
    services: [{ id:'email', code:'E', name:'Email', status:'degraded',
      explanation:'Some replies are delayed.', alternative:'Use the support portal.' }]
  };
</script>
```

Service Notice accepts an array of at most 12 service records. Status may be `normal`, `degraded`, or `outage`. Choose a service, then use the shutter for affected services with an explanation or alternative. The expanded ID is `activeService`; `servicechange` emits `{ service, previous }` on committed user changes. Optional `route: [start, destination, alternateStop]` labels the illustrative diagram when an alternative is provided. The diagram is not geographic; directions are given in text.
 See the [shutter interaction guide](docs/service-notice.md) for keyboard controls and timing.

```html
<script type="module" src="./location-finder/location-finder.js"></script>
<form>
  <atlas-location-finder name="pickup" id="pickup"></atlas-location-finder>
</form>
<script type="module">
  const finder = document.querySelector('#pickup');
  finder.locations = [
    { id:'market', code:'01', name:'Market', area:'North Quarter',
      detail:'North entrance', x:19, y:32 }
  ];
</script>
```

Location Finder accepts at most 30 records. For a real site, set `mapImage` to your map image and supply normalized `x` and `y` percentages aligned to that image. The supplied image scales to the frame. Coordinates are clamped to the interactive boundary; choose spread-out markers and keep the accessible list for dense layouts. `value` and FormData contain the selected ID. `locationchange` emits `{ id, previous }` on an actual user change, not on repeated selection or programmatic setters. Filtering preserves selection; resetting the form clears selection and search.

## Motion, sound, and assets

Notice rolls open over 320 ms, with its route trace delayed until the panel has started opening. Finder uses a short marker lift and a single locator ring. Effects are removed with reduced motion, and neither component automatically plays sound. Both provide a local mute control. Original synthetic sound cues are reproducible using `synthesize.py`.

The enclosure and platform photo are two independent original built-in image generations converted to local WebP. Notice asset brief: soft-lit, off-white porcelain enamel cabinet with bevel and small fixtures; no lettering. Finder brief: empty station platform, ivory ceramics, saturated cobalt band, steel, and safety-yellow tactile paving; no text. The live route diagram and the interactive map are authored vectors, so all labels and selections are actual HTML.

## Verification

`python build-preview.py` rebuilds the self-contained review HTML. `python verify-companions.py` exercises it in Chromium at 320, 390, 820 and 1280 pixels. Install the Playwright Chromium browser with `python -m playwright install chromium`, or set `CHROMIUM` to an existing Chromium executable. Tests cover keyboard and touch, cancellation, synchronized state, FormData/reset, reduced motion, mute, and no external requests. The Branch Stepper's artwork, lever motion, reversal, and sound are preserved; Direct and Via approval also work by tap without dragging.

## GitHub review

The Verify Metro workflow runs the browser checks and saves the playable HTML as a downloadable Actions artifact. The CI preview is not a tagged package release.

## Departure Board

Import `kit/departure-board/departure-board.js` and use `<atlas-departure-board page-size="4"></atlas-departure-board>`. Assign `departures` an array of records with string `id` and `destination`, integer `minute` (minutes from the service day's midnight), and optional `line`, `platform`, `estimatedMinute` or boolean `cancelled`. Up to 240 entries are accepted. The board is sorted by the posted schedule and marks estimates separately; inputs from 1440 onward are labeled next day. It never infers live status. User paging emits `departurepagechange` with one-based `page`, `previous`, `total`, and the visible record IDs. Programmatic updates reset paging silently.

## Platform Selector

Import `kit/platform-selector/platform-selector.js` and use `<atlas-platform-selector name="platform" required></atlas-platform-selector>` in a form. Assign `platforms` a list of up to eight records with unique string `id`, display `code`, `label`, optional `guidance`, and boolean `closed`. Choose a reset default with `default-value`. A closed or missing option never becomes a submitted value. Actual user changes emit `platformchange` with `{ id, previous }`.
