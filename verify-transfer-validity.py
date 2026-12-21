from contextlib import closing
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from os import environ
from pathlib import Path
from threading import Thread
from playwright.sync_api import expect, sync_playwright

server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,
    directory=Path('kit/transfer-validity').resolve()))
Thread(target=server.serve_forever,daemon=True).start()
try:
    with sync_playwright() as pw:
        for width,mode in [(320,'key'),(390,'touch'),(820,'mouse'),(1280,'mouse')]:
            with closing(pw.chromium.launch(executable_path=environ.get('CHROMIUM'),
                args=['--no-sandbox','--no-zygote','--single-process','--disable-dev-shm-usage'])) as browser:
                page=browser.new_page(viewport={'width':width,'height':890},is_mobile=mode=='touch',
                    has_touch=mode=='touch',reduced_motion='reduce' if mode=='key' else 'no-preference')
                page.set_default_timeout(6000)
                errors=[]
                page.on('pageerror',lambda error:errors.append(str(error)))
                url=(f'http://127.0.0.1:{server.server_port}/' if width==1280 else
                    Path('Signal-Atlas-Metro-Interactive.html').resolve().as_uri())
                page.goto(url)
                h=page.locator('atlas-transfer-validity')
                status=h.get_by_role('status')
                slider=h.get_by_role('slider',name='Move check time')
                reset=h.get_by_role('button',name='Reset to reference')
                expect(status).to_contain_text('Transfer valid')
                expect(status).to_contain_text('00:15:00 remaining')
                expect(h.locator('.start')).to_contain_text('12 Jan 2027')
                expect(h.locator('.end')).to_contain_text('13 Jan 2027')
                if mode=='key':
                    slider.focus()
                    slider.press('Home')
                    expect(status).to_contain_text('Not yet valid')
                    slider.press('End')
                    expect(status).to_contain_text('Transfer expired')
                    assert h.locator('.clock').evaluate('e=>getComputedStyle(e).animationName')=='none'
                    reset.press('Space')
                else:
                    slider.scroll_into_view_if_needed()
                    rect=slider.bounding_box()
                    if mode=='touch':
                        page.touchscreen.tap(rect['x']+rect['width']-9,rect['y']+rect['height']/2)
                        expect(status).to_contain_text('Transfer expired')
                        reset.tap()
                    else:
                        slider.click(position={'x':rect['width']-9,'y':rect['height']/2})
                        expect(status).to_contain_text('Transfer expired')
                        reset.click()
                expect(status).to_contain_text('00:15:00 remaining')
                def position(value):
                    slider.evaluate(
                        "(el,n)=>{el.value=n;el.dispatchEvent(new Event('input',{bubbles:true}));}",value)
                for offset,phrase in [(-901,'00:00:01 until start'),(-900,'00:30:00 remaining'),
                    (899,'00:00:01 remaining'),(900,'00:00:00 since expiry')]:
                    position(offset)
                    expect(status).to_contain_text(phrase)
                if width==390:h.screenshot(path='/tmp/atlas-transfer-validity-mobile.png',animations='disabled')
                h.evaluate("el=>el.window={startsAt:5000,expiresAt:4000,referenceAt:0}")
                expect(status).to_have_text('No valid transfer window supplied.')
                expect(slider).to_be_hidden()
                assert h.locator('img').evaluate('i=>i.complete&&i.naturalWidth>400')
                assert h.evaluate('e=>e.scrollWidth===e.clientWidth')
                assert not errors,errors
finally:
    server.shutdown()
    server.server_close()
