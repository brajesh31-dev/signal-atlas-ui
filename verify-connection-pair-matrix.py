from contextlib import closing
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from os import environ
from pathlib import Path
from threading import Thread
from playwright.sync_api import expect,sync_playwright

server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=Path('kit/connection-pair-matrix').resolve()))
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
                h=page.locator('atlas-connection-pair-matrix')
                h.scroll_into_view_if_needed()

                status=h.get_by_role('status')
                def use(control):
                    if mode=='touch':control.tap()
                    elif mode=='keyboard':control.focus();control.press('Space')
                    else:control.click()
                harbor=h.get_by_role('button',name='Harbor Line to Museum Line: Confirmed')
                airport=h.get_by_role('button',name='Harbor Line to Airport Link: Unavailable')
                canal=h.get_by_role('button',name='Harbor Line to Canal Shuttle: Not supplied')
                expect(status).to_have_text('Pick a pair to read the supplied connection status.')
                expect(h.get_by_role('button')).to_have_count(6)
                use(harbor);expect(harbor).to_have_attribute('aria-pressed','true')
                expect(status).to_have_text('Harbor Line to Museum Line: Confirmed. Use the signed passage beside platform 2.')
                expect(h.locator('.trace')).to_have_attribute('data-state','confirmed')
                if mode=='keyboard':expect(harbor).to_be_focused()
                if width==390 and environ.get('ATLAS_PROOF'):
                    h.evaluate("e=>e.scrollIntoView()");page.screenshot(path='/tmp/atlas52-proof.png',animations='disabled',timeout=15000)
                use(airport);expect(status).to_contain_text('The connecting passage is closed.')
                use(canal);expect(status).to_have_text('Harbor Line to Canal Shuttle: Not supplied.')
                use(harbor)
                h.evaluate("""e=>e.connections={arrival:[{id:'harbor',label:'Harbor Line'}],
                    onward:[{id:'museum',label:'Museum Line'}],pairs:[
                    {from:'harbor',to:'museum',state:'confirmed'},
                    {from:'harbor',to:'museum',state:'unavailable'}]}""")
                expect(status).to_have_text('Harbor Line to Museum Line: Not supplied. Multiple records were supplied for this pair.')
                expect(h.get_by_role('button')).to_have_attribute('aria-pressed','true')
                h.evaluate("e=>e.connections={}")
                expect(status).to_have_text('No connection matrix supplied.')
                expect(h.get_by_role('table')).to_have_count(0)
                assert h.locator('img').evaluate('e=>e.decode().then(()=>e.naturalWidth)')==780
                assert h.evaluate('e=>e.scrollWidth<=e.clientWidth')
                assert not errors,errors
                print(f'PASS {width} {mode}')
finally:
    server.shutdown()
    server.server_close()
