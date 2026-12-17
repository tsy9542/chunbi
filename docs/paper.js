// All geometry is kept at export resolution. Viewport changes never resample the handwriting.
const paperKinds = {
  diamond:{label:'菱形斗方', n:1, w:1600,h:1600,u:900, x:350,y:350},
  short:{label:'四字短聯', n:4, w:608,h:2136,u:500,x:54,y:68},
  long:{label:'七字長聯', n:7, w:608,h:3636,u:500,x:54,y:68},
  horizontal:{label:'四字橫批', n:4, w:2136,h:608,u:500,x:68,y:54}
};
function rng(seed) {
  return () => {seed = 1664525 * seed + 1013904223 >>> 0; return seed / 4294967296};
}
function makeCanvas(w,h) {
  const c=document.createElement('canvas'); c.width=w; c.height=h; return c;
}
function cellBox(shape,i){
  const {x,y,u,n}=paperKinds[shape],horizontal=shape==='horizontal';
  return {x:horizontal?x+(n-1-i)*u:x,y:horizontal?y:y+u*i,w:u,h:u};
}
function viewBox(shape,focus){
  const {w,h}=paperKinds[shape];
  if(focus<0) return {x:0,y:0,w,h};
  const cell=cellBox(shape,focus), hor=shape==='horizontal';
  const last=paperKinds[shape].n-1;
  // Include the decorative end margins for the first and final character.
  const extra=(focus===0 || focus===last)?68:0;
  return hor?{x:focus===last?0:cell.x,y:0,w:cell.w+extra,h}
            :{x:0,y:focus===0?0:cell.y,w,h:cell.h+extra};
}
function paperClip(ctx,shape) {
  const {w,h}=paperKinds[shape];
  ctx.beginPath();
  if(shape==='diamond'){
    ctx.moveTo(w/2,0);ctx.lineTo(w,h/2);ctx.lineTo(w/2,h);ctx.lineTo(0,h/2);
  }else ctx.rect(0,0,w,h);
  ctx.closePath();ctx.clip();
}
function innerFrame(g,w,h){
  const dim=Math.min(w,h);
  const grad=g.createLinearGradient(0,0,w,h);
  ['#f9c96c','#ffe19a','#e1a142','#ffe2a5','#edb655','#fad781'].forEach((v,i)=>grad.addColorStop(i/5,v));
  g.strokeStyle=g.fillStyle=grad;g.globalAlpha=.9;
  const border=dim*.029;
  g.lineWidth=dim*.0025;g.strokeRect(border,border,w-2*border,h-2*border);
  g.lineWidth=dim*.00135;
  const inset=dim*.0415, size=dim*.143;
  g.lineJoin='round';g.lineCap='round';g.beginPath();
  for(const j of [inset,h-inset]){g.moveTo(inset+size,j);g.lineTo(w-inset-size,j)}
  for(const i of [inset,w-inset]){g.moveTo(i,inset+size);g.lineTo(i,h-inset-size)}
  g.stroke();
  // Interlocking fret and stylized cloud curls, reflected in all four corners.
  const key=new Path2D('M100 0H70V12H82V5H77M70 0H44V24H56V12H27V0H0V27H12V56H24V44H0V70H12V82H5V77M0 70V100');
  const curl=new Path2D('M94 0Q90 22 64 24C51 25 49 41 58 42C69 44 70 31 63 31Q58 31 59 36 M0 94Q22 90 24 64C25 51 41 49 42 58C44 69 31 70 31 63Q31 58 36 59 M12 7V13Q11 32 35 35Q32 11 13 12');
  const leaf=new Path2D('M19 19Q30 20 31 31Q21 30 19 19M39 39Q51 41 50 50Q41 51 39 39M50 51Q52 60 63 63Q60 53 50 51M56 50Q74 49 87 28Q69 43 56 50M50 56Q49 74 28 87Q43 69 50 56');
  const s=size/100;
  for(const ix of [-1,1])for(const iy of [-1,1]){
    g.save();g.translate(ix===1?inset:w-inset,iy===1?inset:h-inset);g.scale(s*ix,s*iy);
    g.lineWidth=2.15;g.stroke(key);g.lineWidth=1.65;g.stroke(curl);g.fill(leaf);
    [[69,69,2],[77,77,1.2],[34,5,2],[5,34,2]].forEach(([x,y,r])=>{g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill()});g.restore();
  }
  g.globalAlpha=1;
}
let texture;
function grain() {
  if(texture)return texture;
  texture=makeCanvas(384,384);
  const c=texture.getContext('2d'), map=c.createImageData(384,384),d=map.data;
  const rnd=rng(6589);
  for(let j=0;j<d.length;j+=4){
    const light=rnd()>.51;
    d[j]=light?255:73;d[j+1]=light?211:6;d[j+2]=light?144:2;d[j+3]=(rnd()+rnd())*15;
  }
  c.putImageData(map,0,0);
  for(let k=0;k<1500;k++){
    const x=rnd()*384,y=rnd()*384,dx=(rnd()-.5)*37,dy=(rnd()-.5)*37;
    c.strokeStyle=rnd()>.5?'#ffcf8b14':'#66110512';c.lineWidth=rnd()*1.7;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+dx/2+3,y+dy*.6,x+dx,y+dy);c.stroke();
  }
  return texture;
}
function renderPaper(shape,pattern="blossom"){
  const {w,h}=paperKinds[shape],canvas=makeCanvas(w,h),g=canvas.getContext('2d');
  const rnd=rng(w*3+h),diamond=shape==='diamond';
  g.save();
  if(diamond){g.translate(w/2,0);g.rotate(Math.PI/4)}
  const W=diamond?w/Math.SQRT2:w,H=diamond?W:h;
  g.beginPath();g.rect(0,0,W,H);g.clip();
  const edge=g.createLinearGradient(0,0,W*.25,H);
  edge.addColorStop(0,'#db2819');edge.addColorStop(.35,'#e6341e');edge.addColorStop(.7,'#de2315');edge.addColorStop(1,'#c51812');
  g.fillStyle=edge;g.fillRect(0,0,W,H);
  for(let k=0;k<260;k++){
    const x=rnd()*W,y=rnd()*H,r=rnd()*170+30,shade=g.createRadialGradient(x,y,0,x,y,r);
    shade.addColorStop(0,rnd()>.5?'#ff9a4520':'#8d091216');shade.addColorStop(1,'#e6271800');
    g.fillStyle=shade;g.fillRect(x-r,y-r,2*r,2*r);
  }
  g.fillStyle=g.createPattern(grain(),'repeat');g.fillRect(0,0,W,H);
  g.strokeStyle='#9e221764';g.lineWidth=5;g.strokeRect(0,0,W,H);
  // Torn fragments of gold leaf, concentrated toward the deckle edges.
  const n=W*H/830;
  for(let k=0;k<n;k++){
    const x=rnd()*W,y=rnd()*H;
    const outside=Math.min(x,y,W-x,H-y)<Math.min(W,H)*.17;
    if(!outside && rnd()<.46) continue;
    const r=(.6+Math.pow(rnd(),5)*6)*(outside?1:.73)*(diamond?1:.75);
    g.globalAlpha=.22+rnd()*.63;g.fillStyle=['#fff2aa','#ffc255','#ffe493','#e89927'][k%4];
    g.beginPath();
    const a=rnd()*Math.PI;
    for(let j=0;j<9;j++){
      const t=j*Math.PI*2/9,dx=Math.cos(t)*r*(.55+rnd()*.68),dy=Math.sin(t)*r*(.25+rnd()*.54);
      g.lineTo(x+dx*Math.cos(a)-dy*Math.sin(a),y+dy*Math.cos(a)+dx*Math.sin(a));
    }
    g.closePath();g.fill();
    if(r>3){g.fillRect(x+9,y-6,2.5,3);g.fillRect(x+6,y+3,1.2,1.5)}
  }
  innerFrame(g,W,H);decorate(g,W,H,pattern);
  g.restore();return canvas;
}
// A typeface is only passed for removable guides, never the player's seal.
function drawWord(g,letter,x,y,size,family='') {
  g.save();
  if(family){
    g.font='400 '+Math.round(size)+'px '+family+', "BiauKai", "Kaiti TC", "KaiTi", "DFKai-SB", Chun, serif';
    g.textAlign='left';g.textBaseline='alphabetic';
    const m=g.measureText(letter);
    // Center on the ink bounds. Preserve small strokes, e.g. 一, at their natural scale.
    const width=m.actualBoundingBoxLeft+m.actualBoundingBoxRight;
    const height=m.actualBoundingBoxAscent+m.actualBoundingBoxDescent;
    const scale=Math.min(1,size*.95/Math.max(1,width,height));
    g.translate(x,y);g.scale(scale,scale);
    g.fillText(letter,(m.actualBoundingBoxLeft-m.actualBoundingBoxRight)/2,
      (m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2);
  }else if(letter==='春'||letter==='一'){
    g.translate(x-size*.50,y-size*.50);g.scale(size/100,size/100);g.fill(new Path2D(letter==='春'?springPath:yi));
  }else{
    g.font='700 '+Math.round(size)+'px "BiauKai", "Kaiti TC", "KaiTi", "DFKai-SB", Chun, "Noto Serif CJK TC", serif';
    g.textAlign='center';g.textBaseline='alphabetic';
    const m=g.measureText(letter);
    g.fillText(letter,x,y+(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2,size);
  }
  g.restore();
}
function paintGuide(g,shape,copy,grid,box,family=''){
  g.clearRect(0,0,box.w,box.h);g.save();g.translate(-box.x,-box.y);
  const {u,n,w,h}=paperKinds[shape],diamond=shape==='diamond';
  paperClip(g,shape);
  for(let i=0;i<n;i++){
    const cell=cellBox(shape,i),cx=cell.x+u/2,cy=cell.y+u/2;
    if(grid){
      const r=u*.5;
      g.strokeStyle='#ffd6a088';g.lineWidth=u*.003;g.setLineDash([u*.015,u*.011]);g.beginPath();
      g.moveTo(cx-r,cy-r);g.lineTo(cx+r,cy+r);g.moveTo(cx-r,cy+r);g.lineTo(cx+r,cy-r);
      g.moveTo(diamond?0:cx-r,cy);g.lineTo(diamond?w:cx+r,cy);
      g.moveTo(cx,diamond?0:cy-r);g.lineTo(cx,diamond?h:cy+r);g.stroke();
      if(!diamond){g.setLineDash([]);g.strokeRect(cell.x,cell.y,u,u)}
    }
    if(copy){
      g.fillStyle=family?'rgba(99,6,1,.44)':diamond?'rgba(116,5,4,.37)':'rgba(110,4,1,.40)';
      const scale=family ? (diamond ? 1.02 : .95) : (diamond ? .95 : .91);
      drawWord(g,Array.from(copy)[i],cx,cy,u*scale,family);
    }
  }
  g.restore();
}
// Favor the lower left. Move along the margin if a flourish occupies that spot.
function sealPosition(shape,strokes){
  const {w,h}=paperKinds[shape],diamond=shape==='diamond';
  const size=diamond?154:98;
  const places=diamond?[0,62,-62,124,-124,186,-186].map(offset=>[w*.33+offset,h*.675+offset])
    :[[107,h-119],[168,h-93],[95,h-190],[95,h-262],[237,h-93],[95,h-332]];
  let best=Infinity,choice;
  for(const [x,y] of places){
    let score=0;
    for(const {p} of strokes){
      for(const [a,b,r] of p){
        const depth=size*.54+r+6-Math.max(Math.abs(x-a),Math.abs(y-b));
        if(depth>0)score+=depth;
      }
      if(score>=best)break;
    }
    if(score<best){choice={x,y,size};best=score}
    if(!best)break;
  }
  return choice;
}
function inscribe(g,shape,stamp,strokes) {
  if(!stamp)return;
  const {x,y,size}=sealPosition(shape,strokes);
  g.save();g.translate(x,y);g.rotate(-.036);
  g.imageSmoothingQuality='high';
  g.drawImage(stamp,-size/2,-size/2,size,size);g.restore();
}

// A stroke stores a pressure-adjusted radius for every point. Quadratic interpolation
// is shared by live drawing, undo, the gallery, and the full-resolution PNG export.
const tones={black:'#211b18',gold:'#fbd369',white:'#fff9e9'};
function brushPaint(g,color,shape) {
  if(color!=='gold') return tones[color];
  const {w,h}=paperKinds[shape],grad=g.createLinearGradient(0,0,w*.42,h);
  const count=Math.max(4,Math.round(h/350));
  for(let i=0;i<=count;i++)grad.addColorStop(i/count,['#f8c654','#ffed9b','#f7cd65','#e7a732'][i%4]);
  return grad;
}
function strokeContext(canvas,stroke,shape,view){
  const g=canvas.getContext('2d');g.save();
  g.translate(-view.x,-view.y);paperClip(g,shape);
  if(stroke.f>=0){
    const clip=viewBox(shape,stroke.f);
    g.beginPath();g.rect(clip.x,clip.y,clip.w,clip.h);g.clip();
  }
  g.fillStyle=brushPaint(g,stroke.c,shape);
  return g;
}
const halfway=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2];
function nib(g,x,y,r,t) {
  g.beginPath();g.ellipse(x,y,r*.90,r*1.04,-.60,0,Math.PI*2);g.fill();
  // Slightly split hairs follow the outer edge of the tuft.
  for(let i=0;i<8;i++){
    const a=i*2.4+.045*Math.sin(t*.075+3*i);
    const l=(.90+.05*Math.sin(a*2)+.065*Math.sin(t*.023+i))*r;
    const xx=x+Math.cos(a)*l,yy=y+Math.sin(a)*l;
    g.beginPath();g.arc(xx,yy,r*.115,0,Math.PI*2);g.fill();
    if(i%3===0) {g.globalAlpha=.54;g.beginPath();g.arc(xx+Math.cos(a)*r*.14,yy+Math.sin(a)*r*.14,r*.041,0,Math.PI*2);g.fill();g.globalAlpha=1}
  }
}
function segment(g,stroke,i,end=false) {
  const p=stroke.p,b=p[i];
  if(i===0){nib(g,b[0],b[1],b[2],0);return}
  const a=halfway(p[i-1],b);
  const c=end?[b[0],b[1],Math.max(1,b[2]*stroke.tail)]:halfway(b,p[i+1]);
  const start=i===1?p[0]:a;
  const L=Math.hypot(c[0]-start[0],c[1]-start[1]);
  const steps=Math.max(1,Math.ceil(L/Math.min(6,Math.max(1,Math.min(start[2],b[2],c[2])*.16))));
  for(let k=1;k<=steps;k++){
    const t=k/steps,s=1-t;
    const sample=j=>s*s*start[j]+2*s*t*b[j]+t*t*c[j];
    const x=sample(0),y=sample(1);
    nib(g,x,y,sample(2),x+y*1.3);
  }
}
function paintStroke(canvas,s,shape,box) {
  if(s.f>=0 && box.w<paperKinds[shape].w && shape==='horizontal' && viewBox(shape,s.f).x!==box.x)return;
  if(s.f>=0 && box.h<paperKinds[shape].h && shape!=='horizontal' && viewBox(shape,s.f).y!==box.y)return;
  const g=strokeContext(canvas,s,shape,box);
  if(s.w && s.p.length>1) dryInk(g,s); else for(let i=0;i<s.p.length;i++)segment(g,s,i,i===s.p.length-1);
  g.restore();
}
function renderFinished(shape,paper,strokes,stamp){
  const {w,h}=paperKinds[shape],out=makeCanvas(w,h),g=out.getContext('2d');
  g.drawImage(paper,0,0);
  for(const s of strokes)paintStroke(out,s,shape,{x:0,y:0,w,h});
  inscribe(g,shape,stamp,strokes);return out;
}

// On lift, fit the last inked stroke to its path length and direction. A long
// left sweep sheds ink gradually. A right sweep gets a heavier foot before
// lifting. A stylus mostly follows the artist's own pressure curve.
function dryInk(g,s){
  const pts=s.p,n=pts.length,w=s.w,pen=s.pen;
  const path=[];
  let total=0;
  function sample(x,y,r){
    const prev=path[path.length-1];
    if(prev)total+=Math.hypot(x-prev.x,y-prev.y);
    path.push({x,y,r,d:total});
  }
  sample(...pts[0]);
  for(let i=1;i<n;i++){
    const b=pts[i],a=i===1?pts[0]:halfway(pts[i-1],b),c=i===n-1?b:halfway(b,pts[i+1]);
    const length=Math.hypot(c[0]-a[0],c[1]-a[1]);
    const steps=Math.max(1,Math.ceil(length/Math.min(3.5,w*.09)));
    for(let j=1;j<=steps;j++){
      const t=j/steps,u=1-t;
      const q=k=>a[k]*u*u+2*b[k]*u*t+c[k]*t*t;
      sample(q(0),q(1),q(2));
    }
  }
  if(total<.46*w){for(const v of path)nib(g,v.x,v.y,v.r,v.d);return}
  const end=path[path.length-1],base=path.find(point=>point.d>=total-Math.min(w*1.25,total*.58));
  const ang=Math.atan2(end.y-base.y,end.x-base.x);
  const dx=Math.cos(ang),dy=Math.sin(ang);
  const left=dx<-.24&&dy>.04,right=dx>.4&&dy>.29;
  const sweep=left||right||dy<-.47;
  const lean=Math.min(w,total*.45),taper=pen ? .42:left?1.68:right ? .96:dy>.68?1.15:sweep?1.2:.64;
  const fade=Math.min(lean*taper,total*.54);
  const startLen=Math.min(lean*(right ? .91:.48),total*.42);
  const amount=pen ? .25:1;
  const hairs=[[],[],[],[]];
  g.save();g.strokeStyle=g.fillStyle;
  for(const {x,y,r,d} of path){
    const rem=total-d,k=d/total;
    const head=Math.max(0,1-d/startLen),tail=Math.max(0,1-rem/fade);
    const heel=Math.exp(-(((rem-fade)/(lean*.47))**2));
    const variation=(1-.095*Math.sin(k*Math.PI)+.038*Math.cos(k*9))*
      (1+heel*(right ? .40:sweep ? .015:.18))* (left?1-.19*k:right ? .76+.34*k:1);
    const width=r*(1+amount*(variation-1))*
      (1-head*(pen ? .25 : right ? .77 : .54))*(1-tail*(sweep ? .965 : dy>.68 ? .8 : .59));
    const R=Math.max(.65,width),tone=1+.018*Math.sin(d*.12)+.023*Math.cos(d*.33);
    const X=x-amount*lean*(.09*head+.04*heel);
    const Y=y+amount*lean*((right ? .080:-.08)*head+(.045*heel)+(right?-.095:dy>.68 ? .00:.063)*tail);
    g.beginPath();g.ellipse(X,Y,.79*R*tone,1.12*R*tone,-.64+.1*Math.sin(k*5),0,2*Math.PI);g.fill();
    const edgeR=Math.sqrt((.79*Math.sin(ang+.64))**2+(1.12*Math.cos(ang+.64))**2);
    for(let j=0;j<4;j++){
      const polarity=j%2===0?-1:1;
      const offset=polarity*R*(edgeR+(j<2 ? .017:.062)+Math.sin(d*.1+j)*.033);
      hairs[j].push([X-dy*offset,Y+dx*offset]);
    }
  }
  hairs.forEach((hair,i)=>{
    g.lineWidth=Math.max(.8,w*(i<2 ? .021:.011));g.globalAlpha=i<2 ? .78:.52;
    g.beginPath();hair.forEach(([x,y],j)=>{
      if(j===0||(i>=2&&Math.sin(j*.15+i*4)<-.5))g.moveTo(x,y);else g.lineTo(x,y)
    });g.stroke();
  });
  g.restore();
}

// The ornaments live on the paper layer, outside the main writing area.
// They scale with the short edge and are part of the saved artwork.
const paperStyles={ blossom:'梅影', cloud:'如意雲', gold:'素面灑金' };
function flower(g,x,y,r,angle,opacity) {
  g.save();g.translate(x,y);g.rotate(angle);g.scale(r/20,r/20);g.globalAlpha=opacity;
  g.strokeStyle='#ffdc8b';g.fillStyle='#fff4b0';g.lineWidth=1.3;
  for(let i=0;i<5;i++){
    g.rotate(Math.PI*2/5);
    g.beginPath();g.moveTo(-2,-3);g.bezierCurveTo(-18,-10,-8,-24,0,-20);
    g.bezierCurveTo(10,-23,15,-11,2,-2);g.stroke();
    g.beginPath();g.moveTo(0,-2);g.lineTo(-2.5,-10);g.moveTo(0,-2);g.lineTo(3.5,-8.5);g.stroke();
    for(const [px,py] of [[-2.5,-10],[3.5,-8.5]]){g.beginPath();g.arc(px,py,1.5,0,7);g.fill()}
  }
  g.beginPath();g.arc(0,0,3.7,0,7);g.fill();g.restore();
}
function plumCorner(g){
  g.save();
  g.fillStyle=g.strokeStyle='#ffd679';g.lineWidth=1.9;g.lineJoin='round';
  g.globalAlpha=.59;
  g.fill(new Path2D('M84 12C124 44 143 22 171 38Q216 65 276 48Q324 43 373 24Q326 48 275 52Q211 70 170 42C146 29 118 48 84 12'));
  g.stroke(new Path2D('M164 37Q225 44 247 15M223 54C252 57 290 86 312 78M292 46Q322 27 316 15M255 61L272 79M203 62Q165 60 164 97'));
  for(const [x,y,r,a] of [[124,32,19,.6],[154,71,15,.2],[201,52,31,.64],[256,66,12,.4],[294,44,21,1],[327,17,11,.7],[352,65,11,.18],[110,102,8,.16]])flower(g,x,y,r,a,.58);
  for(const [x,y,r] of [[310,78,5],[247,15,7],[165,96,5],[271,80,4],[330,70,4],[117,78,4],[229,101,3],[147,122,2],[372,26,4]]){
    g.beginPath();g.ellipse(x,y,r*.74,r*1.24,.94,0,7);g.fill();
  }
  g.restore();
}
function cloudRibbon(g){
  g.save();g.lineJoin=g.lineCap='round';g.strokeStyle='#ffdd94';g.lineWidth=2;g.globalAlpha=.5;
  const line=new Path2D('M0 41H81Q103 41 95 24Q109 39 132 30C141 15 160 10 177 17C198 -10 243 3 241 29C278 23 293 61 260 68H220Q202 67 202 54Q202 46 213 49Q217 51 215 56 M83 59H149Q165 60 168 49Q171 35 156 35Q142 38 151 47 M126 42Q132 17 163 24Q193 31 167 63H146Q126 64 129 73Q131 81 143 78 M183 28C198 0 237 13 228 37Q223 50 206 39C199 35 206 26 214 30 M236 49Q270 30 265 54H233C195 53 250 85 270 85H350 M46 50H126 M10 64H63 M178 65Q187 43 194 68Q208 94 235 94H294 M284 58H369');
  g.stroke(line);g.restore();
}
function decorate(g,W,H,pattern){
  const size=Math.min(W,H),scale=size/1100,margin=size*.0415;
  for(const end of [0,1]){
    g.save();
    if(end){g.translate(W,H);g.rotate(Math.PI)}
    g.translate(margin,margin);g.scale(scale,scale);
    if(pattern==='blossom'){
      g.translate(96,0);plumCorner(g);
      g.save();g.translate(0,186);g.transform(0,1,1,0,0,0);g.scale(.50,.50);plumCorner(g);g.restore();
    }else if(pattern==='cloud'){
      g.translate(130,17);cloudRibbon(g);
      g.translate(712,18);g.scale(-.64,.64);cloudRibbon(g);
    }
    g.restore();
  }
}
