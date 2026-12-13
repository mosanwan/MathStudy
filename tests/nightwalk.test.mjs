import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createContext, Script} from 'node:vm';

function script(name) {
  const source = readFileSync(new URL('../prototype/' + name + '.js', import.meta.url), 'utf8');
  return new Script("'use strict';\n" + source, {filename: name + '.js'});
}
const three = createContext({});
script('vendor/three.min').runInContext(three);
const files = ['art','cat3d','adventure','night','festival','nightwalk'].map(script);
const noop = () => {};

// 真实的三维场景、键盘和结算，内存中逐帧推进，不依赖浏览器或显卡。
function setup(index,{festival=index,level=3,quiet=false,unsupported=false,classic=false}={}) {
  const doc=new EventTarget(),keys=new EventTarget(),nodes=new Map();
  const voices=[],sounds=[],pets=[],errors=[];
  let actor,renderer,disposed=0,frame,ms=100,saves=0;
  class Render {
    domElement=new EventTarget();
    renderLists={dispose(){disposed++}};
    constructor(){if(unsupported)throw Error('WebGL unavailable');renderer=this}
    getContext(){return {isContextLost:()=>false}}
    setSize(){}
    render(world,camera){this.scene=world;this.camera=camera}
  }
  function node(id) {
    if(nodes.has(id))return nodes.get(id);
    const style={},tokens=new Set();
    const el={
      style,firstElementChild:{style:{}},prepend:noop,setAttribute:noop,focus:noop,
      querySelector:node,setPointerCapture:noop,getBoundingClientRect:()=>({left:0,top:0,width:180,height:180}),
      classList:{
        add(...names){names.forEach(n=>tokens.add(n))},
        remove(...names){names.forEach(n=>tokens.delete(n))},
        toggle(n,ok){if(ok)tokens.add(n);else tokens.delete(n)},
        contains:n=>tokens.has(n)
      }
    };
    nodes.set(id,el);return el;
  }
  doc.getElementById=node;
  const progress={festival,classic,style:'ginger',hat:'',night:false};
  const ctx=createContext({
    THREE:{...three.THREE,WebGLRenderer:Render},AbortController,progress,document:doc,
    addEventListener:keys.addEventListener.bind(keys),systemActive:true,mode:'festival',reduce:quiet,
    console:{warn:(...args)=>errors.push(args)},scene:{querySelector:node},
    petLevel:()=>level,petEvent:(...args)=>pets.push(structuredClone(args)),equippedOutfit:()=>'bag',
    sound:{play:id=>sounds.push(id)},guide:id=>voices.push(id),talk:id=>voices.push(id),
    swap(mode,html){ctx.finishIsland?.();nodes.clear();ctx.mode=mode;ctx.html=html},
    requestAnimationFrame(fn){frame=fn;return 1},cancelAnimationFrame(){frame=null},
    note:noop,burst:noop,save(){saves++},setTimeout:noop,clearTimeout:noop,
    button:(action,caption)=>'<button data-act="'+action+'">'+caption+'</button>',goHome:noop,back:noop,
    companion:noop,celebrate:(...parts)=>parts.join('')
  });
  files.forEach(f=>f.runInContext(ctx));
  const kitten=ctx.makeKitten3D;
  ctx.makeKitten3D=(...args)=>{
    const pet=kitten(...args);actor=pet.root;ctx.appearance=args;return pet;
  };
  function frames(n) {
    for(let i=0;i<n&&frame;i++){const draw=frame;frame=null;draw(ms+=50)}
  }
  function key(code,down=true){
    const e=new Event(down?'keydown':'keyup',{cancelable:true});
    keys.dispatchEvent(Object.assign(e,{code,key:code==='ShiftLeft'?'Shift':''}));
  }
  function hold(code,n){key(code);frames(n);key(code,false)}
  function go(i){
    const x=new Script('walkPads['+index+']['+i+']').runInContext(ctx),dx=x-actor.position.x;
    if(Math.abs(dx)>.16)hold(dx<0?'ArrowLeft':'ArrowRight',Math.round(Math.abs(dx)/.354));
    if(actor.position.z>3.2)hold('ArrowUp',5);
    frames(1);
    assert.ok(node('nw-tag-'+i).classList.contains('ready'),'zone '+i);
  }
  function use(i){
    go(i);key('Space');frames(index===1?21:10);
  }
  ctx.nightStart(index);frames(1);
  return {ctx,progress,doc,errors,voices,sounds,pets,node,key,frames,go,use,
    get p(){return new Script('nightPuzzle').runInContext(ctx)},
    get renderer(){return renderer},get disposed(){return disposed},get pending(){return !!frame},get saves(){return saves}};
}

test('彩灯街从九盏取灯、挂灯、撤回，再搬运分成三串，首次结算一次',()=>{
  const g=setup(0),{ctx,p,go,use,key,frames}=g;
  assert.deepEqual(g.errors,[]);
  assert.equal(ctx.mode,'nightWalk');assert.ok(g.voices.includes('walk0'));
  assert.deepEqual(ctx.appearance,['ginger','','bag']);
  key('Space');frames(11);assert.ok(g.voices.includes('walkHint'));
  go(1);assert.equal(p.selected,null);
  use(1);assert.equal(p.selected,1);
  assert.deepEqual([...ctx.walkCounts(p)],[4,8,8]);
  ctx.nightWalkAction('nw-undo');assert.equal(p.selected,null);
  use(1);use(1);assert.equal(p.selected,null);assert.equal(p.past.length,0);
  use(1);use(0);assert.deepEqual([...p.counts],[5,8,8]);
  ctx.nightWalkAction('nw-undo');assert.deepEqual([...p.counts],[4,9,8]);
  for(const i of [1,0,2,0,1,0])use(i);
  assert.deepEqual([...p.counts],[7,7,7]);
  assert.equal(ctx.mode,'nightWalk');
  assert.equal(g.progress.festival,1,'过场动画时已解锁，立即退出也不丢成绩');
  key('Space');ctx.nightWalkAction('nw-undo');frames(40);
  assert.equal(ctx.mode,'festWin');assert.equal(g.progress.festival,1);assert.equal(g.saves,1);
  assert.equal(g.disposed,1);assert.equal(g.pending,false);
  assert.deepEqual(g.pets,[['story',{id:'night0'}]]);
  assert.match(ctx.html,/21 ÷ 3 ＝ 7/);
});

test('八步桥错误回弹，使用猫爪分组后，依次跳对六次点亮桥面',()=>{
  const g=setup(1),{ctx,p,use,frames,key,node}=g;
  assert.deepEqual(g.errors,[]);
  assert.equal(ctx.nightWalkAction('festival'),false);
  ctx.nightWalkAction('nw-skill');assert.ok(p.power);
  assert.equal(node('nw-math').innerHTML.match(/<i>/g).length,8);
  use(0);assert.equal(p.step,0);assert.ok(g.voices.includes('jump'));
  g.go(1);key('Space');frames(3);
  g.doc.hidden=true;g.doc.dispatchEvent(new Event('visibilitychange'));frames(80);
  assert.equal(p.step,0);g.doc.hidden=false;frames(20);assert.equal(p.step,1);
  assert.equal(node('hop').classList.contains('armed'),false);
  assert.equal(node('nw-tag-1').classList.contains('ready'),false);
  for(let k=2;k<=6;k++){
    use(ctx.stepChoices(k).indexOf(k*8));
    assert.equal(p.step,k);
  }
  frames(38);
  assert.equal(ctx.mode,'festWin');assert.equal(g.progress.festival,2);assert.match(ctx.html,/8 × 6 ＝ 48/);
  assert.equal(g.disposed,1);assert.equal(g.pending,false);
});

test('烟花台按地垫增减行列，使用描摹，四排九盏自动点燃烟花',()=>{
  const g=setup(2,{quiet:true}),{p,ctx,use,frames}=g;
  assert.deepEqual(g.errors,[]);
  ctx.nightWalkAction('nw-skill');assert.ok(p.power);
  use(0);use(0);assert.equal(p.rows,1);
  use(2);assert.equal(p.cols,4);
  for(let i=0;i<5;i++)use(3);
  use(3);assert.equal(p.cols,9);
  for(let i=0;i<3;i++)use(1);
  assert.equal(p.rows,4);frames(35);
  assert.equal(g.progress.night,true);assert.equal(g.progress.festival,3);
  assert.match(ctx.html,/36 ÷ 9 ＝ 4/);
  assert.equal(g.disposed,1);
});

test('重玩仍会出变式，不重复解锁，低等级用不了灯位描摹',()=>{
  const g=setup(2,{festival:3,level:2}),{ctx,p,use,frames}=g;
  ctx.nightWalkAction('nw-skill');assert.equal(p.power,false);
  assert.ok(p.targetRows>=5&&p.targetRows<=7);
  for(let i=2;i<p.targetRows;i++)use(1);
  for(let i=5;i<9;i++)use(3);
  frames(35);assert.equal(ctx.mode,'festWin');
  assert.equal(g.progress.festival,3);assert.doesNotMatch(ctx.html,/枚爪印/);
});

test('经典模式与 WebGL 降级使用同一套规则，失去上下文沿用进行中的题',()=>{
  for(const config of [{classic:true},{unsupported:true}]){
    const g=setup(1,config);
    assert.equal(g.ctx.mode,'festPlay');assert.equal(g.pending,false);
  }
  const g=setup(1);
  g.use(1);assert.equal(g.p.step,1);
  const p=g.p;
  g.renderer.domElement.dispatchEvent(new Event('webglcontextlost'));
  assert.equal(g.ctx.mode,'festPlay');assert.equal(g.p,p);assert.equal(p.step,1);
  assert.equal(g.disposed,1);assert.equal(g.pending,false);
});

test('点亮后揭晓前失去图形上下文，结算不丢失且只触发一次',()=>{
  const g=setup(0);
  for(const i of [1,0,2,0,1,0])g.use(i);
  assert.equal(g.ctx.mode,'nightWalk');assert.equal(g.p.busy,true);
  const canvas=g.renderer.domElement;
  canvas.dispatchEvent(new Event('webglcontextlost'));
  canvas.dispatchEvent(new Event('webglcontextlost'));
  g.frames(60);
  assert.equal(g.ctx.mode,'festWin');assert.equal(g.pets.length,1);
  assert.equal(g.progress.festival,1);assert.equal(g.disposed,1);
});

test('手指拖动、冲刺、提前退出及重复进入不会遗留按键或旧帧',()=>{
  const g=setup(0),{ctx,key,node,frames}=g;
  key('ShiftLeft');frames(7);assert.ok(g.sounds.includes('rush'));
  node('hop').onpointerdown({preventDefault:noop});frames(2);assert.equal(g.p.selected,1);
  ctx.festivalAction('festival');assert.equal(g.pending,false);
  const n=g.sounds.length;key('Space');frames(50);assert.equal(g.sounds.length,n);
  ctx.nightStart(0);frames(1);
  const stick=node('stick');
  stick.onpointerdown({pointerId:5,clientX:90,clientY:16});frames(6);stick.onpointerup({pointerId:5});
  assert.ok(node('hop').classList.contains('armed'));
  assert.equal(g.p.selected,null);
  ctx.festivalAction('festival');assert.equal(g.disposed,2);assert.equal(g.pending,false);
});
