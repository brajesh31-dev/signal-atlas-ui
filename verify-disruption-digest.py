from contextlib import closing
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from os import environ
from pathlib import Path
from threading import Thread
from playwright.sync_api import expect,sync_playwright

server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=Path('kit/disruption-digest').resolve()))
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
                h=page.locator('atlas-disruption-digest')
                h.scroll_into_view_if_needed()
                status=h.get_by_role('status')
                line=h.get_by_role('combobox',name='Show updates for line')
                entries=h.get_by_role('list',name='Confirmed incident updates').get_by_role('button')
                def use(control):
                    if mode=='touch':control.tap()
                    elif mode=='keyboard':
                        control.focus();control.press('Enter')
                    else:control.click()
                expect(entries).to_have_count(3)
                expect(entries.first).to_have_attribute('aria-pressed','true')
                expect(entries.first.locator('time')).to_have_attribute('datetime','2026-12-10T09:50:00Z')
                expect(status).to_contain_text('Harbor Gate has reopened')
                use(entries.nth(1))
                expect(entries.nth(1)).to_have_attribute('aria-pressed','true')
                expect(status).to_contain_text('North Market entrance')
                if mode=='keyboard':expect(entries.nth(1)).to_be_focused()
                if width==390:h.screenshot(path='/tmp/atlas-disruption-digest-mobile.png',animations='disabled')
                line.select_option('crosstown')
                expect(entries).to_have_count(0)
                expect(status).to_contain_text('Current service status is not supplied.')
                line.select_option('waterfront')
                expect(entries.first).to_have_attribute('aria-pressed','true')
                h.evaluate("""e=>{e.digest={lines:[{id:'waterfront',label:'Waterfront Line'}],updates:[
                  {id:'bad',line:'waterfront',status:'restored',confirmed:true,time:'2026-02-30T01:00:00Z',message:'Impossible date'},
                  {id:'external',line:'other',status:'restored',confirmed:true,time:'2026-02-20T01:00:00Z',message:'Another line'}
                ]};}""")
                expect(entries).to_have_count(0)
                h.locator('img').evaluate('e=>e.decode()')
                assert h.locator('img').evaluate('e=>e.naturalWidth')>400
                assert h.evaluate('e=>e.scrollWidth<=e.clientWidth+1')
                assert not errors,errors
                print(f'PASS: {width}px {mode}, chronological order, confirmed-only filter and empty distinction')
finally:
    server.shutdown();server.server_close()
