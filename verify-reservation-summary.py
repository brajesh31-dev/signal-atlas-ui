from contextlib import closing
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from json import loads
from os import environ
from pathlib import Path
from threading import Thread
from playwright.sync_api import expect, sync_playwright

server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,
    directory=Path('kit/reservation-summary').resolve()))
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
                h=page.locator('atlas-reservation-summary')
                status=h.get_by_role('status')
                def form():return h.evaluate("e=>new FormData(e.closest('form')).get('itinerary')")
                expect(status).to_contain_text('Itinerary connects')
                assert loads(form())=={'harbor':'h14','terrace':'t21'}
                def use(control):
                    if mode=='key':control.focus();control.press('Enter')
                    elif mode=='touch':control.tap()
                    else:control.click()
                use(h.locator('summary').first)
                harbor=h.get_by_role('combobox',name='Service for Harbor Line')
                expect(harbor).to_be_visible()
                if mode=='key':assert h.locator('.trip').first.evaluate('e=>getComputedStyle(e).animationName')=='none'
                page.evaluate("""window.reviews=[];document.addEventListener('change',e=>{
                  if(e.target.tagName==='ATLAS-RESERVATION-SUMMARY'&&e.detail)reviews.push(e.detail)
                })""")
                harbor.select_option('h18')
                expect(status).to_have_text('Legs 1 and 2 overlap in time.')
                assert form() is None
                use(h.locator('summary').last)
                terrace=h.get_by_role('combobox',name='Service for Terrace Line')
                terrace.select_option('t40')
                expect(status).to_have_text('Legs 1 and 2 do not connect at the same station.')
                assert form() is None
                if width==390:h.screenshot(path='/tmp/atlas-reservation-summary-mobile.png',animations='disabled')
                terrace.select_option('t29')
                expect(status).to_contain_text('Itinerary connects')
                assert loads(form())=={'harbor':'h18','terrace':'t29'}
                assert page.evaluate('reviews.map(e=>[e.leg,e.service])')==[['harbor','h18'],['terrace','t40'],['terrace','t29']]
                h.evaluate("e=>e.closest('form').reset()")
                assert loads(form())=={'harbor':'h14','terrace':'t21'}
                assert h.locator('img').evaluate('i=>i.complete&&i.naturalWidth>400')
                assert h.evaluate('e=>e.scrollWidth===e.clientWidth')
                assert not errors,errors
finally:
    server.shutdown()
    server.server_close()
