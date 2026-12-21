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
        host=page.locator('atlas-trip-timeline')
        first=host.get_by_role('button',name='08:51 Harbor Quay')
        market=host.get_by_role('button',name='08:58 North Market')
        last=host.get_by_role('button',name='09:11 Ferry Terminal')
        expect(first).to_have_attribute('aria-expanded','true')
        expect(host.get_by_text('3 stops · 20 min scheduled',exact=False)).to_be_visible()
        page.evaluate("window.trip=[];document.addEventListener('tripstopchange',ev=>trip.push(ev.detail))")
        def select(button):
            if mode=='touch':button.tap()
            elif mode=='key':button.press('Enter')
            else:button.click()
        if mode=='key':
            first.focus();page.keyboard.press('ArrowDown');expect(market).to_be_focused()
        select(market)
        expect(market).to_have_attribute('aria-expanded','true')
        expect(host.get_by_text('6 min from Harbor Quay · 3 min at stop',exact=False)).to_be_visible()
        assert host.locator('.cursor').evaluate("e=>e.style.getPropertyValue('--at')")=='35%'
        select(last)
        expect(host.get_by_text('10 min from North Market',exact=False)).to_be_visible()
        select(first)
        assert host.locator('.cursor').evaluate("e=>e.style.getPropertyValue('--at')")=='0%'
        select(first)
        expect(host.locator('.cursor')).to_be_hidden()
        assert page.evaluate('trip')==[
            {'id':'market','previous':'quay'}, {'id':'ferry','previous':'market'},
            {'id':'quay','previous':'ferry'}, {'id':None,'previous':'quay'}]
        if mode=='key':
            assert host.locator('.elapsed').evaluate("e=>getComputedStyle(e).transitionDuration==='0s'")
        host.evaluate("""e=>e.itinerary=[{id:'a',label:'First',arrival:1438,departure:1439},
            {id:'unordered',label:'Invalid',arrival:100},{id:'b',label:'Night',arrival:1450},
            {id:'b',label:'Duplicate',arrival:1452}]""")
        expect(host.get_by_role('button',name='00:10 +1 day Night')).to_be_visible()
        expect(host.get_by_role('listitem')).to_have_count(2)
        host.evaluate("e=>e.itinerary=[]")
        expect(host.get_by_text('No planned stops supplied.')).to_be_visible()
        assert page.evaluate('trip.length')==4
        assert page.evaluate('document.documentElement.scrollWidth===innerWidth')
        assert not problems,problems
        print(f'{width} {mode}: intervals, dwell, reversal, rollover and empty state',flush=True)
        browser.close()
