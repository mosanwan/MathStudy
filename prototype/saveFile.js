// 一个文件只装一座岛的游戏进度。这里不访问存储、家长验证、运行环境或其他岛屿。
const saveFileCodec=(()=>{
  const schema='miaozhua-island-save',version=1,maxBytes=512*1024;
  const bad='存档内容有误，请换一个文件。',large='存档不能超过 512 KiB。';
  const invalidName='小岛名字不符合要求，请检查后重试。';
  const unsupported='请选择当前版本导出的小岛存档。',corrupt='存档校验失败，请重新导出。';
  const check=(ok,message=bad)=>{if(!ok)throw new Error(message)};
  const own=(obj,k)=>Object.prototype.hasOwnProperty.call(obj,k);
  const forbidden=/[\p{Cc}\p{Cf}\p{Cs}\u2028\u2029<>&"'\x60“”‘’]/u;
  function cleanName(input){
    check(typeof input==='string'&&input.length<=128&&!forbidden.test(input.normalize('NFKC')),invalidName);
    const name=input.trim().normalize('NFC');
    check(name&&[...name].length<=12,invalidName);
    return name;
  }
  // 先按 UTF-8 字节数限制输入。WebView 和独立测试都不需要 TextEncoder。
  function bound(text){
    check(typeof text==='string',unsupported);
    check(text.length<=maxBytes,large);
    let bytes=0;
    for(const char of text){
      const cp=char.codePointAt(0);
      bytes+=cp<128?1:cp<2048?2:cp<65536?3:4;
      check(bytes<=maxBytes,large);
    }
  }
  const plain=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
  function inspect(root){
    let nodes=0;
    function walk(v,depth){
      check(depth<=10&&++nodes<=24000);
      if(v===null||typeof v==='boolean')return;
      if(typeof v==='number')return check(Number.isFinite(v)&&Math.abs(v)<=1e7);
      if(typeof v==='string')return check(v.length<=192&&!forbidden.test(v.normalize('NFKC')));
      check(typeof v==='object');
      const keys=Object.keys(v),proto=Object.getPrototypeOf(v);
      if(Array.isArray(v))check(v.length<=194&&keys.length===v.length);
      else check(keys.length<=1600&&(!proto||Object.getPrototypeOf(proto)===null));
      for(const key of keys){
        check(/^[A-Za-z0-9-]{1,56}$/.test(key)&&key!=='prototype'&&!(key in Object.prototype));
        const prop=Object.getOwnPropertyDescriptor(v,key);
        check(own(prop,'value'));
        walk(prop.value,depth+1);
      }
    }
    walk(root,0);
  }
  const bool=n=>typeof n==='boolean';
  const number=(max,min=0)=>n=>Number.isFinite(n)&&n>=min&&n<=max;
  const int=(max,min=0)=>n=>Number.isSafeInteger(n)&&n>=min&&n<=max;
  const oneOf=(...values)=>x=>values.includes(x);
  const seq=(test,min,max=min)=>a=>Array.isArray(a)&&a.length>=min&&a.length<=max&&a.every(test);
  const unique=(test,max)=>a=>seq(test,0,max)(a)&&new Set(a).size===a.length;
  const dict=(key,rule)=>obj=>plain(obj)&&Object.keys(obj).every(k=>key(k)&&rule(obj[k],k));
  const shape=(required,optional={})=>obj=>plain(obj)&&Object.keys(required).every(k=>own(obj,k))&&
    Object.keys(obj).every(k=>own(required,k)?required[k](obj[k]):own(optional,k)&&optional[k](obj[k]));
  const count=int(1000000),stars=int(3),three=seq(stars,3),grade=int(6,1),topic=int(1),difficulty=int(2);
  function day(d){
    if(typeof d!=='string'||!/^[1-9]\d{3}-\d{1,2}-\d{1,2}$/.test(d))return false;
    const [y,m,n]=d.split('-').map(Number);
    const date=new Date(Date.UTC(y,m-1,n));
    return date.getUTCFullYear()===y&&date.getUTCMonth()+1===m&&date.getUTCDate()===n;
  }
  const date=d=>d===''||day(d);
  const stats=seq(row=>shape({day,answered:count,correct:count,reviews:count,misses:dict(k=>/^[1-6]-[01]$/.test(k),count)})(row)
    &&row.correct<=row.answered,0,7);
  // 数学文本可能被渲染在按钮和 aria-label 里。只接受题库生成的字符和短数值。
  const math=v=>typeof v==='string'&&v.length<=90&&/^[0-9 +\-−×÷.%＝=？?□/()（）的]+$/.test(v)&&/\d/.test(v);
  const hint=v=>typeof v==='string'&&v.length<=160&&/^[\u3400-\u9fff0-9 ，。？！、：；.()（）□+％%＝=×÷−/-]*$/.test(v);
  function answer(v){
    if(typeof v==='number')return number(999999)(v);
    return typeof v==='string'&&/^(?:0|[1-9]\d{0,5})(?:\.\d{1,5}|\/[1-9]\d{0,4})?$/.test(v);
  }
  const options=seq(answer,3);
  function question(q,review=false){
    const must=review?{text:math,answer}:{text:math,answer,options};
    const optional=review?{options,hint,grade,topic,difficulty,practice}: {hint};
    return shape(must,optional)(q)&&(!q.options||new Set(q.options.map(String)).size===3&&q.options.includes(q.answer));
  }
  const practice=shape({},{firstHint:bool,hint:bool,done:bool,next:q=>question(q)});
  function run(s){
    if(s===null)return true;
    const ok=shape({grade,topic,difficulty,qs:seq(q=>question(q),3,5),lives:int(3,1),index:int(4),
      combo:int(5),wrong:unique(int(2),2),started:bool},{floatHint:shape({index:int(4),skip:int(2)})})(s);
    if(!ok||s.qs.length!==3+s.difficulty||s.index>=s.qs.length||s.combo>s.index||s.wrong.length>3-s.lives)return false;
    if(s.floatHint){
      const {index,skip}=s.floatHint;
      if(index>s.index||s.qs[index].options[skip]===s.qs[index].answer)return false;
    }
    const q=s.qs[s.index];
    return !s.wrong.includes(q.options.indexOf(q.answer))&&(s.started||!s.index&&s.lives===3);
  }

  const toys=['yarn','flowers','tent','mill','fishlamp','cushion','parcel','piano','spring','moth','tower','whale'];
  const cats=['ginger','milk','silver','snow','mocha','peach','night'];
  const cat=oneOf(...cats),hat=oneOf('','bow','flower','gold'),wear=oneOf('none','scarf','tie','bag','cape');
  const moves=shape({sand:int(999),levels:dict(cat,int(3,2)),day:date,cleared:dict(cat,n=>n===true)});
  const owned=unique(oneOf(...toys),12),known=unique(cat,7);
  const pose=a=>seq(Number.isFinite,3)(a)&&Math.abs(a[0])<=6.8&&Math.abs(a[1])<=3.72&&int(7,-7)(a[2]);
  const units={sort:4,mul:4,div:3,tour:3,length:3,body:3,table:4,autumn:3,time:3,remain:5,times:3,numbers:3,sums:4,comic:3,spring:3};
  const unit=id=>own(units,id);
  const lessonSizes={...units,chants:18,carnival:15,claw:4};
  function eventKey(key){
    const id=key.slice(0,key.indexOf('-')),kind=key.slice(id.length+1);
    if(!cat(id))return false;
    if(/^(?:stroke|play|water|star|furnish|ball|recover|retry|bowling|bells|lamps|(?:bubble|bake|cloud|river|beach|ferry)-[012]|story-(?:night|lotus)[0-2])$/.test(kind))return true;
    if(kind.startsWith('toy-'))return toys.includes(kind.slice(4));
    const match=/^(?:lesson|trailbell)-([a-z]+)-(\d{1,2})$/.exec(kind);
    return !!match&&own(lessonSizes,match[1])&&+match[2]<lessonSizes[match[1]];
  }
  const catData=shape({love:int(30),hat,wear,fed:count});
  const food=seq(int(99),3);
  const pals=shape({known,cats:dict(cat,catData),bag:food,food,helper:v=>v===''||cat(v),
    rescued:int(7),recipes:int(7),catches:count,day:date,today:dict(eventKey,v=>v===true),
    pets:count,feeds:count,photographed:known,intro:bool,mapCue:bool,greeted:known});
  const subject=shape({id:cat,hat,wear:x=>x===''||wear(x),pose:oneOf('wave','surprised','sit','beg','rub','nap')});
  const photo=shape({place:oneOf('sakura','moon','room'),yaw:number(.68,-.68),tilt:number(.55,.19),
    time:number(1e7),wide:bool,cats:seq(subject,1,2)});

  function mark(line){
    return seq(int(720),4,194)(line)&&line.length%2===0&&line[0]<6&&line[1]<3&&(!line[1]||line.length===4)
      &&line.every((n,i)=>i<2||i%2===0||n<=384);
  }
  const comic=shape({v:oneOf(1),theme:difficulty,a:int(6,1),b:int(6,1),ask:difficulty,ink:seq(mark,0,48),published:bool});
  const book=shape({mark:unit,best:dict(unit,(v,k)=>seq(stars,units[k])(v)),chants:seq(stars,18)},{comic});
  const carnival=shape({best:dict(unit,stars),recent:unique(unit,14),street:difficulty},{trail:stars});
  const claw=shape({toys:unique(int(5),6),onShelf:int(5,-1),best:seq(stars,4)});
  const facts=dict(k=>/^(mul|div)[1-9][1-9]$/.test(k)&&k[3]<=k[4],v=>
    shape({tries:count,right:count,run:count,last:count})(v)&&v.run<=v.right&&v.right<=v.tries);
  const flag=shape({at:int(16,1),gate:int(3),bells:int(7),falls:count});
  const clouds=shape({best:three,checkpoint:seq((v,i)=>{
    if(v===null)return true;
    if(!flag(v))return false;
    const required=[[5],[4,11],[6,10,16]][i].indexOf(v.at)+1;
    return required>0&&v.gate>=required&&v.gate<=i+1;
  },3)});
  const river=shape({best:three,records:seq(int(99999),3),times:seq(int(10000000),3)});
  const beach=shape({best:three,set:int(11),rounds:seq(int(13),3)});
  const ferry=shape({best:three,rounds:seq(int(99999),3)});
  const bells=shape({best:stars,runs:int(9999),fast:number(1000000)});
  const bowling=shape({best:stars,low:int(1000000,3)});
  // 新建和刚重置的岛还没有各小游戏的记录，不能借导入为其添加成就。
  const fields=shape({done:stars},{festival:stars,stars:unique(int(8),9),night:bool,hat,style:cat,
    music:int(100),effects:int(100),voice:int(100),mute:bool,classic:bool,tapFish:bool,lit:bool,
    grade,topic:seq(topic,7),trips:seq(count,7),day:date,limit:int(10),spent:int(10),difficulty,
    run,review:seq(q=>question(q,true),0,5),stats,owned,placed:owned,houseLayout:dict(oneOf(...toys),pose),
    pals,moves,photos:seq(photo,0,12),book,ruler:shape({cm:seq(int(999),4)}),carnival,claw,facts,clouds,river,beach,ferry,bells,bowling});
  function validate(data){
    inspect(data);check(fields(data));
    if(data.placed)check(data.placed.every(v=>data.owned?.includes(v)));
    const a=data.pals;
    if(a){
      check(a.known.includes('ginger')&&a.known.includes(data.style||'ginger')&&(!a.helper||a.known.includes(a.helper)));
      check(cats.every(id=>own(a.cats,id))&&a.photographed.every(cat=>a.known.includes(cat)));
    }
    if(data.photos)for(const shot of data.photos){
      check(shot.cats[0].id!==shot.cats[1]?.id&&shot.cats.every(c=>a?.known.includes(c.id)));
    }
    if(data.claw)check(data.claw.onShelf===-1||data.claw.toys.includes(data.claw.onShelf));
    return data;
  }

  // 快速识别截断或误改。校验值不作为身份凭据，任何文件都必须通过完整字段检查。
  function checksum(body){
    let h=2166136261;
    for(let i=0;i<body.length;i++)h=Math.imul(h^body.charCodeAt(i),16777619);
    return (h>>>0).toString(16).padStart(8,'0');
  }
  function encode(input){
    check(plain(input));
    const name=cleanName(input.name),data=validate(input.data);
    const body={schema,version,name,data};
    const text=JSON.stringify({...body,checksum:checksum(JSON.stringify(body))});
    bound(text);return text;
  }
  function decode(text){
    bound(text);
    const obj=JSON.parse(text.charCodeAt(0)===0xfeff?text.slice(1):text);
    check(plain(obj)&&obj.schema===schema&&obj.version===version,unsupported);
    check(Object.keys(obj).length===5&&own(obj,'name')&&own(obj,'data')&&own(obj,'checksum'));
    const name=cleanName(obj.name),data=validate(obj.data);
    check(obj.checksum===checksum(JSON.stringify({schema,version,name,data})),corrupt);
    return {name,data};
  }
  function safe(fn,value){
    try{return fn(value)}
    catch(e){throw new Error([bad,large,invalidName,unsupported,corrupt].includes(e?.message)?e.message:bad)}
  }
  return {encode:v=>safe(encode,v),decode:v=>safe(decode,v)};
})();
function encodeSaveFile(input){return saveFileCodec.encode(input)}
function decodeSaveFile(text){return saveFileCodec.decode(text)}
