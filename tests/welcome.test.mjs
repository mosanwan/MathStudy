import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createContext,Script} from 'node:vm';

const script=id=>new Script(readFileSync(new URL('../prototype/'+id+'.js',import.meta.url),'utf8'),{filename:id+'.js'});
const read=(ctx,code)=>new Script(code).runInContext(ctx);
const engine=createContext({});
script('vendor/three.min').runInContext(engine);
const init=['art','cat','garden','lake','questions','slots','shell','fishing','family','night','festival','cat3d',
 'trails','adventure','pals','powers','moveArt','movePlay','album','park','atlas','book','claw','picnicIcons','picnic','picnicCat','welcome'].map(script);
const game=script('game');
const noop=()=>{};
const day='2027-3-15';
const has=(html,name)=>html.includes('data-act="'+name+'"');

// 使用实际场景、模型、页面路由和进度初始化。只替代显卡、浏览器节点、时钟及声音。
function boot({gl='none',saved={},reduce=false,stored}={}){
 const nodes=new Map(),frames=new Map(),effects=[],music=[],cats=[],warn=[];
 let now=100,id=0,raw=stored===undefined?JSON.stringify({done:0,day,...saved}):stored;
 const doc=new EventTarget(),events=new EventTarget();
 function element(){
   const classes=new Set();
   return Object.assign(new EventTarget(),{
     style:{setProperty:noop},dataset:{},firstElementChild:{style:{}},setPointerCapture:noop,remove:noop,
     querySelector(sel){return node([...nodes].find(([,el])=>el===this)?.[0]+' '+sel)},
     append:noop,prepend(el){this.first=el},replaceChildren:noop,animate:()=>({}),
     classList:{add:k=>classes.add(k),remove:k=>classes.delete(k),contains:k=>classes.has(k),
       toggle(k,b){if(b)classes.add(k);else classes.delete(k)}},
     setAttribute(k,v){this[k]=v},getBoundingClientRect:()=>({left:90,top:110,width:600,height:375})
   });
 }
 const node=name=>{if(!nodes.has(name))nodes.set(name,element());return nodes.get(name)};
 doc.getElementById=node;doc.createElement=element;doc.hidden=false;
 doc.documentElement={clientWidth:1200,clientHeight:750};
 const scene=node('scene'),sheet=node('sheet');sheet.hidden=true;
 let html='',view;
 Object.defineProperty(scene,'innerHTML',{get:()=>html,set(value){
   html=value;view=element();
   for(const name of ['wc-cat','pal-meter','.main-cat'])nodes.delete(name);
 }});
 scene.querySelector=sel=>sel==='.wc-view'?view:node(sel);
 scene.querySelectorAll=sel=>sel==='[data-pal-badge]'?[node('badge')]:[];
 const gpu={lost:gl==='lost',fail:gl==='render-error',calls:0,clears:0,created:0};
 class Renderer {
   constructor(){
     if(gl==='blocked')throw Error('mock WebGL unavailable');
     gpu.created++;this.domElement=element();gpu.canvas=this.domElement;
     this.renderLists={dispose(){gpu.clears++}};
   }
   setSize(){}
   getContext(){return {isContextLost:()=>gpu.lost}}
   render(world,camera){
     if(gpu.fail)throw Error('mock render failure');
     gpu.world=world;gpu.camera=camera;gpu.calls++;
     world.updateMatrixWorld();camera.updateMatrixWorld();
   }
 }
 const ctx=createContext({
   document:doc,AbortController,addEventListener:events.addEventListener.bind(events),
   console:{warn:(...args)=>warn.push(args.join(' '))},
   Date:class extends Date{constructor(...args){super(...(args.length?args:[2027,2,15,14]))}},
   localStorage:{getItem:()=>raw,setItem(k,s){raw=s}},
   performance:{now:()=>now},requestAnimationFrame(fn){frames.set(++id,fn);return id},
   cancelAnimationFrame(k){frames.delete(k)},setTimeout:noop,clearTimeout:noop,
   matchMedia:()=>({matches:reduce}),openHouse:()=>false,parentGate:{clear:noop,lock:noop},
   sceneMotion:noop,attachGuide:noop,guide:noop,talk:noop,
   sound:{configure:noop,stopVoice:noop,unlock:noop,resume:noop,pause:noop,
     play:k=>effects.push(k),scene:k=>music.push(k)}
 });
 ctx.window=ctx;
 if(gl!=='none')ctx.THREE={...engine.THREE,WebGLRenderer:Renderer};
 init.forEach(file=>file.runInContext(ctx));
 const make=ctx.makeKitten3D;
 ctx.makeKitten3D=(...look)=>{
   const model=make(...look),update=model.update,actor={look,model,poses:[]};
   cats.push(actor);
   model.update=(...params)=>{actor.poses.push(params[5]?.action);return update(...params)};
   return model;
 };
 game.runInContext(ctx);
 function advance(n=1){
   for(let i=0;i<n;i++){
     now+=50;
     const jobs=[...frames.values()];frames.clear();
     jobs.forEach(f=>f(now));
   }
 }
 function act(name){
   assert.ok(has(html,name),'没有入口 '+name+'　'+scene.dataset.page);
   ctx.act(name);
 }
 function pointer(type,x,y,id=1){
   node('wc-cat')['onpointer'+type]({pointerId:id,clientX:90+x*.5,clientY:110+y*.5,isPrimary:id===1,
     button:0,preventDefault:noop});
 }
 return {ctx,doc,sheet,node,act,advance,pointer,cats,effects,music,warn,gpu,frames,
   p:read(ctx,'progress'),page:()=>scene.dataset.page,html:()=>html,view:()=>view,
   stored:()=>raw,saved:()=>JSON.parse(JSON.stringify(ctx.createSaveSlots('test',read(ctx,'defaults'),ctx.localStorage).current().data)),
   back:()=>ctx.gameBack()};
}
function checkHome(h,flat){
 assert.equal(h.page(),'home');
 assert.equal(h.back(),false,'只有无弹窗的首页将返回键交还系统');
 const html=h.html();
 for(const key of ['roam','park','fish','style','garden','settings'])assert.ok(has(html,key),key);
 for(const old of ['grade','review','map','festival','topics'])assert.equal(has(html,old),false,old);
 assert.doesNotMatch(html,/data-act="level-|荷花湾探险|星灯夜市|错题重练/);
 assert.equal(has(html,'book'),h.p.grade===2);
 assert.equal(has(html,'claw'),!flat);
 assert.equal(has(html,'petcat'),flat);
 assert.equal(html.includes('id="wc-cat"'),!flat);
 assert.match(html,/data-pal-badge/);
 assert.equal(read(h.ctx,'returnToIsland||playViaPark'),false);
}

test('冷启动直达主界面，无 WebGL 也保留主入口和家长设置，其他年级不出现二年级手册',()=>{
 for(const grade of [1,2,3,4,5,6]){
   const h=boot({saved:{grade,done:3,review:[{text:'3 × 4'}]}});
   checkHome(h,true);assert.equal(h.frames.size,0);
   assert.match(h.html(),/小岛地图/);
   assert.equal(has(h.html(),'night-toggle'),false);
   h.act('petcat');assert.equal(h.effects.at(-1),'meow');
   h.act('fish');assert.equal(h.page(),'dock');assert.ok(has(h.html(),'review'));
   assert.ok(has(h.html(),'topics'));assert.equal(h.p.grade,grade);
   h.back();checkHome(h,true);
 }
});
test('首页单个默认档保持简洁，改名或增加档案后显示当前名字与管理入口',()=>{
 const first=boot({stored:null});
 assert.equal(has(first.html(),'saves'),false);
 assert.equal(read(first.ctx,'saveSlots.rename(1,"小花")'),true);
 first.ctx.home();
 assert.ok(has(first.html(),'saves'));
 assert.match(first.html(),/小花/);
 assert.equal(read(first.ctx,'saveSlots.rename(1,"小岛 1")'),true);
 assert.equal(read(first.ctx,'saveSlots.create("宝儿",{...defaults(),grade:4})'),true);
 const second=boot({stored:first.stored(),gl:'ok'});
 checkHome(second,false);
 assert.equal(second.p.grade,4);
 assert.equal(second.p.pals.known.length,1);
 assert.ok(has(second.html(),'saves'));
 assert.match(second.html(),/宝儿/);
 second.ctx.finishIsland();
 assert.equal(read(second.ctx,'saveSlots.switchTo(1)'),true);
 const back=boot({stored:second.stored()});
 checkHome(back,true);
 assert.ok(has(back.html(),'saves'));
 assert.match(back.html(),/小岛 1/);
 assert.doesNotMatch(back.html(),/宝儿/);
});
test('启动时存档损坏，首页显示提示且自动存盘不会覆盖原始内容',()=>{
 const stored='{"version":1,"slots":[';
 const h=boot({stored});
 checkHome(h,true);
 assert.match(h.node('note').textContent,/存档/);
 assert.equal(h.stored(),stored);
 assert.equal(has(h.html(),'saves'),false);
});
test('今日已计次的钓鱼仍能继续，零次与隔日旧局不会显示过期的继续按钮',()=>{
 const run={grade:3,topic:1,index:1,lives:2,difficulty:1,started:true,wrong:[]};
 const h=boot({saved:{grade:2,run,spent:3,limit:0}});
 assert.match(h.html(),/继续钓鱼/);
 h.act('fish');assert.match(h.html(),/继续钓鱼/);
 assert.deepEqual(h.saved().run,run);assert.equal(h.saved().spent,3);
 h.back();assert.match(h.html(),/继续钓鱼/);
 const next=boot({saved:{day:'2027-3-14',run,spent:3,limit:0}});
 assert.doesNotMatch(next.html(),/继续钓鱼/);assert.match(next.html(),/钓鱼码头/);
 assert.equal(next.p.run,null);assert.equal(next.p.spent,0);next.act('fish');assert.match(next.html(),/已暂停/);
});
test('同日用完或超过次数显示码头。关闭设置、应用恢复时刷新名称，不提前清掉昨日旧局',()=>{
 const h=boot({saved:{spent:3,limit:3}});
 assert.match(h.html(),/钓鱼码头/);
 const label=h.node('wc-dock-name');
 h.p.limit=4;h.sheet.hidden=false;h.ctx.closeSheet();
 assert.equal(label.textContent,'去钓鱼');
 h.ctx.setGameActivityActive(false);h.p.limit=1;h.ctx.setGameActivityActive(true);
 assert.equal(label.textContent,'钓鱼码头');
 h.p.run={started:true};h.ctx.refreshPicnicDock();assert.equal(label.textContent,'继续钓鱼');
 h.p.day='2027-3-14';h.ctx.refreshPicnicDock();assert.equal(label.textContent,'去钓鱼');
 assert.ok(h.p.run.started);assert.equal(h.p.spent,3);
 h.p.limit=0;h.ctx.refreshPicnicDock();assert.equal(label.textContent,'钓鱼码头');
});
test('渲染器不可用时出发进入平面地图，手册、昼夜和系统返回不会再次尝试进入小岛',()=>{
 for(const gl of ['blocked','lost']){
   const h=boot({gl,saved:{festival:3}});
   checkHome(h,true);h.act('roam');assert.equal(h.page(),'atlas');assert.ok(has(h.html(),'menu'));
   h.act('book');assert.equal(h.page(),'book');h.back();assert.equal(h.page(),'atlas');
   assert.equal(read(h.ctx,'flatAtlas'),true);
   h.act('visit-sky');assert.equal(h.page(),'atlas');assert.equal(h.saved().night,true);
   h.back();checkHome(h,true);assert.match(h.html(),/wc-night/);assert.equal(h.music.at(-1),'night');
   h.act('night-toggle');assert.equal(h.saved().night,false);assert.doesNotMatch(h.html(),/wc-night/);
   h.act('roam');h.act('menu');checkHome(h,true);assert.equal(h.frames.size,0);
 }
});
test('平面地图仍可进入两组故事关卡，其他年级有提示，非故事入口正常返回',()=>{
 const h=boot();
 for(const id of ['map','festival']){
   h.act('roam');h.act('visit-'+id);assert.equal(h.page(),id);
   h.back();checkHome(h,true);
 }
 const g=boot({saved:{grade:4}});
 g.act('roam');
 for(const id of ['map','festival']){
   g.act('visit-'+id);assert.equal(g.page(),'atlas');assert.match(g.node('note').textContent,/二年级/);
 }
 g.act('visit-fish');assert.equal(g.page(),'dock');g.back();checkHome(g,true);
});
test('从旧小岛和游乐场过渡回首页清除旧来源，手册、伙伴、小屋和游乐场各自回到首页',()=>{
 const h=boot();
 read(h.ctx,'returnToIsland=true;playViaPark=true;home()');checkHome(h,true);
 for(const [id,page] of [['book','book'],['style','album'],['garden','garden'],['park','park'],['fish','dock']]){
   h.act(id);assert.equal(h.page(),page);
   assert.equal(h.back(),true);checkHome(h,true);
 }
});
test('真实野餐场景使用当前猫咪和服装，缩放触摸区分轻触、抚摸、扑蝶，重复点击和取消不会重复奖励',()=>{
 const h=boot({gl:'ok',saved:{style:'silver',hat:'bow',pals:{cats:{silver:{wear:'tie',hat:'bow',love:12}}}}});
 checkHome(h,false);assert.deepEqual(h.warn,[]);
 assert.ok(h.gpu.world.isScene&&h.gpu.camera.isOrthographicCamera&&h.gpu.world.background.isDataTexture);
 assert.ok(h.gpu.world.getObjectByName('湖畔野餐'));
 assert.equal(h.view().first,h.gpu.canvas);assert.equal(h.frames.size,1);
 const cat=h.cats[0];assert.deepEqual(cat.look,['silver','bow','tie']);
 assert.ok(h.gpu.world.children.includes(cat.model.root));
 const love=h.p.pals.cats.silver.love;
 h.pointer('down',370,320);h.pointer('up',373,322);h.advance();
 assert.equal(cat.poses.at(-1),'hello');assert.ok(h.effects.includes('meow'));
 assert.equal(h.p.pals.cats.silver.love,love+2);
 h.node('wc-cat').onclick({detail:1});h.node('wc-cat').onclick({detail:0});
 assert.equal(h.p.pals.pets,1);h.advance(9);
 h.pointer('down',360,270);h.pointer('move',420,267);h.advance();
 assert.equal(cat.poses.at(-1),'hunt');h.pointer('up',367,270);h.advance();
 assert.equal(cat.poses.at(-1),'rub');assert.ok(h.effects.includes('purr'));
 h.advance(9);h.pointer('down',380,277);h.pointer('up',542,287,2);h.pointer('up',542,287);h.advance();
 assert.equal(cat.poses.at(-1),'pounce');assert.ok(h.effects.includes('hop'));
 assert.equal(h.saved().pals.cats.silver.love,love+3);
 h.advance(9);
 for(const type of ['cancel','lostpointercapture']){
   h.pointer('down',355,310);h.node('wc-cat')['on'+(type==='cancel'?'pointercancel':type)]({pointerId:1});
   h.pointer('up',590,330);
 }
 assert.equal(h.effects.filter(k=>k==='hop').length,1);
 h.node('wc-cat').onclick({detail:0});assert.equal(h.p.pals.pets,3);
 h.ctx.finishIsland();
});
test('首页弹窗、隐藏和应用暂停时停绘，复位后不会把中断的拖动当成新操作',()=>{
 const h=boot({gl:'ok',reduce:true});
 for(const flag of [v=>h.sheet.hidden=!v,v=>h.doc.hidden=v,v=>h.ctx.setGameActivityActive(!v)]){
   const frames=h.gpu.calls;
   h.pointer('down',325,322);flag(true);h.advance(3);
   assert.equal(h.gpu.calls,frames);h.node('wc-cat').onclick({detail:0});
   flag(false);h.pointer('up',622,320);h.advance();
   assert.equal(h.gpu.calls,frames+1);assert.equal(h.p.pals.pets,0);
   assert.equal(h.effects.includes('hop'),false);
 }
 h.pointer('down',340,310);h.pointer('up',520,320);h.advance();
 assert.equal(h.cats[0].poses.at(-1),'idle');assert.ok(h.effects.includes('hop'));
 h.ctx.finishIsland();
});
test('首页和游乐场抓抓机各自记住来路，切页释放场景资源、帧和手势，重复进出复用渲染器',()=>{
 const h=boot({gl:'ok'}),pad=h.node('wc-cat'),world=h.gpu.world;
 let mesh;world.traverse(o=>{if(!mesh&&o.isMesh&&!Array.isArray(o.material))mesh=o});
 const resources=[world.background,mesh.geometry,mesh.material],disposed=resources.map(()=>0);
 resources.forEach((o,i)=>o.addEventListener('dispose',()=>disposed[i]++));
 const oldFrame=[...h.frames.values()][0],oldClose=h.ctx.finishIsland;
 h.act('claw');assert.equal(h.page(),'clawLobby');
 assert.deepEqual(disposed,[1,1,1]);assert.equal(h.gpu.clears,1);
 for(const k of ['onpointerdown','onpointermove','onpointerup','onpointercancel','onlostpointercapture','onclick'])assert.equal(pad[k],null);
 const count=h.gpu.calls;oldFrame(1200);oldClose();
 assert.equal(h.gpu.calls,count);assert.equal(h.frames.size,1);assert.equal(h.gpu.clears,1);
 h.back();checkHome(h,false);assert.equal(h.gpu.created,1);assert.notEqual(h.gpu.world,world);
 h.act('park');assert.equal(h.frames.size,0);h.act('claw');h.act('cl-back');
 assert.equal(h.page(),'park');assert.equal(h.frames.size,0);
 h.gpu.lost=true;h.back();checkHome(h,true);assert.equal(h.frames.size,0);
});
test('出发进入真实三岛，菜单和系统返回都回到新主页，每次切换始终只保留一帧',()=>{
 const h=boot({gl:'ok'});checkHome(h,false);
 for(const leave of [()=>h.act('menu'),()=>h.back()]){
   h.act('roam');assert.equal(h.page(),'island',h.warn.join(' '));
   assert.equal(read(h.ctx,'islandIndex'),-1);assert.ok(h.gpu.world.getObjectByName('洞庭三岛'));
   assert.equal(h.frames.size,1);h.advance();leave();
   checkHome(h,false);assert.equal(h.frames.size,1);assert.equal(h.gpu.created,1);
 }
 h.ctx.finishIsland();assert.equal(h.frames.size,0);
});
test('七种绝招在三岛实际构建模型，连按和后台不重复触发，离场释放镜头与动画',()=>{
 const h=boot({gl:'ok'}),p=h.p;
 for(const id of read(h.ctx,'palIds')){
   p.style=id;h.act('roam');
   assert.equal(h.page(),'island',h.warn.join(' '));
   const key=h.node('move-btn'),count=h.effects.filter(n=>n==='move').length;
   key.onpointerdown({preventDefault:noop});key.onclick({detail:0});
   assert.equal(h.effects.filter(n=>n==='move').length,count+1);
   assert.ok(key.disabled);
   h.advance(12);
   assert.equal(h.gpu.camera.zoom,.765);
   assert.ok(h.node('scene').classList.contains('mv-playing'));
   const time=h.node('move-btn b').textContent;
   h.doc.hidden=true;h.advance(40);h.doc.hidden=false;
   assert.equal(h.node('move-btn b').textContent,time);
   assert.equal(h.frames.size,1);
   h.back();checkHome(h,false);
   assert.ok(!h.node('scene').classList.contains('mv-playing'));
 }
 h.ctx.finishIsland();assert.equal(h.frames.size,0);
});
test('实景跳上宝箱后结算一次，冷却跨手账保留，再次施放没有重复星砂',()=>{
 const h=boot({gl:'ok',reduce:true,saved:{limit:0,style:'silver'}});
 const {ctx,node,p}=h;
 const start=()=>{
   h.act('roam');
   node('move-btn').onclick({detail:0});
 };
 const run=()=>{
   const player=h.cats.at(-1).model.root;
   player.position.set(3.05,0,-1.1);
   h.advance(3);
   assert.equal(node('mv-panel').hidden,false);
   node('hop').onclick({detail:0});h.advance(14);
   assert.equal(node('mv-panel').hidden,true);
   assert.match(node('mv-done').textContent,/成功/);
   assert.equal(node('move-btn').disabled,true);
   assert.equal(h.saved().moves.sand,1);assert.equal(p.spent,0);
 };
 read(ctx,'Math.random=()=>.5');
 start();run();
 h.act('style');
 assert.equal(h.page(),'album');
 ctx.act('cast-move');ctx.act('cast-try');
 assert.equal(h.page(),'island');
 assert.equal(node('move-btn').disabled,true);
 assert.ok(!node('scene').classList.contains('mv-playing'));
 h.advance(181);assert.equal(node('move-btn').disabled,false);
 h.back();read(ctx,'roaming.x=0;roaming.z=1.4');
 start();run();ctx.finishIsland();
});

test('首页首帧渲染报错、后续帧异常或上下文丢失，均只回退一次并释放旧页面',()=>{
 const first=boot({gl:'render-error'});
 checkHome(first,true);assert.equal(first.gpu.clears,1);assert.equal(first.frames.size,0);
 for(const issue of ['fail','lost']){
   const h=boot({gl:'ok',saved:{festival:3,night:true}});
   checkHome(h,false);
   const pad=h.node('wc-cat');
   h.gpu[issue]=true;h.advance(5);
   checkHome(h,true);assert.match(h.html(),/wc-night/);assert.equal(h.music.at(-1),'night');
   assert.equal(h.frames.size,0);assert.equal(h.gpu.clears,1);
   assert.equal(h.ctx.finishIsland,null);assert.equal(pad.onpointerdown,null);
   h.act('fish');assert.equal(h.page(),'dock');
 }
});
