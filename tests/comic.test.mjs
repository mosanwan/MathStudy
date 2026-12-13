import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createContext,Script} from 'node:vm';

const files=['art','cat','garden','comic'].map(file=>new Script(
  readFileSync(new URL('../prototype/'+file+'.js',import.meta.url),'utf8'),{filename:file+'.js'}));
const get=(ctx,expr)=>new Script(expr).runInContext(ctx);
const rules=createContext({});
files.at(-1).runInContext(rules);
const C=get(rules,'comicWorks');
const noop=()=>{};
const copy=value=>JSON.parse(JSON.stringify(value));

function play(comic){
 const progress={style:'ginger',hat:'',book:{mark:'comic',best:{comic:[0,1,0]},comic}};
 const nodes=new Map(),winners=[],clips=[],saves=[],docs=new EventTarget(),keys=new EventTarget();
 function node(id){
   if(!nodes.has(id))nodes.set(id,{
     dataset:{},style:{},setPointerCapture:noop,focus:noop,querySelector:()=>null,
     getBoundingClientRect:()=>({left:200,top:140,width:360,height:192})
   });
   return nodes.get(id);
 }
 docs.getElementById=node;
 const ctx=createContext({progress,document:docs,AbortController,mode:'book',systemActive:true,
   addEventListener:keys.addEventListener.bind(keys),
   swap(mode,html){ctx.finishIsland?.();ctx.mode=mode;ctx.html=html;nodes.clear()},
   button:(a,t,cls,attr='')=>'<button data-act="'+a+'" class="'+cls+'" '+attr+'>'+t+'</button>',
   back:a=>'<button data-act="'+a+'">返回</button>',
   sound:{play:noop},burst:noop,guide:clip=>clips.push(clip),
   save(){saves.push(copy(progress.book))},
   finishLesson(...args){winners.push(args);ctx.swap('bookWin','')}
 });
 files.forEach(f=>f.runInContext(ctx));
 function open(stage){
   assert.equal(ctx.openComic(stage),true);
   assert.match(ctx.html,/bk-return/);
   assert.equal(clips.at(-1),'bookComic'+stage);
   assert.doesNotMatch(node('cm-main').innerHTML,/undefined|NaN|<script/i);
 }
 function act(...ops){for(const op of ops)assert.equal(ctx.comicAction('comic-'+op),true,op)}
 function key(k){keys.dispatchEvent(Object.assign(new Event('keydown',{cancelable:true}),{key:k}))}
 function pointer(which,x,y,id=1){
   node('cm-draw')['onpointer'+which]({pointerId:id,isPrimary:true,button:0,clientX:x*.5+200,clientY:y*.5+140,preventDefault:noop});
 }
 const state=()=>node('cm-main').dataset.state;
 return {ctx,progress,node,act,key,open,state,winners,saves,docs,pointer};
}
test('所有主题、份数和问法的图文计算相合，包含零差和两位数',()=>{
 for(let theme=0;theme<3;theme++)for(let ask=0;ask<3;ask++)for(let a=1;a<=6;a++)for(let b=1;b<=6;b++){
   const d=C.read({v:1,a,b,ask,theme}),s=C.story(d);
   assert.equal(s.answer,[a+b,Math.abs(a-b),a*b][ask]);
   assert.ok(s.pages[0].includes(String(a)));
   assert.ok(s.pages[1].includes(String(b)));
   assert.match(s.pages[2],/？$/);
 }
});
test('乱序的信先按图排序，再独立算题。重玩换题且不改自己创作的小书',()=>{
 const book=C.read(null),h=play(book);
 h.open(0);
 const seed=get(h.ctx,'comicSeed');
 const d=C.shuffle(seed),s=C.story(d);
 h.act('check','pick-1','pick-2','pick-0','check');
 assert.equal(h.state(),'sort');
 assert.match(h.node('cm-msg').textContent,/小猫/);
 h.act('pick-0','pick-0','pick-0','pick-1','pick-2','check');
 assert.equal(h.state(),'quiz');assert.equal(h.winners.length,0);
 h.act('digit-9','digit-9','check');assert.equal(h.winners.length,0);
 for(const digit of String(s.answer))h.key(digit);
 h.key('Enter');h.key('Enter');
 assert.deepEqual(h.winners,[['comic',0,1]]);
 assert.equal(h.ctx.comicAction('comic-check'),false);
 h.open(0);
 assert.notEqual(get(h.ctx,'comicSeed'),seed);
 assert.equal(h.progress.book.comic,book);
 assert.equal(h.saves.length,0);
});
test('作者可自由改主题、两组数量、提问。放弃编辑时保留原稿，收进小书时只替换故事',()=>{
 const d={...C.read(null),ink:[[3,1,102,133]],published:true},h=play(d);
 h.open(1);
 h.act('publish','theme-2','a-up','ask-2');
 h.ctx.swap('book','');
 assert.equal(h.progress.book.comic,d);
 h.open(1);
 h.act('theme-1','a-up','a-up','a-up','a-up','b-down','publish');
 assert.equal(h.winners.length,0);assert.match(h.node('cm-msg').textContent,/提问/);
 h.act('ask-2','publish');
 assert.deepEqual(h.winners,[['comic',1,3]]);
 assert.deepEqual(h.saves.at(-1),{mark:'comic',best:{comic:[0,1,0]},
   comic:{v:1,theme:1,a:6,b:3,ask:2,ink:[[3,1,102,133]],published:false}});
});
test('故事分享会要画画、算题、翻到末页再结算，第三关随时重看，查看本身不重复得分',()=>{
 const h=play({v:1,theme:2,a:5,b:4,ask:2});
 h.open(2);h.act('quiz','finish');assert.equal(h.state(),'paint');
 h.act('color-4','tool-2');h.pointer('down',415,103);
 assert.deepEqual(h.saves.at(-1).comic.ink,[[4,2,415,103]]);
 h.act('quiz','finish','digit-0','check');assert.equal(h.state(),'quiz');
 h.key('2');h.key('0');h.key('Enter');
 assert.equal(h.state(),'read');
 h.act('finish','next','next','prev','next','next','finish');
 assert.equal(h.winners.length,0);assert.match(h.node('cm-main').innerHTML,/先请家人猜/);
 h.key('ArrowRight');assert.match(h.node('cm-main').innerHTML,/5 × 4 ＝ 20/);
 h.act('finish');assert.deepEqual(h.winners,[['comic',2,2]]);
 assert.equal(h.saves.at(-1).comic.published,true);
 const replay=play(h.saves.at(-1).comic);
 replay.open(2);assert.equal(replay.state(),'read');assert.match(replay.node('cm-main').innerHTML,/translate\(415 103\)/);
 replay.act('next','next','next','next','finish');
 assert.equal(replay.winners.length,0);assert.match(replay.node('cm-main').innerHTML,/bk-return/);
 replay.act('redraw','undo');assert.equal(replay.state(),'paint');assert.deepEqual(replay.saves.at(-1).comic.ink,[]);
});
test('画板按缩放坐标存线条，限制长线和总笔数，切后台或返回时收笔',()=>{
 const h=play();h.open(2);
 h.pointer('down',20,45);
 for(let i=0;i<2000;i++)h.pointer('move',i%720,i%380);
 h.pointer('move',900,-50,2);h.pointer('up',250,210);
 const line=h.saves.at(-1).comic.ink[0];
 assert.deepEqual(line.slice(0,4),[1,0,20,45]);
 assert.deepEqual(line.slice(-2),[250,210]);
 assert.ok(line.length<=C.maxPoints*2+2);
 h.pointer('down',100,200);
 h.docs.hidden=true;h.docs.dispatchEvent(new Event('visibilitychange'));
 assert.deepEqual(h.saves.at(-1).comic.ink.at(-1),[1,0,100,200]);
 h.act('undo');assert.equal(h.saves.length,2);
 h.docs.hidden=false;h.pointer('down',80,100);
 h.ctx.swap('book','');
 assert.deepEqual(h.saves.at(-1).comic.ink.at(-1),[1,0,80,100]);
 h.open(2);h.act('tool-1');h.key('ArrowLeft');h.key(' ');
 assert.deepEqual(h.saves.at(-1).comic.ink.at(-1),[1,1,344,192]);
 for(let i=0;i<90;i++)h.pointer('down',400,200);
 assert.equal(h.saves.at(-1).comic.ink.length,C.maxMarks);
 assert.match(h.node('cm-msg').textContent,/满/);
 h.act('undo');assert.equal(h.saves.at(-1).comic.ink.length,C.maxMarks-1);
});
test('读取旧档仅接受限定枚举和合法坐标，拒绝恶意字段、超长线和伪造发布状态',()=>{
 const bad='<script>alert(1)</script>';
 const d={v:1,theme:0,a:1,b:6,ask:1,ink:[[0,0,bad,0],[7,0,3,4],[1,-1,3,3],[1,1,7,9,2,2],
   [1,0,-1,100],[1,0,3,390],[1,0,Infinity,70],[1,0,12,3.5],[0,0,...Array(2000).fill(1)]],notes:bad,published:true};
 assert.deepEqual(copy(C.read(d)),{v:1,theme:0,a:1,b:6,ask:1,ink:[],published:false});
 assert.deepEqual(C.read({...d,theme:bad}),C.read());
 const h=play(d);
 assert.equal(h.ctx.openComic(-1),false);assert.equal(h.ctx.openComic('1'),false);
 h.open(2);assert.equal(h.state(),'paint');
 h.act('tool-9','color-8');h.pointer('down',-80,1000);h.pointer('up',-80,1000);
 assert.deepEqual(h.saves.at(-1).comic.ink,[[1,0,0,384]]);
 assert.equal('notes' in h.saves.at(-1).comic,false);
});
