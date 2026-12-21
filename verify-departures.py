from pathlib import Path
from playwright.sync_api import expect, sync_playwright
from os import environ

with sync_playwright() as p:
 for width, mode in [(320,'key'),(390,'touch'),(820,'pointer'),(1280,'pointer')]:
  browser=p.chromium.launch(executable_path=environ.get('CHROMIUM'),args=['--no-sandbox','--no-zygote','--single-process','--disable-dev-shm-usage'])
  page=browser.new_page(viewport={'width':width,'height':900},has_touch=mode=='touch',is_mobile=mode=='touch',reduced_motion='reduce' if mode=='key' else 'no-preference')
  page.add_init_script("""window.played=0;const play=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(){window.played++;return play.call(this)};""")
  errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  page.goto(Path('Signal-Atlas-Metro-Interactive.html').resolve().as_uri())
  host=page.locator('atlas-departure-board')
  earlier=host.get_by_role('button',name='Earlier',exact=False)
  later=host.get_by_role('button',name='Later',exact=False)
  expect(host.get_by_text('1–4 of 8 departures')).to_be_visible()
  expect(host.get_by_text('+7 min expected')).to_be_visible()
  expect(host.get_by_text('Cancelled',exact=True)).to_be_visible()
  expect(earlier).to_be_disabled()
  page.evaluate("""()=>{window.changes=[];document.addEventListener('departurepagechange',e=>changes.push(e.detail));}""")
  def act(loc):
   if mode=='touch':loc.tap()
   elif mode=='key':loc.focus();page.keyboard.press('Enter')
   else:loc.click()
  act(later);expect(host.get_by_text('5–8 of 8 departures')).to_be_visible()
  expect(host.get_by_text('09:44',exact=True)).to_be_visible()
  expect(later).to_be_disabled()
  expect(earlier).to_be_focused()
  assert page.evaluate('window.played')==1
  assert page.evaluate('changes')==[{'page':2,'previous':1,'total':2,'visible':['n114','h224','c316','m414']}]
  if mode=='key':
   assert host.locator('.flap .name').first.evaluate("e=>getComputedStyle(e).animationName==='none'")
  act(host.get_by_role('button',name='Departure board sound'))
  act(earlier);expect(host.get_by_text('1–4 of 8 departures')).to_be_visible()
  assert page.evaluate('window.played')==1 and page.evaluate('changes.length')==2
  assert host.locator('tbody tr').first.get_attribute('class')=='flap reverse'
  selector=host.get_by_role('combobox',name='Jump to')
  expect(selector).to_have_value('0')
  expect(selector.locator('option').last).to_have_text('09:12 – 09:44 · 2/2')
  if mode=='key':
   selector.focus();page.keyboard.press('End')
  else:
   selector.select_option('1')
  expect(host.get_by_text('5–8 of 8 departures')).to_be_visible()
  expect(selector).to_have_value('1')
  assert page.evaluate('window.played')==1 and page.evaluate('changes.length')==3
  assert page.evaluate('document.documentElement.scrollWidth===innerWidth')
  host.evaluate("""h=>{h.departures=[{id:'next',destination:'Next Day',minute:1480},{id:'first',destination:'First Train',minute:1380,platform:'9'},{id:'invalid',destination:'Bad value',minute:-1},{id:'first',destination:'Duplicate',minute:20}];}""")
  expect(host.get_by_text('1–2 of 2 departures')).to_be_visible()
  assert host.locator('tbody .name').all_text_contents()==['First Train','Next Day']
  expect(host.get_by_text('00:40',exact=True)).to_be_visible()
  expect(host.get_by_text('Next day',exact=True)).to_be_visible()
  assert page.evaluate('changes.length')==3
  host.evaluate('h=>{h.departures=[]}')
  expect(host.get_by_text('No departures have been provided.')).to_be_visible()
  expect(selector).to_be_disabled()
  assert not errors,errors
  print(f'{width} {mode}: paging, focus, incomplete data, cancelled service, rollover and mute',flush=True)
  browser.close()
