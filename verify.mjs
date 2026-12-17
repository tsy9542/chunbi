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
