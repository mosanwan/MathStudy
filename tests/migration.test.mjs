import {readFileSync} from 'node:fs';
import {createContext, Script} from 'node:vm';
import test from 'node:test';
import assert from 'node:assert/strict';

const script = id=>new Script(readFileSync(new URL('../prototype/'+id+'.js',import.meta.url),'utf8'),{filename:id+'.js'});
const run=(ctx,code)=>new Script(code).runInContext(ctx);
const key='dongting-adventure-preview-1';
const plain=data=>JSON.parse(JSON.stringify(data));
function state(old=null){
  const saved=new Map(), mute=[],nodes=new Map();
  if(old)saved.set(key,JSON.stringify(old));
  const dom=new EventTarget();
  Object.assign(dom,{documentElement:{clientWidth:2560,clientHeight:1600},getElementById:id=>{
    if(!nodes.has(id))nodes.set(id,Object.assign(new EventTarget(),{style:{},setAttribute(){}}));
    return nodes.get(id);
  }});
  const ctx=createContext({document:dom,matchMedia:()=>({matches:false}),localStorage:{getItem:k=>saved.get(k)||null,setItem:(k,v)=>saved.set(k,v)},
    window:{},addEventListener(){},sound:{configure(){},unlock(){},pause(){mute.push(true)},resume(){mute.push(false)}}});
  for(const id of ['art','garden','house','festival','adventure','pursuit','firefly','slots','shell','pals'])script(id).runInContext(ctx);
  const p=run(ctx,'setupPals(progress,existingSave);progress');
  return {ctx,p,saved,mute,call:expr=>run(ctx,expr)};
}

test('0.5 单册短数组和进行中钓鱼升级后保留，六年级胜利也能正常累计',()=>{
 const run={qs:[{text:'3 × 5 ＝ ？',answer:15,options:[15,12,9]}],started:true,index:0,grade:2,difficulty:0,lives:2,wrong:[1]};
 const {ctx,p,saved,call}=state({done:3,grade:2,festival:3,trips:[0,0,1],topic:[0,0,1],style:'silver',hat:'flower',
   stars:[0,1,2,3,4,5,6,7,8],owned:['cushion','fishlamp'],placed:['cushion'],run,spent:1,limit:4});
 assert.equal(call('totals()'),10);
 assert.equal(call('petLevel()'),5);
 assert.equal(call('paws()'),5);
 assert.equal(p.topic.length,7);
 assert.equal(p.stars.length,9);
 p.trips[6]+=3;ctx.save();
 const loaded=state(JSON.parse(saved.get(key))),after=plain(loaded.p);
 assert.deepEqual(after.run,run);
 assert.deepEqual(after.placed,['cushion']);assert.equal(after.limit,4);assert.equal(after.spent,1);
 assert.equal(after.pals.cats.silver.hat,'flower');
 assert.equal(call('paws()'),8);
 assert.equal(loaded.call('totals()'),13);
});
test('新朋友需逐步加入，刷新不会误识别为 0.5 玩家',()=>{
 const {ctx,saved}=state();ctx.save();
 assert.equal(state(JSON.parse(saved.get(key))).p.pals.known.length,1);
});
test('老玩家、新建和重置的档案分别初始化伙伴，切换回来仍识别旧档',()=>{
 const old=state({done:2,grade:5,style:'silver',trips:[0,0,2]});
 const reload=h=>state(JSON.parse(h.saved.get(key)));
 assert.deepEqual(plain(old.p.pals.known),['ginger','milk','silver']);
 assert.equal(old.call('saveSlots.create("萌萌",defaults())'),true);
 const fresh=reload(old);
 assert.equal(fresh.call('existingSave'),false);
 assert.deepEqual(plain(fresh.p.pals.known),['ginger']);
 assert.equal(fresh.ctx.save(),true);
 assert.equal(fresh.call('saveSlots.switchTo(1)'),true);
 const back=reload(fresh);
 assert.equal(back.call('existingSave'),true);
 assert.equal(back.p.grade,5);
 assert.equal(back.p.trips[2],2);
 assert.equal(back.p.style,'silver');
 assert.deepEqual(plain(back.p.pals.known),['ginger','milk','silver']);
 assert.equal(back.call('saveSlots.reset(1,defaults())'),true);
 const reset=reload(back);
 assert.equal(reset.call('existingSave'),false);
 assert.deepEqual(plain(reset.p.pals.known),['ginger']);
 assert.equal(reset.call('saveSlots.list()[1].existing'),true);
});
test('损坏存档进入暂存状态，不用默认进度覆盖原数据',()=>{
 const invalid={version:1,slots:[],active:1};
 const h=state(invalid);
 assert.equal(h.call('noSave'),true);
 assert.equal(h.ctx.save(),false);
 assert.equal(h.saved.get(key),JSON.stringify(invalid));
});
test('丢声音焦点不冻结画面。进入后台时即使恢复声音焦点也不播放',()=>{
 const {ctx,mute,call}=state(),w=ctx.window;
 w.setGameAudioActive(false);assert.equal(call('systemActive'),true);
 w.setGameActivityActive(false);w.setGameAudioActive(true);assert.equal(call('systemActive'),false);
 w.setGameActivityActive(true);assert.deepEqual(mute,[true,true,true,false]);
});
test('亲密搭档不会给自己叠技能，换猫后继承随行技能并可取消',()=>{
 const {ctx,p}=state({done:1});const a=p.pals;
 a.known.push('snow');a.cats.snow.love=18;
 assert.equal(ctx.chooseHelper(p,'snow'),false);
 a.cats.snow.love=19;assert.equal(ctx.chooseHelper(p,'snow'),true);
 assert.equal(ctx.catPower('glide'),true);assert.equal(ctx.catPower('call'),false);
 ctx.changePal(p,'snow');assert.equal(ctx.trailFriend(p),'');assert.ok(ctx.catPower('glide'));
 ctx.changePal(p,'ginger');assert.equal(ctx.trailFriend(p),'snow');
 assert.equal(ctx.chooseHelper(p,'snow'),true);assert.equal(ctx.catPower('glide'),false);
 a.cats.ginger.love=10;assert.equal(ctx.catPower('call'),true);assert.equal(ctx.catPower('sparkle'),false);
 a.cats.ginger.love=30;assert.equal(ctx.catPower('sparkle'),true);
});
test('合影为每个出镜伙伴单独奖励一次，不把分数误记在当前猫',()=>{
 const {ctx,p}=state({done:1});const a=p.pals;
 for(const id of ['ginger','milk','silver','milk','peach'])ctx.actionPay(p,'photo',{id},'t');
 assert.equal(ctx.totalBond(a),6);assert.equal(a.photographed.length,3);
 for(const id of a.known)assert.equal(a.cats[id].love,2);
});
test('追光经过三岛，转向不会卡在桥边，花灯只奖励一次',()=>{
 const {ctx,p,call}=state({done:3,festival:3});
 const point={x:1,z:3.24};let i=0;
 for(let t=0;t<2700&&i<3;t++){
   const to=ctx.lightTrail(point,i);
   if(to.lit){i++;continue}
   const a=Math.atan2(to.x-point.x,to.z-point.z);
   ctx.travel3(point,Math.sin(a)*.095,Math.cos(a)*.095,true);
 }
 assert.equal(i,3);assert.equal(ctx.lightTrail(point,i),null);
 const before=call('totals()');
 for(let n=0;n<3;n++){p.lit=true;ctx.actionPay(p,'lamps',{first:n===0},'day')}
 assert.equal(call('totals()'),before+2);assert.equal(ctx.totalBond(p.pals),3);
});
