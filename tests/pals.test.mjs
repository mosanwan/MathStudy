import {readFileSync} from 'node:fs';
import {createContext,Script} from 'node:vm';
import test from 'node:test';
import assert from 'node:assert/strict';

const cx=createContext({});
for(const name of ['art','garden','house','festival','pals']){
 new Script(readFileSync(new URL('../prototype/'+name+'.js',import.meta.url),'utf8'),{filename:name+'.js'}).runInContext(cx);
}
const {setupPals,catPower,inviteGoal,availableGuests,actionPay,adoptPal,changePal,makeDish,feedDish,equippedOutfit,totalBond}=cx;
const {totals,paws,styles,catKinds,palIds,bondLevel}=new Script('({totals,paws,styles,catKinds,palIds,bondLevel})').runInContext(cx);
function fresh(add={},existing=false){
 const p=cx.progress={style:'ginger',hat:'',done:0,festival:0,trips:[0,0,0],owned:[],...add};
 setupPals(p,existing);return p;
}
const pay=(p,name,id,day='day')=>actionPay(p,name,{id},day);
test('旧档迁移保留三只旧猫、头饰、冒险等级、背包、已购家具和副本消耗',()=>{
 const p=fresh({style:'silver',hat:'flower',spent:2,done:3,festival:3,trips:[0,0,1],stars:[1,3,7],owned:['tent','yarn']},true);
 const before=[totals(),paws()];
 assert.deepEqual([...p.pals.known],['ginger','milk','silver']);
 assert.equal(p.pals.cats.silver.hat,'flower');
 assert.equal(p.spent,2);
 assert.equal(inviteGoal(p,'mocha').ready,true);
 pay(p,'stroke');
 const save=JSON.stringify(p);
 setupPals(p,true);
 assert.equal(JSON.stringify(p),save);
 assert.deepEqual([totals(),paws()],before);
});
test('新档好友解锁只看对应目标，重进不会绕过条件，领奖不重复',()=>{
 const p=fresh();
 assert.equal(p.pals.known.length,1);
 assert.equal(availableGuests(p).length,0);
 assert.equal(changePal(p,'night'),false);
 assert.equal(adoptPal(p,'milk'),false);
 setupPals(p,true);assert.equal(p.pals.known.length,1);
 assert.equal(pay(p,'stroke').visitors.join(','),'milk');
 assert.equal(pay(p,'stroke').visitors.length,0);
 p.stars=[0,0,2];pay(p,'star');assert.equal(adoptPal(p,'silver'),false);
 p.stars.push(3);assert.equal(pay(p,'star').visitors.join(','),'silver');
 pay(p,'bubble',0);pay(p,'bubble',0);assert.equal(adoptPal(p,'snow'),false);
 pay(p,'bubble',2);
 pay(p,'catch');
 for(const id of ['milk','silver','snow','mocha']){
    assert.equal(adoptPal(p,id),true);
    assert.equal(adoptPal(p,id),false);
 }
 assert.equal(p.pals.known.length,5);
 assert.equal(p.pals.cats.ginger.love,9);
});
test('完整养成路线解锁所有小猫，技能、衣服和心数可分别记忆',()=>{
 const p=fresh({hat:'gold',stars:[4,5,6],owned:['flowers','mill','tent']},true);
 for(const id of [0,1,2])pay(p,'bake',id);
 pay(p,'bubble',0);pay(p,'bubble',1);pay(p,'catch');
 for(const id of ['peach','mocha','snow'])assert.equal(adoptPal(p,id),true);
 p.clouds={best:[3,0,0]};
 for(const id of p.pals.known){
   assert.equal(changePal(p,id),true);
   for(const e of ['stroke','play','water'])pay(p,e);
   assert.equal(catPower(catKinds[id].power,p),true);
   assert.equal(catPower('moon',p),false);
 }
 assert.equal(adoptPal(p,'night'),false);
 p.clouds.best[1]=1;assert.ok(adoptPal(p,'night'));changePal(p,'night');
 for(let i=0;i<10;i++)pay(p,'feed',2);
 assert.equal(catPower('glide',p),true);assert.equal(catPower('dash',p),true);
 assert.equal(bondLevel(p.pals.cats.night.love),5);assert.equal(p.pals.cats.night.love,30);
 assert.ok(totalBond(p.pals)>40);
 p.pals.cats.night.wear='cape';p.hat='bow';
 changePal(p,'ginger');assert.equal(p.hat,'gold');assert.equal(equippedOutfit(p),'');
 changePal(p,'night');assert.equal(p.hat,'bow');assert.equal(equippedOutfit(p),'cape');
 assert.equal(p.pals.known.length,7);
 for(const id of palIds)assert.ok(styles[id]&&catKinds[id].rest.length>2);
});
test('同日重复照顾不刷分，隔天可再互动，不上线不扣亲密',()=>{
 const p=fresh();
 assert.equal(pay(p,'stroke').points,2);
 assert.equal(pay(p,'stroke').points,0);
 assert.deepEqual([...pay(p,'toy','random').reward],[]);
 pay(p,'toy','yarn');pay(p,'toy','yarn');
 assert.equal(catPower('dash',p),false);
 const r=pay(p,'water');assert.equal(r.reward.length,2);
 assert.equal(catPower('dash',p),true);
 assert.equal(pay(p,'stroke',null,'day9').points,2);
 assert.equal(p.pals.cats.ginger.love,6);
});
test('点心只在烹饪成功时扣除一次食材，喂食消耗库存，甜点师做两份',()=>{
 const p=fresh();p.pals.bag=[1,1,0];
 assert.equal(makeDish(p,2),0);assert.equal(makeDish(p,0),1);assert.equal(makeDish(p,0),0);
 assert.deepEqual([...p.pals.bag],[0,0,0]);assert.equal(feedDish(p,0),true);assert.equal(feedDish(p,0),false);
 assert.equal(pay(p,'feed',0).points,4);
 p.pals.known.push('peach');changePal(p,'peach');
 pay(p,'feed',2);p.pals.bag=[0,1,2];
 assert.equal(makeDish(p,1),2);assert.equal(p.pals.food[1],2);
 p.pals.food[1]=98;p.pals.bag=[1,1,2];
 assert.equal(makeDish(p,1),0);assert.equal(p.pals.bag[2],2);
});
test('云朵、水道按每条路线最佳星级发爪印，重复玩不会获得重复爪印',()=>{
 const p=fresh({clouds:{best:[3,1,0]},river:{best:[1,0,0]}});
 assert.equal(totals(),5);
 actionPay(p,'river',{stars:1,level:0},'day');
 assert.equal(totals(),5);p.river.best[0]=3;assert.equal(totals(),7);
 p.clouds.best=[-2,3,'3',9];assert.equal(totals(),6);
});
test('破损伙伴字段会被限制在可显示的范围内',()=>{
 const p=fresh({style:'foo',pals:{known:['未知','milk','milk'],bag:[null,-333,12000],cats:{ginger:{love:77,wear:'__proto__'}},today:'bad'}});
 assert.deepEqual([...p.pals.known],['ginger','milk']);
 assert.equal(p.pals.cats.ginger.love,30);assert.equal(p.style,'ginger');
 assert.equal(equippedOutfit(p),'');pay(p,'stroke');
});
