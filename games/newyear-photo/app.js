'use strict';
const E=PhotoGame;let state=E.fresh();
const doc=document,$=id=>doc.getElementById(id),app=$('app'), buttons=[...doc.querySelectorAll('.seat')];
const styles={
 F:{hair:'#36292b',coat:'#2a426b',scarf:'#aeafb2',scale:1.0,shape:'father'},
 M:{hair:'#70412d',coat:'#627548',scarf:'#ead3a5',scale:.94,shape:'mother'},
 P:{hair:'#b0a7a4',coat:'#92704c',scarf:'#64724c',scale:.94,shape:'grandpa'},
 G:{hair:'#aaa4a8',coat:'#825789',scarf:'#c79ac1',scale:.92,shape:'grandma'},
 B:{hair:'#49322a',coat:'#c94b3c',scarf:'#9c302b',scale:.84,shape:'boy'},
 D:{hair:'#50372e',coat:'#efbc3d',scarf:'#fff2da',scale:.83,shape:'girl'}
};
function figure(id){
 const t=styles[id],h=t.hair,c=t.coat,sc=t.scarf;
 const hair={
 father:'<path d="M23 29Q16 16 30 9L39 13L47 5L58 11L68 4L75 14L87 12L82 23L89 31L82 44L72 34L60 25L42 31L32 44Z"/>',
 mother:'<path d="M19 40Q15 12 46 8Q77 3 85 31L83 49Q97 47 92 63Q86 76 72 61L76 31Q51 30 44 17L25 47Z"/>',
 grandpa:'<path d="M19 34Q16 15 35 9Q54 0 75 12Q90 20 84 42L74 32Q78 18 55 18L38 17Q25 21 27 38Z"/>',
 grandma:'<path d="M20 40Q10 28 22 15Q35 3 51 11Q67 0 81 16Q93 21 86 34Q96 45 82 54L75 39Q63 29 59 22Q48 36 25 41Z"/>',
 boy:'<path d="M21 33L16 20L29 18L24 9L42 12L53 4L59 13L76 10L74 20L89 25L82 42L70 31L61 27L49 34L42 23L31 38Z"/>',
 girl:'<path d="M18 39Q10 15 32 9Q52 0 73 11Q89 20 80 42L69 29L55 23L40 36L28 32L26 46Z"/><path d="M23 34Q7 37 7 55L14 65L22 58L33 47ZM78 34Q94 37 94 55L87 65L79 58L68 47Z"/>'}[t.shape];
 const glasses=id==='P'?'<g fill="none" stroke="#3b2d29" stroke-width="2.4"><rect x="29" y="40" width="18" height="13" rx="4"/><rect x="55" y="40" width="18" height="13" rx="4"/><path d="M47 46H55"/></g>':'';
 const ribbons=id==='D'?'<g fill="#f9ce52" stroke="#a87831" stroke-width="1"><path d="M14 37L8 29 8 43 17 40 24 44 24 30Z"/><path d="M87 37L81 29 81 43 90 40 97 44 97 30Z"/></g>':'';
 const mouth=id==='G'?'<path d="M42 53Q50 62 58 53" fill="none" stroke="#a34b34" stroke-width="2.3" stroke-linecap="round"/>':'<path d="M41 53Q50 64 59 53Z" fill="#934238"/>';
 return '<svg viewBox="0 0 102 128" preserveAspectRatio="xMidYMax meet" aria-hidden="true"><g transform="translate('+((1-t.scale)*51).toFixed(2)+' '+((1-t.scale)*128).toFixed(2)+') scale('+t.scale+')"><ellipse cx="51" cy="124" rx="32" ry="3" fill="#522a2544"/><path d="M34 99L32 120Q38 125 47 120L51 102L56 120Q62 125 70 120L68 99" fill="#35323b" stroke="#352b2a" stroke-width="2"/><path d="M30 63Q16 71 13 92Q12 98 19 100Q26 101 29 90L31 105Q51 111 71 105L73 90Q77 100 83 99Q90 97 87 89Q83 71 70 64Z" fill="'+c+'" stroke="#3c2f2c" stroke-width="2" stroke-linejoin="round"/><path d="M34 68L51 78L67 68L66 80L51 85L34 80Z" fill="'+sc+'" stroke="#54493b" stroke-width="1.5"/><circle cx="51" cy="88" r="2.4" fill="#422c30"/><circle cx="51" cy="98" r="2.4" fill="#422c30"/><ellipse cx="20" cy="45" rx="7" ry="8" fill="#f3b77d" stroke="#674439" stroke-width="1.5"/><ellipse cx="82" cy="45" rx="7" ry="8" fill="#f3b77d" stroke="#674439" stroke-width="1.5"/><path d="M24 24Q29 12 51 14Q77 13 78 36L78 48Q76 65 51 66Q27 65 23 48Z" fill="#ffd19a" stroke="#664338" stroke-width="2"/><g fill="'+h+'" stroke="#48332b" stroke-width="1.5" stroke-linejoin="round">'+hair+'</g>'+ribbons+'<g fill="#382924"><ellipse cx="39" cy="45" rx="2.7" ry="4"/><ellipse cx="63" cy="45" rx="2.7" ry="4"/></g><g fill="#e68c75" opacity=".7"><ellipse cx="32" cy="51" rx="4" ry="2.6"/><ellipse cx="70" cy="51" rx="4" ry="2.6"/></g>'+glasses+mouth+'</g></svg>';
}
function render(){
 app.dataset.mode=state.mode;
 $('round').textContent=(state.round+1)+'/3';
 const wishes=E.wishes(state);
 $('ready').textContent=wishes.filter(x=>x.ok).length+'/4';$('moves').textContent=state.remaining;
 const active=state.mode==='playing';
 buttons.forEach((b,i)=>{
  const p=state.seats[i];
  if(b.dataset.person!==p){b.dataset.person=p;b.innerHTML=figure(p)+'<span class="personname">'+E.NAMES[p]+'</span>';}
  const side=['左','中央','右'][i%3], row=i<3?'後列':'前列';
  b.setAttribute('aria-label',row+side+'、'+E.NAMES[p]);b.setAttribute('aria-pressed',String(state.selected===i));b.disabled=!active||state.remaining<=0;
 });
 $('wish-list').replaceChildren(...wishes.map(w=>{
  const li=doc.createElement('li');li.className=w.ok?'good':'bad';
  const check=doc.createElement('span');check.className='check';check.textContent=w.ok?'✓':'';
  check.setAttribute('aria-label',w.ok?'達成':'未達');
  li.append(check,doc.createTextNode(w.label));return li;
 }));
 $('take').textContent=state.mode==='captured'?'次の撮影へ →':state.mode==='won'?'✓ 撮影完了':'▣ 撮影する';
 $('take').disabled=state.mode==='lost'||state.mode==='won';
 $('status').textContent=state.message;
}
buttons.forEach((b,i)=>b.addEventListener('click',()=>{state=E.select(state,i);render();}));
$('take').addEventListener('click',()=>{state=E.take(state);render();if(state.mode==='playing'&&state.selected===null)buttons[0].focus();else if(state.mode==='won')$('restart').focus();});
$('restart').addEventListener('click',()=>{state=E.fresh();render();buttons[0].focus();});
doc.addEventListener('keydown',e=>{
 if(e.altKey||e.ctrlKey||e.metaKey||e.repeat)return;
 if(e.key.toLowerCase()==='r'){e.preventDefault();$('restart').click();}
 else if(/^[1-6]$/.test(e.key)){e.preventDefault();buttons[Number(e.key)-1].click();}
});
render();
