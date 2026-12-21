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
        host=page.locator('atlas-route-compare')
        time=host.get_by_role('radio',name='Time',exact=True)
        fare=host.get_by_role('radio',name='Fare',exact=True)
        transfers=host.get_by_role('radio',name='Transfers',exact=True)
        expect(time).to_be_checked()
        expect(host.get_by_text('Harbor express is 9 min faster.')).to_be_visible()
        page.evaluate("window.metricsChanged=[];document.addEventListener('routecomparechange',event=>metricsChanged.push(event.detail))")
        if mode=='key':
            time.focus();page.keyboard.press('ArrowRight')
        elif mode=='touch':
            fare.tap()
        else:
            fare.check()
        expect(fare).to_be_checked()
        expect(host.get_by_text('Waterfront local is $1.60 cheaper.')).to_be_visible()
        assert host.locator('.bar').first.evaluate("e=>e.style.getPropertyValue('--ratio')")=='1'
        if mode=='key':
            page.keyboard.press('ArrowRight')
        elif mode=='touch':
            transfers.tap()
        else:
            transfers.check()
        expect(transfers).to_be_checked()
        expect(host.get_by_text('Waterfront local has 1 fewer transfer.')).to_be_visible()
        assert host.locator('.bar').last.evaluate("e=>e.style.getPropertyValue('--ratio')")=='0'
        assert page.evaluate('metricsChanged')==[{'metric':'cost','previous':'time'},{'metric':'transfers','previous':'cost'}]
        if mode=='key':
            assert host.locator('.fill').first.evaluate("e=>getComputedStyle(e).transitionDuration==='0s'")
        host.evaluate("e=>e.routes=[{name:'A',minutes:20,cents:0,transfers:0},{name:'B',minutes:30,cents:0,transfers:0}]")
        expect(host.get_by_text('Tied on transfers.')).to_be_visible()
        host.evaluate("e=>e.routes=[{name:'A',minutes:-1,cents:0,transfers:0},{name:'B',minutes:30,cents:0,transfers:0}]")
        expect(host.get_by_text('Provide two complete itineraries to compare.')).to_be_visible()
        assert page.evaluate('metricsChanged.length')==2
        assert page.evaluate('document.documentElement.scrollWidth===innerWidth')
        assert not problems,problems
        print(f'{width} {mode}: metric switches, relative values, ties, and invalid route pairs',flush=True)
        browser.close()
