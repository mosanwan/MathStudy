import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createContext, Script} from 'node:vm';

// 沿用成品脚本的装载顺序和点击路由。PIN 服务、DOM、时钟和存储全在用例内。
const source=['art','cat','garden','questions','shell','parent','fishing','family','picnicIcons','welcome','game'].map(name=>
 new Script(readFileSync(new URL('../prototype/'+name+'.js',import.meta.url),'utf8'),{filename:name+'.js'}));
const value=(ctx,text)=>new Script(text).runInContext(ctx);
const noop=()=>{};
const flush=()=>new Promise(resolve=>setImmediate(resolve));
const sample='0'.repeat(6),other='1'.repeat(6);
const today='2027-3-14';
const current={grade:2,topic:1,difficulty:0,index:0,lives:2,combo:0,wrong:[1],started:true,
 qs:[{text:'7 × 2',options:['14','12','16'],answer:'14',hint:'想想口诀'}]};

function events(target={}){
 const listeners=new Map();
 target.addEventListener=(name,fn)=>{
   if(!listeners.has(name))listeners.set(name,new Set());
   listeners.get(name).add(fn);
 };
 target.removeEventListener=(name,fn)=>listeners.get(name)?.delete(fn);
 target.emit=(name,data={})=>{
   let stopped=false;
   const evt={target,preventDefault:noop,stopImmediatePropagation(){stopped=true},...data};
   for(const fn of [...(listeners.get(name)||[])]){fn(evt);if(stopped)break}
   return stopped;
 };
 return target;
}
function harness({initial={},first=false}={}){
 let now=+new Date(2027,2,14,10),seq=0;
 const tasks=new Map(),frames=new Map();
 function time(ms){
   const end=now+ms;
   while(true){
     const first=[...tasks].sort((a,b)=>a[1].at-b[1].at)[0];
     if(!first||first[1].at>end)break;
     tasks.delete(first[0]);now=first[1].at;first[1].fn();
   }
   now=end;
   for(const [k,fn] of [...frames]){frames.delete(k);fn(now)}
 }
 const doc=events({hidden:false,documentElement:{clientWidth:1200,clientHeight:750}});
 function el(data={}){
   return events({dataset:data,style:{},isConnected:true,disabled:false,textContent:'',
     classList:{add:noop,remove:noop,toggle:noop},setAttribute(k,v){this[k]=v},
     focus(){doc.activeElement=this},closest(){return this.dataset.act?this:null},
     replaceChildren:noop,setPointerCapture:noop});
 }
 const base=Object.fromEntries(['frame','sheet','scene','sound','note','fx'].map(id=>[id,el()]));
 const {sheet,scene}=base;
 sheet.hidden=true;
 const ids=new Map();
 doc.getElementById=k=>base[k]||ids.get(k)||null;
 let family;
 function buttons(html){
   return [...html.matchAll(/<button data-act="([^"]+)"[^>]*>/g)].map(([tag,act])=>{
     const b=el({act});b.disabled=/\sdisabled/.test(tag);return b;
   });
 }
 for(const host of [scene,sheet]){
   let content='',items=[],dots;
   Object.defineProperty(host,'innerHTML',{get:()=>content,set(html){
     content=html;
     items.forEach(b=>b.isConnected=false);items=buttons(html);
     if(host===sheet){
       ids.clear();
       for(const [,id] of html.matchAll(/\sid="([^"]+)"/g))ids.set(id,el());
       dots=el();dots.children=Array.from({length:6},()=>el());
     }else{
       if(family)family.isConnected=false;
       family=null;
       if(html.includes('class="family-right"')){
         const limits=[...html.matchAll(/data-family-limit="(\d+)"/g)].map(([,familyLimit])=>el({familyLimit}));
         const parts={'#family-tip':el(),'#family-count small':el(),progress:el()};
         family={isConnected:true,limits,parts,querySelector:k=>parts[k],querySelectorAll:()=>limits};
       }
     }
   }});
   host.querySelector=selector=>{
     if(selector==='button')return items[0];
     if(selector==='.pg-dots')return dots;
     if(selector==='.family-right')return family;
     return items.find(b=>selector==='[data-act="'+b.dataset.act+'"]');
   };
   host.querySelectorAll=()=>items.filter(b=>b.dataset.act.startsWith('pin-'));
 }
 const disk={raw:JSON.stringify({done:0,grade:2,day:today,spent:2,limit:3,run:current,...initial}),
   fail:false,writes:0,getItem(){return this.raw},setItem(k,v){
     if(this.fail)throw new Error('fake storage full');
     this.writes++;this.raw=v;
   }};
 let code=first?'':sample;
 const pinStore={
   error:false,wait:0,calls:0,sets:0,pending:null,failSet:false,
   status(){return {state:this.error?'error':code?'ready':'new',seconds:this.wait}},
   verify(n){this.calls++;return this.pending||Promise.resolve(n===code?{ok:true}:{ok:false,code:'wrong'})},
   async set(n,old){
     this.sets++;
     if(this.failSet||old!==code)return {ok:false,code:'error'};
     code=n;return {ok:true};
   }
 };
 const sound=Object.fromEntries(['play','say','scene','configure','stopVoice','pause','resume','unlock'].map(k=>[k,noop]));
 const glob=events({pinStore,document:doc,localStorage:disk,sound,matchMedia:()=>({matches:false}),
   Date:class extends Date{constructor(...args){super(...(args.length?args:[now]))}static now(){return now}},
   performance:{now:()=>now},
   setTimeout(fn,ms){tasks.set(++seq,{at:now+ms,fn});return seq},clearTimeout:id=>tasks.delete(id),
   requestAnimationFrame(fn){frames.set(++seq,fn);return seq},cancelAnimationFrame:id=>frames.delete(id),
   resetFestivalMotion:noop,festivalPaws:()=>0,festivalNames:['一','二','三'],festivalAction:()=>false,
   sceneMotion:noop,attachGuide:noop,openIsland:()=>false,returnToIsland:false,playViaPark:false});
 glob.window=glob;
 const ctx=createContext(glob);
 source.forEach(script=>script.runInContext(ctx));
 const p=value(ctx,'progress'),gate=value(ctx,'parentGate');
 function click(action,host=sheet.hidden?scene:sheet){
   const b=host.querySelector('[data-act="'+action+'"]');
   assert.ok(b,'页面缺少 '+action);
   if(b.disabled)return;
   doc.emit('pointerdown',{target:b});
   if(b.isConnected)host.emit('click',{target:b});
 }
 function key(key,repeat=false){
   if(!doc.emit('keydown',{key,repeat}))glob.emit('keydown',{key,repeat});
 }
 async function pin(digits=sample){
   for(const d of digits)click('pin-'+d);
   click('pin-ok');await flush();
 }
 async function settings(){
   click('settings');await pin();assert.ok(gate.isParent());assert.ok(ids.has('pg-max'));
 }
 function hidden(on){doc.hidden=on;doc.emit('visibilitychange')}
 function budget(n,save='save'){
   const delta=n-Number(ids.get('pg-max').textContent);
   for(let i=0;i<Math.abs(delta);i++)click(delta<0?'budget-less':'budget-more');
   if(save)click('budget-'+save);
 }
 function hold(n){
   const target=family.limits[n-1],event={pointerId:1,isPrimary:true,button:0,target};
   doc.emit('pointerdown',event);target.onpointerdown(event);
   return ()=>target.onpointerup(event);
 }
 return {ctx,doc,sheet,scene,disk,p,gate,pinStore,click,pin,key,time,settings,hidden,budget,hold,
   stall:ms=>{now+=ms},id:doc.getElementById,mode:()=>value(ctx,'mode'),family:()=>family,
   persisted:()=>JSON.parse(disk.raw),el};
}

test('未通过 PIN 的家长设置、年级和周报均不可访问，退格和取消有效',async()=>{
 const h=harness();
 for(const target of ['settings','grade','family']){
   if(target==='family')h.ctx.familyAction(target);else if(target==='grade')h.ctx.act(target);else h.click(target);
   assert.equal(h.id('stitle').textContent,'家长验证');assert.ok(h.scene.inert);
   assert.equal(h.id('pg-max'),null);assert.equal(h.mode(),'home');
   h.click('pin-0');h.click('pin-del');h.click('pin-ok');
   assert.equal(h.pinStore.calls,0);
   await h.pin(other);
   assert.match(h.id('pg-error').textContent,/密码不对/);assert.equal(h.gate.isParent(),false);
   h.pinStore.calls=0;
   if(target==='grade')h.key('Escape');else h.click('close');
   assert.equal(h.sheet.hidden,true);assert.equal(h.scene.inert,false);
   assert.equal(h.gate.isParent(),false);
 }
 assert.equal(h.disk.writes,0);assert.equal(h.p.grade,2);
});
test('首次创建要两遍一致，写入失败不放行，修改密码需要重新验证原密码',async()=>{
 const h=harness({first:true});
 h.click('settings');await h.pin();assert.match(h.id('stitle').textContent,/再输入/);
 await h.pin(other);assert.match(h.id('pg-error').textContent,/不一致/);assert.equal(h.pinStore.sets,0);
 h.pinStore.failSet=true;await h.pin();await h.pin();
 assert.equal(h.gate.isParent(),false);assert.match(h.id('pg-error').textContent,/无法/);
 h.pinStore.failSet=false;await h.pin();await h.pin();assert.ok(h.gate.isParent());
 h.click('change');assert.equal(h.gate.isParent(),false);
 await h.pin(other);assert.match(h.id('pg-error').textContent,/密码不对/);
 await h.pin();await h.pin();assert.match(h.id('pg-error').textContent,/不同/);
 await h.pin(other);await h.pin(other);assert.ok(h.gate.isParent());
 h.click('close');h.click('settings');await h.pin();assert.equal(h.gate.isParent(),false);
 await h.pin(other);assert.ok(h.gate.isParent());assert.equal(h.disk.writes,0);
});
test('密码不可读或冷却期内键盘不能绕过，倒计时结束可重试',async()=>{
 const h=harness();h.pinStore.error=true;h.click('settings');
 assert.match(h.id('stitle').textContent,/锁定/);
 for(const key of [...sample,'Enter'])h.key(key);
 assert.equal(h.pinStore.calls,0);h.click('close');
 h.pinStore.error=false;h.pinStore.wait=5;h.click('settings');
 assert.match(h.id('pg-error').textContent,/5 秒/);
 await h.pin();assert.equal(h.pinStore.calls,0);
 h.pinStore.wait=0;h.time(500);
 h.key('1',true);for(const key of [...sample,'Enter'])h.key(key);
 await flush();assert.equal(h.pinStore.calls,1);assert.ok(h.gate.isParent());
});
test('验证返回太晚时，取消、切后台或打开另一个入口都不会让旧验证生效',async()=>{
 for(const leave of [h=>h.click('close'),h=>h.ctx.setGameActivityActive(false),h=>h.hidden(true),h=>h.time(120000)]){
   const h=harness();let complete;
   h.pinStore.pending=new Promise(resolve=>{complete=resolve});
   h.click('settings');await h.pin();
   assert.match(h.id('pg-error').textContent,/正在验证/);h.key('Enter');assert.equal(h.pinStore.calls,1);
   leave(h);h.hidden(false);h.ctx.setGameActivityActive(true);
   assert.equal(h.sheet.hidden,true);h.click('settings');
   complete({ok:true});await flush();
   assert.equal(h.gate.isParent(),false);assert.equal(h.id('stitle').textContent,'家长验证');
   assert.equal(h.id('pg-max'),null);
 }
});
test('主线程挂起超过两分钟，验证回调先于超时定时器到达也不能恢复授权',async()=>{
 const h=harness();let complete;
 h.pinStore.pending=new Promise(resolve=>{complete=resolve});
 h.click('settings');await h.pin();
 h.stall(120001);complete({ok:true});await flush();
 assert.equal(h.gate.isParent(),false);assert.equal(h.sheet.hidden,true);assert.equal(h.id('pg-max'),null);
 h.pinStore.pending=null;await h.settings();h.budget(7,false);
 h.stall(120001);h.click('budget-finish');
 assert.equal(h.p.limit,3);assert.equal(h.sheet.hidden,true);assert.equal(h.disk.writes,0);
});
test('返回、点空白和关闭都销毁授权，旧控件无法改年级、次数或音量',async()=>{
 const h=harness();
 for(const exit of [()=>h.ctx.gameBack(),()=>h.sheet.emit('click'),()=>h.click('close')]){
   await h.settings();h.budget(5,false);exit();
   assert.equal(h.sheet.hidden,true);assert.equal(h.gate.isParent(),false);
   for(const act of ['year-5','budget-save','family'])h.sheet.emit('click',{target:h.el({act})});
   h.sheet.emit('input',{target:{dataset:{volume:'music'},value:0,nextElementSibling:{}}});
   assert.equal(h.p.grade,2);assert.equal(h.p.limit,3);assert.equal(h.p.music,45);
   assert.equal(h.mode(),'home');
 }
 assert.equal(h.disk.writes,0);
});
test('设置和周报失焦、页面隐藏、应用暂停都要重新验证，单独丢失声音焦点不退出',async()=>{
 for(const leave of [h=>h.ctx.emit('pagehide'),h=>h.ctx.emit('blur'),h=>h.hidden(true),h=>h.ctx.setGameActivityActive(false)]){
   for(const report of [false,true]){
     const h=harness();await h.settings();if(report)h.click('family');
     h.ctx.setGameAudioActive(false);assert.equal(h.gate.isParent(),true);
     leave(h);h.hidden(false);h.ctx.setGameActivityActive(true);
     assert.equal(h.gate.isParent(),false);assert.equal(h.sheet.hidden,true);assert.equal(h.mode(),'home');
     h.click('settings');assert.equal(h.id('stitle').textContent,'家长验证');
   }
 }
});
test('录入和授权后的闲置时间按最后一次键盘或触摸操作重算，两分钟自动上锁',async()=>{
 const h=harness();h.click('settings');h.time(110000);h.key('0');h.time(20000);
 assert.equal(h.sheet.hidden,false);h.time(100000);assert.equal(h.sheet.hidden,true);
 await h.settings();h.time(119999);h.click('budget-more');h.time(119999);assert.ok(h.gate.isParent());
 h.time(1);assert.equal(h.gate.isParent(),false);assert.equal(h.sheet.hidden,true);
 assert.equal(h.p.limit,3);
 await h.settings();h.click('family');h.time(120000);assert.equal(h.mode(),'home');
});
test('从设置去周报无需重复验证，从周报去其他页面立刻锁定并取消未完成的快捷长按',async()=>{
 const h=harness();await h.settings();h.click('family');
 assert.equal(h.pinStore.calls,1);assert.equal(h.mode(),'family');assert.ok(h.gate.isParent());
 assert.match(h.scene.innerHTML,/近 7 天/);
 h.hold(5);h.time(1499);h.ctx.swap('facts','');h.time(5);
 assert.equal(h.gate.isParent(),false);assert.equal(h.p.limit,3);assert.equal(h.disk.writes,0);
 h.ctx.family();assert.equal(h.mode(),'facts');assert.equal(h.id('stitle').textContent,'家长验证');
 await h.pin();assert.equal(h.mode(),'family');
 h.ctx.gameBack();assert.equal(h.mode(),'home');assert.equal(h.gate.isParent(),false);
});
test('年级跳转和设置内切换共用校验，保存失败回滚重试，不重写正在玩的题目',async()=>{
 const h=harness();h.ctx.act('grade');await h.pin();
 assert.match(h.sheet.innerHTML,/选择年级/);assert.equal(h.pinStore.calls,1);
 h.disk.fail=true;h.click('year-5');
 assert.equal(h.p.grade,2);assert.equal(h.sheet.hidden,false);assert.match(h.id('note').textContent,/未保存/);
 h.disk.fail=false;h.click('year-5');
 assert.equal(h.persisted().grade,5);assert.equal(h.gate.isParent(),false);
 await h.settings();h.click('grade');h.click('year-6');
 assert.equal(h.pinStore.calls,2);assert.equal(h.p.grade,6);
 assert.equal(h.persisted().spent,2);assert.deepEqual(h.persisted().run,current);
});
test('预算每个整数 0～10 都可保存，保存只改上限，完成会保存并关闭，取消放弃草稿',async()=>{
 const h=harness();await h.settings();
 const run=h.p.run;
 for(let n=0;n<=10;n++){
   h.budget(n);
   assert.equal(h.p.limit,n);assert.equal(h.persisted().limit,n);
   assert.equal(h.p.spent,2);assert.equal(h.p.run,run);assert.deepEqual(h.persisted().run,current);
   assert.equal(value(h.ctx,'leftToday()'),Math.max(0,n-2));
   assert.match(h.id('pg-left').textContent,new RegExp('已用 2 次，还剩 '+Math.max(0,n-2)+' 次'));
   assert.equal(h.sheet.querySelector('[data-act="budget-save"]').disabled,true);
   h.gate.budget(n===0?'less':n===10?'more':'');
   assert.equal(Number(h.id('pg-max').textContent),n);
 }
 h.budget(1,false);h.click('close');assert.equal(h.p.limit,10);
 await h.settings();h.budget(0,'finish');
 assert.equal(h.sheet.hidden,true);assert.equal(h.persisted().limit,0);assert.equal(h.gate.isParent(),false);
 h.ctx.newRun();assert.equal(h.mode(),'fish');assert.equal(h.p.run,run);assert.equal(h.p.spent,2);
});
test('上限为零阻止新局，载入合法边界不改数，越界和非整数旧档回到默认值',()=>{
 for(const n of [0,10,-1,11,1.5,'4',null]){
   const h=harness({initial:{limit:n,run:null}});
   assert.equal(h.p.limit,n===0||n===10?n:3);
   if(n===0){h.ctx.newRun();assert.equal(h.mode(),'dock');assert.equal(h.p.run,null)}
 }
});
test('设置内保存与完成、周报快捷调整的写盘失败都回滚，可保留面板重试',async()=>{
 const h=harness();await h.settings();h.disk.fail=true;
 for(const op of ['save','finish']){
   h.budget(0,op);assert.equal(h.p.limit,3);assert.equal(h.persisted().limit,3);
   assert.equal(h.sheet.hidden,false);assert.ok(h.gate.isParent());
   assert.match(h.id('pg-left').textContent,/未能保存/);
 }
 h.disk.fail=false;h.click('budget-save');assert.equal(h.p.limit,0);
 h.click('family');h.disk.fail=true;
 h.hold(4);h.time(1500);assert.equal(h.p.limit,0);
 assert.match(h.family().parts['#family-tip'].textContent,/未能保存/);
 h.disk.fail=false;h.hold(4);h.time(1500);
 assert.equal(h.p.limit,4);assert.equal(h.persisted().limit,4);assert.equal(h.persisted().spent,2);
 assert.deepEqual(h.persisted().run,current);
});
