'use strict';
// One local interpreter per worker. Never pass page state or privileged APIs.
const base=new URL('pyodide-0.27.7/',self.location.href).href;
// Some classroom servers return their HTML fallback or a generic binary MIME type.
async function boot(){
  if(typeof WebAssembly==='undefined')throw Error('当前浏览器不支持 WebAssembly');
  const fetchFile=self.fetch.bind(self);
  let failure='';
  self.fetch=async (request,options)=>{
    const path=String(request.url||request);
    if(!path.startsWith(base))return fetchFile(request,options);
    const name=path.slice(base.length);
    try{
      const response=await fetchFile(request,options);
      if(!response.ok)throw Error('HTTP '+response.status);
      const type=response.headers.get('content-type')||'';
      if(type.includes('text/html'))throw Error('服务器返回了 HTML 页面');
      if(name.endsWith('.wasm')||name.endsWith('.zip')){
        const bytes=new Uint8Array(await response.arrayBuffer());
        const wasm=name.endsWith('.wasm');
        const signature=wasm?[0,97,115,109]:[80,75,3,4];
        if(signature.some((v,k)=>bytes[k]!==v))throw Error('文件格式不正确，请检查是否下载完整');
        return new Response(bytes,{headers:{'Content-Type':wasm?'application/wasm':'application/zip'}});
      }
      return response;
    }catch(e){
      failure=name+' · '+e.message;
      postMessage({status:'failed',err:failure});
      throw Error(failure);
    }
  };
  let py;
  try{
    try{importScripts(base+'pyodide.js');}catch(e){throw Error('pyodide.js · '+e.message);}
    py=await loadPyodide({indexURL:base,jsglobals:Object.create(null),fullStdLib:false});
  }catch(e){throw Error(failure||e.message);}
  finally{self.fetch=fetchFile;}
  const run=py.runPython(`
import sys, io, contextlib, traceback, linecache, json
def execute(source, data):
    remaining = 12000
    class Limit(BaseException):
        pass
    class Stream(io.StringIO):
        def write(self, text):
            nonlocal remaining
            super().write(text[:remaining])
            remaining -= len(text)
            if remaining < 0:
                raise Limit()
            return len(text)
    out, err = Stream(), Stream()
    previous = sys.stdin
    sys.stdin = io.StringIO(data)
    linecache.cache["lesson.py"] = (len(source), None, source.splitlines(True), "lesson.py")
    status = "ok"
    try:
        with contextlib.redirect_stdout(out), contextlib.redirect_stderr(err):
            try:
                exec(compile(source, "lesson.py", "exec"), {"__name__":"__main__"})
            except Limit:
                raise
            except BaseException as exc:
                status = "error"
                traceback.print_exception(type(exc), exc, exc.__traceback__.tb_next, file=err)
    except Limit:
        status = "limit"
    finally:
        sys.stdin = previous
    return json.dumps(dict(out=out.getvalue(), err=err.getvalue(), status=status))
execute`);
  self.onmessage=({data})=>{
    try{postMessage(JSON.parse(run(data.source,data.stdin)));}
    catch(e){postMessage({status:'error',out:'',err:String(e).slice(0,12000)});}
  };
  postMessage({status:'ready'});
}
boot().catch(e=>postMessage({status:'failed',err:String(e)}));
