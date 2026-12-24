"""Exercise the polyomino lesson through the same subdirectory as GitHub Pages."""
from browser_acceptance import Pages, ROOT
from functools import partial
from http.server import ThreadingHTTPServer
from playwright.sync_api import sync_playwright
import threading, shutil, os

def check(p,url):
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('response',lambda r:errors.append(r.url) if r.status>=400 else None)
    p.set_default_timeout(6000)
    p.goto(url)
    p.click('a[href="lesson02/index.html"]')
    def act(x):
        p.click('#mount [data-poly="'+x+'"]')
    def grid(x,y):
        return p.locator('#mount .po-canvas svg').evaluate("""(s,[x,y])=>{
          let a=new DOMPoint(x+.5,y+.5).matrixTransform(s.getScreenCTM());return [a.x,a.y]}""",[x,y])
    def tap(x,y):
        p.mouse.click(*grid(x,y))
    def state():
        return p.evaluate('[...boards.values()].find(b=>b.host.isConnected).api.getState()')
    def tab(n):
        p.click(f'[data-variant="{n}"]')
    p.click('#full')
    p.wait_for_function('!!document.fullscreenElement')
    assert p.locator('.castle svg').is_visible()
    assert not p.locator('#mount').count()
    assert p.locator('#prev').is_visible() and p.locator('#prev').is_disabled()
    p.click('#next')
    p.click('#prev')
    p.click('[data-act=start]')
    assert p.locator('.models figure').count()==3
    assert not p.locator('#mount').is_visible()
    p.click('#hint')
    assert p.locator('#clue').is_visible()
    p.click('#answer')
    assert '直角' in p.inner_text('#details')
    p.click('#close')
    p.click('#practice')
    assert state()['w']==state()['h']==11 and not state()['pieces']
    tap(4,2)
    for i,n in enumerate([36,38,34]):
        p.click(f'#sample [data-picture="{i}"]')
        assert p.locator('#sample [data-brick]').count()==n
        assert len(state()['pieces'])==1
        assert p.evaluate("[...document.querySelectorAll('[data-group]')].reduce((a,b)=>a+Number(b.dataset.count),0)")==n
        assert p.inner_text('.sum label:last-child button')=='?'
        p.click('.sum label:last-child button')
        assert p.inner_text('.sum label:last-child button')==str(n)
    p.click('#addArt')
    assert p.inner_text('#pictureSum>button')=='?'
    p.click('#pictureSum>button')
    assert p.inner_text('#pictureSum>button')=='70'
    p.select_option('[aria-label="左边图案"]','机器人')
    assert p.inner_text('#pictureSum>button')=='?'
    p.click('#pictureSum>button')
    assert p.inner_text('#pictureSum>button')=='74'
    p.click('#close')
    tap(5,2)
    act('select')
    tap(4,2)
    act('split')
    assert len(state()['pieces'])==2
    tap(4,2)
    tap(5,2)
    act('join')
    act('cw')
    assert state()['pieces'][0]['cells']==[[4,2],[4,3]]
    p.mouse.move(*grid(4,2))
    p.mouse.down()
    p.mouse.move(*grid(2,1),steps=4)
    p.mouse.up()
    assert state()['pieces'][0]['cells']==[[2,1],[2,2]]
    act('copy')
    assert len(state()['pieces'])==2
    act('delete')
    act('undo')
    assert len(state()['pieces'])==2
    act('redo')
    assert len(state()['pieces'])==1
    p.keyboard.press('ArrowRight')
    p.click('#rotate')
    assert p.locator('.predict').is_visible() and p.locator('.pairs svg').count()==1
    p.click('#transform')
    assert 'rotate' in p.locator('.pairs svg').last.get_attribute('style')
    p.click('#mirror')
    assert p.locator('.predict').is_visible() and p.locator('.pairs svg').count()==1
    p.click('#transform')
    assert 'scaleX' in p.locator('.pairs svg').last.get_attribute('style')
    p.click('#reset')
    assert p.locator('.pairs figure:visible').count()==3
    p.click('#practice')
    tab(2)
    act('test')
    assert '不算' in p.inner_text('.po-msg')
    p.click('#next')
    p.click('#hint')
    assert p.locator('.po-board circle').count()==6
    assert p.inner_text('.missing')=='?'
    p.click('#hint')
    tap(6,2)
    act('collect')
    act('reset')
    tap(3,2)
    act('collect')
    assert '完全重合' in p.inner_text('.po-demo')
    p.click('#next')
    act('hint')
    assert p.locator('.po-board circle').count()==8
    tap(7,2)
    act('collect')
    tab(1)
    assert len(state()['found'])==1
    act('one')
    assert p.locator('.po-gallery svg').count()==1
    act('all')
    assert p.locator('.po-gallery svg').count()==5
    p.click('#next')
    act('all')
    assert p.locator('.po-gallery svg').count()==12
    tap(8,2)
    act('collect')
    for step in [4,3,2]:
        if step!=4:
            p.click('#prev')
        before=state()
        assert len(before['found'])==1
        act('clearAlbum')
        act('cancelClear')
        assert state()==before
        act('clearAlbum')
        act('confirmClear')
        assert state()==dict(before,found=[])
        assert p.locator('[data-poly=clearAlbum]').is_disabled()
        assert not p.locator('.po-gallery, .po-shelf svg, .po-demo svg').count()
        act('undo')
        assert state()==before
        act('redo')
        assert state()==dict(before,found=[])
        if step!=2:
            act('undo')
    p.reload()
    p.click('#resume')
    assert not state()['found']
    act('collect')
    assert len(state()['found'])==1
    for step in [3,4]:
        p.click('#next')
        assert len(state()['found'])==1
    p.click('#next')
    act('stamp:0')
    tap(3,0)
    assert '边界' in p.inner_text('.po-msg')
    tap(0,0)
    act('stamp:4')
    tap(2,0)
    act('stamp:0')
    tap(0,1)
    assert '拼好了' in p.inner_text('.po-head')
    assert p.evaluate('document.querySelector("#coverage").position')==1
    tab(3)
    act('stamp:0')
    for row in range(4):
        tap(0,row)
    assert '拼好了' in p.inner_text('.po-head')
    p.click('[data-type="4"]')
    p.click('#answer')
    assert '无法' in p.inner_text('#details')
    p.click('#close')
    act('answer')
    assert '无法铺满' in p.inner_text('.po-demo')
    assert not state()['pieces']
    p.click('#next')
    tap(3,3)
    act('files')
    p.fill('[aria-label="作品名称"]','星空')
    act('save')
    act('wipe')
    p.reload()
    p.click('#resume')
    act('files')
    p.select_option('[aria-label="本机作品"]','0')
    act('load')
    assert state()['pieces'][0]['cells']==[[3,3]]
    act('files')
    with p.expect_download() as download:
        act('png')
    assert download.value.path().read_bytes().startswith(b'\x89PNG')
    p.click('#exhibit')
    assert p.locator('.showcase svg').is_visible()
    p.click('#close')
    p.click('#menu')
    p.click('#teacher')
    p.click('#details summary')
    assert '易错点' in p.inner_text('#details')
    p.click('#close')
    p.click('#menu')
    p.click('[data-page="3"]')
    assert len(state()['found'])==1
    assert not p.locator('.po-gallery').count()
    p.click('#tools')
    p.select_option('#choice','poly')
    assert p.locator('#work .po-board').is_visible()
    p.click('#close')
    for w,h in [(1920,1080),(1280,720),(1024,768),(768,1024),(375,812),(320,640)]:
        p.set_viewport_size(dict(width=w,height=h))
        assert p.evaluate("""()=>{home();return main.scrollWidth<=main.clientWidth+1&&course.every((_,i)=>{go(i);return main.scrollWidth<=main.clientWidth+1&&document.body.scrollWidth<=innerWidth})}"""),w
        p.evaluate('go(0)')
        p.click('#practice')
        assert p.evaluate('main.scrollWidth<=main.clientWidth+1'),w
    p.goto(url+'../../../tools/math/demo.html#poly')
    p.select_option('.po select[data-mode]',index=1)
    assert p.locator('.po-shelf').is_visible()
    assert p.evaluate("""()=>{const host=document.createElement("div"),a=MathLabTools.create(host,"poly",{initial:{pieces:[{cells:[[0,0]],color:1}]}});
        const json=a.exportJSON();host.querySelector("[data-poly=wipe]").click();a.importJSON(json);
        const ok=a.exportJSON()===json; a.destroy();return ok&&!host.children.length}""")
    assert not errors,errors
    print('PASS Lesson02 classroom, fullscreen, shapes, fill, history, storage, PNG, toolbox, six widths')
if __name__=='__main__':
    with ThreadingHTTPServer(('127.0.0.1',0),partial(Pages,directory=str(ROOT))) as server,sync_playwright() as pw:
        threading.Thread(target=server.serve_forever,daemon=True).start()
        b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM') or shutil.which('chromium'))
        check(b.new_page(),f'http://127.0.0.1:{server.server_port}/MathLab/labs/school/grade3/')
        b.close()
        server.shutdown()
