import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createContext,Script} from 'node:vm';

const env=createContext({});
const run=code=>new Script(code).runInContext(env);
for(const name of ['pals','powers','slots','saveFile','adventure']){
 new Script(readFileSync(new URL('../prototype/'+name+'.js',import.meta.url),'utf8'),{filename:name+'.js'}).runInContext(env);
}
const {powerBook:rules,tandemMoves:pairs,palIds:ids}=run('({powerBook,tandemMoves,palIds})');
const trailLimit=run('trailLimit');
const day='2026-12-14';
function pal(style='ginger',helper=''){
 const p={done:0,style,hat:'',limit:0,day,spent:0};
 env.setupPals(p);p.pals.known=[...ids];p.pals.helper=helper;
 for(const id of ids)p.pals.cats[id].love=20;
 rules.init(p);
 return p;
}
function challenge(style,helper=''){
 return rules.start(pal(style,helper),{x:0,z:1},()=>.5);
}
const frame=(s,o,input={},height=0,friend=null,dt=.016)=>rules.step(s,dt,{x:o.x,z:o.z,y:height},input,friend);
const ready=()=>true;

test('零次上限仍可玩岛上绝招，升级按猫分开，扣料失败回滚，冷却缩短、时长和范围增长',()=>{
 const p=pal();p.pals.cats.ginger.love=0;
 assert.equal(rules.start(p,{x:1,z:1}).level,1);
 assert.equal(rules.award(p,9),9);
 assert.equal(rules.upgrade(p,'ginger',ready),false);
 p.pals.cats.ginger.love=4;
 assert.equal(rules.upgrade(p,'ginger',()=>false),false);
 assert.equal(p.moves.sand,9);
 assert.equal(rules.upgrade(p,'ginger',ready),true);
 assert.equal(p.moves.sand,6);
 assert.equal(rules.upgrade(p,'ginger',ready),false);
 p.pals.cats.ginger.love=10;
 assert.equal(rules.upgrade(p,'ginger',ready),true);
 const {seconds,level,cool,reach}=rules.rank(p,'ginger');
 assert.deepEqual([seconds,level,cool,reach],[21,3,5,1.3]);
 assert.equal(rules.rank(p,'snow').level,1);assert.equal(p.moves.sand,0);
 assert.equal(rules.award(p,1100),999);assert.equal(rules.award(p,5),0);
 assert.equal(rules.upgrade(p,'ginger',ready),false);
 p.pals.known=['ginger'];
 assert.equal(rules.upgrade(p,'night',ready),false);assert.equal(p.moves.sand,999);
 assert.equal(p.spent,0);
});

test('三岛边缘与桥头开始的所有目标都在可达范围，站着不动不会空领奖励',()=>{
 for(const x of [-29,-22,-14,-11,-7,0,7,12,15,23,29])for(const id of ids){
   for(const v of [0,.999]){
    const s=rules.start(pal(id),{x,z:.2},()=>v);
    for(const o of s.targets){
      assert.ok(Math.abs(o.x)<29.45&&Math.abs(o.z)<trailLimit(o.x));
      assert.ok(Math.abs(o.x-s.origin)<=4.5);
    }
    frame(s,{x,z:.2},{},0,null,16);
    assert.equal(s.ended,true);
    assert.ok(s.count<s.targets.length);
    assert.equal(frame(s,s.targets[0],{land:true,rush:true},1).length,0);
   }
 }
});

for(const id of ids){
 test('操作与判定独立，命中过的目标不能重复计数 · '+id,()=>{
   const s=challenge(id);
   if(!['milk','ginger'].includes(id)){
     assert.equal(frame(s,s.targets[0]).length,0);
   }
   for(const o of s.targets){
     if(o.hit)continue;
     if(id==='peach')s.age=(3.1-o.i*1.11+3.4)%3.4;
     const input={land:id==='mocha'||id==='silver',rush:id==='night'};
     const at=id==='milk'?{x:o.homeX+1.18*Math.sin((s.age+.016)*1.62+o.i*2.1),z:o.homeZ}:o;
     const hits=frame(s,at,input,id==='snow'?1:0);
     assert.ok(hits.includes(o));assert.equal(o.hit,true);
     assert.ok(!frame(s,at,input,1).includes(o));
   }
   assert.equal(s.ended,true);assert.equal(s.count,s.targets.length);
 });
}

test('七套合招双向匹配，每只猫恰有两位搭档，亲密度不够和自己随行均无合招',()=>{
 assert.equal(pairs.length,7);
 for(const id of ids)assert.equal(pairs.filter(pair=>pair.slice(0,2).includes(id)).length,2);
 for(const pair of pairs){
   const [a,b]=pair;
   assert.equal(rules.combo(pal(a,b)),pair);
   assert.equal(rules.combo(pal(b,a)),pair);
   const p=pal(a,b);p.pals.cats[b].love=18;
   assert.equal(rules.combo(p),null);
   assert.equal(rules.combo(pal(a,a)),null);
 }
 assert.equal(rules.combo(pal('ginger','silver')),null);
});

test('双鱼巡游由搭档抓鱼，海风龙卷用冲刺拍泡泡，月光引力拉近空中星',()=>{
 const fish=challenge('milk','mocha'),bubbles=challenge('mocha','ginger'),stars=challenge('snow','night');
 assert.ok(frame(fish,{x:-6,z:4},{},0,fish.targets[0]).length);
 assert.ok(frame(bubbles,bubbles.targets[0],{rush:true}).length);
 const target=stars.targets[0],x=target.x;
 frame(stars,{x:x+2,z:target.z});
 assert.ok(target.x>x);
});

test('每只猫每天只有首次过关奖励星砂，丰收和野餐额外奖励不超出上限',()=>{
 const p=pal('silver','peach');
 assert.equal(rules.prize(p,day).sand,1);
 assert.deepEqual([...p.pals.bag],[3,5,4]);
 assert.equal(rules.prize(p,day).sand,0);
 p.style='milk';
 assert.equal(rules.prize(p,day).sand,1);
 assert.equal(p.pals.food[2],1);
 p.pals.food[2]=99;p.pals.bag[0]=99;
 assert.equal(rules.prize(p,'2026-12-15').sand,1);
 assert.equal(p.pals.food[2],99);assert.equal(p.pals.bag[0],99);
 assert.equal(p.moves.sand,3);assert.equal(p.spent,0);
});

test('旧档初始化、切换、恢复、文件往返都保留技能状态，篡改等级和材料被拒绝',()=>{
 let raw=JSON.stringify({done:0});
 const slots=env.createSaveSlots('k',()=>({done:0}),{getItem(){return raw},setItem(k,v){raw=v}});
 const legacy=slots.current().data;
 rules.init(legacy);assert.equal(legacy.moves.sand,0);
 const p=pal();
 rules.award(p,10);rules.prize(p,day);
 rules.upgrade(p,'ginger',ready);
 assert.ok(slots.save(p));assert.ok(slots.backup(1));
 assert.ok(slots.create('新岛',legacy));assert.equal(slots.current().data.moves.sand,0);
 assert.ok(slots.switchTo(1));assert.equal(slots.current().data.moves.levels.ginger,2);
 assert.ok(slots.save(legacy));assert.ok(slots.restore(1));
 const file=env.encodeSaveFile(slots.current());
 const loaded=env.decodeSaveFile(file);
 assert.equal(loaded.data.moves.sand,8);assert.equal(loaded.data.moves.cleared.ginger,true);
 assert.equal(rules.prize(loaded.data,day).sand,0);
 for(const bad of [{sand:-1},{sand:1000},{levels:{milk:4}},{levels:{unknown:2}},{cleared:{ginger:2}},{day:'2027-2-30'}]){
   const data={...p,moves:{...p.moves,...bad}};
   assert.throws(()=>env.encodeSaveFile({name:'新岛',data}));
 }
});
