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
        h=page.locator('atlas-pickup-window')
        date=h.get_by_label('Station-local date')
        expect(date).to_have_value('2026-12-21')
        first=h.get_by_role('button',name='09:00–09:30 Window A Full')
        second=h.get_by_role('button',name='10:00–10:30 Window A Available')
        expect(first).to_be_disabled()
        expect(h.get_by_role('button',name='16:00–16:30 Window B Unconfirmed')).to_be_disabled()
        assert h.get_by_role('button').first.inner_text().startswith('09:00')
        page.evaluate("window.pickupChanges=[];document.addEventListener('change',e=>{if(e.target.tagName==='ATLAS-PICKUP-WINDOW'&&e.detail)pickupChanges.push(e.detail)})")
        def use(control):
            if mode=='key':control.focus();control.press('Space')
            elif mode=='touch':control.tap()
            else:control.click()
        use(second)
        expect(second).to_have_attribute('aria-pressed','true')
        assert h.evaluate("e=>new FormData(e.closest('form')).get('pickup-window')")=='mon-1000'
        date.select_option('2026-12-22')
        assert h.evaluate("e=>!new FormData(e.closest('form')).has('pickup-window')")
        expect(h.get_by_role('button',name='09:30–10:00 Window A Closed')).to_be_disabled()
        late=h.get_by_role('button',name='17:30–18:00 Window B Available')
        use(late)
        expect(h.get_by_text('17:30–18:00, Window B. Selected only; no booking made.')).to_be_visible()
        assert page.evaluate('pickupChanges')==[
            {'value':'mon-1000','previous':'','date':'2026-12-21'},
            {'value':'','previous':'mon-1000','date':'2026-12-22'},
            {'value':'tue-1730','previous':'','date':'2026-12-22'}]
        if width==390:h.screenshot(path='/tmp/atlas-pickup-mobile.png',animations='disabled')
        h.evaluate("e=>{e.setAttribute('default-value','tue-1730');e.closest('form').reset()}")
        expect(date).to_have_value('2026-12-22')
        assert h.evaluate("e=>new FormData(e.closest('form')).get('pickup-window')")=='tue-1730'
        assert page.evaluate('pickupChanges.length')==3
        h.evaluate("e=>{e.windows=[{id:'bad',date:'2026-02-30',opens:300,closes:600,status:'open'}]}")
        expect(h.get_by_text('No times listed for this date.')).to_be_visible()
        assert h.locator('img').evaluate('im=>im.naturalWidth')==780
        assert page.evaluate('document.documentElement.scrollWidth===innerWidth')
        assert not errors,errors
        print(f'{width} {mode}: ordered local days, unavailable windows, FormData, change detail and reset',flush=True)
        browser.close()
