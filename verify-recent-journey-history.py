from contextlib import closing
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from os import environ
from pathlib import Path
from threading import Thread
from playwright.sync_api import expect, sync_playwright

server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=Path('kit/recent-journey-history').resolve()))
Thread(target=server.serve_forever,daemon=True).start()
try:
    with sync_playwright() as pw:
        for width,mode in [(320,'keyboard'),(390,'touch'),(820,'mouse'),(1280,'mouse')]:
            with closing(pw.chromium.launch(executable_path=environ.get('CHROMIUM'),
                args=['--no-sandbox','--no-zygote','--single-process','--disable-dev-shm-usage'])) as browser:
                page=browser.new_page(viewport={'width':width,'height':890},is_mobile=mode=='touch',
                    has_touch=mode=='touch',reduced_motion='reduce' if mode=='keyboard' else 'no-preference')
                page.set_default_timeout(6000)
                errors=[]
                page.on('pageerror',lambda error:errors.append(str(error)))
                page.goto(f'http://127.0.0.1:{server.server_port}/' if width==1280 else
                    Path('Signal-Atlas-Metro-Interactive.html').resolve().as_uri())
                h=page.locator('atlas-recent-journey-history')
                h.scroll_into_view_if_needed()
                search=h.get_by_role('searchbox')
                entries=h.get_by_role('list',name='Journey records').get_by_role('button')
                reuse=h.get_by_role('button',name='Use route in new draft')
                def use(button):
                    if mode=='touch':button.tap()
                    elif mode=='keyboard':
                        button.focus();button.press('Enter')
                    else:button.click()
                expect(entries).to_have_count(3)
                assert (entries.first.inner_text()).startswith('North Market → Civic Pavilion')
                expect(reuse).to_have_count(0)
                search.fill('Harbor waterfront')
                expect(entries).to_have_count(2)
                use(entries.first)
                expect(entries.first).to_have_attribute('aria-pressed','true')
                expect(reuse).to_be_visible()
                page.evaluate("window.drafts=[];document.addEventListener('atlas-journey-reuse',e=>drafts.push(e.detail));")
                use(reuse)
                assert page.evaluate('drafts')==[{'sourceId':'j-01','from':{'id':'harbor','label':'Harbor Gate'},
                    'to':{'id':'market','label':'North Market'},'line':'Waterfront'}]
                expect(h.get_by_role('status')).to_have_text('Journey draft requested. Nothing booked.')
                if width==390:h.screenshot(path='/tmp/atlas-recent-journey-history-mobile.png',animations='disabled')
                search.fill('Guild')
                expect(entries).to_have_count(1)
                expect(reuse).to_have_count(0)
                search.fill('Not a station')
                expect(h.get_by_text('No journeys match this search.')).to_be_visible()
                search.fill('')
                expect(entries).to_have_count(3)
                expect(reuse).to_have_count(0)
                h.evaluate("""e=>{e.journeys=[{id:'invalid',from:{id:'a',label:'A'},to:{id:'b',label:'B'},departed:'2026-02-30T01:00:00Z'}]}""")
                expect(entries).to_have_count(0)
                expect(h.get_by_text('No recent journeys supplied.')).to_be_visible()
                h.locator('img').evaluate('e=>e.decode()')
                assert h.locator('img').evaluate('e=>e.naturalWidth')>400
                assert h.evaluate('e=>e.scrollWidth<=e.clientWidth+1')
                assert not errors,errors
                print(f'PASS: {width}px {mode}, station filtering, route reuse, no stale draft and WebP')
finally:
    server.shutdown();server.server_close()
