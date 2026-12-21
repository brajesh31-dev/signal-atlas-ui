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
        h=page.locator('atlas-step-free-path')
        expect(h.get_by_text('Step-free route blocked at Pier lift.')).to_be_visible()
        assert h.evaluate('e=>e.result')=={'status':'blocked','issue':'Pier lift'}
        page.evaluate("window.routeMoves=[];document.addEventListener('stepfreepathchange',e=>routeMoves.push(e.detail))")
        select=h.get_by_role('combobox',name='Inspect route')
        if mode=='key':select.press('ArrowDown')
        else:select.select_option('market')
        expect(h.get_by_text('All supplied links are reported open and step-free.')).to_be_visible()
        assert page.evaluate('routeMoves')==[{'id':'market','previous':'pier','result':{'status':'confirmed','issue':None}}]
        if mode=='key':select.press('ArrowDown')
        else:select.select_option('west')
        expect(h.get_by_text('Step-free route not confirmed at Platform gate.')).to_be_visible()
        h.evaluate("""e=>e.paths=[{id:'gap',name:'Gap test',links:[
          {from:'A',to:'B',title:'First link',open:true,stepFree:true},
          {from:'C',to:'D',title:'Broken connection',open:true,stepFree:true}]}]""")
        expect(h.get_by_text('Step-free route not confirmed at Broken connection.')).to_be_visible()
        expect(h.get_by_text('This link does not join the previous link.')).to_be_visible()
        h.evaluate("e=>e.paths=[{id:'empty',name:'Empty',links:[]}]")
        expect(h.get_by_text('No route links supplied.')).to_be_visible()
        assert h.evaluate('e=>e.result') is None
        assert page.evaluate('routeMoves.length')==2
        assert page.evaluate('document.documentElement.scrollWidth===innerWidth')
        assert not problems,problems
        print(f'{width} {mode}: blocked, verified, unknown and disconnected paths',flush=True)
        browser.close()
