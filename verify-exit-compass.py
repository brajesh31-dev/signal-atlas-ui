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
        h=page.locator('atlas-exit-compass')
        pier=h.get_by_role('radio',name='Pier stairs',exact=False)
        market=h.get_by_role('radio',name='Market ramp',exact=False)
        expect(pier).to_be_checked()
        assert h.locator('.needle').evaluate('e=>e.style.transform')=='rotate(-10deg)'
        page.evaluate("window.exitMoves=[];document.addEventListener('exitcompasschange',e=>exitMoves.push(e.detail))")
        if mode=='key':pier.focus();pier.press('ArrowRight')
        elif mode=='touch':market.tap()
        else:market.check()
        expect(market).to_be_checked()
        expect(h.get_by_text('Step-free ramp beside the market arcade.')).to_be_visible()
        assert h.locator('.needle').evaluate('e=>e.style.transform')=='rotate(10deg)'
        assert h.evaluate("e=>new FormData(e.closest('form')).get('exit')")=='market'
        assert page.evaluate('exitMoves')==[{'id':'market','previous':'pier','bearing':10}]
        if mode=='key':
            assert h.locator('.needle').evaluate("e=>getComputedStyle(e).transitionDuration==='0s'")
        h.evaluate("e=>e.closest('form').reset()")
        expect(pier).to_be_checked()
        assert h.locator('.needle').evaluate('e=>e.style.transform')=='rotate(-10deg)'
        h.evaluate("e=>{e.setAttribute('required','');e.value='missing'}")
        assert h.evaluate("e=>!e.closest('form').checkValidity() && !new FormData(e.closest('form')).has('exit')")
        assert page.evaluate('exitMoves.length')==1
        assert page.evaluate('document.documentElement.scrollWidth===innerWidth')
        assert not problems,problems
        print(f'{width} {mode}: shortest rotation, signed exit selection, form and reset',flush=True)
        browser.close()
