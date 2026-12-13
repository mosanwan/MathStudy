import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const load=k=>readFileSync(new URL('../prototype/'+k+'.js',import.meta.url),'utf8');
const scripts=['book','carnival','bowling','adventure'].map(load).join('\n')+'\nObject.assign(globalThis,{C:carnival,B:courseBook})';
function start(){
 const noop=()=>{},empty=()=>'',d={mode:'park',progress:{spent:2},events:[],
  save:noop,note:noop,sound:{play:noop},burst:noop,talk:noop,guide:noop,
  petEvent:(k,e)=>d.events.push([k,e.id,e.level]),
  button:(id,text)=>id+text,put:empty,oval:empty,svg:empty,line:empty,path:empty,icon:empty,
  companion:empty,back:empty,many:(n,f)=>Array.from({length:n},(_,i)=>f(i)).join(''),
  swap:(mode,html)=>{d.mode=mode;d.html=html},
  openPark:()=>d.mode='park'
 };
 for(const key of ['Fair','Survey','Harbor'])d['open'+key]=id=>{d.mode=key.toLowerCase();d.id=id};
 runInNewContext(scripts,d);
 d.openBook=id=>{d.mode='book';d.mark=id};
 d.B.init(d.progress);d.C.init(d.progress);
 return d;
}
test('每个单元有一个独立摊位，从手册和游乐场都能原路返回',()=>{
 const d=start(),{B,C,progress:p}=d;
 assert.deepEqual([...C.booths.map(v=>v.id)].sort(),[...B.list.map(v=>v.id)].sort());
 assert.equal(C.booths.length,15);
 const initial=JSON.stringify(p.book);
 for(const b of C.booths){
   d.mode='book';p.book.mark=b.id;
   assert.match(C.link(b.id),new RegExp('cv-direct-'+b.id));
   assert.ok(d.bookAction('cv-direct-'+b.id));
   assert.equal(d.mode,b.kind);
   assert.equal(d.id,b.id);
   d.bookAction('escape');
   assert.equal(d.mode,'book');assert.equal(d.mark,b.id);
   assert.equal(C.finish(b.id,3),false);
 }
 p.book.mark='sort';assert.equal(JSON.stringify(p.book),initial);
 assert.equal(C.count(p),0);d.mode='park';
 d.bookAction('carnival');
 for(let i=0;i<3;i++){
   d.bookAction('cv-tab-'+i);
   const open=C.booths.filter(v=>v.k===i);assert.equal(open.length,5);
   for(const b of open){
     assert.ok(d.html.includes('cv-visit-'+b.id));
     d.bookAction('cv-visit-'+b.id);assert.equal(d.id,b.id);
     d.bookAction('escape');assert.equal(d.mode,'carnival');assert.equal(p.carnival.street,i);
   }
 }
 d.bookAction('escape');assert.equal(d.mode,'park');
});
test('花章不扣副本次数，不覆盖手册星级，迟到或重复回调不发奖',()=>{
 const d=start(),{C,progress:p}=d;
 const oldBook=JSON.stringify(p.book);C.act('carnival');
 for(const b of C.booths){
   C.act('cv-visit-'+b.id);
   assert.equal(C.finish('missing',3),false);assert.equal(C.finish(b.id,4),false);
   assert.equal(d.finishQuest(b.id,2),true);assert.equal(C.finish(b.id,3),false);
   assert.equal(d.mode,'questWin');
   C.act('cv-replay');C.finish(b.id,1);assert.equal(p.carnival.best[b.id],2);
   C.act('cv-replay');C.finish(b.id,3);assert.equal(p.carnival.best[b.id],3);
   C.act('cv-back');
 }
 assert.equal(C.count(p),15);assert.equal(d.events.length,45);
 assert.equal(new Set(d.events.map(v=>v[2])).size,15);
 assert.equal(p.spent,2);assert.equal(JSON.stringify(p.book),oldBook);
 C.init(p);assert.equal(C.count(p),15);
});
test('自动选站首次走过全部 15 站再洗牌，优先换街，存档恢复时排除不认识的摊位',()=>{
 const {C,progress:p}=start();
 for(let i=0;i<15;i++){
   const past=p.carnival.recent,id=C.suggest(p,()=>i/16),b=C.booths.find(b=>b.id===id);
   assert.ok(!past.includes(id));
   const last=C.booths.find(b=>b.id===past[0]);
   if(C.booths.some(v=>!past.includes(v.id)&&v.kind!==last?.kind))assert.notEqual(last?.kind,b.kind);
   C.remember(p,b);C.init(p);
 }
 assert.equal(p.carnival.recent.length,4);
 assert.notEqual(C.suggest(p,()=>0),C.suggest(p,()=>.9999));
 p.carnival={recent:['mul','mul',1,'toString'],street:'2',best:{mul:3,div:7,toString:3}};C.init(p);
 assert.deepEqual(JSON.parse(JSON.stringify(p.carnival)),{best:{mul:3},recent:['mul'],street:0});
});
test('保龄三轮结束才结算，同局一次，重玩只补差额，纪录取最少球数',()=>{
 const {recordBowling:score}=start(),p={};
 const s={total:15,down:15,shots:10,stars:2,stage:'clear'};
 assert.equal(score(p,s),undefined);s.stage='done';assert.equal(score(p,s).earned,2);
 assert.equal(score(p,s),undefined);
 assert.equal(score(p,{...s,paid:false,stars:1,shots:21}).earned,0);
 assert.equal(p.bowling.low,10);assert.equal(p.bowling.best,2);
 assert.equal(score(p,{...s,paid:false,stars:3,shots:7}).earned,1);
 assert.equal(p.bowling.low,7);assert.equal(p.bowling.best,3);
});
test('左摇杆与右手蓄力互不抢占，切后台和失去捕获都不能自动发球',()=>{
 const d=start(),scope=new EventTarget(),stick={firstElementChild:{style:{}},getBoundingClientRect:()=>({width:100,height:100,left:0,top:0}),setPointerCapture(){}};
 const els={hop:{setPointerCapture(){}},dash:{},stick},e=id=>({pointerId:id,preventDefault(){}});
 Object.assign(d,{document:new EventTarget(),AbortController,addEventListener:scope.addEventListener.bind(scope),$:id=>els[id]});
 const input={},out=[],off=d.bindIslandControls(input,()=>out.push('on'),()=>{},c=>out.push(c?'cancel':'off'));
 stick.onpointerdown({...e(1),clientX:90,clientY:50});
 els.hop.onpointerdown(e(2));els.hop.onpointerdown(e(3));els.hop.onpointerup({...e(3),type:'pointerup'});
 assert.equal(input.x,1);assert.deepEqual(out,['on']);
 els.hop.onpointerup({...e(2),type:'pointerup'});els.hop.onlostpointercapture(e(2));assert.equal(input.x,1);
 els.hop.onpointerdown(e(4));scope.dispatchEvent(new Event('blur'));els.hop.onpointerup({...e(4),type:'pointerup'});
 assert.equal(input.x,0);
 els.hop.onpointerdown(e(5));els.hop.onlostpointercapture(e(5));
 const key=name=>scope.dispatchEvent(Object.assign(new Event(name),{code:'Space'}));
 key('keydown');key('keyup');key('keydown');d.document.dispatchEvent(new Event('visibilitychange'));key('keyup');off();key('keydown');
 assert.deepEqual(out,['on','off','on','cancel','on','cancel','on','off','on','cancel']);
});
test('集 1、6、15 枚花章解锁三种脚步。抢先写星河无效，选回默认后下次领奖保持偏好',()=>{
 const d=start(),{C,progress:p}=d;
 p.carnival.trail=3;C.init(p);assert.equal(C.trail(p),0);
 C.act('carnival');
 C.booths.forEach((b,i)=>{
   C.act('cv-visit-'+b.id);C.finish(b.id,2);C.act('cv-back');
   assert.equal(C.unlocked(p),i===14?3:i>=5?2:1);
   if(i===5){assert.equal(C.trail(p),2);C.act('cv-trail');assert.equal(C.trail(p),0)}
 });
 assert.equal(C.trail(p),0);
 for(let i=1;i<=3;i++){C.act('cv-trail');C.init(p);assert.equal(C.trail(p),i)}
});
