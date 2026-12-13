// 只使用能唯一对应一句口诀的首答。重试、试听、空抓及多步混合题都不作独立测评。
const factLog=(()=>{
 const ids=[];
 for(let b=1;b<=9;b++)for(let a=1;a<=b;a++)ids.push(''+a+b);
 const day=(date=new Date())=>Math.floor(Date.UTC(date.getFullYear(),date.getMonth(),date.getDate())/86400000);
 const entry=id=>chantGarden.entry(Number(id[0]),Number(id[1]));
 const safe=v=>Number.isSafeInteger(v)&&v>=0&&v<=1000000?v:0;
 function init(p){
   const old=p.facts;p.facts={};
   for(const id of ids)for(const type of ['mul','div']){
     const key=type+id,v=old?.[key],tries=safe(v?.tries);
     if(!tries)continue;
     const right=Math.min(tries,safe(v.right)),run=Math.min(right,safe(v.run));
     p.facts[key]={tries,right,run,last:safe(v.last)};
   }
 }
 function record(p,id,type,correct,now=day()){
   if(!ids.includes(id)||!['mul','div'].includes(type)||typeof correct!=='boolean')return false;
   const key=type+id,old=p.facts[key]||{tries:0,right:0,run:0};
   p.facts[key]={tries:Math.min(1000000,old.tries+1),right:Math.min(1000000,old.right+Number(correct)),run:correct?Math.min(1000000,old.run+1):0,last:now};
   return true;
 }
 function fish(q){
   const t=q.text.replace(/\s/g,'').replace(/[□？]/g,String(q.answer));
   const m=/^(\d+)([×÷])(\d+)[＝=](\d+)$/.exec(t);
   if(!m)return;
   const [,x,op,y,z]=m,a=Number(op==='×'?x:z),b=Number(y),n=Number(op==='×'?z:x);
   if(!(a>=1&&a<=9&&b>=1&&b<=9&&a*b===n))return;
   return {id:''+Math.min(a,b)+Math.max(a,b),type:op==='×'?'mul':'div'};
 }
 function info(p,id,type,now=day()){
   const v=p.facts?.[type+id];
   if(!v)return {id,type,tries:0,right:0,run:0,status:'new',next:null,last:0};
   const next=v.last+(v.run===0?0:v.run<3?1:v.run===3?3:7);
   const status=!v.run||next<=now?'due':v.run>=3?'known':'growing';
   return {id,type,...v,next,status};
 }
 function plan(p,type='mul',pinned='',now=day(),rng=Math.random,limit=4){
   const list=ids.map(id=>({...info(p,id,type,now),shuffle:rng()}));
   function priority(q){
     if(q.id===pinned)return -10;
     if(q.status==='due')return q.run===0?-2:-1;
     return q.status==='new'?0:q.status==='growing'?1:2;
   }
   return list.sort((a,b)=>priority(a)-priority(b)||a.last-b.last||a.run-b.run||a.shuffle-b.shuffle).slice(0,limit).map(x=>x.id);
 }
 return {ids,entry,init,day,record,info,plan,fish};
})();
function rememberFact(id,type,right){
 if(factLog.record(progress,id,type,right))save();
}
function fishFact(run,q,right){
 if(run.grade!==2||run.wrong.length||(run.floatHint&&run.floatHint.index===run.index))return;
 const link=factLog.fish(q);
 if(link)rememberFact(link.id,link.type,right);
}
const flowerLog=(()=>{
 let source='chants',type='mul',chosen='';
 const labels={new:'未练',due:'该复习',growing:'在成长',known:'熟练'};
 function show(first=false){
   const F=factLog,today=F.day();
   const all=F.ids.map(id=>F.info(progress,id,type,today));
   if(!F.ids.includes(chosen))chosen=F.plan(progress,type,'',today)[0];
   const state=F.info(progress,chosen,type,today),fact=F.entry(chosen);
   const pills=Object.entries(labels).map(([key,title])=>'<span class="fl-'+key+'">'+title+' '+all.filter(v=>v.status===key).length+'</span>').join('');
   const tabs=['mul','div'].map(k=>button('fl-tab-'+k,k==='mul'?'乘法':'除法','fl-tab','aria-pressed="'+(k===type)+'"')).join('');
   const blooms=all.map(v=>{
     const {a,b,n}=F.entry(v.id),mul=type==='mul';
     const math=mul?a+'×'+b:n+'÷'+b,read=mul?a+' 乘 '+b:n+' 除以 '+b;
     return button('fl-pick-'+v.id,math+'<i>'+({new:'·',due:'↻',growing:'★',known:'✿'}[v.status])+'</i>',
       'fl-tile fl-'+v.status+(mul?'':' fl-div'),'aria-pressed="'+(chosen===v.id)+'" aria-label="'+read+'，'+labels[v.status]+'"');
   }).join('');
   const note=!state.tries?'等你第一次挑战':state.status==='due'?'下轮优先练':state.next-today===1?'明天再见':(state.next-today)+' 天后再练';
   const example=type==='mul'?fact.a+' × '+fact.b+' = '+fact.n:fact.n+' ÷ '+fact.b+' = '+fact.a;
   swap('facts',back('fl-back','返回')+`<header class="fl-top"><h1 class="bk-head">口诀花圃</h1><div>${tabs}</div></header>
   <section class="fl-sheet"><article><div class="fl-key">${pills}</div><div class="fl-grid">${blooms}</div>
     <small>只记每题第一次独立作答，连对 3 次开花。乘除分开记。</small></article>
    <aside><h2>${fact.front+fact.answer}</h2><b>${example}</b>
     <strong class="fl-${state.status}">${labels[state.status]} · ${note}</strong>
     <p>首答正确 ${state.right} / ${state.tries} 次</p><p>连续答对 ${state.run} 次</p>
     ${button('fl-say','听口诀','white')}${button('fl-focus','先练这句','go')}
    </aside></section>
    <div class="fl-foot"><p>抓玩偶复习 4 句<br><small>先练答错和到期的，再认识新口诀</small></p>
    ${button('fl-play','抓抓复习 '+icon('arrow'),'go')}</div>`);
   guide('factPage',first);
 }
 function action(a){
   if(a==='facts'){
     source=mode;chosen='';type='mul';show(true);return true;
   }
   if(mode!=='facts')return false;
   if(a==='escape'||a==='fl-back'){
     if(source==='family'){
       // 从周报返回游戏时会锁定家长入口，取消重新验证时留在菜单。
       if(typeof parentGate!=='undefined')home();
       family();
     }else if(source==='clawLobby')openClawLobby();else chantGarden.view();
     return true;
   }
   if(/^fl-tab-(mul|div)$/.test(a)){type=a.slice(-3);chosen='';show();sound.play('tap')}
   if(a.startsWith('fl-pick-')&&factLog.ids.includes(a.slice(8))){chosen=a.slice(8);show();guide('chant'+chosen)}
   if(a==='fl-say')guide('chant'+chosen);
   if(a==='fl-focus'||a==='fl-play')playClaw(type,a==='fl-focus'?chosen:'');
   return true;
 }
 return {show,action};
})();
function factAction(a){return flowerLog.action(a)}
