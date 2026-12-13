import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createContext, Script} from 'node:vm';

const load=name=>new Script(readFileSync(new URL('../prototype/'+name+'.js',import.meta.url),'utf8'),{filename:name+'.js'});
const river=load('river'),vm=createContext({});
river.runInContext(vm);
const R=new Script('riverCourse').runInContext(vm);

// 只通过摇杆、跳跃和冲刺行进，绝不直接设置速度或位置。
function steer(s,dash=false,wrong=false){
  if(!s.armed)return {z:-1};
  const a=s.road.items[s.next];
  const target=(a?.x||0)*(a?.mark&&wrong?-1:1),delta=target-s.x;
  const x=Math.abs(delta)>.64?Math.sign(delta):delta*1.2;
  const log=a?.type==='log'&&a.d-s.d<s.speed*.35;
  return {x,hop:log&&!dash,dash:log&&dash};
}
function race(s,hz=30,pilot=steer){
  const events=[];
  for(let i=0;i<70*hz&&!s.done;i++){
    const keys=pilot(s);
    events.push(...R.step(s,keys,1/hz).map(e=>e.type));
    assert.ok(s.y>=0&&Math.abs(s.x)<=4.92);
  }
  assert.ok(s.done);
  return events;
}

test('没有操作时倒数后一直等待，没有路程、计时、星级和奖励',()=>{
  for(const level of [0,1,2]){
    const s=R.create(level),data=R.progressData({}),snapshot=JSON.stringify(data);
    for(let i=0;i<700;i++)assert.equal(R.step(s,{x:.01},.1).length,0);
    assert.equal(s.ready,0);
    assert.equal(s.started,false);
    assert.equal(s.t,0);
    assert.equal(s.d,0);
    assert.equal(s.score,0);
    assert.equal(R.rank(s),0);
    assert.equal(R.record(s,data),undefined);
    assert.equal(JSON.stringify(data),snapshot);
    assert.match(R.task(s),/推一下摇杆/);
    const events=R.step(s,{x:-.9},.05);
    assert.equal(events.filter(e=>e.type==='go').length,1);
    assert.ok(s.d>0&&s.x<0);
  }
});

test('倒数时短暂拨过摇杆或点过按键即可自动出发，之后直滑只能拿到一星',()=>{
  for(const keys of [{x:.45},{z:-1},{hop:true},{dash:true}]){
    for(let level=0;level<3;level++){
      const s=R.create(level,{nose:true});
      R.step(s,keys,.05);
      assert.equal(s.armed,true);
      assert.equal(s.started,false);
      assert.equal(s.d,0);
      const events=race(s,20,()=>({}));
      assert.equal(events.filter(e=>e==='go').length,1);
      assert.equal(R.rank(s),1);
      assert.equal(R.nextStar(s),'多捡 '+(s.road.needStars-s.stars)+' 颗金星');
    }
  }
});

for(let level=0;level<3;level++)test(R.names[level]+' 各帧率下可收齐全部金星和圆环，跳跃和冲刺均可通关',()=>{
  for(const hz of [12,20,30,60])for(const dash of [false,true]){
    const s=R.create(level),events=race(s,hz,a=>steer(a,dash));
    assert.equal(s.stars,s.road.stars.length);
    assert.equal(s.gates,s.road.gates.length);
    assert.equal(s.bumps,0);
    assert.equal(R.rank(s),3);
    assert.equal(R.nextStar(s),'');
    assert.equal(events.filter(e=>e===(dash?'break':'clear')).length,s.road.items.filter(p=>p.type==='log').length);
    assert.equal(events.filter(e=>e==='rainbow').length,s.road.items.filter(p=>p.type==='boost').length);
    for(const name of ['launch','splash','finish'])assert.equal(events.filter(e=>e===name).length,1);
    assert.ok(s.t>=30&&s.t<45);
    assert.equal(R.step(s,{hop:true,dash:true},.1).length,0);
  }
});

test('星星、爱心和数列双门分辨正确，走错门只影响评价，可以滑完全程',()=>{
  for(const level of [1,2]){
    const s=R.create(level),events=race(s,30,a=>steer(a,false,true));
    const marks=Array.from(s.road.choices,p=>p.mark);
    assert.deepEqual(marks,level===1?['star','star','star']:['2','4','6']);
    assert.equal(s.matched,0);
    assert.equal(events.filter(e=>e==='other').length,3);
    assert.equal(R.rank(s),2);
    assert.match(R.nextStar(s),level===1?/双门都选星星/:/2、4、6/);
  }
});

test('结算提示按实际短缺给出下一颗星的目标，双门和普通环分别计算',()=>{
  for(let level=0;level<3;level++){
    const s=R.create(level);
    race(s,20);
    const short={...s,gates:s.road.needGates-2};
    assert.equal(R.rank(short),2);
    assert.equal(R.nextStar(short),'多穿 2 个圆环');
    assert.equal(R.nextStar({...s,stars:s.road.needStars-1}),'多捡 1 颗金星');
    if(level>0){
      const missed={...short,matched:s.road.choices.length-1};
      assert.ok(R.nextStar(missed).includes('穿 '+s.road.needGates+' 个环'));
    }
  }
});

test('浮木只减速一次，松手能恢复，横向受河岸限制',()=>{
  const s=R.create(0);
  for(let i=0;i<500&&!s.bumps;i++)R.step(s,{x:-1},.05);
  assert.equal(s.bumps,1);
  assert.equal(s.x,-4.92);
  assert.ok(s.speed<s.road.base*.64);
  for(let i=0;i<33;i++)R.step(s,{x:1},.05);
  assert.equal(s.stun,0);
  assert.equal(s.bumps,1);
  assert.equal(s.speed,s.road.base);
  assert.equal(s.x,4.92);
  for(let i=0;i<8;i++)R.step(s,{},.05);
  assert.equal(s.vx,0);
});

test('技能影响冲刺冷却和二段跳，同一帧的按键不会随物理子步重复触发',()=>{
  for(const enabled of [false,true]){
    const s=R.create(2,{dash:enabled,glide:enabled});
    for(let i=0;i<25;i++)R.step(s,{},.1);
    const events=[];
    for(let i=0;i<5;i++)events.push(...R.step(s,{hop:true,dash:true},.1).map(e=>e.type));
    assert.equal(events.filter(e=>e==='rush').length,1);
    assert.equal(events.filter(e=>e==='jump').length,enabled?2:1);
    assert.equal(s.cool<2,enabled);
  }
});

test('兼容旧存档，三种记录各自保留最佳值，重复结算不重复给爪印',()=>{
  const progress={spent:2,limit:2,river:{best:[1,-7,'3']}};
  const data=R.progressData(progress);
  assert.deepEqual(Array.from(data.best),[1,0,0]);
  const s=R.create(1);
  assert.equal(R.record(s,data),undefined);
  race(s,20);
  const first=R.record(s,data);
  assert.equal(first.first,true);
  assert.equal(first.paws,3);
  assert.equal(R.record(s,data),undefined);
  const best=JSON.stringify(data);
  const idle=R.create(1);race(idle,20,a=>a.armed?{}:{x:-.68});
  const again=R.record(idle,data);
  assert.equal(again.paws,0);
  assert.equal(again.first,false);
  assert.equal(JSON.stringify(data),best);
  assert.equal(progress.spent,2);
});

test('真实小猫、荷叶、三条河岸、跳台和飞溅动画的矩阵有效',()=>{
  const ctx=createContext({progress:{style:'milk',hat:'bow'},equippedOutfit:()=> 'bag'});
  for(const file of ['vendor/three.min','cat3d'])load(file).runInContext(ctx);
  river.runInContext(ctx);
  for(let level=0;level<3;level++){
    const world=new ctx.THREE.Scene(),camera=new ctx.THREE.PerspectiveCamera(46,1.6,.1,92);
    const s=R.create(level),art=ctx.riverArt(world,s,false);
    for(let i=0;i<650&&!s.done;i++){
      const events=R.step(s,steer(s),.1);
      for(const e of events)art.feedback(e,s.t);
      if(!s.flight&&i%43&&events.every(e=>e.type!=='splash'))continue;
      art.update(s.t,.1,camera,level===2,0);
      world.updateMatrixWorld(true);
      world.traverseVisible(o=>{
        assert.ok(o.matrixWorld.elements.every(Number.isFinite));
        if(o.isInstancedMesh)assert.ok(o.instanceMatrix.array.every(Number.isFinite));
      });
      assert.ok(camera.matrixWorld.elements.every(Number.isFinite));
    }
    assert.ok(s.done);
  }
});

test('界面实际驱动选路、暂停、恢复、过关和返回，不占用钓鱼次数',()=>{
  const nodes=new Map(),rewards=[],guideIds=[];
  let stamp=1000,frame,run,input;
  const node=id=>{
    if(!nodes.has(id))nodes.set(id,{style:{},classList:{toggle(){}}});
    return nodes.get(id);
  };
  const ctx=createContext({
    progress:{style:'ginger',spent:1,limit:1},document:{hidden:false},sheet:{hidden:true},reduce:false,
    $:node,scene:{dataset:{},querySelector:node,prepend(){}},swap(){ctx.finishIsland?.()},
    gameRenderer:()=>({domElement:{},render(){}}),clearStage(){},
    requestAnimationFrame(fn){frame=fn;return 1},cancelAnimationFrame(){frame=null},
    performance:{now:()=>stamp},save(){},guide:id=>guideIds.push(id),talk(){},sound:{play(){}},
    bindIslandControls(i){input=i;return ()=>{input=null}},
    petEvent:(name,p)=>rewards.push([name,p.level,p.stars,p.first]),
    button:(a,t)=>t,back:()=>'',icon:()=>'',burst(){}
  });
  for(const file of ['vendor/three.min','cat3d'])load(file).runInContext(ctx);
  river.runInContext(ctx);
  const rules=new Script('riverCourse').runInContext(ctx);
  const make=rules.create;rules.create=(...args)=>run=make(...args);
  assert.equal(ctx.openRiver(),true);
  assert.equal(ctx.riverAction('escape'),false);
  ctx.riverAction('river-level-1');
  assert.equal(ctx.scene.dataset.riverView,'lobby');
  ctx.riverAction('river-level-0');
  assert.deepEqual(guideIds,['riverPick','river0']);
  for(let i=0;i<80;i++)frame(stamp+=50);
  assert.equal(run.d,0);
  assert.match(node('river-text').textContent,/推一下摇杆/);
  assert.deepEqual(rewards,[]);
  input.up=true;frame(stamp+=50);input.up=false;
  const at=run.d;
  assert.ok(at>0);
  ctx.riverAction('river-pause');
  for(let i=0;i<45;i++)frame(stamp+=50);
  assert.equal(run.d,at);
  ctx.riverAction('river-resume');
  for(let i=0;i<1200&&!run.done;i++){
    Object.assign(input,steer(run));
    frame(stamp+=50);
  }
  for(let i=0;i<23;i++)frame(stamp+=50);
  assert.deepEqual(rewards,[['river',0,3,true]]);
  assert.equal(ctx.progress.spent,1);
  assert.equal(ctx.scene.dataset.riverView,'finish');
  assert.doesNotMatch(node('.river-result').innerHTML,/下一颗星/);
  ctx.riverAction('river-level-1');
  assert.equal(run.road.level,1);
  input.right=true;frame(stamp+=50);input.right=false;
  for(let i=0;i<1200&&!run.done;i++)frame(stamp+=50);
  assert.equal(ctx.scene.dataset.riverView,'finish');
  assert.match(node('.river-result').innerHTML,/下一颗星 · 多捡/);
  assert.deepEqual(rewards[1],['river',1,1,true]);
  assert.equal(ctx.riverAction('escape'),true);
  assert.equal(ctx.scene.dataset.riverView,'lobby');
  ctx.finishIsland();assert.equal(frame,null);
  assert.equal(ctx.riverAction,null);
});
