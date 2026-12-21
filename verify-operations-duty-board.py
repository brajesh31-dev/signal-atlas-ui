from contextlib import closing
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from os import environ
from pathlib import Path
from threading import Thread
from playwright.sync_api import expect,sync_playwright

server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=Path('kit/operations-duty-board').resolve()))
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
                h=page.locator('atlas-operations-duty-board')
                h.scroll_into_view_if_needed()

                status=h.get_by_role('status')
                hall=h.get_by_role('combobox',name='Main hall',exact=False)
                gate=h.get_by_role('combobox',name='East gate',exact=False)
                ramp=h.get_by_role('combobox',name='Ramp desk',exact=False)
                h.evaluate("(e)=>{e.changes=0;e.addEventListener('change',()=>e.changes++);}")
                def value():return h.evaluate("e=>JSON.parse(new FormData(e.closest('form')).get('coverage'))")
                assert value()=={'hall':'blue'}
                gate.select_option('blue');expect(gate).to_have_value('')
                expect(status).to_contain_text('Blue crew already covers Main hall')
                assert value()=={'hall':'blue'}
                assert h.evaluate('e=>e.changes')==0
                ramp.select_option('blue')
                assert value()=={'hall':'blue','ramp':'blue'}
                if mode=='touch':gate.tap()
                if mode=='keyboard':gate.focus();gate.press('End')
                else:gate.select_option('gold')
                expect(gate).to_have_value('gold')
                expect(status).to_have_text('3 of 3 periods covered in this draft. Nothing assigned.')
                assert value()=={'hall':'blue','ramp':'blue','gate':'gold'}
                assert h.evaluate('e=>e.changes')==2
                if width==390 and environ.get('ATLAS_PROOF'):
                    gate.blur();h.evaluate("e=>e.scrollIntoView()");page.screenshot(path='/tmp/atlas53-proof.png',animations='disabled',timeout=15000)
                gate.select_option('blue');expect(gate).to_have_value('gold')
                hall.select_option('');assert value()=={'ramp':'blue','gate':'gold'}
                assert h.evaluate('e=>e.changes')==3
                h.evaluate("e=>e.closest('form').reset()")
                assert value()=={'hall':'blue'}
                h.evaluate("e=>e.setAttribute('disabled','')");expect(hall).to_be_disabled()
                assert value() is None
                h.evaluate("e=>e.removeAttribute('disabled')");assert value()=={'hall':'blue'}
                assert h.locator('img').evaluate('e=>e.decode().then(()=>e.naturalWidth)')==780
                assert h.evaluate("e=>e.scrollWidth<=e.clientWidth")
                assert not errors,errors
                print(f'PASS {width} {mode}')
finally:
    server.shutdown()
    server.server_close()
