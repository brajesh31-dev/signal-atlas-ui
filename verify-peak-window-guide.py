from contextlib import closing
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from os import environ
from pathlib import Path
from threading import Thread
from playwright.sync_api import expect,sync_playwright

server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=Path('kit/peak-window-guide').resolve()))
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
                h=page.locator('atlas-peak-window-guide')
                h.scroll_into_view_if_needed()

                status=h.get_by_role('status')
                buttons=h.get_by_role('group',name='Choose day of week').get_by_role('button')
                rows=h.get_by_role('list',name='Reported periods').get_by_role('listitem')
                def use(control):
                    if mode=='touch':control.tap()
                    elif mode=='keyboard':control.focus();control.press('Space')
                    else:control.click()
                expect(status).to_have_text('Monday: 3 reported periods. Unlisted times have no data.')
                expect(rows.first).to_have_text('06:30–07:15Typically quiet')
                expect(rows.nth(1)).to_have_text('07:15–09:30Typically busy')
                use(buttons.nth(2));expect(buttons.nth(2)).to_have_attribute('aria-pressed','true')
                if mode=='keyboard':expect(buttons.nth(2)).to_be_focused()
                expect(rows.last).to_have_text('22:00–24:00Typical load not supplied')
                if width==390 and environ.get('ATLAS_PROOF'):
                    h.evaluate("e=>e.scrollIntoView()");page.screenshot(path='/tmp/atlas51-proof.png',animations='disabled',timeout=15000)
                use(buttons.nth(6));expect(status).to_have_text('Sunday: no pattern supplied.')
                expect(rows).to_have_count(0)
                h.evaluate("""e=>e.guide={periods:[
                     {day:7,from:'09:00',until:'12:00',band:'quiet'},
                     {day:7,from:'10:00',until:'11:00',band:'busy'},
                     {day:6,from:'12:00',until:'14:00',band:'quiet'},
                     {day:6,from:'25:00',until:'26:00',band:'busy'}]}""")
                expect(status).to_have_text('Sunday: overlapping periods supplied; no pattern shown.')
                expect(rows).to_have_count(0)
                use(buttons.nth(5));expect(rows).to_have_count(1)
                expect(rows.first).to_have_text('12:00–14:00Typically quiet')
                assert h.locator('img').evaluate('e=>e.decode().then(()=>e.naturalWidth)')==780
                assert h.evaluate("e=>e.shadowRoot.querySelector('.face').getBoundingClientRect().right<=e.getBoundingClientRect().right")
                assert not errors,errors
                print(f'PASS {width} {mode}')
finally:
    server.shutdown()
    server.server_close()
