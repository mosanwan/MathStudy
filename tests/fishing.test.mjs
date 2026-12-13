import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createContext, Script } from 'node:vm';

// 使用真实绘图工具，确保生成鱼群和气泡时的字符串拼接也能运行。
const scripts = ['art', 'pals', 'powers', 'fishing'].map(name => {
  const file = new URL('../prototype/' + name + '.js', import.meta.url);
  return new Script("'use strict';\n" + readFileSync(file, 'utf8'), { filename: name + '.js' });
});

function setup(limit = 3) {
  const p = {
    day: '', spent: 0, limit, grade: 2, topic: Array(7).fill(0), difficulty: 0,
    trips: Array(7).fill(0), run: null, review: []
  };
  let day = 31, number = 0, pending;
  const empty = () => '';
  const nodes = new Map(), sounds = [], voices = [];
  function node(id) {
    if (!nodes.has(id)) nodes.set(id, { classList: new Set(), setAttribute: empty });
    return nodes.get(id);
  }
  const game = createContext({
    progress: p, mode: 'home', turnTimer: null,
    Date: class extends Date { constructor() { super(2026, 11, day, 12); } },
    document: { getElementById: node },
    scene: { querySelector: s => /^\.fish[012]$|^\.cat-raft$|^\.fishing-top (div|span)$/.test(s) ? node(s) : null },
    sound: { play: name => sounds.push(name) }, online: { publish: empty },
    fishVoice(event, r, q) { voices.push([event, r.lives, r.combo, q.text]); },
    goHome: empty, back: empty, companion: empty, note: empty, burst: empty,
    yearNames: ['', '一年级', '二年级', '三年级'], topics: [[], ['加减'], ['乘除'], ['加减']],
    courseTitle: () => '乘除', petLevel: () => 1,
    button: (_, caption) => caption, celebrate: (...parts) => parts.join(''),
    swap(mode, html) { pending = null; nodes.clear(); game.mode = mode; game.html = html; },
    save() { game.saved = structuredClone(p); },
    setTimeout(fn, delay) { pending = fn; game.delay = delay; return 1; },
    // 固定第 2 条鱼正确，保留每题不同的题干，便于核对错题记录。
    questQuestion() {
      const n = ++number;
      return { text: n + ' + 1 ＝ ？', answer: String(n + 1), options: [n, n + 1, n + 2].map(String), hint: '接着数。' };
    }
  });
  for (const script of scripts) script.runInContext(game);
  const act = action => assert.equal(game.fishAction(action), true);
  const answer = (i = 1) => {
    act('catch-' + i);
    assert.equal(game.mode, 'judging');
    pending();
  };
  act('fish');
  return { p, game, act, answer, nodes, voices, sounds, finish: () => pending?.(), tomorrow() { day++; } };
}

test('答对后跃出水面并显示算式，答错显示扣心和中断连对，语音仅触发一次', () => {
  const { p, game, act, answer, nodes, voices, sounds, finish } = setup();
  act('cast');
  const [first, second, third] = p.run.qs;
  answer();
  act('catch-1');
  assert.ok(nodes.get('.fish1').classList.has('got'));
  assert.ok(nodes.get('.cat-raft').classList.has('catch-hit'));
  assert.match(nodes.get('catch-feedback').innerHTML, /连续答对 2 题！/);
  assert.match(nodes.get('catch-feedback').innerHTML, /2 \+ 1 ＝ 3/);
  assert.ok(game.delay >= 1200);
  finish();
  act('catch-0');
  act('catch-2');
  assert.ok(nodes.get('.fish0').classList.has('miss'));
  assert.ok(nodes.get('.cat-raft').classList.has('catch-miss'));
  const html = nodes.get('catch-feedback').innerHTML;
  assert.match(html, /失去 1 颗心/);
  assert.match(html, /剩余 2 颗心 · 连对 2 题中断/);
  assert.match(html, /heart-left/);
  assert.match(html, /catch-splash/);
  assert.ok(game.delay >= 2000);
  assert.equal(sounds.at(-1), 'escape');
  finish();
  assert.equal(game.mode, 'fish');
  assert.ok(game.html.includes(third.hint));
  assert.deepEqual(voices, [
    ['start', 3, 0, first.text], ['right', 3, 1, first.text],
    ['right', 3, 2, second.text], ['wrong', 2, 0, third.text]
  ]);
});

test('最后一颗心用完先说明本局结束，再进入结算，切页清理反馈', () => {
  const { game, act, answer, nodes, finish } = setup();
  act('cast');
  answer(0); answer(2); answer();
  act('catch-0');
  assert.match(nodes.get('catch-feedback').innerHTML, /剩余 0 颗心 · 本局结束/);
  assert.ok(game.delay >= 2400);
  finish();
  assert.equal(game.mode, 'result');
  assert.ok(!nodes.has('catch-feedback'));
  assert.match(game.html, /本局结束啦/);
  assert.match(game.html, /这趟没有爪印/);
});

test('进入与退出不收费，首答才计次，判题时连点和续局不重复计次', () => {
  const { p, game, act, answer } = setup(1);
  act('cast');
  assert.equal(game.mode, 'fish');
  assert.equal(p.spent, 0);
  act('dock');
  assert.equal(p.run, null);
  act('cast');
  act('catch-1');
  act('catch-0');
  assert.equal(game.saved.spent, 1);
  assert.equal(p.run.index, 1);
  assert.equal(p.run.lives, 3);
  act('dock');
  act('cast');
  assert.equal(p.run.index, 1);
  answer();
  answer();
  assert.equal(p.spent, 1);
  assert.equal(p.trips[2], 1);
});

test('同题连续错两次，只收录一条错题，重复点错鱼不扣心，跨题第三错失败', () => {
  const { p, game, act, answer } = setup();
  act('cast');
  const run = p.run;
  answer(0);
  assert.equal(p.spent, 1);
  assert.equal(run.lives, 2);
  act('catch-0');
  assert.equal(game.mode, 'fish');
  assert.equal(run.lives, 2);
  answer(2);
  assert.equal(run.lives, 1);
  assert.equal(p.review.length, 1);
  answer();
  assert.equal(run.combo, 1);
  answer(0);
  assert.equal(run.lives, 0);
  assert.equal(run.combo, 0);
  assert.equal(p.review.length, 2);
  assert.equal(p.review[0].text, run.qs[1].text);
  assert.equal(game.mode, 'result');
  assert.equal(game.saved.run, null);
  assert.equal(p.spent, 1);
  assert.equal(p.trips[2], 0);
});

for (const [tier, size, pay] of [[0, 3, 1], [1, 4, 2], [2, 5, 3]]) {
  test('难度 ' + tier + ' 完成 ' + size + ' 题，结算一次，获得 ' + pay + ' 枚爪印', () => {
    const { p, game, act, answer } = setup();
    act('tier-' + tier);
    act('cast');
    assert.equal(p.run.qs.length, size);
    for (let i = 0; i < size; i++) {
      assert.equal(p.trips[2], 0);
      answer();
    }
    assert.equal(game.mode, 'result');
    act('catch-1');
    assert.equal(p.run, null);
    assert.equal(p.spent, 1);
    assert.equal(p.trips[2], pay);
    assert.equal(game.saved.trips[2], pay);
    assert.equal(game.saved.moves.sand,[3,4,6][tier]);
    assert.match(game.html,/星砂 \+/);
  });
}

test('失误后钓鱼通关只有基础星砂，失败和重进结算都不额外奖励',()=>{
 const {game,p,act,answer}=setup();
 act('cast'); answer(0);answer();answer();answer();
 assert.equal(game.saved.moves.sand,2);
 act('dock');act('cast');
 answer(0);answer(2);answer();answer(0);
 assert.equal(game.mode,'result');
 assert.equal(game.saved.moves.sand,2);
 assert.equal(p.spent,2);
});

test('同一天各年级共享次数，达到上限后不能再开局', () => {
  const { p, game, act, answer } = setup(2);
  for (const grade of [2, 3]) {
    p.grade = grade;
    act('dock');
    act('cast');
    answer(); answer(); answer();
    assert.equal(p.trips[grade], 1);
  }
  act('dock');
  act('cast');
  assert.equal(p.spent, 2);
  assert.equal(p.run, null);
  assert.equal(game.mode, 'dock');
});

test('跨年后点击旧局末题会作废旧局并重置额度，保留爪印和错题', () => {
  const { p, game, act, answer, tomorrow } = setup(1);
  p.trips[2] = 4;
  act('cast');
  answer(0); answer(); answer();
  assert.equal(p.spent, 1);
  tomorrow();
  act('catch-1');
  assert.equal(game.mode, 'dock');
  assert.equal(game.saved.day, '2027-1-1');
  assert.equal(game.saved.spent, 0);
  assert.equal(game.saved.run, null);
  assert.equal(p.trips[2], 4);
  assert.equal(p.review.length, 1);
  act('cast');
  assert.equal(p.run.index, 0);
  assert.equal(p.run.lives, 3);
  answer();
  assert.equal(p.spent, 1);
});
test('家长将次数设为零时暂停新局，跨天仍暂停，改为十次后恢复',()=>{
  const {p,act,game,tomorrow}=setup(0);
  assert.match(game.html,/已暂停/);
  act('cast');assert.equal(p.run,null);assert.equal(p.spent,0);
  tomorrow();act('cast');assert.equal(p.run,null);assert.equal(p.spent,0);
  p.limit=10;act('fish');assert.match(game.html,/10 \/ 10/);act('cast');assert.ok(p.run);
});
test('降低次数不取消已经计次的本局，完成后不能续开，上调只增加差额',()=>{
  const {p,act,game,answer}=setup(3);
  act('cast');answer();assert.equal(p.spent,1);
  act('dock');p.limit=0;act('fish');assert.match(game.html,/继续钓鱼/);
  act('cast');answer();answer();assert.equal(p.spent,1);assert.equal(p.run,null);
  act('dock');act('cast');assert.equal(p.run,null);
  p.limit=5;act('fish');assert.match(game.html,/4 \/ 5/);
});
