from contextlib import closing
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from os import environ
from pathlib import Path
from threading import Thread
from playwright.sync_api import expect,sync_playwright

server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=Path('kit/reroute-selector').resolve()))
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
                h=page.locator('atlas-reroute-selector')
                h.scroll_into_view_if_needed()

                status=h.get_by_role('status')
                market=h.get_by_role('radio',name='Market shuttle',exact=False)
                canal=h.get_by_role('radio',name='Canal footbridge',exact=False)
                pier=h.get_by_role('radio',name='Pier Link bus',exact=False)
                filt=h.get_by_role('checkbox')
                def use(control):
                    if mode=='touch':control.tap()
                    elif mode=='keyboard':control.focus();control.press('Space')
                    else:control.click()
                def value():return h.evaluate("(e)=>new FormData(e.closest('form')).get('replacement')")
                h.evaluate("(e)=>{ e.events=[];e.addEventListener('change',x=>e.events.push(x.target.value)); }")
                expect(status).to_contain_text('No replacement itinerary selected')
                assert value() is None
                expect(pier).to_have_accessible_name('Pier Link bus Change outside Pier Hall · Step-free not confirmed 22 min')
                use(canal);assert value()=='canal-footbridge'
                expect(status).to_contain_text('Not booked')
                expect(h.locator('svg path.active')).to_have_count(1)
                use(filt);expect(canal).to_have_count(0);expect(pier).to_have_count(0)
                assert value() is None
                use(market);assert value()=='market-shuttle'
                use(filt);expect(canal).to_have_count(1)
                if mode=='keyboard':
                    market.focus();market.press('ArrowRight')
                else:use(canal)
                assert value()=='canal-footbridge'
                assert h.evaluate("e=>e.events")==['canal-footbridge','','market-shuttle','canal-footbridge']
                h.evaluate("e=>e.closest('form').reset()")
                assert value() is None
                expect(filt).not_to_be_checked()
                use(market)
                h.evaluate("e=>e.setAttribute('disabled','')")
                expect(market).to_be_disabled()
                assert value() is None
                h.evaluate("e=>e.removeAttribute('disabled')")
                assert value()=='market-shuttle'
                assert h.locator('img').evaluate('e=>e.decode().then(()=>e.naturalWidth)')==780
                assert h.evaluate('e=>e.scrollWidth<=e.clientWidth')
                assert h.evaluate("e=>e.shadowRoot.querySelector('.plate').getBoundingClientRect().right<=e.getBoundingClientRect().right")
                if width==390:h.screenshot(path='/tmp/atlas48-proof.png',animations='disabled')
                h.evaluate("e=>e.reroutes={alternatives:[]}")
                expect(h.get_by_text('No matching alternatives supplied.')).to_be_visible()
                assert value() is None
                assert not errors,errors
                print(f'PASS {width} {mode}')
finally:
    server.shutdown()
    server.server_close()
