import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createContext,Script} from 'node:vm';

const files=['art','cat','garden','clockbay'].map(name=>new Script(
  readFileSync(new URL('../prototype/'+name+'.js',import.meta.url),'utf8'),{filename:name+'.js'}));
const run=(ctx,exp)=>new Script(exp).runInContext(ctx);
const rules=createContext({});
files.at(-1).runInContext(rules);
const C=run(rules,'clockbayLessons');
const noop=()=>{};

function harness(){
  const keys=new EventTarget(),doc=new EventTarget(),nodes=new Map(),winners=[],back=[],clips=[];
  let frame,ms=0;
  function node(id){
    if(nodes.has(id))return nodes.get(id);
    const el={dataset:{},classList:{add:noop,remove:noop},setAttribute(k,v){this[k]=v},
      setPointerCapture:noop,querySelector:()=>null,getBoundingClientRect:()=>({left:80,top:120,width:340,height:340})};
    nodes.set(id,el);return el;
  }
  doc.getElementById=node;
  const ctx=createContext({document:doc,AbortController,systemActive:true,mode:'book',
    addEventListener:keys.addEventListener.bind(keys),progress:{style:'ginger',hat:''},
    button:(a,t)=>'<button data-act="'+a+'">'+t+'</button>',back:noop,
    swap(mode,html){ctx.finishIsland?.();ctx.mode=mode;ctx.html=html;nodes.clear()},
    guide:id=>clips.push(id),sound:{play:noop},burst:noop,
    openBook(unit){back.push(unit);ctx.swap('book','')},
    finishLesson(...args){winners.push(args);ctx.swap('bookWin','')},
    requestAnimationFrame(fn){frame=fn;return 1},cancelAnimationFrame(){frame=null}
  });
  files.forEach(f=>f.runInContext(ctx));
  function open(level){
    const unit=level<3?'time':'times';
    assert.equal(ctx.openClockbay(unit,level%3),true);
    assert.match(ctx.html,/id="clockbay"/);assert.equal(clips.at(-1),'clockbay'+level);
    return run(ctx,'clockbaySeeds['+level+']');
  }
  function act(op){assert.equal(ctx.clockbayAction('clockbay-'+op),true,op)}
  function digits(n){for(const s of String(n))act('digit-'+s)}
  function key(code,key=code){
    keys.dispatchEvent(Object.assign(new Event('keydown',{cancelable:true}),{code,key}));
  }
  function advance(n){ms+=n;const draw=frame;frame=null;draw?.(ms)}
  function turn(ticks){
    for(let i=0;i<Math.floor(ticks/5);i++)act('move-p5');
    for(let i=0;i<ticks%5;i++)act('move-p1');
  }
  function solve(q){
    if(q.kind==='set'||q.kind==='journey')turn(q.target-q.start);
    if(q.kind==='measure')turn(q.target);
    if(q.kind==='book')for(let k=0;k<4;k++)act('event-'+k);
    if(q.kind==='cut')for(let k=q.one;k<q.total;k+=q.one)act('cut-'+k);
    if(q.kind==='plant'||q.kind==='share'){
      const grow=q.kind==='plant';
      for(let i=1;i<(grow?q.one:q.multiple);i++)act('more');
      for(let i=0;i<(grow?q.multiple:q.one);i++)act('add');
    }
    if(q.answer!==undefined)digits(q.answer);
    act('check');
    if(q.next){
      assert.match(node('cb-board').innerHTML,new RegExp(q.next.goal));
      digits(q.next.answer);act('check');
    }
  }
  return {ctx,doc,node,winners,back,act,open,key,turn,advance,digits,solve,get pending(){return !!frame}};
}

test('60 种出题种子覆盖六关，问题、实物容量和两步计算一致',()=>{
  for(let seed=0;seed<60;seed++)for(let level=0;level<6;level++)for(let r=0;r<3;r++){
    const q=C.plan(level,r,seed),m=C.fresh(q);
    assert.notEqual(C.judge(q,m),'');
    if(q.kind==='measure'){
      assert.equal(q.answer,r===0?q.target:60);
      C.turn(q,m,99);assert.equal(m.position,60);
      C.turn(q,m,-98);assert.equal(m.position,0);
    }
    if(q.kind==='journey')assert.ok(q.target-q.start<=60&&q.start<q.target);
    if(q.kind==='book'){
      assert.deepEqual([...q.order].sort(),[0,1,2,3]);
      assert.ok(q.events.every((v,i)=>!i||q.events[i-1][2]<v[2]));
    }
    if(level<3)continue;
    assert.equal(q.total,q.one*q.multiple);
    assert.ok(q.one<=6&&q.multiple<=6&&q.total<=12);
    if(level===3){
      m.cuts=Array.from({length:q.multiple-1},(_,k)=>q.one*(k+1));
      assert.ok(C.parts(q,m).every(n=>n===q.one));
    }else{
      C.adjust(q,m,(level===4?q.one:q.multiple)-1);
      for(let i=0;i<(level===4?q.multiple:q.one);i++)assert.ok(C.distribute(q,m));
      if(level===5)assert.equal(C.distribute(q,m),false);
    }
    m.answer=String(q.answer);assert.equal(C.judge(q,m),'');
    if(q.next)assert.equal(q.next.answer,r===1?q.total+q.one:q.total-q.one);
  }
});

for(let level=0;level<6;level++)test(C.names[level]+' 三轮完整通过，结算唯一且重玩换题',()=>{
  const g=harness(),seed=g.open(level);
  for(let r=0;r<3;r++){
    const q=C.plan(level,r,seed);g.solve(q);
    if(r<2){
      assert.equal(g.node('cb-check').dataset.act,'clockbay-next',g.node('cb-feedback').textContent);
      g.act('check');assert.equal(g.winners.length,0);g.act('next');
    }
  }
  assert.deepEqual(g.winners,[[level<3?'time':'times',level%3,3]]);
  assert.equal(g.ctx.clockbayAction('clockbay-check'),false);
  assert.equal(g.pending,false);
  const second=g.open(level);
  assert.notDeepEqual(C.plan(level,0,seed),C.plan(level,0,second));
  g.act('back');assert.deepEqual(g.back,[level<3?'time':'times']);
});

for(const seed of [0,1,2,3,4])test('缩放钟面从 '+(7+seed)+' 时出发，跨 12 刻度进退位，键盘步进一致',()=>{
  const g=harness();run(g.ctx,'Math.random=()=>'+(seed+.1)/60);g.open(0);
  const dial=g.node('cb-dial'),before=Number(dial['aria-valuenow']);
  const point=(i,pointerId=7)=>({pointerId,clientX:250+142*Math.sin(i*Math.PI/30),clientY:290-142*Math.cos(i*Math.PI/30)});
  dial.onpointerdown(point(0));dial.onpointermove(point(48,12));
  for(let i=1;i<=63;i++)dial.onpointermove(point(i));
  // 表盘位置按 12 小时循环，11:00 再走 63 分是 12:03，位置是 3。
  assert.equal(before,(7+seed)*60);
  assert.equal(dial['aria-valuenow'],(before+63)%720);
  if(seed===4)assert.equal(dial['aria-valuetext'],'12 时 3 分');
  dial.onpointermove(point(59));dial.onpointerup(point(59));dial.onpointermove(point(35));
  assert.equal(dial['aria-valuenow'],(before+59)%720);
  g.key('ArrowRight');assert.equal(dial['aria-valuenow'],(before+60)%720);
  if(seed===4)assert.equal(dial['aria-valuetext'],'12 时');
  assert.equal(C.read(12*60+8),'12 时 8 分');
  assert.equal(C.digital(13*60+7),'1:07');
});

test('一分钟体验可跳过，计时在后台暂停，到点不自动答题，退出后停止',()=>{
  const g=harness(),seed=g.open(1);
  g.solve(C.plan(1,0,seed));g.act('next');g.act('clap');g.advance(20);g.advance(4000);
  const value=()=>Number(g.node('cb-dial')['aria-valuenow']);
  assert.equal(value(),4);
  g.doc.hidden=true;g.doc.dispatchEvent(new Event('visibilitychange'));g.advance(100000);
  g.doc.hidden=false;g.advance(16000);assert.equal(value(),4);
  g.act('clap');g.advance(56000);assert.equal(value(),60);assert.equal(g.pending,false);
  assert.match(g.node('cb-feedback').textContent,/拍了 2 次/);
  assert.equal(g.node('cb-check').dataset.act,'clockbay-check');
  g.act('clap');assert.ok(g.pending);g.ctx.clockbayAction('escape');
  assert.equal(g.pending,false);assert.equal(g.ctx.finishIsland,null);
});

test('不能跳过分组靠输入答案通关，重置与重复提交不会清除提示记录',()=>{
  const g=harness(),seed=g.open(3),q=C.plan(3,0,seed);
  g.digits(q.answer);g.act('check');assert.match(g.node('cb-feedback').textContent,/每份/);
  g.act('reset');g.solve(q);g.act('next');
  g.act('hint');g.act('reset');g.solve(C.plan(3,1,seed));g.act('next');
  g.solve(C.plan(3,2,seed));assert.deepEqual(g.winners,[['times',0,1]]);
});
