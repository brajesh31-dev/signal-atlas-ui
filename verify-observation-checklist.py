from contextlib import closing
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from os import environ
from pathlib import Path
from threading import Thread
from playwright.sync_api import expect,sync_playwright

server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=Path('kit/observation-checklist').resolve()))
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
                h=page.locator('atlas-observation-checklist')
                h.scroll_into_view_if_needed()

                status=h.get_by_role('status')
                row=h.get_by_role('group',name='Entrance sign is readable')
                other=h.get_by_role('group',name='Walkway lighting')
                note=row.get_by_role('textbox')
                def use(control):
                    if mode=='touch':control.tap()
                    elif mode=='keyboard':control.focus();control.press('Space')
                    else:control.click()
                def value():return h.evaluate("e=>JSON.parse(new FormData(e.closest('form')).get('observations'))")
                h.evaluate("e=>{e.changes=0;e.addEventListener('change',()=>e.changes++);}")
                assert value() is None
                expect(status).to_contain_text('0 of 3 reviewed')
                use(row.get_by_role('radio',name='Follow up'))
                expect(note).to_be_visible()
                expect(status).to_contain_text('1 marked for follow-up')
                note.fill('Top line obscured')
                assert value()==[{'id':'sign','result':'follow-up','note':'Top line obscured'}]
                note.blur()
                assert h.evaluate('e=>e.changes')==2
                if width==390 and environ.get('ATLAS_PROOF'):
                    h.evaluate("e=>e.scrollIntoView()");page.screenshot(path='/tmp/atlas54-proof.png',animations='disabled',timeout=15000)
                use(row.get_by_role('radio',name='Observed',exact=True));expect(note).to_be_hidden()
                assert value()==[{'id':'sign','result':'observed'}]
                use(other.get_by_role('radio',name='Observed',exact=True))
                assert value()==[{'id':'sign','result':'observed'},{'id':'lighting','result':'observed'}]
                use(row.get_by_role('radio',name='Follow up'));expect(note).to_have_value('Top line obscured')
                assert h.evaluate('e=>e.changes')==5
                h.evaluate("e=>e.setAttribute('disabled','')");expect(note).to_be_disabled()
                assert value() is None
                h.evaluate("e=>e.removeAttribute('disabled')")
                assert value()[0]['note']=='Top line obscured'
                h.evaluate("e=>e.closest('form').reset()")
                assert value() is None
                expect(status).to_contain_text('0 of 3 reviewed')
                assert h.locator('img').evaluate('e=>e.decode().then(()=>e.naturalWidth)')==780
                assert h.evaluate('e=>e.scrollWidth<=e.clientWidth')
                assert not errors,errors
                print(f'PASS {width} {mode}')
finally:
    server.shutdown()
    server.server_close()
