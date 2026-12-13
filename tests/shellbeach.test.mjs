import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createContext, Script} from 'node:vm';

const load=name=>new Script(readFileSync(new URL('../prototype/'+name+'.js',import.meta.url),'utf8'),{filename:name+'.js'});
const script=load('shellbeach'),vm=createContext({});
script.runInContext(vm);
const C=new Script('beachCourse').runInContext(vm);

function steer(s,p){
  const l=C.range(s,p)||1;
  return {x:(p.x-s.x)/l,z:(p.z-s.z)/l};
}
function choose(s,wrong=false){
  if(s.level!==2&&!s.hold){
    const items=s.shells.filter(p=>p.box===null);
    return steer(s,items.sort((a,b)=>C.range(s,a)-C.range(s,b))[0]);
  }
  const side=s.level===2?Number(C.contents(s,1).length>C.contents(s,0).length):
    Number(C.feature(s.hold,s.rule)!==C.category(s,0));
  return steer(s,s.boxes[side^Number(wrong)]);
}
function check(s){
  assert.ok(Number.isFinite(s.y)&&s.y>=0&&Math.abs(s.x)<=7.57&&Math.abs(s.z)<=4.46);
  if(s.level===2)return;
  const free=s.shells.filter(a=>a.box===null&&a!==s.hold);
  const inBoxes=s.shells.filter(a=>a.box!==null);
  assert.equal(inBoxes.length,s.delivered);
  assert.equal(free.length+inBoxes.length+Number(!!s.hold),7);
  for(const item of inBoxes)assert.equal(C.feature(item,s.rule),C.category(s,item.box));
}
function play(s,hz=20,aim=choose){
  const events=[];
  for(let i=0;!s.done&&i<hz*40;i++){
    events.push(...C.step(s,aim(s),1/hz).map(e=>e.type));
    check(s);
  }
  assert.equal(s.done,true);
  assert.equal(events.filter(e=>e==='finish').length,1);
  assert.equal(C.step(s,{x:1,hop:true},.1).length,0);
  return events;
}

test('三段使用同一篮七枚，每一种形状都有两种花纹，图上每枚只出现一次',()=>{
  const sets=new Set();
  for(let set=0;set<12;set++){
    const basket=C.basket(set);
    sets.add(JSON.stringify(basket));
    assert.equal(new Set(basket.map(p=>p.form*2+p.print)).size,4);
    for(const level of [0,1,2]){
      const s=C.create(level,set,level);
      const sorted=s.shells.map(({id,form,print,color})=>({id,form,print,color}));
      assert.equal(JSON.stringify(sorted),JSON.stringify(basket));
      for(const [left,right] of s.groups){
        assert.notEqual(left.length,right.length);
        assert.ok(Math.min(left.length,right.length)>=2);
        assert.deepEqual([...left,...right].map(p=>p.id).sort(),[0,1,2,3,4,5,6]);
      }
    }
    const dots=vm.beachIcon({form:0,print:1,color:1});
    const lines=vm.beachIcon({form:0,print:0,color:1});
    assert.notEqual(dots,lines);
  }
  assert.equal(sets.size,12);
});

for(const level of [0,1,2])test(C.names[level]+' 在 12、20、60 帧下十二种变式均可仅靠摇杆满星完成',()=>{
  for(let seed=0;seed<12;seed++)for(const hz of [12,20,60]){
    const s=C.create(level,seed,seed%3);
    const events=play(s,hz);
    assert.equal(C.rank(s),3);
    assert.equal(s.errors,0);
    if(level<2){
      assert.equal(events.filter(e=>e==='take').length,7);
      assert.equal(events.filter(e=>e==='drop').length,7);
    }else assert.deepEqual(events,['more','again','more','finish']);
  }
});

test('送错不丢贝壳，停在错误宝箱上不重复判错，原物可送对',()=>{
  for(let level=0;level<2;level++){
    const s=C.create(level);
    for(let i=0;i<120&&!s.hold;i++)C.step(s,choose(s),.05);
    const picked=s.hold;
    assert.ok(picked);
    for(let i=0;i<130&&!s.errors;i++)C.step(s,choose(s,true),.05);
    assert.equal(s.errors,1);
    for(let i=0;i<60;i++)C.step(s,{},.05);
    assert.equal(s.errors,1);
    assert.equal(s.hold,picked);
    assert.equal(picked.box,null);
    assert.equal(s.delivered,0);
    play(s);
    assert.equal(C.rank(s),2);
    assert.notEqual(picked.box,null);
  }
});

test('图表先比形状、再比花纹，两次独立判分，选错后仍能回去纠正',()=>{
  for(const mistakes of [1,2]){
    const s=C.create(2,4);
    const events=play(s,30,a=>choose(a,a.rule<mistakes&&!a.tried));
    assert.equal(events.filter(e=>e==='less').length,mistakes);
    assert.equal(events.filter(e=>e==='more').length,2);
    assert.equal(s.delivered,2);
    assert.equal(C.rank(s),3-mistakes);
  }
});

test('踩到水花跳起，站着不连跳，螃蟹只短暂停顿，冲刺和跳跃都能使用',()=>{
  const s=C.create(0);
  for(let i=0;i<15;i++)C.step(s,steer(s,C.jets[0]),.05);
  assert.ok(s.air);
  for(let i=0;i<30;i++)C.step(s,{},.05);
  assert.equal(s.air,0);
  const a=C.create(1);
  for(let i=0;i<70&&!a.bumps;i++)C.step(a,steer(a,C.crab(a.t)),.05);
  assert.equal(a.bumps,1);
  assert.ok(a.stun>0);
  for(let i=0;i<6;i++)C.step(a,{},.05);
  assert.equal(a.stun,0);
  const ev=C.step(a,{x:1,hop:true,dash:true},.05);
  assert.ok(ev.some(e=>e.type==='rush')&&ev.some(e=>e.type==='jump'));
  assert.ok(a.y>0);
});

test('第一次结算和重玩只给最佳星数的差值，第三段后才换下一篮',()=>{
  const progress={spent:2,limit:2},b=C.progressData(progress);
  for(const level of [0,1,2]){
    const s=C.create(level,b.set,b.rounds[level]);
    assert.equal(C.record(s,b),undefined);
    assert.equal(s.set,0);
    play(s,20,a=>choose(a,!a.errors));
    const result=C.record(s,b);
    assert.ok(result.first);
    assert.equal(result.paws,2);
    assert.equal(C.record(s,b),undefined);
    assert.equal(b.set,level===2?1:0);
    if(level===2)continue;
    const again=C.create(level,b.set,b.rounds[level]);
    assert.notEqual(s.shells[0].x,again.shells[0].x);
    play(again);
    const next=C.record(again,b);
    assert.equal(next.paws,1);
    assert.equal(next.first,false);
  }
  assert.equal(progress.spent,2);
});

test('实际 Three.js 场景和小猫叼放跑通三段，验证嘴部挂载、实物图、语音、领奖与返回',()=>{
  let frame,clock=1000,run,input,held=0;
  const nodes=new Map(),grants=[],guides=[];
  const node=id=>{
    if(!nodes.has(id))nodes.set(id,{style:{},classList:{toggle(){}}});
    return nodes.get(id);
  };
  const ctx=createContext({
    progress:{style:'ginger',hat:'bow',spent:1},equippedOutfit:()=> 'cape',
    reduce:false,document:{hidden:false},sheet:{hidden:true},$:node,
    scene:{dataset:{},prepend(){},querySelector:node},swap(){ctx.finishIsland?.()},
    requestAnimationFrame(fn){frame=fn;return 1},cancelAnimationFrame(){frame=null},performance:{now:()=>clock},
    gameRenderer:()=>({domElement:{},render(world,camera){
      const mouth=world.getObjectByName('mouth');
      if(mouth.children.length)held++;
      assert.equal(mouth.children.length,Number(!!run.hold));
      if(clock%500!==0)return;
      world.updateMatrixWorld(true);
      world.traverseVisible(o=>{
        assert.ok(o.matrixWorld.elements.every(Number.isFinite));
        if(o.isInstancedMesh)assert.ok(o.instanceMatrix.array.every(Number.isFinite));
      });
      assert.ok(camera.matrixWorld.elements.every(Number.isFinite));
    }}),
    bindIslandControls(keys){input=keys;return ()=>{input=null}},clearStage(){},
    save(){},back:()=>'',button:(a,t)=>t,icon:()=>'',guide:id=>guides.push(id),sound:{play(){}},talk(){},burst(){},
    petEvent:(name,p)=>grants.push([name,p.level,p.stars,p.first])
  });
  for(const file of ['vendor/three.min','cat3d'])load(file).runInContext(ctx);
  script.runInContext(ctx);
  const rules=new Script('beachCourse').runInContext(ctx),make=rules.create;
  rules.create=(...args)=>run=make(...args);
  assert.equal(ctx.openBeach(),true);
  assert.equal(ctx.beachAction('escape'),false);
  ctx.beachAction('beach-play-1');
  assert.equal(ctx.scene.dataset.beachView,'select');
  for(let level=0;level<3;level++){
    ctx.reduce=level===1;
    ctx.beachAction('beach-play-'+level);
    assert.equal(run.level,level);
    for(let i=0;i<800&&!run.done;i++){
      if(level===2){
        const ids=[...node('beach-board').innerHTML.matchAll(/data-shell="(\d)"/g)].map(m=>Number(m[1])).sort();
        assert.deepEqual(ids,[0,1,2,3,4,5,6]);
      }
      Object.assign(input,choose(run));frame(clock+=50);
    }
    assert.ok(run.done);
    for(let i=0;i<18;i++)frame(clock+=50);
    assert.equal(ctx.scene.dataset.beachView,'finish');
  }
  assert.ok(held>0);
  assert.deepEqual(grants,[['beach',0,3,true],['beach',1,3,true],['beach',2,3,true]]);
  assert.deepEqual(guides,['beachPick','beach0','beach1','beach2']);
  assert.equal(ctx.progress.spent,1);
  assert.equal(ctx.beachAction('escape'),true);
  assert.equal(ctx.scene.dataset.beachView,'select');
  ctx.finishIsland();
  assert.equal(frame,null);
  assert.equal(ctx.beachAction,null);
});
