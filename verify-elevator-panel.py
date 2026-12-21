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
        h=page.locator('atlas-elevator-panel')
        expect(h.get_by_text('2 matching elevators · 1 reported available')).to_be_visible()
        assert h.evaluate('e=>e.matching')==[{'id':'a','status':'available'},{'id':'b','status':'offline'}]
        page.evaluate("window.pairEvents=[];document.addEventListener('elevatorpairchange',e=>pairEvents.push(e.detail))")
        dest=h.get_by_role('combobox',name='To level')
        assert dest.locator('option[value=street]').evaluate('e=>e.disabled')
        if mode=='key':dest.press('End')
        else:dest.select_option('platform')
        expect(h.get_by_text('2 matching elevators · 0 reported available')).to_be_visible()
        expect(h.get_by_text('Status unknown',exact=True)).to_be_visible()
        assert page.evaluate('pairEvents')==[{'from':'street','to':'platform',
            'previous':{'from':'street','to':'mezz'},'matching':[{'id':'b','status':'offline'},{'id':'d','status':'unknown'}]}]
        h.evaluate("e=>e.pair={from:'mezz',to:'platform'}")
        expect(h.get_by_text('Maintenance',exact=True)).to_be_visible()
        h.evaluate("e=>e.pair={from:'mezz',to:'mezz'}")
        expect(h.get_by_text('Choose two different levels.')).to_be_visible()
        assert page.evaluate('pairEvents.length')==1
        assert page.evaluate('document.documentElement.scrollWidth===innerWidth')
        assert not problems,problems
        print(f'{width} {mode}: direct floor matching and explicit availability status',flush=True)
        browser.close()
