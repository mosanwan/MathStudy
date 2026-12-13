// 15 个独立摊位。与探险手册共用单元标识，但不改变已经取得的课本印章。
const carnival=(()=>{
 const shelves=[
  ['fair','蹦跳街','弹跳果园|小鱼分餐|糖串小火车|旋转小船|彩虹弹弓','蓄力摘果|滑着接鱼|连线送糖|转轮上船|拉弓飞跃','mul div table remain times'],
  ['survey','手作街','果摊画报|日出寻宝|折线工坊|伙伴量布|彩带派对','盖章制图|绘制路线|测量花边|换手量一量|剪彩带','sort tour length body autumn'],
  ['harbor','湖畔街','时刻小站|宝箱拼锁|账本医生|猫爪画报|环湖远足','拖车票排顺序|拼装宝石|修理竖式|贴纸编故事|画最短路线','time numbers sums comic spring']
 ];
 const booths=shelves.flatMap(([kind,street,names,tips,ids],k)=>ids.split(' ').map((id,j)=>({
    id,kind,street,k,j,n:k*5+j,name:names.split('|')[j],tip:tips.split('|')[j]
 })));
 const find=id=>booths.find(b=>b.id===id);
 const trails=['原来的脚步','樱花脚步','爱心脚步','星河脚步'];
 const goals=[0,1,6,15];
 const unlocked=p=>goals.filter(v=>count(p)>=v).length-1;
 function trail(p){
   const k=p.carnival?.trail;
   return Number.isInteger(k)&&k>=0&&k<=unlocked(p)?k:unlocked(p);
 }
 function init(p){
   const old=p.carnival;
   p.carnival={best:{},recent:[],street:[0,1,2].includes(old?.street)?old.street:0};
   for(const b of booths){
     const n=old?.best?.[b.id];
     if([1,2,3].includes(n))p.carnival.best[b.id]=n;
   }
   if(Number.isInteger(old?.trail)&&old.trail>=0&&old.trail<=unlocked(p))p.carnival.trail=old.trail;
   if(Array.isArray(old?.recent))p.carnival.recent=[...new Set(old.recent.filter(find))].slice(0,14);
 }
 const count=p=>booths.filter(b=>[1,2,3].includes(p.carnival?.best?.[b.id])).length;
 function suggest(p,rng=Math.random){
   const unseen=booths.filter(b=>!p.carnival.recent.includes(b.id)),last=find(p.carnival.recent[0]);
   const varied=unseen.filter(b=>b.kind!==last?.kind),pool=varied.length?varied:unseen;
   const fresh=pool.filter(b=>!p.carnival.best[b.id]),candidates=fresh.length?fresh:pool;
   return candidates[Math.floor(rng()*candidates.length)].id;
 }
 function remember(p,b){
   const data=p.carnival;
   const visits=[b.id,...data.recent.filter(id=>id!==b.id)];
   // 全部逛过后重新洗牌，保留最近四站，避免下一圈永远重复第一圈的顺序。
   data.recent=visits.length===booths.length?visits.slice(0,4):visits;
   data.street=b.k;
 }
 let origin='park',active=null,last=null;
 const shade=['#ef7774','#42b69c','#688fda','#bc83cd','#f6a944'];
 function sign(b){
   const {j,kind}=b,x=j*9;
   const tree=put('tree',62,117,.51,-6);
   const cat='<div class="cv-face">'+companion()+'</div>';
   const toy=kind==='fair'?[
      tree+many(4,i=>oval(40+i*14,62+i%2*8,8,8,'#fc6860')),
      put('toy-whale',80,135,.53,-12),
      many(4,i=>oval(35+i*24,72-i*6,14,14,['#ee746e','#eff3cb','#f5b044','#84dae7'][i]))+line('M34 97H126','#885143',6),
      oval(68,98,55,35,'#74d1e5')+path('M23 81H116L90 109H53Z','#c47946')+line('M63 81V29','#744536',5)+path('M68 30L104 67H68Z','#ff6277'),
      put('mill',75,117,.67,9)
   ][j]:kind==='survey'?[
      put('flowers',70,104,.53),tree+oval(113,48,22,22,'#ffcf44'),
      line('M29 99L64 52L111 80L144 25','#ba6039',14)+line('M29 96L64 49L111 77L144 22','#ffe790',8),
      put('paw',43,44,1.55,-9),put('yarn',78,107,.82,-14)
   ][j]:[
      oval(70,72,40,40,'#e98761')+oval(70,72,34,34,'#fffbe2')+line('M70 48V72L88 79','#63392d',5),
      put('toy-parcel',74,113,.5,-5),put('book',41,37,1.53,6),put('blossom',72,75,2.53),put('house',71,117,.45)
   ][j];
   return '<div class="cv-picture">'+svg('0 0 260 141',oval(130,118,111,17,'#4eb48877')+put('cloud',141,25,.35)+toy+oval(214-x,86,6,6,'#fff8ab'))+cat+'</div>';
 }
 function page(first=false){
   active=null;
   const data=progress.carnival,k=data.street,level=unlocked(progress);
   const next=level<3?'再集 '+(goals[level+1]-count(progress))+' 枚花章解锁'+trails[level+1]:'脚步特效全部解锁';
   const effects=level?button('cv-trail',trails[trail(progress)]+'　换一换','cv-trail'):'<span class="cv-preview">跑起来，花瓣跟着飘</span>';
   const tabs=shelves.map(([,name],i)=>button('cv-tab-'+i,name,'cv-tab','aria-pressed="'+(i===k)+'"')).join('');
   const doors=booths.filter(b=>b.k===k).map(b=>{
     const n=data.best[b.id]||0;
     return button('cv-visit-'+b.id,sign(b)+'<b>'+b.name+'</b><small>'+b.tip+'</small><em>'+(n?'★'.repeat(n):'去玩')+'</em>','cv-booth','style="--paint:'+shade[b.j]+'"');
   }).join('');
   swap('carnival',back('cv-close','返回')+`<header><h1 class="bk-head">猫咪游园会</h1><span>花章　${count(progress)} / 15</span></header>
     <div class="cv-tabs">${tabs}</div><div class="cv-stands">${doors}</div>
     <footer class="cv-foot"><div>${effects}<small>${next}</small></div>
     ${button('cv-draw','让小猫选一站 '+icon('arrow'),'go cv-draw')}</footer>`);
   guide('carnival',first);
 }
 function link(id){
   const b=find(id),n=progress.carnival?.best?.[id]||0;
   return button('cv-direct-'+id,'<span>'+(n?'★'.repeat(n):'玩一玩')+'</span><b>'+b.name+'</b>'+icon('arrow'),'cv-link','aria-label="玩一玩 · '+b.name+'"');
 }
 function go(id){
   const b=find(id);if(!b)return;
   active=b;last=b;remember(progress,b);save();sound.play('travel');
   if(b.kind==='fair')openFair(id);
   else if(b.kind==='survey')openSurvey(id);
   else openHarbor(id);
 }
 function finish(id,stars){
   if(!active||active.id!==id||active.kind!==mode||![1,2,3].includes(stars))return false;
   const b=active;active=null;
   const data=progress.carnival,previous=data.best[id]||0;
   const oldLevel=unlocked(progress);
   data.best[id]=Math.max(stars,previous);
   const level=unlocked(progress),gift=level>oldLevel;
   if(gift&&data.trail!==0)data.trail=level;
   save();
   swap('questWin',back('cv-back','回到入口')+`<section class="bk-won cv-win">
    <h2>${b.name} · ${previous?'完成啦！':'花章到手！'}</h2>
    <div class="bk-result-stars">${many(3,i=>'<i class="'+(stars>i?'got':'')+'">★</i>')}</div>
    ${sign(b)}${gift?'<strong>解锁'+trails[level]+'！回小岛跑一跑吧</strong>':''}<p>${previous?'最佳 '+data.best[id]+' 星':'爪印 +1'}　·　花章 ${count(progress)} / 15</p>
    <footer>${button('cv-back',origin==='book'?'回手册':'逛摊位')}${button('cv-replay','再玩一次')}${button('cv-draw','换个玩法'+icon('arrow'),'go')}</footer></section>`);
   sound.play('win');talk(previous?'bookAgain':'qPicnic');burst(600,255,35,226);
   globalThis.petEvent?.('lesson',{id:'carnival',level:b.n,item:b.n%3});return true;
 }
 function act(a){
   if(a==='carnival'&&mode==='park'){origin='park';page(true);return true}
   if(a.startsWith('cv-direct-')&&mode==='book'){origin='book';go(a.slice(10));return true}
   if(!['carnival','questWin','survey','fair','harbor'].includes(mode))return false;
   if(a==='cv-close'||a==='escape'&&mode==='carnival'){openPark();return true}
   if(a==='cv-back'||a==='escape'||a==='bk-return'){
     if(origin==='book')openBook(progress.book.mark);else page();return true;
   }
   if(a==='cv-trail'&&mode==='carnival'){
     const k=(trail(progress)+1)%(unlocked(progress)+1);
     progress.carnival.trail=k;save();page();sound.play('drop',k+1);note('小岛上换成了'+trails[k]);return true;
   }
   if(a==='cv-draw'){go(suggest(progress));return true}
   if(a==='cv-replay'&&last){go(last.id);return true}
   if(a.startsWith('cv-visit-')){go(a.slice(9));return true}
   if(/^cv-tab-[012]$/.test(a)){progress.carnival.street=Number(a.slice(-1));save();page();sound.play('tap');return true}
   if(a.startsWith(mode+'-'))globalThis[mode+'Action']?.(a);
   return true;
 }
 return {init,link,count,booths,remember,suggest,finish,act,unlocked,trail};
})();
function finishQuest(id,stars){return carnival.finish(id,stars)}
function carnivalAction(a){return carnival.act(a)}
