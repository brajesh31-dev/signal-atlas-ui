from contextlib import closing
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from os import environ
from pathlib import Path
from threading import Thread
from playwright.sync_api import expect,sync_playwright

server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=Path('kit/line-capacity-gauge').resolve()))
Thread(target=server.serve_forever,daemon=True).start()
try:
    with sync_playwright() as pw:
        for width,mode in [(320,'keyboard'),(390,'touch'),(820,'mouse'),(1280,'mouse')]:
            with closing(pw.chromium.launch(executable_path=environ.get('CHROMIUM'),
                args=['--no-sandbox','--no-zygote','--single-process','--disable-dev-shm-usage'])) as browser:
                page=browser.new_page(viewport={'width':width,'height':890},is_mobile=mode=='touch',has_touch=mode=='touch',
                    reduced_motion='reduce' if mode=='keyboard' else 'no-preference')
                page.set_default_timeout(6000)
                errors=[]
                page.on('pageerror',lambda error:errors.append(str(error)))
                page.goto(f'http://127.0.0.1:{server.server_port}/' if width==1280 else
                    Path('Signal-Atlas-Metro-Interactive.html').resolve().as_uri(),wait_until='domcontentloaded',timeout=12000)
                h=page.locator('atlas-line-capacity-gauge')
                h.scroll_into_view_if_needed()

                status=h.get_by_role('status')
                buttons=h.get_by_role('group',name='Reporting windows').get_by_role('button')
                def use(control):
                    if mode=='touch':control.tap()
                    elif mode=='keyboard':control.focus();control.press('Space')
                    else:control.click()
                expect(status).to_have_text('376 of 560 · 67.1%')
                expect(buttons.first).to_have_attribute('aria-pressed','true')
                use(buttons.nth(1))
                expect(status).to_have_text('628 of 560 · 112.1%')
                expect(h.locator('figure')).not_to_have_attribute('data-unknown','')
                assert h.locator('figure').evaluate("e=>e.style.getPropertyValue('--angle')")=='80deg'
                if mode=='keyboard':expect(buttons.nth(1)).to_be_focused()
                if width==390 and environ.get('ATLAS_PROOF'):
                    h.evaluate("e=>e.scrollIntoView()");page.screenshot(path='/tmp/atlas50-proof.png',animations='disabled',timeout=15000)
                use(buttons.nth(2))
                expect(status).to_have_text('Passenger count is not supplied.')
                expect(h.locator('figure')).to_have_attribute('data-unknown','')
                use(buttons.first)
                expect(status).to_have_text('376 of 560 · 67.1%')
                h.evaluate("""e=>e.capacity={line:'Waterfront',windows:[
                    {id:'early',label:'07:00–07:30',count:0,capacity:500},
                    {id:'later',label:'Later',count:50,capacity:0}]}""")
                expect(buttons.first).to_have_attribute('aria-pressed','true')
                expect(status).to_have_text('0 of 500 · 0%')
                use(buttons.last);expect(status).to_have_text('Capacity is not supplied.')
                h.evaluate("e=>e.capacity={windows:[]}")
                expect(buttons).to_have_count(0)
                expect(status).to_have_text('No reporting windows supplied.')
                assert h.locator('img').evaluate('e=>e.decode().then(()=>e.naturalWidth)')==780
                assert h.evaluate("e=>e.shadowRoot.querySelector('.display').getBoundingClientRect().right<=e.getBoundingClientRect().right")
                assert not errors,errors
                print(f'PASS {width} {mode}')
finally:
    server.shutdown()
    server.server_close()
