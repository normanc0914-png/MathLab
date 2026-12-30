"""Build a self-contained winter lesson using the pinned local Pyodide distribution."""
from pathlib import Path
import base64,json,re,sys
lesson=sys.argv[2] if len(sys.argv)>2 else 'w01'
if lesson not in ('w01','w02','w03','w04','w05'): raise ValueError(lesson)
d=Path('labs/winter')/lesson
lab=Path('tools/python')
vendor=lab/'pyodide-0.27.7'
def encode(src):return base64.b64encode(src.read_bytes()).decode()
assets={p.name:encode(p) for p in vendor.iterdir() if p.suffix in {'.js','.json','.wasm','.zip'}}
bootstrap="""
const base='https://offline.invalid/pyodide/';
const files=ASSETS;
function file(url){
  const name=String(url).split('/').pop();
  if(!Object.hasOwn(files,name))throw Error('离线包没有此文件 '+name);
  const text=atob(files[name]);
  const bytes=new Uint8Array(text.length);
  for(let i=0;i<bytes.length;i++)bytes[i]=text.charCodeAt(i);
  return new Blob([bytes],{type:name.endsWith('.js')?'text/javascript':name.endsWith('.wasm')?'application/wasm':'application/octet-stream'});
}
const nativeImport=self.importScripts.bind(self);
self.importScripts=(...urls)=>urls.forEach(u=>{
  const blob=URL.createObjectURL(file(u));
  try{nativeImport(blob);}finally{URL.revokeObjectURL(blob);}
});
self.fetch=async url=>new Response(file(url.url||url));
""".replace('ASSETS',json.dumps(assets))
worker=re.sub('const base=new URL.*',lambda _:bootstrap,(lab/'worker.js').read_text(encoding='utf-8'))
s=(d/'index.html').read_text(encoding='utf-8').replace('href="../index.html"','href="#"')
s=re.sub('<link rel="stylesheet" href="(.*?)">',lambda m:'<style>'+(d/m[1]).read_text(encoding='utf-8')+'</style>',s)
def inline(m):
 path=m[1].split('?')[0]
 source=(d/path).read_text(encoding='utf-8')
 if path.endswith('python/lab.js'):
  source=re.sub('const url=new URL.*',lambda _:'''const url=URL.createObjectURL(new Blob(['''+json.dumps(worker)+'''],{type:"text/javascript"}));''',source)
 return '<script>'+source+'</script>'
s=re.sub('<script src="(.*?)"></script>',inline,s)
s=s.replace('../../../assets/logo.svg','data:image/svg+xml;base64,'+encode(Path('assets/logo.svg')))
s=s.replace('</body>', '\n<!-- Pyodide 0.27.7 https://github.com/pyodide/pyodide/tree/0.27.7\n'+(vendor/'LICENSE').read_text(encoding='utf-8')+'\n'+(vendor/'LICENSE-CPython').read_text(encoding='utf-8')+'\n-->\n</body>')
Path(sys.argv[1]).write_text(s, encoding='utf-8')
