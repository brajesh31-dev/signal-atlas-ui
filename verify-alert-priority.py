from contextlib import closing
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from os import environ
from pathlib import Path
from threading import Thread
from playwright.sync_api import expect,sync_playwright

server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=Path('kit/alert-priority').resolve()))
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
                h=page.locator('atlas-alert-priority')
                status=h.get_by_role('status')
                def radio(level):return h.get_by_role('radio',name=level,exact=True)
                def form():return h.evaluate("e=>new FormData(e.closest('form')).get('priority')")
                def use(el):
                    if mode=='key':el.focus();el.press('Space')
                    elif mode=='touch':el.tap()
                    else:el.click()
                expect(status).to_have_text('3 of 5 example alerts match')
                assert form()=='major'
                expect(h.get_by_text('Terrace Line service suspended')).to_be_visible()
                expect(h.get_by_text('Weekend station art tour')).to_have_count(0)
                page.evaluate("""window.priorityEvents=[];document.addEventListener('change',e=>{
                  if(e.target.tagName==='ATLAS-ALERT-PRIORITY'&&e.detail)priorityEvents.push(e.detail.value)
                })""")
                if mode=='key':
                    radio('Major').focus();radio('Major').press('ArrowRight')
                    expect(radio('Critical')).to_be_checked()
                    assert radio('Critical').evaluate("e=>getComputedStyle(e.parentElement.querySelector('b')).animationName")=='none'
                else:
                    use(radio('Critical'))
                expect(status).to_have_text('1 of 5 example alerts match')
                expect(h.get_by_text('Central station closed')).to_be_visible()
                assert form()=='critical'
                use(radio('Info'))
                expect(status).to_have_text('5 of 5 example alerts match')
                if width==390:h.screenshot(path='/tmp/atlas-alert-priority-mobile.png',animations='disabled')
                assert page.evaluate('priorityEvents')==['critical','info']
                h.evaluate("e=>e.closest('form').reset()")
                assert form()=='major'
                assert h.locator('img').evaluate('i=>i.complete&&i.naturalWidth>400')
                assert h.evaluate('e=>e.scrollWidth===e.clientWidth')
                assert not errors,errors
finally:
    server.shutdown()
    server.server_close()
