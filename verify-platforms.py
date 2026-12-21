from pathlib import Path
from playwright.sync_api import expect,sync_playwright
from os import environ
with sync_playwright() as p:
 for width,method in [(320,'keys'),(390,'touch'),(820,'mouse'),(1280,'mouse')]:
  b=p.chromium.launch(executable_path=environ.get('CHROMIUM'),args=['--no-sandbox','--no-zygote','--single-process','--disable-dev-shm-usage'])
  pg=b.new_page(viewport={'width':width,'height':840},has_touch=method=='touch',is_mobile=method=='touch',reduced_motion='reduce' if method=='keys' else 'no-preference')
  errors=[];pg.on('pageerror',lambda e:errors.append(str(e)))
  pg.goto(Path('Signal-Atlas-Metro-Interactive.html').resolve().as_uri())
  h=pg.locator('atlas-platform-selector')
  assert pg.evaluate('document.documentElement.scrollWidth===innerWidth')
  normal=h.get_by_role('radio',name='01 Northbound');closed=h.get_by_role('radio',name='02 City shuttle · Closed');south=h.get_by_role('radio',name='03 Harborbound')
  expect(closed).to_be_disabled()
  expect(h.locator('.guide')).not_to_have_attribute('data-boarding','front')
  if method=='keys':
   assert h.locator('.carriage-marker').evaluate("e=>getComputedStyle(e).transitionDuration==='0s'")
  assert h.evaluate("e=>new FormData(e.closest('form')).get('platform')") is None
  h.evaluate("e=>{e.setAttribute('required','');window.picked=[];document.addEventListener('platformchange',x=>picked.push(x.detail));}")
  assert h.evaluate("e=>!e.closest('form').checkValidity()")
  if method=='keys':
   normal.focus();pg.keyboard.press('Space');pg.keyboard.press('ArrowRight')
  elif method=='touch':
   h.locator('label').nth(0).tap();h.locator('label').nth(2).tap()
  else:
   normal.check();south.check()
  expect(south).to_be_checked()
  expect(h.locator('.guide')).to_have_attribute('data-boarding','rear')
  expect(h.get_by_text('Rear boarding zone · Harborbound')).to_be_visible()
  expect(h.get_by_text('Use stairwell B',exact=False)).to_be_visible()
  assert h.evaluate("e=>new FormData(e.closest('form')).get('platform')")=='3'
  assert h.evaluate("e=>e.closest('form').checkValidity()")
  assert pg.evaluate('picked')==[{'id':'1','previous':None},{'id':'3','previous':'1'}]
  h.evaluate("e=>e.setAttribute('default-value','1')")
  expect(south).to_be_checked()
  h.evaluate("e=>e.closest('form').reset()")
  expect(normal).to_be_checked()
  expect(h.locator('.guide')).to_have_attribute('data-boarding','front')
  expect(h.get_by_text('Front boarding zone · Northbound')).to_be_visible()
  assert pg.evaluate('picked.length')==2
  h.evaluate("e=>e.setAttribute('disabled','')")
  expect(normal).to_be_disabled()
  assert h.evaluate("e=>new FormData(e.closest('form')).get('platform')") is None
  h.evaluate("e=>{ e.removeAttribute('disabled'); e.platforms=[{id:'safe',code:'01',label:'Other platform', boarding:'unknown'}]; e.value='safe'; }")
  expect(h.get_by_text('No preferred boarding zone supplied.')).to_be_visible()
  expect(h.locator('.guide')).not_to_have_attribute('data-boarding','front')
  assert not errors,errors
  if width==390:h.screenshot(path='proof-platform.png')
  print(f'{width} {method}: real radio group, closed state, validation, form value, reset, no duplicate events',flush=True)
  b.close()
