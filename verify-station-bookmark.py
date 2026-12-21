from contextlib import closing
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from os import environ
from pathlib import Path
from threading import Thread
from playwright.sync_api import expect, sync_playwright

server=ThreadingHTTPServer(('127.0.0.1', 0),partial(SimpleHTTPRequestHandler,directory=Path('kit/station-bookmark').resolve()))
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
                h=page.locator('atlas-station-bookmark')
                h.scroll_into_view_if_needed()
                status=h.get_by_role('status')
                select=h.get_by_role('combobox',name='Station to save')
                save=h.get_by_role('button',name='Save station')
                def use(button):
                    if mode=='touch':button.tap()
                    elif mode=='keyboard':
                        button.focus();button.press('Space')
                    else:button.click()
                expect(save).to_be_disabled()
                expect(h.get_by_text('1 / 3 filed')).to_be_visible()
                page.evaluate("""window.picks=[];window.edits=[];
                   document.addEventListener('atlas-bookmark-change',e=>edits.push(e.detail.ids));
                   document.addEventListener('atlas-station-select',e=>picks.push(e.detail));""")
                select.select_option('north-market');use(save)
                expect(status).to_have_text('North Market saved.')
                expect(h.get_by_text('2 / 3 filed')).to_be_visible()
                expect(h.get_by_role('option',name='North Market')).to_have_count(0)
                use(h.get_by_role('button',name='Open North Market'))
                expect(status).to_have_text('North Market selected.')
                assert page.evaluate('picks')==[{'id':'north-market','label':'North Market'}]
                assert page.evaluate('edits')==[['harbor','north-market']]
                select.select_option('guild-square');use(save)
                expect(select).to_be_disabled()
                expect(h.get_by_role('button',name='Open Guild Square')).to_be_focused()
                use(h.get_by_role('button',name='Remove North Market'))
                expect(status).to_have_text('North Market removed.')
                expect(h.get_by_role('button',name='Remove Guild Square')).to_be_focused()
                expect(select).to_be_enabled()
                assert page.evaluate('edits')[-2:]==[['harbor','north-market','guild-square'],['harbor','guild-square']]
                h.evaluate("""e=>{e.bookmarks=['invalid','guild-square','guild-square','pavilion','north-market','harbor'];
                  const b=e.bookmarks;b.length=0;}""")
                assert h.evaluate('e=>e.bookmarks')==['guild-square','pavilion','north-market']
                assert len(page.evaluate('edits'))==3
                h.locator('img').evaluate('e=>e.decode()')
                assert h.locator('img').evaluate('e=>e.naturalWidth')>400
                assert h.evaluate('e=>e.scrollWidth<=e.clientWidth+1')
                if width==390:h.screenshot(path='/tmp/atlas-station-bookmark-mobile.png',animations='disabled')
                assert not errors,errors
                print(f'PASS: {width}px {mode}, station shortcut add/select/remove, focus and WebP')
finally:
    server.shutdown();server.server_close()
