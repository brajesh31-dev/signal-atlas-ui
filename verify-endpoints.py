from os import environ
from pathlib import Path
import json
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
        h=page.locator('atlas-origin-destination')
        start={'from':'harbor','to':'ferry'}
        assert h.evaluate('e=>e.value')==start
        origin=h.get_by_role('combobox',name='Origin')
        dest=h.get_by_role('combobox',name='Destination')
        swap=h.get_by_role('button',name='Swap')
        assert origin.locator('option[value=ferry]').evaluate('e=>e.disabled')
        assert dest.locator('option[value=harbor]').evaluate('e=>e.disabled')
        page.evaluate("window.endpointChanges=[];document.addEventListener('endpointchange',e=>endpointChanges.push(e.detail))")
        if mode=='key': swap.press('Enter')
        elif mode=='touch': swap.tap()
        else: swap.click()
        reversed_pair={'from':'ferry','to':'harbor'}
        assert h.evaluate('e=>e.value')==reversed_pair
        expect(h.get_by_text('Ferry Terminal → Harbor Quay')).to_be_visible()
        assert json.loads(h.evaluate("e=>new FormData(e.closest('form')).get('journey')"))==reversed_pair
        assert page.evaluate('endpointChanges')==[{**reversed_pair,'previous':start,'method':'swap'}]
        if mode=='key':
            assert h.locator('.route').evaluate("e=>getComputedStyle(e).animationName==='none'")
        dest.select_option('civic')
        expect(h.get_by_text('Ferry Terminal → Civic Exchange')).to_be_visible()
        assert page.evaluate('endpointChanges.length')==2
        h.evaluate("e=>e.closest('form').reset()")
        assert h.evaluate('e=>e.value')==start
        h.evaluate("e=>{e.setAttribute('required','');e.value={from:'harbor',to:'harbor'}}")
        expect(swap).to_be_disabled()
        assert h.evaluate("e=>!e.closest('form').checkValidity()")
        assert h.evaluate("e=>!new FormData(e.closest('form')).has('journey')")
        h.evaluate("e=>{e.value={from:'harbor',to:'ferry'};e.setAttribute('disabled','')}")
        expect(origin).to_be_disabled()
        assert h.evaluate("e=>!new FormData(e.closest('form')).has('journey')")
        assert page.evaluate('endpointChanges.length')==2
        assert page.evaluate('document.documentElement.scrollWidth===innerWidth')
        assert not problems,problems
        print(f'{width} {mode}: valid pairs, swap, form state and reset verified',flush=True)
        browser.close()
