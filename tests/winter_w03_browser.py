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
    click('[href="w03/index.html"]')
    p.wait_for_selector(".winter-cover .copy")
    assert '质数' not in p.inner_text('main')
    assert '数字身份研究所' in p.inner_text('main')
    for k in [1,2]:
        click('#next')
        assert p.locator('.review').count()==2
        for card in p.locator('.review').all():
            card.locator('button').first.click()
            assert not card.locator('p').is_visible()
            card.locator('summary').click()
            assert card.locator('p').is_visible()
        click('#clearReview')
        assert not p.locator('.review details[open]').count()
    click('#next')
    p.get_by_role('button',name='12',exact=True).click()
    p.fill('#width','3')
    click('form button')
    click('#record')
    click('#rotate')
    click('#record')
    assert p.locator('.hits b').all_text_contents()==['3','4']
    click('#next')
    assert p.locator('.leaf').count()==2
    click('#tryNext')
    click('#tryNext')
    click('#tryNext')
    assert p.locator('.leaf text').all_text_contents()==['1','2','3','4']
    assert p.locator('#candidates .miss').count()==1
    p.fill('#custom','0')
    click('form button')
    assert p.inner_text('#warn')
    click('#next')
    assert p.locator('[data-tree]').first.locator('.leaf').count()==4
    p.locator('[data-show]').first.click()
    assert p.locator('[data-tree]').first.locator('.leaf').count()==6
    p.locator('[data-study]').first.click()
    assert p.locator('.leaf').count()==4
    p.get_by_role('button',name='1',exact=True).click()
    click('#tryNext')
    assert p.locator('.leaf').count()==1
    assert p.is_disabled('#tryNext')
    click('#resetTree')
    assert p.locator('.leaf').count()==0
    p.evaluate('go(6)')
    assert '质数' not in p.inner_text('tbody')
    for j,name in enumerate(['质数','合数','质数','合数','既不是质数，也不是合数'],1):
        row=f'tbody tr:nth-child({j}) '
        click(row+'td:nth-child(3) button')
        click(row+'td:nth-child(5) button')
        assert p.inner_text(row+'td:nth-child(5)')==name
    p.evaluate('go(8)')
    assert p.locator('.caseCard').count()==9
    p.drag_and_drop('[data-number="1"]','[data-bin="0"]')
    assert p.locator('[data-bin="0"] [data-number="1"]').count()==1
    click('#checkCards')
    assert '请查看 1' in p.inner_text('#feedback')
    click('#inspect')
    assert p.locator('#evidence .leaf').count()==1
    click('#closeTree')
    for group,nums in enumerate([[2,3,7,17],[4,9,12,24],[1]]):
        for n in nums:
            click(f'[data-number="{n}"]')
            click(f'[data-bin="{group}"] .slot')
    click('#checkCards')
    assert '全部归档正确' in p.inner_text('#feedback')
    click('#undoCard')
    assert p.locator('.folder .caseCard').count()==8
    click('#next')
    assert p.input_value('.py-in')=='1'
    p.evaluate('go(11)')
    assert p.inner_text('#tally')=='0'
    click('#step')
    assert p.inner_text('#tally')=='1'
    p.get_by_role('button',name='9',exact=True).click()
    for i in range(1,10):
        click('#step')
        assert int(p.inner_text('#tally'))==sum(9%k==0 for k in range(1,i+1))
    click('#reset')
    p.select_option('#rate','240')
    click('#play')
    p.wait_for_function('state.trace.i>=1')
    click('#play')
    i=p.evaluate('state.trace.i')
    p.wait_for_timeout(380)
    assert i==p.evaluate('state.trace.i')
    click('#play')
    p.wait_for_function('state.trace.i===9')
    click('#next')
    for n,k in [(9,2),(2,1),(1,3)]:
        p.get_by_role('button',name=str(n),exact=True).click()
        for _ in range(k+1):click('#walk')
        assert p.locator(f'#branch{k}.taken').count()==1
    click('#next')
    assert p.input_value('.py-in')=='1'
    p.fill('.py-in','0')
    click('[data-p=run]')
    assert not p.eval_on_selector('.py-in','el=>el.validity.valid')
    p.fill('.py-in','17')
    click('[data-p=run]')
    p.wait_for_selector('[data-status=ok]',timeout=65000)
    assert p.inner_text('.py-out').strip()=='质数'
    click('#next')
    click('[data-level="0"]')
    click('#next')
    click('#batch')
    p.wait_for_function('state.work[0].batch',timeout=60000)
    assert p.evaluate('state.work[0].batch.results.map(x=>x.out.trim())')==['既不是质数，也不是合数','质数','合数','质数','合数']
    p.fill('.py-editor textarea','print(int(input()) + 200)')
    click('#batch')
    p.wait_for_function('state.work[0].batch.results.length===5&&state.work[0].batch.results[4].out.trim()==="224"')
    p.reload()
    p.evaluate('go(15)')
    assert '224' in p.inner_text('#runs pre')
    assert '200' in p.input_value('.py-editor textarea')
    for selector in ['#txt','[data-p=download]']:
        with p.expect_download():click(selector)
    p.evaluate('go(8)')
    assert p.locator('.folder .caseCard').count()==8
    click('#clearCards')
    assert p.locator('.folder .caseCard').count()==0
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
        overflow=p.evaluate('''()=>Array.from({length:16},(_,i)=>i).filter(i=>{
          go(i);return main.scrollWidth>main.clientWidth+1
        })''')
        assert not overflow,(w,overflow)
    assert not errors,errors
    print('PASS W03: CPAP, rotation, collection, classifications, counter, branches, real Python, work, toolbar, six widths')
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
