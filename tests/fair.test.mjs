import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createContext,Script} from 'node:vm';

const files=['art','cat','fair'].map(name=>new Script(
 readFileSync(new URL('../prototype/'+name+'.js',import.meta.url),'utf8'),{filename:name+'.js'}));
const read=(ctx,expr)=>new Script(expr).runInContext(ctx);
const rules=createContext({});
files.at(-1).runInContext(rules);
const F=read(rules,'fairRules');
const noop=()=>{};

function game(reduce=false){
 const clips=[],winners=[],nodes=new Map(),keys=new EventTarget(),doc=new EventTarget(),effects=[];
 let frame=null,t=0;
 function node(id){
   if(!nodes.has(id))nodes.set(id,{
     classList:{add:noop,remove:noop},dataset:{},setPointerCapture:noop,
     setAttribute(name,value){this[name]=value}
   });
   return nodes.get(id);
 }
 doc.getElementById=node;
 const ctx=createContext({document:doc,AbortController,systemActive:true,reduce,mode:'book',
   addEventListener:keys.addEventListener.bind(keys),progress:{style:'ginger',hat:'bow'},
   swap(mode,html){ctx.finishIsland?.();ctx.mode=mode;ctx.html=html;nodes.clear()},
   guide:key=>clips.push(key),back:k=>'<button data-act="'+k+'"></button>',
   button:(a,t,c,e)=>'<button data-act="'+a+'" class="'+c+'" '+(e||'')+'>'+t+'</button>',
   sound:{play:k=>effects.push(k)},burst:noop,
   requestAnimationFrame(fn){assert.equal(frame,null);frame=fn;return 1},
   cancelAnimationFrame(){frame=null},
   finishQuest(...args){winners.push(args);ctx.swap('questWin','')}
 });
 files.forEach(code=>code.runInContext(ctx));
 function open(id){
   assert.equal(ctx.openFair(id),true);
   assert.match(ctx.html,/bk-return/);
   assert.equal(clips.at(-1),'fair'+id[0].toUpperCase()+id.slice(1));
   assert.doesNotMatch(node('fa-board').innerHTML,/NaN|undefined/);
   return read(ctx,'fairSeeds.'+id);
 }
 function act(...actions){for(const op of actions)assert.equal(ctx.fairAction('fair-'+op),true,op)}
 function key(key,type='keydown'){keys.dispatchEvent(Object.assign(new Event(type,{cancelable:true}),{key}))}
 function advance(ms=1500){
   for(let i=0;i<ms;i+=30){
     const draw=frame;frame=null;t+=30;draw?.(t);
   }
 }
 function hide(hidden){doc.hidden=hidden;doc.dispatchEvent(new Event('visibilitychange'))}
 function pointer(type,x,y,id='fa-board',p=1){
   const board=node(id);
   board.getBoundingClientRect=()=>({left:142,top:83,width:600,height:375});
   board['onpointer'+type]({pointerId:p,isPrimary:p===1,button:0,clientX:x/2+142,clientY:y/2+83,preventDefault:noop});
 }
 function tap(x,y){pointer('down',x,y);pointer('up',x,y)}
 function solve(id,q){
   if(id==='mul'){
     for(let i=0;i<q.groups;i++){
       tap(600,436-47*(q.one-1));advance();
     }
   }else if(id==='div'){
     for(let i=0;i<q.total;i++){tap(F.lane(q,i%q.groups),302);advance()}
   }else if(id==='table'){
     pointer('down',...F.cakeCell(q.route[0]));
     for(const i of q.route.slice(1))pointer('move',...F.cakeCell(i));
     pointer('up',...F.cakeCell(q.route[8]));
   }else if(id==='remain'){
     for(let i=0;i<q.groups;i++){
       pointer('down',288,200);
       for(let j=1;j<=q.one;j++)pointer('move',288+180*Math.sin(j*Math.PI/4),383-180*Math.cos(j*Math.PI/4));
       pointer('up',288+180*Math.sin(q.one*Math.PI/4),383-180*Math.cos(q.one*Math.PI/4));
       act('sail');advance();
     }
   }else{
     pointer('down',302,366);pointer('move',F.pull(q.groups),366);pointer('up',F.pull(q.groups),366);advance();
   }
   if(id!=='times')act('check');
 }
 return {ctx,clips,effects,node,open,act,advance,hide,pointer,tap,key,solve,winners,pending:()=>!!frame};
}

test('60 种种子下的分餐、整船、倍长和 7～9 蛇形轨道全部可达',()=>{
 for(let s=0;s<60;s++){
   const tables=new Set();
   for(let r=0;r<3;r++){
     const q=F.plan('table',r,s),m=F.fresh(q);
     tables.add(q.one);assert.equal(new Set(q.route).size,9);
     assert.deepEqual([...q.route].map(i=>q.cells[i]),Array.from({length:9},(_,i)=>(i+1)*q.one));
     for(const i of q.route.slice(1))assert.ok(F.checkpoint(q,m,i));
     assert.ok(F.done('table',q,m));
     const boat=F.plan('remain',r,s),b=F.fresh(boat);
     assert.ok(boat.total<=20&&boat.left>=0&&boat.left<boat.one);
     for(let j=0;j<boat.groups;j++){
       assert.equal(F.done('remain',boat,b),false);
       b.count++;
     }
     assert.equal(F.rest(boat,b),boat.left);assert.ok(F.done('remain',boat,b));
     for(const id of ['mul','div','times']){
       const p=F.plan(id,r,s);
       assert.ok(p.groups>=2&&p.groups<=6&&p.one>=2&&p.one<=6);
       assert.equal(p.total,p.one*p.groups);
     }
   }
   assert.equal(tables.size,3);
 }
});
for(const id of Object.keys(F.names)){
 test(F.names[id]+' 缩放触控通过三轮，同步结算一次，切页释放帧',()=>{
   const h=game(),seed=h.open(id);
   for(let r=0;r<3;r++){
     h.solve(id,F.plan(id,r,seed));
     if(r<2||id==='times'){
       assert.match(h.node('fa-tools').innerHTML,/fair-next/);
       assert.equal(h.winners.length,0);
       h.act('next');
     }
   }
   assert.deepEqual(h.winners,[[id,3]]);
   assert.equal(h.ctx.fairAction('fair-next'),false);
   assert.equal(h.pending(),false);
   h.key('Enter');h.advance();assert.equal(h.winners.length,1);
   const other=h.open(id);
   assert.notEqual(JSON.stringify(F.plan(id,0,seed)),JSON.stringify(F.plan(id,0,other)));
 });
}
test('蓄力跳跃不受多点干扰，切后台取消蓄力，空格、撤回和改高有效',()=>{
 const h=game(),q=F.plan('mul',0,h.open('mul'));
 h.pointer('down',0,0,'fa-pad');h.advance(550);assert.match(h.node('fa-board').innerHTML,/摘 2 个/);
 h.pointer('up',0,0,'fa-pad',2);
 assert.equal(h.effects.includes('hop'),false);
 h.hide(true);h.advance(4500);h.hide(false);h.pointer('up',0,0,'fa-pad');assert.equal(h.effects.includes('hop'),false);
 h.act('reset');h.key(' ');h.advance(50+470*(q.one-1));h.key(' ','keyup');
 h.advance();assert.match(h.node('fa-msg').textContent,/1 棵/);
 h.act('undo');assert.match(h.node('fa-board').innerHTML,/摘了 0 个/);
 h.key('j');h.advance();assert.match(h.node('fa-board').innerHTML,new RegExp('摘了 '+q.one+' 个'));
});
test('分鱼可取回，暂停时没有暗中完成，离开后丢弃旧回调',()=>{
 const h=game();
 h.open('div');h.key('ArrowRight');h.key(' ');h.advance(180);h.hide(true);assert.equal(h.pending(),false);h.advance(2000);
 assert.doesNotMatch(h.node('fa-board').innerHTML,/1 条</);
 h.hide(false);h.advance();assert.match(h.node('fa-board').innerHTML,/1 条</);
 h.key('Backspace');assert.doesNotMatch(h.node('fa-board').innerHTML,/>1 条</);
 h.act('catch');assert.ok(h.pending());h.ctx.swap('book','');h.advance();
 assert.equal(h.pending(),false);assert.equal(h.winners.length,0);
});
test('滑动小猫随指移动，取回多分的一条再补给少的盘子',()=>{
 const h=game(true),q=F.plan('div',0,h.open('div')),x=F.lane(q,1);
 h.pointer('down',x,379);h.pointer('move',x-71,368);
 assert.equal(h.node('fa-runner').transform,'translate('+(x-71)+' 485)');
 h.pointer('up',F.lane(q,0),290);
 for(let i=0;i<q.groups;i++)for(let j=0;j<q.one-Number(i===1);j++)h.tap(F.lane(q,i),308);
 h.act('check');assert.equal(h.node('fa-msg').dataset.tone,'retry');
 h.tap(F.lane(q,0),531);h.tap(x,320);h.act('check');
 assert.match(h.node('fa-tools').innerHTML,/fair-next/);
});
test('未满船不能出航，满船后不自动离港，未装完不能直接收船',()=>{
 const h=game(true),q=F.plan('remain',0,h.open('remain'));
 h.act('more','sail','check');assert.doesNotMatch(h.node('fa-tools').innerHTML,/fair-next/);
 for(let i=1;i<q.one;i++)h.key('ArrowRight');
 assert.match(h.node('fa-board').innerHTML,/已开 0 船/);
 h.key(' ');assert.match(h.node('fa-board').innerHTML,/已开 1 船/);
 h.key('Enter');assert.equal(h.node('fa-msg').dataset.tone,'retry');
 assert.equal(h.pending(),false);
});
test('反复乱按、提示、重置不会刷星，修正后能顺利完成',()=>{
 const h=game(true),seed=h.open('times');
 for(let r=0;r<3;r++){
   h.act('next','next','launch','hint','reset','check');
   assert.equal(h.winners.length,0);
   const q=F.plan('times',r,seed);
   for(let i=1;i<q.groups;i++)h.key('ArrowLeft');
   h.key('Enter');h.key('Enter');
 }
 assert.deepEqual(h.winners,[['times',1]]);
 assert.equal(h.ctx.openFair('__proto__'),false);
});
test('火车不能跳站，倒车退一格后仍能用方向键走完',()=>{
 const h=game(true),q=F.plan('table',0,h.open('table'));
 h.tap(...F.cakeCell(q.route[4]));assert.equal(h.node('fa-msg').dataset.tone,'retry');
 h.tap(...F.cakeCell(q.route[1]));h.act('undo');
 for(let i=1;i<q.route.length;i++)h.key(({1:'ArrowRight','-1':'ArrowLeft',5:'ArrowDown','-5':'ArrowUp'})[q.route[i]-q.route[i-1]]);
 h.key('Enter');assert.match(h.node('fa-tools').innerHTML,/fair-next/);
});
