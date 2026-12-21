from contextlib import closing
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from json import loads
from os import environ
from pathlib import Path
from threading import Thread
from playwright.sync_api import expect,sync_playwright

server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=Path('kit/assisted-travel-request').resolve()))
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
                h=page.locator('atlas-assisted-travel-request')
                h.scroll_into_view_if_needed()
                status=h.get_by_role('status')
                include=h.get_by_role('checkbox',name='Include this request in the form')
                station=h.get_by_role('combobox',name='Meet at station')
                boarding=h.get_by_role('checkbox',name='Help getting on or off')
                step=h.get_by_role('checkbox',name='Help finding a step-free route')
                def form():
                    return h.evaluate("e=>new FormData(e.closest('form')).get('assistance')")
                def use(control):
                    if mode=='touch':control.tap()
                    elif mode=='keyboard':
                        control.focus();control.press('Space')
                    else:control.click()
                assert form() is None
                expect(include).to_be_disabled()
                page.evaluate("window.drafts=[];document.addEventListener('atlas-assistance-change',e=>drafts.push(e.detail.request));")
                station.select_option('harbor');use(step);use(boarding)
                expect(include).to_be_enabled()
                expect(status).to_have_text('Draft only. Choose whether to include it.')
                assert form() is None
                assert page.evaluate('drafts')==[None,None,None]
                use(include)
                assert loads(form())=={'station':'harbor','assistance':['boarding','step-free']}
                expect(status).to_have_text('Included in this form. Not booked.')
                if width==390:h.screenshot(path='/tmp/atlas-assisted-travel-mobile.png',animations='disabled')
                use(boarding)
                expect(include).not_to_be_checked()
                assert form() is None and page.evaluate('drafts')[-1] is None
                use(include)
                assert loads(form())=={'station':'harbor','assistance':['step-free']}
                h.evaluate("e=>e.setAttribute('disabled','')")
                expect(step).to_be_disabled()
                assert form() is None
                h.evaluate("e=>{e.removeAttribute('disabled');e.closest('form').reset();}")
                expect(step).not_to_be_checked()
                expect(include).to_be_disabled()
                assert form() is None and len(page.evaluate('drafts'))==6
                h.locator('img').evaluate('e=>e.decode()')
                assert h.locator('img').evaluate('e=>e.naturalWidth')>400
                assert h.evaluate('e=>e.scrollWidth<=e.clientWidth+1')
                assert not errors,errors
                print(f'PASS: {width}px {mode}, explicit inclusion, edits clear permission, form and reset')
finally:
    server.shutdown();server.server_close()
