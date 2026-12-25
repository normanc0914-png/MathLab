"""Exercise the grade 3 review through the same subdirectory as GitHub Pages."""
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
    p.click('a[href="lesson01/index.html"]')
    def act(x):
        p.click('[data-do="'+x+'"]')
    p.click('#full')
    p.wait_for_function('!!document.fullscreenElement')
    p.keyboard.press('ArrowRight')
    act('pattern:1')
    assert '600' not in p.inner_text('.sums')
    act('patternRow:7')
    assert '600' in p.inner_text('.sums')
    p.locator('#a').press('ArrowRight')
    act('patternResult')
    assert '610' in p.inner_text('.box')
    assert not p.locator('header #teacher').count()
    p.click('#menu')
    assert '分钟' not in p.inner_text('body')
    p.click('#teacher')
    assert not p.locator('details').first.evaluate('el=>el.open')
    p.click('#close')
    p.click('#pen')
    p.mouse.move(400,300)
    p.mouse.down()
    p.mouse.move(550,410,steps=5)
    p.mouse.up()
    p.click('#end')
    p.click('#tools')
    p.select_option('#choice','counter')
    p.click('[data-action="add:3"]')
    with p.expect_download() as download:
        p.click('#export')
    p.click('#close')
    p.click('#next')
    assert not p.locator('#ink polyline').count()
    p.click('#tools')
    p.check("#stats")
    assert '299' not in p.inner_text('#work')
    p.locator('#file').set_input_files(download.value.path())
    p.get_by_text('299',exact=True).first.wait_for()
    p.click('#close')
    act('card:2')
    act('pick:1')
    act('pick:2')
    act('combine')
    assert '148' in p.inner_text('.result')
    p.click('#next')
    assert '正方形' in p.inner_text('.mirrors h2')
    for k in range(4):
        act('shape:'+str(k))
        assert p.locator('[data-pixel][aria-pressed=true]').count()==0
        act('correct')
        assert '完全重合' in p.inner_text('.result')
        act('backPaint')
        assert not p.evaluate('drawing().paint')
        if k!=3:p.click('[data-pixel="55"]')
    act('shape:0')
    assert p.evaluate('drawing().paint')==[55]
    act('clearPaint')
    act('shape:1')
    assert p.evaluate('drawing().paint')==[55]
    act('shape:3')
    p.click('[data-pixel="5"]')
    assert p.evaluate('drawing().paint.length')==1
    act('backPaint')
    assert not p.evaluate('drawing().paint')
    start=p.locator('[data-pixel="5"]').bounding_box()
    p.mouse.move(start['x']+6,start['y']+6)
    p.mouse.down()
    p.mouse.move(start['x']+6,start['y']+6+start['height']*3,steps=16)
    p.mouse.up()
    assert p.evaluate('drawing().paint.length')==4
    act('correct')
    assert p.evaluate('target().every(k=>drawing().paint.includes(k))')
    act('clearPaint')
    p.click('#next')
    for i,r,v in [(0,9,81),(1,2,6)]:
        act('power:'+str(i))
        act('mode:1')
        assert p.locator('#array circle').count()==(81 if not i else 21)
        act('mode:2')
        p.fill('#answer input:first-of-type',str(r))
        p.fill('#answer input:last-of-type',str(v))
        p.click('#answer button')
        assert '正确' in p.inner_text('#feedback')
    p.fill('#groups input:first-of-type','8')
    p.click('#groups button')
    act('show:power')
    assert '9' in p.inner_text('[data-do="show:power"]')
    assert p.locator('#array circle').count()==24
    p.click('#next')
    act('vertical:1')
    for index,result in [(0,'1001'),(1,'525')]:
        act('sum:'+str(index))
        for _ in range(p.evaluate('MathLabColumns(...state.calc).length-1')):
            act('step:1')
        assert result in p.inner_text('.pair p')
        act('step:-1')
        act('step:0')
        assert p.evaluate('state.step')==0
    p.click('#next')
    point=p.locator('[data-point="1"]')
    assert '直角' in p.inner_text('.angles')
    point.press('ArrowDown')
    assert '钝角' in p.inner_text('.angles')
    box=point.bounding_box()
    x,y=box['x']+box['width']/2,box['y']+box['height']/2
    p.mouse.move(x,y)
    p.mouse.down()
    p.mouse.move(x,y-p.locator('.mt-grid').bounding_box()['width']/664*100,steps=6)
    p.mouse.up()
    assert '锐角' in p.inner_text('.angles')
    act('count:1')
    for triple in ['012','210','013','014','023','024','034','123']:
        act('deselect')
        for k in triple:act('vertex:'+k)
        act('record')
    assert p.evaluate('state.found.length')==6
    p.click('#next')
    assert p.locator('#screen details').count()==5
    act('home:1')
    assert p.locator('#screen details').count()==5
    p.reload()
    assert p.evaluate('state.i===7&&state.found.length===6&&state.drawings[1].paint[0]===55')
    p.click('#menu')
    p.click('[data-page="1"]')
    assert p.locator('#ink polyline').count()==1
    for w,h in [(1920,1080),(1280,720),(1024,768),(768,1024),(375,812),(320,640)]:
        p.set_viewport_size(dict(width=w,height=h))
        assert p.evaluate("""()=>stages.every((_,i)=>{go(i);return main.scrollWidth<=main.clientWidth+1&&document.body.scrollWidth<=innerWidth})"""),w
    assert not errors,errors
    print('PASS Lesson01: eight sections, full screen, board, JSON, symmetry, grouping, columns, geometry, persistence, six widths')

if __name__=='__main__':
    with ThreadingHTTPServer(('127.0.0.1',0),partial(Pages,directory=str(ROOT))) as server,sync_playwright() as pw:
        threading.Thread(target=server.serve_forever,daemon=True).start()
        b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM') or shutil.which('chromium'))
        check(b.new_page(),f'http://127.0.0.1:{server.server_port}/MathLab/labs/school/grade3/')
        b.close()
        server.shutdown()
