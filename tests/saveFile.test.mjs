import test from 'node:test';
import assert from 'node:assert/strict';
import {createContext,Script} from 'node:vm';
import {readFileSync} from 'node:fs';
const source=id=>new Script(readFileSync(new URL('../prototype/'+id+'.js',import.meta.url),'utf8'),{filename:id+'.js'});
const ctx=createContext({});
source('saveFile').runInContext(ctx);
const {encodeSaveFile:encode,decodeSaveFile:decode}=ctx;
const json=v=>JSON.parse(JSON.stringify(v));
const run=(env,text)=>new Script(text).runInContext(env);
function sandbox(){
  const nodes=new Map(),store=new Map(),dom=new EventTarget();
  Object.assign(dom,{documentElement:{clientWidth:1200,clientHeight:750},getElementById(id){
    if(!nodes.has(id))nodes.set(id,Object.assign(new EventTarget(),{style:{},setAttribute(){}}));
    return nodes.get(id);
  }});
  const env=createContext({document:dom,matchMedia:()=>({matches:false}),window:{},addEventListener(){},
    sound:{configure(){},unlock(){},pause(){}},localStorage:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)}});
  for(const id of ['art','garden','slots','saveFile','shell','questions','angler','book','pals','claw','carnival','facts','postcard','comic','clouds']){
    source(id).runInContext(env);
  }
  run(env,'setupPals(progress);courseBook.init(progress);carnival.init(progress);clawGame.init(progress);factLog.init(progress);');
  return env;
}
const env=sandbox();
const name='小岛 1 🐾';
function sample(){
  const p=json(run(env,'progress'));
  Object.assign(p,{
    done:3,stars:[0,3,6],night:true,classic:true,lit:true,tapFish:true,festival:3,day:'2026-7-9',spent:2,limit:0,
    grade:6,difficulty:2,owned:['flowers','parcel','piano'],placed:['flowers','parcel'],
    houseLayout:{flowers:[-6.1,-2.6,0],parcel:[1.19,1.12,5]},ruler:{cm:[15,48,124,21]},
    clouds:{best:[2,1,0],checkpoint:[null,{at:4,gate:1,bells:3,falls:2},{at:16,gate:3,bells:7,falls:0}]},
    river:{best:[1,3,2],records:[24,28,32],times:[15732,11862,16972]},
    ferry:{best:[2,3,3],rounds:[1,2,3]},beach:{best:[1,2,0],set:4,rounds:[1,3,0]},
    bells:{best:3,runs:2,fast:27.1},bowling:{best:3,low:5},
    stats:[{day:'2026-7-9',answered:4,correct:2,reviews:3,misses:{'6-0':2}}],
    facts:{mul68:{tries:4,right:3,run:2,last:20100},div29:{tries:1,right:0,run:0,last:20101}},
    carnival:{best:{spring:3,numbers:2},street:1,recent:['spring','numbers'],trail:1},
    claw:{toys:[0,1,5],onShelf:1,best:[3,2,1,2]}
  });
  const qs=Array.from({length:5},()=>json(env.questQuestion(6,0,2)));
  const wrong=qs[1].options.findIndex(v=>v!==qs[1].answer);
  p.run={grade:6,topic:0,difficulty:2,index:1,wrong:[wrong],combo:0,lives:2,started:true,qs};
  p.review=[{...qs[1],grade:6,topic:0,difficulty:2,practice:{hint:false,firstHint:true,next:qs[2]}},
    {text:'7 × 4',answer:28,practice:{done:true}}];
  p.book.best.sums=[3,2,1,3];p.book.chants[8]=3;
  p.book.comic={v:1,theme:2,a:5,b:4,ask:0,published:true,ink:[[3,0,0,0,710,365],[5,2,264,173]]};
  const pals=p.pals;
  pals.known.push('milk');pals.helper='milk';pals.cats.milk.love=23;pals.cats.milk.wear='tie';
  pals.cats.ginger.hat='gold';p.hat='gold';pals.photographed=['ginger','milk'];pals.day=p.day;
  pals.today={'ginger-toy-flowers':true,'milk-lesson-sums-3':true,'milk-trailbell-chants-17':true,'ginger-story-night2':true};
  p.photos=[{place:'moon',yaw:-.33,tilt:.261,time:3.443,wide:true,cats:[
    {id:'ginger',hat:'gold',wear:'',pose:'wave'},{id:'milk',hat:'',wear:'tie',pose:'surprised'}]}];
  return p;
}
// 模拟一份已重新计算校验值的不可信文件。接收端仍须逐字段验证。
function forged(data,who=name){
  const {schema,version}=JSON.parse(encode({name,data:{done:0}}));
  const body={schema,version,name:who,data},text=JSON.stringify(body);
  let h=2166136261;
  for(let i=0;i<text.length;i++)h=Math.imul(h^text.charCodeAt(i),16777619);
  return JSON.stringify({...body,checksum:(h>>>0).toString(16).padStart(8,'0')});
}
function refused(text){
  assert.throws(()=>decode(text),e=>e.name==='Error'&&e.message.length<50&&/[一-龥]/.test(e.message)
    &&!/[<>"'\r\n]/.test(e.message)&&!e.message.includes('danger'));
}
test('仅一座小岛往返保真，导出不含控制信息、其他档、快照和家长验证',()=>{
  const data=sample(),copy=structuredClone(data);
  const text=encode({id:2,updated:1,existing:true,name,data,backup:copy,slots:[copy],parentPin:'private-token'});
  const parsed=JSON.parse(text);
  assert.deepEqual(Object.keys(parsed).sort(),['checksum','data','name','schema','version']);
  assert.ok(!text.includes('private-token'));
  assert.deepEqual(json(decode(text)),{name,data:copy});
  assert.deepEqual(json(decode('\uFEFF'+JSON.stringify(parsed,null,2))),{name,data:copy});
  assert.deepEqual(data,copy);
  const loaded=decode(text);loaded.data.pals.cats.milk.love=0;
  assert.equal(data.pals.cats.milk.love,23);
});
test('采用真实默认进度，导入为新档后原档不变，重置后仍可导出',()=>{
  const local=sandbox(),slots=run(local,'saveSlots'),base=run(local,'defaults()');
  const original=json(slots.current());
  assert.deepEqual(json(decode(encode(original))),{name:original.name,data:original.data});
  const loaded=decode(encode({name,data:sample()}));
  assert.equal(slots.create(loaded.name,loaded.data),true);
  assert.deepEqual(json(slots.current().data),json(loaded.data));
  assert.deepEqual(json(slots.list()[0]),original);
  assert.equal(slots.reset(slots.current().id,base),true);
  assert.deepEqual(json(decode(encode(slots.current())).data),json(base));
  assert.deepEqual(json(decode(encode({name,data:run(local,'progress')})).data),json(run(local,'progress')));
});
test('六个年级各主题及难度的真实题目都能继续游戏和重练',()=>{
  for(let grade=1;grade<=6;grade++)for(let topic=0;topic<2;topic++)for(let difficulty=0;difficulty<3;difficulty++){
    const qs=Array.from({length:3+difficulty},()=>env.questQuestion(grade,topic,difficulty));
    const active={grade,topic,difficulty};
    const data={done:0,run:{...active,qs,started:false,wrong:[],combo:0,index:0,lives:3},
      review:[{...active,...qs[0],practice:{firstHint:true,next:qs[1]}}]};
    assert.ok(env.anglerFloat(data.run));
    assert.deepEqual(json(decode(encode({name,data})).data),json(data));
  }
});
test('档名规则与小岛管理一致，拒绝控制字符、全角标签、引号及过长名称',()=>{
  const cases=['  湖边 小屋  ','岛🐟猫','e\u0301','一二三四五六七八九十甲乙','🧺'.repeat(12),
    '','  ','A\u200eB','a\u2029b','＜危险＞','&','“名字”','a\u0000b','x'.repeat(13),'🧺'.repeat(13),'\uD800'];
  for(const value of cases){
    const local=sandbox(),slots=run(local,'saveSlots'),data=run(local,'defaults()');
    if(slots.create(value,data))assert.equal(decode(encode({name:value,data})).name,slots.current().name);
    else {assert.throws(()=>encode({name:value,data}));refused(forged({done:0},value))}
  }
});
test('限制 UTF-8 字节、层数、计数和数组长度。满页画作不截断',()=>{
  const data=sample();
  data.book.comic.ink=Array.from({length:48},()=>[5,0,...Array.from({length:96},()=>[720,384]).flat()]);
  data.photos=Array.from({length:12},()=>data.photos[0]);
  const text=encode({name,data});
  const exact=text+' '.repeat(512*1024-Buffer.byteLength(text));
  assert.deepEqual(json(decode(exact).data),data);
  assert.throws(()=>decode(exact+' '),/512/);
  assert.throws(()=>decode('岛'.repeat(180000)),/512/);
  refused('['.repeat(40000)+']'.repeat(40000));
  const deep={done:0};let node=deep;
  for(let j=0;j<22;j++)node=node.book={};
  refused(forged(deep));
  for(const bad of [{done:0,review:Array(800).fill(null)},{done:0,trips:Array(7).fill(1e10)},{done:0,spent:Infinity}]){
    assert.throws(()=>encode({name,data:bad}));refused(forged(bad));
  }
  const cycle={done:0};cycle.run=cycle;
  assert.throws(()=>encode({name,data:cycle}));
});
test('损坏、空内容、篡改、版本不符、原型键和附带其他存档的文件不可导入',()=>{
  const text=encode({name,data:sample()}),parsed=JSON.parse(text);
  for(const raw of [null,{},'',undefined,'null','[]','danger',text.slice(0,-1),text.replace('"done":3','"done":2'),
    JSON.stringify({...parsed,schema:'another'}),JSON.stringify({...parsed,version:2}),JSON.stringify({...parsed,slots:[]}),
    JSON.stringify({...parsed,checksum:null})])refused(raw);
  for(const k of ['__proto__','prototype','constructor','toString','pin','pinHash','backup','slots','parentPin']){
    const root={done:0,[k]:{danger:'private-token'}};
    refused(forged(root));assert.throws(()=>encode({name,data:root}));
    const nested=sample();nested.pals.today[k]=true;
    if(k==='__proto__')Object.defineProperty(nested.pals.today,k,{value:true,enumerable:true});
    refused(forged(nested));
  }
  assert.equal({}.danger,undefined);
});
test('损坏的题面、答案、图画、照片和游戏状态即使重算校验也被拒绝',()=>{
  const changes=[
    p=>p.run.qs[1].text='<img src=x>',p=>p.run.qs[0].hint='danger" onclick="x',
    p=>p.review[0].practice.next.text='1 + 1\n',p=>p.review[0].practice.next.hint='javascript:danger()',
    p=>p.review[0].practice.next.options[0]='1/0',p=>p.run.qs[1].options=[1,2],
    p=>p.run.qs[0].answer='×',p=>p.run.qs[0]=null,p=>p.run.lives=-1,p=>p.run.grade=9,
    p=>p.run.index=5,p=>p.run.qs.pop(),p=>p.run.wrong=[p.run.qs[1].options.indexOf(p.run.qs[1].answer)],
    p=>p.run.floatHint={index:4,skip:0},p=>p.run.floatHint={index:0,skip:p.run.qs[0].options.indexOf(p.run.qs[0].answer)},
    p=>p.review[0].practice.next='bad',p=>p.topic[3]=8,p=>p.stats[0].correct=100,p=>p.stats[0].day='2025-2-29',
    p=>p.day='2025-9-31',p=>p.photos[0].time=1e50,p=>p.photos[0].cats[0].pose='constructor',
    p=>p.photos[0].cats[1].id='ginger',p=>p.photos[0].cats=null,p=>p.pals.cats.milk.love={},
    p=>p.pals.today['milk-forged']=true,p=>p.pals.helper='snow',p=>p.houseLayout.parcel=[100,20,9],
    p=>p.owned[0]='house',p=>p.facts.mul68.tries=0,p=>p.book.comic.ink[1]=[0,1,-1,0],
    p=>p.book.comic.ink[0].push(1),p=>p.book.best.sums=[4,0,0,0],p=>p.book.chants[3]='2',
    p=>p.clouds.checkpoint[2].at=2,p=>p.river.times='2',p=>p.bells.fast=-1,p=>p.claw.onShelf=3,
    p=>p.carnival.recent.push('danger'),p=>p.bowling.low=1,p=>p.ferry.rounds[2]=-1,p=>p.ruler.cm.pop()
  ];
  for(const change of changes){
    const data=sample();change(data);
    assert.throws(()=>encode({name,data}),change.toString());
    refused(forged(data));
  }
});
