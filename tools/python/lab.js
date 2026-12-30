(function(root){
  'use strict';
  const url=new URL('worker.js',document.currentScript.src||location.href);
  const labels={idle:'尚未加载',loading:'正在加载本地 Python…',ready:'Python 3.12 已就绪',running:'运行中…',failed:'Python 加载失败',stopped:'已停止，可重新运行',timeout:'执行超时，可重新运行',error:'程序报错',limit:'输出超过 12000 字符，已截断',ok:'运行完成'};
  function runtime({timeout=5000,loadTimeout=60000}={}){
    let worker,timer,job,status='idle',message=labels.idle;
    const listeners=new Set();
    function update(value,text=labels[value]){
      status=value;message=text;
      for(const listener of listeners)listener(status,message);
    }
    function close(){
      clearTimeout(timer);
      worker?.terminate();worker=null;
    }
    function finish(result){
      clearTimeout(timer);
      const done=job?.resolve;job=null;
      if(!['ok','error'].includes(result.status))close();
      update(result.status,result.status==='failed'?result.err:labels[result.status]);
      done?.(result);
    }
    function abort(reason){
      finish({status:reason,out:'',err:labels[reason]});
    }
    function failed(reason){
      const local=location.protocol==='file:' && String(url).startsWith('file:');
      const hint=local?'请在 MathLab 根目录启动 Live Server，或改用内置 Python 的单文件课件。':
        String(url).startsWith('blob:')?'请用新版 Chrome 或 Edge 打开完整单文件，检查浏览器是否允许 Worker 和 WebAssembly。':
        '请确认 Live Server 打开了完整的 MathLab 文件夹，或改用单文件版。';
      finish({status:'failed',out:'',err:labels.failed+' · '+String(reason).slice(0,400)+'。'+hint});
    }
    function send(){
      clearTimeout(timer);
      update('running');
      timer=setTimeout(()=>abort('timeout'),timeout);
      worker.postMessage({source:job.source,stdin:job.stdin});
    }
    function load(){
      if(worker)return;
      update('loading');
      try{
        if(typeof WebAssembly==='undefined')return failed('浏览器未提供 WebAssembly');
        const w=worker=new Worker(url);
        timer=setTimeout(()=>failed('等待解释器超时，请检查静态资源'),loadTimeout);
        w.onerror=e=>{e.preventDefault();if(w===worker)failed('worker.js · '+(e.message||'无法启动后台线程'));};
        w.onmessage=({data})=>{
          if(worker!==w)return;
          if(data.status==='ready'){
            clearTimeout(timer);
            if(job)send();else update('ready');
          }else if(data.status==='failed')failed(data.err);
          else if(job&&['ok','error','limit'].includes(data.status))finish(data);
        };
      }catch(e){failed(e.message);}
    }
    return {
      load,stop(){abort('stopped');},
      get busy(){return !!job;},
      watch(fn){listeners.add(fn);fn(status,message);return ()=>listeners.delete(fn);},
      run(source,stdin=''){
        if(job)throw Error('请先停止上一次运行');
        return new Promise(resolve=>{
          job={source,stdin,resolve};
          if(!worker)load();else if(status!=='loading')send();
        });
      }
    };
  }
  function download(name,text){
    const a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}));
    a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);
  }
  function highlight(host,text){
    host.replaceChildren();
    const tokens=/(#[^\n]*|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|\b(?:if|else|elif|and|or|not|True|False|int|input|print|\d+)\b|==|%)/g;
    text.split(tokens).forEach((part,i)=>{
      if(i%2===0)host.append(part);
      else{
        const span=document.createElement('span');
        span.className=part[0]==='#'?'comment':/^["']/.test(part)?'string':'keyword';
        span.textContent=part;host.append(span);
      }
    });
    host.append('\n');
  }
  function mount(host,{engine=runtime(),template='',storageKey,initial={},stdin='',validate,tests=[],onChange=()=>{}}={}){
    let draft={source:template,stdin,...initial},disposed=false;
    if(storageKey)try{Object.assign(draft,JSON.parse(localStorage.getItem(storageKey)));}catch{}
    host.innerHTML=`<section class="python">
      <div class="py-bar"><strong>Python 3</strong><button data-p="run">▶ 运行</button><button data-p="stop">停止</button>
      <span role="status"></span><button data-p="load">加载 / 重试</button></div>
      <div class="py-panes"><div><div class="py-editor"><pre class="py-lines" aria-hidden="true"></pre><pre class="py-color" aria-hidden="true"></pre><textarea aria-label="Python 源代码" wrap="off" autocomplete="off" autocapitalize="off" spellcheck="false"></textarea></div>
      <div class="py-bar"><button data-p="reset">重置模板</button><button data-p="copy">复制代码</button><button data-p="import">导入 .py</button><input type="file" accept=".py" hidden><button data-p="download">下载 .py</button></div></div>
      <div><label>标准输入 · 每行一个值<textarea class="py-in" rows="2" aria-label="标准输入"></textarea></label>
      <div class="py-bar"><b>实际输出</b><button data-p="clear">清空输出</button></div><pre class="py-out" aria-live="polite"></pre><pre class="py-err"></pre></div></div></section>`;
    const find=q=>host.querySelector(q),action=id=>find('[data-p="'+id+'"]');
    const code=find('.py-editor textarea'),input=find('.py-in'),lines=find('.py-lines'),color=find('.py-color'),status=find('[role=status]');
    code.value=draft.source;input.value=draft.stdin;
    function sync(){
      lines.scrollTop=color.scrollTop=code.scrollTop;color.scrollLeft=code.scrollLeft;
    }
    function paint(){
      highlight(color,code.value);
      lines.textContent=code.value.split('\n').map((_,i)=>i+1).join('\n')+'\n';
      sync();
    }
    function output(){
      find('.py-out').textContent=draft.last?.out||'';
      find('.py-err').textContent=draft.last?.err||'';
      if(draft.last?.status==='limit')find('.py-err').textContent+='\n'+labels.limit;
    }
    function persist(){
      if(storageKey)try{localStorage.setItem(storageKey,JSON.stringify(draft));}catch{status.textContent='浏览器存储不足，请下载作品';}
      onChange({...draft});
    }
    function change(){
      draft.source=code.value;draft.stdin=input.value;draft.last=null;
      paint();output();persist();
    }
    code.onscroll=sync;code.oninput=input.oninput=change;
    code.onkeydown=e=>{
      if(code.readOnly||e.isComposing||e.shiftKey)return;
      if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)){e.preventDefault();action('run').click();return;}
      if(!['Enter','Tab'].includes(e.key))return;
      e.preventDefault();
      const row=code.value.slice(0,code.selectionStart).split('\n').pop();
      const insert=e.key==='Tab'?'    ':'\n'+row.match(/^ */)[0]+(row.trimEnd().endsWith(':')?'    ':'');
      code.setRangeText(insert,code.selectionStart,code.selectionEnd,'end');change();
    };
    function lock(value){
      code.readOnly=input.readOnly=value;
      for(const id of ['run','reset','import','clear'])action(id).disabled=value;
    }
    const unwatch=engine.watch((s,label)=>{
      status.textContent=label;status.dataset.status=s;
      action('stop').disabled=!['loading','running'].includes(s);
      action('load').hidden=!['idle','failed','timeout','stopped'].includes(s);
    });
    let batch=false;
    async function execute(all=false){
      if(batch||engine.busy)return;
      batch=true;lock(true);
      draft.last=null;output();
      const results=[];
      try{
        for(const data of all?tests:[input.value]){
          if(all){input.value=data;draft.stdin=data;}
          const result=await engine.run(code.value,data);
          if(disposed)return;
          draft.last=result;output();persist();
          results.push({...result,stdin:data});
          if(!['ok','error'].includes(result.status))break;
        }
        return results;
      }finally{batch=false;if(!disposed)lock(false);}
    }
    action('run').onclick=()=>{
      const message=validate?.(input.value);
      if(message){input.setCustomValidity(message);input.reportValidity();return;}
      input.setCustomValidity('');
      execute();
    };
    input.addEventListener('input',()=>input.setCustomValidity(''));
    action('stop').onclick=engine.stop;
    action('load').onclick=engine.load;
    action('clear').onclick=()=>{draft.last=null;output();persist();};
    action('reset').onclick=()=>{code.value=template;input.value=stdin;change();};
    action('copy').onclick=async()=>{
      try{await navigator.clipboard.writeText(code.value);status.textContent='已复制';}
      catch{code.select();status.textContent=document.execCommand('copy')?'已复制':'请手动复制';}
    };
    action('download').onclick=()=>download('lesson.py',code.value);
    const file=find('[type=file]');
    action('import').onclick=()=>file.click();
    file.onchange=async()=>{
      const item=file.files[0];file.value='';
      if(!item)return;
      try{
        if(!/\.py$/i.test(item.name)||item.size>65536)throw Error();
        const source=await item.text();
        if(!disposed&&!batch){code.value=source;change();}
      }catch{status.textContent='请导入不超过 64 KB 的 .py 文件';}
    };
    paint();output();engine.load();
    return {runTests:()=>execute(true),getState:()=>({...draft}),
      destroy(){disposed=true;unwatch();if(engine.busy)engine.stop();host.replaceChildren();}};
  }
  root.PythonLab={runtime,mount,download};
})(window);
