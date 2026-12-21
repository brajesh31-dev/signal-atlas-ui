from contextlib import closing
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from json import loads
from os import environ
from pathlib import Path
from threading import Thread
from playwright.sync_api import expect,sync_playwright

server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=Path('kit/credit-allocation').resolve()))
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
                h=page.locator('atlas-credit-allocation')
                status=h.get_by_role('status')
                def button(name):return h.get_by_role('button',name=name,exact=True)
                def form():return h.evaluate("e=>new FormData(e.closest('form')).get('credits')")
                def use(el):
                    if mode=='key':el.focus();el.press('Space')
                    elif mode=='touch':el.tap()
                    else:el.click()
                adult=button('Add credit to Adult ticket')
                remove=button('Remove credit from Adult ticket')
                bike=button('Add credit to Bike space')
                expect(status).to_have_text('USD 5.50 remaining · USD 0.00 allocated')
                expect(button('Add credit to Station fee')).to_be_disabled()
                expect(remove).to_be_disabled()
                page.evaluate("""window.creditEvents=[];document.addEventListener('change',e=>{
                  if(e.target.tagName==='ATLAS-CREDIT-ALLOCATION'&&e.detail)creditEvents.push(e.detail.amount)
                })""")
                for _ in range(5):use(adult)
                expect(adult).to_be_disabled()
                if mode=='key':expect(remove).to_be_focused()
                assert loads(form())=={'adult':425}
                use(bike)
                use(bike)
                expect(bike).to_be_disabled()
                expect(status).to_have_text('USD 0.00 remaining · USD 5.50 allocated')
                assert loads(form())=={'adult':425,'bike':125}
                if width==390:h.screenshot(path='/tmp/atlas-credit-allocation-mobile.png',animations='disabled')
                use(remove)
                use(bike)
                assert loads(form())=={'adult':325,'bike':225}
                assert page.evaluate('creditEvents')==[100,200,300,400,425,100,125,325,225]
                h.evaluate("e=>e.closest('form').reset()")
                assert loads(form())=={}
                h.evaluate("e=>e.plan={balanceMinor:-1,stepMinor:100,currency:'USD',items:[]}")
                assert form() is None
                expect(status).to_have_text('No valid credit plan supplied.')
                assert h.locator('img').evaluate('i=>i.complete&&i.naturalWidth>400')
                assert h.evaluate('e=>e.scrollWidth===e.clientWidth')
                assert not errors,errors
finally:
    server.shutdown()
    server.server_close()
