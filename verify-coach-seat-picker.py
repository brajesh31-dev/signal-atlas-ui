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
        h=page.locator('atlas-coach-seat-picker')
        first=h.get_by_role('button',name='Seat 1A, reported accessible')
        blocked=h.get_by_role('button',name='Seat 1B, unavailable')
        target=h.get_by_role('button',name='Seat 1C',exact=True)
        third=h.get_by_role('button',name='Seat 3C',exact=True)
        expect(blocked).to_be_disabled()
        page.evaluate("window.coachSeats=[];document.addEventListener('coachseatchange',e=>coachSeats.push(e.detail))")
        if mode=='key':
            first.focus();first.press('ArrowRight');expect(target).to_be_focused();target.press('Enter')
        elif mode=='touch':target.tap()
        else:target.click()
        expect(target).to_have_attribute('aria-pressed','true')
        assert page.evaluate('coachSeats')==[{'id':'1C','previous':None}]
        assert h.evaluate("e=>new FormData(e.closest('form')).get('coach-seat')")=='1C'
        if mode=='key':
            target.press('ArrowDown');expect(third).to_be_focused();third.press('Space')
        elif mode=='touch':third.tap()
        else:third.click()
        expect(third).to_have_attribute('aria-pressed','true')
        expect(h.get_by_text('Seat 3C selected. No reservation made.')).to_be_visible()
        h.evaluate("e=>e.closest('form').reset()")
        assert h.evaluate('e=>e.value') is None
        h.evaluate("e=>{e.setAttribute('required','');e.value='1B'}")
        assert h.evaluate("e=>!e.closest('form').checkValidity() && !new FormData(e.closest('form')).has('coach-seat')")
        assert page.evaluate('coachSeats.length')==2
        assert page.evaluate('document.documentElement.scrollWidth===innerWidth')
        assert not problems,problems
        print(f'{width} {mode}: aisle-aware order, closed-seat skipping, real form and reset',flush=True)
        browser.close()
