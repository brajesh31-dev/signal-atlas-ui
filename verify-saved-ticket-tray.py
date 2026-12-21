from contextlib import closing
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from os import environ
from pathlib import Path
from threading import Thread
from playwright.sync_api import expect, sync_playwright

server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,
    directory=Path('kit/saved-ticket-tray').resolve()))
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
                h=page.locator('atlas-saved-ticket-tray')
                status=h.get_by_role('status')
                detail=h.locator('h3')
                order=h.get_by_label('Sort by')
                filter_by=h.get_by_label('Ticket status')
                def initial():
                    return h.locator('.stub input').evaluate_all('els=>els.map(e=>e.value)')
                expect(status).to_have_text('3 tickets shown')
                assert initial()==['cc-112','bc-310','ar-886']
                page.evaluate("""window.trayEvents=[];document.addEventListener('change',e=>{
                  if(e.target.tagName==='ATLAS-SAVED-TICKET-TRAY'&&e.detail)trayEvents.push(e.detail.value)
                })""")
                harbor=h.get_by_role('radio',name='Harbor Line')
                if mode=='key':
                    harbor.focus()
                    harbor.press('Space')
                    assert h.locator('.inspection').evaluate('e=>getComputedStyle(e).animationName')=='none'
                elif mode=='touch':harbor.tap()
                else:harbor.click()
                expect(detail).to_have_text('Harbor Line')
                expect(h.locator('.depart')).to_contain_text('09:20 UTC')
                order.select_option('name')
                assert initial()==['bc-310','cc-112','ar-886']
                expect(harbor).to_be_checked()
                if width==390:h.screenshot(path='/tmp/atlas-saved-ticket-tray-mobile.png',animations='disabled')
                filter_by.select_option('used')
                expect(status).to_have_text('1 ticket shown')
                assert initial()==['bc-310']
                expect(detail).to_have_text('Choose a ticket stub')
                assert page.evaluate('trayEvents')==['ar-886','']
                assert h.evaluate('element=>element.value')==''
                h.evaluate("e=>e.tickets=[{id:'bad',route:'T',status:'upcoming',departsAt:0.5}]")
                expect(status).to_have_text('0 tickets shown')
                expect(detail).to_have_text('No tickets supplied')
                assert h.locator('img').evaluate('i=>i.complete&&i.naturalWidth>400')
                assert h.evaluate('e=>e.scrollWidth===e.clientWidth')
                assert not errors,errors
finally:
    server.shutdown()
    server.server_close()
