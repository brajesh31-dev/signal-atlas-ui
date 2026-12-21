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
        h=page.locator('atlas-bike-space-picker')
        select=h.get_by_label('What are you bringing?')
        wall=h.get_by_role('button',name='Wall rail Fits · available')
        expect(h.get_by_role('button',name='Spare floor slot Fit unconfirmed')).to_be_disabled()
        expect(h.get_by_role('button',name='Return bay Occupied')).to_be_disabled()
        page.evaluate("window.bikeChanges=[];document.addEventListener('change',e=>{if(e.target.tagName==='ATLAS-BIKE-SPACE-PICKER'&&e.detail)bikeChanges.push(e.detail)})")
        if mode=='key':
            wall.focus();wall.press('Enter')
        elif mode=='touch':
            wall.tap()
        else:
            wall.click()
        expect(wall).to_have_attribute('aria-pressed','true')
        assert h.evaluate("e=>new FormData(e.closest('form')).get('bike-space')")=='wall'
        select.select_option('cargo')
        expect(h.get_by_role('button',name='Wall rail Does not fit')).to_be_disabled()
        assert h.evaluate("e=>!new FormData(e.closest('form')).has('bike-space')")
        long=h.get_by_role('button',name='Long floor bay Fits · available')
        if mode=='key':long.focus();long.press('Space')
        elif mode=='touch':long.tap()
        else:long.click()
        expect(h.get_by_text('Long floor bay selected. No booking made.')).to_be_visible()
        assert page.evaluate('bikeChanges')==[
            {'value':'wall','previous':'','bikeType':'standard'},
            {'value':'','previous':'wall','bikeType':'cargo'},
            {'value':'long','previous':'','bikeType':'cargo'},
        ]
        h.evaluate("e=>e.closest('form').reset()")
        expect(select).to_have_value('standard')
        expect(h.get_by_text('Choose an available space that fits.')).to_be_visible()
        assert h.evaluate("e=>e.shadowRoot.querySelector('img').naturalWidth")>=760
        assert page.evaluate('document.documentElement.scrollWidth===innerWidth')
        assert not errors,errors
        if width==390:h.screenshot(path='/tmp/atlas-bike-mobile.png',animations='disabled')
        print(f'{width} {mode}: occupied/unknown distinct, physical fit, invalidation, form and reset',flush=True)
        browser.close()
