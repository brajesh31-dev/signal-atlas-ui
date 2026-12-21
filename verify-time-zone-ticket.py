from os import environ
from pathlib import Path
from playwright.sync_api import expect, sync_playwright

with sync_playwright() as pw:
    for width, mode in [(320,'key'),(390,'touch'),(820,'mouse'),(1280,'mouse')]:
        browser=pw.chromium.launch(executable_path=environ.get('CHROMIUM'),
            args=['--no-sandbox','--no-zygote','--single-process','--disable-dev-shm-usage'])
        page=browser.new_page(viewport={'width':width,'height':900},has_touch=mode=='touch',
            is_mobile=mode=='touch',timezone_id='Asia/Kolkata' if width==390 else 'America/Los_Angeles')
        problems=[]
        page.on('pageerror',lambda error:problems.append(str(error)))
        page.goto(Path('Signal-Atlas-Metro-Interactive.html').resolve().as_uri())
        h=page.locator('atlas-time-zone-ticket')
        first=h.locator('.first-clock');second=h.locator('.second-clock')
        expect(first).to_have_text('00:15')
        expect(second).to_have_text('19:15')
        expect(h.locator('.second-date')).to_have_text('2026-12-20')
        expect(h.get_by_text('The comparison station is on an earlier calendar day.')).to_be_visible()
        page.evaluate("window.zones=[];document.addEventListener('timezonechange',e=>zones.push(e.detail))")
        arrival=h.get_by_role('combobox',name='Arrival')
        if mode=='key':arrival.press('End')
        else:arrival.select_option('summer')
        expect(first).to_have_text('01:15')
        expect(second).to_have_text('20:15')
        expect(h.locator('.second-date')).to_have_text('2026-06-30')
        h.get_by_role('combobox',name='Compare at station').select_option('Asia/Kolkata')
        expect(second).to_have_text('05:45')
        expect(h.locator('.second-date')).to_have_text('2026-07-01')
        expect(h.get_by_text('Same calendar day at both stations.')).to_be_visible()
        assert page.evaluate('zones.length')==2
        assert h.evaluate('e=>e.value.comparisonZone')=='Asia/Kolkata'
        h.evaluate("""e=>e.arrivals=[{id:'bad',title:'Invalid day',utc:'2026-02-30T02:00:00Z'}]""")
        expect(h.get_by_text('Provide valid arrivals and station time zones to compare.')).to_be_visible()
        assert page.evaluate('zones.length')==2
        assert page.evaluate('document.documentElement.scrollWidth===innerWidth')
        assert not problems,problems
        print(f'{width} {mode}: UTC input, DST changes, offset minutes and calendar rollover',flush=True)
        browser.close()
