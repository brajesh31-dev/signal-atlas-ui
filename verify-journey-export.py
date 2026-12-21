import json
from contextlib import closing
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from os import environ
from pathlib import Path
from threading import Thread
from playwright.sync_api import expect,sync_playwright

server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=Path('kit/journey-export').resolve()))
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
                h=page.locator('atlas-journey-export')
                h.scroll_into_view_if_needed()

                status=h.get_by_role('status')
                notes=h.get_by_role('checkbox',name='Include supplied notes')
                as_json=h.get_by_role('button',name='Download JSON')
                as_txt=h.get_by_role('button',name='Download text')
                def use(control):
                    if mode=='touch':control.tap()
                    elif mode=='keyboard':control.focus();control.press('Space')
                    else:control.click()
                expect(status).to_have_text('Files are made on this device. Nothing is sent.')
                expect(notes).not_to_be_checked()
                with page.expect_download() as d:
                    use(as_json)
                assert d.value.suggested_filename=='signal-atlas-journey.json'
                data=json.loads(Path(d.value.path()).read_text())
                assert data=={'schema':'signal-atlas/journey-1','origin':'North Market','destination':'Harbor Gate','legs':[
                    {'route':'Crosstown Line','from':'North Market','to':'Pier Hall'},
                    {'route':'Waterfront Line','from':'Pier Hall','to':'Harbor Gate'}]}
                expect(status).to_have_text('JSON download requested. Nothing was sent.')
                use(notes)
                with page.expect_download() as d:
                    use(as_txt)
                assert d.value.suggested_filename=='signal-atlas-journey.txt'
                assert Path(d.value.path()).read_text()=='Journey: North Market → Harbor Gate\nCrosstown Line: North Market → Pier Hall\nWaterfront Line: Pier Hall → Harbor Gate\n\nNotes:\n• Use the sheltered passage at Pier Hall.\n'
                expect(status).to_have_text('Text download requested. Nothing was sent.')
                if width==390 and environ.get('ATLAS_PROOF'):
                    h.evaluate("e=>e.scrollIntoView()");page.screenshot(path='/tmp/atlas58-proof.png',animations='disabled',timeout=15000)
                h.evaluate("e=>e.journey={origin:'Pier <2>',destination:'Harbor & Hall',legs:[{from:'Pier'}]}")
                expect(notes).not_to_be_checked();expect(notes).to_be_disabled()
                expect(h.locator('.route')).to_have_text('Pier <2> → Harbor & Hall')
                expect(h.get_by_role('listitem')).to_have_count(0)
                h.evaluate("e=>e.journey={origin:'Only'}")
                expect(as_json).to_be_disabled();expect(as_txt).to_be_disabled()
                assert h.locator('img').evaluate('e=>e.decode().then(()=>e.naturalWidth)')==780
                assert h.evaluate('e=>e.scrollWidth<=e.clientWidth')
                assert not errors,errors
                print(f'PASS {width} {mode}')
finally:
    server.shutdown()
    server.server_close()
