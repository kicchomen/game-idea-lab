/** All time in seconds; positions are fractions of the glass, not CSS pixels. */
export const ROUND = 45;
export const LIT = 5;
export const RECHARGE = 7;
export const CELLS = 29;
export const FINISH = .78; // Forgive hard-to-see, thin remnants at the edge.
export const positions = [
  [.165, .28], [.412, .315], [.785, .28],
  [.198, .708], [.496, .725], [.797, .66],
];
const homes = [[.62, .45], [.679, .532]];
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const MAX_CREDIT = .53;
const RUB_SPEED = 4.8;
const STEP = 1 / 60;

export function geometry(width, height) {
  const rx = Math.min(.112, Math.max(.0475, 27/width, height*.099/width));
  const ry = Math.min(.118, Math.max(.084, 24/height, Math.min(.108, rx*width*.74/height)));
  return {rx, ry};
}

// Use the same mask in the renderer and in the abrasion simulation.
export function boundary(theta,id) {
  const angle=theta+id*1.27;
  const edge = .92 + .043*Math.cos(3*angle) + .029*Math.sin(5*angle);
  return edge / Math.hypot(Math.cos(theta),Math.sin(theta)+.13*Math.cos(theta));
}
function makeMark([x,y], id) {
  const ink = new Float32Array(CELLS * CELLS);
  let amount = 0;
  for (let i=0; i<ink.length; i++) {
    const px = cell(i%CELLS), py = cell(Math.floor(i/CELLS));
    const edge = boundary(Math.atan2(py, px),id);
    if (Math.hypot(px, py) <= edge) {
      ink[i] = 1;
      amount++;
    }
  }
  return {x, y, ink, amount, washed:0, done:false, revision:0};
}
const cell = n => (n+.5)*2/CELLS-1;

export function create() {
  return {
    phase:'ready', elapsed:0, points:0,
    fish:homes.map(([x,y])=>({x,y,dir:-1})),
    marks:positions.map(makeMark),
    sponge:{x:.455, y:.55}, wet:0, credit:MAX_CREDIT,
    lightUntil:0, nextLight:0, selection:0, sweeping:false, sweep:0,
  };
}
// Physics runs in fractional seconds. Avoid an extra tick (e.g. 5.000…001 → 6).
const secondsLeft = t => Math.max(0, Math.ceil(t - 1e-8));
export const remaining = s => secondsLeft(ROUND-s.elapsed);
export const lightTime = s => secondsLeft(s.lightUntil-s.elapsed);
export const lit = s => s.elapsed < s.lightUntil-1e-8;
export const cooling = s => secondsLeft(s.nextLight-s.elapsed);
export const finished = s => s.phase==='won' || s.phase==='lost';
export function shine(s) {
  if (s.phase !== 'running' || cooling(s)) return false;
  s.lightUntil = s.elapsed + LIT;
  s.nextLight = s.lightUntil + RECHARGE;
  return true;
}
export function pause(s) {
  if (s.phase !== 'running') return;
  s.phase='paused'; s.sweeping=false; s.wet=0;
}
export function resume(s) {
  if (s.phase === 'paused') s.phase='running';
}
export function nearFish(s, point = s.sponge) {
  return s.fish.some(f => Math.hypot((f.x-point.x)/.105, (f.y-point.y)/.155) < 1);
}

function follow(s, dt) {
  const lure = lit(s);
  s.fish.forEach((f,i) => {
    const [hx,hy]=homes[i];
    const target = lure ? {x:.886-i*.052, y:.788+i*.066}
      : s.wet>0 ? {x:s.sponge.x+(i===0 ? -.034:.034), y:s.sponge.y+(i===0 ? -.046:.046)}
      : {x:hx + .046*Math.sin(s.elapsed*.6+i), y:hy + .045*Math.sin(s.elapsed*.8+i)};
    const dx = target.x - f.x, dy = target.y - f.y;
    const speed = lure ? .96 : s.wet>0 ? .22+i*.048 : .09;
    const dist = Math.hypot(dx,dy*.72);
    if (dist < .002) return;
    const rate = Math.min(1, speed*dt/dist, dt*6.5);
    if (Math.abs(dx)>.02) f.dir = Math.sign(dx);
    f.x = clamp(f.x + dx*rate, .062, .938);
    f.y = clamp(f.y + dy*rate, .085, .915);
  });
}

function abrade(m, x,y, force) {
  const radius = .83, r2 = radius*radius;
  const low = z => Math.max(0,Math.floor((z+1-radius)*CELLS/2));
  const high = z => Math.min(CELLS, Math.ceil((z+1+radius)*CELLS/2));
  const iMax=high(x), jMax=high(y), iMin=low(x);
  for (let j=low(y);j<jMax;j++) {
    for (let i=iMin;i<iMax;i++) {
      const idx=j*CELLS+i;
      if (m.ink[idx]===0) continue;
      const d2=(cell(i)-x)**2+(cell(j)-y)**2;
      if (d2>=r2) continue;
      const drop=Math.min(m.ink[idx], force*(1-d2/r2));
      m.ink[idx]-=drop;
      m.washed+=drop;
    }
  }
  m.revision++;
  if (m.washed >= FINISH*m.amount) {
    m.done=true; m.ink.fill(0); m.washed=m.amount;
  }
}

/**
 * Interpolate sparse input events. Only distance traveled close to a patch counts.
 * Cap actual wear by elapsed time: 120 Hz touch screens don't get a bonus, and
 * neither flicks, taps nor holding a finger still will clear an entire patch.
 */
export function rub(s, from, to, g) {
  if (s.phase!=='running' && s.phase!=='ready') return;
  const dx=to.x-from.x, dy=to.y-from.y;
  const length=Math.hypot(dx/g.rx,dy/g.ry);
  if (!Number.isFinite(length) || length < .0001) return;
  s.phase='running'; s.sponge=to; s.wet=.4;
  const steps=Math.ceil(length/.11);
  const d=length/steps;
  for(let i=0;i<steps && s.credit>0;i++) {
    const x=from.x+dx*(i+.5)/steps, y=from.y+dy*(i+.5)/steps;
    const m=s.marks.find(mark=>!mark.done && Math.hypot((x-mark.x)/g.rx,(y-mark.y)/g.ry)<1.49);
    if (!m) continue;
    const speed = nearFish(s,{x,y}) ? .18 : 1;
    const distance = Math.min(d, s.credit);
    s.credit-=distance;
    abrade(m,(x-m.x)/g.rx,(y-m.y)/g.ry, distance*.35*speed);
    if (m.done && ++s.points === s.marks.length) {
      s.phase='won'; s.sweeping=false; break;
    }
  }
}

export function choose(s, direction) {
  if (s.phase !== 'running' && s.phase!=='ready') return;
  const old=s.selection, col=old%3, row=Math.floor(old/3);
  if (direction==='ArrowLeft')  s.selection=row*3+(col+2)%3;
  if (direction==='ArrowRight') s.selection=row*3+(col+1)%3;
  if (direction==='ArrowUp' || direction==='ArrowDown') s.selection=(1-row)*3+col;
  s.sweeping=false; s.sweep=0; s.wet=0;
  const {x,y}=s.marks[s.selection];
  s.sponge={x,y};
}
function path(mark, phase, g) {
  // Broad alternating arcs sweep the upper and lower halves with one key.
  return {x:mark.x+g.rx*.94*Math.sin(phase), y:mark.y+g.ry*.45*Math.cos(phase)};
}
export function startSweep(s,g) {
  if (s.sweeping || finished(s) || s.phase==='paused' || s.marks[s.selection].done) return;
  s.phase='running'; s.sweeping=true; s.sponge=path(s.marks[s.selection],s.sweep,g);
}
export function advance(s, dt, g) {
  if (s.phase !== 'running' || !Number.isFinite(dt) || dt <= 0) return;
  while (dt>1e-9 && s.phase==='running') {
    const step=Math.min(STEP,dt); dt-=step;
    s.elapsed+=step;
    if (s.elapsed >= ROUND-1e-8) {
      s.phase='lost'; s.sweeping=false; s.elapsed=ROUND; break;
    }
    s.credit=Math.min(MAX_CREDIT, s.credit+step*RUB_SPEED);
    follow(s,step);
    s.wet=Math.max(0,s.wet-step);
    if (s.sweeping) {
      const m=s.marks[s.selection];
      s.sweep+=step*5.8;
      rub(s,s.sponge,path(m,s.sweep,g),g);
      if (m.done) s.sweeping=false;
    }
  }
}
