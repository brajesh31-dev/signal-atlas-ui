from contextlib import closing
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from os import environ
from pathlib import Path
from threading import Thread
from playwright.sync_api import expect,sync_playwright

server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=Path('kit/wayfinding-sign-builder').resolve()))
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
                h=page.locator('atlas-wayfinding-sign-builder')
                h.scroll_into_view_if_needed()

                destination=h.get_by_role('textbox',name='Destination')
                supporting=h.get_by_role('textbox',name='Supporting line')
                left=h.get_by_role('radio',name='Left')
                right=h.get_by_role('radio',name='Right')
                preview=h.locator('.preview')
                def use(control):
                    if mode=='touch':control.tap()
                    elif mode=='keyboard':control.focus();control.press('Space')
                    else:control.click()
                def value():return h.evaluate("e=>JSON.parse(new FormData(e.closest('form')).get('sign'))")
                assert value()=={'destination':'Harbor platforms','detail':'Via the covered passage','direction':'right'}
                use(left);expect(preview).to_have_attribute('aria-label','Left to Harbor platforms. Via the covered passage')
                assert value()['direction']=='left'
                destination.fill('  Pier <2>  ')
                supporting.fill('Level A & B')
                expect(preview).to_have_attribute('aria-label','Left to Pier <2>. Level A & B')
                expect(preview.locator('strong')).to_have_text('Pier <2>')
                assert value()['detail']=='Level A & B'
                if width==390 and environ.get('ATLAS_PROOF'):
                    supporting.blur();h.evaluate("e=>e.scrollIntoView()");page.screenshot(path='/tmp/atlas56-proof.png',animations='disabled',timeout=15000)
                use(right)
                assert value()=={'destination':'Pier <2>','detail':'Level A & B','direction':'right'}
                destination.fill('   ');assert value() is None
                expect(preview).to_have_attribute('aria-label','Blank draft sign. Arrow: Right.')
                h.evaluate("e=>e.closest('form').reset()")
                assert value()['destination']=='Harbor platforms'
                h.evaluate("e=>e.setAttribute('disabled','')");expect(destination).to_be_disabled();assert value() is None
                h.evaluate("e=>e.removeAttribute('disabled')");assert value()['direction']=='right'
                assert h.locator('img').evaluate('e=>e.decode().then(()=>e.naturalWidth)')==780
                assert h.evaluate('e=>e.scrollWidth<=e.clientWidth')
                assert not errors,errors
                print(f'PASS {width} {mode}')
finally:
    server.shutdown()
    server.server_close()
