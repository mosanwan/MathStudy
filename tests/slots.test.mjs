import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import test from 'node:test';
import assert from 'node:assert/strict';

const source=readFileSync(new URL('../prototype/slots.js',import.meta.url),'utf8')+'\ncreateSaveSlots';
const create=runInNewContext(source);
const key='dongting-adventure-preview-1';
const defaults=()=>({done:0,grade:2,limit:3,day:'',spent:0,run:null,mute:false,music:45,effects:70,voice:90,stars:[]});
const plain=value=>JSON.parse(JSON.stringify(value));
function memory(raw=null){
  return {
    raw,writes:0,failRead:false,failWrite:false,
    getItem(k){
      assert.equal(k,key);
      if(this.failRead)throw new Error('blocked');
      return this.raw;
    },
    setItem(k,v){
      assert.equal(k,key);
      if(this.failWrite)throw new Error('quota');
      this.writes++;this.raw=v;
    }
  };
}
const open=store=>create(key,defaults,store);
function allEdits(db){
  return [db.save(defaults()),db.create('苹果',defaults()),db.switchTo(1),db.rename(1,'豆豆'),
    db.backup(1),db.restore(1),db.clearStudy(1),db.remove(1),db.reset(1,defaults())];
}

test('首次进入不写盘，首次保存才建立老玩家标记，进度对象彼此隔离',()=>{
  const store=memory(),db=runInNewContext(source,{localStorage:store})(key,defaults);
  const player=db.current();
  assert.deepEqual(plain(player),{id:1,name:'小岛 1',updated:0,backupAt:0,data:defaults(),existing:false});
  player.data.stars.push(1);
  assert.equal(db.current().data.stars.length,0);
  assert.equal(store.writes,0);
  assert.equal(db.save(player.data),true);
  player.data.stars.push(8);
  db.list()[0].data.stars.push(9);
  assert.deepEqual(plain(db.current().data.stars),[1]);
  assert.equal(db.current().existing,true);
  assert.ok(db.current().updated>0);
  assert.deepEqual(plain(open(store).current()),plain(db.current()));
  assert.equal(store.writes,1);
});

test('旧版所有合法关数均能读入，按需补缺，写入失败时原样保留原始 JSON',()=>{
  for(const done of [0,1,2,3]){
    const old={done,run:{lives:2,qs:[{text:'7 × 8'}]},unknown:{value:'旧进度'},grade:5};
    const raw=JSON.stringify(old,null,2),store=memory(raw),db=open(store);
    assert.equal(db.current().existing,true);
    assert.deepEqual(plain(db.current().data),{...defaults(),...old});
    store.failWrite=true;
    assert.equal(db.create('新邻居',defaults()),false);
    assert.equal(store.raw,raw);
    assert.equal(db.list().length,1);
    store.failWrite=false;
    assert.equal(db.create('新邻居',defaults()),true);
    assert.equal(store.writes,1);
    assert.equal(db.error(),'');
    const again=open(store);
    assert.equal(again.current().existing,false);
    assert.equal(again.switchTo(1),true);
    assert.deepEqual(plain(again.current().data),{...defaults(),...old});
    assert.equal(again.current().existing,true);
  }
});

test('切换、改名、删除及上限，在当前档外操作也不改动正在玩的进度',()=>{
  const store=memory(),db=open(store);
  for(let id=2;id<=6;id++){
    const init={done:0,grade:id,stars:[id]};
    assert.equal(db.create(' 小岛 '+id+' ',init),true);
    init.stars.length=0;
    assert.equal(db.current().id,id);
    assert.equal(db.current().name,'小岛 '+id);
    assert.equal(db.current().existing,false);
  }
  assert.equal(store.writes,5);
  assert.equal(db.create('第七岛',defaults()),false);
  assert.equal(db.remove(6),false);
  assert.equal(db.rename(5,'小岛 6'),false);
  assert.equal(db.switchTo('1'),false);
  assert.equal(db.switchTo(-1),false);
  assert.equal(db.rename(50,'新名字'),false);
  assert.equal(db.backup(0),false);
  assert.equal(db.remove(7),false);
  assert.equal(db.restore(6),false);
  assert.equal(store.writes,5);
  assert.equal(db.rename(4,'薄荷'),true);
  assert.equal(db.remove(2),true);
  assert.equal(db.current().id,6);
  assert.equal(db.create('第七岛',defaults()),true);
  assert.equal(db.current().id,7);
  assert.equal(db.switchTo(4),true);
  assert.equal(db.current().name,'薄荷');
  assert.deepEqual(plain(db.current().data.stars),[4]);
  assert.equal(store.writes,9);
  assert.deepEqual(plain(open(store).list()),plain(db.list()));
});

test('拒绝空名、超长、重名和危险字符，允许 12 个汉字或 12 个表情',()=>{
  const store=memory(),db=open(store);
  for(const bad of [null,123,'','  ','猫'.repeat(13),'名字\n','\t名字','猫\u200b咪','猫\u202e咪',
    '⟨\u0000⟩','<tag>','小&岛','a"b',"a'b",'小\x60岛','＜猫＞','\ud800']){
    assert.equal(db.create(bad,defaults()),false);
    assert.match(db.error(),/[\u4e00-\u9fff]/);
    assert.equal(db.rename(1,bad),false);
  }
  assert.equal(db.create(' 小岛 １ ',defaults()),false);
  assert.equal(store.writes,0);
  assert.equal(db.create('猫'.repeat(12),defaults()),true);
  assert.equal(db.rename(1,'🐱'.repeat(12)),true);
  assert.equal(db.rename(2,'🐱'.repeat(12)),false);
  assert.equal(db.current().name,'猫'.repeat(12));
});

test('快照与现状互换，可撤回；恢复保留本档的设置和同日较大的次数',()=>{
  const store=memory(),db=open(store);
  const first={...defaults(),done:2,stars:[2],limit:8,day:'2026-5-6',spent:2};
  const settings={limit:0,mute:true,music:0,effects:32,voice:70};
  const second={...first,...settings,stars:[2,3],spent:5};
  assert.equal(db.save(first),true);
  assert.equal(db.backup(1),true);
  assert.ok(db.current().backupAt>0);
  assert.equal(db.save(second),true);
  assert.equal(db.create('邻居',defaults()),true);
  assert.equal(db.restore(1),true);
  assert.equal(db.current().id,2);
  assert.equal(db.current().backupAt,0);
  assert.deepEqual(plain(db.list()[0].data),{...first,...settings,spent:5});
  assert.equal(db.restore(1),true);
  assert.deepEqual(plain(db.list()[0].data),second);
  assert.equal(db.switchTo(1),true);
  assert.equal(db.backup(1),true);
  assert.equal(db.save(first),true);
  assert.equal(db.restore(1),true);
  assert.deepEqual(plain(open(store).current().data),{...first,stars:[2,3],spent:5});
});

test('跨日恢复不能换回今天花掉的次数或捡回过期的钓鱼局',()=>{
  const store=memory(),db=open(store);
  const d=new Date(),day=[d.getFullYear(),d.getMonth()+1,d.getDate()].join('-');
  db.save({...defaults(),done:3,day:'2020-1-1',spent:8,run:{lives:1}});
  db.backup(1);
  db.save({...defaults(),day,spent:2,run:{lives:3}});
  assert.equal(db.restore(1),true);
  assert.deepEqual(plain(db.current().data),{...defaults(),done:3,day,spent:2,run:null});
  assert.equal(db.restore(1),true);
  assert.equal(db.current().data.run.lives,3);
});

test('重置保留快照，恢复再撤回能找回未建立的新档状态',()=>{
  const store=memory(),db=open(store);
  db.save({done:2,stars:[3]});
  db.backup(1);
  const at=db.current().backupAt;
  db.save({done:3});
  assert.equal(db.reset(1,{...defaults(),grade:4,limit:6}),true);
  const fresh=open(store);
  assert.equal(fresh.current().existing,false);
  assert.equal(fresh.current().backupAt,at);
  assert.equal(fresh.restore(1),true);
  assert.equal(fresh.current().existing,true);
  assert.equal(fresh.current().data.done,2);
  assert.equal(fresh.current().data.limit,6);
  assert.equal(fresh.restore(1),true);
  assert.equal(fresh.current().existing,false);
  assert.equal(fresh.current().data.grade,4);
});

test('破损、未知格式或异常子档和快照均拒写，不能用默认值覆盖旧数据',()=>{
  const store=memory(),db=open(store);
  db.backup(1);db.create('小葵',defaults());
  const corrupt=fn=>{const d=JSON.parse(store.raw);fn(d,d.slots);return JSON.stringify(d)};
  for(const raw of ['',']','null','{}','false','[]','{"done":-1}','{"done":"1"}','{"done":4}',
    corrupt(d=>d.version++),corrupt(d=>d.active=99),corrupt(d=>d.nextId=1),corrupt(d=>d.revision=-1),
    corrupt((d,a)=>a[0].name='<b>'),corrupt((d,a)=>a[0].name=a[1].name),corrupt((d,a)=>a[0].id=a[1].id),
    corrupt((d,a)=>delete a[0].existing),corrupt((d,a)=>a[0].backup.data.done=8),
    corrupt((d,a)=>a[0].data=null),corrupt(d=>{d.done=1;d.slots=[]})]){
    const broken=memory(raw),locked=open(broken);
    assert.equal(locked.current(),null);
    assert.equal(locked.list().length,0);
    assert.ok(locked.error());
    assert.ok(allEdits(locked).every(ok=>ok===false));
    assert.equal(broken.raw,raw);
    assert.equal(broken.writes,0);
  }
});

test('读取权限被拒时不覆盖，写盘失败及坏输入均回滚，正常重试可以保存',()=>{
  const denied=runInNewContext(source,{get localStorage(){throw new Error('blocked')}})(key,defaults);
  assert.equal(denied.current(),null);
  assert.equal(denied.save(defaults()),false);
  const store=memory('{"done":1}');
  store.failRead=true;
  const failed=open(store);
  store.failRead=false;
  assert.equal(failed.save(defaults()),false);
  const db=open(store),before=plain(db.current());
  store.failRead=true;
  assert.equal(db.save({done:2}),false);
  store.failRead=false;store.failWrite=true;
  assert.ok(allEdits(db).every(ok=>ok===false));
  assert.ok(db.error());
  store.failWrite=false;
  const cyclic=defaults();cyclic.ref=cyclic;
  for(const data of [null,{},undefined,{done:4},cyclic]){
    assert.equal(db.save(data),false);
    assert.equal(db.reset(1,data),false);
    assert.equal(db.create('小岛 2',data),false);
  }
  assert.equal(store.raw,'{"done":1}');
  assert.deepEqual(plain(db.current()),before);
  assert.equal(db.save({done:3}),true);
  assert.equal(db.error(),'');
  assert.equal(store.writes,1);
});

test('陈旧页面不可覆盖另一个页面的新档，来回切换后也不能用过期进度写入',()=>{
  const store=memory(),old=open(store),db=open(store);
  db.create('新朋友',defaults());
  const raw=store.raw;
  assert.ok(allEdits(old).every(ok=>ok===false));
  assert.equal(store.raw,raw);
  const stale=open(store);
  db.switchTo(1);db.switchTo(2);
  assert.equal(stale.save({done:3}),false);
  assert.match(stale.error(),/重新打开/);
  assert.equal(stale.remove(1),false);
  assert.equal(store.writes,3);
  assert.equal(open(store).current().data.done,0);
});

test('清除只影响所选档的学习记录，保留进度、手动快照和其他档',()=>{
  const store=memory(),db=open(store);
  const data={...defaults(),done:1,run:{index:2},stats:[1],review:[2],facts:{a:3},pals:{known:['ginger']}};
  db.save(data);db.backup(1);db.create('元宝',data);
  store.failWrite=true;
  assert.equal(db.clearStudy(1),false);
  assert.deepEqual(plain(db.list()[0].data),data);
  store.failWrite=false;
  assert.equal(db.clearStudy(1),true);
  assert.equal(db.current().id,2);
  assert.deepEqual(plain(db.current().data),data);
  assert.deepEqual(plain(open(store).list()[0].data),{...data,stats:[],review:[],facts:{}});
  assert.equal(db.restore(1),true);
  assert.deepEqual(plain(db.list()[0].data),data);
  assert.equal(db.clearStudy(2),true);
  assert.equal(db.current().existing,false);
});

test('静默写入失败不推进内存版本，恢复正常后可以重试',()=>{
  const store=memory('{"done":1}'),db=open(store);
  const write=store.setItem;
  store.setItem=()=>{};
  assert.equal(db.save({done:2}),false);
  assert.match(db.error(),/未能确认/);
  assert.equal(db.current().data.done,1);
  store.setItem=write;
  assert.equal(db.save({done:2}),true);
  assert.equal(db.current().data.done,2);
});
