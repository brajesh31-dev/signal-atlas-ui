from contextlib import closing
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from os import environ
from pathlib import Path
from threading import Thread
from playwright.sync_api import expect, sync_playwright

server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,
    directory=Path('kit/refund-estimator').resolve()))
Thread(target=server.serve_forever,daemon=True).start()
try:
    with sync_playwright() as pw:
        for width,mode in [(320,'key'),(390,'touch'),(820,'mouse'),(1280,'mouse')]:
            with closing(pw.chromium.launch(executable_path=environ.get('CHROMIUM'),
                args=['--no-sandbox','--no-zygote','--single-process','--disable-dev-shm-usage'])) as browser:
                page=browser.new_page(viewport={'width':width,'height':890},is_mobile=mode=='touch',has_touch=mode=='touch')
                page.set_default_timeout(6000)
                errors=[]
                page.on('pageerror',lambda error:errors.append(str(error)))
                page.goto(f'http://127.0.0.1:{server.server_port}/' if width==1280 else
                    Path('Signal-Atlas-Metro-Interactive.html').resolve().as_uri())
                h=page.locator('atlas-refund-estimator')
                status=h.get_by_role('status')
                expect(status).to_contain_text('USD 8.75')
                expect(h.locator('.sum')).to_have_text('USD 12.50')
                expect(h.locator('.before')).to_have_text('USD 10.00')
                expect(h.locator('.fee')).to_have_text('USD 1.25')
                expect(h.get_by_role('checkbox',name='Station supplement')).to_be_disabled()
                def use(control):
                    if mode=='key':
                        control.focus()
                        control.press('Space')
                    elif mode=='touch':control.tap()
                    else:control.click()
                youth=h.get_by_role('checkbox',name='Harbor Line youth')
                adult=h.get_by_role('checkbox',name='Harbor Line adult')
                use(youth)
                expect(status).to_contain_text('USD 5.15')
                if width==390:h.screenshot(path='/tmp/atlas-refund-estimator-mobile.png',animations='disabled')
                use(adult)
                expect(status).to_contain_text('USD 0.00')
                expect(h.locator('.fee')).to_have_text('USD 0.00')
                use(youth)
                expect(status).to_contain_text('USD 2.35')
                h.evaluate("""e=>e.policy={currency:'JPY',basisPoints:5000,fixedFeeMinor:0,
                    lines:[{label:'Ticket',minor:7,eligible:true}]}""")
                expect(status).to_contain_text('JPY 4')
                h.evaluate("""e=>e.policy={currency:'JPY',basisPoints:5000,fixedFeeMinor:8,
                    lines:[{label:'Ticket',minor:7,eligible:true}]}""")
                expect(h.locator('.fee')).to_have_text('JPY 4')
                expect(status).to_contain_text('JPY 0')
                h.evaluate("""e=>e.policy={currency:'JPY',basisPoints:5000,fixedFeeMinor:3,
                    lines:[{label:'Ticket',minor:7,eligible:true},{label:'Bad',minor:-3,eligible:true}]}""")
                expect(status).to_have_text('No valid refund policy supplied.')
                expect(h.locator('fieldset')).to_be_hidden()
                assert h.locator('img').evaluate('i=>i.complete&&i.naturalWidth>400')
                assert h.evaluate('e=>e.scrollWidth===e.clientWidth')
                assert not errors,errors
finally:
    server.shutdown()
    server.server_close()
