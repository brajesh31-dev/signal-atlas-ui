from contextlib import closing
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from os import environ
from pathlib import Path
from threading import Thread
from playwright.sync_api import expect,sync_playwright

server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=Path('kit/lost-item-report').resolve()))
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
                h=page.locator('atlas-lost-item-report')
                h.scroll_into_view_if_needed()
                item=h.get_by_label('Item type');place=h.get_by_label('Last seen at')
                date=h.get_by_label('Last seen date');description=h.get_by_label('Brief description')
                review=h.get_by_role('button',name='Review report')
                header=h.get_by_role('heading',name='Review your draft',include_hidden=True)
                def use(button):
                    if mode=='touch':button.tap()
                    elif mode=='keyboard':
                        button.focus();button.press('Enter')
                    else:button.click()
                page.evaluate("window.reports=[];document.addEventListener('atlas-lost-item-draft',e=>reports.push(e.detail));")
                use(review)
                expect(header).not_to_be_visible()
                item.select_option('bag');place.select_option('harbor');date.fill('2026-12-03');h.get_by_label('Vehicle or route (optional)').fill('Blue Line');description.fill('   ')
                use(review)
                expect(header).not_to_be_visible()
                description.fill('  Blue bag with <white> label.  ')
                use(review)
                expect(header).to_be_focused()
                expect(h.get_by_text('Blue bag with <white> label.',exact=True)).to_be_visible()
                assert page.evaluate('reports')==[]
                if width==390:h.screenshot(path='/tmp/atlas-lost-item-report-mobile.png',animations='disabled')
                use(h.get_by_role('button',name='Back to edit'))
                expect(review).to_be_focused()
                assert h.evaluate('e=>e.draft.description')=='Blue bag with <white> label.'
                use(review);use(h.get_by_role('button',name='Use this draft'))
                expect(h.get_by_role('status')).to_have_text('Draft ready. No report sent.')
                assert page.evaluate('reports')==[{'category':'bag','station':'harbor','date':'2026-12-03',
                    'vehicle':'Blue Line','description':'Blue bag with <white> label.'}]
                expect(review).to_be_focused()
                use(h.get_by_role('button',name='Clear draft'))
                expect(h.get_by_role('status')).to_have_text('Draft cleared.')
                assert h.evaluate('e=>e.draft')=={'category':'','station':'','date':'','vehicle':'','description':''}
                h.locator('img').evaluate('e=>e.decode()')
                assert h.locator('img').evaluate('e=>e.naturalWidth')>400
                assert h.evaluate('e=>e.scrollWidth<=e.clientWidth+1')
                assert not errors,errors
                print(f'PASS: {width}px {mode}, valid review, edit, exact handoff, clear and WebP')
finally:
    server.shutdown();server.server_close()
