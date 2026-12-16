"""School navigation and teacher-mode checks on the same subpath as the lab suite."""
from browser_acceptance import Pages, ROOT
from functools import partial
from http.server import ThreadingHTTPServer
import os
import shutil
import threading
from playwright.sync_api import sync_playwright


def check(page, url):
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('response', lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.goto(url)
    for link in ['nav a[href="labs/school/index.html"]', '.grades a', '.course', None]:
        for width in [1280, 1024, 768, 375, 320]:
            page.set_viewport_size({'width': width, 'height': 850})
            assert page.evaluate('document.documentElement.scrollWidth') == width, (page.url, width)
        if link:
            page.click(link)
            page.reload()
            if link.startswith('nav'):
                assert page.locator('.grades a').count() == 1
                assert page.locator('.grades div').count() == 4
    assert page.inner_text('h1') == '长方形与正方形面积'
    assert page.is_disabled('#prev') and not page.is_visible('#notes')
    assert page.locator('#answer').text_content() == ''
    assert page.locator('#jump optgroup').count() == 3
    assert page.locator('#outline h3').all_text_contents() == [
        '校内知识 · 54 分钟', '超前学习 · 27 分钟', '逻辑训练 · 9 分钟']
    page.select_option('#jump','5')
    page.check('#teacher')
    page.click('#solution summary')
    assert '24 平方米' in page.inner_text('#answer')
    page.click('#next')
    assert not page.is_visible('#answer')
    page.uncheck('#teacher')
    assert page.locator('#answer').text_content() == ''
    page.click('#prev')
    assert page.inner_text('#step') == '校内独立练习'
    page.set_viewport_size({'width': 1280, 'height': 900})
    page.locator('#outline button').first.click()
    start = 0
    for i, minutes in enumerate([5,7,12,12,10,8,9,9,9,6,3]):
        if i:
            page.click('#next')
        assert page.locator('#progress').evaluate('p=>p.value') == i+1
        assert page.inner_text('#duration') == f'建议 {minutes} 分钟 · {start}–{start+minutes} 分钟'
        assert not page.is_visible('#notes')
        assert page.inner_text('#step') in page.inner_text('#outline [aria-current]')
        start += minutes
    assert start == 90 and page.is_disabled('#next')
    assert page.locator('img').evaluate_all('images=>images.every(img=>img.naturalWidth>0)')
    page.click('.crumbs a:last-child')
    assert page.inner_text('h1') == '三年级'
    page.click('.crumbs a:last-child')
    assert page.inner_text('h1') == '校内同步'
    assert not errors, errors
    print('School navigation, 11 steps, timings, breakpoints and teacher mode passed.')


if __name__ == '__main__':
    handler = partial(Pages, directory=str(ROOT))
    with ThreadingHTTPServer(('127.0.0.1', 0), handler) as server, sync_playwright() as pw:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM') or shutil.which('chromium'))
        check(browser.new_page(), f'http://127.0.0.1:{server.server_port}/MathLab/')
        browser.close()
        server.shutdown()
