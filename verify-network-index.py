from contextlib import closing
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from os import environ
from pathlib import Path
from threading import Thread
from playwright.sync_api import expect,sync_playwright

server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=Path('kit/network-index').resolve()))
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
                h=page.locator('atlas-network-index')
                h.scroll_into_view_if_needed()

                status=h.get_by_role('status')
                lookup=h.get_by_role('searchbox',name='Find a route or stop')
                letters=h.get_by_role('group',name='Filter by initial')
                c=letters.get_by_role('button',name='C',exact=True)
                all_=letters.get_by_role('button',name='All')
                crosstown=h.get_by_role('button',name='Crosstown Line',exact=False)
                back=h.get_by_role('button',name='Back to index')
                def use(control):
                    if mode=='touch':control.tap()
                    elif mode=='keyboard':control.focus();control.press('Space')
                    else:control.click()
                expect(status).to_have_text('4 routes shown.')
                use(c);expect(status).to_have_text('2 routes shown.')
                lookup.fill('etang');expect(status).to_have_text('1 route shown.')
                expect(crosstown).to_be_visible()
                use(crosstown)
                heading=h.get_by_role('heading',name='Crosstown Line',exact=True)
                expect(heading).to_be_focused()
                expect(h.get_by_role('list',name='Listed stops').get_by_role('listitem').last).to_have_text('Étang Road')
                if width==390 and environ.get('ATLAS_PROOF'):
                    h.evaluate("e=>e.scrollIntoView()");page.screenshot(path='/tmp/atlas59-proof.png',animations='disabled',timeout=15000)
                use(back);expect(crosstown).to_be_focused()
                expect(c).to_have_attribute('aria-pressed','true');expect(lookup).to_have_value('etang')
                lookup.fill('Pier Hall');expect(status).to_have_text('No matching routes.')
                use(all_);expect(status).to_have_text('2 routes shown.')
                use(h.get_by_role('button',name='Airport Link',exact=False))
                h.evaluate("e=>e.network=[{id:'different',label:'Different'}]")
                expect(lookup).to_be_visible();expect(status).to_have_text('No matching routes.')
                lookup.fill('');expect(status).to_have_text('1 route shown.')
                assert h.locator('img').evaluate('e=>e.decode().then(()=>e.naturalWidth)')==780
                assert h.evaluate('e=>e.scrollWidth<=e.clientWidth')
                assert not errors,errors
                print(f'PASS {width} {mode}')
finally:
    server.shutdown()
    server.server_close()
