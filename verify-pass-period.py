from contextlib import closing
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from os import environ
from pathlib import Path
from threading import Thread
from playwright.sync_api import expect, sync_playwright

server = ThreadingHTTPServer(('127.0.0.1', 0), partial(SimpleHTTPRequestHandler,
    directory=Path('kit/pass-period').resolve()))
Thread(target=server.serve_forever, daemon=True).start()
try:
    with sync_playwright() as pw:
        for width, mode in [(320,'key'),(390,'touch'),(820,'mouse'),(1280,'mouse')]:
            with closing(pw.chromium.launch(executable_path=environ.get('CHROMIUM'),
                args=['--no-sandbox','--no-zygote','--single-process','--disable-dev-shm-usage'])) as browser:
                page = browser.new_page(viewport={'width':width,'height':880},
                    is_mobile=mode=='touch',has_touch=mode=='touch',
                    reduced_motion='reduce' if mode=='key' else 'no-preference')
                errors=[]
                page.set_default_timeout(6000)
                page.on('pageerror',lambda error:errors.append(str(error)))
                page.goto(f'http://127.0.0.1:{server.server_port}/' if width==1280
                    else Path('Signal-Atlas-Metro-Interactive.html').resolve().as_uri())
                h=page.locator('atlas-pass-period')
                status=h.get_by_role('status')
                first=h.get_by_label('First travel day')
                last=h.get_by_label('Last travel day')
                def radio(name):return h.get_by_role('radio',name=name)
                def form():return h.evaluate("el=>new FormData(el.closest('form')).get('pass')")
                expect(status).to_have_text('2 passes cover the entire period.')
                expect(radio('Day ticket')).to_be_disabled()
                page.evaluate("""window.passChanges=[];document.addEventListener('change',e=>{
                  if(e.target.tagName==='ATLAS-PASS-PERIOD'&&e.detail)passChanges.push(e.detail.value)
                })""")
                weekly=radio('Weekly pass')
                if mode=='touch':weekly.tap()
                elif mode=='key':weekly.focus();weekly.press('Space')
                else:weekly.click()
                assert form()=='week'
                if mode=='key':
                    assert weekly.evaluate('i=>getComputedStyle(i.closest("label").querySelector(".badge")).animationName')=='none'
                    weekly.press('ArrowDown')
                    assert form()=='month'
                    radio('January pass').press('ArrowUp')
                    assert form()=='week'
                last.fill('2027-01-17')
                expect(status).to_have_text('2 passes cover the entire period.')
                assert form()=='week'
                if width==390:h.screenshot(path='/tmp/atlas-pass-period-mobile.png',animations='disabled')
                last.fill('2027-01-18')
                expect(status).to_have_text('1 pass covers the entire period.')
                assert form() is None
                assert page.evaluate('passChanges')==(['week','month','week',''] if mode=='key' else ['week',''])
                last.fill('2027-01-10')
                expect(status).to_have_text('Last travel day must not precede the first.')
                expect(radio('January pass')).to_be_disabled()
                h.evaluate("el=>el.closest('form').reset()")
                expect(first).to_have_value('2027-01-12')
                expect(last).to_have_value('2027-01-15')
                assert form() is None
                assert h.locator('img').evaluate('i=>i.complete&&i.naturalWidth>400')
                assert h.evaluate('e=>e.scrollWidth===e.clientWidth')
                assert not errors,errors
finally:
    server.shutdown()
    server.server_close()
