from contextlib import closing
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from os import environ
from pathlib import Path
from threading import Thread
from playwright.sync_api import expect,sync_playwright

server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=Path('kit/track-work-calendar').resolve()))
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
                h=page.locator('atlas-track-work-calendar')
                h.scroll_into_view_if_needed()

                status=h.locator('.notice')
                month=h.locator('.month')
                prev=h.get_by_role('button',name='Previous month')
                next_month=h.get_by_role('button',name='Next month')
                rows=h.get_by_role('list',name='Reported works').get_by_role('listitem')
                def use(control):
                    if mode=='touch':control.tap()
                    elif mode=='keyboard':control.focus();control.press('Space')
                    else:control.click()
                expect(month).to_have_text('December 2026')
                expect(prev).to_be_disabled()
                expect(h.get_by_role('button',name='28 Dec 2026',exact=True)).to_be_disabled()
                expect(status).to_have_text('30 Dec 2026 · 1 reported work entry')
                expect(rows.first).to_contain_text('Harbor platform works')
                use(next_month);expect(month).to_have_text('January 2027')
                expect(next_month).to_be_disabled()
                first=h.get_by_role('button',name='1 Jan 2027, reported works',exact=True)
                if mode=='keyboard':expect(first).to_be_focused()
                jan2=h.get_by_role('button',name='2 Jan 2027, reported works',exact=True)
                use(jan2);expect(jan2).to_have_attribute('aria-pressed','true')
                expect(status).to_have_text('2 Jan 2027 · 2 reported work entries')
                expect(rows).to_have_count(2)
                if width==390 and environ.get('ATLAS_PROOF'):
                    h.evaluate("e=>e.scrollIntoView()");page.screenshot(path='/tmp/atlas55-proof.png',animations='disabled',timeout=15000)
                use(h.get_by_role('button',name='4 Jan 2027',exact=True))
                expect(status).to_have_text('4 Jan 2027: no work listed for this date.')
                expect(rows).to_have_count(0)
                expect(h.get_by_role('button',name='9 Jan 2027',exact=True)).to_be_disabled()
                use(prev);expect(month).to_have_text('December 2026')
                expect(status).to_have_text('29 Dec 2026: no work listed for this date.')
                h.evaluate("e=>e.schedule={from:'2026-02-31',to:'2026-03-10'}")
                expect(status).to_have_text('No reported date range.')
                expect(prev).to_be_disabled();expect(next_month).to_be_disabled()
                assert h.locator('img').evaluate('e=>e.decode().then(()=>e.naturalWidth)')==780
                assert h.evaluate('e=>e.scrollWidth<=e.clientWidth')
                assert not errors,errors
                print(f'PASS {width} {mode}')
finally:
    server.shutdown()
    server.server_close()
