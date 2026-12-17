"""Exercise the shared math tools in Chromium with mouse, touch and keyboard."""
from browser_acceptance import Pages, ROOT
from functools import partial
from http.server import ThreadingHTTPServer
from playwright.sync_api import sync_playwright
import os
import shutil
import threading


def check(page, url):
    page.set_default_timeout(4500)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('response',lambda r:errors.append(r.url) if r.status>=400 else None)
    page.goto(url)
    session=page.context.new_cdp_session(page)
    box=page.locator('.mt:visible')

    def act(action):
        box.locator(f'[data-action="{action}"]').click()

    def command(cmd):
        box.locator(f'[data-cmd="{cmd}"]').click()

    def tab(name):
        page.locator('#tools').get_by_text(name,exact=True).click()
        box.get_by_role('heading',name=name,exact=True).wait_for()

    def slide(key,n):
        slider=box.locator(f'[data-action="{key}"]')
        while int(slider.input_value())!=n:
            current=int(slider.input_value())
            slider.press('ArrowRight' if current<n else 'ArrowLeft')
            assert int(slider.input_value())!=current

    def drag(i,u,v,touch):
        box.locator('.mt-grid').scroll_into_view_if_needed()
        rect=box.locator(f'[data-point="{i}"]').bounding_box()
        x,y=rect['x']+rect['width']/2,rect['y']+rect['height']/2
        step=box.locator('.mt-grid').bounding_box()['width']*50/664
        if touch:
            for event,points in [('touchStart',[dict(x=x,y=y)]),
                                 ('touchMove',[dict(x=x+u*step,y=y+v*step)]),('touchEnd',[])]:
                session.send('Input.dispatchTouchEvent',dict(type=event,touchPoints=points))
        else:
            page.mouse.move(x,y)
            page.mouse.down()
            page.mouse.move(x+u*step,y+v*step,steps=4)
            page.mouse.up()

    assert not page.locator('#teacher,.mt-task,[data-cmd=check],[data-cmd=again]').count()
    svg=box.locator('.cut-board')
    def gesture(a,b=None,touch=False):
        svg.scroll_into_view_if_needed()
        def point(coords):
            return svg.evaluate('''(svg,[x,y])=>{
              const p=new DOMPoint(x*40,y*40).matrixTransform(svg.getScreenCTM());
              return {x:p.x,y:p.y};
            }''',coords)
        start=point(a)
        if touch:
            session.send('Input.dispatchTouchEvent',dict(type='touchStart',touchPoints=[start]))
            if b:
                session.send('Input.dispatchTouchEvent',dict(type='touchMove',touchPoints=[point(b)]))
            session.send('Input.dispatchTouchEvent',dict(type='touchEnd',touchPoints=[]))
        else:
            page.mouse.move(**start)
            page.mouse.down()
            if b:
                page.mouse.move(**point(b),steps=4)
            page.mouse.up()

    def mode(name):
        box.locator(f'[data-mode="{name}"]').click()

    def draft(action):
        box.locator('[data-'+action+']').click()

    mode('create')
    assert not svg.locator('polygon').count()
    for xy in [[2,1],[6,1],[6,4],[10,4],[10,7],[2,7]]:
        gesture(xy)
    draft('apply')
    assert '36 平方单位' in box.inner_text()
    assert box.locator('[data-mode=outline]').get_attribute('aria-pressed')=='true'
    for xy in [[3,2],[5,2],[5,4],[3,4]]:
        gesture(xy)
    draft('apply')
    assert '余块 1 · 32' in box.inner_text() and '图块 2 · 4' in box.inner_text()
    command('undo')
    mode('create')
    box.locator('[data-append]').check()
    for xy in [[12,2],[14,2],[14,4],[12,4]]:
        gesture(xy,touch=True)
    draft('apply')
    assert svg.locator('polygon').count()==2 and '40 平方单位' in box.inner_text()
    command('undo')
    assert '36 平方单位' in box.inner_text()
    command('reset')
    for xy in [[6,3],[10,3],[10,6],[6,6]]:
        gesture(xy)
    assert svg.locator('[data-pin]').count()==4
    assert svg.locator('polygon').count()==1 and '1 块' in box.inner_text()
    assert "第 2 步" in box.inner_text()
    draft('back')
    assert svg.locator('[data-pin]').count()==3
    gesture([6,6])
    draft('apply')
    assert svg.locator('[fill-rule=evenodd]').count()==1
    assert '余块 1 · 28' in box.inner_text() and '图块 2 · 12' in box.inner_text()
    command('undo')
    assert not svg.locator('[fill-rule=evenodd]').count()
    command('redo')
    gesture([8,4],[14,4])
    assert svg.locator('polygon').get_attribute('points').startswith('480,120')
    page.reload()
    assert svg.locator('[fill-rule=evenodd]').count()==1
    assert svg.locator('polygon').get_attribute('points').startswith('480,120')
    command('reset')
    for xy in [[6,3],[10,6],[10,3],[6,6]]:
        gesture(xy)
    draft('apply')
    assert svg.locator('[data-pin]').count()==4 and '交叉' in box.inner_text()
    draft('cancel')
    assert not svg.locator('[data-pin]').count()
    page.set_viewport_size({'width':375,'height':900})
    box.locator('[data-border]').check()
    for xy in [[10,2],[10,4],[12,4]]:
        gesture(xy,touch=True)
    draft('apply')
    assert '余块 1 · 36' in box.inner_text() and '图块 2 · 4' in box.inner_text()
    command('reset')
    page.set_viewport_size({'width':1280,'height':960})
    mode('slice')
    gesture([8,0],[8,9])
    assert svg.locator('polygon').count()==2 and '40 平方单位' in box.inner_text()
    command('undo')
    assert svg.locator('polygon').count()==1
    command('redo')
    mode('label')
    field=box.locator('.cut-editor input')
    field.fill('3.5')
    gesture([6,4])
    mark=svg.locator('[data-mark]')
    assert mark.text_content().strip()=='3.5'
    mode('move')
    gesture([5,5],[3,5])
    assert mark.get_attribute('transform')=='translate(160,160)'
    mode('label')
    gesture([4,4])
    field.fill('1/2')
    box.locator('[data-edit]').click()
    assert mark.text_content().strip()=='1/2'
    gesture([4,4],[4,5])
    assert mark.get_attribute('transform')=='translate(160,200)'
    gesture([4,5])
    box.locator('[data-remove]').click()
    assert not mark.count()
    command('undo')
    page.reload()
    assert mark.text_content().strip()=='1/2'
    with page.expect_download() as download:
        page.click('#export')
    file=download.value.path()
    command('reset')
    page.locator('#file').set_input_files(file)
    page.get_by_text('作品已导入').wait_for()
    assert mark.text_content().strip()=='1/2'
    command('reset')
    page.set_viewport_size({'width':768,'height':1000})
    mode('slice')
    gesture([4,2],touch=True)
    gesture([12,7],touch=True)
    assert svg.locator('polygon').count()==2
    gesture([0,4],[16,4],True)
    assert svg.locator('polygon').count()==4
    box.locator('select').select_option('square')
    mode('edit')
    gesture([5,1],[6,1])
    assert '33 平方单位' in box.inner_text()
    tab('几何画板')
    act('triangle')
    drag(1,0,1,False)
    assert '12 平方单位' in box.inner_text()
    command('undo')
    assert '16 平方单位' in box.inner_text()
    command('redo')
    act('rectangle')
    drag(1,-2,0,True)
    drag(2,-2,0,True)
    assert '24 平方单位' in box.inner_text()
    tab('分数条')
    slide('den:0',3)
    act('shade:0:2')
    slide('den:2',6)
    act('shade:2:4')
    assert '2/3 = 4/6' in box.inner_text()
    tab('计数器')
    act('add:3')
    act('add:3')
    assert '满十进一' in box.inner_text()
    box.locator('.mt-history input').press('Home')
    assert '298' in box.locator('.mt-measures').inner_text()
    box.locator('.mt-history input').press('End')
    act('sub:3')
    assert '退位' in box.inner_text()
    act('zero')
    act('sub:3')
    assert '9999' in box.inner_text()
    tab('数轴')
    slide('step',5)
    act('right')
    assert '−3 + 5 = 2' in box.inner_text().replace('-','−')
    act('origin:10')
    act('right')
    assert '跳出数轴' in box.inner_text()
    tab('面积割补')
    act('cut')
    assert '24 − 4 = 20' in box.inner_text()
    page.locator('#file').set_input_files(file)
    page.get_by_text('导入失败',exact=False).wait_for()
    assert '24 − 4 = 20' in box.inner_text()
    for width in [1280,768,375,320]:
        page.set_viewport_size({'width':width,'height':890})
        for name in ['几何画板','分数条','计数器','数轴','面积割补','图形切割']:
            tab(name)
            if name=='图形切割':
                mode('outline')
                assert page.evaluate('document.documentElement.scrollWidth')==width
                mode('label')
            assert page.evaluate('document.documentElement.scrollWidth')==width,(width,name)
    assert page.evaluate("""() => {
      const div=document.createElement('div');
      const a=MathLabTools.create(div,'counter',{initial:9});
      const b=MathLabTools.create(div,'counter');
      const old={version:1,kind:'counter',cursor:1,history:[{s:298,r:0},{s:1000,r:1}]};
      b.restore(old);
      let count=0;
      const off=a.onChange(()=>count++);
      div.querySelector('[data-action="add:3"]').click();
      off();
      a.undo();
      a.redo();
      const ok=a.getState()===10 && b.getState()===1000 && count===1;
      b.undo();
      const restored=b.getState()===298;
      a.destroy();
      b.destroy();
      return ok && restored && !div.children.length;
    }""")
    assert not errors,errors
    print('PASS: cutting, labels, independent tools, old records, touch and 24 viewport checks')


if __name__=='__main__':
    with ThreadingHTTPServer(('127.0.0.1',0),partial(Pages,directory=str(ROOT))) as server, sync_playwright() as pw:
        threading.Thread(target=server.serve_forever,daemon=True).start()
        browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM') or shutil.which('chromium'))
        check(browser.new_page(has_touch=True),f'http://127.0.0.1:{server.server_port}/MathLab/tools/math/demo.html')
        browser.close()
        server.shutdown()
