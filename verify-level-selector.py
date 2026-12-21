from os import environ
from pathlib import Path
from playwright.sync_api import expect, sync_playwright

with sync_playwright() as pw:
    for width, mode in [(320,'key'),(390,'touch'),(820,'mouse'),(1280,'mouse')]:
        browser=pw.chromium.launch(executable_path=environ.get('CHROMIUM'),
            args=['--no-sandbox','--no-zygote','--single-process','--disable-dev-shm-usage'])
        page=browser.new_page(viewport={'width':width,'height':900},has_touch=mode=='touch',
            is_mobile=mode=='touch',reduced_motion='reduce' if mode=='key' else 'no-preference')
        problems=[]
        page.on('pageerror',lambda error:problems.append(str(error)))
        page.goto(Path('Signal-Atlas-Metro-Interactive.html').resolve().as_uri())
        h=page.locator('atlas-level-selector')
        street=h.get_by_role('radio',name='Street level')
        mezz=h.get_by_role('radio',name='Mezzanine')
        check=h.get_by_role('checkbox',name='Show only confirmed step-free features')
        expect(street).to_be_checked()
        expect(h.get_by_text('Access unknown',exact=True)).to_be_visible()
        expect(h.locator('.marker')).to_have_count(3)
        page.evaluate("window.floors=[];document.addEventListener('levelchange',e=>floors.push(e.detail))")
        if mode=='key':check.press('Space')
        elif mode=='touch':check.tap()
        else:check.check()
        expect(h.locator('.marker')).to_have_count(1)
        expect(h.get_by_text('Access unknown',exact=True)).to_have_count(0)
        expect(h.get_by_text('Main entrance ramp',exact=False)).to_be_visible()
        if mode=='key':street.focus();street.press('ArrowRight')
        elif mode=='touch':mezz.tap()
        else:mezz.check()
        expect(mezz).to_be_checked()
        expect(h.get_by_text('Pier lift',exact=False)).to_be_visible()
        assert page.evaluate('floors')==[{'id':'mezzanine','previous':'street'}]
        h.evaluate("e=>e.value='tracks'")
        expect(h.get_by_text('Level boarding area',exact=False)).to_be_visible()
        assert page.evaluate('floors.length')==1
        h.evaluate('e=>e.levels=[]')
        expect(h.get_by_text('No station levels supplied.')).to_be_visible()
        expect(check).to_be_disabled()
        assert page.evaluate('document.documentElement.scrollWidth===innerWidth')
        assert not problems,problems
        print(f'{width} {mode}: floor choice, real markers, confirmed step-free subset and unknown handling',flush=True)
        browser.close()
