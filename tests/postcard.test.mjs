import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createContext, Script} from 'node:vm';
import {createHash} from 'node:crypto';

function script(name){
  const source=readFileSync(new URL('../prototype/'+name+'.js',import.meta.url),'utf8');
  return new Script("'use strict';\n"+source,{filename:name+'.js'});
}
const three=createContext({});
script('vendor/three.min').runInContext(three);
const files=['art','cat','garden','cat3d','adventure','room','pals','postcard'].map(script);
const noop=()=>{};

// 只比较相机、模型与实例矩阵，不生成图片或启动浏览器。
function signature(renderer){
  const hash=createHash('sha256');
  const add=a=>hash.update(Array.from(a,n=>Math.round(n*1e6)).join(','));
  add(renderer.camera.matrixWorld.elements);add(renderer.camera.projectionMatrix.elements);
  renderer.scene.updateMatrixWorld();
  renderer.scene.traverseVisible(o=>{
    if(!o.isMesh)return;
    add(o.matrixWorld.elements);
    if(o.morphTargetInfluences)add(o.morphTargetInfluences);
    if(o.isInstancedMesh)add(o.instanceMatrix.array);
  });
  return hash.digest('hex');
}

function setup({quiet=false,solo=false,unsupported=false,stored=null}={}){
  const nodes=new Map(),doc=new EventTarget(),resources=new Set(),seen=new WeakSet();
  const errors=[],events=[],notes=[],voices=[],outfits=[];
  let renderer,frame,last=100,closed=null,saved,draws=0;
  function watch(o){
    if(!o||seen.has(o))return;
    resources.add(o);seen.add(o);
    o.addEventListener('dispose',()=>resources.delete(o));
  }
  class Render {
    domElement=new EventTarget();
    renderLists={dispose:noop};
    constructor(){if(unsupported)throw Error('no GL');renderer=this}
    getContext(){return {isContextLost:()=>false}}
    setSize(){}
    render(world,camera){
      draws++;this.scene=world;this.camera=camera;
      world.traverse(o=>{
        if(o.isInstancedMesh)watch(o);
        watch(o.geometry);watch(o.material);
      });
    }
  }
  function node(id){
    if(id==='pal-toast')return null;
    if(nodes.has(id))return nodes.get(id);
    const el={dataset:{},style:{},prepend:noop,setPointerCapture:noop,
      getBoundingClientRect:()=>({width:752,height:470})};
    nodes.set(id,el);return el;
  }
  doc.getElementById=node;
  const p=stored?structuredClone(stored):{style:'ginger',hat:'',pals:{known:solo?['ginger']:['ginger','milk','silver']}};
  const ctx=createContext({
    THREE:{...three.THREE,WebGLRenderer:Render},document:doc,progress:p,AbortController,reduce:quiet,
    console:{warn:(...args)=>errors.push(args)},mode:'album',systemActive:true,scene:{querySelectorAll:()=>[]},
    button:(action,caption)=>'<button data-act="'+action+'">'+caption+'</button>',back:noop,
    localDay:()=> '2026-12-15',sound:{play:noop},guide:id=>voices.push(id),note:text=>notes.push(text),
    swap(mode,html){ctx.finishIsland?.();ctx.mode=mode;ctx.html=html;nodes.clear()},
    closePostcard(id){closed=id;ctx.swap('album','')},
    save(){saved=structuredClone(p)},
    requestAnimationFrame(fn){frame=fn;return 1},cancelAnimationFrame(){frame=null}
  });
  for(const f of files)f.runInContext(ctx);
  const event=ctx.petEvent,kitten=ctx.makeKitten3D;
  ctx.petEvent=(...args)=>{events.push(structuredClone(args));return event(...args)};
  ctx.makeKitten3D=(...args)=>{outfits.push(args);return kitten(...args)};
  ctx.setupPals(p);
  function frames(n){
    for(let i=0;i<n&&frame;i++){const draw=frame;frame=null;draw(last+=50)}
  }
  function open(id='ginger'){
    assert.equal(ctx.openPostcard(id),true,JSON.stringify(errors));
    assert.equal(ctx.mode,'postcard');
  }
  function act(action){
    assert.equal(ctx.postcardAction(action==='escape'?'escape':'photo-'+action),true,action);
    assert.deepEqual(errors,[]);
  }
  return {ctx,p,open,act,frames,node,doc,errors,events,notes,voices,outfits,resources,
    get renderer(){return renderer},get saved(){return saved},get closed(){return closed},get pending(){return !!frame},
    get view(){return node('postcard').dataset.view},get draws(){return draws}};
}

test('一只猫也能拍，不能移走最后一只或选择未结识的猫，重拍不写入进度',()=>{
  const g=setup({solo:true});
  assert.equal(g.ctx.openPostcard('milk'),false);
  g.open();g.frames(3);assert.ok(g.voices.includes('postcard'));
  g.act('book');assert.equal(g.view,'live');
  g.act('cat-ginger');g.act('cat-milk');g.act('snap');
  assert.equal(g.view,'proof');assert.equal(g.pending,false);
  g.act('escape');assert.equal(g.view,'live');assert.equal(g.saved,undefined);
  g.act('pose-beg');g.act('snap');g.act('save');
  assert.equal(g.p.photos.length,1);
  assert.deepEqual(structuredClone(g.p.photos[0].cats),[{id:'ginger',wear:'',hat:'',pose:'beg'}]);
  assert.equal(g.ctx.postcardAction('festival'),false);
  g.act('escape');g.act('escape');
  assert.equal(g.closed,'ginger');assert.equal(g.pending,false);assert.equal(g.resources.size,0);
});

test('两位伙伴独立选择动作和衣物，重新启动后仍可重绘同一瞬间',()=>{
  const g=setup(),{ctx,p,act,node}=g;
  Object.assign(p.pals.cats.ginger,{hat:'bow',wear:'bag'});
  Object.assign(p.pals.cats.milk,{hat:'flower',wear:'cape'});
  g.open('milk');g.frames(20);act('cat-ginger');act('cat-silver');
  act('pose-nap');act('pick-milk');act('pose-surprised');act('place-moon');
  const glass=node('pc-view');
  glass.onpointerdown({pointerId:3,clientX:280,clientY:200});
  glass.onpointermove({pointerId:8,clientX:900,clientY:320});
  glass.onpointermove({pointerId:3,clientX:75,clientY:144});glass.onpointerup({pointerId:3});
  g.frames(79);
  const live=signature(g.renderer);
  act('snap');act('place-sakura');g.frames(30);assert.equal(signature(g.renderer),live);
  act('save');act('save');assert.equal(g.view,'book');
  const shot=p.photos[0];
  assert.equal(p.photos.length,1);assert.equal(shot.place,'moon');
  assert.ok(shot.yaw>.5&&shot.yaw<.68&&shot.tilt<.3);
  assert.deepEqual(structuredClone(shot.cats),[
    {id:'milk',wear:'cape',hat:'flower',pose:'surprised'},
    {id:'ginger',wear:'bag',hat:'bow',pose:'nap'}
  ]);
  assert.deepEqual(g.events,[['photo',{id:'milk'}],['photo',{id:'ginger'}]]);
  assert.equal(p.pals.cats.ginger.love,2);assert.equal(p.pals.cats.milk.love,2);
  assert.equal(p.pals.cats.silver.love,0);
  p.pals.cats.milk.wear='none';p.pals.cats.ginger.hat='';ctx.save();
  act('escape');act('escape');assert.equal(g.closed,'milk');
  const reopened=setup({stored:g.saved});
  reopened.open('ginger');reopened.act('book');
  assert.deepEqual(reopened.outfits.slice(-2),[['milk','flower','cape'],['ginger','bow','bag']]);
  assert.equal(signature(reopened.renderer),live);
  reopened.act('escape');reopened.act('escape');assert.equal(reopened.resources.size,0);
});

test('相册满 12 张后保留待存合影，取消移除不改变相册，确认后才能补存',()=>{
  const g=setup({quiet:true}),{act,p}=g;
  g.open();
  for(let i=0;i<12;i++){
    act('zoom');act('snap');act('save');act('back');
  }
  assert.equal(g.events.length,1);
  assert.ok(JSON.stringify(p.photos).length<4096);
  act('cat-milk');act('snap');act('save');
  assert.equal(g.view,'proof');assert.equal(p.photos.length,12);
  assert.ok(g.notes.some(text=>text.includes('满')));
  act('book');act('page-7');act('confirm');assert.equal(p.photos.length,12);
  act('delete');act('escape');assert.equal(g.view,'book');assert.equal(p.photos.length,12);
  act('delete');act('confirm');assert.equal(p.photos.length,11);act('back');
  assert.equal(g.view,'proof');act('save');assert.equal(p.photos.length,12);
  assert.equal(p.photos[0].cats.length,2);assert.equal(g.events.length,2);
  act('escape');act('escape');assert.equal(g.resources.size,0);
});

test('确认移除唯一合影，重新进入再拍同一只猫不会重复增加亲密度',()=>{
  const g=setup();g.open();
  for(const op of ['snap','save','delete','confirm','escape'])g.act(op);
  assert.equal(g.saved.photos.length,0);
  const h=setup({stored:g.saved});h.open();h.act('snap');h.act('save');
  assert.equal(h.events.length,0);assert.equal(h.p.pals.cats.ginger.love,2);
});

test('同一时刻退出合影的第二只猫不会留下角色或影子',()=>{
  const g=setup({quiet:true});
  g.open();const solo=signature(g.renderer);
  g.act('cat-silver');assert.notEqual(signature(g.renderer),solo);
  g.act('cat-silver');assert.equal(signature(g.renderer),solo);
  g.act('escape');assert.equal(g.resources.size,0);
});

test('反复切换地点、表情、相册时释放旧资源，后台暂停，丢失上下文后返回手账',()=>{
  const g=setup(),{act,frames}=g;
  g.open();act('cat-silver');
  for(const place of ['room','moon','sakura']){
    act('place-'+place);act('pose-'+(place==='room'?'sit':'rub'));frames(12);
    act('snap');act('save');act('escape');
  }
  g.doc.hidden=true;g.doc.dispatchEvent(new Event('visibilitychange'));
  const n=g.draws;frames(100);assert.equal(g.draws,n);
  g.doc.hidden=false;frames(1);act('book');
  for(let i=0;i<6;i++)act('next');
  assert.equal(g.pending,false);
  g.renderer.domElement.dispatchEvent(new Event('webglcontextlost'));
  assert.equal(g.ctx.mode,'album');assert.equal(g.resources.size,0);
  assert.equal(g.p.photos.length,3);assert.equal(g.ctx.postcardAction('escape'),false);
});

test('低动态模式按需渲染，键盘可调镜头，损坏的存档安全回退',()=>{
  const g=setup({quiet:true});
  const cat={id:'ginger',pose:'bad',hat:1,wear:'bad'};
  g.p.photos=[{},null,{cats:[cat,cat]},{cats:[{id:'other'}]},{cats:[cat],tilt:8,place:'other'}];
  g.open();assert.equal(g.pending,false);
  const glass=g.node('pc-view');
  glass.onkeydown({code:'ArrowLeft',preventDefault:noop});glass.onkeydown({code:'Space',preventDefault:noop});
  g.act('save');assert.equal(g.p.photos.length,2);
  assert.equal(g.p.photos[0].yaw,-.09);
  assert.equal(g.p.photos[1].place,'sakura');assert.equal(g.p.photos[1].tilt,.55);
  assert.equal(g.p.photos[1].cats[0].pose,'wave');
  const h=setup({unsupported:true});
  assert.equal(h.ctx.openPostcard('ginger'),false);assert.equal(h.ctx.mode,'album');
  assert.equal(h.pending,false);
});
