"""Build a self-contained, file:// compatible review gallery."""
from pathlib import Path
import base64, mimetypes, re
kit=Path('kit')
components=['branch-stepper','service-notice','location-finder','departure-board','platform-selector','fare-cap-meter','transfer-clock','trip-timeline','route-compare','stop-sequence-editor','origin-destination','trip-time-selector','service-calendar','time-zone-ticket','walking-radius','exit-compass','level-selector','step-free-path','elevator-panel','platform-gap-guide','carriage-crowding','coach-seat-picker','bike-space-picker','station-amenities','locker-bay','pickup-window','fare-zones','ticket-quantity','fare-breakdown','pass-period','transfer-validity','refund-estimator','saved-ticket-tray','ticket-barcode-reveal','reservation-summary','receipt-detail','credit-allocation','route-subscription','alert-priority','quiet-hours','station-bookmark','recent-journey-history','lost-item-report','service-feedback','assisted-travel-request','local-resource-sheet','disruption-digest','reroute-selector','delay-snapshot','line-capacity-gauge','peak-window-guide','connection-pair-matrix','operations-duty-board','observation-checklist','track-work-calendar','wayfinding-sign-builder','service-legend','journey-export','network-index']
markup=[
 ('01 / Workflow', 'Choose an approval path, then throw the switch back to reverse it.',
  '<form><atlas-branch-stepper name="access-route" start-at="junction"></atlas-branch-stepper></form>'),
 ('02 / Service status','Pull the shutter down to reveal the detour. Slide it back up to restore the notice.',
  '<atlas-service-notice></atlas-service-notice>'),
 ('03 / Wayfinding','Search the district index, then pick a pin to magnify its spot and read the entrance notes.',
  '<form><atlas-location-finder name="station" survey-demo></atlas-location-finder></form>'),
 ('04 / Departures','Jump to a time window or flip earlier and later. Times are illustrative.',
  '<atlas-departure-board></atlas-departure-board>'),
 ('05 / Platforms','Choose an open platform to see its boarding zone and access directions.',
  '<form><atlas-platform-selector name="platform"></atlas-platform-selector></form>'),
 ('06 / Fares','Try another demo ride or undo it to see how a daily cap works.',
  '<atlas-fare-cap-meter demo></atlas-fare-cap-meter>'),
 ('07 / Connections','Adjust the walk or buffer and compare time needed against time available.',
  '<atlas-transfer-clock demo></atlas-transfer-clock>'),
 ('08 / Journey strip','Inspect a stop to read the incoming leg and any connection time.',
  '<atlas-trip-timeline></atlas-trip-timeline>'),
 ('09 / Trade-offs','Compare the same routes by time, fare or transfers.',
  '<atlas-route-compare></atlas-route-compare>'),
 ('10 / Dispatch order','Drag a numbered handle, or use the arrows, to reorder the stops.',
  '<form><atlas-stop-sequence-editor name="stops"></atlas-stop-sequence-editor></form>'),
 ('11 / Endpoints','Pick different stations, then swap the direction.',
  '<form><atlas-origin-destination name="journey" default-from="harbor" default-to="ferry"></atlas-origin-destination></form>'),
 ('12 / Local timing','Choose depart-at or arrive-by and change the local time on the slip.',
  '<form><atlas-trip-time-selector name="timing" default-time="2026-12-21T08:30" earliest="2026-12-21T05:00" latest="2026-12-22T01:30"></atlas-trip-time-selector></form>'),
 ('13 / Calendar','Inspect a service date. Unspecified days remain unknown.',
  '<atlas-service-calendar month="2026-12"></atlas-service-calendar>'),
 ('14 / Time zones','Inspect the same arrival in two station time zones.',
  '<atlas-time-zone-ticket></atlas-time-zone-ticket>'),
 ('15 / Walk access','Change the walking budget to see which stops are within reach.',
  '<atlas-walking-radius></atlas-walking-radius>'),
 ('16 / Signed exits','Choose an exit to see its bearing on the station plan.',
  '<form><atlas-exit-compass name="exit" default-exit="pier"></atlas-exit-compass></form>'),
 ('17 / Station levels','Choose a level or filter for documented step-free features.',
  '<atlas-level-selector></atlas-level-selector>'),
 ('18 / Route access','Inspect each link and distinguish closures from unconfirmed access.',
  '<atlas-step-free-path></atlas-step-free-path>'),
 ('19 / Elevator reports','Select a pair of levels to see which lifts serve both.',
  '<atlas-elevator-panel></atlas-elevator-panel>'),
 ('20 / Boarding gap','Compare reported horizontal gaps, vertical steps, and bridge availability by door.',
  '<atlas-platform-gap-guide></atlas-platform-gap-guide>'),
 ('21 / Occupancy','Compare reported occupancy and choose an available carriage.',
  '<form><atlas-carriage-crowding name="carriage" default-value="front"></atlas-carriage-crowding></form>'),
 ('22 / Seat choice','Select an available seat on the coach plan using touch or keyboard.',
  '<form><atlas-coach-seat-picker name="coach-seat"></atlas-coach-seat-picker></form>'),
 ('23 / Bike storage','Choose equipment to see which available storage space actually fits.',
  '<form><atlas-bike-space-picker name="bike-space"></atlas-bike-space-picker></form>'),
 ('24 / Station services','Filter by listed hours or confirmed step-free access. Open an entry to read where it is.',
  '<atlas-station-amenities></atlas-station-amenities>'),
 ('25 / Luggage lockers','Choose the minimum size and pick an open door on the cabinet.',
  '<form><atlas-locker-bay name="locker"></atlas-locker-bay></form>'),
 ('26 / Staffed pickup','Choose a date and a reported available window. A selection does not book it.',
  '<form><atlas-pickup-window name="pickup-window"></atlas-pickup-window></form>'),
 ('27 / Fare schematic','Choose both endpoints to see the zones between them, without a price quote.',
  '<form><atlas-fare-zones name="zones" default-from="market" default-to="terrace"></atlas-fare-zones></form>'),
 ('28 / Ticket counts','Adjust each fare category while keeping within the whole-party limit.',
  '<form><atlas-ticket-quantity name="tickets"></atlas-ticket-quantity></form>'),
 ('29 / Fare receipt','Unfold a supplied quote to inspect charges and credits. No payments.',
  '<atlas-fare-breakdown></atlas-fare-breakdown>'),
 ('30 / Validity desk','Find which passes cover your first through last travel date.',
  '<form><atlas-pass-period name="pass"></atlas-pass-period></form>'),
 ('31 / Transfer window','Scrub the time to see when a supplied transfer starts and expires.',
  '<atlas-transfer-validity></atlas-transfer-validity>'),
 ('32 / Returns desk','Select eligible tickets and read the share and fee behind the estimate.',
  '<atlas-refund-estimator></atlas-refund-estimator>'),
 ('33 / Ticket tray','Sort or filter supplied tickets, then select a stub to inspect it.',
  '<atlas-saved-ticket-tray></atlas-saved-ticket-tray>'),
 ('34 / Reader window','Reveal a fictional barcode and its equivalent text identifier.',
  '<atlas-ticket-barcode-reveal></atlas-ticket-barcode-reveal>'),
 ('35 / Journey review','Expand each leg and correct any station or timing conflicts.',
  '<form><atlas-reservation-summary name="itinerary"></atlas-reservation-summary></form>'),
 ('36 / Receipt file','Browse supplied proof-of-purchase records without making a payment.',
  '<atlas-receipt-detail></atlas-receipt-detail>'),
 ('37 / Credit tray','Move a fixed balance between eligible items without overdrawing it.',
  '<form><atlas-credit-allocation name="credits"></atlas-credit-allocation></form>'),
 ('38 / Route alerts','Set which lines you follow and the alert level for each.',
  '<form><atlas-route-subscription name="alerts"></atlas-route-subscription></form>'),
 ('39 / Priority panel','Choose a threshold and see which example alerts match.',
  '<form><atlas-alert-priority name="priority"></atlas-alert-priority></form>'),
 ('40 / Quiet-hours dial','Set a local quiet window and scrub across midnight to check it.',
  '<form><atlas-quiet-hours name="quiet"></atlas-quiet-hours></form>'),
 ('41 / Station bookmark rack','File shortcuts to the stations you visit most.',
  '<atlas-station-bookmark></atlas-station-bookmark>'),
 ('42 / Recent journey history','Find a journey and reuse its route without copying its old departure.',
  '<atlas-recent-journey-history></atlas-recent-journey-history>'),
 ('43 / Lost item intake','Describe the item and review a draft before passing it to your site.',
  '<atlas-lost-item-report></atlas-lost-item-report>'),
 ('44 / Service feedback stamp','Choose a specific issue and preview the note for your site.',
  '<form><atlas-service-feedback name="feedback"></atlas-service-feedback></form>'),
 ('45 / Assisted travel request','Choose the assistance you need and explicitly include it in the host form.',
  '<form><atlas-assisted-travel-request name="assistance"></atlas-assisted-travel-request></form>'),
 ('46 / Local resource sheets','Open station, access, or service leaflets and use their links.',
  '<atlas-local-resource-sheet></atlas-local-resource-sheet>'),
 ('47 / Disruption digest','Inspect confirmed service updates for one line, newest first.',
  '<atlas-disruption-digest></atlas-disruption-digest>'),
 ('48 / Reroute selector','Choose one replacement route; show verified step-free options only.',
  '<form><atlas-reroute-selector name="replacement"></atlas-reroute-selector></form>'),
 ('49 / Delay snapshot','Compare a scheduled arrival with the latest estimate at one stop.',
  '<atlas-delay-snapshot></atlas-delay-snapshot>'),
 ('50 / Line capacity gauge','Read reported totals against capacity for one window.',
  '<atlas-line-capacity-gauge></atlas-line-capacity-gauge>'),
 ('51 / Peak window guide','Check recurring travel patterns, keeping missing periods distinct.',
  '<atlas-peak-window-guide></atlas-peak-window-guide>'),
 ('52 / Connection pair matrix','Look up a reported arrival-to-onward connection.',
  '<atlas-connection-pair-matrix></atlas-connection-pair-matrix>'),
 ('53 / Operations duty board','Draft crew coverage and catch overlapping assignments.',
  '<form><atlas-operations-duty-board name="coverage"></atlas-operations-duty-board></form>'),
 ('54 / Observation checklist','Draft observations and keep follow-up separate from completed work.',
  '<form><atlas-observation-checklist name="observations"></atlas-observation-checklist></form>'),
 ('55 / Track work calendar','Find planned work dates inside the supplied reporting window.',
  '<atlas-track-work-calendar></atlas-track-work-calendar>'),
 ('56 / Wayfinding sign builder','Compose a draft destination sign with a directional arrow.',
  '<form><atlas-wayfinding-sign-builder name="sign"></atlas-wayfinding-sign-builder></form>'),
 ('57 / Service legend','Show or hide meaningful schematic layers and read each symbol.',
  '<form><atlas-service-legend name="layers"></atlas-service-legend></form>'),
 ('58 / Journey export','Download the displayed itinerary as private local JSON or text.',
  '<atlas-journey-export></atlas-journey-export>'),
 ('59 / Network index','Find a route by name, initial, or listed stop.',
  '<atlas-network-index></atlas-network-index>')
]
page='''<!doctype html>
<html lang="en"><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Signal Atlas · Metro controls</title>
<style>
*{box-sizing:border-box}html{background:#e7eef9;color:#112752;font:500 1rem/1.45 system-ui}
body{margin:0;padding:1.25rem 1rem 3rem}main{width:min(43rem,100%);margin:auto}
mast-head{display:block;border-bottom:1px solid #9db2d5;padding:1.25rem 0 .85rem;margin-bottom:1.8rem}
h1,p{margin:0}h1{font-size:clamp(2.6rem,10vw,4.25rem);font-weight:790;letter-spacing:-.075em;line-height:.98;margin:.2rem 0 .38rem}
.mast-note{color:#375175;font-size:.91rem}.overline{font:720 .68rem/1.35 ui-monospace,monospace;letter-spacing:.12em;text-transform:uppercase;color:#234585}.tag{display:inline-block;margin-bottom:.33rem}
.jump{margin:0 0 1.6rem;padding:.43rem .66rem;background:#f6f9ff;border:1px solid #a8bdde}.jump summary{cursor:pointer;font-size:.85rem;font-weight:720;padding:.23rem 0}.jump ul{padding:0;margin:.3rem 0 0;display:grid;grid-template-columns:repeat(auto-fit,minmax(10rem,1fr));gap:.23rem .61rem;list-style:none}.jump a{display:block;min-height:2.2rem;padding:.28rem;color:#173d85;font-size:.84rem}.jump a:focus-visible{outline:2px solid #204fae}.deck article{scroll-margin-top:.9rem}.deck{display:grid;gap:2rem}article{min-width:0}article>header{display:flex;align-items:baseline;justify-content:space-between;gap:.75rem;margin-bottom:.45rem}
article>header p{font-size:.78rem;color:#314b70;text-align:right;line-height:1.27}
@media(max-width:30rem){article>header{display:block}article>header p{text-align:left;margin-top:.2rem}body{padding-inline:.7rem}}
</style>
<main>
<mast-head><p class="overline">Interactive preview · Metro edition</p><h1>Signal Atlas</h1><p class="mast-note">Metro controls for choosing a path, reading a disruption, finding a place, and checking departures.</p></mast-head>
'''
page+='<details class="jump"><summary>Jump to a control</summary><nav aria-label="Gallery index"><ul>'+''.join(f'<li><a href="#{slug}">{slug.replace("-", " ").title()}</a></li>' for slug in components)+'</ul></nav></details><div class="deck">\n'
for slug,(label,hint,component) in zip(components,markup,strict=True):
 page+=f'<article id="{slug}"><header><span class="overline">{label}</span><p>{hint}</p></header>{component}</article>\n'
page+='</div></main>\n'
for name in components:
 folder=kit/name
 js=(folder/(name+'.js')).read_text()
 for p in folder.iterdir():
  if p.suffix not in ('.webp','.wav'):continue
  mime={'webp':'image/webp','wav':'audio/wav'}[p.suffix[1:]]
  data='data:'+mime+';base64,'+base64.b64encode(p.read_bytes()).decode()
  literal = "new URL('./"+p.name+"', import.meta.url).href"
  js=js.replace(literal, "'"+data+"'")
  js=js.replace("'./"+p.name+"'", "'"+data+"'")
 js=re.sub(r"const (art|asset)\s*=.*?import\.meta\.url\)\.href;",r"const \1 = name => name;",js,count=1)
 js=re.sub(r'\bexport class\b','class',js)
 assert 'import.meta' not in js
 if (folder/'demo.js').exists():js+='\n'+(folder/'demo.js').read_text()
 page+='<script>(()=>{\n'+js+'\n})();</script>\n'
Path('Signal-Atlas-Metro-Interactive.html').write_text(page+'</html>\n')
