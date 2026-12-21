from os import environ
from pathlib import Path
from playwright.sync_api import expect, sync_playwright

url = Path('Signal-Atlas-Metro-Interactive.html').resolve().as_uri()
with sync_playwright() as pw:
    for width, touch in [(320, False), (390, True), (820, False), (1280, False)]:
        browser = pw.chromium.launch(executable_path=environ.get('CHROMIUM'), args=[
            '--no-sandbox','--no-zygote','--single-process','--disable-dev-shm-usage'])
        page = browser.new_page(viewport={'width':width,'height':900},
                                has_touch=touch, is_mobile=touch,
                                reduced_motion='reduce' if width==320 else 'no-preference')
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.goto(url)
        clock = page.locator('atlas-transfer-clock')
        expect(clock.get_by_text('4 min to spare')).to_be_visible()
        depart = clock.get_by_role('spinbutton', name='Departs in (min)')
        walk = clock.get_by_role('spinbutton',name='Walk time (min)')
        if touch:
            depart.tap()
        depart.fill('11')
        depart.press('Tab')
        expect(clock.get_by_text('Just enough time')).to_be_visible()
        depart.fill('10')
        depart.press('Tab')
        expect(clock.get_by_text('1 min short')).to_be_visible()
        walk.fill('')
        expect(clock.get_by_text('Enter all three times in whole minutes.')).to_be_visible()
        walk.fill('2.5')
        expect(clock.get_by_text('Enter all three times in whole minutes.')).to_be_visible()
        clock.evaluate("""e=>{e.estimate={departure:55,walk:60,buffer:25}}""")
        assert clock.evaluate('e=>e.summary')=={'departure':55,'walk':60,'buffer':25,'needed':85,'remaining':-30,'fits':False}
        expect(clock.locator('.full')).to_have_text('90')
        expect(clock.get_by_text('30 min short')).to_be_visible()
        assert page.evaluate('document.documentElement.scrollWidth===innerWidth')
        if width==320:
            assert clock.locator('.available').evaluate("e=>getComputedStyle(e).transitionDuration==='0s'")
        assert not errors,errors
        browser.close()
        print(f'{width}: connection margin, invalid values and rescaled dial verified',flush=True)
