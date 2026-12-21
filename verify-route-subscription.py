from contextlib import closing
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from json import loads
from os import environ
from pathlib import Path
from threading import Thread
from playwright.sync_api import expect,sync_playwright

server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=Path('kit/route-subscription').resolve()))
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
                h=page.locator('atlas-route-subscription')
                status=h.get_by_role('status')
                terrace=h.get_by_role('switch',name='Follow Terrace Line')
                level=h.get_by_role('combobox',name='Alert level for Terrace Line')
                def form():return h.evaluate("e=>new FormData(e.closest('form')).get('alerts')")
                def use(el):
                    if mode=='key':el.focus();el.press('Space')
                    elif mode=='touch':el.tap()
                    else:el.click()
                expect(status).to_have_text('1 of 3 lines followed')
                assert loads(form())=={'harbor':'major'}
                expect(level).to_be_disabled()
                page.evaluate("""window.routeEvents=[];document.addEventListener('change',e=>{
                  if(e.target.tagName==='ATLAS-ROUTE-SUBSCRIPTION'&&e.detail)routeEvents.push(e.detail.value)
                })""")
                use(terrace)
                expect(level).to_be_enabled()
                level.select_option('all')
                assert loads(form())=={'harbor':'major','terrace':'all'}
                if width==390:h.screenshot(path='/tmp/atlas-route-subscription-mobile.png',animations='disabled')
                use(terrace)
                expect(level).to_be_disabled()
                assert loads(form())=={'harbor':'major'}
                use(terrace)
                expect(level).to_have_value('all')
                assert page.evaluate('routeEvents')==[
                    {'harbor':'major','terrace':'major'},{'harbor':'major','terrace':'all'},
                    {'harbor':'major'},{'harbor':'major','terrace':'all'}]
                h.evaluate("e=>e.closest('form').reset()")
                assert loads(form())=={'harbor':'major'}
                h.evaluate("e=>e.lines=[{id:'wrong id',name:'Invalid'}]")
                assert form() is None
                expect(status).to_have_text('No lines supplied.')
                assert h.locator('img').evaluate('i=>i.complete&&i.naturalWidth>400')
                assert h.evaluate('e=>e.scrollWidth===e.clientWidth')
                assert not errors,errors
finally:
    server.shutdown()
    server.server_close()
