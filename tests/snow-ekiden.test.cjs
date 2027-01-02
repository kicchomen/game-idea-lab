const {test}=require('node:test'),a=require('node:assert/strict'),R=require('../games/snow-ekiden/engine.js');
function trial(modes,dt=.05){let s=R.initial();for(let j=0;j<100000&&['ready','running'].includes(s.phase);j++){s=R.select(s,modes[R.segments.indexOf(R.terrain(s.distance))]);s=R.step(s,dt)}return s}
test('初期状態では時間が動かず、全モードから開始',()=>{for(let i=0;i<3;i++){let s=R.initial();a.equal(R.step(s,3),s);s=R.select(s,i);a.equal(s.mode,i);a.equal(s.phase,'running');a.ok(R.step(s,.1).distance>0)}});
test('巡航のみでは先着できない',()=>{a.equal(trial([1,1,1]).phase,'lost')});
test('攻め続けると体力切れ',()=>{let s=trial([2,2,2]);a.equal(s.phase,'lost');a.equal(s.energy,0)});
test('抑え続けるとタイムアウト',()=>{let s=trial([0,0,0]);a.equal(s.phase,'lost');a.equal(s.elapsed,30);a.ok(s.distance<800)});
test('巡航、巡航、下りで攻めて勝利',()=>{for(const dt of [.001,.01,.05,.1]){let s=trial([1,1,2],dt);a.equal(s.phase,'won');a.equal(s.distance,800);a.ok(s.energy>0);a.ok(s.elapsed<27)}});
test('別の攻略：平地で攻め、上りで温存、下りで再加速',()=>{a.equal(trial([2,0,2]).phase,'won')});
test('全27ペース組合せで有限状態・上限・終端の不変性',()=>{for(let i=0;i<3;i++)for(let j=0;j<3;j++)for(let k=0;k<3;k++){let s=trial([i,j,k]);a.ok(['won','lost'].includes(s.phase));a.ok(s.distance<=800&&s.elapsed<=30&&s.energy>=0&&s.energy<=100);a.equal(R.step(s,5),s);a.equal(R.select(s,0),s)}});
test('無効モード、無効時間を拒否する',()=>{const s=R.initial();a.equal(R.select(s,3),s);a.equal(R.select(s,-1),s);a.equal(R.step(s,NaN),s)});
