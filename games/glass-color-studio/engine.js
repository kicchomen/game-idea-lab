(function(root,factory){const G=factory();if(typeof module==='object'&&module.exports)module.exports=G;else root.Glass=G;})(globalThis,function(){
'use strict';
const ORDERS=[[0,1,2],[2,2,0],[1,0,3]],LIMIT=5,TRIES=3,TOL=10;
const BASE=[210,235,245],DYE=[[.035,.51,.18],[.50,.075,.025],[.028,.035,.58]];
function mix(counts){return BASE.map((base,ch)=>Math.round(base*Math.exp(-counts.reduce((sum,count,i)=>sum+count*DYE[i][ch],0))));}
const distance=(a,b)=>Math.sqrt(a.reduce((sum,v,i)=>sum+(v-b[i])**2,0)/3);
const count=s=>s.parts.length;
const color=s=>mix([0,1,2].map(i=>s.parts.filter(x=>x===i).length));
const goal=s=>mix(ORDERS[Math.min(s.order,ORDERS.length-1)]);
function start(){return {order:0,tries:TRIES,parts:[],mode:'play',notice:'intro'};}
function add(s,i){if(s.mode!=='play'||!Number.isInteger(i)||i<0||i>2||count(s)>=LIMIT)return s;return {...s,parts:[...s.parts,i],notice:'mixed'};}
function spend(s,notice){const tries=s.tries-1;return {...s,tries,parts:tries===0?s.parts:[],mode:tries===0?'lost':'play',notice};}
function send(s){if(s.mode!=='play'||!count(s))return s;const delta=distance(color(s),goal(s));if(delta>TOL)return spend(s,delta<35?'near':'miss');const order=s.order+1;return {...s,order,parts:order===ORDERS.length?s.parts:[],mode:order===ORDERS.length?'won':'play',notice:'match'};}
function restart(s){if(s.mode!=='play')return start();return count(s)?spend(s,'reset'):s;}
return {ORDERS,LIMIT,TRIES,TOL,mix,distance,count,color,goal,start,add,send,restart};
});
