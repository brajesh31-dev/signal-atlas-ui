from os import environ
from pathlib import Path
from playwright.sync_api import expect, sync_playwright

with sync_playwright() as pw:
    for width, mode in [(320,'key'),(390,'touch'),(820,'mouse'),(1280,'mouse')]:
        browser=pw.chromium.launch(executable_path=environ.get('CHROMIUM'),
            args=['--no-sandbox','--no-zygote','--single-process','--disable-dev-shm-usage'])
        page=browser.new_page(viewport={'width':width,'height':900},has_touch=mode=='touch',is_mobile=mode=='touch')
        problems=[]
        page.on('pageerror',lambda error:problems.append(str(error)))
        page.goto(Path('Signal-Atlas-Metro-Interactive.html').resolve().as_uri())
        page.get_by_text('Jump to a control',exact=True).click()
        page.get_by_role('link',name='Walking Radius',exact=True).click()
        assert page.evaluate('location.hash')=='#walking-radius'
        h=page.locator('atlas-walking-radius')
        s=h.get_by_role('slider',name='Walking budget')
        expect(s).to_have_attribute('aria-valuetext','12 minutes')
        assert h.evaluate('e=>e.reachable')==['quay','market']
        page.evaluate("window.walks=[];document.addEventListener('walkingradiuschange',e=>walks.push(e.detail))")
        if mode=='key':
            s.press('End')
        else:
            box=s.bounding_box()
            at={'x':box['width']-2,'y':box['height']/2}
            if mode=='touch':s.tap(position=at)
            else:s.click(position=at)
        expect(s).to_have_attribute('aria-valuetext','30 minutes')
        assert h.evaluate('e=>e.reachable')==['quay','market','ferry','civic']
        assert page.evaluate('walks')==[{'budget':30,'previous':12,'reachable':['quay','market','ferry','civic']}]
        s.press('Home')
        expect(h.get_by_text('No stops within this budget.')).to_be_visible()
        h.evaluate('e=>e.budget=17')
        assert h.evaluate('e=>e.reachable')==['quay','market','ferry']
        assert h.evaluate('e=>e.budget')==17
        assert page.evaluate('walks.length')==2
        expect(h.get_by_role('status')).to_contain_text('3 of 4 stops within 17 minutes')
        assert page.evaluate('document.documentElement.scrollWidth===innerWidth')
        assert not problems,problems
        print(f'{width} {mode}: jump links, native range, budget boundaries and reachable list',flush=True)
        browser.close()
