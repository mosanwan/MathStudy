import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createContext, Script} from 'node:vm';

const scripts = ['art', 'garden', 'festival'].map(name => new Script(
  "'use strict';\n" + readFileSync(new URL('../prototype/' + name + '.js', import.meta.url), 'utf8'),
  {filename: name + '.js'}
));

function setup() {
  const empty = () => '';
  const node = {querySelector: () => null};
  const progress = {festival: 0, night: false, done: 2, trips: [0, 1, 2], owned: []};
  const game = createContext({
    progress, mode: 'festival', reduce: true, document: {getElementById: () => node},
    scene: {querySelector: () => node}, sound: {play: empty}, note: empty, burst: empty,
    guide: empty, talk: empty, lampMotion: empty, nightScene: empty, catArt: empty, lantern: empty, back: empty,
    setTimeout: empty, clearTimeout: empty, button: (_, label) => label,
    celebrate: (...parts) => parts.join(''), save() { game.saved = structuredClone(progress); },
    swap(mode, html) { game.mode = mode; game.html = html; }
  });
  for (const script of scripts) script.runInContext(game);
  return Object.assign(game, new Script('({puzzle: () => nightPuzzle, totals})').runInContext(game));
}

test('彩灯街首玩和各重玩布局都能平分 21 盏灯，移动保留可撤回的快照', () => {
  const game = setup();
  const starts = [[4,9,8], [8,5,8], [6,6,9], [9,4,8]];
  for (const [i, expected] of starts.entries()) {
    const p = game.newPuzzle(0, i > 0, () => Math.max(i - 1, 0) / 3);
    assert.deepEqual([...p.counts], expected);
    assert.equal(game.puzzleDone(p), false);
    for (let k = 0; k < 3 && !game.puzzleDone(p); k++) {
      const before = [...p.counts];
      assert.equal(game.moveLight(p, before.findIndex(n => n > 7), before.findIndex(n => n < 7)), true);
      assert.deepEqual([...p.past.at(-1)], before);
      assert.equal(p.counts.reduce((a, b) => a + b), 21);
    }
    assert.deepEqual([...p.counts], [7,7,7]);
    assert.equal(game.puzzleDone(p), true);
  }
});

test('灯串不能自移、从空串取灯或超过十盏，拒绝后不改变历史', () => {
  const game = setup(), p = game.newPuzzle(0);
  p.counts = [0, 10, 9];
  for (const [a,b] of [[2,2],[0,2],[2,1]]) assert.equal(game.moveLight(p,a,b), false);
  assert.deepEqual(p.counts, [0,10,9]);
  assert.equal(p.past.length, 0);
});

test('八步桥每步只有一个正确落点，烟花台须同时满足每排灯数和排数', () => {
  const game = setup();
  for (let i = 0; i < 4; i++) {
    const random = () => Math.max(i - 1, 0) / 3;
    const bridge = game.newPuzzle(1, i > 0, random), wall = game.newPuzzle(2, i > 0, random);
    assert.equal(bridge.jumps, 6 + i);
    assert.equal(wall.targetRows, 4 + i);
    for (let k = 1; k <= bridge.jumps; k++) {
      assert.equal(game.puzzleDone(bridge), false);
      const choices = game.stepChoices(k);
      assert.equal(choices.length, 3);
      assert.equal(new Set(choices).size, 3);
      assert.ok(choices.includes(8 * k));
      bridge.step++;
    }
    assert.equal(game.puzzleDone(bridge), true);
    assert.equal(game.puzzleDone(wall), false);
    wall.rows = wall.targetRows;
    assert.equal(game.puzzleDone(wall), false);
    wall.cols = 9;
    assert.equal(game.puzzleDone(wall), true);
    wall.rows++;
    assert.equal(game.puzzleDone(wall), false);
  }
});

test('只奖励按顺序首次完成的关卡，全部通关才解锁夜景', () => {
  const game = setup(), p = game.progress;
  for (const i of [-1,1,2,3]) assert.equal(game.awardNight(p,i), false);
  for (let i = 0; i < 3; i++) {
    assert.equal(game.awardNight(p,i), true);
    assert.equal(game.awardNight(p,i), false);
    assert.equal(p.festival, i + 1);
    assert.equal(p.night, i === 2);
  }
  p.night = false;
  assert.equal(game.awardNight(p,2), false);
  assert.equal(p.night, false);
});

test('夜市累计爪印为 0、1、3、6，与荷花湾和副本奖励相加', () => {
  const game = setup();
  for (const [count, earned] of [0,1,3,6].entries()) {
    game.progress.festival = count;
    assert.equal(game.festivalPaws(count), earned);
    assert.equal(game.totals(), 2 + 3 + earned);
  }
});

test('用游戏动作完成三关，选错落点不前进，复玩刷新机关且不重复奖励', () => {
  const game = setup(), act = name => game.festivalAction('night-' + name);
  act('home'); act('toggle');
  assert.equal(game.progress.night, false);
  act('level-2');
  assert.equal(game.puzzle(), null);
  act('level-0'); act('row-1'); act('row-0'); act('undo');
  assert.deepEqual([...game.puzzle().counts], [4,9,8]);
  for (const i of [1,1,2]) { act('row-' + i); act('row-0'); }
  act('light');
  assert.equal(game.saved.festival, 1);
  assert.match(game.html, /\+1 枚爪印/);
  act('level-1'); act('jump-7');
  assert.equal(game.puzzle().step, 0);
  for (let k = 1; k <= 6; k++) act('jump-' + 8*k);
  assert.equal(game.saved.festival, 2);
  assert.match(game.html, /\+2 枚爪印/);
  act('level-2');
  for (let k = 0; k < 4; k++) act('cols-plus');
  act('rows-plus'); act('rows-plus'); act('light');
  assert.equal(game.saved.night, true);
  assert.match(game.html, /\+3 枚爪印/);
  const total = game.totals();
  act('level-1');
  const jumps = game.puzzle().jumps;
  assert.ok(jumps >= 7 && jumps <= 9);
  for (let k = 1; k <= jumps; k++) act('jump-' + 8*k);
  assert.equal(game.mode, 'festWin');
  assert.equal(game.saved.festival, 3);
  assert.doesNotMatch(game.html, /\+\d+ 枚爪印/);
  assert.equal(game.totals(), total);
});
