// 主动绝招和随行合招。计时和关卡目标留在场景里，只有成长与每日奖励进存档。
const catMoves={
 ginger:{name:'疾风圈',tip:'加速跑，穿过三个金环',color:'#f47832',dark:'#ac4328',pose:'pounce',food:1},
 milk:{name:'追鱼灯',tip:'跟着蓝光，追上三条小鱼',color:'#319cdf',dark:'#27568a',pose:'hunt',food:0},
 silver:{name:'寻宝铃',tip:'跳到宝箱上，落地开箱',color:'#32b89a',dark:'#176c64',pose:'sniff',food:1},
 snow:{name:'云朵梯',tip:'连续跳，摘下云上的星星',color:'#7494ed',dark:'#4251a0',pose:'wave',food:1},
 mocha:{name:'泡泡浪',tip:'跳起来，落地的水花能拍破泡泡',color:'#14bcd1',dark:'#14678a',pose:'surprised',food:0},
 peach:{name:'莓果雨',tip:'跑进粉圈，接住落下的红莓',color:'#fa6585',dark:'#a83154',pose:'beg',food:2},
 night:{name:'流星步',tip:'对准紫星，按冲刺穿过去',color:'#9a72df',dark:'#633890',pose:'hello',food:2}
};
// 搭档只需一只达到随行要求，互换领队也能触发同一合招。
const tandemMoves=[
 ['ginger','snow','风筝巡游','跑得更快，空中能连跳','kite'],
 ['snow','night','月光引力','星星靠近时会飞向你','moon'],
 ['night','silver','寻星列车','冲刺更远，自动吸来食材','train'],
 ['silver','peach','丰收花园','过关再送三种食材','garden'],
 ['peach','milk','野餐派对','过关再送最爱的点心','picnic'],
 ['milk','mocha','双鱼巡游','搭档也能帮你抓鱼、拍泡泡','school'],
 ['mocha','ginger','海风龙卷','冲刺也能扫过金环和泡泡','wave']
];
const powerBook=(()=>{
 const known=(p,id)=>p.pals?.known.includes(id)&&Object.hasOwn(catMoves,id);
 const max=999;
 function init(p){
   const o=p.moves||{},levels={},cleared={};
   for(const id of Object.keys(catMoves)){
     if([2,3].includes(o.levels?.[id]))levels[id]=o.levels[id];
     if(o.cleared?.[id]===true)cleared[id]=true;
   }
   p.moves={sand:quantity(o.sand,max),levels,day:typeof o.day==='string'?o.day:'',cleared};
 }
 function rank(p,id){
   const level=p.moves?.levels[id]||1;
   return {level,cost:[0,3,6,0][level],love:[0,4,10,0][level],seconds:12+level*3,cool:11-2*level,
     reach:1+.15*(level-1)};
 }
 function upgrade(p,id,write){
   if(!p.moves||!known(p,id))return false;
   const {level,cost,love}=rank(p,id);
   if(!cost||p.moves.sand<cost||p.pals.cats[id].love<love)return false;
   const prior=p.moves;
   p.moves={...prior,sand:prior.sand-cost,levels:{...prior.levels,[id]:level+1}};
   if(!write()){p.moves=prior;return false}
   return true;
 }
 const earnings=(difficulty,perfect=false)=>([2,3,5][difficulty]||0)+(perfect?1:0);
 function award(p,n){
   if(!p.moves)init(p);
   const add=Math.min(max-p.moves.sand,n);
   p.moves.sand+=add;
   return add;
 }
 function combo(p,id=p.style){
   const buddy=p.pals?.helper;
   if(!buddy||buddy===id||!known(p,buddy)||!known(p,id)||p.pals.cats[buddy].love<19)return null;
   return tandemMoves.find(([a,b])=>a===id&&b===buddy||b===id&&a===buddy)||null;
 }
 function prize(p,day){
   const id=p.style,m=p.moves;
   if(m.day!==day){m.day=day;m.cleared={}}
   const loot=[],extra=combo(p)?.[4];
   const first=!m.cleared[id];
   m.cleared[id]=true;
   const sand=first?award(p,1):0;
   if(sand)loot.push('星砂 +1');
   const give=(bag,k,n,title)=>{
     const add=Math.min(n,99-bag[k]);
     if(add>0){bag[k]+=add;loot.push(title+' +'+add)}
   };
   const food=catMoves[id].food;
   if(extra==='garden'){
     produce.forEach((title,i)=>give(p.pals.bag,i,i===food?2:1,title));
   }else give(p.pals.bag,food,1,produce[food]);
   if(extra==='picnic'){
     const k=catKinds[id].favorite;
     give(p.pals.food,k,1,dishes[k].name);
   }
   return {sand,loot};
 }
 // 以当前岛为中心布置路线，桥上出发时先指向较近的桥头。
 function start(p,pos,random=Math.random){
   const id=p.style,duo=combo(p);
   const origin=Math.abs(pos.x)>11?22*Math.sign(pos.x):0;
   const side=(pos.x>origin?-1:1),sign=pos.z>0?-1:1;
   const x=Math.max(-4,Math.min(4,pos.x-origin));
   const firstX=origin+x+side*(2.8+random()*.6);
   const firstZ=sign*(.7+random()*.8);
   const path=[[firstX,firstZ],[origin+(3.6+random()*.9)*side,-sign*(1.9+random()*.8)],
     [origin-(1.5+random()*2.5)*side,sign*(1.8+random()*.94)]];
   const targets=path.slice(0,id==='silver'?1:3).map(([x,z],i)=>({x,z,homeX:x,homeZ:z,h:0,i,hit:false}));
   return {id,origin,duo,tag:duo?.[4],...rank(p,id),targets,count:0,age:0,ended:false};
 }
 function step(s,dt,pos,input,friend){
   if(s.ended)return [];
   s.age+=dt;
   const hits=[];
   for(const o of s.targets){
     if(o.hit)continue;
     const t=s.age,a=t*1.62+o.i*2.1;
     const dist=Math.hypot(o.x-pos.x,o.z-pos.z),d=dist/s.reach;
     o.h=.93+.095*Math.sin(a*2);
     let hit=false;
     switch(s.id){
       case 'ginger':hit=d<1.14&&pos.y<1.94;break;
       case 'milk':
         o.x=o.homeX+1.18*Math.sin(a);o.z=o.homeZ+.91*Math.cos(a*1.32);
         hit=Math.hypot(o.x-pos.x,o.z-pos.z)<1.17*s.reach;break;
       case 'silver':o.h=.55;hit=input.land&&d<1.72;break;
       case 'snow':o.h=2.38+.16*Math.sin(a);hit=d<1.36&&pos.y>.69;break;
       case 'mocha':o.h+=.23;hit=input.land&&d<2.86;break;
       case 'peach':{
         const phase=(t+o.i*1.11)%3.4;
         o.h=4.9-4.44*Math.min(1,(phase/2.93)**2);
         hit=d<1.45&&o.h<1.42+Math.min(pos.y,1.3);break;
       }
       case 'night':hit=input.rush&&d<1.33;break;
     }
     if(s.tag==='school'&&friend&&Math.hypot(o.x-friend.x,o.z-friend.z)<1.34)hit=true;
     if(s.tag==='wave'&&input.rush&&d<2.45)hit=true;
     if(s.tag==='moon'&&d<3.05){
       o.x+=(pos.x-o.x)*Math.min(1,dt*4);o.z+=(pos.z-o.z)*Math.min(1,dt*4);
     }
     if(hit){o.hit=true;s.count++;hits.push(o)}
   }
   if(s.count===s.targets.length||s.age>=s.seconds)s.ended=true;
   return hits;
 }
 return {init,rank,upgrade,award,earnings,prize,combo,start,step};
})();
