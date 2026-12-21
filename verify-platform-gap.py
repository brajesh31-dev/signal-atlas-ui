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
        h=page.locator('atlas-platform-gap-guide')
        expect(h.get_by_text('85 mm',exact=True)).to_be_visible()
        expect(h.get_by_text('45 mm up',exact=True)).to_be_visible()
        expect(h.get_by_text('Bridge reported available.',exact=False)).to_be_visible()
        page.evaluate("window.boardingDoors=[];document.addEventListener('boardingdoorchange',e=>boardingDoors.push(e.detail))")
        select=h.get_by_role('combobox',name='Door')
        if mode=='key':select.press('ArrowDown')
        else:select.select_option('middle')
        expect(h.get_by_text('0 mm reported',exact=True)).to_be_visible()
        expect(h.get_by_text('No bridge reported for this door.')).to_be_visible()
        assert page.evaluate('boardingDoors')==[{'id':'middle','previous':'front','measurement':{'gapMm':45,'stepMm':0,'bridge':'unavailable'}}]
        if mode=='key':select.press('ArrowDown')
        else:select.select_option('rear')
        expect(h.get_by_text('12 mm down',exact=True)).to_be_visible()
        expect(h.get_by_text('Bridge availability was not supplied.')).to_be_visible()
        h.evaluate("e=>e.doors=[{id:'bad',name:'Unverified measurements',gapMm:-1,stepMm:1001}]")
        expect(h.get_by_text('Not reported',exact=True)).to_have_count(2)
        expect(h.get_by_text('Reports only. Measurements do not certify safe boarding.')).to_be_visible()
        assert page.evaluate('boardingDoors.length')==2
        assert page.evaluate('document.documentElement.scrollWidth===innerWidth')
        assert not problems,problems
        print(f'{width} {mode}: signed step, zero measurement, and explicit bridge uncertainty',flush=True)
        browser.close()
