from os import environ
from pathlib import Path
import re
from playwright.sync_api import expect, sync_playwright

with sync_playwright() as pw:
    for width, mode in [(320,'key'),(390,'touch'),(820,'mouse'),(1280,'mouse')]:
        browser=pw.chromium.launch(executable_path=environ.get('CHROMIUM'),
            args=['--no-sandbox','--no-zygote','--single-process','--disable-dev-shm-usage'])
        page=browser.new_page(viewport={'width':width,'height':900},has_touch=mode=='touch',
            is_mobile=mode=='touch',timezone_id='America/Los_Angeles' if width==320 else 'Asia/Kolkata')
        problems=[]
        page.on('pageerror',lambda error:problems.append(str(error)))
        page.goto(Path('Signal-Atlas-Metro-Interactive.html').resolve().as_uri())
        h=page.locator('atlas-service-calendar')
        expect(h.get_by_text('December 2026',exact=True)).to_be_visible()
        page.evaluate("window.service=[];document.addEventListener('servicedaychange',e=>service.push(e.detail))")
        def select(button):
            if mode=='touch':button.tap()
            elif mode=='key':button.press('Enter')
            else:button.click()
        # Use the stable calendar date, then assert the spoken status separately.
        # ICU versions differ in punctuation and spacing of long dates.
        def date_button(date, label, status):
            button=h.locator(f'button[data-date="{date}"]')
            expect(button).to_have_attribute('aria-label',re.compile(r':\s*'+re.escape(label)+r'$'))
            if status:
                expect(button).to_have_attribute('data-service',status)
            else:
                assert button.get_attribute('data-service') is None
            return button
        closed=date_button('2026-12-25','No service','closed')
        select(closed)
        expect(h.get_by_text('The fictional Harbor Line is closed for the holiday.')).to_be_visible()
        assert h.evaluate('e=>e.selectedDate')=='2026-12-25'
        assert page.evaluate('service')==[{'date':'2026-12-25','previous':None,'status':'closed'}]
        select(closed)
        assert page.evaluate('service.length')==1
        if mode=='key':
            last=date_button('2026-12-31','Reduced service','reduced')
            last.focus();last.press('ArrowRight')
            first=date_button('2027-01-01','Reduced service','reduced')
            expect(first).to_be_focused()
        else:
            select(h.get_by_role('button',name='Next month'))
            first=date_button('2027-01-01','Reduced service','reduced')
        expect(h.get_by_text('January 2027',exact=True)).to_be_visible()
        assert page.evaluate('service.length')==1
        select(first)
        expect(h.get_by_text('Trains start at 09:00.')).to_be_visible()
        unknown=date_button('2027-01-02','No status supplied','')
        select(unknown)
        expect(h.get_by_text('Missing information does not mean there is no service.')).to_be_visible()
        assert page.evaluate('service.at(-1)')=={'date':'2027-01-02','previous':'2027-01-01','status':None}
        h.evaluate("e=>{e.setAttribute('month','2028-02');e.serviceDays=[{date:'2028-02-29',status:'normal',detail:'Leap day verified'},{date:'2028-02-30',status:'closed'}]}")
        select(date_button('2028-02-29','Regular service','normal'))
        expect(h.get_by_text('Leap day verified')).to_be_visible()
        assert page.evaluate('document.documentElement.scrollWidth===innerWidth')
        assert not problems,problems
        print(f'{width} {mode}: status, unknown days, rollover and leap day verified',flush=True)
        browser.close()
