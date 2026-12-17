'use strict';
const $=id=>document.getElementById(id);
const all=query=>[...document.querySelectorAll(query)];
const icon=id=>'<svg aria-hidden="true" class="icon"><use href="#i-'+id+'"/></svg>';
const meanings={
  春:'願你心裡想的事，在新的一年慢慢開花。',福:'願日子有盼頭，回家有熱飯。',吉:'願你出門遇貴人，回家有好消息。',滿:'願你碗裡滿滿，心裡也滿滿。',安:'願你走到哪裡，都睡得安穩。',樂:'願你每天都有笑出聲的理由。',財:'願你口袋有餘，花得開心。',旺:'願你人氣旺、運氣旺，做什麼都順手。',順:'願你一路綠燈，想去的地方都到得了。',喜:'願你常有驚喜，也常和喜歡的人相聚。',發:'願好點子發芽，好運一路跟著你。',好:'願你三餐吃好，每一覺都睡好。'
};
const blessings=['願你在忙碌的日子裡，也有空好好吃飯。','願新的一年，你喜歡的人和事都在身邊。','願你每一次嘗試，都離心願更近一點。','願你有喜歡的事可以做，有想念的人可以見。','願你所盼的好消息，正好敲響家門。','願你有說走就走的勇氣，也有慢慢來的餘裕。'];
const localKey='chunbi-1-';
function localRead(key){try{return JSON.parse(localStorage.getItem(localKey+key))}catch{return null}}
function localWrite(key,value){try{localStorage.setItem(localKey+key,JSON.stringify(value));return true}catch{return false}}
let toastTimer,saveTimer,savedWarning=false;
function notify(msg,ms=2200) {
  if($('panel').open&&$('resultHint')){$('resultHint').textContent=msg;return}
  $('toast').textContent=msg;$('toast').classList.add('visible');
  clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('visible'),ms);
}
let tracing=localRead('trace')===true;
const defaultGuide={diamond:'春',short:'平安喜樂',long:'一帆風順年年好',horizontal:'新春如意'};
const drafts={};
for(const kind in paperKinds){
  const old=localRead(kind);
  drafts[kind]={s:old?.s||[],copy:old?.copy||defaultGuide[kind],pattern:paperStyles[old?.pattern]?old.pattern:'blossom',undo:[],redo:[],focus:-1,first:true};
}
const guideFaces={
  brush:{name:'毛筆',family:'ChunbiBrush'},
  running:{name:'行書',family:'ChunbiRunning'},
  classic:{name:'原版',family:''}
};
const storedFace=localRead('guideFace');
// Existing drafts may already have been traced against the original outline.
let face=Object.hasOwn(guideFaces,storedFace)?storedFace:
  (Object.values(drafts).some(draft=>draft.s.length)?'classic':'brush');
let guideRevision=0;
let shape='diamond',d=drafts[shape],grid=false,color='black',size=48,paper,view;
let drawing=null,down=false;
let sound=localRead('audio')??false,ac;
function tone(freq,delay=0,volume=.04,length=.32) {
  if(!sound)return;
  try{
    ac??=new (window.AudioContext||window.webkitAudioContext)();
    if(ac.state==='suspended')ac.resume().catch(()=>{});
    const o=ac.createOscillator(),v=ac.createGain(),start=ac.currentTime+delay;
    o.frequency.setValueAtTime(freq,start);o.type='sine';
    v.gain.setValueAtTime(.0001,start);v.gain.exponentialRampToValueAtTime(volume,start+.009);v.gain.exponentialRampToValueAtTime(.0001,start+length);
    o.connect(v).connect(ac.destination);o.start(start);o.stop(start+length+.02);
  }catch{}
}
function chime(full=false){(full?[523.25,659.25,784,1046.5]:[659.25,880]).forEach((f,i)=>tone(f,.095*i,.055,.66))}
function reflectSound(){
  $('sound').setAttribute('aria-pressed',sound);$('sound').innerHTML=icon(sound?'sound':'mute');
  $('sound').setAttribute('aria-label',$('sound').title=sound?'關閉音效':'開啟音效');
}
$('sound').onclick=()=>{sound=!sound;reflectSound();localWrite('audio',sound);chime();notify(sound?'音效已開啟':'音效已關閉',1300)};
reflectSound();
function saveDraft(kind=shape) {
  const {s,copy,pattern}=drafts[kind];
  if(!localWrite(kind,{s,copy,pattern})&&!savedWarning){
    savedWarning=true;notify('瀏覽器無法保留草稿，寫好後請下載圖片。',4000);
  }
}
function queueSave(){clearTimeout(saveTimer);const k=shape;saveTimer=setTimeout(()=>saveDraft(k),250)}
window.addEventListener('pagehide',()=>{stopStroke();saveDraft()});
function syncActions() {
  $('undo').disabled=!d.undo.length;$('redo').disabled=!d.redo.length;
  $('freeMode').setAttribute('aria-pressed',!tracing);
  $('traceMode').setAttribute('aria-pressed',tracing);
  $('traceMode').title=tracing?'更換字帖':'顯示「'+d.copy+'」字帖';
  $('patterns').title='紙紋 · '+paperStyles[d.pattern];
  $('copybook').classList.toggle('on',tracing);
  $('copybook').title=tracing?'更換「'+d.copy+'」字帖':'挑選範例或自訂字帖';
  $('grid').setAttribute('aria-pressed',grid);
  for(const button of $('cells').children){
    const i=+button.dataset.cell;
    button.classList.toggle('written',d.s.some(s=>s.f===i || (s.f===-1 && indexOfPoint(s.p[0])===i)));
  }
}
function remember(strokes,copy=d.copy,focus=d.focus){
  d.undo.push({s:d.s,copy:copy!==d.copy?d.copy:null,focus});if(d.undo.length>160)d.undo.shift();
  d.redo=[];d.s=strokes;d.copy=copy;syncActions();queueSave();
}
function moveHistory(from,to) {
  if(!from.length||down)return;
  const entry=from.pop();to.push({s:d.s,copy:entry.copy?d.copy:null,focus:entry.focus});
  d.s=entry.s;if(entry.copy)d.copy=entry.copy;
  if(d.focus>=0 && entry.focus>=0)d.focus=entry.focus;
  refresh();queueSave();tone(420);
}
$('undo').onclick=()=>moveHistory(d.undo,d.redo);
$('redo').onclick=()=>moveHistory(d.redo,d.undo);
$('clear').onclick=()=>{
  if(down)return;
  if(!d.s.length){notify(tracing?'點「自由寫」就能隱藏範例字。':'這張紅紙還沒落筆。');return}
  remember([]);refresh();notify('已清空，可按「復原」找回。');tone(294);
};
document.addEventListener('keydown',e=>{
  if($('panel').open||e.target.matches('input,textarea'))return;
  if((e.ctrlKey||e.metaKey)&&['z','y'].includes(e.key.toLowerCase())){
    e.preventDefault();$(e.shiftKey||e.key.toLowerCase()==='y'?'redo':'undo').click();
  }
});
function indexOfPoint([x,y]){
  const {n,u}=paperKinds[shape];
  const v=shape==='horizontal'?n-1-Math.floor((x-68)/u):Math.floor((y-68)/u);
  return Math.max(0,Math.min(n-1,v));
}
function updateSize(){
  const area=$('sheetArea');
  if(!view||!area.clientWidth||!area.clientHeight)return;
  const scale=Math.min(area.clientWidth/view.w,area.clientHeight/view.h);
  // A rotation or a moving browser toolbar can invalidate the origin and
  // scale captured at pen-down. Commit the stroke before changing geometry.
  if(down){
    const box=ink.getBoundingClientRect(),prev=drawing.rect;
    if(Math.abs(box.left-prev.left)>.5||Math.abs(box.top-prev.top)>.5||
       Math.abs(view.w*scale-prev.width)>.5||Math.abs(view.h*scale-prev.height)>.5)stopStroke();
  }
  $('sheet').style.width=(view.w*scale)+'px';$('sheet').style.height=(view.h*scale)+'px';
  pointSize();
}
new ResizeObserver(updateSize).observe($('sheetArea'));
function updateCells(){
  const c=$('cells');c.replaceChildren();
  $('focusTools').hidden=shape==='diamond';
  if(shape==='diamond')return;
  const active=d.focus>=0;
  $('zoom').innerHTML=icon(active?'art':'zoom')+(active?'看全聯':'逐字寫');
  c.style.flexDirection=shape==='horizontal'?'row-reverse':'row';
  if(active){
    const letters=tracing?Array.from(d.copy):[];
    for(let i=0;i<paperKinds[shape].n;i++){
      const b=document.createElement('button');b.textContent=letters[i]||i+1;
      b.dataset.cell=i;b.setAttribute('aria-label','第 '+(i+1)+' 字 '+(letters[i]||''));
      b.setAttribute('aria-pressed',i===d.focus);
      b.onclick=()=>{if(down)return;d.focus=i;refresh();tone(440+i*40)};
      c.append(b);
    }
  }
}
function reflectFace(){
  const {name,family}=guideFaces[face];
  $('faceName').textContent=name;
  $('changeFace').setAttribute('aria-label','臨摹字體，'+name);
  $('changeFace').hidden=!tracing;
  document.documentElement.dataset.face=face;
  document.documentElement.style.setProperty('--guide-face',family||'Chun');
  $('cells').classList.toggle('traced',tracing);
  for(const item of all('[data-typeface]'))item.setAttribute('aria-pressed',item.dataset.typeface===face);
  const ch=d.focus<0?'':('第 '+(d.focus+1)+' 字，');
  $('ink').setAttribute('aria-label',paperKinds[shape].label+'，'+ch+(tracing?name+'字帖「'+d.copy+'」，':'自由寫，')+'在紙上按住並拖曳書寫');
}
// A canvas never repaints itself after a web font finishes loading. Use the
// exact text to fetch only its ranges and discard late requests on every change.
function withGuideFont(family,letters,paint){
  if(!family||!document.fonts){paint('');return}
  const spec='400 64px '+family;
  if(document.fonts.check(spec,letters)){paint(family);return}
  document.fonts.load(spec,letters).then(()=>paint(family),()=>paint(''));
}
function guide(){
  const revision=++guideRevision,ctx=$('guides').getContext('2d');
  const letters=tracing?d.copy:'',family=guideFaces[face].family;
  $('changeFace').removeAttribute('aria-busy');
  if(!letters||!family){paintGuide(ctx,shape,letters,grid,view);return}
  let painted=false;
  withGuideFont(family,letters,loaded=>{
    if(revision!==guideRevision)return;
    painted=true;
    $('changeFace').removeAttribute('aria-busy');
    paintGuide(ctx,shape,letters,grid,view,loaded);
    if(!loaded)notify('書法字體暫時無法載入，先使用原版字帖。');
  });
  if(!painted){
    $('changeFace').setAttribute('aria-busy','true');
    paintGuide(ctx,shape,'',grid,view);
  }
}
function refresh(){
  updateCells();view=viewBox(shape,d.focus);
  for(const id of ['base','guides','ink','wet']){
    const el=$(id);if(el.width!==view.w || el.height!==view.h){el.width=view.w;el.height=view.h}
    else el.getContext('2d').clearRect(0,0,el.width,el.height);
  }
  $('base').getContext('2d').drawImage(paper,-view.x,-view.y);guide();
  for(const s of d.s)paintStroke($('ink'),s,shape,view);
  reflectFace();
  syncActions();updateSize();
}
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
function reveal() {
  if(!reduced)$('sheet').animate([{opacity:.36,transform:'translateY(-7px) scale(.966) rotate(-1.8deg)'},{opacity:1,transform:'none'}],{duration:340,easing:'cubic-bezier(.2,.75,.3,1)'});
}
function choose(kind,initial=false){
  if(down)return;
  if(!initial){saveDraft();$('toast').classList.remove('visible')}
  shape=kind;d=drafts[kind];$('game').dataset.format=shape;
  all('[data-shape]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.shape===shape));
  $('luckyText').textContent=shape==='diamond'?'抽個福字':'抽句吉祥話';
  paper=renderPaper(shape,d.pattern);
  if(d.first&&shape!=='diamond'){
    const desk=$('sheetArea').getBoundingClientRect();
    if(tracing&&(shape==='horizontal'?desk.width:desk.height)/paperKinds[shape].n<116)d.focus=0;
    d.first=false;
  }
  refresh();if(!initial)reveal();
  if(!initial){
    tone(523);
    if(d.focus>=0)notify(shape==='horizontal'?'從右寫到左，點下方的字換格。':'點下方的字換格，按「看全聯」預覽。',2500);
    else if(tracing&&shape==='horizontal')notify('橫批從右寫到左。');
  }
}
all('[data-shape]').forEach(b=>b.onclick=()=>{if(shape!==b.dataset.shape)choose(b.dataset.shape)});
$('zoom').onclick=()=>{
  if(down)return;
  d.focus=d.focus>=0?-1:0;refresh();reveal();tone(523);
};
$('grid').onclick=()=>{grid=!grid;guide();syncActions();tone(550)};
all('[data-color]').forEach(b=>b.onclick=()=>{
  color=b.dataset.color;all('[data-color]').forEach(t=>t.setAttribute('aria-pressed',t===b));tone(620);
});
function pointSize(){
  const span=$('pointer').querySelector('span');
  const w=nominalWidth()*$('sheet').getBoundingClientRect().width/view.w;
  span.style.width=span.style.height=w+'px';
}
function nominalWidth(){return (.019+size*.00194)*paperKinds[shape].u}
$('thickness').oninput=()=>{
  size=+$('thickness').value;$('thickness').style.setProperty('--value',size+'%');
  const label=size<16?'極細':size<36?'細':size<61?'中':size<84?'粗':'極粗';
  $('widthText').textContent=label;$('thickness').setAttribute('aria-valuetext',label+'，'+size);pointSize();
};
const ink=$('ink'),pointer=$('pointer');
function cursor(e) {
  if(e.pointerType==='touch'||$('panel').open){pointer.hidden=true;return}
  pointer.hidden=false;pointer.style.transform='translate3d('+e.clientX+'px,'+e.clientY+'px,0)';
}
function getXY(e,rect){
  return [Math.round(view.x+(e.clientX-rect.left)*view.w/rect.width),Math.round(view.y+(e.clientY-rect.top)*view.h/rect.height)];
}
function beginStroke(e){
  if(down || e.button!==0 || !e.isPrimary)return;
  $('toast').classList.remove('visible');
  e.preventDefault();ink.setPointerCapture(e.pointerId);cursor(e);pointer.classList.add('down');
  const rect=ink.getBoundingClientRect(),[x,y]=getXY(e,rect);
  const width=nominalWidth(),pen=e.pointerType==='pen';
  const r=width*(pen ? .13+Math.max(0,e.pressure)*.52 : .31);
  const s={w:+width.toFixed(1),pen,c:color,f:d.focus,p:[[x,y,+r.toFixed(1)]]};
  const g=strokeContext($('wet'),s,shape,view);
  drawing={s,rect,width,pen,g,id:e.pointerId,time:e.timeStamp,speed:0,length:0};down=true;segment(g,s,0);
}
function addSample(e) {
  const a=drawing,p=a.s.p,last=p[p.length-1],[x,y]=getXY(e,a.rect);
  const dist=Math.hypot(x-last[0],y-last[1]),unit=paperKinds[shape].u;
  if(dist<Math.max(1,unit*.0014))return;
  a.length+=dist;
  const v=Math.min(7,dist*1000/unit/Math.max(3,e.timeStamp-a.time));
  a.time=e.timeStamp;
  a.speed=a.speed*.68+v*.32;
  const weight=a.pen ? .15+.96*(e.pressure||.06) : .26+.84/(1+a.speed*.41);
  const radius=a.width*.5*weight*(.67+.33*Math.min(1,a.length/(a.width*.42)));
  const smooth=Math.min(.9,.17+dist/a.width);
  p.push([x,y,+(last[2]+(radius-last[2])*smooth).toFixed(1)]);
  if(p.length>2)segment(a.g,a.s,p.length-2);
}
function stopStroke(e){
  if(!down || (e && e.pointerId!==drawing.id))return;
  const a=drawing;
  if(e?.type==='pointerup')addSample(e);
  paintStroke(ink,a.s,shape,view);
  a.g.restore();a.g.clearRect(0,0,view.w,view.h);down=false;drawing=null;pointer.classList.remove('down');
  if(ink.hasPointerCapture(a.id))ink.releasePointerCapture(a.id);
  if(!e||e.pointerType==='touch'||e.type==='pointercancel'||!ink.matches(':hover'))pointer.hidden=true;
  remember([...d.s,a.s]);
}
bindWritingGestures($('game'),$('sheetArea'),()=>down);
ink.addEventListener('pointerdown',beginStroke);
ink.addEventListener('pointermove',e=>{
  if(!down){cursor(e);return}
  if(e.pointerId!==drawing.id)return;
  cursor(e);const items=e.getCoalescedEvents?.();
  if(items?.length)for(const v of items)addSample(v);else addSample(e);
});
ink.addEventListener('pointerenter',cursor);
ink.addEventListener('pointerleave',()=>{if(!down)pointer.hidden=true});
for(const type of ['pointerup','pointercancel','lostpointercapture'])ink.addEventListener(type,stopStroke);
window.addEventListener('blur',()=>{stopStroke();pointer.hidden=true});
choose(shape,true);
document.fonts.ready.then(()=>{guide();updateSize()});


// Dialogs keep the original paper in place underneath.
const panel=$('panel'),content=$('panelContent');
let session=0;
function modal(title,html,cls='') {
  if(down)stopStroke();pointer.hidden=true;$('toast').classList.remove('visible');
  session++;panel.className=cls;
  content.innerHTML='<h2 id="panelTitle">'+title+'</h2>'+html;
  if(!panel.open)panel.showModal();
  panel.scrollTop=0;
  $('closePanel').focus({preventScroll:true});
  return session;
}
$('closePanel').onclick=()=>panel.close();
panel.addEventListener('close',()=>{session++;content.replaceChildren()});
panel.addEventListener('click',e=>{
  if(e.target!==panel)return;
  const r=panel.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)panel.close();
});
$('help').onclick=()=>{
  modal('怎麼寫春聯？',`
    <ul class="tips">
      <li>${icon('book')}<div><b>挑一張紅紙</b><p>選斗方、短聯、長聯或橫批。按「紙紋」挑花樣，每款紙都會分開保留草稿。</p></div></li>
      <li>${icon('lucky')}<div><b>自由揮毫，也能跟著寫</b><p>「自由寫」不限制字數。按「範例」挑字或輸入祝福，也能找招福貓抽一句。開啟「描字帖」後，點旁邊的字體名稱就能換成毛筆、行書或原版，筆跡會保留。</p></div></li>
      <li><img src="art/brush.svg" alt=""><div><b>在紅紙上揮毫</b><p>按住滑鼠或用手指寫，慢寫墨厚、快寫筆細。支援感壓筆。按「逐字寫」可放大選定的字。</p></div></li>
      <li>${icon('seal')}<div><b>蓋印留念</b><p>按「完成」後輸入 1～4 字，挑選字體和印式，按「蓋印」後再收藏或下載。字帖與格線會自動隱藏。四種紙各收藏一張，就能集齊四枚印章。草稿和收藏只存在這個瀏覽器。</p></div></li>
    </ul>
    <p class="font-credit">落款篆書採用 <a href="https://xiaoxue.iis.sinica.edu.tw/chongxi/" target="_blank" rel="noopener noreferrer">崇羲篆體</a>，王心怡書寫、季旭昇考訂。<br>© 中央研究院 · <a href="https://creativecommons.org/licenses/by-nd/3.0/tw/" target="_blank" rel="noopener noreferrer">CC BY-ND 3.0 TW 或後續版本</a></p>
    <button class="primary wide" id="try">開始寫</button>`,'instructions');
  $('try').onclick=()=>panel.close();
};
function setWritingMode(enabled,allowZoom=false) {
  if(down)return;
  tracing=enabled;localWrite('trace',enabled);
  if(allowZoom&&enabled&&!d.s.length&&shape!=='diamond'){
    const area=$('sheetArea').getBoundingClientRect();
    if((shape==='horizontal'?area.width:area.height)/paperKinds[shape].n<116)d.focus=0;
  }
  if(!enabled&&!d.s.length)d.focus=-1;
  refresh();
  if(!reduced && enabled)$('guides').animate([{opacity:0},{opacity:1}],{duration:310});
}
$('freeMode').onclick=()=>{
  if(!tracing)return;
  setWritingMode(false);tone(392);
};
$('traceMode').onclick=()=>{
  if(down)return;
  if(tracing){openBook();return}
  setWritingMode(true,true);tone(587.33);
};
function applyGuide(copy,clean=false) {
  const cleared=clean&&d.s.length;
  if(cleared)remember([],copy);
  else{d.copy=copy;queueSave()}
  if(d.focus>=0&&clean)d.focus=0;
  panel.close();setWritingMode(true,true);chime();if(clean)reveal();
  if(cleared)notify('已換新紙，按「復原」可找回原作。');
}
function cleanText(str){return Array.from(str.normalize('NFC').replace(/[\s\u200B-\u200D\uFE0F]/gu,''))}
function mountFaces(quick=false){
  const holder=$('faceChoices');
  const sample=quick?Array.from(d.copy)[Math.max(0,d.focus)]:'福';
  for(const [key,{name,family}] of Object.entries(guideFaces)){
    const b=document.createElement('button');
    b.dataset.typeface=key;
    b.setAttribute('aria-pressed',key===face);
    const canvas=makeCanvas(210,210);
    canvas.setAttribute('aria-hidden','true');
    const label=document.createElement('span');
    label.textContent=name;b.append(canvas,label);holder.append(b);
    withGuideFont(family,sample,loaded=>{
      if(!canvas.isConnected)return;
      const ctx=canvas.getContext('2d');
      ctx.fillStyle='#3a221a';
      drawWord(ctx,sample,105,105,loaded?210:190,loaded);
    });
    b.onclick=()=>{
      face=key;localWrite('guideFace',face);
      reflectFace();
      if(tracing)guide();
      if(quick)panel.close();
      tone(494);
    };
  }
}
$('changeFace').onclick=()=>{
  modal('臨摹字體',`<div id="faceChoices" class="large-samples" role="group" aria-label="臨摹字體"></div>
    <p class="message">切換字體會保留筆跡，成品不含字帖。</p>`,'pick-face');
  mountFaces(true);
};
function openBook(){
  const {n,label}=paperKinds[shape],categories=Object.keys(copybooks);
  const theme=categories.find(key=>copybooks[key][shape].includes(d.copy))||'迎春';
  modal('挑選字帖',`<p class="sub">${label} · 48 組範例${shape==='horizontal'?' · 從右向左寫':''}</p>
    <div id="faceChoices" role="group" aria-label="臨摹字體"></div>
    <div id="themes" role="group" aria-label="字帖主題"></div>
    <div id="phraseList" class="phrase-list type-${n}"></div>
    <form id="customCopy" class="fieldline">
      <input id="customText" autocomplete="off" aria-label="自訂 ${n} 字字帖" placeholder="自訂字帖，輸入 ${n} 個字">
      <button class="primary" type="submit">套用</button>
    </form>
    <p id="copyError" class="message" role="alert"></p>
    <button class="text-link" id="blank">${icon('free')}回到自由寫</button>`,'copy');
  mountFaces();
  function showCategory(category) {
    for(const b of $('themes').children)b.setAttribute('aria-pressed',b.textContent===category);
    const list=$('phraseList');list.replaceChildren();
    for(const phrase of copybooks[category][shape]){
      const b=document.createElement('button');b.textContent=phrase;
      b.setAttribute('aria-pressed',tracing&&d.copy===phrase);b.onclick=()=>applyGuide(phrase);
      list.append(b);
    }
    if(!reduced)list.animate([{opacity:.35,transform:'translateY(4px)'},{opacity:1,transform:'none'}],{duration:180});
  }
  for(const key of categories){
    const b=document.createElement('button');b.textContent=key;
    b.onclick=()=>{showCategory(key);tone(494)};$('themes').append(b);
  }
  showCategory(theme);
  if(!phrases[shape].includes(d.copy))$('customText').value=d.copy;
  $('customCopy').onsubmit=e=>{
    e.preventDefault();const chars=cleanText($('customText').value);
    if(chars.length!==n){$('copyError').textContent=label+'需要 '+n+' 個字，目前輸入了 '+chars.length+' 個字。';$('customText').focus();return}
    applyGuide(chars.join(''));
  };
  $('blank').onclick=()=>{panel.close();setWritingMode(false);tone(392)};
}
$('copybook').onclick=openBook;
$('patterns').onclick=()=>{
  modal('挑選紙紋','<p class="sub">換張紅紙，保留寫好的筆跡。</p><div id="paperSamples"></div>','samples');
  for(const [key,name] of Object.entries(paperStyles)){
    const b=document.createElement('button');
    b.setAttribute('aria-pressed',d.pattern===key);
    const mini=makeCanvas(224,224),g=mini.getContext('2d');
    g.fillStyle='#d72b1b';g.fillRect(0,0,224,224);
    g.save();g.scale(.402,.402);g.translate(-4,0);innerFrame(g,1128,1128);decorate(g,1128,1128,key);
    const random=rng(684);
    for(let i=0;i<190;i++){
      g.globalAlpha=.3+random()*.57;g.fillStyle='#fbcd68';
      g.fillRect(random()*573,random()*562,2+random()*5,random()*5);
    }
    g.restore();
    b.append(mini,document.createTextNode(name));b.onclick=()=>{
      panel.close();if(d.pattern===key)return;
      d.pattern=key;paper=renderPaper(shape,key);queueSave();refresh();reveal();tone(587);
    };
    $('paperSamples').append(b);
  }
};

function scatter(target,count=24) {
  if(reduced)return;
  const r=target.getBoundingClientRect();
  const box=document.createElement('div');box.className='confetti';target.append(box);
  for(let i=0;i<count;i++){
    const particle=document.createElement('i');box.append(particle);
    const x=Math.random()*r.width,duration=900+Math.random()*1050;
    particle.style.left=x+'px';particle.style.background=['#d74322','#efb53a','#fcdda1','#db7a30'][i%4];
    particle.animate([{opacity:0,transform:'translateY(-15px)'},{opacity:.92,offset:.12},{opacity:0,transform:'translate('+(Math.random()*130-65)+'px,'+(r.height*.8)+'px) rotate('+(Math.random()*900)+'deg)'}],{duration,delay:Math.random()*220,easing:'ease-in'});
  }
  setTimeout(()=>box.remove(),2300);
}
function goodWish(copy){return Object.hasOwn(meanings,copy)?meanings[copy]:blessings[Math.floor(Math.random()*blessings.length)]}
let lastDraw='';
function luckyDraw(){
  const list=phrases[shape].filter(x=>x!==lastDraw&&x!==d.copy);
  const word=lastDraw=list[Math.floor(Math.random()*list.length)];
  modal('招福貓送你',`
    <div class="fortune">${icon('cloud')}<span id="fortuneWord" class="word-${paperKinds[shape].n}"></span>${icon('cloud')}</div>
    <p class="wish"></p>
    ${d.s.length?'<p class="sub">套用會換一張新紙，原作可用「復原」找回。</p>':''}
    <div class="actions"><button class="secondary" id="again">${icon('lucky')}再抽一次</button><button class="primary" id="useLuck">寫這${shape==='diamond'?'個字':'一句'}</button></div>`,'luck');
  $('fortuneWord').textContent=word;content.querySelector('.wish').textContent=goodWish(word);
  $('again').onclick=luckyDraw;$('useLuck').onclick=()=>applyGuide(word,true);
  chime(true);scatter(content,18);
}
$('drawLuck').onclick=luckyDraw;
function showEmpty(){
  notify(tracing?'跟著淡字寫幾筆，再按「完成」吧！':'先在紅紙上寫幾筆吧！');
  if(!reduced)$('sheet').animate([{transform:'rotate(0)'},{transform:'rotate(2deg)'},{transform:'rotate(-1deg)'},{transform:'rotate(0)'}],{duration:380});
}

// The gallery stores exact PNG blobs in IndexedDB, not external URLs or compressed screenshots.
let dbPromise;
function database(){
  if(!dbPromise) dbPromise=new Promise((resolve,reject)=>{
    const req=indexedDB.open('chunbi-gallery',1);
    req.onupgradeneeded=()=>req.result.createObjectStore('works',{keyPath:'id'});
    req.onsuccess=()=>resolve(req.result);req.onerror=reject;req.onblocked=reject;
  });
  return dbPromise;
}
async function works(method,arg) {
  const db=await database();
  return new Promise((resolve,reject)=>{
    const t=db.transaction('works',method==='getAll'?'readonly':'readwrite'),store=t.objectStore('works');
    const r=arg===undefined?store[method]():store[method](arg);
    t.oncomplete=()=>resolve(r.result);t.onerror=reject;t.onabort=reject;
  });
}
function renderedBlob(canvas){
  return new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(Error('PNG')),'image/png'));
}
function previewImage(canvas){
  const result=makeCanvas(260,260),g=result.getContext('2d');
  const ratio=Math.min(252/canvas.width,252/canvas.height);
  g.imageSmoothingQuality='high';g.drawImage(canvas,(260-canvas.width*ratio)/2,(260-canvas.height*ratio)/2,canvas.width*ratio,canvas.height*ratio);
  return result.toDataURL('image/png');
}
let objectURL;
function revoke(){if(objectURL){URL.revokeObjectURL(objectURL);objectURL=null}}
panel.addEventListener('close',revoke);
function prepareExport(blob,kind,token){
  if(token!==session)return;
  revoke();objectURL=URL.createObjectURL(blob);
  $('finalImage').src=objectURL;
  const fileName='一筆迎春-'+paperKinds[kind].label+'.png';
  const download=$('download');
  download.disabled=false;
  download.onclick=()=>{
    const a=document.createElement('a');a.href=objectURL;a.download=fileName;document.body.appendChild(a);a.click();a.remove();
    $('resultHint').textContent='若未自動下載，可長按上方圖片儲存。';
  };
  const share=$('share');
  const file=new File([blob],fileName,{type:blob.type});
  if(navigator.canShare?.({files:[file]})&&navigator.share){
    share.hidden=false;
    share.onclick=async()=>{
      try{await navigator.share({files:[file],title:'一筆迎春'})}
      catch(e){if(e.name!=='AbortError')notify('無法分享，請下載圖片後再分享。')}
    };
  }else if(window.ClipboardItem&&navigator.clipboard?.write){
    share.hidden=false;share.innerHTML=icon('share')+'複製';
    share.onclick=async()=>{
      try{await navigator.clipboard.write([new ClipboardItem({'image/png':blob})]);notify('已複製春聯圖片。')}
      catch{notify('瀏覽器未允許複製，請下載圖片。')}
    };
  }
}
function imageAndControls(extra,edit){
  return `<div class="final-frame"><img id="finalImage" alt="手寫春聯成品"></div>
    ${extra}
    <div class="actions exports">
    <button class="secondary" id="heart">${icon(edit?'heart':'art')}${edit?'收藏':'作品集'}</button>
    <button class="secondary" id="share" hidden>${icon('share')}分享</button>
    <button class="primary" id="download" disabled>${icon('save')}下載</button></div>
    <p class="message" id="resultHint">原尺寸 PNG 圖片，保留紅紙與墨跡。</p>`;
}
function result(){
  if(down)stopStroke();
  if(!d.s.length)return showEmpty();
  const faces={seal:'篆書',brush:'毛筆',running:'行書'};
  const styles={white:'白文',red:'朱文',gold:'金印'};
  const preference=localRead('imprint');
  const options={
    face:Object.hasOwn(faces,preference?.face)?preference.face:'seal',
    style:Object.hasOwn(styles,preference?.style)?preference.style:'white'
  };
  function choices(label,key,items){
    return `<div class="imprint-row" role="group" aria-label="${label}"><span>${label}</span>
      <div>${Object.entries(items).map(([id,title])=>`<button data-key="${key}" data-option="${id}" aria-pressed="${options[key]===id}">${title}</button>`).join('')}</div></div>`;
  }
  const token=modal('春聯寫好囉',imageAndControls(`
    <div class="sign fieldline">
      <label for="stampName">${icon('seal')}落款</label>
      <input id="stampName" placeholder="輸入 1～4 字（選填）" autocomplete="off" maxlength="8" enterkeyhint="done" aria-describedby="sealNote">
      <button class="secondary" id="sealIt">蓋印</button>
    </div>
    <div class="imprint">
      <div id="sealProof" aria-busy="true"><span>試印中</span></div>
      <div class="imprint-settings">
        ${choices('字體','face',faces)}${choices('印式','style',styles)}
      </div>
    </div>
    <p id="sealNote" role="status" hidden></p>`,true)+`<button class="text-link" id="another">再寫一張</button>`,'result edit-stamp '+shape);
  const field=$('stampName'),toggle=$('sealIt'),proof=$('sealProof'),note=$('sealNote');
  let applied=false,output,blob,revision=0,proofRevision=0;
  function lockExport(){
    $('heart').disabled=$('download').disabled=true;$('share').hidden=true;
    $('heart').innerHTML=icon('heart')+'收藏';$('heart').classList.remove('kept');
    $('resultHint').textContent='正在製作圖片…';
    return ++revision;
  }
  function printStatus(){
    const n=cleanText(field.value).length;
    $('resultHint').textContent=applied?'印章已蓋上，可直接切換字體或印式。':
      n&&n<=4?'目前為試印，按「蓋印」加入春聯。':'原尺寸 PNG 圖片，保留紅紙與墨跡。';
  }
  async function render(stamp=null,current=lockExport()){
    try{
      output=renderFinished(shape,paper,d.s,stamp);
      const data=await renderedBlob(output);
      if(token!==session||revision!==current)return;
      blob=data;prepareExport(blob,shape,token);$('heart').disabled=false;
      printStatus();
      if(stamp&&!reduced)$('finalImage').animate([{transform:'scale(1.02)'},{transform:'scale(.98)'},{transform:'scale(1)'}],{duration:240});
    }catch{
      if(token===session&&revision===current)$('resultHint').textContent='圖片製作失敗，請關閉後重試。';
    }
  }
  function hint(text){
    note.textContent=text;note.hidden=!text;
  }
  async function previewSeal(){
    const request=++proofRevision,letters=cleanText(field.value);
    if(!applied&&!$('download').disabled)printStatus();
    if(letters.length>4){
      hint('姓名印最多可放 4 個字。');
      proof.setAttribute('aria-busy','false');proof.replaceChildren('最多 4 字');return;
    }
    const current=applied?lockExport():null;
    if(applied)$('finalImage').removeAttribute('src');
    proof.setAttribute('aria-busy','true');
    const sample=letters.length?letters:['福'];
    const {canvas,substituted}=await makeStamp(sample,options.face,options.style);
    if(token!==session||request!==proofRevision)return;
    canvas.setAttribute('role','img');
    canvas.setAttribute('aria-label',`${letters.length?'試印':'示意'}「${sample.join('')}」 · ${faces[options.face]} · ${styles[options.style]}`);
    proof.replaceChildren(canvas);proof.setAttribute('aria-busy','false');
    hint(substituted?'部分字無法顯示篆書，已用毛筆或裝置字體補上。':'');
    if(applied)render(canvas,current);
  }
  for(const button of content.querySelectorAll('[data-option]')){
    button.onclick=()=>{
      const {key,option}=button.dataset;
      if(options[key]===option)return;
      options[key]=option;localWrite('imprint',options);
      for(const el of button.parentElement.children)el.setAttribute('aria-pressed',el===button);
      previewSeal();
    };
  }
  toggle.onclick=()=>{
    if(applied){
      $('finalImage').removeAttribute('src');
      applied=false;field.disabled=false;toggle.textContent='蓋印';
      render();previewSeal();
    }else{
      const letters=cleanText(field.value);
      if(!letters.length||letters.length>4){hint('請輸入 1 到 4 個字再蓋印。');field.focus();return}
      applied=true;field.disabled=true;toggle.textContent='移除';tone(220,0,.12,.16);
      previewSeal();
    }
  };
  field.oninput=e=>{if(!e.isComposing)previewSeal()};
  field.oncompositionend=previewSeal;
  field.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing&&e.keyCode!==229)toggle.click()};
  $('heart').onclick=async()=>{
    const button=$('heart'),now=Date.now(),v=revision;
    button.disabled=true;
    try{
      await works('put',{id:now,shape,blob,thumb:previewImage(output)});
      if(token!==session||v!==revision)return;
      button.innerHTML=icon('heart')+'已收藏';button.classList.add('kept');tone(784);
      $('resultHint').textContent='已收藏！到作品集看看你的春聯印章。';
    }catch{button.disabled=false;if(token===session)$('resultHint').textContent='無法存入此瀏覽器，請下載保留。'}
  };
  $('another').onclick=()=>{remember([]);d.focus=d.focus<0?-1:0;panel.close();refresh();reveal();notify('換好新紙了，按「復原」可找回上一張。')};
  render();previewSeal();chime(true);scatter(content,32);
}
$('finish').onclick=result;
function openWork(work){
  const token=modal(paperKinds[work.shape].label,imageAndControls('',false)+'<button class="text-link" id="deleteWork">刪除作品</button>','result');
  prepareExport(work.blob,work.shape,token);$('heart').onclick=gallery;
  $('deleteWork').onclick=()=>{
    modal('刪除這張春聯？','<p class="sub">這張作品會從此瀏覽器移除，刪除後無法復原。</p><div class="actions"><button class="secondary" id="keepIt">取消</button><button class="primary" id="removeIt">確認刪除</button></div>','confirm');
    $('keepIt').onclick=()=>openWork(work);
    $('removeIt').onclick=async()=>{try{await works('delete',work.id);if(panel.open)gallery()}catch{notify('刪除失敗，請再試一次。')}};
  };
}
async function gallery() {
  revoke();
  const token=modal('我的作品集','<p class="sub">收藏只保存在這個瀏覽器，換裝置前請先下載。</p><div id="badges"></div><div id="gridWorks">正在翻找作品…</div>','gallery');
  const list=$('gridWorks');
  try{
    const saved=await works('getAll');if(token!==session)return;
    list.replaceChildren();
    const earned=new Set(saved.map(w=>w.shape)),badges=$('badges');
    const caption=document.createElement('b');
    caption.textContent=earned.size===4?'四款春聯都集齊了！':'集春聯印章　'+earned.size+' / 4';
    badges.append(caption);
    for(const kind of Object.keys(paperKinds)){
      const badge=document.createElement('button');
      const name=paperKinds[kind].label.slice(-2);
      badge.textContent=name;badge.classList.toggle('earned',earned.has(kind));
      badge.title=(earned.has(kind)?'已集到，':'')+'去寫'+name;
      badge.setAttribute('aria-label',badge.title);
      badge.onclick=()=>{panel.close();choose(kind)};
      badges.append(badge);
    }
    if(earned.size===4)scatter(content,24);
    if(!saved.length){
      list.innerHTML='<div class="empty"><div class="catart"></div><b>第一張春聯，等你落筆</b><p>寫好後按「完成」，再點「收藏」。</p><button class="primary" id="writeNow">回去寫春聯</button></div>';
      $('writeNow').onclick=()=>panel.close();return;
    }
    for(const work of saved.reverse()){
      const button=document.createElement('button'),img=new Image();img.src=work.thumb;img.alt='';
      const title=document.createElement('span');title.textContent=paperKinds[work.shape].label;
      const date=document.createElement('small');date.textContent=new Date(work.id).toLocaleDateString('zh-TW');
      button.append(img,title,date);button.onclick=()=>openWork(work);list.append(button);
    }
  }catch{list.className='no-storage';list.textContent='無法開啟作品集。你仍然可以下載自己的春聯。'}
}
$('collection').onclick=gallery;
if(!reduced){
  const rand=rng(2027);
  for(let i=0;i<13;i++){
    const p=document.createElement('i'),w=4+rand()*6,t=15+rand()*14;
    p.style.cssText='width:'+w+'px;height:'+(w*1.48)+'px;left:'+(i%2?9+rand()*21:70+rand()*27)+'%;--time:'+t+'s;--sway:'+(rand()*85-30)+'px;animation-delay:-'+rand()*t+'s';
    $('petals').appendChild(p);
  }
}
