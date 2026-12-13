// 毛线球保龄赛。长度用场地世界坐标，时间用秒，不依赖渲染器或全局时钟。
const bowlingRules=(()=>{
 const catR=.65,ballR=.52,pinR=.435,halfX=4.85,halfZ=6.25;
 const ballX=halfX-ballR,ballZ=halfZ-ballR,catX=halfX-catR,catZ=halfZ-catR;
 const home=3.3,contact=catR+ballR,limit=.78;
 const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
 const axis=v=>Number.isFinite(v)&&Math.abs(v)>.065?clamp(v,-1,1):0;
 const stopped=o=>{o.vx=0;o.vz=0};

 function create(rng=Math.random){
   const jitter=radius=>{
     const n=typeof rng==='function'?rng():.5;
     return (2*(Number.isFinite(n)?clamp(n,0,1):.5)-1)*radius;
   };
   // 小三角形、分叉的两队、错开的三排。固定分区加少量偏移，保证球瓶之间留缝。
   const layouts=[
     [[0,-1.43],[-.70,-2.55],[.70,-2.55]],
     [[0,-1.55],[-1.16,-2.8],[1.16,-2.8],[-2.42,-4.17],[2.42,-4.17]],
     [[-.80,-1.51],[.80,-1.51],[-1.94,-2.92],[0,-2.92],[1.94,-2.92],[-3.03,-4.52],[3.03,-4.52]]
   ].map((row,i)=>{
     const shift=jitter([.04,.31,.37][i]);
     return row.map(([x,z])=>[x+shift+jitter(i?.09:.04),z+jitter(i?.11:.05)]);
   });
   const s={
     round:0,shots:0,down:0,total:layouts.reduce((n,l)=>n+l.length,0),stars:0,
     pos:{x:0,z:5},ball:{x:0,z:home,vx:0,vz:0},pins:[],layouts,
     stage:'ready',charge:0,heading:0,moving:0,age:0
   };
   rack(s);
   return s;
 }
 function rack(s){
   s.pins=s.layouts[s.round].map(([x,z])=>({x,z,fallen:false,vx:0,vz:0,fall:0,angle:0}));
   reset(s);
 }
 function reset(s){
   if(s.stage==='clear'||s.stage==='done')return false;
   s.stage='ready';s.age=0;s.charge=0;s.heading=0;s.moving=0;
   s.pos.x=0;s.pos.z=5;
   s.ball.x=0;s.ball.z=home;stopped(s.ball);
   for(const p of s.pins)stopped(p);
   return true;
 }

 // 正前方是 -z。站在球的左后方会把球踢向右边。只在很接近瓶心时轻轻吸附。
 function angle(s){
   if(s.stage!=='charging'&&s.stage!=='ready')return s.heading;
   const a=s.stage==='charging'?s.heading:
     clamp(Math.atan2(-s.pos.x,Math.max(1.55,s.pos.z-home)),-limit,limit);
   let best=.09;
   for(const p of s.pins){
     if(p.fallen)continue;
     const d=Math.atan2(p.x,home-p.z)-a;
     if(Math.abs(d)<Math.abs(best))best=d;
   }
   return a+.67*best*(1-Math.abs(best)/.09);
 }
 function aim(s){
   const a=angle(s);
   return {x:Math.sin(a),z:-Math.cos(a)};
 }
 function press(s){
   if(s.stage!=='ready')return false;
   s.heading=clamp(Math.atan2(-s.pos.x,Math.max(1.55,s.pos.z-home)),-limit,limit);
   s.stage='charging';s.age=0;s.charge=0;s.moving=0;
   return true;
 }
 function release(s){
   if(s.stage!=='charging')return false;
   s.heading=angle(s);
   const speed=9.8+7*s.charge,dx=Math.sin(s.heading),dz=-Math.cos(s.heading);
   s.pos.x=-contact*dx;s.pos.z=home-contact*dz;
   s.ball.vx=dx*speed;s.ball.vz=dz*speed;
   s.stage='roll';s.shots++;s.age=0;s.moving=0;
   return true;
 }
 function ready(s,h,x,z){
   const p=s.pos,speed=4.25*h/Math.max(1,Math.hypot(x,z));
   const ox=p.x,oz=p.z;
   p.x=clamp(p.x+x*speed,-catX,catX);p.z=clamp(p.z+z*speed,1.35,catZ);
   const d=Math.hypot(p.x,p.z-home);
   if(d<contact){
     // 沿球面滑动，正面一直推也不会穿过球心。
     p.x=d>0?p.x*contact/d:0;
     p.z=home+(d>0?(p.z-home)*contact/d:contact);
   }
   s.moving=Math.min(1,Math.hypot(p.x-ox,p.z-oz)/(4.25*h));
 }
 function charge(s,h,x){
   s.charge=Math.min(1,s.age/1.15);
   s.heading=clamp(s.heading+x*.92*h,-limit,limit);
   // 沿圆弧绕到球后面，原地操作时只需微调角度。
   const p=s.pos,r=Math.hypot(p.x,p.z-home),a=Math.atan2(p.x,p.z-home);
   const delta=-angle(s)-a;
   const turn=clamp(Math.atan2(Math.sin(delta),Math.cos(delta)),-7*h,7*h);
   const radius=r+clamp(1.42-r,-9*h,9*h);
   p.x=clamp(Math.sin(a+turn)*radius,-catX,catX);
   p.z=clamp(home+Math.cos(a+turn)*radius,1.35,catZ);
   s.moving=0;
 }

 function struck(s,source,p,ball,hits){
   const dx=p.x-source.x,dz=p.z-source.z;
   const reach=ball?ballR+pinR:pinR*2;
   const d=Math.hypot(dx,dz);
   if(d>reach)return;
   const speed=Math.hypot(source.vx,source.vz);
   if(speed<(ball?.55:1.1))return;
   const nx=d>1e-7?dx/d:source.vx/speed,nz=d>1e-7?dz/d:source.vz/speed;
   const normal=source.vx*nx+source.vz*nz;
   if(normal<=0)return;
   const push=ball?Math.min(9.2,1.55+normal*.52):normal*.73;
   p.vx=nx*push+source.vx*.18;p.vz=nz*push+source.vz*.18;
   p.fallen=true;p.angle=Math.atan2(p.vx,p.vz);
   hits.x+=p.x;hits.z+=p.z;hits.count++;s.down++;
   if(ball){
     // 球比瓶重，正中时仍有余力，擦边时会偏转。
     source.vx-=.20*normal*nx;source.vz-=.20*normal*nz;
   }else{
     source.vx*=.28;source.vz*=.28;
   }
 }
 function slide(s,h,hits){
   for(const p of s.pins){
     if(!p.fallen)continue;
     p.fall=Math.min(1,p.fall+h/.34);
     if(p.vx===0&&p.vz===0)continue;
     p.x+=p.vx*h;p.z+=p.vz*h;
     if(Math.abs(p.x)>halfX-pinR||Math.abs(p.z)>halfZ-1.1){
       p.x=clamp(p.x,pinR-halfX,halfX-pinR);p.z=clamp(p.z,1.1-halfZ,halfZ-1.1);
       stopped(p);continue;
     }
     const drag=Math.exp(-4.25*h);
     p.vx*=drag;p.vz*=drag;
     if(Math.hypot(p.vx,p.vz)<.08){stopped(p);continue}
     if(s.stage==='roll'&&p.fall<1){
       for(const other of s.pins)if(!other.fallen)struck(s,p,other,false,hits);
     }
   }
 }
 function roll(s,h,hits){
   const b=s.ball;
   b.x+=b.vx*h;b.z+=b.vz*h;
   if(Math.abs(b.x)>ballX){
     b.x=clamp(b.x,-ballX,ballX);
     b.vx=-Math.sign(b.x)*Math.abs(b.vx)*.79;
   }
   if(b.z< -ballZ){b.z=-ballZ;b.vz=Math.abs(b.vz)*.64}
   if(b.z>ballZ){b.z=ballZ;stopped(b)}
   if(s.stage==='roll')for(const p of s.pins)if(!p.fallen)struck(s,b,p,true,hits);
   const speed=Math.hypot(b.vx,b.vz);
   if(speed===0)return;
   const friction=s.stage==='clear'?1.8+speed*2.8:1.85+speed*.31;
   const scale=Math.max(0,1-h*friction/speed);
   b.vx*=scale;b.vz*=scale;
 }
 function step(s,dt,input){
   const events=[];
   if(s.stage==='done'||!Number.isFinite(dt)||dt<=0)return events;
   const x=axis(input?.x),z=axis(input?.z),hits={kind:'hit',x:0,z:0,count:0};
   // 最快满力一小步走 0.14，远小于单瓶直径。大帧也能检测到擦边和传递碰撞。
   const seconds=Math.min(6,dt),n=Math.ceil(seconds*120),h=seconds/n;
   for(let i=0;i<n;i++){
     s.age+=h;
     if(s.stage==='ready')ready(s,h,x,z);
     if(s.stage==='charging')charge(s,h,x);
     slide(s,h,hits);
     if(s.stage==='roll'){
       const b=s.ball;
       if(![b.x,b.z,b.vx,b.vz].every(Number.isFinite)||Math.abs(b.x)>halfX||Math.abs(b.z)>halfZ){
         reset(s);events.push({kind:'reset'});break;
       }
       roll(s,h,hits);
       if(s.pins.every(p=>p.fallen)){
         s.stage='clear';s.age=0;events.push({kind:'clear'});
       }else if(s.age>=3.1||s.ball.vz>0&&b.z>=1.75||
         Math.hypot(b.vx,b.vz)<.50&&!s.pins.some(p=>p.fallen&&p.fall<1)){
         reset(s);events.push({kind:'reset'});break;
       }
     }else if(s.stage==='clear'){
       roll(s,h,hits);
       if(s.age<1.3)continue;
       if(s.round+1<s.layouts.length){
         s.round++;s.stage='ready';rack(s);events.push({kind:'next'});
       }else{
         stopped(s.ball);s.stage='done';s.stars=s.shots<=8?3:s.shots<=12?2:1;
         events.push({kind:'done'});
       }
       break;
     }
   }
   if(hits.count){
     hits.x/=hits.count;hits.z/=hits.count;
     events.unshift(hits);
   }
   return events;
 }
 return {create,step,press,release,reset,aim};
})();
