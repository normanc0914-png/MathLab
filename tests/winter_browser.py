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
                assert p.evaluate('()=>Array.from({length:15},(_,k)=>k).every(i=>{go(i);return main.scrollWidth<=main.clientWidth+1})'),w
    widths()
    click=p.click
    click('a[href="labs/winter/index.html"]')
    assert p.locator('.syllabus>div').count()==8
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
    def next_page():
        click('#next')
    def drag(source,target):
        a=p.locator(source).first
        b=p.locator(target).first
        a.drag_to(b)
    def pair(n,a):
        p.fill('#v0',str(n))
        p.fill('#v1',str(a))
        click('#apply')
    drag('.pool svg','[data-bin="0"]')
    assert p.locator('.pool svg').count()==11
    click('#verify')
    assert '调一调' in p.inner_text('.feedback')
    next_page()
    pair(12,5)
    click('#round')
    click('#round')
    click('#verify')
    assert '剩 2' in p.inner_text('.feedback')
    next_page()
    assert p.locator('.morph .pack:not(.rest) i').count()==10
    assert p.locator('.morph .rest i').count()==2
    coords=lambda:p.locator('.morph i').evaluate_all('nodes=>nodes.map(n=>[n.offsetLeft,n.offsetTop])')
    before=coords()
    click('#convert')
    assert coords()==before and p.locator('.converted i').count()==12
    click('#prev')
    assert p.locator('.pool svg').count()==2
    pair(12,3)
    click('#round')
    pair(12,5)
    assert p.locator('.pool svg').count()==2
    next_page()
    next_page()
    click('#per')
    for bad in ['',-2,0,1.5,121]:
        pair(bad,3)
        assert p.inner_text('#error')
    pair(12,5)
    drag('.manual .rest i','.manual button.pack')
    assert p.locator('.manual .rest i').count()==11
    click('#arrange')
    assert p.locator('.pack:not(.rest)').count()==2 and p.locator('.rest i').count()==2
    click('#who')
    click('#arrange')
    assert p.locator('.pack:not(.rest)').count()==5
    next_page()
    click('[data-total="17"]')
    next_page()
    assert p.locator('.fruit svg').count()==34
    assert not p.is_visible('.equation h2')
    click('[data-reveal="5"]')
    assert '17 ÷ 5 = 3 …… 2' in p.inner_text('.equation:last-child h2')
    next_page()
    assert not p.locator('#matrix [aria-pressed=true]').count()
    for b in p.locator('#matrix button').all():
        b.click()
    assert '1、2、3、4、6、12' in p.inner_text('#record')
    next_page()
    assert p.locator('.sheet details').count()==4 and not p.locator('details[open]').count()
    next_page()
    assert '123456' in p.inner_text('.giant')
    click('#preload')
    next_page()
    code='.py-editor textarea'
    assert p.input_value('.py-in')=='17\n5'
    def wait_state(s):
        p.wait_for_selector(f'[data-status="{s}"]',timeout=65000)
    def run(text,expected,s='ok'):
        p.fill(code,text)
        click('[data-p=run]')
        wait_state(s)
        got=p.text_content('.py-out')+p.text_content('.py-err')
        assert expected in got,(expected,got[:180])
    wait_state('ready')
    run('print(int(input()) + int(input()))','22')
    run('print(int(input()) * int(input()))','85')
    run('if True print(8)','SyntaxError','error')
    run('print(3/0)','ZeroDivisionError','error')
    run('import sys\nprint("debug",file=sys.stderr)','debug')
    run('print("A"*13000)','A','limit')
    wait_state('limit')
    run('print(42)','42')
    p.fill(code,'while True: pass')
    click('[data-p=run]')
    wait_state('running')
    click('[data-p=stop]')
    wait_state('stopped')
    run('print(7*7)','49')
    run('while True: pass','超时','timeout')
    run('print(6*7)','42')
    p.fill(code,'if True:')
    p.locator(code).press('End')
    p.locator(code).press('Enter')
    assert p.input_value(code).endswith('\n    ')
    p.set_input_files('.python [type=file]',{'name':'test.py','mimeType':'text/plain','buffer':b'print(9123)'})
    p.wait_for_function('document.querySelector(".py-editor textarea").value==="print(9123)"')
    click('[data-p=reset]')
    assert 'input(' in p.input_value(code)
    next_page()
    click('#equal')
    click('[data-p=run]')
    wait_state('ok')
    assert 'False' in p.inner_text('.py-out')
    next_page()
    source=p.input_value(code)
    for n,a in [(12,3),(15,4),(24,6)]:
        p.fill('.py-in',f'{n}\n{a}')
        run(source,f'{a} '+('不是' if n%a else '是')+f' {n} 的因数')
    next_page()
    assert '____' in p.input_value(code)
    custom=source+'\nprint("proof", n % a)'
    p.fill(code,custom)
    p.fill('#reason','余数为零')
    click('[data-level="2"]')
    assert p.input_value('#reason')==''
    click('[data-level="1"]')
    next_page()
    assert p.input_value(code)==custom
    click('#batch')
    p.wait_for_function('document.querySelector("#runs pre").textContent.includes("proof 3")')
    assert p.inner_text('#runs pre').count('proof 0')==2
    assert not p.locator('#runs details').evaluate('d=>d.open')
    p.reload()
    click('#screen .row button:last-child')
    assert p.input_value('#reason')=='余数为零'
    for selector,text in [('[data-p=download]',custom),('#txt','proof 3')]:
        with p.expect_download() as d:
            click(selector)
        assert text in d.value.path().read_text()
    click('#tools')
    p.select_option('#choice','counter')
    assert p.is_visible('#work .mt')
    click('#close')
    p.evaluate("engine.stop()")
    p.route('**/worker.js',lambda r:r.abort())
    p.evaluate('go(10)')
    wait_state('failed')
    p.unroute('**/worker.js')
    click('[data-p=load]')
    wait_state('ready')
    run('print(1818)','1818')
    widths(True)
    assert not errors,errors
    print('PASS W01 CPAP, drag, transfer, Pyodide I/O, errors, stop/restart, batch, persistence, exports, six widths')

if __name__=='__main__':
    with ThreadingHTTPServer(('127.0.0.1',0),partial(Pages,directory=str(ROOT))) as server,sync_playwright() as pw:
        threading.Thread(target=server.serve_forever,daemon=True).start()
        b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM') or shutil.which('chromium'))
        p=b.new_page()
        prefix=f'http://127.0.0.1:{server.server_port}/MathLab/'
        p.context.route('**/*',lambda r:r.continue_() if r.request.url.startswith(prefix) else r.abort())
        check(p,prefix)
        b.close()
        server.shutdown()
