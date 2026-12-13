import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createContext, Script} from 'node:vm';

const script = new Script("'use strict';\n" +
  readFileSync(new URL('../prototype/sound.js', import.meta.url), 'utf8') +
  '\nsound;', {filename: 'sound.js'});
const clips = new URL('../voice/clips/', import.meta.url);
const readClip = id => readFileSync(new URL(id + '.mp3', clips));

test('每条本地台词都有非空音频且含 MP3 文件头', () => {
  const lines = JSON.parse(readFileSync(new URL('../voice/lines.json', import.meta.url), 'utf8').replace(/^\uFEFF/, ''));
  const ids = Object.keys(lines).sort();
  assert.ok(ids.length);
  for (const id of ids) {
    assert.ok(lines[id].trim(), id);
    const audio = readClip(id);
    assert.ok(audio.length > 1024, id);
    assert.ok(audio.toString('ascii', 0, 3) === 'ID3' || (audio.readUInt16BE() & 0xffe0) === 0xffe0, id);
  }
});

// 模拟混音图和解码队列。只观察增益的目标值，不依赖墙钟或音频设备。
function setup() {
  let engine, tick;
  const queue = [], played = [], oscillators = [], narration = [];
  const voiceBank = {nice: readClip('nice').toString('base64'), warn: readClip('warn').toString('base64'), broken: '!!'};
  const param = () => ({
    value: 1, cancelScheduledValues() {},
    setTargetAtTime(v) { this.value = v; }, setValueAtTime(v) { this.value = v; },
    linearRampToValueAtTime(v) { this.value = v; }, exponentialRampToValueAtTime(v) { this.value = v; }
  });
  class Node {
    connect(to) { this.output = to; return to; }
    disconnect() { this.output = null; }
    stop() { this.stopped = true; }
  }
  class AudioContext {
    constructor() { engine = this; }
    state = 'running';
    destination = new Node();
    currentTime = 5;
    createGain() { return Object.assign(new Node(), {gain: param()}); }
    createOscillator() {
      return Object.assign(new Node(), {frequency: param(), start() { oscillators.push(this); }});
    }
    createBufferSource() {
      return Object.assign(new Node(), {start() { played.push(this); }});
    }
    decodeAudioData(bytes) {
      return new Promise((resolve, reject) => queue.push({bytes: Buffer.from(bytes), resolve, reject}));
    }
    async suspend() { this.state = 'suspended'; this.onstatechange?.(); }
    async resume() { this.state = 'running'; this.onstatechange?.(); }
  }
  const sound = script.runInContext(createContext({
    window: {AudioContext}, atob, voiceBank, onNarration: active => narration.push(active),
    setInterval(fn) { tick = fn; return 1; }, clearInterval() { tick = null; }
  }));
  sound.unlock();
  async function say(id) {
    const first = queue.length;
    const done = sound.say(id);
    if (queue.length > first) {
      assert.deepEqual(queue[first].bytes, readClip(id));
      queue[first].resolve({id});
    }
    await done;
  }
  return {sound, say, queue, played, oscillators, narration,
    step() { engine.currentTime += 0.3; tick?.(); }};
}

function level(source) {
  let gain = 1;
  for (let node = source.output; node; node = node.output) {
    if (node.gain) gain *= node.gain.value;
  }
  return gain;
}

test('两次解码逆序完成，只有最新一句能出声，旧请求失败也不打断新句', async () => {
  for (const fails of [false, true]) {
    const {sound, queue, played, narration} = setup();
    const first = sound.say('nice'), second = sound.say('warn');
    queue[1].resolve({id: 'warn'});
    await second;
    if (fails) queue[0].reject(new Error('坏音频'));
    else queue[0].resolve({id: 'nice'});
    await first;
    assert.deepEqual(played.map(node => node.buffer.id), ['warn']);
    assert.ok(played[0].output);
    assert.equal(narration.at(-1), true);
  }
});

test('重复朗读复用解码结果，旧结束回调不能把新句切断', async () => {
  const {sound, say, queue, played, narration} = setup();
  await say('nice');
  const stale = played[0].onended;
  await say('nice');
  assert.equal(queue.length, 1);
  assert.equal(played.length, 2);
  assert.ok(played[0].stopped);
  assert.equal(played[0].output, null);
  stale();
  assert.equal(narration.at(-1), true);
  sound.stopVoice();
  sound.stopVoice();
  assert.ok(played[1].stopped);
  assert.equal(narration.at(-1), false);
});

test('朗读压低配乐，短音效不抢占，关闭再开启配乐后依然压低，读完恢复', async () => {
  const {sound, say, played, oscillators, narration, step} = setup();
  const initial = level(oscillators[0]);
  assert.ok(initial > 0);
  await say('nice');
  const lowered = level(oscillators[0]);
  assert.ok(lowered > 0 && lowered < initial / 2);
  sound.play('tap');
  assert.equal(level(oscillators[0]), lowered);
  sound.configure({music: 0});
  assert.ok(played[0].output);
  const first = oscillators.length;
  sound.configure({music: 45});
  step(); // 重启后的第一拍可能是延音。
  assert.equal(level(oscillators[first]), lowered);
  played[0].onended();
  assert.equal(narration.at(-1), false);
  assert.equal(level(oscillators[first]), initial);
});

test('语音单独开关，调整语音音量不重播，调至零立即停止', async () => {
  const {sound, say, played, queue} = setup();
  sound.configure({effects: 0, music: 0, voice: 90});
  await say('nice');
  const original = level(played[0]);
  sound.configure({voice: 30});
  assert.ok(level(played[0]) > 0 && level(played[0]) < original);
  assert.equal(played.length, 1);
  sound.configure({voice: 0});
  assert.ok(played[0].stopped);
  await sound.say('warn');
  assert.equal(queue.length, 1);
  sound.configure({voice: 75});
  assert.equal(played.length, 1);
  await say('nice');
  assert.equal(played.length, 2);
});

test('切后台停止当前语音，回到前台仅响应新的朗读请求', async () => {
  const {sound, say, played, queue, narration} = setup();
  await say('nice');
  sound.pause();
  assert.ok(played[0].stopped);
  assert.equal(narration.at(-1), false);
  await sound.say('warn');
  sound.resume();
  await Promise.resolve();
  assert.equal(queue.length, 1);
  assert.equal(played.length, 1);
  await say('warn');
  assert.equal(played.length, 2);
});

test('解码期间停止、静音或切后台，即使已恢复也丢弃旧语音', async () => {
  for (const cancel of [
    sound => sound.stopVoice(),
    sound => { sound.configure({voice: 0}); sound.configure({voice: 90}); },
    sound => { sound.pause(); sound.resume(); }
  ]) {
    const {sound, queue, played, narration} = setup();
    const done = sound.say('warn');
    cancel(sound);
    queue[0].resolve({id: 'warn'});
    await done;
    assert.equal(played.length, 0);
    assert.ok(!narration.includes(true));
  }
});

test('找不到台词、无效编码和损坏音频均可跳过，随后仍能正常朗读', async () => {
  const {sound, say, played, queue, oscillators} = setup();
  const initial = level(oscillators[0]);
  await sound.say('missing');
  await sound.say('broken');
  const done = sound.say('warn');
  queue[0].reject(new Error('模拟解码失败'));
  await done;
  assert.equal(played.length, 0);
  assert.equal(level(oscillators[0]), initial);
  await say('warn');
  assert.equal(played.length, 1);
});
