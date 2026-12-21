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
        h=page.locator('atlas-station-amenities')
        count=h.get_by_role('status')
        room=h.locator('summary').filter(has_text='Quiet waiting room')
        scheduled=h.get_by_role('checkbox',name='Scheduled open')
        step=h.get_by_role('checkbox',name='Step-free route')
        def use(control):
            if mode=='key':
                control.focus()
                control.press('Space')
            elif mode=='touch':
                control.tap()
            else:
                control.click()
        expect(count).to_have_text('5 of 5 amenities shown')
        expect(h.get_by_text('Availability unconfirmed')).to_be_visible()
        expect(h.get_by_text('Reported unavailable')).to_be_visible()
        use(room)
        expect(h.get_by_text('Listed hours: 20:00–02:00 next day')).to_be_visible()
        use(scheduled)
        expect(count).to_have_text('2 of 5 amenities shown')
        expect(h.get_by_text('Listed hours: 20:00–02:00 next day')).to_be_visible()
        use(step)
        expect(count).to_have_text('1 of 5 amenities shown')
        expect(h.get_by_text('Drinking water')).to_be_visible()
        expect(room).to_have_count(0)
        use(step)
        expect(h.get_by_text('Listed hours: 20:00–02:00 next day')).to_be_visible()
        h.evaluate('e=>e.minute=119')
        expect(count).to_have_text('2 of 5 amenities shown')
        h.evaluate('e=>e.minute=120')
        expect(count).to_have_text('1 of 5 amenities shown')
        h.evaluate('e=>e.minute=null')
        expect(count).to_have_text('1 of 5 amenities shown')
        use(scheduled)
        expect(h.get_by_text('Local time needed')).to_have_count(2)
        assert h.locator('img').evaluate('im=>im.naturalWidth')>=760
        assert page.evaluate('document.documentElement.scrollWidth===innerWidth')
        assert not errors,errors
        if width==390:h.screenshot(path='/tmp/atlas-amenities-mobile.png',animations='disabled')
        h.evaluate("e=>{e.minute=0;e.amenities=[{id:'hours',name:'Hours missing',availability:'available',hours:[{opens:3,closes:3}]}]}")
        expect(h.get_by_text('Hours unconfirmed')).to_be_visible()
        use(scheduled)
        expect(count).to_have_text('No reported amenities match these filters.')
        print(f'{width} {mode}: overnight boundary, unavailable vs unknown, combined filters and persisted disclosure',flush=True)
        browser.close()
