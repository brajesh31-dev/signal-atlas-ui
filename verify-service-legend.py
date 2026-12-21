from contextlib import closing
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from os import environ
from pathlib import Path
from threading import Thread
from playwright.sync_api import expect,sync_playwright

server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=Path('kit/service-legend').resolve()))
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
                h=page.locator('atlas-service-legend')
                h.scroll_into_view_if_needed()

                status=h.get_by_role('status')
                rail=h.get_by_role('checkbox',name='Rail service',exact=False)
                shuttle=h.get_by_role('checkbox',name='Replacement shuttle',exact=False)
                transfer=h.get_by_role('checkbox',name='Transfer points',exact=False)
                def use(control):
                    if mode=='touch':control.tap()
                    elif mode=='keyboard':control.focus();control.press('Space')
                    else:control.click()
                def value():return h.evaluate("e=>JSON.parse(new FormData(e.closest('form')).get('layers'))")
                def paths():return h.locator('svg > g').count()
                h.evaluate("e=>{e.changes=0;e.addEventListener('change',()=>e.changes++);}")
                assert value()==['rail','transfer'] and paths()==2
                use(shuttle);expect(shuttle).to_be_checked()
                assert value()==['rail','shuttle','transfer'] and paths()==3
                expect(h.locator('svg [data-layer=shuttle] path')).to_have_css('stroke-dasharray','8px, 6px')
                if width==390 and environ.get('ATLAS_PROOF'):
                    h.evaluate("e=>e.scrollIntoView()");page.screenshot(path='/tmp/atlas57-proof.png',animations='disabled',timeout=15000)
                use(rail);use(rail)
                assert h.locator('svg > g').evaluate_all('els=>els.map(el=>el.dataset.layer)')==['rail','shuttle','transfer']
                use(rail);use(shuttle);use(transfer)
                assert value()==[] and paths()==0
                expect(status).to_have_text('No map layers shown.')
                assert h.evaluate('e=>e.changes')==6
                h.evaluate("e=>e.closest('form').reset()");assert value()==['rail','transfer']
                h.evaluate("e=>e.legend={available:['rail'],visible:['shuttle','rail']}")
                expect(shuttle).to_be_disabled();expect(transfer).to_be_disabled()
                assert value()==['rail'] and paths()==1
                h.evaluate("e=>e.setAttribute('disabled','')");expect(rail).to_be_disabled();assert value() is None
                h.evaluate("e=>e.removeAttribute('disabled')");expect(shuttle).to_be_disabled();assert value()==['rail']
                assert h.locator('img').evaluate('e=>e.decode().then(()=>e.naturalWidth)')==780
                assert h.evaluate('e=>e.scrollWidth<=e.clientWidth')
                assert not errors,errors
                print(f'PASS {width} {mode}')
finally:
    server.shutdown()
    server.server_close()
