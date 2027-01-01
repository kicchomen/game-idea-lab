(function(root,factory){if(typeof module==='object'&&module.exports) module.exports=factory(); else root.TopGame=factory();})(globalThis,()=>{
 const SIZE=400,R=24,TIME=25;
 const BELLS=Object.freeze([{x:190,y:45},{x:48,y:170},{x:305,y:335}]);
 const STONES=Object.freeze([{x:322,y:101,r:24},{x:83,y:309,r:25}]);
 const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
 const create=()=>({x:200,y:196,vx:0,vy:0,energy:65,time:TIME,got:[false,false,false],count:0,mode:'ready',hit:0,angle:0});
 function step(s,input,dt=1/120){
  if(!Number.isFinite(dt)||dt<=0||dt>.05)throw Error('invalid fixed step');
  if(s.mode==='won'||s.mode==='lost')return s;
  let dx=(input.right?1:0)-(input.left?1:0),dy=(input.down?1:0)-(input.up?1:0),charge=!!input.charge;
  if(s.mode==='ready'){if(!dx&&!dy&&!charge)return s;s.mode='playing';}
  s.time=Math.max(0,s.time-dt);s.hit=Math.max(0,s.hit-dt);
  if(charge){const drag=Math.exp(-8*dt);s.vx*=drag;s.vy*=drag;s.energy=clamp(s.energy+25*dt,0,100);}
  else{
   const mag=Math.hypot(dx,dy)||1;
   const drag=Math.exp(-(dx||dy?1.4:3.3)*dt);
   const accel=250*(.5+.5*s.energy/100);
   s.vx=s.vx*drag+dx/mag*accel*dt;s.vy=s.vy*drag+dy/mag*accel*dt;
   s.energy=clamp(s.energy-(dx||dy?6.7:5.2)*dt,0,100);
   const speed=Math.hypot(s.vx,s.vy),max=80+90*s.energy/100;if(speed>max){s.vx*=max/speed;s.vy*=max/speed;}
  }
  s.x+=s.vx*dt;s.y+=s.vy*dt;
  function hit(){if(s.hit<=0){s.energy=Math.max(0,s.energy-16);s.hit=.45;}}
  if(s.x<R){s.x=R;s.vx=Math.abs(s.vx)*.45;hit();}
  if(s.y<R){s.y=R;s.vy=Math.abs(s.vy)*.45;hit();}
  if(s.x>SIZE-R){s.x=SIZE-R;s.vx=-Math.abs(s.vx)*.45;hit();}
  if(s.y>SIZE-R){s.y=SIZE-R;s.vy=-Math.abs(s.vy)*.45;hit();}
  for(const rock of STONES){let ax=s.x-rock.x,ay=s.y-rock.y,d=Math.hypot(ax,ay),limit=R+rock.r;if(d<limit){if(d<.001){ax=1;ay=0;d=1;}let nx=ax/d,ny=ay/d;s.x=rock.x+nx*(limit+.01);s.y=rock.y+ny*(limit+.01);let vn=s.vx*nx+s.vy*ny;if(vn<0){s.vx-=1.5*vn*nx;s.vy-=1.5*vn*ny;}hit();}}
  s.angle=(s.angle+dt*(3+s.energy*.2))%(Math.PI*2);
  if(s.time<=0||s.energy<=0){s.mode='lost';return s;}
  for(let i=0;i<BELLS.length;i++){const bell=BELLS[i];if(!s.got[i]&&Math.hypot(s.x-bell.x,s.y-bell.y)<R+15){s.got[i]=true;s.count++;}}
  if(s.count===BELLS.length)s.mode='won';return s;
 }
 return {create,step,SIZE,R,TIME,BELLS,STONES};
});
