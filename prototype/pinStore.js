// 家长 PIN 和游戏进度各自存储。v1 的盐为 16 字节，校验值为 32 字节。
const pinJobs=new Map();
function createPinStore({store,crypto,now,key='dongting-adventure-parent-1'}={}){
 const iterations=600000,delay=30000;
 const valid=pin=>typeof pin==='string'&&/^[0-9]{6}$/.test(pin);
 const result=(code,seconds=0)=>({ok:code==='ok',code,seconds});
 const hex=bytes=>Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
 const bytes=hexString=>Uint8Array.from(hexString.match(/../g),part=>parseInt(part,16));
 let seen=false;
 function time(){
   const value=now===undefined?Date.now():now();
   if(!Number.isSafeInteger(value)||value<0||value>Number.MAX_SAFE_INTEGER-delay)throw Error();
   return value;
 }
 // 某些 WebView 或隐私设置会在读取属性本身时抛错，不能在脚本加载时访问。
 function open(){
   const storage=store===undefined?globalThis.localStorage:store;
   const web=crypto===undefined?globalThis.crypto:crypto;
   if(typeof key!=='string'||!key||typeof storage?.getItem!=='function'||typeof storage.setItem!=='function'||
      typeof web?.getRandomValues!=='function'||typeof web.subtle?.importKey!=='function'||typeof web.subtle.deriveBits!=='function')throw Error();
   const raw=storage.getItem(key),stamp=time();
   if(raw===null&&!seen)return {storage,web,raw,record:null,seconds:0};
   seen=true;
   if(typeof raw!=='string'||raw.length>512)throw Error();
   const record=JSON.parse(raw);
   if(record?.v!==1||record.iterations!==iterations||Object.keys(record).length!==7||
      !Number.isSafeInteger(record.revision)||record.revision<1||record.revision>=Number.MAX_SAFE_INTEGER||
      typeof record.salt!=='string'||!/^[a-f0-9]{32}$/.test(record.salt)||
      typeof record.hash!=='string'||!/^[a-f0-9]{64}$/.test(record.hash)||
      !Number.isInteger(record.failures)||record.failures<0||record.failures>4||
      !Number.isSafeInteger(record.until)||record.until<0||(record.until&&record.failures))throw Error();
   const seconds=Math.max(0,Math.ceil((record.until-stamp)/1000));
   return {storage,web,raw,record,seconds};
 }
 function status(){
   try{
     const {record,seconds}=open();
     return {state:record?'ready':'new',seconds};
   }catch{return {state:'error',seconds:0}}
 }
 async function derive(web,pin,salt){
   // PIN 只含 ASCII 数字，在没有 TextEncoder 的 WebView 里也可使用。
   const input=Uint8Array.from(pin,c=>c.charCodeAt(0));
   try{
     const material=await web.subtle.importKey('raw',input,'PBKDF2',false,['deriveBits']);
     const bits=await web.subtle.deriveBits({name:'PBKDF2',salt,iterations,hash:'SHA-256'},material,256);
     const value=new Uint8Array(bits);
     if(value.length!==32)throw Error();
     return value;
   }finally{input.fill(0)}
 }
 async function matches(web,pin,record){
   const actual=await derive(web,pin,bytes(record.salt)),expected=bytes(record.hash);
   let diff=0;
   for(let i=0;i<32;i++)diff|=actual[i]^expected[i];
   actual.fill(0);expected.fill(0);
   return diff===0;
 }
 function write(storage,raw,record){
   // 派生期间若有其他页面改过凭据，放弃过期的结果。写回后也要确认持久化成功。
   const next=JSON.stringify({...record,revision:record.revision+1});
   if(storage.getItem(key)!==raw)throw Error();
   storage.setItem(key,next);
   if(storage.getItem(key)!==next)throw Error();
   seen=true;
 }
 async function execute(change,pin,old){
   const {storage,web,raw,record,seconds}=open();
   if(seconds)return result('wait',seconds);
   if(!valid(pin))return result('invalid');
   if(!record){
     if(!change||old!=='')return result('error');
   }else{
     if(change&&!valid(old))return result('invalid');
     if(!await matches(web,change?old:pin,record)){
       const lock=record.failures===4;
       record.failures=lock?0:record.failures+1;
       record.until=lock?time()+delay:0;
       write(storage,raw,record);
       return lock?result('wait',delay/1000):result('wrong');
     }
     if(!change){
       write(storage,raw,{...record,failures:0,until:0});
       return result('ok');
     }
   }
   const salt=new Uint8Array(16);
   web.getRandomValues(salt);
   const hash=await derive(web,pin,salt);
   try{
     write(storage,raw,{v:1,iterations,salt:hex(salt),hash:hex(hash),failures:0,until:0,revision:record?.revision||0});
     return result('ok');
   }finally{hash.fill(0)}
 }
 // 同一页面内各实例共享队列。读记录、验证旧 PIN、更新计数或换新 PIN 必须串行。
 async function run(change,pin,old){
   const task=()=>execute(change,pin,old);
   const job=(pinJobs.get(key)||Promise.resolve()).then(task).catch(()=>result('error'));
   pinJobs.set(key,job);
   try{return await job}
   finally{if(pinJobs.get(key)===job)pinJobs.delete(key)}
 }
 return {status,verify:pin=>run(false,pin,''),set:(newPin,oldPin='')=>run(true,newPin,oldPin)};
}
const pinStore=createPinStore();
