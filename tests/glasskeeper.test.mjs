import test from 'node:test';
import assert from 'node:assert/strict';
import {
  create, choose, startSweep, rub, advance, geometry, nearFish,
  shine, lit, lightTime, cooling, pause, resume, finished, remaining, ROUND, LIT, RECHARGE,
} from '../games/glasskeeper/engine.mjs';

const wide=geometry(1388,538), narrow=geometry(257,320);
const middle={x:.51,y:.51};
function start(s,g=wide) {
  rub(s,middle,{x:.52,y:.51},g);
}
function swipe(g, useLamp, mode='line', fps=60, order=[0,1,2,3,4,5]) {
  const s=create();
  let lamps=0;
  for(const index of order) {
    if (finished(s)) break;
    const m=s.marks[index]; let p=m;
    for(let i=1; i<=ROUND*fps && !finished(s) && !m.done; i++) {
      const a=i*6/fps;
      const q={x:m.x+g.rx*Math.sin(a), y:m.y+(mode==='loop'?.42*g.ry*Math.cos(a):0)};
      rub(s,p,q,g);p=q;
      if (useLamp && nearFish(s) && shine(s)) lamps++;
      advance(s,1/fps,g);
    }
  }
  return {s,lamps};
}

test('idle, pressing without motion and selecting a target are not cleaning',()=>{
  const s=create();
  choose(s,'ArrowRight');rub(s,middle,middle,wide);
  advance(s,100,wide);assert.equal(s.phase,'ready');assert.equal(remaining(s),45);
  assert.equal(s.points,0);assert.ok(!shine(s));
  assert.equal(s.marks.reduce((sum,m)=>sum+m.washed,0),0);
});
test('one fast swipe erases only part of the contacted area, not the entire spot',()=>{
  const s=create(),m=s.marks[0];
  const old=m.ink.slice();
  rub(s,{x:.02,y:m.y},{x:.34,y:m.y},wide);
  assert.equal(s.phase,'running');
  assert.ok(m.ink.some((p,i)=>p>0&&p<old[i]));
  assert.ok(m.ink.some((p,i)=>p===1&&p===old[i]));
  assert.ok(m.washed>0 && m.washed<.25*m.amount);assert.equal(s.points,0);
  for(let i=0;i<300;i++) rub(s,{x:.02,y:m.y},{x:.34,y:m.y},wide);
  assert.ok(m.washed<.25*m.amount);assert.deepEqual(s.marks.slice(1).map(m=>m.washed),[0,0,0,0,0]);
  const left=m.washed;advance(s,1,wide);assert.equal(m.washed,left);
});
test('fish reduce local scrubbing and light redirects them; recharge cannot be skipped',()=>{
  function compare(close) {
    const s=create(),m=s.marks[0];
    if(close) s.fish[0]={x:m.x,y:m.y,dir:1};
    rub(s,m,{x:m.x+.01,y:m.y},wide);return m.washed;
  }
  assert.ok(compare(true) < compare(false)/4);
  const s=create();start(s);assert.ok(shine(s));assert.equal(cooling(s),LIT+RECHARGE);
  advance(s,2,wide);assert.ok(s.fish.every(f=>f.x>.82&&f.y>.775));
  advance(s,LIT-2-.01,wide);assert.ok(lit(s));assert.ok(!shine(s));
  advance(s,.02,wide);assert.ok(!lit(s));assert.equal(cooling(s),RECHARGE);
  assert.ok(!shine(s));advance(s,RECHARGE,wide);assert.ok(shine(s));
});
test('fractional frame times never show a sixth second of light or an eighth second of charge',()=>{
  const s=create(); start(s);advance(s,14.003167,wide);assert.ok(shine(s));
  assert.equal(lightTime(s),5);assert.equal(cooling(s),12);
  for(let i=1;i<=5;i++) {
    advance(s,1,wide);
    assert.equal(lightTime(s),5-i);assert.equal(cooling(s),12-i);
  }
  assert.equal(lit(s),false);
  advance(s,7,wide);assert.equal(cooling(s),0);assert.ok(shine(s));
});
test('pausing cancels held movement, freezes time, fish, mark masks and light',()=>{
  const s=create(); startSweep(s,wide);advance(s,.35,wide);shine(s);pause(s);
  const old=structuredClone(s);
  advance(s,50,wide);startSweep(s,wide);choose(s,'ArrowRight');start(s);
  assert.deepEqual(s,old);assert.ok(!s.sweeping);resume(s);
  advance(s,.25,wide);assert.equal(s.marks[0].washed,old.marks[0].washed);assert.ok(s.elapsed>old.elapsed);
});
test('timeout stops all input; a new round starts with independent masks and no timer',()=>{
  const s=create();start(s);advance(s,ROUND-.02,wide);
  assert.equal(remaining(s),1);advance(s,.02,wide);
  assert.equal(s.phase,'lost');assert.equal(s.elapsed,45);assert.equal(remaining(s),0);
  const old=structuredClone(s);start(s);startSweep(s,wide);advance(s,15,wide);pause(s);resume(s);shine(s);
  assert.deepEqual(s,old);
  const fresh=create();assert.equal(fresh.phase,'ready');assert.notEqual(fresh.marks[0].ink,s.marks[0].ink);
});
for(const [label,g] of [['desktop',wide],['narrow',narrow]]) {
  test(label+': same central stroke loses without light, succeeds with well-timed light',()=>{
    const no=swipe(g,false), yes=swipe(g,true);
    assert.equal(no.s.phase,'lost');assert.equal(no.s.points,5);
    assert.equal(yes.s.phase,'won');assert.equal(yes.s.points,6);assert.ok(yes.lamps>0);
    assert.ok(yes.s.marks.every(m=>m.done&&m.ink.every(p=>p===0)));
    const old=structuredClone(yes.s);start(yes.s);advance(yes.s,70,g);shine(yes.s);pause(yes.s);
    assert.deepEqual(yes.s,old);
  });
  test(label+': changing route and stroke can succeed without using the lamp',()=>{
    const {s,lamps}=swipe(g,false,'loop',60,[0,2,4,3,5,1]);
    assert.equal(lamps,0);assert.equal(s.phase,'won');assert.ok(s.elapsed>15);
  });
  test(label+': wide input rate range does not decide the outcome',()=>{
    for(const hz of [12,24,30,60,90,120]) {
      const {s}=swipe(g,true,'loop',hz);
      assert.equal(s.phase,'won');assert.ok(s.elapsed>=10&&s.elapsed<35);
    }
  });
  test(label+': arrow selection and hold-to-scrub can finish all six without input shortcuts',()=>{
    const s=create();
    for(const direction of ['focus','ArrowRight','ArrowRight','ArrowDown','ArrowLeft','ArrowLeft']) {
      choose(s,direction);startSweep(s,g);
      for(let i=0; i<ROUND*60 && s.sweeping; i++) {
        advance(s,1/60,g);
        if(nearFish(s)) shine(s);
      }
      assert.ok(s.marks[s.selection].done);assert.ok(!s.sweeping);
    }
    assert.equal(s.phase,'won');
  });
}
