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
    p.set_default_timeout(7000)
    p.goto(url+'labs/winter/')
    click=p.click
    click('[href="w02/index.html"]')
    click('#next')
    click('#round')
    click('#next')
    assert '待分 10' in p.inner_text('#activity')
    assert p.input_value('.py-in')=='12\n2'
    click('[data-p=run]')
    p.wait_for_selector('[data-status=ok]',timeout=60000)
    assert '是' in p.inner_text('.py-out')
    click('#next')
    click('#options button:nth-child(5)')
    assert p.locator('.extra').count()==2
    click('#switchShape')
    assert p.locator('.array span:empty').count()==12
    for page,expected in [(4,[1,2,3]),(7,[1,2,3,4])]:
        p.evaluate(f'go({page})')
        for i in expected:
            click(f'#options button:nth-child({i})')
            click('#collect')
            click('#turn')
            click('#collect')
            assert p.locator('.pairbook b').count()==i
            assert p.locator('.array span').count()==(12 if page==4 else 24)
    p.evaluate('go(5)')
    p.fill('#total','0')
    click('#change')
    assert p.inner_text('#warn')
    click('#choices button:nth-child(5)')
    assert p.locator('.extra').count()==2
    click('#next')
    for _ in range(11): click('#tryNext')
    assert p.locator('.hit').count()==6
    assert p.is_disabled('#tryNext')
    p.evaluate('go(8)')
    click('#options button:nth-child(3)')
    assert '共 5 个' in p.text_content('#answer')
    p.evaluate('go(11)')
    click('#step')
    assert 'True' in p.inner_text('#condition')
    p.select_option('#rate','250')
    click('#play')
    p.wait_for_function('state.loop.i>=2')
    click('#play')
    i=p.evaluate('state.loop.i')
    p.wait_for_timeout(350)
    assert p.evaluate('state.loop.i')==i
    click('#resetLoop')
    click('#play')
    p.wait_for_function('state.loop.i===12')
    assert '1、2、3、4、6、12' in p.inner_text('#found')
    click('#play')
    click('#next')
    assert p.evaluate('clock===null')
    click('[data-p=run]')
    p.wait_for_selector('[data-status=ok]')
    assert p.inner_text('.py-out').split()==['1','2','3','4','6','12']
    click('#next')
    click('[data-level="0"]')
    click('#next')
    click('#batch')
    p.wait_for_function('state.work[0].batch')
    assert p.evaluate('state.work[0].batch.results.map(r=>r.out.trim().split("\\n"))')==[['1','2','3','4','6','12'],['1','17'],['1']]
    p.fill('.py-editor textarea','print(int(input()) + 100)')
    click('#batch')
    p.wait_for_function('state.work[0].batch.results[0].out.trim()==="112"')
    p.reload()
    p.evaluate('go(14)')
    assert '112' in p.inner_text('#runs pre')
    with p.expect_download(): click('#txt')
    for w in [360,390,768,1024,1280,1920]:
        p.set_viewport_size(dict(width=w,height=800))
        overflow=p.evaluate('''()=>Array.from({length:15},(_,i)=>i).filter(i=>{
          go(i);return main.scrollWidth>main.clientWidth+1
        })''')
        assert not overflow,(w,overflow)
    assert not errors,errors
    print('PASS W02: CPA, pairs, rotation, trials, animation, real Pyodide tests, persistence, download, six widths')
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
