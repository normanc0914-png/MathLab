"""Three area activities under a GitHub Pages-style prefix."""
from browser_acceptance import Pages, ROOT
from functools import partial
from http.server import ThreadingHTTPServer
import os
import shutil
import threading
from playwright.sync_api import sync_playwright


def check(page, url):
    errors=[]
    page.set_default_timeout(3500)
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('response', lambda r: errors.append(r.url) if r.status>=400 else None)
    lab=page.locator('.area-lab:visible')
    def click(selector):
        lab.locator(selector).click()

    def teacher(text):
        assert not page.is_visible('#notes') and page.inner_text('#answer')==''
        page.check('#teacher')
        assert page.inner_text('#ask') and not page.is_visible('#answer')
        page.click('#solution summary')
        assert text in page.inner_text('#answer')
        page.uncheck('#teacher')
        assert not page.is_visible('#answer')

    for key,values,best,answer in [('shapes',[50,28,22,20],4,'50、28、22、20'),
                                  ('fence',[9,16,21,24,25],5,'5 × 5 最大')]:
        page.goto(url+'#'+key)
        page.wait_for_function("k=>document.querySelector('#jump').value===(k==='shapes'?'6':'8')",arg=key)
        assert not lab.locator('table,.correct,[data-guess]').count()
        for n,value in enumerate(values,1):
            click(f'[data-plan="{n}"]')
            assert lab.locator('tbody tr').count()==n
            row=lab.locator('tbody .current td').all_text_contents()
            if key=='shapes':
                assert row[1:]==['24 平方单位',f'{value} 单位']
            else:
                assert row[1:]==[f'{value} 平方米','20 米']
            assert lab.locator('svg g g rect').count()==(24 if key=='shapes' else value)
        click('[data-guess="1"]')
        assert lab.locator('.retry').is_visible() and not lab.locator('.correct').count()
        click(f'[data-guess="{best}"]')
        assert '答对了' in lab.inner_text()
        teacher(answer)
        page.reload()
        assert lab.locator('.correct').is_visible()
        for width in [1280,768,375,320]:
            page.set_viewport_size({'width':width,'height':880})
            assert page.evaluate('document.documentElement.scrollWidth')==width
        if os.getenv('AREA_SHOTS'):
            page.set_viewport_size({'width':1280,'height':920})
            page.screenshot(path='../'+key+'.png',full_page=True)
    page.set_viewport_size({'width':375,'height':850})
    page.goto(url+'#cut')
    page.wait_for_selector('.cut-grid')
    for index in range(4):
        assert lab.locator('.cut-grid button').count()==24
        lab.locator('.cut-grid button[class=""]').first.tap()
        assert '保留' in lab.locator('.lab-feedback').inner_text()
        lab.locator('.marked').first.tap()
        assert lab.locator('.hole').count()==1
        lab.locator('.hole').first.tap()
        assert lab.locator('.hole').count()==0
        for i in range(4):
            assert not lab.locator('input').count()
            lab.locator('.marked').first.tap()
        assert '20 平方单位' not in lab.inner_text()
        for guess,selector in [('19','.retry'),('20','.correct')]:
            lab.locator('input').fill(guess)
            click('[type=submit]')
            assert lab.locator(selector).is_visible()
        assert '24 − 4 = 20' in lab.inner_text()
        if not index:
            for width in [1280,768,375,320]:
                page.set_viewport_size({'width':width,'height':880})
                assert page.evaluate('document.documentElement.scrollWidth')==width
            page.set_viewport_size({'width':768,'height':980})
            teacher('6 × 4 − 2 × 2 = 20')
            if os.getenv('AREA_SHOTS'):
                page.screenshot(path='../cut.png',full_page=True)
        click('[data-again]')
    lab.locator('.marked').first.click()
    page.click('#prev')
    assert lab.locator('.correct').is_visible()
    click('[data-reset]')
    assert not lab.locator('table').count()
    click('summary')
    assert '观察 1 × 24' in lab.inner_text()
    page.click('#next')
    assert lab.locator('.hole').count()==1
    page.reload()
    assert lab.locator('.hole').count()==1
    click('summary')
    assert '第 1 轮' in lab.inner_text() and '第 5 轮' in lab.inner_text()
    page.click('#next')
    assert lab.locator('.correct').is_visible()
    assert not errors,errors
    print('PASS area navigation, calculations, touch, feedback, teacher, reset and saved rounds')


if __name__=='__main__':
    with ThreadingHTTPServer(('127.0.0.1',0),partial(Pages,directory=str(ROOT))) as server, sync_playwright() as pw:
        threading.Thread(target=server.serve_forever,daemon=True).start()
        browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM') or shutil.which('chromium'))
        check(browser.new_page(has_touch=True), f'http://127.0.0.1:{server.server_port}/MathLab/labs/school/grade3/rectangle-area.html')
        browser.close()
        server.shutdown()
