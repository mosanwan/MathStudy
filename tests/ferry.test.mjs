import test from 'node:test';
import assert from 'node:assert/strict';
import {createContext,Script} from 'node:vm';
import {readFileSync} from 'node:fs';

const read=name=>new Script(readFileSync(new URL('../prototype/'+name+'.js',import.meta.url),'utf8'),{filename:name+'.js'});
const load=read('ferry'),math=createContext({});
load.runInContext(math);
const F=new Script('ferryTrip').runInContext(math);

function solve(s){
  const full=s.phase==='count';
  const answers=F.options(s);
  assert.equal(answers.length,3);
  const match=answers.map(([n,r])=>full?n*s.seats+r===s.total&&r<s.seats:n===Math.ceil(s.total/s.seats));
  assert.equal(match.filter(Boolean).length,1);
  return match.indexOf(true);
}
function run(s,hz=30,{help=false,lamps=true}={}){
  const events=[];
  let questions=0;
  for(let n=0;n<hz*95&&s.phase!=='done';n++){
    if(F.asking(s)){
      assert.equal(s.phase,questions++?'trips':'count');
      assert.equal(s.done,s.full*s.seats);
      assert.equal(s.aboard,s.phase==='count'?0:s.left);
      const right=solve(s);
      if(help){
        const before=JSON.stringify(s.history);
        assert.equal(F.answer(s,(right+1)%3),false);
        assert.equal(F.step(s,{x:1},.1).length,0);
        assert.equal(JSON.stringify(s.history),before);
      }
      assert.equal(F.answer(s,right),true);
      continue;
    }
    const p=(lamps?s.lights.find(l=>!l.got):null)||F.goal(s);
    const dx=p.x-s.x,dz=p.z-s.z,k=Math.max(.1,Math.hypot(dx,dz));
    const e=F.step(s,{x:dx/k,z:dz/k,boost:n%(hz*3)===0},1/hz);
    events.push(...e);
    assert.ok(s.aboard>=0&&s.aboard<=s.seats&&s.done+s.aboard<=s.total);
    assert.ok(Math.abs(s.x)<=F.shore&&Math.abs(s.z)<=4.14);
  }
  assert.equal(s.phase,'done');
  assert.equal(questions,2);
  assert.equal(s.history.length,s.full+1);
  assert.deepEqual([...s.history],[...Array(s.full).fill(s.seats),s.left]);
  assert.equal(events.filter(key=>key==='seat').length,s.total*2);
  assert.equal(s.done,s.total);
  assert.equal(s.aboard,0);
}

test('没有推杆就原地等待，不计时扣星，不产生爪印或未完成记录',()=>{
  const p={ferry:{best:[3,4,-1],rounds:[0,1,null]}};
  const data=F.book(p),s=F.create(2);
  assert.deepEqual([...data.best],[3,0,0]);assert.deepEqual([...data.rounds],[0,1,0]);
  const old=JSON.stringify(p),x=s.x,z=s.z;
  for(let i=0;i<700;i++)F.step(s,{x:.02,z:0},.1);
  assert.equal(s.x,x);assert.equal(s.z,z);
  assert.equal(s.done,0);assert.equal(s.phase,'back');
  assert.equal(F.stars(s),0);assert.equal(F.answer(s,1),undefined);
  assert.equal(F.record(s,data),undefined);assert.equal(JSON.stringify(p),old);
});

for(const level of [0,1,2])test(F.names[level]+' 首轮及重玩变式在不同帧率都先运满船，再接走余数',()=>{
  for(const hz of [10,24,30,60])for(const round of [0,1,2,3]){
    const s=F.create(level,round);
    assert.ok(s.left>0&&s.left<s.seats);
    run(s,hz);
    assert.equal(F.stars(s),3);
    assert.equal(s.caught,s.trips*(level===2?3:2));
  }
});

test('纠错不丢乘客。只保存个人最高星级增量，每局结算一次',()=>{
  const data=F.book({});
  const first=F.create(2);
  run(first,30,{help:true,lamps:false});
  assert.equal(first.errors,2);
  assert.deepEqual({...F.record(first,data)},{level:2,stars:1,first:true,extra:1});
  assert.equal(F.record(first,data),undefined);
  const second=F.create(2,1);run(second,30);
  assert.deepEqual({...F.record(second,data)},{level:2,stars:3,first:false,extra:2});
  const third=F.create(2,2);run(third,30,{help:true});
  assert.deepEqual({...F.record(third,data)},{level:2,stars:2,first:false,extra:0});
  assert.equal(data.best[2],3);assert.equal(data.rounds[2],3);
});

// 走应用的 Three.js、摇杆触摸回调、导航和逐帧更新。只替换 DOM、音效及最后的 GPU 提交。
const libs=['vendor/three.min','art','cat3d','adventure'].map(read);
function mount(){
  const nodes={},events=[],rewards=[];
  const noop=()=>{};
  function emitter(){
    const queue=[];
    return {
      addEventListener(type,call,opts){queue.push({type,call,signal:opts?.signal})},
      emit(name,e){
        this['on'+name]?.(e);
        for(const {type,call,signal} of [...queue])if(name===type&&!signal?.aborted)call(e);
      }
    };
  }
  const keys=emitter();
  const el=id=>nodes[id]??={...emitter(),hidden:false,textContent:'',style:{},classList:{toggle:noop},
    attributes:{},setAttribute(name,value){this.attributes[name]=value},
    firstElementChild:{style:{}},getBoundingClientRect:()=>({left:30,top:525,width:182,height:182}),setPointerCapture:noop};
  let world,frame,clock=1,mode,markup,peakCalls=0,peakTris=0;
  const document={...emitter(),hidden:false,getElementById:el};
  const ctx=createContext({
    document,console,AbortController,addEventListener:keys.addEventListener,performance:{now:()=>clock},
    requestAnimationFrame:fn=>{frame=fn;return 1},cancelAnimationFrame:noop,
    progress:{style:'snow',hat:'gold'},equippedOutfit:()=> 'cape',
    sheet:{hidden:true},reduce:false,scene:{prepend:noop},guide:key=>events.push(key),talk:key=>events.push(key),
    sound:{play:noop},burst:noop,back:()=>'',petEvent:(name,info)=>rewards.push([name,{...info}]),
    button:(name,body)=>'<button data-act="'+name+'">'+body+'</button>',
    act(action){if(action==='home'){ctx.finishIsland?.();mode='home'}},
    swap(name,html){ctx.finishIsland?.();markup=html;mode=name}
  });
  for(const source of [...libs,load])source.runInContext(ctx);
  ctx.gameRenderer=()=>({domElement:{},renderLists:{dispose:noop},render(scene,camera){
    assert.ok(camera.isOrthographicCamera);
    if(world!==scene){
      world=scene;
      world.updateMatrixWorld(true);
    }
    let calls=0,tris=0;
    world.traverseVisible(o=>{
      if(o.isMesh){
        calls++;tris+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3*(o.count??1);
      }
    });
    peakCalls=Math.max(calls,peakCalls);peakTris=Math.max(tris,peakTris);
  }});
  const node=name=>world.getObjectByName(name);
  function tick(){clock+=40;frame(clock)}
  const move=(x,z,start=false)=>{
    const finger={pointerId:7,clientX:121+60*x,clientY:616+60*z};
    el('stick').emit(start?'pointerdown':'pointermove',finger);
  };
  const lift=()=>el('stick').emit('pointerup',{pointerId:7});
  const confirm=()=>el('hop').emit('pointerdown',{pointerId:8,preventDefault:noop});
  const key=(code,up=false)=>keys.emit(up?'keyup':'keydown',{code,key:code,preventDefault:noop});
  return {ctx,node,tick,move,lift,confirm,key,events,rewards,el,info:()=>({peakCalls,peakTris,mode,markup})};
}

test('实际 3D 渡口只用触摸摇杆接送三站，乘客全部到达，只有答题时点按钮',t=>{
  const m=mount(),{ctx,node,tick,move,events,rewards,el}=m;
  assert.ok(ctx.openFerry());
  assert.match(m.info().markup,/ferry-2/);
  for(let level=0;level<3;level++){
    const expected=F.create(level);
    assert.ok(ctx.ferryAction('ferry-'+level));
    const boat=node('lotus-ferry'),berth=node('ferry-berth'),faces=node('ferry-eyes');
    assert.equal(faces.count,expected.total);
    assert.ok(boat.isGroup&&faces.isInstancedMesh);
    let beginning=true,questions=0;
    for(let n=0;n<1800&&!rewards[level];n++){
      if(!el('fry-modal').hidden){
        assert.equal(el('fry-wheel').hidden,false);
        const action=events.at(-1);
        assert.equal(action,questions++?'ferryTrips':'ferryCount');
        const want=action==='ferryCount'?expected.full+' 船，余 '+expected.left+' 只':expected.trips+' 趟';
        const answers=[...el('fry-modal').innerHTML.matchAll(/data-act="(ferry-answer-\d)">(.*?)<\/button>/g)];
        const correct=answers.find(a=>a[2]===want);
        assert.ok(correct,want);assert.ok(ctx.ferryAction(correct[1]));beginning=true;
      }
      if(berth.visible){
        const lamp=[0,1,2].map(i=>node('ferry-lamp-'+i)).find(o=>o.visible);
        const target=(lamp||berth).position,dx=target.x-boat.position.x,dz=target.z-boat.position.z;
        const r=Math.max(.1,Math.hypot(dx,dz));
        move(dx/r,dz/r,beginning);beginning=false;
      }
      tick();
    }
    assert.equal(questions,2);
    assert.deepEqual(rewards[level],['ferry',{level,stars:3,first:true}]);
    assert.match(el('fry-lamps').textContent,/^花灯 \d+ ✓$/);
    const temp=new ctx.THREE.Matrix4();
    for(let i=0;i<faces.count;i++){
      faces.getMatrixAt(i,temp);
      assert.ok(temp.elements.every(Number.isFinite));
      assert.ok(temp.elements[12]>6.6);
    }
    for(let i=0;i<8;i++)tick();
    assert.equal(rewards.length,level+1);
    assert.ok(ctx.ferryAction('escape'));
  }
  assert.deepEqual([...ctx.progress.ferry.best],[3,3,3]);
  assert.ok(ctx.ferryAction('escape'));
  assert.equal(m.info().mode,'home');
  assert.equal(ctx.ferryAction,null);
  const {peakCalls,peakTris}=m.info();
  t.diagnostic('三站场景峰值 '+peakCalls+' 次绘制，'+peakTris+' 个三角形');
  assert.ok(peakCalls<118&&peakTris<135000);
});

test('安卓系统进入后台或页面隐藏时冻结进度，恢复后按正常帧间隔继续',()=>{
  const m=mount();
  assert.ok(m.ctx.openFerry(0));
  const boat=m.node('lotus-ferry'),before=boat.position.clone();
  m.move(-1,0,true);
  m.ctx.systemActive=false;
  for(let i=0;i<100;i++)m.tick();
  assert.ok(boat.position.equals(before));
  m.ctx.systemActive=true;m.ctx.document.hidden=true;
  for(let i=0;i<100;i++)m.tick();
  assert.ok(boat.position.equals(before));
  m.ctx.document.hidden=false;
  m.tick();
  assert.ok(boat.position.x<before.x&&boat.position.x>before.x-.25);
  assert.equal(m.rewards.length,0);
  m.ctx.finishIsland();
});

function steerToPanel(m){
  const boat=m.node('lotus-ferry'),berth=m.node('ferry-berth');
  let touch=true;
  for(let i=0;i<1600&&m.el('fry-modal').hidden;i++){
    if(berth.visible){
      const target=([0,1,2].map(k=>m.node('ferry-lamp-'+k)).find(l=>l.visible)||berth).position;
      const dx=target.x-boat.position.x,dz=target.z-boat.position.z,r=Math.max(.1,Math.hypot(dx,dz));
      m.move(dx/r,dz/r,touch);touch=false;
    }
    m.tick();
  }
  assert.equal(m.el('fry-modal').hidden,false);
}
function highlighted(m){
  return [0,1,2].filter(i=>m.el('fry-lane-'+i).attributes['aria-pressed']==='true');
}

test('三站全程用左摇杆与右动作键通关，题目出现时必须松手再选，不继承航向',()=>{
  const m=mount();
  for(const level of [0,1,2]){
    assert.ok(m.ctx.openFerry(level));
    const problem=F.create(level);
    for(const phase of ['count','trips']){
      steerToPanel(m);
      assert.equal(m.el('hop').textContent,'确认');
      assert.equal(m.el('hop').disabled,true);
      m.move(1,0);m.tick();m.confirm();
      assert.deepEqual(highlighted(m),[]);
      assert.equal(m.el('fry-modal').hidden,false);
      m.lift();m.tick();m.move(.08,-.012,true);m.tick();
      assert.deepEqual(highlighted(m),[]);
      for(const [i,x,z] of [[0,-1,0],[1,0,-1],[2,1,0]]){
        m.move(x,z);m.tick();
        assert.deepEqual(highlighted(m),[i]);
      }
      const k=solve({...problem,phase});
      m.move(k-1,k===1?-1:0);m.tick();m.lift();m.tick();
      assert.deepEqual(highlighted(m),[k]);
      assert.equal(m.el('hop').disabled,false);
      m.confirm();
      assert.equal(m.el('fry-modal').hidden,true);
    }
    steerToPanel(m);
    assert.deepEqual(m.rewards[level],['ferry',{level,stars:3,first:true}]);
  }
  m.ctx.finishIsland();
});

test('键盘可用方向键、空格和回车。后台与答错后清空旧选择，返回不提交成绩',()=>{
  const m=mount();
  assert.ok(m.ctx.openFerry(0));
  steerToPanel(m);m.lift();m.tick();
  const k=solve({...F.create(0),phase:'count'});
  const arrow=['ArrowLeft','ArrowUp','ArrowRight'][k];
  m.key(arrow);m.tick();m.key(arrow,true);
  assert.deepEqual(highlighted(m),[k]);
  m.ctx.systemActive=false;m.tick();m.key('Enter');m.ctx.systemActive=true;m.tick();
  assert.deepEqual(highlighted(m),[]);
  assert.equal(m.el('fry-modal').hidden,false);
  m.key('ArrowLeft');m.tick();m.key('Space');
  assert.ok(m.events.includes('ferryHint'));
  assert.equal(m.el('hop').disabled,true);
  m.key('ArrowLeft',true);m.tick();
  m.key(arrow);m.tick();m.key(arrow,true);m.key('Enter');
  assert.equal(m.el('fry-modal').hidden,true);
  steerToPanel(m);m.lift();m.tick();
  assert.ok(m.ctx.ferryAction('escape'));
  assert.match(m.info().markup,/ferry-2/);
  m.key('Enter');m.key('Space');
  assert.equal(m.rewards.length,0);
  assert.ok(m.ctx.ferryAction('escape'));
  assert.equal(m.info().mode,'home');
});
