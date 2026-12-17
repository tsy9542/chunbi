'use strict';
// Read the original Chong Xi OTF in fixed-size transport blocks. Only the
// index and the blocks for the requested characters need to cross the network.
// See art/chongxi/NOTICE.txt for the source, credits and license.
const sealBlockSize=768*1024;
const sealBlocks=new Map();
function getSealBlock(index){
  if(sealBlocks.has(index))return sealBlocks.get(index);
  const request=(async()=>{
    const controller=new AbortController();
    const timer=setTimeout(()=>controller.abort(),12000);
    try{
      const url='art/chongxi/'+String(index).padStart(2,'0')+'.bin';
      const response=await fetch(url,{signal:controller.signal});
      if(!response.ok)throw new Error('Unable to load seal font');
      const stream=response.body.pipeThrough(new DecompressionStream('gzip'));
      return new Uint8Array(await new Response(stream).arrayBuffer());
    }finally{clearTimeout(timer)}
  })();
  sealBlocks.set(index,request);
  request.catch(()=>sealBlocks.delete(index));
  return request;
}

// This font uses a format 12 cmap, long loca entries and simple TrueType
// contours. The font verification test walks every character and every block.
function readSealIndex(bytes){
  const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
  const tables={};
  for(let i=0;i<v.getUint16(4);i++){
    const pos=12+i*16;
    tables[String.fromCharCode(...bytes.subarray(pos,pos+4))]=v.getUint32(pos+8);
  }
  if(v.getInt16(tables.head+50)!==1)throw new Error('Expected long loca entries');
  const em=v.getUint16(tables.head+18);
  let cmap;
  for(let i=0;i<v.getUint16(tables.cmap+2);i++){
    const pos=tables.cmap+v.getUint32(tables.cmap+8+i*8);
    if(v.getUint16(pos)===12){cmap=pos;break}
  }
  if(!cmap)throw new Error('Missing Unicode map');
  const groups=v.getUint32(cmap+12);
  return code=>{
    let lo=0,hi=groups-1;
    while(lo<=hi){
      const i=(lo+hi)>>>1,p=cmap+16+i*12,first=v.getUint32(p);
      if(code<first)hi=i-1;
      else if(code>v.getUint32(p+4))lo=i+1;
      else{
        const id=v.getUint32(p+8)+code-first;
        const start=tables.glyf+v.getUint32(tables.loca+4*id);
        const end=tables.glyf+v.getUint32(tables.loca+4*id+4);
        return id&&end>start?{start,end,em}:null;
      }
    }
    return null;
  };
}
function decodeSealOutline(bytes,em){
  const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
  const count=view.getInt16(0);
  if(count<=0)throw new Error('Expected simple glyph');
  const left=view.getInt16(2),bottom=view.getInt16(4);
  const width=view.getInt16(6)-left,height=view.getInt16(8)-bottom;
  const ends=Array.from({length:count},(_,i)=>view.getUint16(10+i*2));
  const len=ends[count-1]+1;
  let pos=10+count*2;
  pos+=2+view.getUint16(pos);
  const flags=[];
  while(flags.length<len){
    const flag=view.getUint8(pos++),run=(flag&8)?view.getUint8(pos++):0;
    for(let i=0;i<=run;i++)flags.push(flag);
  }
  function coords(short,same){
    let at=0;
    return flags.map(flag=>{
      if(flag&short)at+=view.getUint8(pos++)*(flag&same?1:-1);
      else if(!(flag&same)){at+=view.getInt16(pos);pos+=2}
      return at;
    });
  }
  const xs=coords(2,16),ys=coords(4,32),path=new Path2D();
  const on=i=>flags[i]&1;
  let start=0;
  for(const last of ends){
    if(on(start))path.moveTo(xs[start],ys[start]);
    else if(on(last))path.moveTo(xs[last],ys[last]);
    else path.moveTo((xs[start]+xs[last])/2,(ys[start]+ys[last])/2);
    for(let i=start;i<=last;i++){
      if(on(i)){if(i>start)path.lineTo(xs[i],ys[i]);continue}
      const j=i===last?start:i+1;
      if(on(j)){
        path.quadraticCurveTo(xs[i],ys[i],xs[j],ys[j]);i++;
      }else path.quadraticCurveTo(xs[i],ys[i],(xs[i]+xs[j])/2,(ys[i]+ys[j])/2);
    }
    path.closePath();start=last+1;
  }
  return {path,em,left,bottom,width,height};
}
let sealLookup;
async function sealOutline(letter){
  if(!sealLookup)sealLookup=readSealIndex(await getSealBlock(0));
  const record=sealLookup(letter.codePointAt(0));
  if(!record)return null;
  const {start,end,em}=record;
  const first=Math.floor(start/sealBlockSize),last=Math.floor((end-1)/sealBlockSize);
  const data=await getSealBlock(first),offset=start%sealBlockSize;
  if(first===last)return decodeSealOutline(data.subarray(offset,offset+end-start),em);
  const bytes=new Uint8Array(end-start);
  bytes.set(data.subarray(offset));
  bytes.set((await getSealBlock(last)).subarray(0,end-last*sealBlockSize),data.length-offset);
  return decodeSealOutline(bytes,em);
}
