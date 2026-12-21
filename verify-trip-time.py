from os import environ
from pathlib import Path
import json
from playwright.sync_api import expect, sync_playwright

with sync_playwright() as pw:
    for width, mode in [(320,'key'),(390,'touch'),(820,'mouse'),(1280,'mouse')]:
        browser=pw.chromium.launch(executable_path=environ.get('CHROMIUM'),
            args=['--no-sandbox','--no-zygote','--single-process','--disable-dev-shm-usage'])
        page=browser.new_page(viewport={'width':width,'height':900},has_touch=mode=='touch',
            is_mobile=mode=='touch',timezone_id='Asia/Kolkata' if width==390 else 'America/New_York')
        problems=[]
        page.on('pageerror',lambda error:problems.append(str(error)))
        page.goto(Path('Signal-Atlas-Metro-Interactive.html').resolve().as_uri())
        h=page.locator('atlas-trip-time-selector')
        start={'mode':'depart-at','time':'2026-12-21T08:30'}
        assert h.evaluate('e=>e.value')==start
        expect(h.get_by_role('status')).to_contain_text('Depart at 08:30')
        page.evaluate("window.timing=[];document.addEventListener('triptimechange',e=>timing.push(e.detail))")
        arrive=h.get_by_role('radio',name='Arrive by')
        if mode=='key':
            h.get_by_role('radio',name='Depart at').focus();page.keyboard.press('ArrowRight')
        elif mode=='touch':arrive.tap()
        else:arrive.check()
        expect(arrive).to_be_checked()
        expect(h.get_by_role('status')).to_contain_text('Arrive by 08:30')
        assert page.evaluate('timing')==[{'value':{'mode':'arrive-by','time':'2026-12-21T08:30'},'previous':start}]
        field=h.get_by_label('Local date and time')
        field.fill('2026-12-22T00:45')
        expect(h.get_by_role('status')).to_contain_text('Arrive by 00:45')
        assert json.loads(h.evaluate("e=>new FormData(e.closest('form')).get('timing')"))=={'mode':'arrive-by','time':'2026-12-22T00:45'}
        field.fill('2026-12-22T02:45')
        expect(h.get_by_text('Choose a time within the supplied range.')).to_be_visible()
        assert h.evaluate("e=>!e.closest('form').checkValidity() && !new FormData(e.closest('form')).has('timing')")
        assert page.evaluate('timing.length')==3
        h.evaluate("e=>e.closest('form').reset()")
        assert h.evaluate('e=>e.value')==start
        h.evaluate("e=>{e.setAttribute('required','');e.value={mode:'depart-at',time:''}}")
        assert h.evaluate("e=>!e.closest('form').checkValidity()")
        assert page.evaluate('timing.length')==3
        assert page.evaluate('document.documentElement.scrollWidth===innerWidth')
        assert not problems,problems
        print(f'{width} {mode}: modes, midnight, local time, form limits and reset',flush=True)
        browser.close()
