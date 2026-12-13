import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createContext, Script} from 'node:vm';

const ctx=createContext({});
for(const name of ['adventure','pursuit']){
  new Script(readFileSync(new URL('../prototype/'+name+'.js',import.meta.url),'utf8'),{filename:name+'.js'}).runInContext(ctx);
}
const {bellStart, bellGuide, bellStep, bellJump, bellDash, recordBells}=ctx;
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const frames=[[1/60],[1/30],[1/20],[.017,.026,.018,.055,.021]];

function steer(p,goal){
  const a=bellGuide(p,goal),l=distance(p,a);
  return l<.23?[0,0]:[(a.x-p.x)/l,(a.z-p.z)/l];
}
function bounds(d){
  for(const {x,y,z} of [d.p,d.q]){
    assert.ok(Math.abs(x)<=29.45&&Math.abs(z)<=5.32&&y>=-1e-9);
    if(Math.abs(x)>7.5&&Math.abs(x)<14.5)assert.ok(Math.abs(z)<=1.66);
  }
}

// 模拟手指逐渐推向引导箭头，第一圈前稍早反向两帧再自行修正。
function play(sign,steps,fast){
  const d=bellStart(sign),events=[];
  let x=0,z=0,turns=0;
  for(let i=0;i<3000&&d.phase!=='won';i++){
    const dt=steps[i%steps.length],seek=d.phase==='seek',goal=seek?d.q:d.gates[d.gate];
    let [dx,dz]=steer(d.p,goal);
    const dist=distance(d.p,goal);
    if(!seek&&dist<3.73&&!d.air)bellJump(d);
    if(!seek&&d.gate===0&&dist<1.95&&d.p.y>.37&&turns<2){
      dx=-sign;dz=0;turns++;
    }
    const f=Math.min(1,dt*11);x+=(dx-x)*f;z+=(dz-z)*f;
    if(fast&&dist>5.2&&Math.hypot(x,z)>.9)bellDash(d);
    events.push(...bellStep(d,x,z,dt));
    bounds(d);
  }
  assert.ok(turns>0);
  assert.equal(d.phase,'won');
  assert.deepEqual(events.filter(e=>e!=='warn'),['grab','ring','ring','ring','won']);
  assert.equal(d.gate,3);
  assert.equal(d.stars,3);
  assert.ok(d.elapsed>5&&d.elapsed<15);
  return d;
}

test('未推摇杆时不开始计时，小猫不自行跑远',()=>{
  const d=bellStart(),before=JSON.stringify(d.q);
  for(let i=0;i<510;i++)bellStep(d,.02,.01,.05);
  assert.equal(d.elapsed,0);
  assert.equal(JSON.stringify(d.q),before);
  assert.equal(d.phase,'seek');
});

test('双向穿越三岛，提前转向后仍可满星，20、30、60 帧和混合帧率均可完成',()=>{
  for(const sign of [1,-1])for(const dt of frames){
    const normal=play(sign,dt,false),fast=play(sign,dt,true);
    assert.ok(fast.elapsed<normal.elapsed);
    const time=normal.elapsed;
    assert.equal(bellJump(normal),false);
    assert.equal(bellDash(normal),false);
    assert.equal(bellStep(normal,1,0,.05).length,0);
    assert.equal(normal.elapsed,time);
  }
});

test('开局走反，停在桥边或远岛角落，伙伴会主动靠拢，找回时不会同帧跑两次',()=>{
  for(const sign of [-1,1])for(const edge of [-1,1])for(const stop of [10,29.45])for(const dt of frames){
    const d=bellStart(sign);
    for(let i=0;d.phase==='seek'&&d.elapsed<33&&i<2500;i++){
      const old={...d.q},slice=dt[i%dt.length],forward=Math.abs(d.p.x)<stop;
      bellStep(d,forward?-sign:0,forward?0:edge,slice);
      if(d.elapsed>17)assert.ok(distance(old,d.q)<=5.9*slice+1e-6);
      bounds(d);
    }
    assert.equal(d.phase,'run');
    assert.equal(d.p.z,edge*(stop===10?1.66:5.32));
    assert.ok(distance(d.q,d.p)<1.58);
  }
});

// 在前两圈内分别停到被拍两次，验证等待不是永久免疫，受击后可以继续。
function waitInRings(sign,steps){
  const d=bellStart(sign),hits=[0,0];
  let warned=false;
  for(let i=0;i<3000&&d.phase!=='won';i++){
    const park=d.gate>0&&hits[d.gate-1]<2;
    const aim=d.phase==='seek'?d.q:d.gates[d.gate-Number(park)];
    const events=bellStep(d,...steer(d.p,aim),steps[i%steps.length]);
    bounds(d);
    if(events.includes('warn'))warned=true;
    if(events.includes('bump')){
      assert.ok(warned&&park);
      assert.ok(distance(d.p,aim)<.4);
      hits[d.gate-1]++;warned=false;
    }
  }
  assert.deepEqual(hits,[2,2]);
  assert.equal(d.phase,'won');
  assert.equal(d.stars,1);
  return d;
}
test('站在第一、第二圈中心能被扑到，受击后仍能前进送达',()=>{
  for(const sign of [-1,1])for(const steps of frames)waitInRings(sign,steps);
});

test('蓄力最后一帧变长也会扑击，缩圈后起跳可躲开',()=>{
  for(const evade of [false,true]){
    const d=bellStart();
    for(let i=0;i<1200&&!d.winding;i++){
      const keys=d.phase==='seek'?steer(d.p,d.q):[0,0];
      bellStep(d,...keys,.016);
    }
    assert.ok(d.winding>0);
    while(d.winding>.05){
      if(evade&&d.winding<.31&&!d.air)bellJump(d);
      bellStep(d,0,0,.016);
    }
    assert.ok(d.winding>0&&d.winding<.055);
    bellStep(d,0,0,.055);
    assert.ok(d.lunge||d.hits);
    for(let i=0;i<30;i++)bellStep(d,0,0,.016);
    assert.equal(d.hits,evade?0:1);
  }
});

test('普通猫不能连续跳，滑翔仅额外一跳，冲刺冷却有效',()=>{
  const d=bellStart();
  assert.ok(bellJump(d));
  assert.equal(bellJump(d,true),false);
  for(let i=0;i<4;i++)bellStep(d,1,0,.04);
  assert.equal(bellJump(d),false);
  assert.ok(bellJump(d,true));
  assert.ok(bellDash(d,true));
  for(let i=0;i<5;i++)bellStep(d,1,0,.04);
  assert.equal(bellJump(d,true),false);
  assert.equal(bellDash(d,true),false);
  for(let i=0;i<14;i++)bellStep(d,1,0,.04);
  assert.ok(bellJump(d));
  assert.ok(bellDash(d));
});

test('只记录完成的这一局，重入结算不重复奖励，慢成绩不覆盖最佳',()=>{
  const p={spent:2,limit:2};
  assert.equal(recordBells(p,bellStart()),0);
  assert.equal(p.bells,undefined);
  const first=waitInRings(1,frames[1]);
  assert.equal(recordBells(p,first),1);
  const best=play(-1,frames[1],true);
  assert.equal(recordBells(p,best),2);
  const snapshot=JSON.stringify(p);
  assert.equal(recordBells(p,best),0);
  assert.equal(JSON.stringify(p),snapshot);
  assert.equal(recordBells(p,waitInRings(1,frames[1])),0);
  assert.equal(p.bells.best,3);
  assert.equal(p.bells.runs,3);
  assert.equal(p.bells.fast,Math.round(10*best.elapsed)/10);
  assert.equal(p.spent,2);
});
