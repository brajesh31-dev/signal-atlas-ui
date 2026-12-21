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
        h=page.locator('atlas-fare-zones')
        out=h.get_by_role('status')
        expect(out).to_have_text('Market to Terrace · 2 zones on this schematic.')
        page.evaluate("window.zoneChanges=[];document.addEventListener('change',e=>{if(e.target.tagName==='ATLAS-FARE-ZONES'&&e.detail)zoneChanges.push(e.detail)})")
        harbor=h.get_by_role('button',name='Harbor',exact=True)
        outer=h.get_by_role('button',name='Outer Loop',exact=True)
        def use(control):
            if mode=='key':control.focus();control.press('Space')
            elif mode=='touch':control.tap()
            else:control.click()
        if mode=='key':
            harbor.focus();harbor.press('End')
            expect(outer).to_be_focused()
        use(outer)
        expect(out).to_have_text('Outer Loop to Terrace · 2 zones on this schematic.')
        end=h.get_by_role('radio',name='End zone')
        if mode=='key':end.focus();end.press('Space')
        elif mode=='touch':end.tap()
        else:end.check()
        use(h.get_by_role('button',name='Outer Loop, start',exact=True))
        expect(out).to_have_text('Outer Loop to Outer Loop · 1 zone on this schematic.')
        use(harbor)
        expect(out).to_have_text('Outer Loop to Harbor · 4 zones on this schematic.')
        assert loads(h.evaluate("e=>new FormData(e.closest('form')).get('zones')"))=={'from':'outer','to':'harbor'}
        assert page.evaluate('zoneChanges')==[
            {'value':{'from':'outer','to':'terrace'},'previous':{'from':'market','to':'terrace'}},
            {'value':{'from':'outer','to':'outer'},'previous':{'from':'outer','to':'terrace'}},
            {'value':{'from':'outer','to':'harbor'},'previous':{'from':'outer','to':'outer'}}]
        if width==390:h.screenshot(path='/tmp/atlas-fare-zones-mobile.png',animations='disabled')
        h.evaluate("e=>e.closest('form').reset()")
        expect(out).to_have_text('Market to Terrace · 2 zones on this schematic.')
        h.evaluate("e=>e.value={from:'market',to:'missing'}")
        assert h.evaluate("e=>!new FormData(e.closest('form')).has('zones')")
        assert h.locator('img').evaluate('im=>im.naturalWidth')==780
        assert page.evaluate('document.documentElement.scrollWidth===innerWidth')
        assert not errors,errors
        print(f'{width} {mode}: inclusive forward/reverse/same zone, keyboard mapping, FormData and reset',flush=True)
        browser.close()
