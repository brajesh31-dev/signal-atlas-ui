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
        h=page.locator('atlas-carriage-crowding')
        first=h.get_by_role('radio',name='Car A High')
        other=h.get_by_role('radio',name='Car B Low')
        unknown=h.get_by_role('radio',name='Car C Occupancy unknown')
        closed=h.get_by_role('radio',name='Car D Not available')
        expect(first).to_be_checked()
        expect(closed).to_be_disabled()
        expect(h.get_by_text('82 of 95 reported occupants',exact=False)).to_be_visible()
        page.evaluate("window.carriages=[];document.addEventListener('carriagechange',e=>carriages.push(e.detail))")
        if mode=='key':first.focus();first.press('ArrowRight')
        elif mode=='touch':other.tap()
        else:other.check()
        expect(other).to_be_checked()
        assert page.evaluate('carriages')==[{'id':'mid','previous':'front'}]
        assert h.evaluate("e=>new FormData(e.closest('form')).get('carriage')")=='mid'
        if mode=='key':other.press('ArrowRight')
        elif mode=='touch':unknown.tap()
        else:unknown.check()
        expect(unknown).to_be_checked()
        expect(h.get_by_text('Car C · Occupancy unknown')).to_be_visible()
        h.evaluate("e=>e.closest('form').reset()")
        expect(first).to_be_checked()
        h.evaluate("e=>{e.setAttribute('required','');e.value='rear'}")
        assert h.evaluate("e=>!e.closest('form').checkValidity()")
        assert h.evaluate("e=>!new FormData(e.closest('form')).has('carriage')")
        assert page.evaluate('carriages.length')==2
        assert page.evaluate('document.documentElement.scrollWidth===innerWidth')
        assert not problems,problems
        print(f'{width} {mode}: occupancy bands, unknown reports, closure, form and reset',flush=True)
        browser.close()
