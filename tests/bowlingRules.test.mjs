import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const source=readFileSync(new URL('../prototype/bowlingRules.js',import.meta.url),'utf8');
const B=runInNewContext(source+'\nbowlingRules');
const rng=seed=>()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
const types=events=>Array.from(events,e=>e.kind);
const approximately=(a,b,tolerance=1e-8)=>assert.ok(Math.abs(a-b)<tolerance,a+' ≠ '+b);
const centered=()=>B.create(()=>.5);

function fire(s,hold=0,x=0){
 assert.equal(B.press(s),true);
 if(hold)B.step(s,hold,{x});
 assert.equal(B.release(s),true);
}
function distance(p,b){return Math.hypot(p.x-b.x,p.z-b.z)}
function safe(s){
 assert.ok(Math.abs(s.pos.x)<=4.2&&s.pos.z>=1.35&&s.pos.z<=5.6);
 assert.ok(Math.abs(s.ball.x)<=4.33&&Math.abs(s.ball.z)<=5.73);
 assert.ok(s.charge>=0&&s.charge<=1);
 assert.ok(s.down>=0&&s.down<=s.total);
 for(const p of s.pins){
   assert.ok(Number.isFinite(p.angle)&&p.fall>=0&&p.fall<=1);
   assert.ok(Math.abs(p.x)<=4.85-.435&&Math.abs(p.z)<=6.25-1.1);
 }
}
test('三轮布局由注入的随机数确定，球瓶互不重叠，最远处留足后墙间隙',()=>{
 assert.equal(JSON.stringify(B.create(rng(7))),JSON.stringify(B.create(rng(7))));
 assert.notEqual(JSON.stringify(B.create(rng(7))),JSON.stringify(B.create(rng(17))));
 for(const next of [()=>0,()=>1,()=>NaN,()=>Infinity,...Array.from({length:80},(_,i)=>rng(i*2654435761))]){
   const s=B.create(next);
   assert.deepEqual(Array.from(s.layouts,l=>l.length),[3,5,7]);assert.equal(s.total,15);
   assert.equal(s.stage,'ready');assert.equal(s.round+s.shots+s.down+s.stars,0);
   safe(s);
   for(const row of s.layouts)row.forEach(([x,z],i)=>{
     assert.ok(Math.abs(x)<4.85-.435&&z>=-5.15&&z<0);
     for(const [a,b] of row.slice(0,i))assert.ok(Math.hypot(x-a,z-b)>.87);
   });
 }
});
test('摇杆能绕球找位，猫不穿球，准备方向和蓄力初始方向相同',()=>{
 const s=centered();
 for(let j=0;j<260;j++){
   B.step(s,1/60,{x:0,z:-1});safe(s);
   assert.ok(distance(s.pos,s.ball)>=1.17-1e-8);
 }
 B.step(s,.19,{x:-1});const direction=B.aim(s);
 assert.ok(direction.x>0&&direction.z<0);
 B.press(s);assert.deepEqual(B.aim(s),direction);
 B.step(s,1.7,{x:-1});
 assert.equal(s.charge,1);assert.ok(B.aim(s).x<0);
 const aim=B.aim(s);approximately(Math.hypot(aim.x,aim.z),1);
 B.step(s,.5);assert.equal(s.charge,1);assert.deepEqual(B.aim(s),aim);
 B.release(s);const speed=Math.hypot(s.ball.vx,s.ball.vz);
 approximately(s.ball.vx/speed,aim.x);approximately(s.ball.vz/speed,aim.z);
 approximately(distance(s.pos,s.ball),1.17);
});
test('轻触也能击倒首轮，粗时间步不漏判，清场与换轮各通知一次',()=>{
 for(let mask=0;mask<128;mask++){
   let bits=mask;
   const s=B.create(()=>{const n=bits%2;bits>>=1;return n});
   fire(s);
   const events=B.step(s,60);
   assert.deepEqual(types(events),['hit','clear','next']);
   assert.equal(events[0].count,3);assert.ok(Number.isFinite(events[0].x+events[0].z));
   assert.equal(s.round,1);assert.equal(s.down,3);assert.equal(s.shots,1);
   assert.equal(s.stage,'ready');assert.ok(s.pins.every(p=>!p.fallen));safe(s);
 }
});
test('球瓶沿碰撞方向逐渐放倒，未清场前不能再出手，换轮前不能手动重置',()=>{
 const s=centered(),pins=s.pins;
 fire(s);
 let clear=0,hit=0,last=0;
 for(let i=0;i<160;i++){
   for(const ev of B.step(s,1/120)){
     if(ev.kind==='clear')clear++;
     if(ev.kind==='hit')hit+=ev.count;
   }
   assert.ok(pins[0].fall>=last);last=pins[0].fall;
   if(pins[0].vz)approximately(pins[0].angle,Math.atan2(pins[0].vx,pins[0].vz));
   assert.equal(B.press(s),false);assert.equal(B.release(s),false);
 }
 assert.equal(s.stage,'clear');assert.equal(B.reset(s),false);assert.equal(clear,1);assert.equal(hit,3);
 assert.ok(pins.every(p=>p.fall===1));
 assert.deepEqual(types(B.step(s,2)),['next']);assert.notEqual(s.pins,pins);
});
test('擦边打出的球瓶能撞倒旁边的瓶子，毛线球自身没有接触第二瓶',()=>{
 const s=centered();
 [[.55,0],[1.52,-1.1],[-3.2,-4]].forEach(([x,z],i)=>Object.assign(s.pins[i],{x,z}));
 fire(s);
 let count=0;
 for(let i=0;i<64;i++){
   const ev=B.step(s,1/120);
   count+=ev.reduce((n,e)=>n+(e.count||0),0);
   assert.ok(distance(s.ball,s.pins[1])>.955);
 }
 assert.equal(count,2);assert.equal(s.down,2);assert.ok(s.pins[0].fallen&&s.pins[1].fallen&&!s.pins[2].fallen);
 assert.deepEqual(types(B.step(s,5)),['reset']);
 assert.equal(s.down,2);assert.equal(s.shots,1);assert.equal(s.stage,'ready');
});
test('全力斜踢先撞侧壁再撞后壁，场地内反弹后自动回位',()=>{
 const s=centered();fire(s,1.6,1);
 let side=false,rear=false,resets=0;
 for(let i=0;i<500;i++){
   const ev=B.step(s,1/120);safe(s);
   if(s.ball.x>4.2&&s.ball.vx<0)side=true;
   if(s.ball.z< -5.65&&s.ball.vz>0)rear=true;
   resets+=ev.filter(e=>e.kind==='reset').length;
 }
 assert.ok(side&&rear);assert.equal(resets,1);
 assert.equal(s.ball.z,3.3);assert.equal(s.ball.x,0);assert.equal(s.charge,0);
 assert.equal(s.shots,1);
});
test('重置蓄力不扣次数，出手后重置保留已倒，按住或重复松开只算一次',()=>{
 const s=centered();
 assert.equal(B.release(s),false);assert.equal(B.press(s),true);assert.equal(B.press(s),false);
 B.step(s,.22,{x:-1});
 assert.equal(B.reset(s),true);assert.equal(s.shots,0);assert.equal(s.stage,'ready');
 fire(s);assert.equal(B.release(s),false);
 for(let n=0;n<120&&!s.down;n++)B.step(s,1/120);
 assert.equal(s.down,1);assert.ok(B.reset(s));assert.equal(s.shots,1);
 B.step(s,5);assert.equal(s.down,1);assert.equal(s.pins[0].fall,1);
 fire(s);B.step(s,5);assert.equal(s.down,3);assert.equal(s.shots,2);
});
test('负时长、非有限值和畸形摇杆保持可用，越界球会自行复位',()=>{
 const s=centered();fire(s);
 const snapshot=JSON.stringify(s);
 for(const dt of [-5,0,null,undefined,NaN,Infinity,'10'])assert.equal(B.step(s,dt,null).length,0);
 assert.equal(JSON.stringify(s),snapshot);
 s.ball.x=99;assert.deepEqual(types(B.step(s,.1)),['reset']);
 B.step(s,2,{x:NaN,z:Infinity});assert.equal(s.pos.x,0);assert.equal(s.pos.z,5);
 B.step(s,5,{x:-1e20,z:1e20});safe(s);
 fire(s);s.ball.vz=NaN;assert.deepEqual(types(B.step(s,.1)),['reset']);safe(s);
});

// 只看玩家看得到的准星和球瓶方向，用摇杆调整，不能直接改分数或瓶子的状态。
function run(seed,extra=0,dt=5){
 const s=B.create(rng(seed));
 for(let i=0;i<extra;i++){fire(s);assert.ok(B.reset(s))}
 const events=[];
 for(let n=0;n<15&&s.stage!=='done';n++){
   const target=s.pins.filter(p=>!p.fallen).sort((a,b)=>b.z-a.z)[0];
   const desired=Math.atan2(target.x,s.ball.z-target.z),before=s.down;
   assert.ok(B.press(s));
   for(let i=0;i<34;i++){
     const d=B.aim(s),diff=desired-Math.atan2(d.x,-d.z);
     if(Math.abs(diff)<.018)break;
     B.step(s,.032,{x:Math.sign(diff)});
   }
   B.step(s,1.2);assert.ok(B.release(s));
   for(let i=0;i<380&&['roll','clear'].includes(s.stage);i++)events.push(...B.step(s,dt));
   assert.ok(s.down>before);safe(s);
 }
 assert.equal(s.stage,'done');assert.equal(s.round,2);assert.equal(s.down,s.total);
 assert.equal(events.filter(e=>e.kind==='clear').length,3);
 assert.equal(events.filter(e=>e.kind==='next').length,2);
 assert.equal(events.filter(e=>e.kind==='done').length,1);
 assert.equal(events.reduce((sum,e)=>sum+(e.count||0),0),s.total);
 assert.equal(B.reset(s),false);assert.equal(B.press(s),false);assert.equal(B.release(s),false);
 assert.equal(B.step(s,10).length,0);
 return s;
}
test('多个随机布局只靠摇杆瞄准都能清场，低帧率不会漏撞或重复完成',()=>{
 for(let i=0;i<26;i++)run(Math.imul(i+1,2654435761));
 const fast=run(42),slow=run(42,0,1/60);
 assert.equal(fast.shots,slow.shots);assert.equal(fast.stars,slow.stars);
});
test('8、9、12、13 发的星级边界准确，出手不限次数',()=>{
 const best=run(42).shots;
 assert.ok(best<=8);
 for(const [n,stars] of [[8,3],[9,2],[12,2],[13,1],[130,1]]){
   const s=run(42,n-best);
   assert.equal(s.shots,n);assert.equal(s.stars,stars);
 }
});
