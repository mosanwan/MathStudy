import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const script = readFileSync(new URL('../prototype/online.js', import.meta.url), 'utf8');
const create = new Function("'use strict';\n" + script + '\nreturn online;');
const settings = { grade: 2, topic: 0, difficulty: 1 };

function setup() {
  const online = create(), events = [], callbacks = new Map();
  const link = {
    code: '012345',
    send(name, data) { events.push([name, data]); },
    on(name, fn) { callbacks.set(name, fn); return () => callbacks.delete(name); },
    leaveRoom() { events.push('left'); }
  };
  online.use({ openRoom: () => link, joinRoom: code => code === link.code && link });
  return { online, link, events, callbacks };
}

test('单机默认不读取数据，注册后未入房也不发送', async () => {
  const offline = create();
  let read = false;
  offline.publish('run:start', { get grade() { read = true; } });
  assert.equal(read, false);
  assert.equal(offline.offline, true);
  assert.equal(await offline.openRoom(), null);
  assert.equal(await offline.send('run:start', settings), false);
  offline.on('room:question', assert.fail)();
  const { online, events } = setup();
  online.publish('run:start', settings);
  assert.equal(await online.joinRoom(12345), null);
  assert.equal(await online.joinRoom('012345'), '012345');
  assert.deepEqual(events, []);
});

test('白名单过滤字段、索引和类型，离房后停止转发', async () => {
  const { online, events } = setup();
  assert.equal(await online.openRoom(), '012345');
  assert.equal(online.offline, false);
  const valid = [['run:start', settings], ['run:answer', { index: 0, choice: 2 }], ['run:finish', { completed: true }]];
  for (const [name, data] of valid) online.publish(name, { ...data, extra: 'discard' });
  for (const [name, data] of [
    ['chat', {}], ['run:start', { ...settings, grade: 7 }], ['run:start', { ...settings, topic: 0.5 }],
    ['run:start', { ...settings, difficulty: '1' }], ['run:answer', { index: -1, choice: 0 }],
    ['run:answer', { index: 1, choice: 3 }], ['run:finish', { completed: 1 }]
  ]) assert.equal(await online.send(name, data), false);
  assert.equal(await online.leaveRoom(), true);
  online.publish('run:start', settings);
  assert.deepEqual(events, [...valid, 'left']);
});

test('接收算式和判分，过滤聊天内容，取消订阅后忽略迟到消息', async () => {
  const { online, callbacks } = setup(), received = [];
  await online.openRoom();
  const off = online.on('room:question', data => received.push(data));
  online.on('chat', assert.fail);
  assert.equal(callbacks.size, 1);
  const question = { index: 0, text: '3 × 4 ＝ ？', options: ['7', '8', '12'] };
  const emit = callbacks.get('room:question');
  emit({ ...question, text: '聊天' });
  emit({ ...question, answer: '12' });
  off(); off(); emit(question);
  const result = { index: 0, correct: true, score: 1 };
  online.on('room:result', data => received.push(data));
  callbacks.get('room:result')(result);
  await online.leaveRoom();
  assert.equal(callbacks.size, 0);
  assert.deepEqual(received, [question, result]);
});

test('断线、异常和异步失败不影响游戏', async () => {
  const { online, link } = setup();
  await online.openRoom();
  for (const failing of [() => { throw Error(); }, () => Promise.reject(Error())]) {
    link.send = failing;
    assert.doesNotThrow(() => online.publish('run:start', settings));
    assert.equal(await online.send('run:start', settings), false);
  }
  online.use(null);
  assert.equal(online.offline, true);
});

test('入房过程中退出，迟到的连接被关闭', async () => {
  const { online, link, events } = setup();
  let resolve;
  online.use({ openRoom: () => new Promise(done => { resolve = done; }) });
  const pending = online.openRoom();
  await online.leaveRoom();
  resolve(link);
  assert.equal(await pending, null);
  assert.deepEqual(events, ['left']);
  assert.equal(online.offline, true);
});
