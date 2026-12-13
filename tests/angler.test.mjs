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
const files = ['art', 'cat3d', 'adventure', 'family', 'fishing', 'angler'].map(script);
const rules = createContext({});
files.at(-1).runInContext(rules);
const spots = new Script('anglerSpots').runInContext(rules);
const noop = () => {};

test('脚印区互不相交，摇杆经过不提交，逃走的鱼不会再次选中', () => {
  const {anglerMove, anglerSpot} = rules;
  const pos = {x: 0, z: 4.11};
  assert.equal(anglerSpot(pos.x, pos.z, []), -1);
  for (const [i, x] of spots.entries()) {
    anglerMove(pos, x - pos.x, 2.26 - pos.z);
    assert.equal(anglerSpot(pos.x, pos.z, []), i);
    assert.equal(anglerSpot(pos.x, pos.z, [i]), -1);
    assert.equal(anglerSpot(pos.x + 1.5, pos.z, []), -1);
  }
  anglerMove(pos, 999, 999);
  assert.deepEqual(pos, {x: 6.58, z: 4.41});
  anglerMove(pos, -999, -999);
  assert.deepEqual(pos, {x: -6.58, z: 1.62});
});

test('浮漂保留正确选项和一条干扰鱼，不能靠重复使用排除第二条', () => {
  for (const answer of ['0','1/2','2.5']) {
    for (const n of [0, .999]) {
      const r = {qs: [{answer, options:['0','1/2','2.5']}], index:0, wrong:[1]};
      assert.equal(rules.anglerFloat(r), false);
      r.wrong = [];
      assert.equal(rules.anglerFloat(r, () => n), true);
      const before = structuredClone(r.floatHint);
      assert.notEqual(r.qs[0].options[before.skip], answer);
      assert.equal(rules.anglerFloat(r, () => 1 - n), false);
      assert.deepEqual(structuredClone(r.floatHint), before);
    }
  }
});

// 真实场景、角色与按键，内存 DOM 和手动帧脉冲。没有显卡或墙钟依赖。
function setup({quiet=false, power=true, unsupported=false}={}) {
  const doc = new EventTarget(), keys = new EventTarget(), nodes = new Map();
  const clips = [], sounds = [], pets = [], published = [], errors = [];
  let renderer, actor, ready, timer, ms = 100, serial = 0, disposed = 0;
  class Render {
    domElement = new EventTarget();
    renderLists = {dispose() { disposed++; }};
    constructor() {
      if (unsupported) throw Error('no GL');
      renderer = this;
    }
    getContext() { return {isContextLost: () => false}; }
    setSize() {}
    render(world, camera) { this.scene = world; this.camera = camera; }
  }
  function node(id) {
    if (nodes.has(id)) return nodes.get(id);
    const tokens = new Set();
    const el = {
      style: {}, firstElementChild:{style:{}}, prepend:noop, setAttribute:noop, removeAttribute:noop,
      setPointerCapture: noop, getBoundingClientRect: () => ({left:0, top:0, width:180, height:180}),
      classList:{
        add(...list) { list.forEach(t => tokens.add(t)); },
        remove(...list) { list.forEach(t => tokens.delete(t)); },
        toggle(t, active) { if (active) tokens.add(t); else tokens.delete(t); },
        contains(t) { return tokens.has(t); }
      }
    };
    nodes.set(id, el); return el;
  }
  doc.getElementById = node;
  const p = {day:'', spent:0, limit:3, grade:2, topic:Array(7).fill(0), difficulty:0,
    style:'ginger', hat:'', trips:Array(7).fill(0), stats:[], review:[], run:null};
  const ctx = createContext({
    THREE:{...three.THREE, WebGLRenderer:Render}, AbortController,
    addEventListener:keys.addEventListener.bind(keys), document:doc, progress:p,
    console:{warn:(...args)=>errors.push(args)}, mode:'home', turnTimer:null, reduce:quiet, systemActive:true,
    scene:{querySelector(s) { return /^\.fish\d$/.test(s) ? node('ang-fish-'+s.slice(-1)) : node(s); }},
    sound:{play:name=>sounds.push(name)}, online:{publish:(name,data)=>published.push([name,data])},
    button:(action,text)=>'<button data-act="'+action+'">'+text+'</button>', back:noop, goHome:noop,
    note:noop, burst:noop, companion:noop, celebrate:(...parts)=>parts.join(''), petLevel:()=>2,
    catPower:key=>power&&key==='float', equippedOutfit:()=>'bag', petEvent:(...args)=>pets.push(structuredClone(args)),
    guide:(id,play=true)=>{if(play)clips.push(id)}, talk:id=>clips.push(id), explain:()=>'mul',
    yearNames:['','','二年级'],topics:[[],[],['乘法']],courseTitle:()=>'乘法',
    swap(mode, html) {
      ctx.finishIsland?.(); nodes.clear();timer=null;ctx.mode=mode;ctx.html=html;
    },
    save() {ctx.saved=structuredClone(p);},
    requestAnimationFrame(fn) { ready=fn;return 1; }, cancelAnimationFrame() { ready=null; },
    setTimeout(fn) {timer=fn;return 1;},
    questQuestion(){
      const n=++serial,answer=String(n+2);
      const options=[String(n),String(n+1)];
      options.splice([1,0,2,0,1][(n-1)%5],0,answer);
      return {text:n+' + 2 ＝ ？',hint:'接着数。',options,answer};
    }
  });
  for(const file of files)file.runInContext(ctx);
  const kitten = ctx.makeKitten3D;
  ctx.makeKitten3D=(...args)=>{
    const pet=kitten(...args);
    actor=pet.root;ctx.appearance=args;
    return pet;
  };
  function frames(n) {
    for(let i=0;i<n && ready;i++){
      const draw=ready;ready=null;draw(ms+=50);
    }
  }
  function press(code,down=true) {
    const e=Object.assign(new Event(down?'keydown':'keyup',{cancelable:true}),{code,key:code==='ShiftLeft'?'Shift':''});
    keys.dispatchEvent(e);
  }
  function act(action){assert.equal(ctx.fishAction(action),true,action)}
  function go(index) {
    const dx=spots[index]-actor.position.x;
    if(Math.abs(dx)>.1){
      const key=dx<0?'ArrowLeft':'ArrowRight';
      press(key);frames(Math.round(Math.abs(dx)/.332));press(key,false);
    }
    if(actor.position.z>3.2){press('ArrowUp');frames(5);press('ArrowUp',false)}
    frames(1);
    assert.ok(node('ang-fish-'+index).classList.contains('ready'));
  }
  function cast(index) {
    go(index);press('Space');frames(9);assert.equal(ctx.mode,'judging');frames(56);
  }
  act('fish');
  return {p,ctx,act,cast,go,frames,press,node,doc,sounds,pets,published,clips,errors,
    get actor(){return actor},get renderer(){return renderer},get disposed(){return disposed},
    get pending(){return !!ready},advanceTap(){timer?.()}};
}

test('默认摇杆，空扑、位移和点按不占次数，首次落网才交卷，后台不推进', () => {
  const g=setup();
  const {p,ctx,act,frames,press,node,doc}=g;
  act('cast');frames(1);
  assert.match(ctx.html,/id="angler"/);
  assert.deepEqual(ctx.appearance,['ginger','','bag']);
  assert.ok(g.actor.getObjectByName('outfit').children.length);
  assert.deepEqual(g.errors,[]);
  assert.ok(g.clips.includes('angler0'));
  act('catch-0');
  press('Space');frames(12);
  assert.ok(g.clips.includes('anglerHint'));
  assert.equal(p.spent,0);
  const stick=node('stick');
  stick.onpointerdown({pointerId:11,clientX:90,clientY:20});frames(5);
  stick.onpointerup({pointerId:11});
  assert.ok(node('hop').classList.contains('armed'));
  node('hop').onpointerdown({preventDefault:noop});press('Space');frames(3);
  assert.equal(p.spent,0);
  doc.hidden=true;doc.dispatchEvent(new Event('visibilitychange'));frames(70);
  assert.equal(p.spent,0);
  doc.hidden=false;frames(6);
  assert.equal(ctx.mode,'judging');assert.equal(p.spent,1);assert.equal(p.run.index,1);
  ctx.systemActive=false;frames(50);assert.equal(ctx.mode,'judging');
  ctx.systemActive=true;frames(30);assert.equal(ctx.mode,'fish');
  assert.equal(g.published.filter(([id])=>id==='run:answer').length,1);
  act('dock');assert.equal(g.disposed,1);assert.equal(g.pending,false);
  const count=g.sounds.length;press('Space');press('ShiftLeft');
  assert.equal(g.sounds.length,count);
});

for(const difficulty of [0,1,2])test('摇杆完成难度 '+difficulty+'，只发一次奖励且复用场景',()=>{
  const g=setup({quiet:difficulty===1});
  const {p,ctx,act,cast}=g;
  act('tier-'+difficulty);act('cast');g.frames(1);
  const world=g.renderer.scene;
  for(const i of [1,0,2,0,1].slice(0,3+difficulty)){
    cast(i);assert.equal(g.renderer.scene,world);
  }
  assert.equal(ctx.mode,'result');assert.equal(p.run,null);
  assert.equal(p.spent,1);assert.equal(p.trips[2],difficulty+1);
  assert.deepEqual(g.pets,[['catch',{difficulty,grade:2,perfect:true}]]);
  assert.equal(p.stats.at(-1).answered,3+difficulty);
  assert.equal(p.stats.at(-1).correct,3+difficulty);
  assert.equal(g.disposed,1);assert.equal(g.pending,false);
  assert.deepEqual(g.errors,[]);
});

test('浮漂提示可续局，错误鱼不再捕获，切到点按后改对和通关按原局统计',()=>{
  const g=setup(),{ctx,p,act,frames,node,cast}=g;
  act('cast');frames(1);cast(1);
  act('fish-float');
  const flags=()=>[0,1,2].filter(i=>node('ang-fish-'+i).classList.contains('candidate'));
  const marked=flags();assert.equal(marked.length,2);assert.ok(marked.includes(0));
  act('dock');act('cast');frames(1);
  assert.deepEqual(flags(),marked);
  act('fish-float');assert.equal(g.clips.filter(id=>id==='anglerFloat').length,1);
  cast(1);
  assert.equal(p.run.lives,2);assert.equal(p.run.combo,0);
  assert.equal(p.review.length,1);assert.ok(node('ang-fish-1').hidden);
  assert.ok(g.sounds.includes('escape'));assert.equal(p.stats[0].answered,2);
  g.press('Space');frames(12);
  assert.equal(p.run.lives,2);
  act('dock');act('fish-tap');act('cast');
  assert.match(ctx.html,/class="shoal"/);
  act('catch-0');g.advanceTap();act('catch-2');g.advanceTap();
  assert.equal(p.stats[0].answered,3);assert.equal(p.stats[0].correct,2);
  assert.equal(p.spent,1);assert.equal(ctx.mode,'result');
  assert.deepEqual(g.pets,[['recover'],['catch',{difficulty:0,grade:2,perfect:false}]]);
  act('dock');act('fish-stick');act('cast');frames(1);
  assert.match(ctx.html,/id="angler"/);act('dock');
});

test('连续扣光三颗心，没有通关奖励，保留错题与重练成长记录',()=>{
  const g=setup({power:false});
  g.act('cast');g.frames(1);g.act('fish-float');
  assert.equal(g.p.run.floatHint,undefined);
  g.cast(0);g.cast(2);g.cast(1);g.cast(2);
  assert.equal(g.p.run,null);assert.equal(g.p.trips[2],0);
  assert.equal(g.p.review.length,2);assert.deepEqual(g.pets,[['recover']]);
  g.act('review');g.act('retry-0');
  const work=()=>new Script('retry.options.indexOf(retry.q.answer)').runInContext(g.ctx);
  g.act('pick-'+work());g.act('retry-next');g.act('pick-'+work());
  assert.deepEqual(g.pets,[['recover'],['retry']]);assert.equal(g.p.stats[0].reviews,1);
});

test('初始化失败或中途失去 WebGL，沿用同一题和同一份次数退回点按',()=>{
  const noGL=setup({unsupported:true});
  noGL.act('cast');
  assert.match(noGL.ctx.html,/class="shoal"/);
  assert.equal(noGL.p.spent,0);assert.equal(noGL.pending,false);
  const g=setup();g.act('cast');g.frames(1);g.go(1);g.press('Space');g.frames(9);
  assert.equal(g.ctx.mode,'judging');
  g.renderer.domElement.dispatchEvent(new Event('webglcontextlost'));
  assert.equal(g.disposed,1);assert.equal(g.pending,false);
  assert.equal(g.ctx.mode,'fish');assert.match(g.ctx.html,/class="shoal"/);
  assert.equal(g.p.run.index,1);assert.equal(g.p.spent,1);
  g.act('catch-0');g.advanceTap();
  assert.equal(g.p.run.index,2);assert.equal(g.p.spent,1);
});

test('冲刺后起跳，落网前返回或跨天，不把迟到的作答计入下一局',()=>{
  const g=setup();
  g.act('cast');g.frames(1);
  g.press('ShiftLeft');g.frames(6);
  assert.ok(g.sounds.includes('rush'));
  g.press('Space');g.frames(3);g.act('dock');g.frames(22);
  assert.equal(g.p.spent,0);assert.equal(g.p.run,null);assert.equal(g.pending,false);
  g.act('cast');g.frames(1);g.go(1);g.press('Space');
  g.p.day='2000-1-1';g.frames(22);
  assert.equal(g.ctx.mode,'dock');assert.equal(g.p.spent,0);assert.equal(g.pending,false);
  assert.deepEqual(g.published,[]);
});
