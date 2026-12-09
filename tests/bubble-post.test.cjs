const {test}=require('node:test');
const a=require('node:assert/strict');
const g=require('../games/bubble-post/engine');
const charge=q=>g.release(g.step(g.down(g.start()),g.CHARGE*q));
const play=(s,control)=>{
  for(let f=0;f<800&&s.mode==='play'&&s.phase==='flight';f++) {
    s=g.step(s,1/120,control(s));
  }
  return s;
};
const aim=s=>Math.max(-1,Math.min(1,(g.hoops[s.score].x-s.bubble.x)*.045-g.wind(s)/168));
test('ready does not spend time; first charge starts the shift',()=>{
  const s=g.start(); a.equal(g.step(s,17),s);
  const n=g.down(s); a.equal(n.mode,'play'); a.equal(n.phase,'charge'); a.equal(n.time,0);
});
test('release only works once; early and overfull attempts do not score',()=>{
  let s=charge(.22); a.equal(s.event,'small'); a.equal(s.attempts,1);
  a.equal(g.release(s),s); a.equal(play(s,aim).score,0);
  s=charge(.95); a.equal(s.event,'pop'); a.equal(s.bubble,null); a.equal(s.mode,'play');
});
test('cancelling a held pointer is not a shot',()=>{
  const s=g.cancel(g.step(g.down(g.start()),.6)); a.equal(s.attempts,0);
  a.equal(s.phase,'idle');a.equal(g.release(s),s);
});
test('no steering misses the first hoop; positive steering moves the bubble as expected',()=>{
  const s=charge(.71); a.equal(play(s,()=>0).event,'miss');
  a.ok(g.step(s,.5,1).bubble.x>g.step(s,.5,-1).bubble.x+40);
});
test('three steering successes, with two distinct wind directions, finish the shift',()=>{
  let s=g.down(g.start());
  for(let i=1;i<=3;i++){
    s=play(g.release(g.step(s,.74)),aim);
    a.equal(s.score,i);
    if(i<3)s=g.down(g.step(s,.55));
  }
  a.equal(s.mode,'won');a.equal(s.attempts,3);a.ok(s.time<20);a.equal(g.step(s,5,1),s);
});
test('30-second deadline and repeated input cannot alter a failed result',()=>{
  const s=g.step(g.down(g.start()),31);a.equal(s.mode,'lost');a.equal(s.time,30);
  a.equal(g.down(s),s);a.equal(g.release(s),s);a.equal(g.start().score,0);
});
test('small independent frame changes give the same trajectory',()=>{
  let a1=charge(.71),b1=charge(.71);
  for(let i=0;i<120;i++)a1=g.step(a1,1/120,1);
  for(let i=0;i<30;i++)b1=g.step(b1,1/30,1);
  a.ok(Math.abs(a1.bubble.x-b1.bubble.x)<1e-6);
  a.ok(Math.abs(a1.bubble.y-b1.bubble.y)<1e-6);
});
