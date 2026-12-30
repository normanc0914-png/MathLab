'use strict';
let timer;
function pause(){
  clearInterval(timer);timer=null;
}
window.addEventListener('pagehide',pause);
window.addEventListener('pageshow',e=>{if(e.persisted)go(frame);});
function controls(done,step,reset,paint,allowFinish=false,round=null){
  $('controls').innerHTML=`<div class="row"><button id="play" class="primary">播放</button>${btn('step','单步')}
    ${round?btn('round','完成本轮'):''}${allowFinish?btn('finish','直接完成'):''}${btn('reset','重置')}
    <label>速度 <select id="rate"><option value="1400">慢速</option><option value="600">常速</option><option value="150">快速</option><option value="45">极速</option></select></label></div>`;
  $('rate').value=state.rate||600;
  function draw(){
    if(done())pause();
    $('play').textContent=timer?'暂停':done()?'再播放':state.started?.[frame]?'继续':'开始';
    $('step').disabled=done();
    if(round)$('round').disabled=done();
    if(allowFinish)$('finish').disabled=done();
    paint();save();
  }
  function run(){
    pause();
    if(done())reset();
    (state.started??={})[frame]=true;
    timer=setInterval(()=>{step();draw();},+$('rate').value);draw();
  }
  on('play',()=>{if(timer){pause();draw();}else run();});
  on('step',()=>{pause();step();(state.started??={})[frame]=true;draw();});
  on('reset',()=>{pause();reset();(state.started??={})[frame]=false;draw();});
  if(round)on('round',()=>{pause();round();(state.started??={})[frame]=true;draw();});
  if(allowFinish)on('finish',()=>{pause();while(!done())step();draw();});
  $('rate').onchange=()=>{state.rate=+$('rate').value;if(timer)run();save();};
  draw();
}
