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

    def solved():
        command('check')
        assert box.locator('.mt-ok').count()==1,box.inner_text()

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

    assert not box.locator('details').is_visible()
    command('check')
    assert not box.locator('.mt-ok').count()
    act('triangle')
    drag(1,0,1,False)
    solved()
    command('undo')
    assert '16 平方单位' in box.inner_text()
    command('redo')
    solved()
    command('again')
    act('rectangle')
    drag(1,-2,0,True)
    drag(2,-2,0,True)
    solved()
    page.check('#teacher')
    box.locator('summary').click()
    assert '参考答案' in box.inner_text()
    page.uncheck('#teacher')
    assert not box.locator('details p').text_content()
    tab('分数条')
    slide('den:0',3)
    act('shade:0:2')
    slide('den:2',6)
    act('shade:2:4')
    solved()
    command('again')
    slide('den:0',4)
    act('shade:0:3')
    slide('den:2',8)
    act('shade:2:5')
    solved()
    tab('计数器')
    act('add:3')
    act('add:3')
    assert '满十进一' in box.inner_text()
    box.locator('.mt-history input').press('Home')
    assert '298' in box.locator('.mt-measures').inner_text()
    box.locator('.mt-history input').press('End')
    solved()
    command('again')
    act('sub:3')
    assert '退位' in box.inner_text()
    solved()
    act('zero')
    act('sub:3')
    assert '9999' in box.inner_text()
    command('undo')
    solved()
    tab('数轴')
    slide('step',5)
    act('right')
    solved()
    command('again')
    slide('step',6)
    act('left')
    solved()
    act('origin:10')
    act('right')
    assert '跳出数轴' in box.inner_text()
    tab('面积割补')
    act('cut')
    solved()
    command('again')
    for n in [2,3,8,9]:
        act('tile:'+str(n))
    solved()
    with page.expect_download() as download:
        page.click('#export')
    file=download.value.path()
    command('reset')
    assert '24 − 0' in box.inner_text()
    page.locator('#file').set_input_files(file)
    page.get_by_text('作品已导入').wait_for()
    solved()
    page.reload()
    solved()
    tab('计数器')
    page.locator('#file').set_input_files(file)
    page.get_by_text('导入失败',exact=False).wait_for()
    solved()
    for width in [1280,768,375,320]:
        page.set_viewport_size({'width':width,'height':890})
        for name in ['几何画板','分数条','计数器','数轴','面积割补']:
            tab(name)
            assert page.evaluate('document.documentElement.scrollWidth')==width,(width,name)
    assert page.evaluate("""() => {
      const div = document.createElement('div');
      const a = MathLabTools.create(div,'counter',{initial:9});
      const b = MathLabTools.create(div,'counter');
      let count=0;
      const off=a.onChange(()=>count++);
      div.querySelector('[data-action="add:3"]').click();
      off();
      a.undo();
      a.redo();
      const ok=a.getState()===10 && b.getState()===298 && count===1;
      const plain=div.querySelector('.mt-task').hidden;
      const c=MathLabTools.create(div,'counter',{tasks:[{
        initial:3,prompt:'试一试',hint:'提示',answer:'答案',validate:s=>s===3
      }]});
      const custom=c.check() && c.getState()===3;
      c.destroy();
      a.destroy();
      b.destroy();
      return ok && custom && plain && !div.children.length;
    }""")
    assert not errors,errors
    print('PASS: ten challenges, gestures, persistence, JSON, teacher, scoped API, 20 viewport checks')


if __name__=='__main__':
    with ThreadingHTTPServer(('127.0.0.1',0),partial(Pages,directory=str(ROOT))) as server, sync_playwright() as pw:
        threading.Thread(target=server.serve_forever,daemon=True).start()
        browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM') or shutil.which('chromium'))
        check(browser.new_page(has_touch=True),f'http://127.0.0.1:{server.server_port}/MathLab/tools/math/demo.html')
        browser.close()
        server.shutdown()
