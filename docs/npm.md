# Install Signal Atlas

These registry commands are the planned names. They become usable once the owner publishes the first version to npm. Until then, use the local package instructions below or try the [live gallery](https://brajesh31-dev.github.io/signal-atlas-ui/).

| Package | Command after publication |
| --- | --- |
| Branch Stepper | `npm i @brajesh31-dev/atlas-branch-stepper` |
| Service Notice | `npm i @brajesh31-dev/atlas-service-notice` |
| Location Finder | `npm i @brajesh31-dev/atlas-location-finder` |
| Departure Board | `npm i @brajesh31-dev/atlas-departure-board` |
| Platform Selector | `npm i @brajesh31-dev/atlas-platform-selector` |
| Fare Cap Meter | `npm i @brajesh31-dev/atlas-fare-cap-meter` |
| Transfer Clock | `npm i @brajesh31-dev/atlas-transfer-clock` |
| Trip Timeline | `npm i @brajesh31-dev/atlas-trip-timeline` |
| Route Compare | `npm i @brajesh31-dev/atlas-route-compare` |
| Stop Sequence Editor | `npm i @brajesh31-dev/atlas-stop-sequence-editor` |
| Origin and Destination | `npm i @brajesh31-dev/atlas-origin-destination` |
| Trip Time Selector | `npm i @brajesh31-dev/atlas-trip-time-selector` |
| Service Calendar | `npm i @brajesh31-dev/atlas-service-calendar` |
| Time Zone Ticket | `npm i @brajesh31-dev/atlas-time-zone-ticket` |
| Walking Radius | `npm i @brajesh31-dev/atlas-walking-radius` |
| Exit Compass | `npm i @brajesh31-dev/atlas-exit-compass` |
| Level Selector | `npm i @brajesh31-dev/atlas-level-selector` |
| Step-Free Path | `npm i @brajesh31-dev/atlas-step-free-path` |
| Elevator Panel | `npm i @brajesh31-dev/atlas-elevator-panel` |
| Platform Gap Guide | `npm i @brajesh31-dev/atlas-platform-gap-guide` |
| Carriage Crowding | `npm i @brajesh31-dev/atlas-carriage-crowding` |
| Coach Seat Picker | `npm i @brajesh31-dev/atlas-coach-seat-picker` |
| Bike Space Picker | `npm i @brajesh31-dev/atlas-bike-space-picker` |
| Station Amenities | `npm i @brajesh31-dev/atlas-station-amenities` |
| Locker Bay | `npm i @brajesh31-dev/atlas-locker-bay` |
| Pickup Window | `npm i @brajesh31-dev/atlas-pickup-window` |
| Fare Zones | `npm i @brajesh31-dev/atlas-fare-zones` |
| Ticket Quantity | `npm i @brajesh31-dev/atlas-ticket-quantity` |
| Fare Breakdown | `npm i @brajesh31-dev/atlas-fare-breakdown` |
| Pass Period | `npm i @brajesh31-dev/atlas-pass-period` |
| Transfer Validity | `npm i @brajesh31-dev/atlas-transfer-validity` |
| Refund Estimator | `npm i @brajesh31-dev/atlas-refund-estimator` |
| Saved Ticket Tray | `npm i @brajesh31-dev/atlas-saved-ticket-tray` |
| Ticket Barcode Reveal | `npm i @brajesh31-dev/atlas-ticket-barcode-reveal` |
| Reservation Summary | `npm i @brajesh31-dev/atlas-reservation-summary` |
| Receipt Detail | `npm i @brajesh31-dev/atlas-receipt-detail` |
| Credit Allocation | `npm i @brajesh31-dev/atlas-credit-allocation` |
| Route Subscription | `npm i @brajesh31-dev/atlas-route-subscription` |
| Alert Priority | `npm i @brajesh31-dev/atlas-alert-priority` |
| Quiet Hours | `npm i @brajesh31-dev/atlas-quiet-hours` |
| Station Bookmark | `npm i @brajesh31-dev/atlas-station-bookmark` |
| Recent Journey History | `npm i @brajesh31-dev/atlas-recent-journey-history` |
| Lost Item Report | `npm i @brajesh31-dev/atlas-lost-item-report` |
| Service Feedback | `npm i @brajesh31-dev/atlas-service-feedback` |
| Assisted Travel Request | `npm i @brajesh31-dev/atlas-assisted-travel-request` |
| Local Resource Sheet | `npm i @brajesh31-dev/atlas-local-resource-sheet` |
| Disruption Digest | `npm i @brajesh31-dev/atlas-disruption-digest` |
| Reroute Selector | `npm i @brajesh31-dev/atlas-reroute-selector` |
| Delay Snapshot | `npm i @brajesh31-dev/atlas-delay-snapshot` |
| Line Capacity Gauge | `npm i @brajesh31-dev/atlas-line-capacity-gauge` |
| Peak Window Guide | `npm i @brajesh31-dev/atlas-peak-window-guide` |
| Connection Pair Matrix | `npm i @brajesh31-dev/atlas-connection-pair-matrix` |
| Operations Duty Board | `npm i @brajesh31-dev/atlas-operations-duty-board` |
| Observation Checklist | `npm i @brajesh31-dev/atlas-observation-checklist` |
| Track Work Calendar | `npm i @brajesh31-dev/atlas-track-work-calendar` |
| Wayfinding Sign Builder | `npm i @brajesh31-dev/atlas-wayfinding-sign-builder` |
| Service Legend | `npm i @brajesh31-dev/atlas-service-legend` |
| Journey Export | `npm i @brajesh31-dev/atlas-journey-export` |
| Network Index | `npm i @brajesh31-dev/atlas-network-index` |
| Full kit | `npm i @brajesh31-dev/signal-atlas-ui` |

Each component package includes its runtime code and media. It does not install other components or run install scripts. In browser-side application code, import the individual package to register its element:

```html
<form id="pickup-form">
  <atlas-location-finder name="pickup" survey-demo></atlas-location-finder>
</form>
```

```js
import '@brajesh31-dev/atlas-location-finder';

const form = document.querySelector('#pickup-form');
const finder = form.querySelector('atlas-location-finder');
finder.locations = [
  { id: 'market', code: '01', name: 'Market', area: 'North Quarter',
    detail: 'North entrance · step-free', x: 19, y: 32 }
];
```

Search for `step-free` and choose Market in the list or on the map. Once selected, `new FormData(form).get('pickup')` returns `"market"`. The directory starts empty until you assign `locations`; `survey-demo` only selects the bundled fictional map. See the [Location Finder guide](location-finder.md) for supplying real locations and map art.

The full-kit package supports the root import to register all controls and individual subpaths such as `@brajesh31-dev/signal-atlas-ui/location-finder`. These modules need the browser's custom-elements APIs; in server-rendered apps, load them only on the client. Use a browser bundler that preserves URLs relative to the modules or serve the module and sibling media files intact.

## Build and verify local packages

From a checkout with Python 3, Node.js and npm:

```sh
python tools/pack-npm.py --version 1.0.0-rc.1
```

This writes one archive per existing component and one full-kit archive to `dist/npm/`. Read `manifest.json` there for exact names, files and export paths. To install an archive locally, pass its absolute path to `npm install`, for example:

```sh
npm install /path/to/signal-atlas-ui/dist/npm/brajesh31-dev-atlas-location-finder-1.0.0-rc.1.tgz
```

To check the archives, install Python Playwright and Chromium in a test environment, then run `python tools/verify-npm.py`. The test installs each archive into a clean project without a registry, loads its exports in Chromium, and checks its packaged imagery and audio files. It does not publish anything. The release inventory still has a [59-component target](component-roadmap.md); an archive is not evidence that an unfinished control is ready to ship.

## Verify a bundled consumer

`tools/verify-vite-consumer.py` builds an isolated Vite application from the individual Location Finder tarball and again from the full kit's Location Finder subpath. It serves both below a non-root URL and checks that the survey image decodes, selection still works, and the confirmation sound plays. CI runs this check separately from loading straight from `node_modules`. The components use literal relative module URLs for packaged media so a production bundler can resolve them.
