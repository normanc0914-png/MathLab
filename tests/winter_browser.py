"""Classroom interaction tests under the GitHub Pages prefix."""
from browser_acceptance import Pages, ROOT
from functools import partial
from http.server import ThreadingHTTPServer
from playwright.sync_api import sync_playwright
import threading, shutil, os

def check(p,url):
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('response',lambda r:errors.append(r.url) if r.status>=400 else None)
    p.set_default_timeout(8000)
    p.goto(url)
    def widths(lesson=False):
        for w,h in [(320,640),(375,812),(768,1024),(1024,768),(1280,720),(1920,1080)]:
            p.set_viewport_size(dict(width=w,height=h))
            assert p.evaluate('document.body.scrollWidth<=innerWidth+1'),w
            if lesson:
                assert p.evaluate('()=>[0,1,2,3,4,5].every(i=>{go(i);return main.scrollWidth<=main.clientWidth+1})'),w
    widths()
    click=p.click
    click('a[href="labs/winter/index.html"]')
    assert p.locator('.syllabus>div').count()==9
    widths()
    click('a[href="w01/index.html"]')
    p.wait_for_selector(".basket svg")
    assert p.locator('.basket svg').count()==12
    click('#full')
    p.wait_for_function('!!document.fullscreenElement')
    click('#next')
    click('#notes')
    assert not p.locator('#details details').evaluate('d=>d.open')
    click('#close')
    for i in range(3):
        p.locator('.presets button').nth(i).click()
        for _ in range([6,4,2][i]):
            click('#round')
        click('#verify')
        assert ['每人 6 个','每人 4 个','还剩 2 个'][i] in p.inner_text('.feedback')
    click('#undoDeal')
    click('[data-kid="4"]')
    assert p.locator('.pool svg').count()==2
    p.reload()
    click('#screen .row button:last-child')
    assert p.locator('.pool svg').count()==2
    def pair(n,a):
        p.fill('#v0',str(n))
        p.fill('#v1',str(a))
        click('#apply')
    pair(120,120)
    click('#round')
    assert p.locator('.people span svg').count()==120
    pair(12,0)
    assert p.inner_text('#error')
    click('#next')
    pair(12,5)
    assert p.locator('.pack:not(.rest)').count()==2 and p.locator('.rest i').count()==2
    assert not p.is_visible('#equation')
    click('#showMath')
    assert '12 ÷ 5 = 2 …… 2' in p.inner_text('#equation')
    click('#who')
    assert p.locator('.pack:not(.rest)').count()==5
    pair(1,120)
    assert p.locator('.rest i').count()==1
    for bad in ['',-2,0,1.5,121]:
        pair(bad,3)
        assert p.inner_text('#error')
    click('#next')
    assert not p.locator('#matrix [aria-pressed=true]').count()
    for b in p.locator('#matrix button').all():
        b.click()
    assert '1、2、3、4、6、12' in p.inner_text('#record')
    assert p.locator('details[open]').count()==0
    click('#next')
    for k in range(4):
        click(f'[data-task="{k}"]')
        pair(15,4)
        assert p.inner_text('#result pre')==['15 4','3','False','4 不是 15 的因数'][k]
    pair(1,0)
    assert p.inner_text('#error')
    pair(24,6)
    assert '6 是 24 的因数' in p.inner_text('#result pre')
    source=p.inner_text('#source')
    click('#next')
    assert '____' in p.input_value('#editor')
    p.fill('#editor',source)
    p.fill('#line0','3 是 12 的因数')
    p.fill('#reason','余数是零')
    click('[data-level="2"]')
    assert p.input_value('#line0')==''
    click('[data-level="1"]')
    p.reload()
    click('#screen .row button:last-child')
    assert p.input_value('#reason')=='余数是零'
    for selector,text in [('#py',source),('#txt','3 是 12 的因数')]:
        with p.expect_download() as d:
            click(selector)
        assert text in d.value.path().read_text()
    click('#tools')
    p.select_option('#choice','counter')
    assert p.is_visible('#work .mt')
    click('#close')
    widths(True)
    assert not errors,errors
    print('PASS W01 navigation, full screen, sharing, groups, records, lessons, persistence, downloads and widths')

if __name__=='__main__':
    with ThreadingHTTPServer(('127.0.0.1',0),partial(Pages,directory=str(ROOT))) as server,sync_playwright() as pw:
        threading.Thread(target=server.serve_forever,daemon=True).start()
        b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM') or shutil.which('chromium'))
        check(b.new_page(),f'http://127.0.0.1:{server.server_port}/MathLab/')
        b.close()
        server.shutdown()
