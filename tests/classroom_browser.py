"""Fullscreen classroom and embedded tools, served under /MathLab/."""
from browser_acceptance import Pages, ROOT
from functools import partial
from http.server import ThreadingHTTPServer
from playwright.sync_api import sync_playwright
import os
import shutil
import threading


def check(page, url):
    page.set_default_timeout(4000)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('response', lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.goto(url)
    page.check('#teacher')
    page.click('#solution summary')
    page.click('#present')
    page.wait_for_function('document.fullscreenElement===document.querySelector("#lesson")')
    assert not page.is_visible('#notes')
    assert page.is_visible('#jump') and not page.is_visible('#outline')
    page.keyboard.press('ArrowRight')
    assert page.input_value('#jump') == '1'
    page.keyboard.press('ArrowLeft')
    assert page.input_value('#jump') == '0'
    page.click('#next')
    step = page.inner_text('#step')
    page.click('#toggleTools')
    assert page.is_visible('.cut-board') and not page.is_visible('#prompt')
    assert page.locator('#toolChoice option').count() == 6
    for kind in ['geometry','line','area','fractions','cut','counter']:
        page.select_option('#toolChoice',kind)
        assert page.locator('.mt:visible').count() == 1
    page.click('[data-action="add:3"]')
    value = page.inner_text('.mt:visible .mt-measures')
    assert '299' in value
    with page.expect_download() as download:
        page.click('#saveWork')
    page.click('.mt:visible [data-cmd=reset]')
    page.select_option('#toolChoice','cut')
    page.locator('#workFile').set_input_files(download.value.path())
    page.get_by_text('作品已导入').wait_for()
    assert page.input_value('#toolChoice') == 'counter'
    assert page.inner_text('.mt:visible .mt-measures') == value
    assert page.evaluate('document.fullscreenElement.id')=='lesson'
    page.click('#toggleTools')
    assert page.inner_text('#step') == step
    page.click('#present')
    page.wait_for_function('!document.fullscreenElement')
    page.reload()
    page.click('#toggleTools')
    page.select_option('#toolChoice','counter')
    assert page.inner_text('.mt:visible .mt-measures') == value
    page.click('#toggleTools')
    page.evaluate('() => {document.querySelector("#lesson").requestFullscreen=()=>Promise.reject();}')
    page.click('#present')
    assert '退出投屏布局' in page.inner_text('#present')
    for width,height in [(1440,900),(1024,768),(768,1024),(740,375),(375,812),(320,640)]:
        page.set_viewport_size({'width':width,'height':height})
        for name in ['#present','#toggleTools','#jump','#next','#prev']:
            r=page.locator(name).bounding_box()
            assert r and r['x']>=0 and r['y']>=0 and r['x']+r['width']<=width+1 and r['y']+r['height']<=height+1,(name,width,r)
        assert page.evaluate('document.querySelector("#lesson").scrollWidth')<=width
        page.click('#toggleTools')
        page.select_option('#toolChoice','cut')
        assert page.evaluate('document.querySelector("#toolPanel").scrollWidth<=document.querySelector("#toolPanel").clientWidth')
        page.click('#toggleTools')
    page.keyboard.press('Escape')
    assert not page.locator('.presenting').count()
    assert not errors,errors
    print('PASS: native fullscreen, six tools, exports, fallback, keyboard, six viewports')
    page.set_viewport_size({'width':1280,'height':720})
    page.click('#bookPlan')
    page.wait_for_function("document.querySelector('#progress').max === 28")
    page.click('#present')
    assert page.evaluate('steps.reduce((n,s)=>n+s.minutes,0)') == 90
    for i in range(28):
        page.select_option('#jump',str(i))
        assert page.is_visible('#board') and page.locator('#model > *').count()
        assert not page.is_visible('#notes')
        assert page.evaluate('steps[current].answer && steps[current].ask && steps[current].tip')
        if i in [2,3,4,27]:
            page.click('#sendCut')
            assert str({2:25,3:20,4:21,27:25}[i])+' 平方单位' in page.inner_text('#toolPanel')
            page.click('#toggleTools')
    page.select_option('#jump','2')
    box=page.locator('#board').bounding_box()
    page.mouse.move(box['x']+250,box['y']+100)
    page.mouse.down()
    page.mouse.move(box['x']+250,box['y']+180,steps=8)
    page.mouse.up()
    page.click('#next')
    assert not page.locator('#ink polyline').count()
    page.click('#prev')
    assert page.evaluate("document.querySelector('#ink polyline').points.length") > 2
    page.click('#undoInk')
    assert not page.locator('#ink polyline').count()
    page.check('#teacher')
    page.click('#solution summary')
    assert '25 平方厘米' in page.inner_text('#answer')
    page.click('#next')
    assert not page.is_visible('#answer')
    page.uncheck('#teacher')
    for width in [320,375,768,1024,1280]:
        page.set_viewport_size({'width':width,'height':800})
        assert page.evaluate("document.querySelector('.paper').scrollWidth<=document.querySelector('.paper').clientWidth")
    assert not errors,errors
    print('PASS: 28 steps, 90 min, ink, cut presets, notes, widths')


if __name__=='__main__':
    with ThreadingHTTPServer(('127.0.0.1',0),partial(Pages,directory=str(ROOT))) as server,sync_playwright() as pw:
        threading.Thread(target=server.serve_forever,daemon=True).start()
        browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM') or shutil.which('chromium'))
        check(browser.new_page(),f'http://127.0.0.1:{server.server_port}/MathLab/labs/school/grade3/rectangle-area.html')
        browser.close()
        server.shutdown()
