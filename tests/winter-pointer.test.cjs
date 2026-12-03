'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const WinterWindow=require('../games/winter-window/engine.js');
const js=fs.readFileSync(require.resolve('../games/winter-window/game.js'),'utf8');

function fixture(){
 const elements={};
 const el=()=>({children:[],dataset:{},handlers:{},append(b){this.children.push(b)},addEventListener(k,fn){this.handlers[k]=fn},setAttribute(){}});
 const document={getElementById:id=>elements[id]??=el(),createElement:el};
 const board=document.getElementById('board');
 board.getBoundingClientRect=()=>({left:9,top:17,width:280,height:126});
 board.setPointerCapture=()=>{};
 vm.runInNewContext(js,{document,WinterWindow});
 const fire=(type,x,y,pointerId=1)=>board.handlers[type]({clientX:9+x*35,clientY:17+y*31.5,button:0,pointerId});
 const result=()=>({opened:board.children.filter(b=>b.className.includes('clear')).map(b=>b.dataset.index),heat:elements.heat.textContent});
 return {fire,result,reset:()=>elements.reset.onclick()};
}

test('diagonal swipe clears the same crossed panes at sparse and dense event rates',()=>{
 const start=[.25,3.8],end=[2.15,1.2];
 for(const steps of [1,2,4,33]){
  const {fire,result}=fixture();fire('pointerdown',...start);
  for(let i=1;i<=steps;i++) fire('pointermove',...start.map((v,j)=>v+(end[j]-v)*i/steps));
  fire('pointerup',...end);
  assert.deepEqual(result(),{opened:[9,10,16,17,24,25,26,27],heat:16});
 }
});

test('exact corners do not open panes the stroke only touches at a point',()=>{
 for(const steps of [1,2,4]){
  const {fire,result}=fixture();fire('pointerdown',.5,3.5);
  for(let i=1;i<=steps;i++) fire('pointermove',.5+i/steps,3.5-i/steps);
  assert.deepEqual(result(),{opened:[17,24,25,26,27],heat:21});
 }
});

test('fast vertical and horizontal movement follow the grid; cancel and reset release drag state',()=>{
 const {fire,result,reset}=fixture();
 fire('pointerdown',3.5,3.5);
 fire('pointermove',3.5,.5,2);
 assert.equal(result().heat,22);
 fire('pointermove',3.5,.5);
 assert.deepEqual(result(),{opened:[3,11,19,24,25,26,27],heat:18});
 fire('pointercancel',3.5,.5);
 fire('pointermove',6.5,.5);
 assert.equal(result().heat,18);
 fire('pointerdown',3.5,.5);
 fire('pointermove',6.5,.5);
 assert.deepEqual(result(),{opened:[3,4,5,6,11,19,24,25,26,27],heat:14});
 reset();fire('pointermove',3.5,2.5);
 assert.deepEqual(result(),{opened:[24,25,26,27],heat:22});
});

test('leaving the board breaks the stroke and a new tap still obeys adjacency',()=>{
 const {fire,result}=fixture();
 fire('pointerdown',.5,3.5);
 fire('pointermove',-.5,3.5);
 fire('pointermove',2.5,.5);
 fire('lostpointercapture',2.5,.5);
 assert.equal(result().heat,22);
 fire('pointerdown',.5,2.5,2);
 assert.equal(result().heat,20);
});
