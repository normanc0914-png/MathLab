"""Optional local acceptance run. Requires Playwright, Chromium, g++ and Python 3."""
import functools
import http.server
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import time
import threading
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
PAGES = ['factors', 'primes', 'factorization', 'gcd', 'lcm', 'sieve', 'linear', 'divisors', 'power']


class Pages(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def translate_path(self, path):
        if not path.startswith('/MathLab/'):
            return str(ROOT / '__missing__')
        return super().translate_path(path[len('/MathLab'):])


def examples(page, name, build):
    # Capture the actual text spans in the page, including embedded newlines.
    samples = page.evaluate("""name => {
      const get = s => document.querySelector(s);
      const select = (el,k) => { el.selectedIndex=k; el.dispatchEvent(new Event('change')); };
      const alg = get('#program #algorithm,#program #algo,#program #method,#trial #algorithm,#division #method');
      const lang = get('#lang');
      const input = get('#number, #program input[inputmode]');
      if (input && !['gcd','lcm','power'].includes(name)) {
        input.value='12';
        input.dispatchEvent(new Event('input'));
      }
      const out=[];
      for (let k=0;k<(alg?.length || 1);k++) {
        if (alg) select(alg,k);
        const pair=[];
        for (const language of [0,1]) {
          if (lang) select(lang,language);
          else get('#languages').querySelectorAll('button')[language].click();
          pair.push([...get('#code').children].map(row=>row.textContent).join(String.fromCharCode(10)));
          get('#reset,#program .controls button:nth-child(4)').click();
          const next=get('#step,#program .controls button:nth-child(3)');
          // The factors completion screen has no executable line.
          for (let t=0; !next.disabled; t++) {
            if (t>=500) throw Error(name+' did not terminate');
            next.click();
            if (name==='factors' && next.disabled) break;
            if (!get('#code .active')) throw Error(name+' missing highlight '+k+' step '+t);
          }
        }
        out.push(pair);
      }
      return out;
    }""", name)
    expected = {'factors': [[1,2,3,4,6,12]], 'primes': [[0,1]]*3,
                'factorization': [[2,2,3,5],[2,2,3,3]], 'gcd': [[6]]*5, 'lcm': [[36]]*3,
                'sieve': [[2,3,5,7,11]]*3, 'linear': [[2,3,5,7,11]]*2,
                'divisors': [[6]]*5, 'power': [[8192],[8192],[8192],[2],[8192]]}[name]
    assert len(samples)==len(expected), (name,len(samples))
    for k,(cpp,py) in enumerate(samples):
        exe = str(Path(build)/'demo')
        subprocess.run(['g++','-std=c++98','-pedantic-errors','-x','c++','-','-o',exe],
                       input=cpp.encode(), check=True, timeout=30)
        for command in [[exe],[sys.executable,'-c',py]]:
            result = list(map(int,subprocess.check_output(command,timeout=5).split()))
            assert result == expected[k], (name,k,result,expected[k])
    return len(samples)*2


def audit(page, url, build):
    errors=[]
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.on('console',lambda m: errors.append(m.text) if m.type=='error' else None)
    page.on('response',lambda r: errors.append(r.url) if r.status>=400 else None)
    page.add_init_script("""{
      const add=window.setInterval, remove=window.clearInterval;
      window.timers=new Set();
      window.setInterval=(...args)=>{ const id=add(...args); timers.add(id); return id; };
      window.clearInterval=id=>{ timers.delete(id); remove(id); };
    }""")
    page.goto(url)
    page.click('.enter')
    assert page.locator('.topic[href]').count()==9
    total=0
    for name in PAGES:
        page.click('a[href="'+name+'.html"]')
        page.reload()
        assert page.locator('h1').count()==1
        for width in [1280,768,375,320]:
            page.set_viewport_size({'width':width,'height':820})
            assert page.evaluate('document.documentElement.scrollWidth')==width,(name,width)
        page.check('#mathOnly')
        assert not page.locator('#code:visible,#arena:visible').count(),name
        assert page.locator('section.panel:visible').count()>=2
        # Exercise a mathematical interaction without the program area.
        action = {
            'factors':'#finish', 'primes':'#grid button:nth-child(49)',
            'factorization':'#growEnd', 'gcd':'#cut .controls button:nth-child(5)',
            'lcm':'#lights .controls button:nth-child(6)', 'sieve':'#factory .controls button:nth-child(5)',
            'linear':'#dual .controls button:nth-child(5)', 'divisors':'#generate', 'power':'#bitTiles button:last-child'
        }[name]
        page.click(action)
        selector, value = {
            'factors':('#result','8 个'), 'primes':('#inspect','49 · 合数'),
            'factorization':('#prompt','与原数相等'), 'gcd':('#summary','6'),
            'lcm':('#lights .timeline','12'), 'sieve':('#primes','25 个'),
            'linear':('#equal','25 个'), 'divisors':('#inventory','18 / 18'), 'power':('#decomp','12 =')
        }[name]
        assert value in page.inner_text(selector), (name,page.inner_text(selector))
        page.uncheck('#mathOnly')
        page.reload()
        page.set_viewport_size({'width':1100,'height':800})
        count=page.evaluate("""() => {
          const rows=[...document.querySelectorAll('.controls.actions')];
          if(document.querySelector('#play')) rows.push(document.querySelector('#play').parentElement);
          if(document.querySelector('#grow')) rows.push(document.querySelector('#grow').parentElement);
          for (const row of rows) {
            const [play,back,next,reset,end]=row.querySelector('#grow')?
              ['grow','undo','growStep','restart','growEnd'].map(id=>document.getElementById(id)):
              row.querySelector('#play')?['play','back','step','reset','finish'].map(id=>document.getElementById(id)):
              row.querySelectorAll('button');
            const speed=row.querySelector('select');
            const check=(ok,step)=>{if(!ok)throw Error(step+' '+row.parentElement.id);};
            check(!play.disabled,'disabled');
            play.click();
            speed.selectedIndex=speed.length-1;
            speed.dispatchEvent(new Event('change'));
            check(timers.size===1,'start/speed');
            play.click();
            check(!timers.size,'pause');
            play.click();
            check(timers.size<=1,'resume');
            reset.click();
            check(!timers.size,'reset');
            const snapshot=()=>{
              const region=(row.querySelector('#play')?document.querySelector('main'):row.closest('section,details')).cloneNode(true);
              region.querySelectorAll('button#play,button#grow,.controls.actions,#progress').forEach(el=>el.remove());
              return region.innerHTML.replaceAll(' class=""','');
            };
            next.click();
            const before=snapshot();
            if (!next.disabled) {
              next.click();
              back.click();
              const after=snapshot();
              const diff=[...before].findIndex((c,i)=>c!==after[i]);
              check(after===before,'reversible state '+before.slice(diff-25,diff+65)+' vs '+after.slice(diff-25,diff+65));
            }
            check(!back.disabled,'step');
            back.click();
            check(back.disabled,'back');
            end.click();
            check(!timers.size && next.disabled,'finish');
            reset.click();
          }
          for (const row of rows) row.querySelector('button').click();
          window.dispatchEvent(new Event('pagehide'));
          if(timers.size)throw Error('interval still running');
          return rows.length;
        }""")
        page.evaluate('''() => {
          const get=s=>document.querySelector(s);
          const play=get('#play,#program .controls button');
          const language=get('#languages button:nth-child(2),#lang');
          const input=get('#number,#program input[inputmode]');
          const change=v=>{input.value=v;input.dispatchEvent(new Event('input'))};
          const saved=input.value;
          play.click();
          if(language.tagName==='SELECT'){
            language.selectedIndex=1;
            language.dispatchEvent(new Event('change'));
          } else language.click();
          if(timers.size)throw Error('language timer');
          const mode=get('#program #algorithm,#program #algo,#program #method,#trial #algorithm,#division #method');
          if(mode) {
            play.click();
            mode.selectedIndex=(mode.selectedIndex+1)%mode.length;
            mode.dispatchEvent(new Event('change'));
            if(timers.size)throw Error('algorithm timer');
          }
          play.click();
          for(const value of ['','-1','1.5','999999999999']) {
            change(value);
            if(timers.size || !play.disabled)throw Error('invalid parameter '+value);
          }
          change(saved);
        }''')
        if name in ('sieve','linear'):
            field='#arena input[inputmode]'
            page.fill(field,'1000000')
            page.fill(field,'100')
            page.wait_for_function("document.querySelector('#agreement').textContent.includes('25 个')")
            start=time.monotonic()
            page.fill(field,'1000000')
            page.wait_for_function("document.querySelector('#agreement').textContent.includes('78498')",timeout=60000)
            print(name,'million range seconds',round(time.monotonic()-start,2))
            page.fill('#factory input[inputmode]','500')
            page.click('#factory .controls button:nth-child(5)')
            assert page.locator('#factory .matrix button').count()==500
        if name=='factorization':
            page.click('#modes button:last-child')
            page.click('#forest button')
            page.locator('#choices button').last.click()
            page.click('#undo')
            assert page.locator('#forest .node').count()==1
        if name=='primes':
            page.select_option('#algorithm','A')
            page.fill('#number','997')
            page.select_option('#speed','20')
            page.click('#play')
            page.wait_for_function("parseInt(document.querySelector('#candidates .checking, #candidates .waiting')?.textContent)>12")
            page.click('#play')
            assert page.evaluate('timers.size')==0
            page.click('#finish')
            assert '995 次' in page.inner_text('#variables')
            page.click('#back')
            assert page.inner_text('#answer')==''
        if name=='power':
            page.locator('#modulo input').nth(1).fill('1000000000')
            assert ' = 2' in page.inner_text('#modResult')
            page.fill('#tower input','100')
            page.fill('#bits input','255')
            page.click('#tower .controls button:nth-child(5)')
            page.click('#assembled summary')
            assert str(100**255) in page.inner_text('#assembled')
        total+=examples(page,name,build)
        assert not errors,(name,errors)
        print(name,count,'players',total,'cumulative examples',flush=True)
        page.evaluate('''() => {
          const btn=document.querySelector('#play,#program .controls button');
          btn.click();
          window.addEventListener('pagehide',()=>sessionStorage.setItem('leftTimers',timers.size),{once:true});
        }''')
        page.goto(url+'labs/numbers/')
        assert page.evaluate("sessionStorage.getItem('leftTimers')")=='0',name
    print('PASS',total)


if __name__=='__main__':
    handler=functools.partial(Pages,directory=str(ROOT))
    with http.server.ThreadingHTTPServer(('127.0.0.1',0),handler) as server, tempfile.TemporaryDirectory() as build, sync_playwright() as pw:
        threading.Thread(target=server.serve_forever,daemon=True).start()
        browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM') or shutil.which('chromium'))
        audit(browser.new_page(),'http://127.0.0.1:%d/MathLab/'%server.server_port,build)
        browser.close()
        server.shutdown()
