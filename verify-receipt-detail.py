from contextlib import closing
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from os import environ
from pathlib import Path
from threading import Thread
from playwright.sync_api import expect, sync_playwright

server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,
    directory=Path('kit/receipt-detail').resolve()))
Thread(target=server.serve_forever,daemon=True).start()
try:
    with sync_playwright() as pw:
        for width,mode in [(320,'key'),(390,'touch'),(820,'mouse'),(1280,'mouse')]:
            with closing(pw.chromium.launch(executable_path=environ.get('CHROMIUM'),
                args=['--no-sandbox','--no-zygote','--single-process','--disable-dev-shm-usage'])) as browser:
                page=browser.new_page(viewport={'width':width,'height':890},is_mobile=mode=='touch',
                    has_touch=mode=='touch',reduced_motion='reduce' if mode=='key' else 'no-preference')
                page.set_default_timeout(6000)
                errors=[]
                page.on('pageerror',lambda error:errors.append(str(error)))
                page.goto(f'http://127.0.0.1:{server.server_port}/' if width==1280 else
                    Path('Signal-Atlas-Metro-Interactive.html').resolve().as_uri())
                h=page.locator('atlas-receipt-detail')
                status=h.get_by_role('status')
                disclosure=h.locator('summary')
                previous=h.get_by_role('button',name='Previous')
                next=h.get_by_role('button',name='Next')
                def use(control):
                    if mode=='key':control.focus();control.press('Enter')
                    elif mode=='touch':control.tap()
                    else:control.click()
                expect(status).to_have_text('Receipt 1 of 2')
                expect(previous).to_be_disabled()
                expect(h.locator('.amount')).to_be_hidden()
                use(disclosure)
                expect(h.locator('.amount')).to_be_visible()
                expect(h.locator('.amount')).to_have_text('USD 9.60')
                expect(h.locator('.reference')).to_have_text('SAT-1846')
                if mode=='key':
                    assert h.locator('.fold').evaluate('e=>getComputedStyle(e).animationName')=='none'
                use(next)
                expect(status).to_have_text('Receipt 2 of 2')
                expect(next).to_be_disabled()
                expect(h.locator('.amount')).to_be_hidden()
                if mode=='key':expect(disclosure).to_be_focused()
                use(disclosure)
                expect(h.locator('.amount')).to_have_text('USD 2.25')
                expect(h.locator('.reference')).to_have_text('SAT-2194')
                if width==390:h.screenshot(path='/tmp/atlas-receipt-detail-mobile.png',animations='disabled')
                use(previous)
                expect(status).to_have_text('Receipt 1 of 2')
                expect(h.locator('.amount')).to_be_hidden()
                h.evaluate("e=>e.receipts=[{reference:'ZZ',issuedAt:1,currency:'USD',minor:-1,merchant:'M',label:'L'}]")
                expect(h.locator('.empty')).to_be_visible()
                expect(disclosure).to_be_hidden()
                assert h.locator('img').evaluate('i=>i.complete&&i.naturalWidth>400')
                assert h.evaluate('e=>e.scrollWidth===e.clientWidth')
                assert not errors,errors
finally:
    server.shutdown()
    server.server_close()
