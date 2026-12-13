import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createContext, Script } from 'node:vm';

const scripts = ['questions', 'fishing', 'family'].map(name => new Script(
  "'use strict';\n" + readFileSync(new URL('../prototype/' + name + '.js', import.meta.url), 'utf8'),
  {filename: name + '.js'}
));

function setup() {
  let day = 30, ms = 0, frame;
  const noop = () => {};
  const buttons = [1, 2, 3, 4, 5].map(n => ({
    dataset: {familyLimit: String(n)}, classList: {add: noop, remove: noop},
    setAttribute(name, value) { this[name] = value; },
    setPointerCapture: noop, getBoundingClientRect: () => ({left: 0, top: 0, right: 80, bottom: 80})
  }));
  const nodes = {'#family-tip': {}, '#family-count small': {}, progress: {}};
  const panel = {isConnected: true, querySelectorAll: () => buttons, querySelector: name => nodes[name]};
  const p = {stats: [], spent: 2, limit: 3, day: '2026-12-30', run: {started: true}};
  const game = createContext({
    Date: class extends Date { constructor(...args) { super(...(args.length ? args : [2026, 11, day, 16])); } },
    performance: {now: () => ms}, requestAnimationFrame(fn) { frame = fn; return 1; },
    cancelAnimationFrame() { frame = null; },
    document: new EventTarget(), window: new EventTarget(), scene: {querySelector: () => panel},
    progress: p, mode: 'home', noSave: false, sound: {play: noop},
    yearNames: ['', '一年级', '二年级', '三年级'], goHome: noop, companion: noop, catName: () => '橘子',
    petLevel: () => 2, save() { game.saves++; }, saves: 0,
    swap(mode, html) { game.mode = mode; game.html = html; }
  });
  for (const script of scripts) script.runInContext(game);
  return {game, p, buttons, panel, nodes, tomorrow() { day++; },
    advance(n) { ms += n; const next = frame; frame = null; next?.(); },
    answer(right, topic = 0, wrong = []) { game.recordAttempt({grade: 2, topic, wrong}, right); }
  };
}

test('查看家长页不补造历史或改动旧档，七天缺失记录均标横线', () => {
  const {game, p} = setup();
  delete p.stats;
  assert.equal(game.familyAction('home'), false);
  assert.equal(game.familyAction('family'), true);
  assert.equal(game.mode, 'family');
  assert.equal(game.html.match(/<td>—<\/td>/g).length, 21);
  assert.match(game.html, /还没有副本答题记录/);
  assert.equal(p.stats, undefined);
  assert.equal(game.saves, 0);
});

test('同一道题首错再对只记一道，重练另计，跨年后按首错题数推荐主题', () => {
  const {game, p, answer, tomorrow} = setup();
  answer(false); answer(false, 0, [1]); answer(true, 0, [1, 2]); answer(true);
  game.recordReview();
  assert.deepEqual(structuredClone(p.stats[0]),
    {day: '2026-12-30', answered: 2, correct: 1, reviews: 1, misses: {'2-0': 1}});
  tomorrow(); tomorrow();
  answer(false, 1); answer(false, 1);
  game.family();
  assert.match(game.html, /今天 1\/1/);
  assert.match(game.html, /二年级 · 7～9表内乘除/);
  const {sums} = game.familySummary(game.familyWeek());
  assert.deepEqual(structuredClone(sums), {answered: 4, correct: 1, reviews: 1});
});

test('只保留本地日历最近七天，过期的错题不再影响推荐', () => {
  const {game, p, answer, tomorrow} = setup();
  answer(false);
  for (let i = 0; i < 7; i++) { tomorrow(); answer(true); }
  assert.equal(p.stats.length, 7);
  assert.equal(p.stats.at(-1).day, '2026-12-31');
  game.family();
  assert.match(game.html, /每题第一次就答对了/);
});

const pointer = {pointerId: 6, isPrimary: true, button: 0};
test('按住满 1.5 秒才存档，缩小上限不更改已用次数与在途副本', () => {
  const {game, p, buttons, nodes, advance} = setup();
  game.family();
  const target = buttons[0];
  target.onpointerdown(pointer);
  advance(750);
  assert.equal(nodes.progress.value, 750);
  advance(749);
  assert.equal(p.limit, 3);
  advance(1);
  target.onpointerup(pointer);
  assert.equal(p.limit, 1);
  assert.equal(game.saves, 1);
  assert.equal(p.spent, 2);
  assert.equal(p.run.started, true);
  assert.equal(target['aria-pressed'], 'true');
  assert.equal(new Script('leftToday()').runInContext(game), 0);
});

test('短按、滑出、系统取消、失焦、切后台及离开家长页均不保存', () => {
  const {game, p, buttons, panel, advance} = setup();
  game.family();
  const b = buttons[4];
  for (const cancel of [
    () => b.onpointerup(pointer), () => b.onpointermove({...pointer, clientX: 90, clientY: 20}),
    () => b.onpointercancel(pointer), () => game.window.dispatchEvent(new Event('blur')),
    () => game.document.dispatchEvent(new Event('visibilitychange')), () => { panel.isConnected = false; }
  ]) {
    b.onpointerdown(pointer); advance(1499); cancel(); advance(1000);
    assert.equal(game.saves, 0);
    assert.equal(p.limit, 3);
  }
});

test('空格和回车都可长按，键盘自动重复不重置进度', () => {
  const {game, p, buttons, advance} = setup();
  game.family();
  for (const [key, n] of [[' ', 4], ['Enter', 2]]) {
    const b = buttons[n - 1], e = {key, preventDefault() {}};
    b.onkeydown(e); advance(600); b.onkeydown({...e, repeat: true}); advance(900); b.onkeyup(e);
    assert.equal(p.limit, n);
  }
  assert.equal(game.saves, 2);
});
