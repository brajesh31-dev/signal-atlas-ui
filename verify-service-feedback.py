from contextlib import closing
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from json import loads
from os import environ
from pathlib import Path
from threading import Thread
from playwright.sync_api import expect,sync_playwright

server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=Path('kit/service-feedback').resolve()))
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
                h=page.locator('atlas-service-feedback')
                h.scroll_into_view_if_needed()
                status=h.get_by_role('status')
                clear=h.get_by_role('button',name='Clear issue')
                def form():
                    return h.evaluate("e=>new FormData(e.closest('form')).get('feedback')")
                def use(control):
                    if mode=='touch':control.tap()
                    elif mode=='keyboard':
                        control.focus();control.press('Space')
                    else:control.click()
                assert form() is None
                expect(clear).to_be_disabled()
                page.evaluate("window.changes=[];document.addEventListener('atlas-feedback-change',e=>changes.push(e.detail));")
                use(h.get_by_role('radio',name='Wrong platform shown'))
                expect(status).to_have_text('Issue ready. Nothing sent.')
                assert loads(form())=={'category':'directions','issue':'wrong-platform'}
                use(h.get_by_role('radio',name='Service updates'))
                assert form() is None
                use(h.get_by_role('radio',name='Late update'))
                expect(h.locator('.stamp strong')).to_have_text('Late update')
                assert loads(form())=={'category':'updates','issue':'late-update'}
                if width==390:h.screenshot(path='/tmp/atlas-service-feedback-mobile.png',animations='disabled')
                use(clear)
                assert form() is None
                expect(h.get_by_role('radio',name='No update')).to_be_focused()
                assert page.evaluate('changes')==[
                    {'category':'directions','value':{'category':'directions','issue':'wrong-platform'}},
                    {'category':'updates','value':None},
                    {'category':'updates','value':{'category':'updates','issue':'late-update'}},
                    {'category':'updates','value':None},
                ]
                h.evaluate("e=>{e.value={category:'access',issue:'lift-status'};}")
                assert loads(form())=={'category':'access','issue':'lift-status'}
                h.evaluate("e=>e.setAttribute('disabled','')")
                expect(h.get_by_role('radio',name='Access')).to_be_disabled()
                assert form() is None
                h.evaluate("e=>{e.removeAttribute('disabled');e.closest('form').reset();}")
                expect(h.get_by_role('radio',name='Directions')).to_be_checked()
                assert form() is None and len(page.evaluate('changes'))==4
                h.locator('img').evaluate('e=>e.decode()')
                assert h.locator('img').evaluate('e=>e.naturalWidth')>400
                assert h.evaluate('e=>e.scrollWidth<=e.clientWidth+1')
                assert not errors,errors
                print(f'PASS: {width}px {mode}, concrete issue, exact form value and reset')
finally:
    server.shutdown();server.server_close()
