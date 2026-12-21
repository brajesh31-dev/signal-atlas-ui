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
        h=page.locator('atlas-locker-bay')
        small=h.get_by_role('button',name='Locker A1, Small, Available')
        med=h.get_by_role('button',name='Locker B2, Medium, Available')
        large=h.get_by_role('button',name='Locker A3, Large, Available')
        expect(h.get_by_role('button',name='Locker A2, Medium, Occupied')).to_be_disabled()
        expect(h.get_by_role('button',name='Locker B1, Small, Not confirmed')).to_be_disabled()
        expect(h.get_by_role('button',name='Locker B3, Large, Out of service')).to_be_disabled()
        page.evaluate("window.lockerChanges=[];document.addEventListener('change',e=>{if(e.target.tagName==='ATLAS-LOCKER-BAY'&&e.detail)lockerChanges.push(e.detail)})")
        def use(control):
            if mode=='key':control.focus();control.press('Space')
            elif mode=='touch':control.tap()
            else:control.click()
        if mode=='key':
            small.focus();small.press('ArrowRight');expect(large).to_be_focused()
        use(med);expect(med).to_have_attribute('aria-pressed','true')
        assert h.evaluate("e=>new FormData(e.closest('form')).get('locker')")=='B2'
        size=h.get_by_role('radio',name='Large')
        if mode=='key':size.focus();size.press('Space')
        elif mode=='touch':size.tap()
        else:size.check()
        expect(h.get_by_role('button',name='Locker B2, Medium, Too small')).to_be_disabled()
        assert h.evaluate("e=>!new FormData(e.closest('form')).has('locker')")
        use(large);expect(large).to_have_attribute('aria-pressed','true')
        expect(h.get_by_text('Locker A3 selected. No rental made.')).to_be_visible()
        if width==390:h.screenshot(path='/tmp/atlas-locker-mobile.png',animations='disabled')
        use(large);expect(large).to_have_attribute('aria-pressed','false')
        assert page.evaluate('lockerChanges')==[
          {'value':'B2','previous':'','minimumSize':'small'},
          {'value':'','previous':'B2','minimumSize':'large'},
          {'value':'A3','previous':'','minimumSize':'large'},
          {'value':'','previous':'A3','minimumSize':'large'}]
        h.evaluate("e=>e.closest('form').reset()")
        expect(h.get_by_role('radio',name='Small')).to_be_checked()
        assert page.evaluate('document.documentElement.scrollWidth===innerWidth')
        assert h.locator('img').evaluate('im=>im.naturalWidth')==780
        assert not errors,errors
        print(f'{width} {mode}: size floor, disabled skipping, open/reverse, FormData and reset',flush=True)
        browser.close()
