import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createContext, Script} from 'node:vm';

const load = name => new Script(readFileSync(new URL('../prototype/' + name + '.js', import.meta.url), 'utf8'),
  {filename: name + '.js'});
const adventure = load('adventure'), game = load('game');
const rules = createContext({});
adventure.runInContext(rules);
const {routes, starsAt} = new Script('({routes, starsAt})').runInContext(rules);
const {travel3, newDelivery, stock, visit3} = rules;

test('自由岛和关卡都有边界，东西两座木桥只能从桥口进入', () => {
  for (const sign of [-1, 1]) {
    const p = {x: 0, z: 0};
    travel3(p, sign*40, sign*20, false);
    assert.deepEqual(p, {x: sign*7.45, z: sign*5.32});
    travel3(p, sign*.2, 0, true);
    assert.equal(p.x, sign*7.45);
    travel3(p, 0, -p.z, true);
    for (let i = 0; i < 17; i++) {
      travel3(p, sign*.4, sign*.4, true);
      assert.ok(Math.abs(p.z) <= 1.66);
    }
    assert.ok(Math.abs(p.x) > 14);
    for (let i = 0; i < 45; i++) travel3(p, sign*.4, sign*.4, true);
    assert.deepEqual(p, {x: sign*29.45, z: sign*5.32});
  }
});

test('从出生点可沿桥面到达每个星星和入口', () => {
  for (const [x,z] of [...starsAt, ...routes]) {
    const p = {x: 0, z: 1.4};
    travel3(p, 0, -p.z, true);
    const steps = Math.ceil(Math.abs(x)/.25) || 1;
    for (let i = 0; i < steps; i++) travel3(p, x/steps, 0, true);
    travel3(p, 0, z, true);
    assert.ok(Math.hypot(p.x-x, p.z-z) < .001, '无法到达 ' + [x,z]);
  }
});

for (const [index,target] of [[0,2],[1,4]]) {
  test('每片 ' + target + ' 颗，穷举叼放状态，库存守恒且所有错放状态都能纠正', () => {
    const start = newDelivery(index), total = target*3;
    assert.equal(start.target, target);
    assert.equal(stock(start), total);
    const key = d => [...d.counts, Number(d.carry)].join(',');
    const seen = new Map([[key(start), start]]), incoming = new Map(), solved = new Set();
    const outcomes = new Set();
    // Map 迭代会访问随后添加的状态。记录每个状态的前驱，随后从通关状态反向搜索。
    for (const [from, state] of seen) {
      for (const spot of [0,1,2,3]) {
        const next = structuredClone(state), result = visit3(next, spot);
        outcomes.add(result);
        const supplies = stock(next);
        assert.ok(supplies >= 0);
        assert.ok(next.counts.every(n => Number.isInteger(n) && n >= 0 && n <= 6));
        assert.equal(next.counts.reduce((a,b) => a+b, 0) + Number(next.carry) + supplies, total);
        if (!result || result === 'full') {
          assert.equal(key(next), from);
          continue;
        }
        assert.equal(next.carry, !state.carry);
        assert.equal(supplies, stock(state) - Number(spot === 3));
        const to = key(next);
        if (!seen.has(to)) seen.set(to, next);
        if (!incoming.has(to)) incoming.set(to, new Set());
        incoming.get(to).add(from);
        assert.equal(result === 'clear', next.counts.every(n => n === target));
        if (result === 'clear') solved.add(to);
      }
    }
    assert.ok(outcomes.has('uneven'));
    if (index === 1) assert.ok(outcomes.has('full'));
    assert.equal(solved.size, 1);
    for (const done of solved) for (const previous of incoming.get(done) || []) solved.add(previous);
    assert.equal(solved.size, seen.size, '存在无法通过重新叼放金珠纠正的状态');
  });
}

// 沿用项目里的 Three.js 坐标、几何和场景树，用空渲染器和手动帧脉冲替代显卡及真实时钟。
const three = createContext({});
load('vendor/three.min').runInContext(three);
const noop = () => {};
class Renderer {
  renderLists = {dispose: noop};
  getContext() { return {isContextLost: () => false}; }
  setSize() {}
  render() {}
}

function setup() {
  const progress = {done: 0, grade: 2, stars: [], style: 'ginger', hat: ''};
  const doc = new EventTarget(), events = new EventTarget(), actors = [], spoken = [], nodes = {};
  const node = () => ({style: {}, firstElementChild: {style: {}}, append: noop,
    classList: {add: noop, remove: noop, toggle: noop}});
  doc.createElement = node;
  doc.getElementById = id => nodes[id] ??= node();
  let now = 100, pending;
  const ctx = createContext({
    progress, reduce: true, mode: 'home', round: null, names: ['暖暖窝','莲子湾','月亮渡'],
    window: events, document: doc, AbortController, addEventListener: events.addEventListener.bind(events),
    scene: Object.assign(new EventTarget(), {prepend: noop, classList:node().classList}), $: doc.getElementById,
    performance: {now: () => now}, requestAnimationFrame(fn) { pending = fn; return 1; },
    cancelAnimationFrame() { pending = null; },
    makeTrails3D: noop, makePond3D: noop,
    makeKitten3D() {
      const root = new three.THREE.Group(), mouth = new three.THREE.Group();
      actors.push(root);
      root.add(mouth);
      return {root, mouth, update: noop};
    },
    sound: {play: noop, unlock: noop}, talk: id => spoken.push(id), guide: noop, note: noop,
    button: noop, back: noop, icon: noop, companion: noop, catName: noop, petLevel: () => 1,
    resetDay: noop, home: noop, save() { ctx.saved = structuredClone(progress); },
    swap(mode, html) { ctx.finishIsland?.(); ctx.mode = mode; ctx.html = html; }
  });
  adventure.runInContext(ctx);
  game.runInContext(ctx);
  ctx.THREE = {...three.THREE, WebGLRenderer: Renderer};
  function enter(index) {
    ctx.finishIsland?.();
    actors.length = 0;
    assert.equal(ctx.openIsland(index), true);
  }
  function frames(n) {
    for (let i = 0; i < n && pending; i++) {
      const draw = pending;
      pending = null;
      draw(now += 50);
    }
  }
  function touch(x,z) { actors[0].position.set(x, 0, z); frames(1); }
  return {ctx, progress, enter, frames, touch, spoken};
}

test('星星只领取一次，离开再进仍记得已收集的星星', () => {
  const {ctx, enter, touch, spoken} = setup();
  for (let run = 0; run < 2; run++) {
    enter(-1);
    for (const [x,z] of starsAt) touch(x,z);
    assert.deepEqual(ctx.saved.stars, Array.from(starsAt, (_,i) => i));
    assert.equal(spoken.filter(id => id === 'allStars').length, 1);
  }
  ctx.finishIsland();
});

test('真实判定循环完成叼放关，重玩同一关不再发爪印', () => {
  const {ctx, enter, touch, frames} = setup();
  for (const [index, amount] of [[0,2],[1,4]]) {
    for (const fresh of [true,false]) {
      enter(index);
      for (const x of [-4.95,0,4.95]) {
        for (let i = 0; i < amount; i++) {
          touch(0,2.7);
          touch(x,-2.1);
        }
      }
      assert.equal(ctx.mode, 'island');
      assert.equal(ctx.saved.done,index+1,'通关动画结束前就要保存爪印');
      frames(30);
      assert.equal(ctx.mode, 'reward');
      assert.equal(ctx.saved.done, index + 1);
      assert.equal(ctx.html.includes('+1 枚爪印'), fresh);
    }
  }
});

test('双猫搭桥时两片不足、五片有余，踩减号调到四片后才通关', () => {
  const {ctx, progress, enter, touch, frames, spoken} = setup();
  progress.done = 2;
  enter(2);
  touch(-1.8,1.15);
  frames(125);
  assert.ok(spoken.includes('threeMore'));
  assert.equal(progress.done, 2);
  touch(5.6,.9); frames(15);
  touch(0,3.7); touch(5.6,.9);
  touch(0,3.7); touch(5.6,.9);
  touch(-1.8,1.15);
  frames(125);
  assert.ok(spoken.includes('threeLess'));
  assert.equal(progress.done, 2);
  touch(-5.6,.9);
  touch(-1.8,1.15);
  frames(125);
  assert.equal(ctx.mode, 'reward');
  assert.equal(ctx.saved.done, 3);
});
