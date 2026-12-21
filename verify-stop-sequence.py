from os import environ
from pathlib import Path
import json
from playwright.sync_api import expect, sync_playwright

start=['harbor','market','ferry','civic']
next_order=['market','harbor','ferry','civic']
with sync_playwright() as pw:
    for width, mode in [(320,'key'),(390,'touch'),(820,'mouse'),(1280,'mouse')]:
        browser=pw.chromium.launch(executable_path=environ.get('CHROMIUM'),
            args=['--no-sandbox','--no-zygote','--single-process','--disable-dev-shm-usage'])
        page=browser.new_page(viewport={'width':width,'height':900},has_touch=mode=='touch',
            is_mobile=mode=='touch',reduced_motion='reduce' if mode=='key' else 'no-preference')
        problems=[]
        page.on('pageerror',lambda error:problems.append(str(error)))
        page.goto(Path('Signal-Atlas-Metro-Interactive.html').resolve().as_uri())
        host=page.locator('atlas-stop-sequence-editor')
        assert host.evaluate('e=>e.order')==start
        page.evaluate("window.sequence=[];document.addEventListener('stopsequencechange',e=>sequence.push(e.detail))")
        handle=host.get_by_role('button',name='Reorder Harbor Quay, position 1',exact=True)
        if mode=='key':
            handle.press('ArrowDown')
        elif mode=='touch':
            host.get_by_role('button',name='Move Harbor Quay later').tap()
        else:
            handle.scroll_into_view_if_needed()
            source=handle.bounding_box()
            target=host.get_by_role('listitem').nth(1).bounding_box()
            page.mouse.move(source['x']+20,source['y']+20)
            page.mouse.down()
            page.mouse.move(source['x']+20,target['y']+target['height']/2,steps=7)
            page.mouse.up()
        assert host.evaluate('e=>e.order')==next_order
        expect(host.get_by_text('Harbor Quay moved to stop 2 of 4.')).to_be_visible()
        assert json.loads(host.evaluate("e=>new FormData(e.closest('form')).get('stops')"))==next_order
        assert page.evaluate('sequence')==[{'id':'harbor','from':1,'to':2,'order':next_order,'previous':start}]
        if mode=='key':
            active=host.get_by_role('button',name='Reorder Harbor Quay, position 2')
            expect(active).to_be_focused()
            assert host.locator('.row').first.evaluate("e=>e.getAnimations().length")==0
            active.press('ArrowUp')
        else:
            first=host.get_by_role('button',name='Move Harbor Quay earlier')
            first.tap() if mode=='touch' else first.click()
        assert host.evaluate('e=>e.order')==start
        assert page.evaluate('sequence.length')==2
        host.get_by_role('button',name='Move Ferry Terminal earlier').evaluate('b=>b.click()')
        assert host.evaluate('e=>e.order')==['harbor','ferry','market','civic']
        host.evaluate("e=>e.closest('form').reset()")
        assert host.evaluate('e=>e.order')==start
        assert page.evaluate('sequence.length')==3
        host.evaluate("e=>e.setAttribute('disabled','')")
        assert host.evaluate("e=>!new FormData(e.closest('form')).has('stops')")
        assert page.evaluate('document.documentElement.scrollWidth===innerWidth')
        assert not problems,problems
        print(f'{width} {mode}: reorder, reverse, form value and reset verified',flush=True)
        browser.close()
