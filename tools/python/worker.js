'use strict';
// One local interpreter per worker. Never pass page state or privileged APIs.
const base=new URL('pyodide-0.27.7/',self.location.href).href;
async function boot(){
  importScripts(base+'pyodide.js');
  const py=await loadPyodide({indexURL:base,jsglobals:Object.create(null),fullStdLib:false});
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
