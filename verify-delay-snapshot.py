from contextlib import closing
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from os import environ
from pathlib import Path
from threading import Thread
from playwright.sync_api import expect,sync_playwright

server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=Path('kit/delay-snapshot').resolve()))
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
                h=page.locator('atlas-delay-snapshot')
                h.scroll_into_view_if_needed()

                status=h.get_by_role('status')
                picker=h.get_by_role('combobox',name='Inspect stop')
                expect(status).to_contain_text('7 min late')
                expect(h.locator('.planned')).to_have_text('10 Dec · 23:57 UTC')
                expect(h.locator('.estimated')).to_have_text('11 Dec · 00:04 UTC')
                expect(h.locator('.timeline')).to_have_attribute('data-ready','')
                assert h.locator('.timeline').evaluate("e=>e.style.getPropertyValue('--actual')")=='71%'
                if mode=='keyboard':
                    picker.focus()
                    picker.press('ArrowDown')
                else:
                    if mode=='touch':picker.tap()
                    picker.select_option('museum')
                expect(status).to_contain_text('3 min early')
                assert h.locator('.timeline').evaluate("e=>e.style.getPropertyValue('--actual')")=='41%'
                if width==390 and environ.get('ATLAS_PROOF'):
                    picker.blur();h.evaluate("e=>e.scrollIntoView()");page.screenshot(path='/tmp/atlas49-proof.png',animations='disabled',timeout=15000)
                picker.select_option('canal')
                expect(status).to_have_text('No estimate for this stop.')
                expect(h.locator('.estimated')).to_have_text('Not supplied')
                assert h.locator('.timeline').get_attribute('data-ready') is None
                h.evaluate("""e=>e.snapshot={trip:'Refresh',stops:[
                    {id:'canal',label:'Canal Street',scheduled:'2026-12-11T00:00:00Z',estimated:'2026-12-11T01:00:00Z'},
                    {id:'unknown',label:'Bad date',scheduled:'2026-02-31T00:00:00Z'}]}""")
                expect(picker).to_have_value('canal')
                expect(picker.locator('option')).to_have_count(1)
                expect(status).to_contain_text('60 min late')
                assert h.locator('.timeline').evaluate("e=>e.style.getPropertyValue('--actual')")=='95%'
                h.evaluate("e=>e.snapshot={stops:[]}")
                expect(picker).to_be_disabled()
                expect(status).to_have_text('No stops supplied.')
                assert h.locator('img').evaluate('e=>e.decode().then(()=>e.naturalWidth)')==780
                assert h.evaluate("e=>e.shadowRoot.querySelector('.photo').getBoundingClientRect().right<=e.getBoundingClientRect().right")
                assert not errors,errors
                print(f'PASS {width} {mode}')
finally:
    server.shutdown()
    server.server_close()
