import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createContext, Script } from 'node:vm';

const scripts = ['art', 'fishing'].map(name => {
  const code = readFileSync(new URL('../prototype/' + name + '.js', import.meta.url), 'utf8');
  return new Script("'use strict';\n" + code, { filename: name + '.js' });
});
const old = { text: '4 × 3 ＝ ？', answer: '12', hint: '把四颗莲子看作一组。' };
const question = { ...old, options: ['13', '12', '14'] };
const current = { ...question, grade: 2, topic: 0, difficulty: 0 };
const variant = { text: '4 × 5 ＝ ？', answer: '20', options: ['19', '20', '21'], hint: '按组数。' };

function setup(entries = [current]) {
  const p = {
    grade: 3, difficulty: 1, topic: Array(7).fill(0), limit: 1, spent: 1, trips: Array(7).fill(4),
    review: structuredClone(entries), run: {
      grade: 2, topic: 0, difficulty: 0, qs: [question, variant], started: true,
      index: 0, combo: 0, lives: 3, wrong: []
    }
  };
  const attempts = [], generated = [];
  const empty = () => '';
  const game = createContext({
    mode: 'home', progress: p, turnTimer: null, reviews: 0,
    document: { getElementById: () => ({}) },
    scene: { querySelector: () => ({ classList: { add: empty }, setAttribute: empty }) },
    yearNames: ['', '一年级', '二年级', '三年级'], topics: [[], ['加减'], ['乘除'], ['加减']],
    button: (action, text, cls, attr) => '<button data-act="' + action + '" ' + (attr || '') + '>' + text + '</button>',
    companion: empty, back: empty, goHome: empty, sound: { play: empty }, burst: empty,
    online: { publish: empty }, setTimeout: fn => fn(),
    questQuestion(...args) { generated.push(args); return generated.length === 1 ? question : variant; },
    recordReview() { game.reviews++; },
    recordAttempt(r, right) { attempts.push([r.index, r.wrong.length, right]); },
    swap(mode, html) { game.mode = mode; game.html = html; },
    home() { game.mode = 'home'; },
    save() { game.saved = structuredClone(p); }
  });
  for (const script of scripts) script.runInContext(game);
  p.day = game.localDay();
  const act = action => assert.equal(game.fishAction(action), true, action);
  const choices = () => Array.from(game.html.matchAll(/data-act="(pick-\d)"[^>]*>([^<]+)</g), m => [m[1], m[2]]);
  function answer(value) {
    const found = choices().find(([, v]) => v === value);
    assert.ok(found, '没有找到选项 ' + value);
    act(found[0]);
    return found[0];
  }
  return { p, game, act, choices, answer, attempts, generated };
}

test('首次错答移到最前并覆盖旧记录，最多五题，统计在判题改变状态之前执行', () => {
  const rows = [old, { ...old, text: '4×3＝？' }, ...[1, 2, 3, 4, 5].map(n => ({ ...old, text: '题' + n }))];
  const { p, game, act, attempts } = setup(rows);
  game.fishGame();
  act('catch-0');
  act('catch-0');
  act('catch-2');
  act('catch-1');
  assert.deepEqual(attempts, [[0, 0, false], [0, 1, false], [0, 2, true]]);
  assert.equal(p.review.length, 5);
  assert.deepEqual(game.saved.review[0], current);
  assert.equal(p.review[4].text, '题4');
});

test('原题与同知识点变式均独立答对才显示独立完成，重练期间副本和爪印不变', () => {
  const { p, game, act, answer, attempts, generated } = setup();
  const before = structuredClone(p);
  act('review');
  assert.equal(game.mode, 'review');
  assert.doesNotMatch(game.html, /12|四颗莲子/);
  act('retry-0');
  answer('12');
  assert.equal(game.reviews, 0);
  assert.match(game.html, /原题独立答对/);
  assert.deepEqual(generated, [[2, 0, 0], [2, 0, 0]]);
  act('retry-next');
  assert.ok(game.html.includes(variant.text));
  const choice = answer('20');
  act(choice);
  assert.match(game.html, /换题独立答对/);
  assert.equal(game.reviews, 1);
  assert.equal(game.saved.review[0].practice.done, true);
  game.reviewBack();
  assert.match(game.html, /独立完成/);
  game.reviewBack();
  assert.equal(game.mode, 'home');
  assert.deepEqual(attempts, []);
  assert.deepEqual({ ...p, review: before.review }, before);
});

test('重试和主动提示都保留辅助记录，返回列表后继续变式，不因试错变成独立完成', () => {
  const { game, act, answer } = setup();
  act('dock');
  act('review');
  act('retry-0');
  const missed = answer('14');
  act(missed);
  assert.ok(game.html.includes(old.hint));
  game.reviewBack();
  act('retry-0');
  answer('12');
  assert.match(game.html, /原题看提示后/);
  act('review');
  assert.match(game.html, /换题试试/);
  act('retry-0');
  assert.ok(game.html.includes(variant.text));
  act('retry-hint');
  assert.ok(game.html.includes(variant.hint));
  answer('20');
  assert.match(game.html, /换题看提示后/);
  act('review-back');
  assert.match(game.html, /提示后完成/);
  assert.doesNotMatch(game.html, /掌握|独立完成/);
  act('review-back');
  assert.equal(game.mode, 'dock');
  assert.equal(game.reviews, 1);
});

test('旧档整数、小数和分数无需原选项或年级，补足三个不同数值，答对原题即完成', () => {
  for (const value of ['0', '1', '12', '0.03', '12.4', '1/2', '5/18']) {
    const entry = { ...old, answer: value };
    const { p, game, act, answer, choices, generated } = setup([entry, entry]);
    act('review');
    assert.equal(p.review.length, 1);
    act('retry-0');
    const numbers = choices().map(([, s]) => {
      const [n, d = 1] = s.split('/').map(Number);
      return n / d;
    });
    assert.equal(new Set(numbers).size, 3);
    assert.ok(numbers.every(n => n >= 0 && Number.isFinite(n)));
    answer(value);
    assert.equal(game.reviews, 1);
    assert.deepEqual(generated, []);
    assert.doesNotMatch(game.html, /retry-next/);
  }
});

test('空错题本可以从首页打开和返回', () => {
  const { game } = setup([]);
  game.review();
  assert.equal(game.mode, 'review');
  assert.match(game.html, /还没有错题/);
  assert.equal(game.reviewBack(), true);
  assert.equal(game.mode, 'home');
});
