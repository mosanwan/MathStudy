import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createContext, Script} from 'node:vm';

const load = name => new Script(readFileSync(new URL('../prototype/'+name+'.js',import.meta.url),'utf8'),{filename:name+'.js'});
const clouds=load('clouds'), vm=createContext({});
clouds.runInContext(vm);
const C=new Script('cloudCourse').runInContext(vm);

// 仅操纵摇杆和跳跃键，不修改小猫的坐标、速度或平台状态。
function pilot(s,hz=60,tick=input=>C.step(s,input,1/hz)){
  const events=[];
  function jump(p){
    for(let i=0;i<2.1*hz;i++){
      const aim=C.pose(p,s.t+Math.max(0,.805-i/hz),s.reduced);
      const dx=aim.x-s.x,dz=aim.z-s.z,l=Math.hypot(dx,dz),k=l>.78?1/l:0;
      tick({x:dx*k,z:dz*k,hop:i===0});
      events.push(...s.events.map(e=>e.type));
      const q=s.poses[p.i];
      if(s.ground===p.i&&(s.done||Math.hypot(q.x-s.x,q.z-s.z)<.31||i/hz>1.24))return;
      if(s.rescue||s.ground>=0&&s.ground!==p.i&&i/hz>.4)break;
    }
    assert.fail('跳跃未到达 '+[s.road.level,p.type,p.i,s.x,s.y,s.z,s.ground]);
  }
  function complete(collect=true){
    for(const p of s.road.pads.slice(s.checkpoint+1)){
      if(p.type==='choice'&&p.mark!==s.road.gates[p.gate].answer)continue;
      if(p.type==='spring'||p.type==='bonus'&&!collect)continue;
      jump(p);
      if(p.type==='bonus')jump(s.road.pads[p.i-1]);
    }
  }
  return {jump,complete,events};
}

for(let level=0;level<3;level++)test(C.names[level]+' 全路线和支路可达，无需冲刺和滑翔',()=>{
  for(const hz of [60,30,20]){
    const s=C.create(level,null,false,hz===20);
    const p=pilot(s,hz);
    p.complete();
    assert.equal(s.done,true);
    assert.equal(s.falls,0);
    assert.equal(C.rating(s),3);
    assert.equal(s.gate,level+1);
    assert.equal(p.events.filter(e=>e==='bell').length,3);
    assert.equal(p.events.filter(e=>e==='unlock').length,level+1);
    assert.equal(p.events.filter(e=>e==='spring').length,1);
    assert.equal(p.events.filter(e=>e==='finish').length,1);
    assert.equal(C.step(s,{z:-1,hop:true},.1).length,0);
  }
});

test('选错可原地纠正，不能借冲刺或二段跳越过机关',()=>{
  const s=C.create(0,null,true), p=pilot(s);
  p.jump(s.road.pads[1]);p.jump(s.road.pads[2]);
  const gate=s.road.gates[0];
  p.jump(gate.pair.find(a=>a.mark!==gate.answer));
  assert.equal(s.gate,0);
  assert.ok(p.events.includes('try'));
  for(let i=0;i<64;i++){
    C.step(s,{z:-1,dash:i===0,hop:i===0||i===27},1/60);
    assert.ok(s.z>gate.z-2);
  }
  assert.equal(s.gate,0);
  assert.ok(s.block);
  for(let i=0;i<35;i++)C.step(s,{},1/60);
  p.jump(gate.correct);
  assert.equal(s.gate,1);
  assert.equal(s.falls,0);
});

test('小旗存档和落水救回保留星铃，关卡可继续挑战',()=>{
  const s=C.create(0),p=pilot(s);
  for(const pad of s.road.pads.slice(1)){
    if(pad.type==='choice'&&pad.mark!=='3')continue;
    p.jump(pad);
    if(pad.type==='bonus')break;
  }
  const flag=s.road.pads[s.checkpoint];
  assert.equal(flag.type,'flag');
  assert.equal(C.bellCount(s),2);
  for(let i=0;i<100&&!s.rescue;i++)C.step(s,{x:-1},1/60);
  assert.equal(s.falls,1);
  for(let i=0;i<40;i++)C.step(s,{},1/60);
  assert.equal(s.ground,flag.i);
  assert.equal(s.x,flag.x);
  const again=C.create(0,C.checkpoint(s));
  assert.equal(again.ground,flag.i);
  assert.equal(again.falls,1);
  const next=pilot(again);next.complete(false);
  assert.ok(again.done);
  assert.equal(C.bellCount(again),3);
  assert.equal(next.events.filter(e=>e==='bell').length,1);
  assert.equal(C.create(0,{at:flag.i,gate:0}).ground,0);
});

test('离开边缘仍可起跳，落地前输入可缓冲，滑翔每次腾空只多跳一次',()=>{
  const s=C.create(1);
  for(let i=0;i<50&&s.ground===0;i++)C.step(s,{x:1},1/60);
  assert.equal(s.ground,-1);
  assert.ok(C.step(s,{hop:true},1/60).some(e=>e.type==='jump'));
  for(const glide of [false,true]){
    const a=C.create(0,null,glide),seen=[];
    for(let i=0;i<64;i++){
      const hop=i===0||(glide?(i===15||i===28):i===44);
      seen.push(...C.step(a,{hop},1/60).map(e=>e.type));
    }
    assert.equal(seen.filter(e=>e==='double').length,glide?1:0);
    assert.equal(seen.filter(e=>e==='jump').length,glide?1:2);
    if(!glide)assert.ok(a.vy>0);
  }
});

function threeContext(){
  const ctx=createContext({console});
  load('vendor/three.min').runInContext(ctx);
  load('cat3d').runInContext(ctx);
  clouds.runInContext(ctx);
  return ctx;
}
test('云岛模型、动画和旋转平台变换均有效',()=>{
  const ctx=threeContext(),T=ctx.THREE;
  for(const level of [-1,0,1,2]){
    const world=new T.Scene(),s=C.create(Math.max(0,level));
    const update=ctx.cloudArt(world,s.road,level<0);
    for(let i=0;i<17;i++)C.step(s,{},.075);
    update(s.t,s,false);
    world.updateMatrixWorld();
    let instances=0;
    world.traverse(o=>{
      assert.ok(o.matrixWorld.elements.every(Number.isFinite));
      if(o.isInstancedMesh){
        instances+=o.count;
        assert.ok(o.instanceMatrix.array.every(Number.isFinite));
        assert.ok(o.instanceColor.array.every(Number.isFinite));
      }
    });
    assert.ok(instances>100);
  }
});

test('选路、解锁、历史最佳、首通通知和返回，全程不动答题次数',()=>{
  const ctx=threeContext(),events=[],nodes=new Map();
  let stamp=1000,frame,input,run;
  const node=id=>{
    if(!nodes.has(id))nodes.set(id,{style:{},setAttribute(){},classList:{toggle(){}}});
    return nodes.get(id);
  };
  Object.assign(ctx,{
    reduce:false,progress:{style:'ginger',hat:'',spent:2,limit:3},
    document:{hidden:false},sheet:{hidden:true},$:node,scene:{dataset:{},querySelector:node,prepend(){}},
    requestAnimationFrame(fn){frame=fn;return 1},cancelAnimationFrame(){frame=null},performance:{now:()=>stamp},
    swap(){ctx.finishIsland?.()},gameRenderer:()=>({domElement:{},render(){}}),clearStage(){},
    bindIslandControls(i){input=i;return ()=>{input=null}},
    petEvent:(k,e)=>events.push([k,e.level,e.stars,e.first]),equippedOutfit:()=> 'cape',
    back:()=>'',button:(a,t)=>t,icon:()=>'',save(){},sound:{play(){}},burst(){},guide(){},talk(){}
  });
  const rules=new Script('cloudCourse').runInContext(ctx);
  const create=rules.create;
  rules.create=(...args)=>run=create(...args);
  assert.equal(ctx.openClouds(),true);
  assert.equal(ctx.cloudAction('escape'),false);
  ctx.cloudAction('cloud-level-1');
  assert.equal(ctx.scene.dataset.cloudView,'lobby');
  ctx.cloudAction('cloud-level-0');
  const drive=keys=>{Object.assign(input,keys);frame(stamp+=1000/60)};
  for(const collect of [false,true,true]){
    pilot(run,60,drive).complete(collect);
    for(let i=0;i<3;i++)frame(stamp+=1000/60);
    assert.equal(ctx.scene.dataset.cloudView,'finish');
    assert.equal(ctx.progress.clouds.checkpoint[0],null);
    if(events.length<3)ctx.cloudAction('cloud-reset');
  }
  assert.deepEqual(events,[['cloud',0,2,true],['cloud',0,3,false],['cloud',0,3,false]]);
  assert.equal(ctx.progress.clouds.best[0],3);
  assert.equal(ctx.progress.spent,2);
  ctx.cloudAction('cloud-level-1');
  assert.equal(run.road.level,1);
  assert.equal(ctx.cloudAction('escape'),true);
  assert.equal(ctx.scene.dataset.cloudView,'lobby');
  ctx.finishIsland();
  assert.equal(frame,null);
  assert.equal(ctx.cloudAction,null);
});
