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
    click('[href="w04/index.html"]')
    p.wait_for_selector(".winter-cover .copy")
    assert '百数表寻宝计划' in p.inner_text('main')
    for count in [3,2]:
        click('#next')
        assert p.locator('.quiz section').count()==count
        p.locator('.quiz button').first.click()
        assert not p.locator('.quiz p').first.is_visible()
        p.locator('.quiz summary').first.click()
        assert p.locator('.quiz p').first.is_visible()
        click('#retry')
        assert not p.locator('.quiz [aria-pressed=true]').count()
    click('#next')
    click('[data-card="2"]')
    p.drag_and_drop('[data-card="3"]','#stash')
    assert p.locator('#stash button').all_text_contents()==['2','3']
    click('#next')
    assert p.locator('#board button').count()==100
    click('#inspect')
    click('#board button:nth-child(9)')
    assert '1、3、9' in p.inner_text('#clue')
    click('#board button:nth-child(9)')
    click('#check')
    assert p.locator('#board .wrong').count()==1
    click('#board button:nth-child(9)')
    click('#missing')
    assert p.locator('#stash button').all_text_contents()==['2','3','5']
    click('#next')
    click('#step')
    assert '既不是' in p.inner_text('#reading')
    click('#play')
    p.wait_for_function('state.scan>=2')
    click('#play')
    before=p.evaluate('state.scan')
    p.wait_for_timeout(720)
    assert p.evaluate('state.scan')==before
    click('#reset')
    click('#finish')
    assert p.locator('#detected b').count()==25
    click('#next')
    assert p.locator('#gap option').count()==24
    assert p.locator('#ruler circle').count()==25
    p.select_option('#gap',index=1)
    assert '5 − 3 = 2' in p.inner_text('#distance')
    click('#next')
    assert '25' in p.inner_text('#scope')
    click('#next')
    assert p.locator('.chart b').all_text_contents()==list('4422322321')
    click('.chart button:last-child')
    assert '97' in p.inner_text('#info')
    p.evaluate('go(11)')
    click('#step')
    assert 'n = 2' in p.inner_text('#number')
    click('#finish')
    assert '100' in p.inner_text('#number')
    p.evaluate('go(13)')
    click('#round')
    assert p.inner_text('#printed')=='2'
    click('#step')
    assert p.inner_text('#varn')=='3'
    assert p.inner_text('#vars')=='2'
    click('#step')
    assert p.inner_text('#vars')=='0'
    assert 's = 0' in p.inner_text('.lit')
    click('#round')
    assert p.inner_text('#printed')=='2、3'
    p.select_option('#rate','150')
    click('#play')
    p.wait_for_function('state.trace.n===4')
    click('#next')
    assert p.evaluate('timer===null')
    click('#watch')
    click('#watch')
    assert '2 变为 4' in p.inner_text('#log')
    def run():
        click('[data-p=run]')
        p.wait_for_selector('[data-status=ok]',timeout=70000)
        return p.inner_text('.py-out').split()
    assert run()==['2']
    p.fill('.py-editor textarea',p.evaluate('nestedCode.replace("101","11")'))
    assert run()==['2','3','5','7']
    click('#next')
    click('[data-level="0"]')
    click('#next')
    click('#batch')
    p.wait_for_function('state.work[0].batch',timeout=70000)
    results=p.evaluate('state.work[0].batch.results')
    for r,m in zip(results,[10,30,100,1],strict=True):
        assert r['status']=='ok'
        assert list(map(int,r['out'].split()))==[n for n in range(2,m+1) if all(n%i for i in range(2,n))]
    p.fill('.py-editor textarea','print(int(input())+321)')
    click('#batch')
    p.wait_for_function('state.work[0].batch.results[0].out.trim()==="331"')
    p.reload()
    p.wait_for_selector('.winter-cover')
    p.evaluate('go(16)')
    assert '421' in p.inner_text('#runs pre')
    assert '321' in p.input_value('.py-editor textarea')
    for selector in ['#txt','[data-p=download]']:
        with p.expect_download() as dl:click(selector)
        assert '321' in dl.value.path().read_text()
    p.evaluate('go(4)')
    assert p.locator('#stash button').count()==3
    click('#clear')
    assert p.locator('#stash button').count()==0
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
        overflow=p.evaluate('''()=>Array.from({length:17},(_,i)=>i).filter(i=>{
          go(i);return main.scrollWidth>main.clientWidth+1
        })''')
        assert not overflow,(w,overflow)
    assert not errors,errors
    print('PASS W04: quiz, cards, grid, scanner, axis, chart, loops, Python, export, six widths')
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
