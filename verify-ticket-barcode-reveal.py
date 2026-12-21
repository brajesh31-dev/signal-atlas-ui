from contextlib import closing
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from os import environ
from pathlib import Path
from threading import Thread
from playwright.sync_api import expect, sync_playwright

server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,
    directory=Path('kit/ticket-barcode-reveal').resolve()))
Thread(target=server.serve_forever,daemon=True).start()
try:
    with sync_playwright() as pw:
        for width,mode in [(320,'key'),(390,'touch'),(820,'mouse'),(1280,'mouse')]:
            with closing(pw.chromium.launch(executable_path=environ.get('CHROMIUM'),
                args=['--no-sandbox','--no-zygote','--single-process','--disable-dev-shm-usage'])) as browser:
                page=browser.new_page(viewport={'width':width,'height':890},is_mobile=mode=='touch',has_touch=mode=='touch',
                    reduced_motion='reduce' if mode=='key' else 'no-preference')
                page.set_default_timeout(6000)
                errors=[]
                page.on('pageerror',lambda error:errors.append(str(error)))
                page.goto(f'http://127.0.0.1:{server.server_port}/' if width==1280 else
                    Path('Signal-Atlas-Metro-Interactive.html').resolve().as_uri())
                h=page.locator('atlas-ticket-barcode-reveal')
                disclosure=h.locator('summary')
                detail=h.locator('code')
                bars=h.locator('svg')
                expect(disclosure).to_have_text('Reveal ticket barcode',use_inner_text=True)
                expect(detail).to_be_hidden()
                if mode=='key':
                    disclosure.focus()
                    disclosure.press('Enter')
                    assert h.locator('.paper').evaluate('e=>getComputedStyle(e).animationName')=='none'
                elif mode=='touch':
                    disclosure.tap()
                else:
                    disclosure.click()
                expect(detail).to_be_visible()
                expect(detail).to_have_text('DEMO1846')
                assert bars.evaluate("""svg=>{
                  const boxes=[...svg.querySelectorAll('rect')];
                  return boxes.length===31 && Number(boxes[0].getAttribute('x'))===12 &&
                    svg.viewBox.baseVal.width-(Number(boxes.at(-1).getAttribute('x'))+Number(boxes.at(-1).getAttribute('width')))===12
                }""")
                if width==390:h.screenshot(path='/tmp/atlas-barcode-reveal-mobile.png',animations='disabled')
                if mode=='key':
                    disclosure.press('Escape')
                    expect(disclosure).to_be_focused()
                elif mode=='touch':disclosure.tap()
                else:disclosure.click()
                expect(detail).to_be_hidden()
                disclosure.click()
                h.evaluate("""e=>e.ticket={identifier:'<demo & text>',modules:'100110011010101010101001'}""")
                expect(detail).to_be_hidden()
                disclosure.click()
                expect(detail).to_have_text('<demo & text>')
                h.evaluate("""e=>e.ticket={identifier:'X'.repeat(65),modules:'100110011010101010101001'}""")
                expect(disclosure).to_be_hidden()
                expect(h.locator('.info')).to_have_text('No barcode and matching identifier supplied.')
                assert h.locator('img').evaluate('i=>i.complete&&i.naturalWidth>400')
                assert h.evaluate('e=>e.scrollWidth===e.clientWidth')
                assert not errors,errors
finally:
    server.shutdown()
    server.server_close()
