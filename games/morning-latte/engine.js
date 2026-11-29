(function (root) {
  'use strict';
  const points = [];
  function curve(a,b,c,d) {
    for (let i=0;i<28;i++) { const t=i/28, u=1-t;
      points.push({x:u**3*a[0]+3*u*u*t*b[0]+3*u*t*t*c[0]+t**3*d[0],
        y:u**3*a[1]+3*u*u*t*b[1]+3*u*t*t*c[1]+t**3*d[1]-253});
    }
  }
  curve([555,554],[489,440],[347,495],[362,615]);
  curve([362,615],[372,701],[475,731],[555,832]);
  curve([555,832],[627,752],[734,695],[746,618]);
  curve([746,618],[771,469],[621,458],[555,554]);
  const distance = (a,b) => Math.hypot(a.x-b.x,a.y-b.y);
  const make = () => ({phase:'ready',milk:100,time:30,hit:new Set(),marks:[]});
  const begin = s => {if(s.phase==='ready')s.phase='playing';};
  function check(s) {
    if(s.hit.size===points.length) s.phase='won';
    else if(s.milk<=0||s.time<=0) s.phase='lost';
  }
  function tick(s,dt,held) {
    if(s.phase!=='playing')return;
    s.time=Math.max(0,s.time-dt);
    if(held)s.milk=Math.max(0,s.milk-dt*5);
    check(s);
  }
  function pour(s,a,b) {
    if(s.phase!=='playing')return;
    const length=distance(a,b); if(length<.01)return;
    const steps=Math.max(1,Math.ceil(length/8));
    const each=length*.056/steps;
    for(let i=1;i<=steps;i++) {
      if(s.phase!=='playing')break;
      if(s.milk<each){s.milk=0;check(s);break;}
      const t=i/steps,x=a.x+(b.x-a.x)*t,y=a.y+(b.y-a.y)*t;
      s.milk=Math.max(0,s.milk-each);
      if(((x-545)/257)**2+((y-390)/263)**2<1) {
        s.marks.push({x,y});
        for(let j=0;j<points.length;j++) if(distance(points[j],{x,y})<=27)s.hit.add(j);
      }
      check(s);
    }
  }
  const exports = {make,begin,tick,pour,points};
  if(typeof module==='object'&&module.exports)module.exports=exports;else root.Latte=exports;
})(typeof globalThis==='object'?globalThis:window);
