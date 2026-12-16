"""Run with python -B tests/cpa_browser.py and local Chromium + Playwright."""
import json
import os
import shutil
import threading
from functools import partial
from http.server import ThreadingHTTPServer
from playwright.sync_api import sync_playwright
from browser_acceptance import Pages, ROOT


def check(browser, url):
    page = browser.new_page(viewport={'width': 1280, 'height': 1000}, has_touch=True)
    page.set_default_timeout(4000)
    errors = []
    page.on('pageerror', lambda err: errors.append(str(err)))
    page.on('response', lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.goto(url)
    sections = page.locator('section')
    tabs = page.locator('.choices button')
    a, b, c = [sections.nth(i) for i in range(3)]

    def action(panel, name):
        return panel.locator('[data-act="'+name+'"]')

    session = page.context.new_cdp_session(page)

    def drag(el, dx, dy, touch=False):
        el.scroll_into_view_if_needed()
        rect = el.bounding_box()
        x, y = rect['x']+rect['width']/2, rect['y']+rect['height']/2
        x2, y2 = x+dx*rect['width'], y+dy*rect['height']
        if touch:
            for name, points in [('touchStart',[dict(x=x,y=y)]),
                                 ('touchMove',[dict(x=x2,y=y2)]), ('touchEnd',[])]:
                session.send('Input.dispatchTouchEvent',dict(type=name,touchPoints=points))
        else:
            page.mouse.move(x,y)
            page.mouse.down()
            page.mouse.move(x2,y2,steps=4)
            page.mouse.up()

    if os.getenv('CPA_SHOTS'):
        page.screenshot(path=os.getenv('CPA_SHOTS'), full_page=True)
    pieces = a.locator('.cpa-board button')
    assert pieces.count() == 7
    first = pieces.first
    start = first.bounding_box()['x']
    drag(first,1.25,0)
    assert first.bounding_box()['x'] > start+first.bounding_box()['width']
    a.locator('[name=snap]').check()
    drag(first,0.8,0)
    assert first.evaluate('el=>el.style.left') == '30%'
    a.locator('[name=grid]').uncheck()
    assert not a.locator('.cpa-grid').count()
    action(a,'copy').click()
    assert pieces.count() == 8
    action(a,'delete').click()
    assert pieces.count() == 7
    a.locator('[type=number]').fill('42')
    a.locator('.cpa-library [data-type=number]').click()
    assert pieces.last.inner_text().strip() == '42'
    action(a,'save').click()
    with page.expect_download() as download:
        action(a,'export').click()
    path = download.value.path()
    data = json.loads(path.read_text())
    assert len(data['items']) == 8
    action(a,'clear').click()
    assert pieces.count() == 0
    a.locator('[type=file]').set_input_files(path)
    page.wait_for_function('document.querySelector("section [role=status]").textContent.includes("已导入")')
    assert pieces.count() == 8
    page.reload()
    action(a,'load').click()
    assert pieces.count() == 8 and not a.locator('.cpa-grid').count()
    assert a.locator('[name=snap]').is_checked()
    page.set_viewport_size({'width':768,'height':1024})
    tabs.nth(1).tap()
    apples = b.locator('.cpa-board [data-type=apple]')
    assert apples.count() == 12 and action(b,'clear').is_disabled()
    apple = apples.first
    top = apple.bounding_box()['y']
    drag(apple,1,-3,True)
    page.wait_for_function('document.querySelectorAll(".cpa-board")[1].children[3].style.top.startsWith("33")')
    assert apple.bounding_box()['y'] < top
    action(b,'save').tap()
    assert '已保存' in b.locator('[role=status]').inner_text()
    tabs.nth(2).tap()
    tile = c.locator('.cpa-library button')
    squares = c.locator('.cpa-board button')
    tile.tap()
    tile.tap()
    drag(squares.first,1,0,True)
    assert squares.first.evaluate('el=>el.style.left') == '0%'
    assert '占用' in c.locator('[role=status]').inner_text()
    drag(squares.first,2.8,1.8,True)
    assert squares.first.evaluate('el=>el.style.left') == '75%'
    action(c,'undo').click()
    assert squares.first.evaluate('el=>el.style.left') == '0%'
    action(c,'redo').click()
    assert squares.first.evaluate('el=>el.style.left') == '75%'
    for _ in range(11):
        tile.click()
    assert squares.count() == 12 and '空格' in c.locator('[role=status]').inner_text()
    action(c,'save').click()
    assert page.evaluate('localStorage.length') == 3
    action(c,'reset').click()
    assert squares.count() == 0 and pieces.count() == 8
    for width in [1024,768,375,320]:
        page.set_viewport_size({'width':width,'height':900})
        for tab in tabs.all():
            tab.click()
            assert page.evaluate('document.documentElement.scrollWidth') == width
    assert page.evaluate("""() => {
      const host=document.createElement('div');
      document.body.append(host);
      const tool=MathLabCPA.create(host,{counts:{apple:2}});
      let changes=0;
      const off=tool.onChange(()=>changes++);
      const data=tool.getState();
      host.querySelector('[data-act=clear]').click();
      tool.restore(data);
      tool.updateConfig({showCount:false});
      off();
      tool.reset();
      const ok=tool.getState().items.length===2 && changes===3 && !host.querySelector('.cpa-info strong').textContent;
      tool.destroy();
      return ok && !host.children.length;
    }""")
    assert not errors, errors
    print('CPA mouse, tablet touch, storage, JSON, 3 scenes, API, layout and subpath passed')


if __name__ == '__main__':
    handler = partial(Pages, directory=str(ROOT))
    with ThreadingHTTPServer(('127.0.0.1',0),handler) as server, sync_playwright() as pw:
        threading.Thread(target=server.serve_forever,daemon=True).start()
        browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM') or shutil.which('chromium'))
        check(browser, f'http://127.0.0.1:{server.server_port}/MathLab/tools/cpa/demo.html')
        browser.close()
        server.shutdown()
