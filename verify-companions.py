from pathlib import Path
from playwright.sync_api import sync_playwright, expect
import os, sys
URL=(Path('Signal-Atlas-Metro-Interactive.html').resolve().as_uri() if len(sys.argv)==1 else sys.argv[1])
Path('proof').mkdir(exist_ok=True)
with sync_playwright() as p:
 for width, height, style in [(1280,900,'mouse'),(820,1024,'mouse'),(390,844,'touch'),(320,780,'keys')]:
  browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM'),args=['--no-sandbox','--no-zygote','--single-process','--disable-dev-shm-usage'])
  page=browser.new_page(viewport={'width':width,'height':height},has_touch=style=='touch',is_mobile=style=='touch',reduced_motion='reduce' if style=='keys' else 'no-preference')
  page.set_default_timeout(4000)
  errors=[];remote=[]
  page.on('pageerror',lambda e:errors.append(str(e)))
  page.on('request',lambda r:remote.append(r.url) if r.url.startswith(('http://','https://')) else None)
  page.add_init_script("""window.cues=[]; const play=HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play=function(){window.cues.push(this.currentSrc||this.src);return play.call(this)};""")
  page.goto(URL)
  page.evaluate("""()=>{window.noticeEvents=[];window.finderEvents=[];
    document.addEventListener('servicechange',e=>noticeEvents.push(e.detail));
    document.addEventListener('locationchange',e=>finderEvents.push(e.detail));}""")
  a=page.locator('atlas-service-notice');b=page.locator('atlas-location-finder')
  branch=page.locator('atlas-branch-stepper')
  expect(branch).to_be_visible()
  if style=='touch':
   approval=branch.get_by_role('button',name='Via approval',exact=True)
   direct=branch.get_by_role('button',name='Direct',exact=True)
   for button,route in [(approval,'approval'),(direct,'direct'),(approval,'approval')]:
    button.tap()
    page.wait_for_function("(route)=>document.querySelector('atlas-branch-stepper').value.route===route",arg=route)
    expect(button).to_have_attribute('aria-pressed','true')
  assert page.evaluate('document.documentElement.scrollWidth===innerWidth')
  harbor=a.get_by_role('button',name='H2 Harbor Line Limited')
  museum=a.get_by_role('button',name='M4 Museum Spur Suspended')
  form_value=lambda:page.evaluate("new FormData(document.querySelector('atlas-location-finder').closest('form')).get('station')")
  expect(harbor).to_have_attribute('aria-expanded','false')
  def act(loc):
   if style=='keys':
    loc.focus();page.keyboard.press('Enter')
   elif style=='touch':loc.tap()
   else:loc.click()
  act(harbor);expect(harbor).to_have_attribute('aria-expanded','true')
  expect(a.get_by_text('Take the Blue Shuttle',exact=False)).to_be_visible()
  expect(a.locator('.roll[aria-hidden=false]')).to_have_count(1)
  page.wait_for_function("getComputedStyle(document.querySelector('atlas-service-notice').shadowRoot.querySelector('li[data-open=true] .detour')).strokeDashoffset==='0px'")
  assert page.evaluate('noticeEvents')==[{'service':'harbor','previous':None}]
  act(museum);expect(harbor).to_have_attribute('aria-expanded','false');expect(museum).to_have_attribute('aria-expanded','true')
  assert a.locator('.roll[aria-hidden=true]').first.evaluate('n=>n.inert')
  act(museum);expect(museum).to_have_attribute('aria-expanded','false')
  act(harbor);harbor.focus();page.keyboard.press('Escape')
  expect(harbor).to_have_attribute('aria-expanded','false');expect(harbor).to_be_focused()
  assert len(page.evaluate('noticeEvents'))==5
  act(a.get_by_role('button',name='Service notice sound')); before=page.evaluate('cues.length')
  act(harbor);assert page.evaluate('cues.length')==before
  if width in (1280,390):
   page.wait_for_timeout(450);a.screenshot(path=f'proof/notice-{width}.png')
  assert form_value() is None
  field=b.get_by_role('searchbox')
  field.fill('HARBOR nowhere')
  expect(b.get_by_text('No locations match')).to_be_visible()
  field.fill('harborfront');expect(b.get_by_role('button',name='Ferry Hall map marker')).to_be_visible()
  expect(b.get_by_role('button',name='Market map marker')).to_have_count(0)
  if style=='keys':
   field.focus();page.keyboard.press('ArrowDown');expect(b.get_by_role('button',name='04 Ferry Hall Harborfront')).to_be_focused()
   page.keyboard.press('Enter')
  else:act(b.get_by_role('button',name='Ferry Hall map marker'))
  assert form_value()=='ferry'
  expect(b.get_by_role('button',name='04 Ferry Hall Harborfront')).to_have_attribute('aria-pressed','true')
  before=page.evaluate('finderEvents.length')
  act(b.get_by_role('button',name='04 Ferry Hall Harborfront'))
  assert page.evaluate('finderEvents.length')==before
  act(b.get_by_role('button',name='Clear search'));expect(field).to_be_focused()
  assert form_value()=='ferry'
  act(b.get_by_role('button',name='Location finder sound'))
  before=page.evaluate('cues.length')
  act(b.get_by_role('button',name='02 Civic Exchange Old Town'))
  assert form_value()=='civic' and page.evaluate('cues.length')==before
  expect(b.get_by_role('button',name='Civic Exchange map marker')).to_have_attribute('aria-pressed','true')
  expect(b.get_by_text('Exit B · staffed ticket office')).to_be_visible()
  assert b.locator('.ticket-image').evaluate('n=>n.complete&&n.naturalWidth>0')
  assert a.locator('.sheet').evaluate("n=>getComputedStyle(n).backgroundImage.includes('webp')")
  if width in (1280,390):
   page.wait_for_timeout(500);b.screenshot(path=f'proof/finder-{width}.png')
  assert page.evaluate('cues.length')==4
  if style=='keys':
   assert a.locator('.roll').first.evaluate("n=>getComputedStyle(n).transitionDuration==='0s'")
   assert b.locator('.locator span').first.evaluate("n=>getComputedStyle(n).transitionDuration==='0s'")
  page.evaluate("document.querySelector('atlas-location-finder').closest('form').reset()")
  assert form_value() is None and page.evaluate("document.querySelector('atlas-location-finder').value")=='' 
  assert not errors,errors
  assert not remote,remote
  print(f'{width} {style}: rerouting, escape, focus, search, map/list, form state, audio mute, no overflow or remote requests',flush=True)
  browser.close()
