from json import loads
from os import environ
from pathlib import Path
from playwright.sync_api import expect, sync_playwright

with sync_playwright() as pw:
    for width, mode in [(320,'key'),(390,'touch'),(820,'mouse'),(1280,'mouse')]:
        browser=pw.chromium.launch(executable_path=environ.get('CHROMIUM'),
            args=['--no-sandbox','--no-zygote','--single-process','--disable-dev-shm-usage'])
        page=browser.new_page(viewport={'width':width,'height':900},has_touch=mode=='touch',
            is_mobile=mode=='touch',reduced_motion='reduce' if mode=='key' else 'no-preference')
        errors=[]
        page.on('pageerror',lambda error:errors.append(str(error)))
        page.goto(Path('Signal-Atlas-Metro-Interactive.html').resolve().as_uri())
        h=page.locator('atlas-ticket-quantity')
        out=h.get_by_role('status')
        expect(out).to_have_text('1 of 6 tickets selected')
        page.evaluate("window.ticketChanges=[];document.addEventListener('change',e=>{if(e.target.tagName==='ATLAS-TICKET-QUANTITY'&&e.detail)ticketChanges.push(e.detail)})")
        def button(name):return h.get_by_role('button',name=name,exact=True)
        def use(control):
            if mode=='key':control.focus();control.press('Space')
            elif mode=='touch':control.tap()
            else:control.click()
        expect(button('Remove Youth')).to_be_disabled()
        for _ in range(3):use(button('Add Youth'))
        expect(button('Add Youth')).to_be_disabled()
        expect(button('Add Adult')).to_be_enabled()
        for _ in range(2):use(button('Add Concession'))
        expect(out).to_have_text('6 of 6 tickets selected · limit reached')
        expect(button('Add Adult')).to_be_disabled()
        assert loads(h.evaluate("e=>new FormData(e.closest('form')).get('tickets')"))=={'adult':1,'youth':3,'concession':2}
        use(button('Remove Concession'))
        expect(button('Add Adult')).to_be_enabled()
        assert page.evaluate('ticketChanges.map(e=>e.total)')==[2,3,4,5,6,5]
        if width==390:h.screenshot(path='/tmp/atlas-ticket-quantity-mobile.png',animations='disabled')
        h.evaluate('e=>e.capacity=2')
        assert h.evaluate('e=>e.value')=={'adult':1,'youth':1,'concession':0}
        h.evaluate("e=>e.closest('form').reset()")
        expect(out).to_have_text('1 of 2 tickets selected')
        assert page.evaluate('ticketChanges.length')==6
        use(button('Remove Adult'))
        assert h.evaluate("e=>!new FormData(e.closest('form')).has('tickets')")
        assert h.locator('img').evaluate('im=>im.naturalWidth')==780
        assert page.evaluate('document.documentElement.scrollWidth===innerWidth')
        assert not errors,errors
        print(f'{width} {mode}: category/party caps, exact events, deterministic clamping, FormData and reset',flush=True)
        browser.close()
