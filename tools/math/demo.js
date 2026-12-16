(() => {
  const paths={
    geometry:'M4 19L9 5L20 15ZM3 18h2v2H3zM8 4h2v2H8zM19 14h2v2h-2z',
    fractions:'M3 5H21V10H3ZM3 14H21V19H3ZM12 5V10M9 14V19M15 14V19',
    counter:'M3 4H21M3 20H21M6 4V20M12 4V20M18 4V20M4 9H8M4 12H8M10 16H14M16 9H20',
    line:'M2 13H22L19 10M22 13L19 16M5 10V16M11 10V16M16 10V16M5 7Q8 1 11 7',
    area:'M3 3H15V9H21V21H3ZM9 3V21M15 9V21M3 9H15M3 15H21'
  };
  const $=id=>document.getElementById(id);
  const tools=new Map();
  let current;
  function show(id) {
    if(!tools.has(id)) id='geometry';
    for(const [key,{host,btn,api}] of tools) {
      host.hidden=key!==id;
      btn.setAttribute('aria-pressed',id===key);
      api.setTeacher($('teacher').checked);
    }
    current=tools.get(id).api;
    $('status').textContent='';
  }
  $('teacher').checked=false;
  for(const [id,title] of Object.entries(MathLabTools.names)) {
    const btn=document.createElement('button');
    btn.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+paths[id]+'"/></svg>'+title;
    btn.onclick=()=>{if(location.hash==='#'+id) show(id);else location.hash=id;};
    $('tools').append(btn);
    const host=document.createElement('div');
    $('workspace').append(host);
    tools.set(id,{host,btn,api:MathLabTools.create(host,id,{storageKey:'demo',tasks:MathLabTools.challenges[id]})});
  }
  $('teacher').onchange=()=>current.setTeacher($('teacher').checked);
  $('export').onclick=()=>{
    const link=document.createElement('a');
    const data=current.exportJSON();
    link.download='MathLab-'+JSON.parse(data).kind+'.json';
    link.href=URL.createObjectURL(new Blob([data],{type:'application/json'}));
    link.click();
    setTimeout(()=>URL.revokeObjectURL(link.href),1000);
  };
  $('import').onclick=()=>$('file').click();
  $('file').onchange=async()=>{
    const file=$('file').files[0];
    if(!file) return;
    try {
      if(file.size>1000000) throw new Error();
      current.importJSON(await file.text());
      $('status').textContent='作品已导入';
    } catch { $('status').textContent='导入失败，请选择当前工具导出的 JSON 文件。'; }
    $('file').value='';
  };
  window.addEventListener('pagehide',()=>{$('teacher').checked=false;current.setTeacher(false);});
  window.addEventListener('hashchange',()=>show(location.hash.slice(1)));
  show(location.hash.slice(1));
})();
