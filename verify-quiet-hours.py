from contextlib import closing
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from json import loads
from os import environ
from pathlib import Path
from threading import Thread
from playwright.sync_api import expect,sync_playwright

server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=Path('kit/quiet-hours').resolve()))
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
                h=page.locator('atlas-quiet-hours')
                status=h.get_by_role('status')
                preview=h.get_by_role('slider',name='Preview local time')
                end=h.get_by_label('Quiet ends')
                def form():return h.evaluate("e=>new FormData(e.closest('form')).get('quiet')")
                expect(status).to_have_text('Quiet at this local time.')
                assert loads(form())=={'start':'22:00','end':'07:00','overnight':True}
                if mode=='key':
                    preview.focus();preview.press('Home')
                    expect(preview).to_have_attribute('aria-valuetext','00:00')
                    expect(status).to_have_text('Quiet at this local time.')
                elif mode=='touch':
                    preview.scroll_into_view_if_needed()
                    box=preview.bounding_box()
                    page.touchscreen.tap(box['x']+box['width']/2,box['y']+box['height']/2)
                    expect(status).to_have_text('Not quiet at this local time.')
                else:
                    preview.scroll_into_view_if_needed()
                    box=preview.bounding_box()
                    preview.click(position={'x':box['width']/2,'y':box['height']/2})
                    expect(status).to_have_text('Not quiet at this local time.')
                for n,text in [(419,'Quiet at this local time.'),(420,'Not quiet at this local time.'),
                               (1319,'Not quiet at this local time.'),(1320,'Quiet at this local time.')]:
                    preview.evaluate("(e,n)=>{e.value=n;e.dispatchEvent(new Event('input',{bubbles:true}));}",n)
                    expect(status).to_have_text(text)
                if width==390:h.screenshot(path='/tmp/atlas-quiet-hours-mobile.png',animations='disabled')
                page.evaluate("""window.quietChanges=[];document.addEventListener('change',e=>{
                  if(e.target.tagName==='ATLAS-QUIET-HOURS'&&e.detail)quietChanges.push(e.detail.value)
                })""")
                end.fill('22:00')
                expect(status).to_have_text('Equal times: no quiet period.')
                assert h.locator('.arc').get_attribute('d') is None
                assert loads(form())=={'start':'22:00','end':'22:00','overnight':False}
                end.fill('')
                assert form() is None
                expect(status).to_have_text('Enter both quiet-hour times.')
                assert page.evaluate('quietChanges')==[{'start':'22:00','end':'22:00','overnight':False},None]
                h.evaluate("e=>e.closest('form').reset()")
                assert loads(form())=={'start':'22:00','end':'07:00','overnight':True}
                expect(preview).to_have_attribute('aria-valuetext','23:00')
                assert h.locator('img').evaluate('i=>i.complete&&i.naturalWidth>400')
                assert h.evaluate('e=>e.scrollWidth===e.clientWidth')
                assert not errors,errors
finally:
    server.shutdown()
    server.server_close()
