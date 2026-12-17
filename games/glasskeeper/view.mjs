import { CELLS, FINISH, lit, nearFish, geometry, boundary } from './engine.mjs';

const GOLD='#ffdc79';
const TAU=2*Math.PI;
function dot(ctx,x,y,r,color) {
  ctx.beginPath(); ctx.arc(x,y,r,0,TAU); ctx.fillStyle=color; ctx.fill();
}
function fill(ctx,path,color) {
  ctx.fillStyle=color; ctx.fill(new Path2D(path));
}
function drawReef(c,w,h) {
  const depth=c.createLinearGradient(0,0,0,h);
  depth.addColorStop(0,'#03596a'); depth.addColorStop(.68,'#003f53'); depth.addColorStop(1,'#002e40');
  c.fillStyle=depth;c.fillRect(0,0,w,h);
  // Dim pools of light reach down from the ripples; never cover a target.
  for (const [u,color] of [[.2,'#04919447'],[.63,'#04919462'],[.92,'#0b9a9d28']]) {
    c.save();c.translate(w*u,0); c.transform(w*.34,0,-w*.17,h*.95,0,0);
    const ray=c.createRadialGradient(0,0,.02,0,0,1);
    ray.addColorStop(0,color);ray.addColorStop(1,'#00848500');c.fillStyle=ray;c.fillRect(-1,0,2,1);c.restore();
  }
  c.save();c.scale(w/1600,h/620);
  fill(c,'M0 0H1600V27Q1420 20 1320 42C1170 47 1100 5 989 15S760 54 628 37S425 12 308 32S83 6 0 31Z','#0e818d');
  fill(c,'M0 0H1600V18Q1529 37 1452 13T1243 20C1080 6 1057 58 932 49S766 31 651 38S437 3 335 29S123 5 0 30Z','#0b6f7e');
  fill(c,'M100 13C239-7 301 33 384 18Q445 8 497 11C466 14 427 44 322 40S225 12 100 13M503 18Q595 23 728 7T1006 11C909 10 827 53 708 42S575 29 503 18M852 44Q976 25 1105 29Q1029 57 935 48ZM1200 27Q1355 25 1397 12T1564 23Q1515 17 1416 34T1200 27Z','#21999eaa');
  c.restore();
  const tall=Math.min(h,w*.66);
  const reeds=[[.049,.54,1],[.345,.30,.84],[.61,.27,.82],[.665,.31,-.72],[.964,.51,-1]];
  for(const [u,size,k] of reeds) {
    c.save();
    c.translate(u*w,h); c.scale(Math.min(w/1600,tall/640)*k,tall*size/340);
    fill(c,'M-10 0C14-144-27-156-14-216S1-286-4-340C23-285 2-259-8-223S28-114-1 0Z','#117567');
    fill(c,'M-30 0C8-192-85-120-52-270C-51-194-6-214-20-113L-25 0ZM19 0C-14-167 42-158 42-230C73-151 1-194 24 0Z','#106960');
    c.restore();
  }
  for(const [u,r,t] of [[.05,.065,.15],[.108,.019,.04],[.153,.042,.097],[.247,.051,.078],[.31,.016,.039],[.343,.037,.049],[.427,.059,.1],[.535,.031,.074],[.59,.052,.103],[.699,.021,.046],[.739,.032,.039],[.792,.052,.071],[.875,.064,.116],[.955,.055,.108],[1,.028,.065]]) {
    const rx=r*w, ry=t*tall;
    c.save();c.translate(u*w,h+1);c.scale(rx/100,ry/100);
    fill(c,'M-100 0C-102-49-48-97-6-100S93-75 100 0Z','#002e3f');
    fill(c,'M-99-13C-101-47-48-97-6-100C61-102 87-61 96-24C59-68 62-11 12-37S-72-55-99-13Z','#075366');
    dot(c,-21,-66,8,'#004256');dot(c,12,-59,6,'#004256');dot(c,35,-54,3,'#034658');c.restore();
  }
}

function fish(c,x,y,w,dir,phase) {
  c.save();c.translate(x,y);c.scale(-dir*w/74,w/74);
  c.rotate(.035*Math.sin(phase));
  const orange=c.createLinearGradient(0,-14,0,15);
  orange.addColorStop(0,'#ff9872');orange.addColorStop(1,'#ffb588');
  fill(c,'M-37 0C-25-19-1-16 24-2Q26 0 23 2C-2 21-29 13-37 0Z',orange);
  c.save(); c.translate(17,0); c.scale(.91+.09*Math.sin(phase*5),1);
  fill(c,'M0 0L21-12L16 0L21 12Z','#ffa17f');c.restore();
  dot(c,-24,-1,2.85,'#122b35');
  c.restore();
}
function beacon(c,x,y,r,on) {
  c.save();c.translate(x,y);c.scale(r/20,r/20);
  if(on) {
    const glow=c.createRadialGradient(0,-8,4,0,-8,126);
    glow.addColorStop(0,'#ffe3a0de');glow.addColorStop(.28,'#ffca4675');glow.addColorStop(1,'#ffb53000');
    c.fillStyle=glow;c.fillRect(-130,-140,260,280);
    c.strokeStyle='#ffd373';c.lineWidth=3;c.lineCap='round';
    for(let i=-2;i<=2;i++){
      c.save();c.translate(0,-10);c.rotate(i*.64);c.beginPath();c.moveTo(0,-29);c.lineTo(0,-40);c.stroke();c.restore();
    }
  }
  c.fillStyle='#003d4a';c.fillRect(-11,8,22,22);
  fill(c,'M-15 6V-14A15 15 0 0 1 15-14V6Z',on?'#ffb641':'#696a46');
  fill(c,'M-7 6V-12A7 7 0 0 1 7-12V6Z',on?'#fff9c9':'#a58649');
  c.fillStyle='#012836';c.fillRect(-18,4,36,7);c.fillRect(-15,28,30,4);
  c.restore();
}

function sponge(c,x,y,r,slow) {
  c.save();c.translate(x,y);c.scale(r/40,r/40);
  c.beginPath(); c.arc(0,0,38,0,TAU);c.strokeStyle=slow?'#ffa581':GOLD;c.lineWidth=5;c.stroke();
  c.rotate(-.25);
  const body='M-28 2Q-31-13-22-16L1-24Q10-26 17-19L26-10Q33 1 24 8L2 18Q-8 23-15 15Z';
  c.save(); c.translate(-1,7);fill(c,body,'#d99832');c.restore();
  fill(c,body,'#f4ce6e');
  fill(c,'M-25-4Q-26-12-19-14L2-22Q9-24 15-18L26-7Q32-1 19 1L7 2Q1 3-1 11Q-7 16-14 9Z','#f9dea0');
  for(const p of [[-18,-8,3.3],[-8,-4,2.25],[0,-11,1.85],[8,-16,2.9],[13,-7,1.9],[21,-5,1.5],[3,0,2.6],[-13,3,2],[-5,8,2.1],[11,6,2.35],[-21,0,1.6]]) dot(c,...p,'#dda646');
  c.restore();
}

// The underlying scrub grid is small. Clip each patch to the continuous
// outline, extending border samples so individual cells never form a staircase.
function patchLayer(id) {
  const outline=new Path2D();
  for(let i=0; i<128; i++) {
    const a=i*TAU/128, r=78*boundary(a,id);
    outline.lineTo(78+r*Math.cos(a),78+r*Math.sin(a));
  }
  outline.closePath();
  const sample=new Uint16Array(CELLS*CELLS);
  for(let i=0;i<sample.length;i++) {
    const x=(i%CELLS+.5)*2/CELLS-1, y=(Math.floor(i/CELLS)+.5)*2/CELLS-1;
    const r=Math.hypot(x,y), edge=boundary(Math.atan2(y,x),id);
    const index=z=>Math.floor((1+z*(edge-.075)/r)*CELLS/2);
    sample[i]=r<=edge ? i : index(y)*CELLS+index(x);
  }
  return {ctx:buffer(156,156),mask:buffer(CELLS,CELLS),sample,outline};
}

function repaintPatch(m,layer,id) {
  const {ctx,mask}=layer;
  const pixels=mask.createImageData(CELLS,CELLS);
  layer.sample.forEach((j,i)=>{ pixels.data[i*4+3]=Math.round(255*m.ink[j]); });
  mask.putImageData(pixels,0,0);
  ctx.clearRect(0,0,156,156);
  ctx.save();ctx.clip(layer.outline);
  const grad=ctx.createRadialGradient(74,87,14,78,78,79);
  grad.addColorStop(0,'#0e83869a');grad.addColorStop(.72,'#128889a6');grad.addColorStop(1,'#2fb7aece');
  ctx.fillStyle=grad;ctx.fillRect(0,0,156,156);
  for (let i=0; i<22; i++) {
    const r=10+58*Math.sqrt(i/22), angle=i*2.4+id*.91;
    dot(ctx,78+r*Math.cos(angle),78+r*Math.sin(angle),2.25+(i%3)*.84, i%4===0?'#037376bd':'#43c4b5c7');
  }
  ctx.restore();
  ctx.globalCompositeOperation='destination-in';
  ctx.drawImage(layer.mask.canvas,0,0,156,156);
  ctx.globalCompositeOperation='source-over'; layer.revision=m.revision;
}
function paintPatch(c,m,layer,id,w,h,g) {
  const rx=w*g.rx, ry=h*g.ry;
  c.save(); c.translate(m.x*w,m.y*h);
  if (!m.done) {
    if (layer.revision!==m.revision || layer.owner!==m) {
      repaintPatch(m,layer,id);layer.owner=m;
    }
    c.drawImage(layer.ctx.canvas,-rx,-ry,rx*2,ry*2);
  }
  if (m.done || m.washed>0) {
    const ratio = m.done ? 1 : m.washed/(m.amount*FINISH);
    const x=rx*.95, y=ry*1.16;
    c.beginPath();c.ellipse(0,0,x,y,0,-Math.PI/2,-Math.PI/2+TAU*ratio);
    c.strokeStyle=m.done?GOLD:'#99eee2';c.lineWidth=Math.max(2.2,Math.min(x,y)*.082);
    c.lineCap='round';c.stroke();
    if (m.done) {
      const size=Math.min(x,y)*.31;
      c.translate(x*.76,-y*.80);c.scale(size,size);
      fill(c,'M0-1Q.15-.21.34-.19L1 0Q.18.19.16.35L0 1Q-.18.21-.35.19L-1 0Q-.2-.16-.19-.36Z',GOLD);
    }
  }
  c.restore();
}

function buffer(w,h) {
  const canvas=document.createElement('canvas');
  canvas.width=w;canvas.height=h;
  return canvas.getContext('2d');
}
export function makeView(canvas) {
  const c=canvas.getContext('2d',{alpha:false});
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const marks=Array.from({length:6},(_,id)=>patchLayer(id));
  let back, w, h, g, trail=[];
  function resize() {
    const rect=canvas.getBoundingClientRect();
    w=Math.max(1,rect.width);h=Math.max(1,rect.height);g=geometry(w,h);
    const scale=Math.min(2,devicePixelRatio || 1);
    canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale);
    const sx=canvas.width/w,sy=canvas.height/h;
    c.setTransform(sx,0,0,sy,0,0);
    back=buffer(canvas.width,canvas.height);back.scale(sx,sy);drawReef(back,w,h);
    trail=[];
  }
  resize();
  function paint(s, time) {
    const phase=reduced.matches ? 0 : time;
    c.drawImage(back.canvas,0,0,w,h);
    for (const [i,[x,y]] of [[.07,.17],[.115,.58],[.278,.3],[.562,.2],[.74,.79],[.902,.37],[.928,.14]].entries()) {
      for(let j=0;j<3;j++) {
        const n=phase*.47+i+j;
        dot(c,(x+.006*Math.cos(n))*w,(y+.04*(j-1)+.022*Math.sin(n))*h,Math.max(1.2,(.0015+j*.00025)*w),'#8af6ee87');
      }
    }
    beacon(c,w*.884,h*.85,Math.max(10,Math.min(w*.014,h*.048)),lit(s));
    s.fish.forEach((f,i)=>fish(c,w*f.x,h*f.y,Math.max(32,Math.min(w*.046,h*.16)),f.dir,phase*2.3+i));
    s.marks.forEach((m,id)=>paintPatch(c,m,marks[id],id,w,h,g));
    const r=Math.max(16,Math.min(w*.026,h*.098));
    trail=trail.filter(p=>time-p.t<.34);
    if(!reduced.matches && s.wet>0) {
      // Small overlapping droplets soften the trailing edge.
      c.save();c.lineCap='round';
      for (let i=1;i<trail.length;i++) {
        const p=trail[i-1], q=trail[i];
        if(q.first) continue;
        const wet=Math.max(0,1-(time-q.t)/.34);
        c.globalAlpha=wet*.30;
        c.lineWidth=r*(.62+wet*.55);c.strokeStyle='#28c2b6';
        c.beginPath();c.moveTo(p.x*w,p.y*h);c.lineTo(q.x*w,q.y*h);c.stroke();
        for(let j=1;j<=9;j++) {
          const phase=q.t*42+j*1.33;
          dot(c,p.x*w+Math.sin(phase)*r*.59,p.y*h+Math.cos(phase*7)*r*.57,
            r*(.013+.008*(j%5)),'#86f5dd');
        }
      }
      c.restore();
    }
    if (s.phase!=='won' && s.phase!=='lost') sponge(c,w*s.sponge.x,h*s.sponge.y,r,s.wet>0&&nearFish(s));
  }
  return {
    resize,paint,
    geometry:()=>g,
    clear:()=>{trail=[];},
    trace:(p,t,first=false)=>{trail.push({...p,t,first}); if(trail.length>65) trail.shift();},
  };
}
