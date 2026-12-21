from contextlib import closing
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from os import environ
from pathlib import Path
import re
from threading import Thread
from playwright.sync_api import expect,sync_playwright

server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=Path('kit/local-resource-sheet').resolve()))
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
                h=page.locator('atlas-local-resource-sheet')
                h.scroll_into_view_if_needed()
                def use(control):
                    if mode=='touch':control.tap()
                    elif mode=='keyboard':
                        control.focus();control.press('Enter')
                    else:control.click()
                summaries=h.locator('summary')
                expect(summaries).to_have_count(3)
                expect(h.get_by_text('4 resources supplied')).to_be_visible()
                use(summaries.nth(0))
                focus_link=h.get_by_role('link',name='Find a station entrance Example entrance finder')
                expect(focus_link).to_have_attribute('href','https://brajesh31-dev.github.io/signal-atlas-ui/#location-finder')
                use(summaries.nth(1))
                expect(focus_link).not_to_be_visible()
                expect(h.get_by_role('link',name='Check lift status Example lift panel')).to_be_visible()
                if width==390:h.screenshot(path='/tmp/atlas-local-resource-mobile.png',animations='disabled')
                h.evaluate("""e=>{
                  let n=document.createElement('p');n.id='resource-test';n.textContent='Local resource marker';document.body.append(n);
                  e.resources=[
                    {id:'ok',category:'access',label:'Local <guide>',href:'#resource-test'},
                    {id:'bad',category:'access',label:'Untrusted URI',href:'data:text/plain,No'},
                    {id:'dup',category:'not-a-category',label:'Unknown',href:'#resource-test'},
                    {id:'ok',category:'access',label:'Duplicate',href:'#resource-test'}
                  ];
                }""")
                expect(summaries).to_have_count(1)
                link=h.get_by_role('link',name='Local <guide>')
                expect(link).to_be_visible()
                expect(h.get_by_text('1 resource supplied')).to_be_visible()
                use(link)
                expect(page).to_have_url(re.compile(r'#resource-test$'))
                h.evaluate('e=>e.resources=[]')
                expect(h.get_by_text('No resource links supplied.')).to_be_visible()
                h.locator('img').evaluate('e=>e.decode()')
                assert h.locator('img').evaluate('e=>e.naturalWidth')>400
                assert h.evaluate('e=>e.scrollWidth<=e.clientWidth+1')
                assert not errors,errors
                print(f'PASS: {width}px {mode}, native disclosure, vetted href, live fragment and empty state')
finally:
    server.shutdown();server.server_close()
