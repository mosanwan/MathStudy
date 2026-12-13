// 全部小岛和各自的手动快照共用原来的存储键。加载和查看都不写盘。
function createSaveSlots(key, defaults, storage){
 let state=null,raw,base,message='';
 const record=p=>p!==null&&typeof p==='object'&&!Array.isArray(p);
 const progress=p=>record(p)&&[0,1,2,3].includes(p.done);
 const positive=n=>Number.isSafeInteger(n)&&n>0;
 const count=n=>Number.isSafeInteger(n)&&n>=0;
 const clone=x=>JSON.parse(JSON.stringify(x));
 const invalid='存档格式异常，已保留原数据。';
 const changed='另一处已更改存档，请重新打开游戏。';
 function requireValid(ok,why=invalid){if(!ok){message=why;throw new Error(why)}}
 function nameKey(name){return name.normalize('NFKC').toLowerCase()}
 function cleanName(input){
   requireValid(typeof input==='string','请输入小岛名字。');
   requireValid(!/[\p{Cc}\p{Cf}\p{Cs}\u2028\u2029<>&"'\x60“”‘’]/u.test(nameKey(input)),'名字里不能有引号、换行或特殊符号。');
   const name=input.trim().normalize('NFC');
   requireValid(name,'请输入小岛名字。');
   requireValid([...name].length<=12,'小岛名字最多写 12 个字。');
   return name;
 }
 function validate(db){
   requireValid(record(db)&&db.version===1&&count(db.revision)&&positive(db.nextId)
     &&Array.isArray(db.slots)&&db.slots.length>=1&&db.slots.length<=6);
   const ids=new Set(),names=new Set();
   const validSave=s=>record(s)&&typeof s.existing==='boolean'&&progress(s.data);
   for(const s of db.slots){
     requireValid(validSave(s)&&positive(s.id)&&s.id<db.nextId&&!ids.has(s.id)&&count(s.updated));
     requireValid(s.backup===null||(validSave(s.backup)&&positive(s.backup.at)));
     requireValid(cleanName(s.name)===s.name);
     const label=nameKey(s.name);
     requireValid(!names.has(label),'这个名字已经用过了，换一个吧。');
     names.add(label);ids.add(s.id);
   }
   requireValid(ids.has(db.active));
   return db;
 }
 try{
   if(storage===undefined)storage=globalThis.localStorage;
   raw=storage.getItem(key);
   base=clone(typeof defaults==='function'?defaults():defaults);
   requireValid(progress(base));
   const data=raw===null?base:JSON.parse(raw);
   if(raw===null||(progress(data)&&!('slots' in data)&&!('active' in data)&&!('revision' in data))){
     state=validate({version:1,revision:0,nextId:2,active:1,slots:[
       {id:1,name:'小岛 1',data,existing:raw!==null,updated:0,backup:null}
     ]});
   }else state=validate(data);
 }catch(e){message=e instanceof SyntaxError||message?invalid:'无法读取存档，请重新打开游戏。'}

 const find=(db,id)=>db.slots.find(s=>s.id===id);
 function view(s){
   return {id:s.id,name:s.name,data:clone({...base,...s.data}),existing:s.existing,
     updated:s.updated,backupAt:s.backup?.at||0};
 }
 // 只替换草稿的字段，不改动旧档或快照里的对象。先序列化再校验和提交。
 // 递增版本使切走又切回同一档后，旧页面仍能识别自己已过期。
 function commit(id,edit){
   if(!state)return false;
   message='';
   try{
     const draft={...state,revision:state.revision+1,slots:state.slots.map(s=>({...s}))};
     const slot=find(draft,id);
     requireValid(slot,'找不到这座小岛，请重新打开游戏。');
     edit(slot,draft,Date.now());
     const next=JSON.stringify(draft);
     const verified=validate(JSON.parse(next));
     requireValid(storage.getItem(key)===raw,changed);
     requireValid(storage.setItem(key,next)!==false,'保存失败，请稍后再试。');
     requireValid(storage.getItem(key)===next,'未能确认写入，请检查存储空间后重新打开游戏。');
     state=verified;raw=next;
     return true;
   }catch{
     if(!message)message='保存失败，请检查本机存储空间后重试。';
     return false;
   }
 }
 function restore(s,db,now){
   requireValid(s.backup,'还没有备份，先存一份吧。');
   const current={...base,...s.data},restored={...base,...s.backup.data};
   for(const k of ['limit','mute','music','effects','voice']){
     if(k in current)restored[k]=current[k];
   }
   if(current.day===restored.day){
     if(count(current.spent)&&(!count(restored.spent)||current.spent>restored.spent))restored.spent=current.spent;
   }else{
     // 不能用昨天的备份换回今天已花掉的次数，也不能续玩过期的钓鱼局。
     const d=new Date(now);
     if(current.day===[d.getFullYear(),d.getMonth()+1,d.getDate()].join('-')){
       restored.day=current.day;restored.spent=current.spent;restored.run=null;
     }
   }
   const previous={at:now,data:s.data,existing:s.existing};
   s.data=restored;s.existing=s.backup.existing;s.updated=now;s.backup=previous;
 }
 return {
   current:()=>state?view(find(state,state.active)):null,
   list:()=>state?state.slots.map(view):[],
   error:()=>message,
   save:data=>commit(state?.active,(s,db,now)=>{
     s.data=data;s.existing=true;s.updated=now;
   }),
   create:(name,data)=>commit(state?.active,(s,db,now)=>{
     requireValid(db.slots.length<6,'最多保存 6 座小岛，请先移除一座。');
     db.active=db.nextId++;
     db.slots.push({id:db.active,name:cleanName(name),data,updated:now,backup:null,existing:false});
   }),
   switchTo:id=>commit(id,(s,db)=>{db.active=s.id}),
   rename:(id,name)=>commit(id,s=>{s.name=cleanName(name)}),
   backup:id=>commit(id,(s,db,now)=>{s.backup={at:now,data:s.data,existing:s.existing}}),
   restore:id=>commit(id,restore),
   clearStudy:id=>commit(id,(s,db,now)=>{
     s.data={...s.data,stats:[],review:[],facts:{}};s.updated=now;
   }),
   remove:id=>commit(id,(s,db)=>{
     requireValid(id!==db.active,'正在玩的小岛不能移除，请先切换。');
     db.slots=db.slots.filter(item=>item.id!==id);
   }),
   reset:(id,data)=>commit(id,(s,db,now)=>{s.data=data;s.updated=now;s.existing=false})
 };
}
