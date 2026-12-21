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
  pull=a.get_by_role('button',name='Detour shutter')
  lines=a.get_by_role('combobox',name='Service line')
  form_value=lambda:page.evaluate("new FormData(document.querySelector('atlas-location-finder').closest('form')).get('station')")
  def act(loc):
   if style=='keys':
    loc.focus();page.keyboard.press('Enter')
   elif style=='touch':loc.tap()
   else:loc.click()
  def active():
   return a.evaluate('n=>n.activeService')
  def drag(delta,cancel=False):
   pull.scroll_into_view_if_needed();box=pull.bounding_box()
   x=box['x']+box['width']/2;y=box['y']+box['height']/2
   if style=='touch':
    cdp=page.context.new_cdp_session(page)
    for kind,points in [('touchStart',[{'x':x,'y':y}]),('touchMove',[{'x':x,'y':y+delta}]),('touchCancel' if cancel else 'touchEnd',[])]:
     cdp.send('Input.dispatchTouchEvent',{'type':kind,'touchPoints':points})
    cdp.detach()
   else:
    page.mouse.move(x,y);page.mouse.down();page.mouse.move(x,y+delta,steps=8)
    if cancel:page.keyboard.press('Escape')
    page.mouse.up()
   page.wait_for_timeout(180)
  expect(lines).to_have_value('harbor')
  expect(pull).to_have_attribute('aria-expanded','false')
  if style=='keys':
   pull.focus();page.keyboard.press('ArrowDown')
  else:
   act(a.get_by_role('button',name='Show detour ↓'))
  expect(pull).to_have_attribute('aria-expanded','true')
  expect(a.get_by_text('Board the Blue Shuttle',exact=False)).to_be_visible()
  expect(a.get_by_text('Dock Exchange',exact=True)).to_be_visible()
  assert active()=='harbor' and page.evaluate('noticeEvents')==[{'service':'harbor','previous':None}]
  page.wait_for_function("getComputedStyle(document.querySelector('atlas-service-notice').shadowRoot.querySelector('.connector')).strokeDashoffset==='0px'")
  if style!='keys':
   act(a.get_by_role('button',name='Close notice ↑'))
  else:
   page.keyboard.press('ArrowUp')
  expect(pull).to_have_attribute('aria-expanded','false')
  assert active() is None
  act(a.get_by_role('button',name='Show detour ↓'))
  expect(a.get_by_role('button',name='Close notice ↑')).to_be_visible()
  lines.select_option('museum')
  assert active() is None and page.evaluate('noticeEvents.length')==4
  act(a.get_by_role('button',name='Show detour ↓'))
  expect(a.get_by_text('Use the Civic Loop',exact=False)).to_be_visible()
  pull.focus();page.keyboard.press('Escape');expect(pull).to_be_focused()
  assert active() is None
  assert page.evaluate('noticeEvents')[-2:]==[{'service':'museum','previous':None},{'service':None,'previous':'museum'}]
  lines.select_option('north')
  expect(pull).to_be_hidden()
  expect(a.get_by_text('Running',exact=True)).to_be_visible()
  lines.select_option('harbor')
  act(a.get_by_role('button',name='Service notice sound'))
  expect(a.get_by_role('button',name='Service notice sound')).to_have_attribute('aria-pressed','false')
  act(a.get_by_role('button',name='Show detour ↓'))
  expect(a.get_by_text('Board the Blue Shuttle',exact=False)).to_be_visible()
  assert a.locator('.pull img').evaluate('n=>n.complete&&n.naturalWidth>0')
  if width in (1280,390):
   page.wait_for_timeout(450);a.screenshot(path=f'proof/notice-{width}.png')
  assert form_value() is None
  field=b.get_by_role('searchbox')
  field.fill('HARBOR nowhere')
  expect(b.get_by_text('No locations match')).to_be_visible()
  field.fill('harborfront');expect(b.get_by_role('button',name='Ferry Hall map marker')).to_be_visible()
  expect(b.get_by_role('button',name='Market map marker')).to_have_count(0)
  expect(b.locator('.reading b')).to_have_text('01')
  expect(b.locator('.match-ring')).to_have_count(1)
  assert form_value() is None and page.evaluate('finderEvents.length')==0
  if style=='keys':
   field.focus();page.keyboard.press('ArrowDown');expect(b.get_by_role('button',name='04 Ferry Hall Harborfront')).to_be_focused()
   page.keyboard.press('Enter')
  else:act(b.get_by_role('button',name='Ferry Hall map marker'))
  assert form_value()=='ferry'
  assert b.locator('.lens').evaluate("n=>n.style.getPropertyValue('--aim-x')")=='75%'
  expect(b.get_by_role('button',name='04 Ferry Hall Harborfront')).to_have_attribute('aria-pressed','true')
  before=page.evaluate('finderEvents.length')
  act(b.get_by_role('button',name='04 Ferry Hall Harborfront'))
  assert page.evaluate('finderEvents.length')==before
  field.fill('step-free')
  expect(b.get_by_text('Selected · outside search')).to_be_visible()
  expect(b.locator('.lens')).to_have_class('lens')
  assert form_value()=='ferry' and page.evaluate('finderEvents.length')==before
  act(b.get_by_role('button',name='Clear search'));expect(field).to_be_focused()
  assert form_value()=='ferry'
  act(b.get_by_role('button',name='Location finder sound'))
  before=page.evaluate('cues.length')
  act(b.get_by_role('button',name='02 Civic Exchange Old Town'))
  assert form_value()=='civic' and page.evaluate('cues.length')==before
  expect(b.get_by_role('button',name='Civic Exchange map marker')).to_have_attribute('aria-pressed','true')
  expect(b.get_by_text('Exit B · staffed ticket office')).to_be_visible()
  assert b.locator('.map-image').evaluate('n=>n.complete&&n.naturalWidth>0')
  expect(b.locator('.lens')).to_have_class('lens has-location')
  assert b.locator('.lens').evaluate("n=>getComputedStyle(n).getPropertyValue('--lens-size').includes('px')")
  assert a.locator('.scene').evaluate("n=>getComputedStyle(n).backgroundImage.includes('webp')")
  if width in (1280,390):
   page.wait_for_timeout(500);b.screenshot(path=f'proof/finder-{width}.png')
  if style=='keys':
   assert a.locator('.drawer').evaluate("n=>getComputedStyle(n).transitionDuration==='0s'")
   assert b.locator('.locator span').first.evaluate("n=>getComputedStyle(n).transitionDuration==='0s'")
  page.evaluate("document.querySelector('atlas-location-finder').closest('form').reset()")
  assert form_value() is None and page.evaluate("document.querySelector('atlas-location-finder').value")=='' 
  if style!='keys':
   # The CDP drag sequence is last so its emulated touch state is not shared
   # with the independent native tap/keyboard checks above.
   page.goto(URL)
   a.evaluate("n=>{window.dragEvents=[];n.addEventListener('servicechange',e=>dragEvents.push(e.detail));}")
   drag(60)
   assert active()=='harbor' and page.evaluate('dragEvents.length')==1
   drag(-60,cancel=True)
   assert active()=='harbor' and page.evaluate('dragEvents.length')==1
   drag(-60)
   assert active() is None and page.evaluate('dragEvents.length')==2
  assert not errors,errors
  assert not remote,remote
  print(f'{width} {style}: rerouting, escape, focus, search, map/list, form state, audio mute, no overflow or remote requests',flush=True)
  browser.close()
