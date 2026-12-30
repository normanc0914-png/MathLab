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
    p.set_default_timeout(12000)
    p.goto(url+'labs/winter/')
    click=p.click
    click('[href="w05/index.html"]')
    p.wait_for_selector(".winter-cover .copy")
    assert '数字拆解实验室' in p.inner_text('main')
    click('#next')
    click('#parts button:nth-child(2)')
    assert p.inner_text('#selection')=='2'
    click('#next')
    click('[data-goal="12"]')
    click('[data-piece="2"]')
    p.drag_and_drop('[data-piece="2"]','#tray')
    click('[data-piece="3"]')
    assert '积 = 12' in p.inner_text('.readout')
    click('#tray button:last-child')
    assert '积 = 4' in p.inner_text('.readout')
    click('#undo')
    assert '积 = 12' in p.inner_text('.readout')
    click('#next')
    def split(x,y):
        p.fill('#a',str(x))
        p.fill('#b',str(y))
        click('form button')
    split(1,12)
    assert '大于 1' in p.inner_text('#tip')
    split(3,5)
    assert '15' in p.inner_text('#tip')
    split(4,3)
    click('#next')
    assert p.locator('#tree .node').all_text_contents()==['12','3','4']
    click('#tree button')
    split(2,2)
    assert p.locator('.chips b').all_text_contents()==['2','2','3']
    click('#undo')
    click('#undo')
    split(2,6)
    split(2,3)
    assert p.locator('.chips b').all_text_contents()==['2','2','3']
    click('#next')
    click('[data-step="1"]')
    for _ in range(3):click('#together')
    assert p.locator('.chips b').all_text_contents()==['2','2','3','3']*3
    p.evaluate('go(8)')
    click('#finish')
    assert p.locator('#ladder span').all_text_contents()==['36','18','9','3']
    p.evaluate('go(10)')
    click('#finish')
    assert p.inner_text('#remaining')=='0'
    p.evaluate('go(11)')
    click('#step')
    click('#step')
    assert '12 // 5 = 2' in p.inner_text('#op')
    click('#next')
    click('#finish')
    assert p.inner_text('#remaining')=='3'
    assert p.locator('#output b').all_text_contents()==['2']*3
    p.evaluate('go(14)')
    for text in ['', '0','-3','2.6','1e2','1001']:
        p.fill('#original',text)
        click('form button')
        assert p.inner_text('#warning')
    click('[data-n="36"]')
    p.select_option('#rate','150')
    click('#play')
    p.wait_for_function('state.positions.main>=2')
    click('#play')
    i=p.evaluate('state.positions.main')
    p.wait_for_timeout(400)
    assert p.evaluate('state.positions.main')==i
    click('#reset')
    for _ in range(7):click('#step')
    assert p.inner_text('#remaining')=='18'
    assert p.inner_text('#candidate')=='2'
    click('#finish')
    assert p.inner_text('#endResult')=='36 = 2 × 2 × 3 × 3'
    click('[data-n="1"]')
    click('#finish')
    assert p.inner_text('#endResult')=='1没有质因数'
    click('#play')
    click('#next')
    assert p.evaluate('timer===null')
    click('#finish')
    assert '截停' in p.inner_text('#message')
    assert p.inner_text('#remaining')=='2'
    def status(s):p.wait_for_selector('[data-status="'+s+'"]',timeout=75000)
    status('ready')
    p.fill('.py-in','0')
    click('[data-p=run]')
    assert not p.eval_on_selector('.py-in','el=>el.validity.valid')
    p.fill('.py-in','12')
    click('[data-p=run]')
    status('running')
    click('[data-p=stop]')
    status('stopped')
    click('[data-p=run]')
    status('timeout')
    p.fill('.py-editor textarea',p.evaluate('solver'))
    click('[data-p=run]')
    status('ok')
    assert p.inner_text('.py-out').split()==['2','2','3']
    click('#next')
    click('[data-level="0"]')
    click('#next')
    click('#batch')
    p.wait_for_function('state.work[0].batch',timeout=70000)
    results=p.evaluate('state.work[0].batch.results')
    for r,x in zip(results,['2 2 3','2 3 3','2 2 3 3','1没有质因数','17','2 2 2 2'],strict=True):
        assert r['status']=='ok' and r['out'].split()==x.split(),r
    p.fill('.py-editor textarea','print(int(input())+400)')
    click('#batch')
    p.wait_for_function('state.work[0].batch.results[0].out.trim()==="412"')
    p.reload()
    p.wait_for_selector('.winter-cover')
    p.evaluate('go(17)')
    assert '436' in p.inner_text('#runs pre')
    for selector in ['#txt','[data-p=download]']:
        with p.expect_download() as dl:click(selector)
        assert '400' in dl.value.path().read_text()
    p.evaluate('go(4)')
    assert p.locator('#tree .hit').count()==3
    click('#notes')
    click('#close')
    click('#tools')
    click('#close')
    click('#pen')
    click('#end')
    click('#full')
    assert p.evaluate('document.body.classList.contains("present")')
    click('#full')
    for w in [360,390,768,1024,1280,1920]:
        p.set_viewport_size(dict(width=w,height=800))
        overflow=p.evaluate('''()=>Array.from({length:18},(_,i)=>i).filter(i=>{
          go(i);return main.scrollWidth>main.clientWidth+1
        })''')
        assert not overflow,(w,overflow)
    assert not errors,errors
    print('PASS W05: assembly, trees, while, bug, Python, export, six widths')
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
