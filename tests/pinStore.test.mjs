import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createContext,Script} from 'node:vm';
import {webcrypto,pbkdf2Sync} from 'node:crypto';

const script=new Script(readFileSync(new URL('../prototype/pinStore.js',import.meta.url),'utf8'),{filename:'pinStore.js'});
const key='dongting-adventure-parent-1',game='dongting-adventure-preview-1';
const first='003257',second='490178',wrong='623714';
const fail=()=>{throw Error('unavailable')};
function load(globals={}){
  const ctx=createContext(globals);
  script.runInContext(ctx);
  return {...new Script('({pinStore,createPinStore})').runInContext(ctx),ctx};
}
const {createPinStore}=load();
function memory(raw=null){
  const data=new Map([[game,'keep']]);
  if(raw!==null)data.set(key,raw);
  return {data,getItem:name=>data.get(name)??null,setItem:(name,value)=>data.set(name,value)};
}
function checkState(api,state,seconds=0){
  assert.deepEqual({...api.status()},{state,seconds});
}
async function check(job,code,seconds=0){
  const result=await job;
  assert.deepEqual({...result},{ok:code==='ok',code,seconds});
}
const make=(store,extra={})=>createPinStore({store,crypto:webcrypto,...extra});
const initial=memory();
await check(make(initial).set(first),'ok');
const raw=initial.getItem(key),entry=JSON.parse(raw);

test('默认实例懒加载系统能力，无法访问时关闭，正常后能首设，存储与进度隔离',async()=>{
  const globals={};
  for(const name of ['crypto','localStorage'])Object.defineProperty(globals,name,{configurable:true,get:fail});
  const {pinStore}=load(globals);
  checkState(pinStore,'error');
  await check(pinStore.set(first),'error');
  await check(pinStore.verify(first),'error');
  const storage=memory();
  Object.defineProperty(globals,'crypto',{value:webcrypto});
  Object.defineProperty(globals,'localStorage',{value:storage});
  checkState(pinStore,'new');
  await check(pinStore.verify(first),'error');
  assert.equal(storage.data.size,1);
  await check(pinStore.set(first),'ok');
  checkState(pinStore,'ready');
  assert.equal(storage.getItem(game),'keep');
  assert.equal(storage.data.size,2);
  assert.ok(storage.getItem(key));
  checkState(make(storage,{key:'another-profile'}),'new');
});

test('仅接受六位数字字符串，保留前导零，拒绝默认口令、数值与格式不合法的修改',async()=>{
  const blank=memory(),api=make(blank),existing=memory(raw),ready=make(existing);
  const invalid=[undefined,null,3257,123456,'','12345','1234567','123456\n',' 12345','12345 ','１２３４５６','1234.5','1e0000',{},['123456']];
  for(const pin of invalid){
    await check(api.set(pin),'invalid');
    await check(ready.verify(pin),'invalid');
    await check(ready.set(first,pin),'invalid');
    await check(ready.set(pin,first),'invalid');
  }
  await check(api.set(second,first),'error');
  await check(ready.set(second),'invalid');
  assert.equal(blank.getItem(key),null);
  assert.equal(existing.getItem(key),raw);
  await check(ready.verify(first),'ok');
  checkState(ready,'ready');
});

test('用真实 Web Crypto 生成独立盐并复核 PBKDF2，只有旧 PIN 正确才能换新',async()=>{
  const store=memory(raw),api=make(store);
  function inspect(pin){
    const item=JSON.parse(store.getItem(key));
    assert.deepEqual(Object.keys(item).sort(),['failures','hash','iterations','revision','salt','until','v']);
    assert.match(item.salt,/^[a-f0-9]{32}$/);
    assert.match(item.hash,/^[a-f0-9]{64}$/);
    assert.equal(item.iterations,600000);
    const independent=pbkdf2Sync(pin,Buffer.from(item.salt,'hex'),item.iterations,32,'sha256');
    assert.equal(item.hash,independent.toString('hex'));
    return item;
  }
  const old=inspect(first);
  await check(api.set(second,wrong),'wrong');
  assert.equal(JSON.parse(store.getItem(key)).hash,old.hash);
  await check(api.set(first,first),'ok');
  const rotated=inspect(first);
  assert.notEqual(rotated.salt,old.salt);
  assert.notEqual(rotated.hash,old.hash);
  assert.equal(rotated.failures,0);
  await check(api.set(second,first),'ok');
  const updated=inspect(second);
  assert.notEqual(updated.salt,rotated.salt);
  await check(make(store).verify(first),'wrong');
  await check(make(store).verify(second),'ok');
  assert.equal(JSON.parse(store.getItem(key)).failures,0);
  assert.equal(store.getItem(game),'keep');
});

test('验证与改密共用失败计数，第五次锁定，重启仍按剩余毫秒向上取整，到期后重新计数',async()=>{
  let clock=123456789;
  const store=memory(raw),restart=()=>make(store,{now:()=>clock});
  for(let i=0;i<4;i++){
    await check(i%2?restart().set(second,wrong):restart().verify(wrong),'wrong');
    checkState(restart(),'ready');
    clock+=177;
  }
  await check(restart().set(second,wrong),'wait',30);
  const frozen=store.getItem(key),lockedAt=clock;
  for(const [elapsed,seconds] of [[0,30],[999,30],[1000,29],[1001,29],[29001,1],[29999,1]]){
    clock=lockedAt+elapsed;
    checkState(restart(),'ready',seconds);
    await check(restart().verify(first),'wait',seconds);
    await check(restart().set(second,first),'wait',seconds);
    assert.equal(store.getItem(key),frozen);
  }
  clock=lockedAt+30000;
  checkState(restart(),'ready');
  await check(restart().verify(wrong),'wrong');
  assert.equal(JSON.parse(store.getItem(key)).failures,1);
  await check(restart().verify(first),'ok');
  assert.equal(JSON.parse(store.getItem(key)).failures,0);
  assert.equal(JSON.parse(store.getItem(key)).until,0);
});

test('破损、旧格式和非法参数不会退化成首次设置，也不会覆盖原数据',async()=>{
  const edits=[{v:2},{iterations:1},{salt:'01'},{hash:[]},{hash:'X'.repeat(64)},{failures:-1},{failures:5},
    {failures:2.5},{until:-1},{until:'0'},{until:999,failures:2},{revision:0},{extra:'value'}];
  for(const value of ['',first,'[]','{}','null','{','false',...edits.map(edit=>JSON.stringify({...entry,...edit}))]){
    const store=memory(value),api=make(store);
    checkState(api,'error');
    await check(api.verify(first),'error');
    await check(api.set(second),'error');
    await check(api.set(second,first),'error');
    assert.equal(store.getItem(key),value);
  }
  const store=memory(raw),api=make(store);
  checkState(api,'ready');
  store.data.delete(key);
  checkState(api,'error');
  await check(api.set(second),'error');
  assert.equal(store.getItem(key),null);
});

test('存储、时钟或加密 API 失败时不放行，不把错误对象或原始记录传给界面',async()=>{
  const store=memory(raw);
  for(const extra of [{store:null},{store:{getItem:fail,setItem:fail}},{store:{getItem:()=>null}},
    {crypto:null},{crypto:{}},{crypto:{getRandomValues:fail,subtle:{}}},{now:fail},{now:()=>NaN},{now:()=>-1}]){
    const api=make(store,extra);
    checkState(api,'error');
    await check(api.set(second,first),'error');
    await check(api.verify(first),'error');
  }
  for(const setItem of [fail,()=>{}]){
    const locked=make({...store,setItem});
    await check(locked.verify(first),'error');
    await check(locked.verify(wrong),'error');
    await check(locked.set(second,first),'error');
  }
  for(const deriveBits of [fail,async()=>fail(),async()=>new ArrayBuffer(0)]){
    const crypto={getRandomValues:fail,subtle:{importKey:async()=>({}),deriveBits}};
    await check(make(store,{crypto}).verify(first),'error');
  }
  const blank=memory();
  await check(make(blank,{crypto:{getRandomValues:fail,subtle:webcrypto.subtle}}).set(first),'error');
  assert.equal(blank.getItem(key),null);
  assert.equal(store.getItem(key),raw);
});

test('同页两实例并发首次设置只有一个成功，连续异步尝试不能跳过五次冷却',async()=>{
  const store=memory(),a=make(store,{now:()=>12345}),b=make(store,{now:()=>12345});
  const start=await Promise.all([a.set(first),b.set(second)]);
  assert.deepEqual(start.map(r=>r.ok),[true,false]);
  await check(b.verify(first),'ok');
  const requests=Array.from({length:8},(_,i)=>i%2?a.verify(wrong):b.set(second,wrong));
  requests.push(a.verify(first));
  const results=await Promise.all(requests);
  assert.deepEqual(results.map(r=>r.code),[...Array(4).fill('wrong'),...Array(5).fill('wait')]);
  checkState(a,'ready',30);checkState(b,'ready',30);
});

test('另一页面在密钥派生中改密，旧请求不能用过期的成功结果放行或写回',async()=>{
  const store=memory(raw);
  let release,started;
  const gate=new Promise(resolve=>release=resolve);
  const running=new Promise(resolve=>started=resolve);
  const delayed={getRandomValues:webcrypto.getRandomValues.bind(webcrypto),subtle:{
    importKey:webcrypto.subtle.importKey.bind(webcrypto.subtle),
    async deriveBits(...args){started();await gate;return webcrypto.subtle.deriveBits(...args)}
  }};
  const a=make(store,{crypto:delayed});
  const b=load().createPinStore({store,crypto:webcrypto});
  const pending=a.verify(first);
  await running;
  try{await check(b.set(second,first),'ok')}finally{release()}
  const replaced=store.getItem(key);
  await check(pending,'error');
  assert.equal(store.getItem(key),replaced);
  await check(a.verify(second),'ok');
});
