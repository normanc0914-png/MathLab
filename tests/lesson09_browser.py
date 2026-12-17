"""First lesson segment under a GitHub Pages style path."""
from browser_acceptance import Pages, ROOT
from functools import partial
from http.server import ThreadingHTTPServer
from playwright.sync_api import sync_playwright
import os, shutil, threading

def check(p,url):
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('response',lambda r:errors.append(r.url) if r.status>=400 else None)
    p.set_default_timeout(4500)
    p.goto(url)
    assert p.evaluate("document.querySelector('.scene').naturalWidth>0")
    p.click('#full')
    p.wait_for_function('!!document.fullscreenElement')
    p.click('[data-act=start]')
    p.keyboard.press('Space')
    assert p.evaluate('state.j')==1
    p.keyboard.press('ArrowLeft')
    assert p.evaluate('state.j')==0
    p.click('#teacher')
    assert not p.is_visible('details p')
    p.click('summary')
    assert '121' in p.inner_text('details p')
    p.click('#close')
    p.click('#menu')
    p.click('[data-page="5"]')
    p.click('[data-cell="0"]')
    p.click('[data-act=row]')
    assert p.evaluate('state.cells.length')==5
    p.click('[data-act=fill]')
    assert p.evaluate('state.cells.length')==15
    p.click('[data-act=empty]')
    assert not p.evaluate('state.cells.length')
    p.evaluate('go(5,5)')
    assert '15 cm²' in p.inner_text('.formula')
    p.locator('[data-range=w]').press('ArrowRight')
    assert '18 cm²' in p.inner_text('.formula')
    p.evaluate('go(6,4)')
    assert '121' in p.inner_text('.formula')
    p.evaluate('go(9,3)')
    p.click('[data-act=cut]')
    assert not p.is_visible('.cut-stats')
    p.check('#stats')
    assert '25' in p.inner_text('.mt-measures')
    for mode in ['cut','geometry','area','fractions','counter','line','sample']:
        p.select_option('#choice',mode)
        assert p.locator('.mt:visible').count()==1
    p.click('#close')
    p.click('[data-act=draw]')
    p.mouse.move(810,320)
    p.mouse.down()
    p.mouse.move(810,440,steps=6)
    p.mouse.up()
    p.click('#undo')
    assert p.locator('#ink polyline').count()==0
    p.click('#redo')
    p.click('#end')
    p.click('#next')
    assert p.locator('#ink polyline').count()==0
    p.click('#prev')
    assert p.locator('#ink polyline').count()==1
    p.reload()
    p.click('[data-act=resume]')
    assert p.locator('#ink polyline').count()==1
    for j in [7,9,10]:
        p.evaluate(f'go(9,{j})')
        assert '25' in p.inner_text('.formula')
    for w,h in [(1920,1080),(1366,768),(1280,720),(1024,768),(768,1024),(375,812),(320,640)]:
        p.set_viewport_size(dict(width=w,height=h))
        assert p.evaluate("""()=>topics.every((t,i)=>t.lines.every((_,j)=>{
          go(i,j);
          return main.scrollWidth<=main.clientWidth+1 && (innerWidth<950||main.scrollHeight<=main.clientHeight+1)
            && document.body.scrollWidth<=innerWidth;
        }))"""),w
    assert not errors,errors
    print('PASS lesson 09 V2',p.evaluate('topics.reduce((n,t)=>n+t.lines.length,0)'),'frames, 7 sizes')

if __name__=='__main__':
    with ThreadingHTTPServer(('127.0.0.1',0),partial(Pages,directory=str(ROOT))) as server,sync_playwright() as pw:
        threading.Thread(target=server.serve_forever,daemon=True).start()
        b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM') or shutil.which('chromium'))
        check(b.new_page(),f'http://127.0.0.1:{server.server_port}/MathLab/labs/school/grade3/lesson09/index.html')
        b.close()
        server.shutdown()
