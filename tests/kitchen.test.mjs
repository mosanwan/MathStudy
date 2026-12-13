import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {createContext,Script} from 'node:vm';

const read=file=>readFileSync(new URL('../prototype/'+file+'.js',import.meta.url),'utf8');
const source=new Script(['art','cat','garden','pals','kitchen'].map(read).join('\n')+
  '\n({setupPals,catKinds,dishes,defs,catDefs,gardenDefs})');

// 使用游戏本身的背包、等级、奖励与插图。仅替代屏幕、音效和本地写入。
function kitchen({style='ginger',from='garden',bag,food,love=0}={}){
 const nodes={},calls=[],modes=[];
 let markup='';
 const document={getElementById:id=>nodes[id]||null};
 function node(id){
   const classes=new Set(),events={};
   return {
     events,style:{},dataset:{},attributes:{},innerHTML:'',hidden:false,
     classList:{toggle:(k,v)=>v?classes.add(k):classes.delete(k),remove:k=>classes.delete(k),contains:k=>classes.has(k)},
     setAttribute(k,v){this.attributes[k]=v},
     addEventListener(k,f){events[k]=f},
     setPointerCapture(){},
     getBoundingClientRect:()=>id==='kt-work'?{left:70,top:50,width:600,height:375}:
       {left:265,top:214.5,right:475,bottom:319.5}
   };
 }
 const button=(act,text,cls,attrs='')=>'<button data-act="'+act+'" class="'+cls+'" '+attrs+'>'+text+'</button>';
 const ctx=createContext({
   progress:{style,pals:{bag,food,cats:{[style]:{love}}}},mode:from,
   scene:{querySelectorAll:()=>[],querySelector:()=>null},document,button,back:()=>'',localDay:()=>1,
   swap(state,html){
     ctx.mode=state;markup=html;
     for(const [,id] of html.matchAll(/\bid="([^"]+)"/g)){
       assert.ok(!nodes[id],'unique id '+id);
       nodes[id]=node(id);
     }
   },
   sound:{play:()=>{}},burst:()=>{},guide:key=>calls.push(key),talk:key=>calls.push(key),
   save:()=>calls.push('save'),setTimeout:()=>0,clearTimeout:()=>{},
   openHouse(){ctx.mode='garden';calls.push('garden');return true},
   openAlbum(){modes.push(ctx.mode)},
   act(name){calls.push(name);ctx.mode='island'},
   houseServe:i=>calls.push('serve-'+i)
 });
 const lib=source.runInContext(ctx);
 const a=lib.setupPals(ctx.progress);
 const make=ctx.makeDish,pay=ctx.petEvent;
 ctx.makeDish=(p,id)=>{calls.push('make-'+id);return make(p,id)};
 ctx.petEvent=(name,info)=>{calls.push(name+'-'+info.id);return pay(name,info)};
 ctx.openKitchen(from);
 const run=(...args)=>{for(const name of args)assert.equal(ctx.kitchenAction(name),true,name)};
 const add=(...ids)=>run(...ids.map(k=>'kt-add-'+k));
 const stir=()=>run('kt-stir','kt-stir','kt-stir');
 return {a,ctx,lib,nodes,calls,modes,markup,run,add,stir};
}

test('七个伙伴打开最爱食谱，三种成品和原料的图形完整',()=>{
 for(const style of ['ginger','milk','silver','snow','mocha','peach','night']){
   const {lib,nodes,markup,calls}=kitchen({style});
   const favorite=lib.catKinds[style].favorite;
   assert.equal(nodes['kt-menu-'+favorite].attributes['aria-pressed'],'true');
   assert.ok(nodes['kt-say'].textContent.includes(lib.dishes[favorite].name));
   assert.deepEqual(calls,['kitchen']);
   const html=lib.defs+lib.gardenDefs+lib.catDefs+markup+nodes['kt-require'].innerHTML+nodes['kt-bowl'].innerHTML;
   assert.doesNotMatch(html,/undefined|NaN|Infinity/);
   for(const [,id] of html.matchAll(/(?:href="#|url\(#)([\w-]+)/g))assert.ok(html.includes('id="'+id+'"'),id);
 }
});

test('错放、少放、换菜和撤回都不扣库存。正确搅拌三次才记账一次',()=>{
 const {a,calls,nodes,add,run,stir}=kitchen();
 const before=JSON.stringify(a);
 add(0,2);stir();
 assert.ok(calls.includes('dishHint'));
 assert.ok(nodes['kt-hint'].textContent.includes('多了'));
 run('kt-undo','kt-stir','kt-recipe-1');
 add(1,2,2);run('kt-stir','kt-stir','kt-undo','kt-stir');
 assert.equal(JSON.stringify(a),before);
 assert.ok(!calls.some(k=>k.startsWith('make-')));
 add(2);run('kt-bowl','kt-stir');
 assert.equal(JSON.stringify(a),before);
 run('kt-bowl');stir();
 assert.deepEqual([...a.bag],[2,2,1]);assert.deepEqual([...a.food],[0,1,0]);
 assert.equal(a.recipes,2);
 assert.deepEqual(calls.slice(-4),['make-1','bake-1','save','dishOK']);
 assert.equal(calls.filter(k=>k==='save').length,1);
 assert.equal(nodes['kt-qty-2'].textContent,'×1');
 assert.match(nodes['kt-bowl'].innerHTML,/kt-food-1/);
});

test('依次学三道菜，撤回后保留已经做好的点心，退出不扣临时选择',()=>{
 const {a,calls,add,run,stir}=kitchen({bag:[3,3,4]});
 add(0,1);stir();
 run('kt-recipe-1');add(2,1,2);stir();
 run('kt-recipe-2');add(0,1,2,0);stir();
 run('kt-again');add(2);run('escape');
 assert.deepEqual([...a.food],[1,1,1]);assert.equal(a.recipes,7);
 assert.deepEqual([...a.bag],[0,0,1]);
 assert.equal(calls.filter(k=>k==='save').length,3);
 assert.equal(calls.at(-1),'garden');
});

test('蜜桃双份只耗一份食材，先返回小屋再播放进食和加亲密',()=>{
 const {a,ctx,calls,add,run,stir}=kitchen({style:'peach',love:4});
 add(0,0,1,2);stir();
 assert.deepEqual([...a.bag],[0,2,2]);assert.deepEqual([...a.food],[0,0,2]);
 const old=ctx.kitchenAction;
 run('kt-feed');
 assert.deepEqual(calls.slice(-4),['garden','serve-2','feed-2','save']);
 assert.equal(old('kt-feed'),false);
 assert.equal(a.food[2],1);assert.equal(a.cats.peach.love,9);
});

test('背包不足、无成品和库存上限不会误扣。已有成品可以直接吃',()=>{
 const {a,add,run,calls,stir}=kitchen({bag:[0,0,0],food:[0,0,1]});
 add(0);stir();run('kt-feed');
 assert.ok(calls.includes('dishLow'));
 assert.ok(!calls.includes('save'));
 run('kt-recipe-2','kt-feed');
 assert.equal(a.food[2],0);assert.equal(a.cats.ginger.love,2);
 const full=kitchen({food:[99,0,0]});
 full.add(0,1);full.stir();
 assert.deepEqual([...full.a.bag],[2,3,3]);assert.equal(full.a.food[0],99);
 assert.ok(!full.calls.includes('save'));
});

test('从手账来仍回手账，采集使用大地图入口，不拦截重听',()=>{
 const {ctx,modes,run}=kitchen({from:'album'});
 assert.equal(ctx.kitchenAction('narrate'),false);
 run('escape');assert.deepEqual(modes,['album']);
 const second=kitchen();
 second.run('kt-gather');assert.equal(second.calls.at(-1),'roam');
});

test('点小猫能得到下一步提示，提示不替孩子做决定，亲密度满后不再虚报奖励',()=>{
 const {nodes,a,add,stir,run}=kitchen({style:'snow',love:30});
 const check=key=>{
   const before=JSON.stringify(a);
   run('kt-help');
   assert.ok(nodes['kt-'+key].classList.contains('kt-guide'));
   assert.equal(JSON.stringify(a),before);
 };
 check('item-1');add(1);check('item-2');add(0);check('undo');
 run('kt-undo');add(2,2);check('stir');stir();
 assert.doesNotMatch(nodes['kt-hint'].textContent,/\+/);
 check('feed');
 const low=kitchen({bag:[0,0,0]});
 low.run('kt-help');
 assert.ok(low.nodes['kt-gather'].classList.contains('kt-guide'));
});

test('缩放后拖放按碗命中判定，取消和落在外面无效，连续划动可以完成搅拌',()=>{
 const {nodes,a}=kitchen();
 const e=nodes['kt-work'].events;
 function ptr(x,y,kind){
   return {target:{closest:()=>({dataset:{item:kind}})},pointerId:1,isPrimary:true,button:0,clientX:x,clientY:y};
 }
 function drop(item,x,type='pointerup'){
   e.pointerdown(ptr(400,350,item));e.pointermove(ptr(380,300));
   e[type]({...ptr(x,260),type});
 }
 drop('0',200);drop('1',335,'pointercancel');
 assert.equal(nodes['kt-qty-0'].textContent,'×2');assert.equal(nodes['kt-qty-1'].textContent,'×3');
 drop('0',370);drop('1',425);
 assert.equal(nodes['kt-qty-0'].textContent,'×1');assert.equal(nodes['kt-qty-1'].textContent,'×2');
 let stopped=false;
 e.click({detail:1,preventDefault(){},stopPropagation(){stopped=true}});
 assert.ok(stopped);
 e.pointerdown(ptr(300,261));
 for(const x of [420,300,420,300])e.pointermove(ptr(x,261));
 assert.deepEqual([...a.food],[1,0,0]);
});
