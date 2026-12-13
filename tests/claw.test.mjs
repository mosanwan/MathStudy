import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Script,createContext} from 'node:vm';

const source=['art','chants','trailschool','facts','claw'].map(name=>
  new Script(readFileSync(new URL('../prototype/'+name+'.js',import.meta.url),'utf8'),{filename:name+'.js'}));
function load(env={}){
  const ctx=createContext(env);
  for(const src of source)src.runInContext(ctx);
  const {C,F}=new Script('({C:clawGame,F:factLog})').runInContext(ctx);
  return {ctx,C,F};
}
const {C,F}=load();
function profile(claw){
  const p={claw};F.init(p);C.init(p);return p;
}
function random(seed){
  let n=seed;
  return ()=>((n=Math.imul(n,1664525)+1013904223>>>0)/2**32);
}
const idle={x:0,z:0};
function drive(s,k,dt=.04){
  assert.equal(s.stage,'aim');
  for(let frame=0;frame<3/dt;frame++){
    const aim=C.where(s,k),dx=aim.x-s.pos.x,dz=aim.z-s.pos.z;
    const dist=Math.hypot(dx,dz);
    if(dist<.48){assert.equal(C.target(s),k);return}
    C.step(s,dt,{x:dx/dist,z:dz/dist});
  }
  assert.fail('摇杆未能到达玩偶 '+k);
}
function wait(s,dt=.04){
  const fixed={...s.pos};
  for(let frame=0;frame<2/dt;frame++){
    const e=C.step(s,dt,{x:1,z:1});
    if(e)return e;
    assert.deepEqual({...s.pos},fixed,'抓取中摇杆不能改变目标');
  }
  assert.fail('没有等到状态变化 '+s.stage);
}
function grab(s,k,dt=.04){
  if(k>=0)drive(s,k,dt);
  assert.equal(C.start(s),'down');
  assert.equal(s.grab,k);
  const lock={...s.lock};
  assert.equal(C.start(s),'');
  assert.equal(C.hint(s),undefined);
  const e=wait(s,dt);
  assert.deepEqual({...s.lock},lock);
  return e;
}
test('45 句的乘除模式均支持指定首题，四道题各不相同，每题六个答案只有一个正确',()=>{
  const p=profile();
  assert.equal(F.ids.length,45);
  for(const id of F.ids)for(const type of ['mul','div']){
    const orientations=new Set();
    for(const rng of [()=>0,()=>.99999999,random(+id),random(73*id)]){
      const s=C.create(p,type,id,rng);
      assert.equal(s.jobs[0].id,id);
      assert.equal(s.jobs.length,4);
      assert.equal(new Set(s.jobs.map(q=>q.id)).size,4);
      assert.equal(new Set(s.jobs.map(q=>q.goal)).size,4);
      for(const [i,q] of s.jobs.entries()){
        const [x,y]=q.ask.match(/\d+/g).map(Number);
        const answer=type==='mul'?x*y:x/y;
        const digits=[type==='mul'?x:answer,y].sort((a,b)=>a-b).join('');
        assert.equal(q.id,digits);
        assert.equal(q.ask.includes('÷'),type==='div');
        assert.equal(q.answer,answer);
        assert.equal(q.options.length,6);
        assert.equal(new Set(q.options).size,6);
        assert.ok(q.options.every(n=>Number.isInteger(n)&&n>=1&&n<=(type==='mul'?81:9)));
        assert.equal(q.options.indexOf(answer),q.goal);
        if(!i)orientations.add(y);
      }
    }
    assert.equal(orientations.size,id[0]===id[1]?1:2);
  }
});

test('四种模式逐帧摇杆抓取，记顺序须先确认，抬爪前已发奖，结束后停止',()=>{
  assert.deepEqual([...C.kinds],['order','memory','mul','div']);
  for(const [index,kind] of C.kinds.entries())for(const dt of [.05,.04,1/60]){
    const p=profile(),s=C.create(p,kind,'',random(index+6));
    assert.deepEqual([...s.toys].sort(),[0,1,2,3,4,5]);
    assert.equal(s.jobs.length,index<2?3:4);
    if(kind==='memory'){
      const frozen=JSON.stringify(s);
      C.step(s,dt,{x:1,z:1});
      assert.equal(C.hint(s),undefined);
      assert.equal(JSON.stringify(s),frozen);
      assert.equal(C.start(s),'begin');
    }
    assert.equal(C.reward(p,s),undefined);
    for(const [i,q] of s.jobs.entries()){
      const expected=s.toys[q.goal];
      if(!s.math)assert.equal(q.ask,C.names[expected]);
      const event=grab(s,q.goal,dt);
      assert.equal(event.kind,'catch');
      assert.equal(event.fact,s.math?q.id:null);
      assert.equal(event.ok,true);
      assert.equal(s.stage,'lift');
      assert.deepEqual({...C.reward(p,s)},{added:true,id:expected});
      assert.equal(C.reward(p,s),undefined);
      assert.equal(p.claw.toys.length,i+1);
      assert.equal(p.claw.onShelf,s.toys[s.jobs[0].goal]);
      const last=i===s.jobs.length-1;
      assert.equal(p.claw.best[index],last?3:0);
      assert.equal(s.won,last);
      assert.equal(wait(s,dt).kind,last?'end':'next');
    }
    assert.equal(s.done,true);
    assert.equal(s.stars,3);
    assert.deepEqual([...s.caught],[...s.unlocked]);
    const end=JSON.stringify(s);
    C.step(s,dt,idle);C.start(s);C.hint(s);C.reward(p,s);
    assert.equal(JSON.stringify(s),end);
  }
});

test('抓空不扣星也不算首答，主动提示只计一次，首错后的提示和改对不刷新记录',()=>{
  const p=profile(),s=C.create(p,'mul','69',random(39));
  const [first,second,third,fourth]=s.jobs;
  for(let i=0;i<2;i++){
    assert.equal(C.target(s),-1);
    assert.deepEqual({...grab(s,-1)},{kind:'empty'});
    assert.equal(first.attempt,undefined);
    assert.equal(C.reward(p,s),undefined);
    assert.equal(wait(s).kind,'aim');
    assert.equal(s.errors+s.assists+s.index,0);
  }
  assert.equal(grab(s,first.goal).fact,'69');
  C.reward(p,s);wait(s);
  for(let i=0;i<3;i++)assert.equal(C.hint(s),'chant'+second.id);
  assert.equal(s.assists,1);
  assert.ok(s.tipTime>0);
  for(let i=0;i<100;i++)C.step(s,.04,idle);
  assert.equal(s.tipTime,0);
  assert.equal(grab(s,second.goal).fact,null);
  C.reward(p,s);wait(s);
  for(let n=1;n<=2;n++){
    const wrong=grab(s,(third.goal+n)%6);
    assert.deepEqual({...wrong},{kind:'wrong',fact:n===1?third.id:null,ok:false});
    assert.equal(C.reward(p,s),undefined);
    assert.equal(wait(s).kind,'aim');
    C.hint(s);
    assert.equal(s.assists,1);
    assert.equal(s.errors,n);
    assert.equal(s.index,2);
  }
  assert.equal(grab(s,third.goal).fact,null);
  C.reward(p,s);wait(s);
  assert.equal(grab(s,fourth.goal).fact,fourth.id);
  C.reward(p,s);wait(s);
  assert.equal(s.stars,1);
  assert.equal(p.claw.toys.length,4);
});

test('慢速只改变玩偶移动速度，记忆提示只扣一次，光标和摇杆保持在场内',()=>{
  const p=profile(),a=C.create(p,'order'),b=C.create(p,'order');
  assert.equal(C.hint(b),'slow');
  for(let i=0;i<20;i++){
    C.step(a,.04,{x:1,z:-1});
    C.step(b,.04,{x:1,z:-1});
  }
  assert.deepEqual({...a.pos},{...b.pos});
  assert.ok(b.t>0&&b.t<a.t);
  assert.equal(b.assists,0);
  C.hint(b);assert.equal(b.slow,false);
  b.cursor={x:120,z:-50};
  for(let i=0;i<100;i++)C.step(b,.04,idle);
  assert.deepEqual({...b.pos},{x:5.1,z:-3.06});
  b.cursor=null;
  for(let i=0;i<100;i++)C.step(b,.04,{x:-1,z:1});
  assert.deepEqual({...b.pos},{x:-5.1,z:3.28});
  const s=C.create(p,'memory');
  C.start(s);
  assert.equal(C.hint(s),'peek');C.hint(s);
  for(const q of s.jobs){
    assert.equal(grab(s,q.goal).fact,null);
    C.reward(p,s);wait(s);
  }
  assert.equal(s.assists,1);
  assert.equal(p.claw.best[1],2);
});

test('新玩偶优先，收藏去重，旧档清洗，已选摆件和最佳星数跨轮保留',()=>{
  const bad=profile({toys:[0,0,'1',4,8,-1,2.2],onShelf:5,best:[1,4,'2',-1]});
  assert.deepEqual(structuredClone(bad.claw),{toys:[0,4],onShelf:0,best:[1,0,0,0]});
  const p=profile();
  assert.equal(p.claw.onShelf,-1);
  for(let round=0;round<3;round++){
    const s=C.create(p,'order','',random(round));
    if(round===2){
      grab(s,(s.jobs[0].goal+1)%6);wait(s);
    }
    for(const q of s.jobs){
      grab(s,q.goal);
      assert.equal(C.reward(p,s).added,round<2);
      wait(s);
    }
    p.claw.onShelf=p.claw.toys[1];
    const snapshot=JSON.parse(JSON.stringify(p.claw));
    C.init(p);
    assert.deepEqual(structuredClone(p.claw),snapshot);
    assert.equal(p.claw.best[0],3);
    assert.equal(p.claw.toys.length,round?6:3);
    assert.equal(s.unlocked.length,round===2?0:3);
  }
  assert.deepEqual([...p.claw.toys].sort(),[0,1,2,3,4,5]);
});

// 保留实际 play/updateTask、首次作答、提示、存档和结算回调。替换场景与帧时钟。
function mount(){
  const nodes={},events=[],voices=[],noop=()=>{};
  let controls,frame,clock=1,disposed=0;
  const el=id=>nodes[id]??={classList:{toggle:noop},dataset:{},style:{}};
  const tags=Array.from({length:6},(_,i)=>Object.assign(el('tag'+i),{dataset:{act:'cl-place-'+i}}));
  const p=profile(),{ctx,C}=load({
    Math:Object.assign(Object.create(Math),{random:random(29)}),
    progress:p,mode:'facts',sheet:{hidden:true},systemActive:true,
    document:{hidden:false,getElementById:el},scene:{querySelector:el,querySelectorAll:()=>tags,prepend:noop},
    performance:{now:()=>clock},requestAnimationFrame(fn){frame=fn;return 1},cancelAnimationFrame:noop,
    gameRenderer:()=>({domElement:{},render:noop}),clearStage:()=>disposed++,
    bindIslandControls(input,grab,help){controls={input,grab,help};return noop},
    swap(mode,html){ctx.finishIsland?.();ctx.mode=mode;ctx.html=html},
    companion:()=>'',button:()=>'',back:()=>'',guide:noop,talk:key=>voices.push(key),burst:noop,
    sound:{play:noop},petEvent:(type,e)=>events.push([type,{...e}]),save(){ctx.saved=structuredClone(p)},note:noop
  });
  ctx.clawStudio=()=>({world:{},paint:noop});
  const tick=(ms=40)=>frame(clock+=ms);
  const run=new Script('clawRun');
  function play(type){
    assert.equal(ctx.playClaw(type,'79'),true);
    return run.runInContext(ctx);
  }
  function point(s,k){
    for(let j=0;j<70;j++){
      const {x,z}=C.where(s,k);
      const dx=x-s.pos.x,dz=z-s.pos.z;
      if(Math.hypot(dx,dz)<.65){
        Object.assign(controls.input,idle);
        assert.equal(C.target(s),k);
        return;
      }
      Object.assign(controls.input,{x:dx,z:dz});tick();
    }
    assert.fail('无法移动抓爪');
  }
  function until(stage){
    for(let i=0;i<60&&run.runInContext(ctx).stage!==stage;i++)tick();
    assert.equal(run.runInContext(ctx).stage,stage);
  }
  return {ctx,p,el,play,point,tick,until,events,voices,disposed:()=>disposed,grab:()=>controls.grab(),help:()=>controls.help()};
}
test('最后一题按提示后马上抓对，提示截止与结算同帧只结算一次，返回保留指定句的独立首答',()=>{
  for(const type of ['mul','div']){
    const m=mount(),s=m.play(type);
    assert.equal(s.from,'facts');
    const [first,second,third,last]=s.jobs;
    m.grab();m.until('aim');
    assert.equal(Object.keys(m.p.facts).length,0);
    m.point(s,(first.goal+1)%6);m.grab();m.until('aim');
    assert.equal(m.ctx.saved.facts[type+'79'].right,0);
    for(const job of [first,second,third,last]){
      m.point(s,job.goal);
      if(job===last){
        m.help();m.help();
        assert.equal(m.voices.at(-1),'chant'+last.id);
        assert.ok(m.el('cl-task').textContent.endsWith(String(last.answer)));
      }
      m.grab();m.until('lift');
      assert.ok(m.ctx.saved.claw.toys.includes(s.toys[job.goal]));
      if(job!==last)m.until('aim');
    }
    assert.ok(s.tipTime>1.25);
    assert.equal(m.ctx.saved.claw.best[type==='mul'?2:3],1);
    m.until('end');m.tick();
    assert.equal(m.ctx.mode,'clawWin');
    assert.match(m.ctx.html,/独立首答 2 \/ 4/);
    assert.equal(m.disposed(),1);
    assert.equal(m.events.length,1);
    assert.equal(m.ctx.saved.facts[type+first.id].tries,1);
    assert.equal(m.ctx.saved.facts[type+first.id].right,0);
    for(const job of [second,third])assert.equal(m.ctx.saved.facts[type+job.id].run,1);
    assert.equal(m.ctx.saved.facts[type+last.id],undefined);
    m.ctx.clawAction('cl-back');
    assert.equal(m.ctx.mode,'facts');
  }
});
test('暂停时不接受抓取与提示，升爪中退出仍保存玩偶，收藏架只允许已收集的玩偶',()=>{
  const m=mount(),s=m.play('order'),{ctx}=m;
  for(const [obj,key,pause] of [[ctx,'systemActive',false],[ctx.sheet,'hidden',false],[ctx.document,'hidden',true]]){
    const before=JSON.stringify(s);
    obj[key]=pause;
    m.grab();m.help();m.tick(2000);
    assert.equal(JSON.stringify(s),before);
    obj[key]=!pause;
  }
  for(const job of s.jobs.slice(0,2)){
    m.point(s,job.goal);m.grab();m.until('lift');
    if(job===s.jobs[0])m.until('aim');
  }
  ctx.clawAction('cl-lobby');
  assert.equal(ctx.mode,'clawLobby');
  assert.equal(m.disposed(),1);
  const [a,b]=s.caught,locked=s.toys.find(i=>i!==a&&i!==b);
  assert.deepEqual([...ctx.saved.claw.toys],[a,b]);
  ctx.clawAction('cl-place-'+locked);
  assert.equal(ctx.saved.claw.onShelf,a);
  ctx.clawAction('cl-place-'+b);
  assert.equal(ctx.saved.claw.onShelf,b);
  const restored=profile(structuredClone(ctx.saved.claw));
  assert.equal(restored.claw.onShelf,b);
  assert.equal(restored.claw.best[0],0);
  assert.equal(m.events.length,0);
  ctx.finishIsland();
});
