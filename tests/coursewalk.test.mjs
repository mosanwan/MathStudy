import test from 'node:test';
import assert from 'node:assert/strict';
import {createContext,Script} from 'node:vm';
import {readFileSync} from 'node:fs';

const read=name=>new Script(readFileSync(new URL('../prototype/'+name+'.js',import.meta.url),'utf8'),{filename:name+'.js'});
const base=['art','book','trailschool','coursewalk'].map(read);
function random(seed){
  let n=Math.imul(seed,0x9e3779b9);
  return ()=>((n=Math.imul(n,1664525)+1013904223>>>0)/2**32);
}
const vm=createContext({Math:Object.assign(Object.create(Math),{random:random(332)})});
for(const src of base)src.runInContext(vm);
const {C,Q,B,draw}=new Script('({C:courseWalk,Q:trailCards,B:courseBook,draw:trailModel})').runInContext(vm);
// 前三关的分类和余数由芦苇滩、渡船承担。这里走手册里的普通花环关卡。
const lessons=['sort','mul','div','table','remain','autumn','spring'].flatMap(id=>
  Array.from(B.unit(id).rows,(_,i)=>[id,i]).filter(([,i])=>!B.source(id,i)));
const numbers=s=>(s.match(/\d+/g)||[]).map(Number);
const sum=a=>a.reduce((x,y)=>x+y,0);

// 按孩子能看见的题干和图示独立求解，不读取正确选项或提示。
function solve(text,model){
  const t=text.replace(/\s/g,''),[a,b,c]=numbers(t),m=numbers(model),[x,y,z]=m;
  if(model.startsWith('table:')){
    const rows=model.slice(6).split(',').map(row=>row.split(' '));
    const data=Object.fromEntries(rows.map(([kind,n])=>[kind,Number(n)]));
    assert.equal(Object.keys(data).length,3);
    if(t.includes('哪一类最多'))return rows.find(([k])=>data[k]===Math.max(...m))[0];
    if(t.includes('红莓比小鱼'))return data.红莓-data.小鱼;
    if(t.includes('合起来'))return sum(m);
    if(t.includes('每种拿走'))return a*rows.length;
    if(t.includes('小鱼一共'))return data.小鱼干+data.小鲜鱼;
    if(t.includes('哪种鱼多'))return data.小鱼干>data.小鲜鱼?'小鱼干':data.小鲜鱼>data.小鱼干?'小鲜鱼':'一样多';
  }
  if(model.startsWith('dots:')){
    assert.equal((draw(model).match(/<b>/g)||[]).length,x);
    assert.equal((draw(model).match(/<i>/g)||[]).length,x*y);
    if(t.startsWith('一共有几个')){assert.equal(a,y);return x}
    assert.deepEqual([a,b],[x,y]);
    return x*y;
  }
  if(model.startsWith('lights:')){
    const sequence=model.slice(7).split(/\s+/);
    assert.deepEqual(sequence.slice(0,3),sequence.slice(3,6));
    assert.equal(new Set(sequence.slice(0,3)).size,3);
    return sequence[(a-1)%3]+'灯';
  }
  if(model.startsWith('col:')){
    assert.equal(z,Math.floor(x/y));
    assert.ok(x%y>0);
    if(model.endsWith(',□,?')){assert.equal(a,z);return y*z}
    assert.equal(m[3],y*z);
    return x%y;
  }
  if(model.includes('＋')&&!model.includes('□')){
    assert.ok(m.every(n=>n===x));
    if(t.includes('串加法'))return m.length+'×'+x;
    assert.deepEqual([a,b],[x,m.length]);
    return sum(m);
  }
  if(t.includes('乘法的积'))return x*y;
  if(t.startsWith('□×'))return b/a;
  if(t.includes('×')&&t.includes('＋'))return a*b+c;
  if(t.includes('÷'))return a/b;
  if(t.includes('块猫爪饼'))return a*x;
  if(t.includes('卖出'))return x*y-a;
  if(t.startsWith('把')&&t.includes('平均分'))return Array(b).fill(a/b).join('·');
  if(t.includes('平均')||t.includes('每袋'))return a/b;
  if(t.includes('被除数'))return x;
  if(t.includes('是除数'))return y;
  if(t.includes('选哪道算式'))return x+'÷'+y;
  if(model.includes('×')&&model.includes('=')&&(t.includes('得')||model.includes('得'))){
    const target=Number((t+model).match(/得\s*(\d+)/)?.[1]);
    assert.equal(x*y,z);
    return z+'÷'+z/target;
  }
  if(t.includes('条船共挂'))return a*y;
  if(t.includes('今晚一共'))return x*y+z*m[3];
  if(t.includes('装满'))return Math.floor(a/b);
  if(t.includes('余数最大'))return a-1;
  if(t.includes('至少准备'))return Math.ceil(a/y);
  if(t.includes('舞台的宽'))return '米';
  if(t.includes('彩带'))return a*100-b;
  if(t.includes('往东'))return '西';
  if(t.includes('端点'))return (model.match(/●/g)||[]).length;
  if(t.includes('省钱'))return x*y>z?'买整包':x*y<z?'散买':'一样贵';
  if(t.includes('时')&&t.includes('出发')){
    assert.match(model,/半小时/);
    const minutes=a*60+b+30;
    return Math.floor(minutes/60)+':'+String(minutes%60).padStart(2,'0');
  }
  if(t.includes('一共几秒'))return a*60+b;
  if(t.includes('灯塔'))return x*1000+y;
  if(t.includes('整千数'))return Math.round(a/1000)*1000;
  if(t.includes('仓库'))return x-y+(z||0);
  if(t.includes('加数'))return y-x;
  if(t.includes('被减数'))return y+x;
  if(t.includes('减数'))return x-y;
  if(t.includes('红莓有'))return x*y;
  if(t.includes('莓果合起'))return x*y+x;
  if(t.includes('红莓比蓝莓'))return x*y-x;
  assert.fail('未校验题干 '+text+' / '+model);
}

function checkCard(q){
  const {text,model,choices,correct,tip}=q;
  const detail=text+' / '+model+' / '+choices;
  assert.ok(text&&model&&tip,detail);
  assert.doesNotMatch(detail+draw(model)+tip,/undefined|NaN|null|Infinity/);
  assert.equal(choices.length,3,detail);
  assert.equal(new Set(choices).size,3,detail);
  assert.ok(choices.every(p=>typeof p==='string'&&p.trim().length>0),detail);
  const answer=String(solve(text,model));
  assert.ok(Number.isInteger(correct)&&correct>=0&&correct<3,detail);
  assert.equal(choices[correct],answer,detail);
  if(/^\d+[×÷]\d+$/.test(answer)){
    // 例如 4÷2 与 4−2 字符串不同，却都等于 2。单凭去重不能排除这种干扰项。
    const value=expr=>{
      const [,a,op,b]=expr.match(/^(\d+)([×÷＋−])(\d+)$/);
      return {'×':a*b,'÷':a/b,'＋':Number(a)+Number(b),'−':a-b}[op];
    };
    assert.equal(choices.filter(p=>value(p)===value(answer)).length,1,detail);
  }
  if(answer.includes('·')){
    const [items,cats]=numbers(text);
    assert.equal(choices.filter(p=>{
      const shares=numbers(p);
      return shares.length===cats&&sum(shares)===items&&new Set(shares).size===1;
    }).length,1,detail);
  }
  if(tip.includes('口诀')){
    const digits='零一二三四五六七八九';
    const [p,q]=numbers(text),other=/□/.test(text)||text.includes('÷')||text.includes('平均')?Number(answer):q;
    const first=text.includes('÷')||text.includes('平均')?q:p;
    const n=first*other;
    const result=n<10?'得'+digits[n]:(n<=19&&n>10?'':digits[Math.floor(n/10)])+'十'+(n%10?digits[n%10]:'');
    assert.ok(tip.includes(digits[Math.min(first,other)]+digits[Math.max(first,other)]+result),detail+' / '+tip);
  }
}

test('手册 20 关的数模、口诀、图示与唯一正确选项逐题核算，极端随机数和重玩都有解',()=>{
  assert.equal(lessons.length,20);
  for(const [id,i] of lessons){
    const variants=new Set(),indices=new Set();
    for(const rng of [()=>0,()=>1-Number.EPSILON,...Array.from({length:64},(_,n)=>random(n))]){
      const cards=Q.pack(id,i,rng);
      assert.ok(cards.length>=3,id+i);
      variants.add(cards.map(c=>c.text+c.model).join('|'));
      for(const card of cards){checkCard(card);indices.add(card.correct)}
    }
    assert.ok(variants.size>1,id+i);
    assert.equal(indices.size,3,id+i);
  }
});

const still={x:0,z:0},forward={x:0,z:-1};
function aim(s,k){
  const [x,z]=s.stops[k],distance=Math.hypot(x-s.x,z-s.z);
  assert.ok(distance>0);
  return {x:(x-s.x)/distance,z:(z-s.z)/distance};
}
function walk(s,k,dt=.04){
  assert.equal(s.lock,0);
  C.step(s,still,dt);
  assert.ok(s.armed);
  for(let n=0;n<4/dt;n++){
    const event=C.step(s,aim(s,k),dt);
    if(s.square)assert.ok(Math.abs(s.x)>=3.06||s.z<=-1.7||s.z>=2.14);
    if(event){assert.equal(s.pick,k);return event}
  }
  assert.fail('摇杆没能到达 '+s.id+'/'+s.i+' 的 '+k+' 号花环');
}
function reset(s,dt=.04){
  const {bad,score}=s;
  assert.ok(s.lock>0&&!s.armed);
  let ready=0;
  // 从弹回到站稳都按住摇杆，必须松手才能再次作答。
  for(let n=0;n<2/dt;n++){
    const event=C.step(s,forward,dt);
    if(event){assert.equal(event.type,'ready');ready++}
  }
  assert.equal(ready,1);
  assert.equal(s.armed,false);
  assert.equal(s.pick,-1);
  assert.deepEqual([s.x,s.z,s.y],[...s.start,0]);
  assert.deepEqual([s.bad,s.score],[bad,score]);
}
test('各关以 20、30、60 帧的摇杆输入依次走进正确花环，不跳题、不重复结算',()=>{
  for(const [id,i] of lessons)for(const dt of [1/20,1/30,1/60]){
    const s=C.create(id,i);
    assert.equal(s.n,s.cards.length);
    for(let k=0;k<s.n;k++){
      const q=C.prompt(s);
      const event=walk(s,q.choices.indexOf(String(solve(q.text,q.model))),dt);
      assert.equal(s.score,k+1);
      if(k+1<s.n){assert.equal(event.type,'yes');reset(s,dt)}
      else{assert.equal(event.type,'done');assert.equal(event.stars,3)}
    }
    const finished=JSON.stringify(s);
    assert.ok(s.done);
    for(let j=0;j<40;j++)assert.equal(C.step(s,j%2?still:forward,dt),undefined);
    assert.equal(JSON.stringify(s),finished);
  }
});
test('错答只累计一次，回到同一题，星数随错误递减且最低一星',()=>{
  for(const mistakes of [1,2,5]){
    const s=C.create('remain',3),q=C.prompt(s);
    for(let i=0;i<mistakes;i++){
      const k=(q.correct+1+i%2)%3,event=walk(s,k);
      assert.equal(event.type,'miss');
      assert.equal(event.msg,q.tip);
      assert.equal(s.wrong,k);
      assert.equal(s.score,0);
      assert.equal(s.bad,i+1);
      reset(s);
      assert.equal(C.prompt(s),q);
    }
    for(let n=0;n<s.n;n++){
      const event=walk(s,C.prompt(s).correct);
      assert.equal(s.wrong,-1);
      if(n+1<s.n)reset(s);
      else assert.equal(event.stars,mistakes===1?2:1);
    }
  }
});

test('校园第一关从中心按四个方位依次抵达，选反方向会退回中心',()=>{
  const seen=new Set();
  for(let n=0;n<12;n++){
    const s=C.create('tour',0);
    seen.add(s.route.join(''));
    assert.deepEqual([...s.route].sort(),[0,1,2,3]);
    for(let i=0;i<4;i++){
      const q=C.prompt(s),d=q.text.match(/往([北东南西])走/)[1],k='北东南西'.indexOf(d);
      const [x,z]=s.stops[k];
      assert.equal(x===0?(z<0?'北':'南'):(x<0?'西':'东'),d);
      if(!i){assert.equal(walk(s,(k+2)%4).type,'miss');reset(s)}
      assert.deepEqual([s.x,s.z],[0,0]);
      const event=walk(s,k);
      if(i===3)assert.equal(event.stars,2);
      else {assert.ok(event.msg.includes(q.choices[k]));reset(s)}
    }
  }
  assert.ok(seen.size>1);
});

function direction(s,k){
  const [x,z]=s.stops[k],[px,pz]=s.stops[s.last];
  assert.notEqual(k,s.last);
  assert.ok(px===x||pz===z,'路线不能斜穿操场');
  return px===x?(z<pz?'北':'南'):(x<px?'西':'东');
}
test('校园第二关的两条环线逐步换参照点，提示方向与实际道路一致',()=>{
  const seen=new Set();
  for(let n=0;n<20;n++){
    const s=C.create('tour',1);
    const route=s.route[0]===1?[1,2,3,0]:[3,2,1,0];
    assert.deepEqual([...s.route],route);
    seen.add(route[0]);
    for(const k of route){
      const q=C.prompt(s);
      assert.ok(q.text.includes(q.choices[s.last]+'往'+direction(s,k)+'走'));
      const event=walk(s,k);
      if(k){assert.equal(s.last,k);reset(s)}
      else assert.equal(event.stars,3);
    }
  }
  assert.deepEqual([...seen].sort(),[1,3]);
});
test('校园第三关任选一条去程，不能退回校门凑数，返程只认原路',()=>{
  for(const first of [1,3]){
    const s=C.create('tour',2);
    assert.equal(C.prompt(s).correct,undefined);
    assert.equal(walk(s,first).type,'yes');reset(s);
    assert.equal(walk(s,0).type,'miss');reset(s);
    assert.equal(s.last,first);
    assert.deepEqual([...s.route],[first]);
    assert.equal(walk(s,2).type,'yes');reset(s);
    assert.deepEqual([...s.route],[first,2,first,0]);
    assert.equal(walk(s,4-first).type,'miss');reset(s);
    assert.equal(s.score,2);
    for(const k of [first,0]){
      const q=C.prompt(s);
      assert.ok(q.model.includes('校门 → '+q.choices[first]+' → 教学楼'));
      assert.ok(q.text.includes('往'+direction(s,k)+'走'));
      const event=walk(s,k);
      if(k)reset(s);
      else assert.equal(event.stars,1);
    }
  }
});
test('斜跳和冲刺都不能穿过校园草坪，边界可挡住长时间移动',()=>{
  const s=C.create('tour',2);
  C.step(s,still,.04);
  for(let i=0;i<30;i++){
    assert.equal(C.step(s,{x:1,z:-1,hop:!i,dash:!i},.04),undefined);
    assert.ok(Math.abs(s.x)>=3.06||s.z<=-1.7||s.z>=2.14);
  }
  assert.equal(s.score,0);
  const edge=C.create('mul',0);
  C.step(edge,still,.04);
  for(let i=0;i<100;i++)C.step(edge,{x:1,z:1},.04);
  assert.deepEqual([edge.x,edge.z],[6.46,4.42]);
});
test('启动时摇杆未归中不自动答题，归中后微小漂移不会积累成移动',()=>{
  const s=C.create('mul',2);
  for(let i=0;i<100;i++)assert.equal(C.step(s,forward,.04),undefined);
  assert.equal(s.armed,false);
  for(let i=0;i<350;i++)assert.equal(C.step(s,{x:0,z:-.075},.04),undefined);
  assert.ok(s.armed);
  assert.deepEqual([s.x,s.z],[...s.start]);
});
test('在花环边缘起跳，上升和滞空不算答题，落回圈内才提交',()=>{
  const s=C.create('div',1);
  C.step(s,still,.04);
  for(let n=0;n<20&&s.z>.42;n++)assert.equal(C.step(s,forward,.04),undefined);
  assert.ok(s.z<=.42);
  assert.equal(C.step(s,{...forward,hop:true},.04),undefined);
  assert.ok(s.vy>0&&s.y<.42);
  for(let i=0;i<25;i++){
    const next=s.y+(s.vy-.04*17.2)*.04;
    const event=C.step(s,still,.04);
    if(event){
      assert.ok(next<=.12);
      assert.equal(s.pick,1);
      return;
    }
    assert.equal(s.score+s.bad,0);
  }
  assert.fail('落地后未触发花环');
});
test('二段跳只能续一次，冲刺有冷却，嗅觉扩大金铃拾取范围，同一题错答不能刷金铃',()=>{
  for(const enabled of [false,true]){
    const skills={glide:enabled,dash:enabled,nose:enabled},s=C.create('mul',1);
    C.step(s,still,.04);
    C.step(s,{...forward,hop:true,dash:true},.04,skills);
    assert.ok(s.sprint>0);
    assert.equal(s.cool,enabled?.7:1.52);
    assert.equal(s.extra,enabled);
    for(let i=0;i<7;i++)C.step(s,still,.04,skills);
    const vy=s.vy;
    C.step(s,{...forward,hop:true,dash:true},.04,skills);
    assert.equal(s.sprint,0);
    assert.equal(s.extra,false);
    assert.equal(s.vy>vy,enabled);
    const speed=s.vy;
    C.step(s,{...still,hop:true},.04,skills);
    assert.ok(s.vy<speed);
    const near=C.create('div',0);
    C.step(near,still,.04);
    for(let i=0;i<5;i++)C.step(near,{x:1,z:0},.04);
    for(let i=0;i<15;i++)C.step(near,{...forward,hop:!i},.04,skills);
    assert.equal(near.bonus,Number(enabled));
  }
  const s=C.create('mul',0);
  for(let n=0;n<2;n++){
    C.step(s,still,.04);
    let coins=0;
    for(let i=0;i<12;i++)if(C.step(s,{...forward,hop:!i},.04)?.type==='coin')coins++;
    assert.equal(coins,n?0:1);
    for(let i=0;i<16;i++)C.step(s,still,.04);
    const k=C.prompt(s).correct;
    assert.equal(walk(s,n?k:(k+1)%3).type,n?'yes':'miss');
    reset(s);
    assert.equal(s.bonus,1);
    assert.deepEqual([...s.got],n?[]:[1]);
  }
});

// 使用实机同一套场景、猫、触摸键盘、手册和结算。只替换 DOM、帧调度和 GPU 提交。
const engine=['vendor/three.min','cat3d','adventure'].map(read);
function mount(id,i){
  let clock=1,frame,s,renders=0,disposed=0,markup='';
  const nodes={},rewards=[],sounds=[],noop=()=>{};
  function target(){
    const handlers=[];
    return {
      addEventListener(type,fn,{signal}={}){handlers.push({type,fn,signal})},
      emit(type,e={}){for(const h of handlers)if(h.type===type&&!h.signal?.aborted)h.fn(e)}
    };
  }
  const keys=target();
  const el=name=>nodes[name]??={style:{},firstElementChild:{style:{}},classList:{toggle:noop},
    getBoundingClientRect:()=>({left:0,top:0,width:200,height:200}),setPointerCapture:noop};
  const ctx=createContext({
    Math:Object.assign(Object.create(Math),{random:random(5)}),
    console,AbortController,addEventListener:keys.addEventListener,performance:{now:()=>clock},
    requestAnimationFrame(fn){frame=fn;return 1},cancelAnimationFrame:noop,
    document:{...target(),getElementById:el,hidden:false},sheet:{hidden:true},systemActive:true,
    scene:{prepend:noop,querySelectorAll:()=>s.stops.map((_,index)=>el('gate'+index))},
    progress:{style:'peach',hat:'bow'},reduce:false,mode:'book',
    save:noop,guide:noop,talk:noop,sound:{play:key=>sounds.push(key)},burst:noop,button:()=>'',back:()=>'',companion:()=>'',
    petEvent:(name,info)=>rewards.push([name,{...info}]),
    swap(mode,html){ctx.finishIsland?.();ctx.mode=mode;markup=html}
  });
  for(const src of [...base,...engine])src.runInContext(ctx);
  const {courseWalk,courseBook}=new Script('({courseWalk,courseBook})').runInContext(ctx);
  const create=courseWalk.create;
  courseWalk.create=(...args)=>s=create(...args);
  ctx.gameRenderer=()=>({domElement:{},renderLists:{dispose:()=>disposed++},render(scene,camera){
    if(renders++%30===0){
      assert.ok(scene.isScene&&camera.isOrthographicCamera);
      scene.updateMatrixWorld(true);
      scene.traverseVisible(o=>assert.ok(o.matrixWorld.elements.every(Number.isFinite)));
    }
  }});
  courseBook.init(ctx.progress);
  ctx.startLesson(id,i);
  assert.equal(ctx.mode,'trail');
  assert.ok(markup.includes('id="stick"'));
  const stick=el('stick');
  function move(x,z){
    const point={pointerId:1,clientX:100+66*x,clientY:100+66*z};
    stick.onpointerdown(point);
    stick.onpointermove(point);
  }
  const tick=(ms=40)=>frame(clock+=ms);
  return {ctx,s,el,keys,move,tick,sounds,rewards,release:()=>stick.onpointerup({pointerId:1}),
    press:key=>el(key).onpointerdown({preventDefault:noop}),renders:()=>renders,disposed:()=>disposed};
}

test('触摸跳跃与冲刺在系统、页面、弹窗三种暂停下均不缓存，退出能回收场景',()=>{
  const {ctx,s,keys,move,tick,press,release,renders,disposed,rewards}=mount('tour',1);
  for(const [obj,key,paused] of [[ctx,'systemActive',false],[ctx.document,'hidden',true],[ctx.sheet,'hidden',false]]){
    const before=JSON.stringify(s),count=renders();
    obj[key]=paused;
    move(1,0);press('hop');press('dash');
    tick(40);tick(5000);
    assert.equal(JSON.stringify(s),before);
    assert.equal(renders(),count);
    obj[key]=!paused;
    const time=s.t;
    tick(5000);
    assert.equal(s.y,0);
    assert.equal(s.cool,0);
    assert.ok(s.t-time>0&&s.t-time<=.050001);
    release();tick();
  }
  keys.emit('keydown',{code:'ArrowUp'});
  press('hop');press('dash');tick();
  assert.ok(s.y>0&&s.sprint>0);
  ctx.document.emit('visibilitychange');
  const z=s.z;
  tick();
  assert.equal(s.z,z);
  assert.ok(ctx.bookAction('escape'));
  const before=JSON.stringify(s);
  assert.equal(ctx.mode,'book');
  tick();
  assert.equal(JSON.stringify(s),before);
  assert.equal(disposed(),1);
  assert.equal(ctx.finishIsland,null);
  assert.equal(rewards.length,0);
});

test('从手册进场，触控跳起收铃，错答重试，三星上限扣一星，只结算一次',()=>{
  const {ctx,s,el,move,press,tick,release,sounds,rewards,disposed}=mount('remain',3);
  assert.ok(el('cw-card').innerHTML.includes(C.prompt(s).text));
  move(0,-1);press('hop');
  for(let i=0;i<11;i++)tick();
  release();
  for(let i=0;i<12;i++)tick();
  assert.equal(s.bonus,1);
  assert.match(el('cw-bonus').textContent,/1/);
  for(let attempt=0;attempt<=s.n;attempt++){
    const q=C.prompt(s),k=attempt?q.correct:(q.correct+1)%3;
    assert.equal(el('gate'+k).textContent,q.choices[k]);
    assert.equal(el('cw-count').textContent,(s.score+1)+' / '+s.n);
    for(let j=0;j<65&&!s.lock&&!s.done;j++){
      const {x,z}=aim(s,k);
      move(x,z);tick();
    }
    release();
    if(!attempt){
      assert.equal(s.bad,1);
      assert.equal(el('cw-hint').textContent,q.tip);
      const before=JSON.stringify(s);
      ctx.systemActive=false;tick(5000);
      assert.equal(JSON.stringify(s),before);
      ctx.systemActive=true;
    }
    for(let j=0;j<28;j++)tick();
  }
  assert.ok(s.done&&sounds.includes('drop')&&sounds.includes('hint'));
  assert.equal(disposed(),1);
  assert.equal(ctx.mode,'bookWin');
  assert.equal(ctx.progress.book.best.remain[3],2);
  assert.equal(rewards.length,1);
  assert.equal(rewards[0][0],'lesson');
  assert.equal(rewards[0][1].bells,1);
});
