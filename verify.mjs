import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import path from 'node:path';

const here=path.dirname(fileURLToPath(import.meta.url));
const root=path.join(here,fs.existsSync(path.join(here,'docs','index.html'))?'docs':'dist');
const read=name=>fs.readFileSync(path.join(root,name),'utf8');
const html=read('index.html');
for(const [,file] of html.matchAll(/(?:src|href)="([^"#]+)"/g)){
  assert(fs.existsSync(path.join(root,file.split('?')[0])), 'Missing '+file);
}
for(const [,file] of read('style.css').matchAll(/url\(([^)]+)\)/g)){
  assert(fs.existsSync(path.join(root,file)), 'Missing '+file);
}
assert(!html.includes('iframe'));
for(const name of ['paper.js','lettering.js','phrases.js','game.js'])new vm.Script(read(name));
const source=read('paper.js')+'\n'+read('phrases.js');
const {phrases,paperKinds,viewBox,cellBox,dryInk}=vm.runInNewContext(source+'\n({phrases,paperKinds,viewBox,cellBox,dryInk})');
let count=0;
for(const [shape,{n,w,h}] of Object.entries(paperKinds)){
  assert.equal(phrases[shape].length,48);
  assert.equal(new Set(phrases[shape]).size,48);
  for(const guide of phrases[shape]){
    assert.equal(Array.from(guide).length,n,guide);count++;
  }
  if(shape==='diamond')continue;
  const horizontal=shape==='horizontal';
  let edge=horizontal?w:0;
  for(let i=0;i<n;i++){
    const rect=viewBox(shape,i),cell=cellBox(shape,i);
    assert(rect.x>=0&&rect.y>=0&&rect.x+rect.w<=w&&rect.y+rect.h<=h);
    assert(cell.x>=rect.x&&cell.y>=rect.y&&cell.x+cell.w<=rect.x+rect.w&&cell.y+cell.h<=rect.y+rect.h);
    assert.equal(horizontal?rect.x+rect.w:rect.y,edge);
    edge=horizontal?rect.x:rect.y+rect.h;
  }
  assert.equal(edge,horizontal?0:h);
}
assert.equal(new Set(Object.values(phrases).flat()).size,192);
const glyphs=new Set(Object.values(phrases).flat().join(''));
const styles=read('guide-fonts.css').split('\n').filter(line=>line.startsWith('@font-face'));
for(const face of ['Brush','Running']){
  const files=styles.filter(line=>line.includes('font-family:Chunbi'+face+';'));
  const chars=new Set(),core=new Set();
  for(const rule of files){
    const pathName=rule.match(/url\(([^)]+)\)/)[1];
    const bytes=fs.readFileSync(path.join(root,pathName));
    assert.equal(bytes.toString('ascii',0,4),'wOF2',pathName);
    assert.equal(bytes.readUInt32BE(8),bytes.length);
    for(const [,lo,hi] of rule.matchAll(/U\+([A-F0-9]+)(?:-([A-F0-9]+))?/g)){
      for(let n=parseInt(lo,16);n<=parseInt(hi||lo,16);n++){
        const ch=String.fromCodePoint(n);
        assert(!chars.has(ch),'Overlapping font ranges for '+ch);
        chars.add(ch);
        if(pathName.endsWith('-core.woff2'))core.add(ch);
      }
    }
  }
  for(const ch of glyphs)assert(core.has(ch),face+' missing '+ch);
  assert(chars.size>17000);
  assert(read('art/fonts/'+face.toLowerCase()+'-OFL.txt').includes('SIL OPEN FONT LICENSE'));
  console.log(face+': '+glyphs.size+' prompt characters in core, '+chars.size+' available in total.');
}
// Exercise the canvas guide in every layout. 春 and 一 must also respect the selected face.
const log=[];
const ctx=new Proxy({
  measureText:()=>({actualBoundingBoxLeft:-12,actualBoundingBoxRight:87,
    actualBoundingBoxAscent:85,actualBoundingBoxDescent:12}),
  fillText(ch,x,y){assert(Number.isFinite(x+y));log.push([ch,this.font])},
}, {get:(o,k)=>o[k]??(()=>{})});
const paint=vm.runInNewContext(source+'\npaintGuide');
for(const family of ['ChunbiBrush','ChunbiRunning']){
  for(const [shape,words] of Object.entries(phrases)){
    for(const word of words){
      log.length=0;
      paint(ctx,shape,word,true,viewBox(shape,-1),family);
      assert.equal(log.map(d=>d[0]).join(''),word);
      assert(log.every(d=>d[1].includes(family)));
    }
  }
}
log.length=0;
paint(ctx,'diamond','',false,viewBox('diamond',-1),'ChunbiBrush');
assert.equal(log.length,0);
let strokes=0;
const numeric=(...args)=>{for(const a of args)assert(Number.isFinite(a))};
const brush={save(){},restore(){},fill(){},beginPath(){},stroke(){},ellipse:numeric,arc:numeric,moveTo:numeric,lineTo:numeric};
for(const w of [10,50,120,193])for(const pen of [true,false])for(const [x,y] of [[5,2],[0,400],[-100,60],[430,20],[390,250],[-10,-330],[2,1]]){
  dryInk(brush,{w,pen,p:[[0,0,w*.24],[x/2,y/2,w*.42],[x,y,w*.35]]});
  strokes++;
}
console.log('Verified assets, '+count+' guides, four formats, all zoomed cells and '+strokes+' brush paths.');

// The delivered transport blocks must reassemble into the unmodified upstream font.
const {createHash}=await import('node:crypto');
const {gunzipSync}=await import('node:zlib');
const storage=path.join(root,'art/chongxi');
const parts=fs.readdirSync(storage).filter(f=>f.endsWith('.bin')).sort();
const raw=parts.map(name=>gunzipSync(fs.readFileSync(path.join(storage,name))));
const original=Buffer.concat(raw);
const hash=createHash('sha256').update(original).digest('hex');
assert.equal(hash,'b5f52fe62e84b2b18ff4b586d9838d157e05925eca847ecd48c915ba4dcd735a');
assert(read('art/chongxi/NOTICE.txt').includes(hash));
for(const js of ['seal-font.js','seal.js'])assert(html.includes('src="'+js));
const stampSource=source+'\n'+read('seal-font.js')+'\n'+read('seal.js');
class Path2D {
  moveTo=numeric;lineTo=numeric;quadraticCurveTo=numeric;closePath(){}
}
const {readSealIndex,sealOutline,sealBlocks,sealBlockSize,sealCells,sealPosition}=vm.runInNewContext(
  stampSource+'\n({readSealIndex,sealOutline,sealBlocks,sealBlockSize,sealCells,sealPosition})',{Path2D});
raw.forEach((part,i)=>{
  if(i<raw.length-1)assert.equal(part.length,sealBlockSize);
  sealBlocks.set(i,Promise.resolve(part));
});
const lookup=readSealIndex(raw[0]);
let mapped=0,cross=0;
for(let code=0;code<=0x10ffff;code++){
  const range=lookup(code);
  if(!range)continue;
  if(Math.floor(range.start/sealBlockSize)!==Math.floor((range.end-1)/sealBlockSize))cross++;
  const glyph=await sealOutline(String.fromCodePoint(code));
  assert(glyph.width>0&&glyph.height>0&&glyph.path instanceof Path2D);mapped++;
}
assert.equal(mapped,11604);assert(cross>0);
for(const ch of '一筆迎春福林小王明之印')assert(await sealOutline(ch),ch);
assert.equal(await sealOutline('喵'),null);
for(let n=1;n<=4;n++){
  const layout=sealCells(n);
  assert.equal(layout.length,n);
  for(const [x,y,w,h] of layout)assert(x>5&&x+w<95&&y>5&&y+h<95);
  if(n>1)assert(layout[0][0]>layout.at(-1)[0]);
  if(n===3)assert(layout[0][3]>layout[1][3]&&layout[1][1]<layout[2][1]);
  if(n===4)assert(layout[0][0]===layout[1][0]&&layout[2][1]<layout[3][1]);
}
for(const [shape,{w,h}] of Object.entries(paperKinds)){
  const first=sealPosition(shape,[]);
  const moved=sealPosition(shape,[{p:[[first.x,first.y,20]]}]);
  assert.notDeepEqual(moved,first);
  for(const {x,y,size} of [first,moved]){
    assert(Math.min(x,w-x,y,h-y)>size*.53);
    if(shape==='diamond')assert(Math.abs(x-w/2)+Math.abs(y-h/2)+size*1.04<w/2-60);
  }
}
console.log('Verified the Chong Xi font hash, '+mapped+' Unicode entries, '+cross+' split outlines and all name seal layouts.');

// Check the board's gesture policy without disabling zoom on the document.
const guardFile='gestures.js';
assert(html.indexOf('src="'+guardFile)>=0&&html.indexOf('src="'+guardFile)<html.indexOf('src="game.js'));
assert(!/user-scalable\s*=\s*no|maximum-scale\s*=\s*1\b/i.test(html));
assert(html.indexOf('</main>')<html.indexOf('<dialog'));
assert(/#game,[^{]+\{touch-action:none/.test(read('style.css')));
const bindGestures=vm.runInNewContext(read(guardFile)+'\nbindWritingGestures');
const target=(interactive=false)=>({closest:()=>interactive?{}:null});
const inkTarget=target(),corner=target(),tool=target(true);
function element(){
  const listeners=new Map();
  return {
    addEventListener(type,fn,opt){assert(!opt?.passive);listeners.set(type,fn)},
    dispatch(type,t,props={}){
      const event={target:t,defaultPrevented:false,cancelable:true,
        preventDefault(){this.defaultPrevented=true},stopPropagation(){this.stopped=true},...props};
      listeners.get(type)?.(event);
      return event;
    }
  };
}
const board=element(),pad=element();
pad.contains=t=>t===inkTarget||t===corner;
let writing=false;
bindGestures(board,pad,()=>writing);
const blocked=(type,t,init)=>board.dispatch(type,t,init).defaultPrevented;
for(const type of ['gesturestart','gesturechange','gestureend','dblclick']){
  assert(blocked(type,inkTarget));assert(blocked(type,tool));
}
for(const type of ['touchstart','touchmove']){
  assert(!blocked(type,inkTarget,{touches:[1]}));
  assert(!blocked(type,tool,{touches:[1]}));
  for(const t of [corner,inkTarget,tool])assert(blocked(type,t,{touches:[1,2]}));
}
assert(!blocked('touchend',inkTarget,{touches:[],timeStamp:1000}));
assert(blocked('touchend',corner,{touches:[],timeStamp:1180}));
assert(!blocked('touchend',tool,{touches:[],timeStamp:1300}));
assert(!blocked('touchend',corner,{touches:[],timeStamp:1400}));
assert(!blocked('wheel',inkTarget,{ctrlKey:false}));
assert(blocked('wheel',corner,{ctrlKey:true}));
assert(!blocked('wheel',tool,{ctrlKey:true}));
assert(!blocked('click',tool,{detail:1}));
assert(pad.dispatch('contextmenu',inkTarget).defaultPrevented);
writing=true;
assert(!blocked('touchstart',inkTarget,{touches:[1]}));
assert(blocked('touchstart',tool,{touches:[1]}));
assert(blocked('wheel',tool,{ctrlKey:true}));
assert(!blocked('click',tool,{detail:0}));
const palm=board.dispatch('click',tool,{detail:1});
assert(palm.stopped&&palm.defaultPrevented);
console.log('Verified board gesture cancellation, secondary contacts, toolbar taps and keyboard access.');
