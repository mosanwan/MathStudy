import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const read=file=>readFileSync(new URL('../'+file,import.meta.url),'utf8');
const code=['book','chants','trailschool','coursewalk'].map(f=>read('prototype/'+f+'.js')).join('\n');
function boot(progress={},from='island'){
 const events=[],record=(...a)=>events.push(a);
 const ctx={progress,mode:from,icon:()=>'',many:(n,f)=>Array.from({length:n},(_,i)=>f(i)).join(''),svg:()=>'',put:()=>'',companion:()=>'',back:()=>'',button:(a,l)=>'<button>'+l+'</button>',
   sound:{play:record},burst:()=>{},guide:record,talk:record,save(){},swap:(mode,html)=>Object.assign(ctx,{mode,html}),
   petEvent:(type,info)=>events.push([type,info]),atlas:()=>ctx.mode='atlas',home:()=>ctx.mode='home',openIsland:()=>ctx.mode='island'};
 runInNewContext(code+';courseBook.init(progress);Object.assign(globalThis,{B:courseBook,C:chantGarden,Q:trailCards});',ctx);
 function route(mode){return (...args)=>{ctx.mode=mode;record(mode,...args);return true}}
 for(const [name,mode] of Object.entries({Beach:'beach',Ferry:'ferry',Stock:'stock',Clockbay:'clockbay',Ruler:'ruler',Puzzle:'puzzle',CourseTrail:'trail',Comic:'comic'}))ctx['open'+name]=route(mode);
 return {ctx,events,B:ctx.B,p:ctx.progress,act:ctx.bookAction};
}
test('上下册 15 项页码、51 关及关卡入口绑定完整，能跨年级旧档直接进入任一关',()=>{
 const {ctx,B,act,p}=boot({spent:3,grade:2,done:0,stars:[2]});
 const first=B.list.filter(u=>!u.term),second=B.list.filter(u=>u.term);
 assert.deepEqual(Array.from(first,u=>u.page),[1,10,30,49,55,68,73,91]);
 assert.deepEqual(Array.from(second,u=>u.page),[1,10,24,40,63,83,87]);
 assert.equal(new Set(B.list.map(u=>u.id)).size,15);
 assert.equal(B.tally(p,0).count,27);assert.equal(B.tally(p,1).count,24);
 const counts={};
 act('book');
 for(const u of B.list){
   act('bk-show-'+u.id);
   assert.ok(ctx.html.includes(u.title)&&ctx.html.includes('第 '+u.page+' 页'));
   for(const i of u.rows.keys()){
     act('bk-play-'+i);
     assert.ok(ctx.bookVisit(u.id));
     counts[ctx.mode]=(counts[ctx.mode]||0)+1;
     assert.equal(act('escape'),true);
     assert.equal(ctx.mode,'book');assert.equal(p.book.mark,u.id);
     assert.ok(!ctx.bookVisit(u.id));
   }
 }
 assert.deepEqual(counts,{beach:3,ferry:3,comic:3,ruler:6,clockbay:6,stock:6,trail:23,puzzle:1});
 assert.equal(p.done,0);assert.equal(p.spent,3);assert.equal(B.tally(p).done,0);
});
test('继承旧版贝壳、渡船最佳成绩，爪印不重复计入，损坏的书签和星级降级',()=>{
 const data={stars:[1,2,5],owned:['tent'],done:2,beach:{best:[2,3,3]},ferry:{best:[1,0,1]},book:{mark:'unknown',best:{mul:[3,7,0,-1],div:['2',true]},chants:[1,2,4,3]},pals:{known:['ginger','milk']}};
 const {B,p}=boot(data);
 assert.equal(p.book.mark,'sort');assert.equal(B.tally(p).done,6);assert.equal(B.paws(p),1);
 assert.equal(B.status(p,B.unit('sort')).best,8);assert.equal(B.status(p,B.unit('remain')).next,1);
 assert.equal(B.award(p,'remain',1,3),undefined);
 assert.deepEqual(Array.from(p.book.chants).slice(0,4),[1,2,0,3]);
 assert.equal(B.award(p,'sort',3,1).stamp,true);assert.equal(B.tally(p).stamps,1);
 assert.equal(B.award(p,'sort',3,3).stamp,false);assert.equal(B.paws(p),2);
 const checkpoint=JSON.stringify(data);B.init(data);assert.equal(JSON.stringify(data),checkpoint);
 assert.deepEqual(p.pals.known,['ginger','milk']);assert.deepEqual(p.stars,[1,2,5]);
});
test('45 个新关卡结算只发一次爪印，提升星级、关闭过渡、换册与重进保持一致',()=>{
 const {B,p,act,ctx,events}=boot({spent:2,beach:{best:[3,3,2]},ferry:{best:[2,2,3]}});
 act('book');
 for(const u of B.list){
   act('bk-show-'+u.id);
   for(const i of u.rows.keys()){
     if(B.source(u.id,i))continue;
     act('bk-play-'+i);ctx.finishLesson(u.id,i+1,3);
     assert.notEqual(ctx.mode,'bookWin');
     ctx.finishLesson(u.id,i,2);ctx.finishLesson(u.id,i,3);assert.equal(ctx.mode,'bookWin');
     assert.equal(B.stars(p,u.id,i),2);
     act('bk-return');ctx.finishLesson(u.id,i,3);
     assert.equal(B.stars(p,u.id,i),2);
   }
 }
 assert.equal(B.paws(p),45);assert.equal(B.tally(p).done,51);assert.equal(B.tally(p).stamps,15);
 assert.equal(events.filter(([name])=>name==='lesson').length,45);assert.equal(p.spent,2);
 act('bk-show-spring');act('bk-play-2');ctx.finishLesson('spring',2,3);act('bk-next-2');
 assert.equal(B.stars(p,'spring',2),3);assert.equal(B.paws(p),45);assert.equal(ctx.mode,'book');
});
test('三处入口均回到正确画面，单元中途先补没玩过的关，再从上册到下册',()=>{
 for(const mode of ['island','home','atlas']){
  const {act,ctx,p}=boot({},mode);
  act('book');act('bk-show-autumn');act('bk-play-2');ctx.finishLesson('autumn',2,1);act('bk-next-2');
  assert.equal(ctx.mode,'trail');ctx.finishLesson('autumn',0,3);act('bk-next-0');
  ctx.finishLesson('autumn',1,3);act('bk-next-1');ctx.finishLesson('autumn',2,3);act('bk-next-2');
  assert.equal(ctx.mode,'book');assert.equal(p.book.mark,'time');
  act('bk-exit');assert.equal(ctx.mode,mode);
 }
});
test('手册模式跨过原有贝壳锁并继续后面的关卡，地图模式不截获动作',()=>{
 const {act,ctx,events}=boot();
 ctx.mode='beach';assert.equal(act('beach-pick'),false);
 ctx.mode='island';act('book');act('bk-play-2');assert.equal(ctx.mode,'beach');act('bk-continue');
 assert.deepEqual(events.at(-1),['trail','sort',3]);
 act('escape');act('bk-show-remain');act('bk-play-1');act('ferry-next');assert.deepEqual(events.at(-1),['ferry',2]);
 act('bk-continue');assert.deepEqual(events.at(-1),['trail','remain',3]);
});
test('45 句口诀都配有一一匹配的本地语音。乘除接力的每行覆盖所有因数且答案唯一',()=>{
 const {ctx}=boot(),lines=JSON.parse(read('voice/lines.json'));
 const ids=new Set();
 for(let b=1;b<=9;b++){
  for(let a=1;a<=b;a++){
    const e=ctx.C.entry(a,b);
    assert.equal(e.n,a*b);assert.equal(lines[e.id],e.front+e.answer+'。');
    ids.add(e.id);
  }
  for(const id of ['mul','div']){
   const qs=ctx.Q.pack(id,0,Math.random,b);assert.equal(qs.length,b);
   const played=new Set();
   for(const q of qs){
    const [,small,big]=q.voice.match(/chant(\d)(\d)/);
    played.add(Number(small));assert.equal(Number(big),b);
    const [x,y]=q.text.match(/\d+/g).map(Number);
    assert.equal(new Set(q.choices).size,3);
    assert.equal(Number(q.choices[q.correct]),id==='div'?x/y:q.text.includes('□')?y/x:x*y);
   }
   assert.equal(played.size,b);
  }
 }
 assert.equal(ids.size,45);
});
test('口诀花园 18 场单独计分，不代替主线，不消耗副本次数，也不重复发奖',()=>{
 const {ctx,act,p,B,events}=boot({spent:1});act('book');act('chant-open');
 for(let n=1;n<=9;n++){
  act('chant-row-'+n);
  for(let j=0;j<2;j++){
   act('chant-run-'+j);const id=j?'div':'mul';
   assert.deepEqual(events.at(-1),['trail',id,0,n]);
   ctx.finishLesson(id,0,3);ctx.finishLesson(id,0,1);
   assert.equal(ctx.mode,'chantWin');act('escape');assert.equal(ctx.mode,'chants');
  }
 }
 assert.equal(B.paws(p),0);assert.equal(p.spent,1);
 assert.equal(p.book.chants.filter(s=>s===3).length,18);
 assert.equal(events.filter(([k])=>k==='lesson').length,18);
 act('chant-run-0');act('escape');assert.equal(ctx.mode,'chants');act('escape');assert.equal(ctx.mode,'book');
});
