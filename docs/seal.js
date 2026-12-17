'use strict';
// Cells follow the reading order of a Chinese name seal, starting at the right.
function sealCells(n){
  switch(n){
    case 1:return [[11,10,78,80]];
    case 2:return [[52.5,10,37.5,80],[10,10,37.5,80]];
    case 3:return [[52.5,10,37.5,80],[10,10,37.5,37.5],[10,52.5,37.5,37.5]];
    case 4:return [[52.5,10,37.5,37.5],[52.5,52.5,37.5,37.5],[10,10,37.5,37.5],[10,52.5,37.5,37.5]];
    default:throw new RangeError('Name seals take one to four characters');
  }
}
function stampGlyph(g,[x,y,w,h],outline,letter,family){
  g.save();g.translate(x+w/2,y+h/2);
  if(outline){
    // The source font uses a bottom-left origin. Center the actual ink bounds.
    const {width,height,left,bottom,em,path}=outline;
    g.scale(w/Math.max(em*.48,width),-h/Math.max(em*.64,height));
    g.translate(-left-width/2,-bottom-height/2);
    g.fill(path);
  }else{
    g.font='400 160px '+family+', "BiauKai", "Kaiti TC", "DFKai-SB", Chun, serif';
    g.textAlign='left';g.textBaseline='alphabetic';
    const m=g.measureText(letter);
    const l=m.actualBoundingBoxLeft,r=m.actualBoundingBoxRight;
    const a=m.actualBoundingBoxAscent,b=m.actualBoundingBoxDescent;
    g.scale(w/Math.max(88,l+r),h/Math.max(114,a+b));
    g.fillText(letter,(l-r)/2,(a-b)/2);
  }
  g.restore();
}
async function makeStamp(letters,face,style){
  const cells=sealCells(letters.length);
  const glyphs=await Promise.all(letters.map(ch=>face==='seal'?sealOutline(ch).catch(()=>null):null));
  const family=face==='running'?'ChunbiRunning':'ChunbiBrush';
  const substitutes=letters.filter((_,i)=>!glyphs[i]);
  if(substitutes.length){
    try{await document.fonts.load('400 160px '+family,substitutes.join(''))}catch{/* use local fallback */}
  }
  const canvas=makeCanvas(500,500),g=canvas.getContext('2d'),rand=rng(49812);
  g.scale(5,5);
  const red=style==='red',gold=style==='gold';
  const wash=(...colors)=>{
    const gradient=g.createLinearGradient(12,0,82,102);
    colors.forEach((color,i)=>gradient.addColorStop(i/(colors.length-1),color));
    return gradient;
  };
  const ink=wash('#bc2718','#a3120d','#c82813');
  const foil=wash('#ffefac','#efb344','#ffed99','#ffc665');
  const paper=wash('#fff8dc','#ffe9c2','#fff4da');
  const foreground=gold?foil:red?ink:paper;
  function frame(inset,radius){
    g.beginPath();g.roundRect(inset,inset,100-2*inset,100-2*inset,radius);
  }
  // Print on a warm field so a vermilion seal stays visible on red paper.
  frame(1,5);g.fillStyle=gold?'#861b10':red?paper:ink;g.fill();
  g.strokeStyle=red?paper:foreground;g.lineWidth=1.4;g.stroke();
  frame(5,2.8);g.lineWidth=red?4.7:gold?2.4:1.35;g.strokeStyle=foreground;g.stroke();
  g.fillStyle=foreground;
  letters.forEach((ch,i)=>stampGlyph(g,cells[i],glyphs[i],ch,family));
  // Sparse ink skips and chips. Seeded to match every repeat impression.
  g.globalCompositeOperation='destination-out';
  for(let i=0;i<410;i++){
    const r=.18+rand()*.6;
    g.globalAlpha=.08+rand()*.38;
    g.fillRect(rand()*100,rand()*100,r,r*1.5);
  }
  g.translate(50,50);
  for(let i=0;i<4;i++){
    g.rotate(Math.PI/2);
    for(let j=0;j<20;j++){
      g.globalAlpha=rand()*.65+.25;
      g.beginPath();g.arc(rand()*91-45,-49.6,rand()*1.55+.22,0,Math.PI*2);g.fill();
    }
  }
  return {canvas,substituted:face==='seal'&&substitutes.length>0};
}
