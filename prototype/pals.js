// 伙伴、口味、性格及成长。爪印仍属全家，亲密度和衣服由每只猫单独记住。
const catKinds={
 ginger:{kind:'橘白猫',temper:'爱运动',favorite:0,tag:'有毛线球的地方就有我！',skill:'小旋风',power:'dash',effect:'小岛冲刺恢复得更快，跑起来带星光。',rest:['pounce','roll','beg','groom','stretch','nap']},
 milk:{kind:'奶牛猫',temper:'爱观察',favorite:2,tag:'水面有动静，嘘，听一听。',skill:'小浮漂',power:'float',effect:'摇杆捕鱼时，每局能圈出两条候选鱼。',rest:['sniff','sit','groom','wave','knead','nap']},
 silver:{kind:'银虎斑',temper:'寻宝迷',favorite:1,tag:'树丛里有什么亮晶晶的？',skill:'寻宝鼻',power:'nose',effect:'隔得更远也能收集星星和食材。',rest:['hunt','sniff','surprised','wave','sit','rub']},
 snow:{kind:'异瞳白猫',temper:'梦想飞翔',favorite:1,tag:'云朵踩上去软乎乎的！',skill:'云上跳',power:'glide',effect:'跃到空中再跳一次。云朵乐园也能用！',rest:['wave','stretch','pounce','hunt','knead','nap']},
 mocha:{kind:'暹罗猫',temper:'爱玩水',favorite:0,tag:'我能听见小鱼在吹泡泡。',skill:'泡泡精灵',power:'dolphin',effect:'靠近彩泡就能请出小鱼，跟游时间翻倍。',rest:['sit','sniff','roll','groom','rub','beg']},
 peach:{kind:'三花猫',temper:'小吃货',favorite:2,tag:'厨房飘来香香的味道！',skill:'甜点师',power:'chef',effect:'在小厨房做一份点心，可以得到两份。',rest:['beg','knead','groom','rub','stretch','roll']},
 night:{kind:'星斑黑猫',temper:'勇敢好奇',favorite:2,tag:'我想跟你一起追星星。',skill:'星光飞跃',power:'moon',effect:'空中再跳，还能快速冲刺，脚下有星光。',rest:['hunt','hello','roll','sit','sniff','nap']}
};
const palIds=Object.keys(catKinds);
const bondStages=[0,4,10,19,30];
const bondTitles=['初相识','好朋友','小搭档','心有灵犀','形影不离'];
const clothes={none:['不穿',0],scarf:['莓果围巾',4],tie:['蝴蝶领结',12],bag:['旅行小包',24],cape:['星星披风',40]};
const dishes=[
 {name:'小鱼饼',need:[1,1,0],theme:'#f7b460'},
 {name:'莓莓派',need:[0,1,2],theme:'#f88896'},
 {name:'猫爪拼盘',need:[2,1,1],theme:'#86d3c2'}
];
const produce=['小鱼','麦穗','红莓'];
const quantity=(n,cap=999)=>Number.isSafeInteger(n)&&n>0?Math.min(n,cap):0;
const bondLevel=n=>bondStages.filter(m=>n>=m).length;
function totalBond(book){
 return book.known.reduce((n,id)=>n+(book.cats[id]?.love||0),0);
}
function setupPals(p,existing=false){
 const old=p.pals||{},known=new Set(['ginger']);
 if(!p.pals&&existing){known.add('milk');known.add('silver')}
 for(const id of [...(Array.isArray(old.known)?old.known:[]),p.style])if(palIds.includes(id))known.add(id);
 if(!palIds.includes(p.style))p.style='ginger';
 const arr=(v,def)=>def.map((n,i)=>quantity(v?.[i]??n,99));
 const a={
  helper:known.has(old.helper)?old.helper:'',
  known:[...known],cats:{},bag:arr(old.bag,[2,3,3]),food:arr(old.food,[0,0,0]),
  rescued:quantity(old.rescued,7),recipes:quantity(old.recipes,7),catches:quantity(old.catches),day:old.day||'',today:old.today&&typeof old.today==='object'?old.today:{},
  pets:quantity(old.pets),feeds:quantity(old.feeds),
  photographed:palIds.filter(id=>Array.isArray(old.photographed)&&old.photographed.includes(id)),
  intro:!!old.intro,mapCue:!!old.mapCue, greeted:palIds.filter(id=>Array.isArray(old.greeted)&&old.greeted.includes(id))
 };
 for(const id of palIds){
   const c=old.cats?.[id]||{};
   a.cats[id]={love:quantity(c.love,30),hat:['bow','flower','gold'].includes(c.hat)?c.hat:'',wear:Object.prototype.hasOwnProperty.call(clothes,c.wear)?c.wear:'none',fed:quantity(c.fed)};
 }
 if(a.helper&&a.cats[a.helper].love<19)a.helper='';
 if(!old.cats?.[p.style])a.cats[p.style].hat=p.hat||'';
 p.hat=a.cats[p.style].hat;
 p.pals=a;return a;
}
function inviteGoal(p,id){
 const a=p.pals;
 const starCount=new Set((Array.isArray(p.stars)?p.stars:[]).filter(n=>Number.isInteger(n)&&n>=0&&n<9)).size,cloud=(Array.isArray(p.clouds?.best)?p.clouds.best.slice(0,3):[]).reduce((n,v)=>n+quantity(v,3),0);
 const bits=mask=>(mask&1)+((mask>>1)&1)+((mask>>2)&1);
 const requests={
   ginger:[],
   milk:[['在首页或小屋摸摸小猫',a.pets,1,'garden']],
   silver:[['在三岛找到星星',starCount,3,'roam']],
   snow:[['碰破不同颜色的彩泡',bits(a.rescued),2,'roam']],
   mocha:[['钓鱼成功',Math.max(a.catches,(p.trips||[]).some(n=>n>0)?1:0),1,'fish']],
   peach:[['学会不同的点心',bits(a.recipes),3,'kitchen'],['收集家具',(p.owned||[]).length,3,'garden']],
   night:[['云朵乐园累计星级',cloud,4,'clouds'],['全家亲密度',totalBond(a),18,'roam']]
 };
 const steps=requests[id]||[];
 return {steps,ready:!!requests[id]&&steps.every(([,n,goal])=>n>=goal),known:a.known.includes(id)};
}
function availableGuests(p){
 return palIds.filter(id=>{const g=inviteGoal(p,id);return !g.known&&g.ready});
}
function adoptPal(p,id){
 if(!palIds.includes(id)||!inviteGoal(p,id).ready||p.pals.known.includes(id))return false;
 p.pals.known.push(id);return true;
}
function changePal(p,id){
 if(!p.pals.known.includes(id))return false;
 p.pals.cats[p.style].hat=p.hat||'';
 p.style=id;p.hat=p.pals.cats[id].hat||'';
 return true;
}
function trailFriend(p){
 const a=p.pals,id=a?.helper;
 return id&&id!==p.style&&a.known.includes(id)&&a.cats[id].love>=19?id:'';
}
function chooseHelper(p,id){
 const a=p.pals;
 if(!a.known.includes(id)||a.cats[id].love<19)return false;
 a.helper=a.helper===id?'':id;
 return true;
}
function catPower(key,p=progress){
 const c=p.pals?.cats?.[p.style];
 if(!c)return false;
 if(key==='call')return c.love>=10;
 if(key==='sparkle')return c.love>=30;
 return [p.style,trailFriend(p)].some(id=>{
   const profile=catKinds[id];
   if(!profile||p.pals.cats[id].love<bondStages[1])return false;
   return profile.power===key||profile.power==='moon'&&['glide','dash'].includes(key);
 });
}
function equippedOutfit(p=progress){
 const a=p.pals,id=a?.cats?.[p.style]?.wear;
 return id&&id!=='none'&&clothes[id]?.[1]<=totalBond(a)?id:'';
}
function actionPay(p,name,info,today){
 const a=p.pals,c=a.cats[p.style];
 if(a.day!==today){a.today={};a.day=today}
 const changes={points:0,loot:[],reward:[],visitors:[]};
 const prior=totalBond(a),level=bondLevel(c.love);
 const once=(key,n)=>{
   const id=p.style+'-'+key;
   if(!a.today[id]){a.today[id]=true;changes.points+=n;return true}
   return false;
 };
 const give=(i,n)=>{
   if(!Number.isInteger(i)||i<0||i>2)return;
   const old=a.bag[i];a.bag[i]=Math.min(99,old+n);
   if(a.bag[i]>old)changes.loot.push(produce[i]+' +'+(a.bag[i]-old));
 };
 switch(name){
   case 'photo':{
     if(!a.known.includes(info.id)||a.photographed.includes(info.id))break;
     a.photographed.push(info.id);
     if(info.id===p.style)changes.points+=2;
     else {
       const friend=a.cats[info.id],n=Math.min(2,30-friend.love);friend.love+=n;
       if(n)changes.loot.push(styles[info.id]+' 亲密 +'+n);
       if(friend.love>=4&&friend.love-n<4)changes.reward.push('学会「'+catKinds[info.id].skill+'」');
     }
     break;
   }
   case 'stroke': a.pets++;once('stroke',2);break;
   case 'play': once('play',1);break;
   case 'water':once('water',1);break;
   case 'toy':if(Object.prototype.hasOwnProperty.call(houseDefaults,info.id))once('toy-'+info.id,1);break;
   case 'star':once('star',2);break;
   case 'furnish':once('furnish',1);break;
   case 'ball':once('ball',1);break;
   case 'bubble':
     if(![0,1,2].includes(info.id))break;
     a.rescued|=1<<info.id;
     if(once('bubble-'+info.id,1))give(0,1);break;
   case 'gather':give(info.id,1);break;
   case 'catch':
     a.catches++;give(0,1+quantity(info.difficulty,2));changes.points+=info.perfect?4:3;break;
   case 'recover':once('recover',1);break;
   case 'retry':once('retry',2);break;
   case 'bowling':if(once('bowling',1+quantity(info.stars,3)))give(0,2);break;
   case 'bells':if(once('bells',1+quantity(info.stars,3)))give(1,2);break;
   case 'lesson':
     if(once('lesson-'+info.id+'-'+info.level,1))give(info.item,1);
     if(info.bells>=2&&once('trailbell-'+info.id+'-'+info.level,0))give(2,1);
     break;
   case 'lamps':if(once('lamps',3))give(2,3);break;
   case 'ferry':
   case 'beach':if(once(name+'-'+info.level,1+quantity(info.stars,3)))give(name==='beach'?0:1,2);break;
   case 'river':
     if(once('river-'+info.level,1+quantity(info.stars,3)))give(0,2);
     break;
   case 'cloud':
     if(once('cloud-'+info.level,1+quantity(info.stars,3)))give(2,2);
     break;
   case 'story':if(once('story-'+info.id,2))give(1,1);break;
   case 'bake':a.recipes|=1<<info.id;once('bake-'+info.id,1);break;
   case 'feed':c.fed++;a.feeds++;changes.points+=catKinds[p.style].favorite===info.id?4:2;break;
 }
 changes.points=Math.min(30-c.love,changes.points);
 c.love+=changes.points;
 if(bondLevel(c.love)>level){
   if(level===1)changes.reward.push('学会「'+catKinds[p.style].skill+'」');
   else changes.reward.push(['','','学会「喵喵召集」','可以当随行搭档啦！','解锁「星花足迹」'][level]);
 }
 for(const [title,limit] of Object.values(clothes))if(prior<limit&&totalBond(a)>=limit)changes.reward.push('解锁'+title);
 changes.visitors=availableGuests(p).filter(id=>!a.greeted.includes(id));
 a.greeted.push(...changes.visitors);
 return changes;
}
function makeDish(p,i){
 const a=p.pals,r=dishes[i];
 if(!r||!r.need.every((n,k)=>n<=a.bag[k]))return 0;
 const n=catPower('chef',p)?2:1;
 if(a.food[i]+n>99)return 0;
 r.need.forEach((v,k)=>a.bag[k]-=v);a.food[i]+=n;return n;
}
function feedDish(p,i){
 const a=p.pals;
 if(!dishes[i]||!a.food[i])return false;
 a.food[i]--;return true;
}
function updatePalHud(){
 const a=progress.pals;if(!a)return;
 const c=a.cats[progress.style];
 const count=availableGuests(progress).length;
 for(const button of scene.querySelectorAll('[data-pal-badge]')){
   button.dataset.ready=String(count);
   button.classList.toggle('new-guest',!!count);
 }
 const meter=$('pal-meter');if(meter)meter.textContent='♥ '+bondLevel(c.love);
}
let petToastTimer;
function tellPal(text,rare=false){
 if(!text)return;
 const el=$('pal-toast');if(!el)return;
 if(el.classList.contains('shiny')&&!el.hidden&&!rare)return;
 clearTimeout(petToastTimer);
 el.textContent=text;el.classList.toggle('shiny',rare);el.hidden=false;
 petToastTimer=setTimeout(()=>{el.hidden=true},rare?4100:1950);
}
function petEvent(name,info={}){
 const a=progress.pals;
 if(!a)return;
 const e=actionPay(progress,name,info,localDay());
 save();updatePalHud();
 const rare=[...e.visitors.map(id=>styles[id]+'来做客啦！'),...e.reward];
 if(rare.length){
    tellPal(rare.slice(0,2).join('　'),true);
    sound.play('bloom');
    if(e.visitors.length&&(mode==='garden'||mode==='island')&&!scene.querySelector('.telling'))talk('newPal');
 }else {
    const words=e.loot.slice();
    if(e.points)words.push('亲密 +'+e.points);
    if(words.length)tellPal(words.join('　'));
 }
 return e;
}
