from contextlib import closing
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from os import environ
from pathlib import Path
from threading import Thread
from playwright.sync_api import expect, sync_playwright

server = ThreadingHTTPServer(('127.0.0.1', 0), partial(SimpleHTTPRequestHandler,
    directory=Path('kit/fare-breakdown').resolve()))
Thread(target=server.serve_forever, daemon=True).start()
try:
    with sync_playwright() as pw:
        for width, mode in [(320, 'key'), (390, 'touch'), (820, 'mouse'), (1280, 'mouse')]:
            with closing(pw.chromium.launch(executable_path=environ.get('CHROMIUM'),
                args=['--no-sandbox','--no-zygote','--single-process','--disable-dev-shm-usage'])) as browser:
                page = browser.new_page(viewport={'width':width,'height':880}, is_mobile=mode=='touch',
                    has_touch=mode=='touch', reduced_motion='reduce' if mode=='key' else 'no-preference')
                errors = []
                page.on('pageerror', lambda error: errors.append(str(error)))
                target = (f'http://127.0.0.1:{server.server_port}/' if width == 1280
                    else Path('Signal-Atlas-Metro-Interactive.html').resolve().as_uri())
                page.goto(target)
                box = page.locator('atlas-fare-breakdown')
                expect(box.locator('strong')).to_have_text('USD 6.35')
                expect(box.get_by_role('status')).to_have_text('Charges USD 7.60 · Credits USD 1.25')
                expect(box.locator('img')).to_have_js_property('complete', True)
                assert box.locator('img').evaluate('image=>image.naturalWidth') > 400
                summary = box.locator('summary')
                def activate():
                    if mode=='key':
                        summary.focus()
                        summary.press('Enter')
                    elif mode=='touch':
                        summary.tap()
                    else:
                        summary.click()
                expect(box.locator('.items')).to_be_hidden()
                activate()
                expect(box.locator('.items')).to_be_visible()
                expect(box.get_by_text('Connection credit (credit)')).to_be_visible()
                expect(box.locator('dd').last).to_have_text('-USD 1.25')
                if mode=='key':
                    assert box.locator('.items').evaluate('el=>getComputedStyle(el).animationName')=='none'
                assert box.evaluate('el=>el.clientWidth===el.shadowRoot.querySelector(".terminal").offsetWidth')
                if width==390:
                    box.screenshot(path='/tmp/atlas-fare-breakdown-mobile.png', animations='disabled')
                activate()
                expect(box.locator('.items')).to_be_hidden()
                box.evaluate("""e=>e.quote={currency:'JPY',items:[
                  {label:'Ticket',minor:90},{label:'Voucher',minor:-110}]}""")
                expect(box.locator('strong')).to_have_text('-JPY 20')
                expect(box.get_by_role('status')).to_contain_text('Net credit')
                box.evaluate("""e=>e.quote={currency:'USD',items:[
                  {label:'Ticket',minor:150},{label:'Invalid',minor:0.8}]}""")
                expect(box.get_by_role('status')).to_have_text('No valid fare quote supplied.')
                expect(summary).to_be_hidden()
                assert not errors, errors
finally:
    server.shutdown()
    server.server_close()
