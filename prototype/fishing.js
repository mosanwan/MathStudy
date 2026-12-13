const tiers=[
 {name:'轻松',type:'找答案',size:3,pay:1},
 {name:'进阶',type:'找缺数',size:4,pay:2},
 {name:'挑战',type:'两步算',size:5,pay:3}
];
const fishColors=[['#ff9c72','#d75f51'],['#7bd8ec','#358ca6'],['#ffcd5f','#d58935']];
function fishIcon(i){
 const [fill,edge]=fishColors[i];
 return svg('0 0 220 154',`<g stroke="${edge}" stroke-width="5" fill="${fill}" stroke-linejoin="round">
 <path d="M147 79 Q212 15 205 55 Q198 74 211 108Q213 147 147 100Z"/>
 <path d="M69 41Q87 -3 128 18L142 55M98 122Q136 164 155 122L161 97"/>
 <path d="M166 72Q143 24 82 31C-9 35 -11 135 86 137Q151 140 166 95Z"/>
 </g>
 ${path('M15 99Q71 133 161 93Q137 139 78 133Q26 131 15 99','#fff4d4')}
 ${oval(43,65,9,11,'#583d43')}${oval(40,61,3.3,3.3,'white')}${oval(47,85,12,6,'#ff8d85')}
 ${line('M18 79Q24 89 31 79','#77453c',4)}
 ${line('M69 43Q84 38 99 42','#fff6d8',6)}
 <path d="M104 95Q156 79 141 113Q125 131 104 95" fill="${fill}" stroke="${edge}" stroke-width="4"/>`);
}
function hearts(count){
 return many(3,i=>svg('0 0 50 45',`<path d="M25 42C-17 17 10 -8 25 10C42 -8 66 16 25 42Z" fill="${i<count?'#ff6980':'#ddcfc7'}" stroke="${i<count?'#c24659':'#af9f97'}" stroke-width="3"/>${oval(14,12,4,3,'#fff7e7')}`));
}
function localDay(now=new Date()){
 return [now.getFullYear(),now.getMonth()+1,now.getDate()].join('-');
}
function resetDay(){
 const day=localDay();
 if(progress.day!==day){
   progress.day=day;progress.spent=0;progress.run=null;save();
 }
}
const leftToday=()=>Math.max(0,progress.limit-progress.spent);
let anglerStage=null,anglerUnavailable=false;
function useAngler(){
 return !progress.tapFish&&!anglerUnavailable&&typeof openAngler==='function'&&typeof THREE!=='undefined';
}
function dock(){
 const announce=!['dock','judging','fish','review','result'].includes(mode);
 resetDay();
 const p=progress,r=p.run;
 const selection=r?r.difficulty:p.difficulty, topic=r?topics[r.grade][r.topic]:courseTitle();
 const title=yearNames[r?r.grade:p.grade]+' · '+topic;
 const badge=button('topics',title+(r?'':'　﹀'),'white topic-button',r?'disabled':'');
 const control='<div class="fish-method" role="group" aria-label="钓鱼玩法">'+
   button('fish-stick','摇杆扑鱼','fish-way','aria-pressed="'+useAngler()+'"')+
   button('fish-tap','点按钓鱼','fish-way','aria-pressed="'+!useAngler()+'"')+'</div>';
 const levels=tiers.map((t,i)=>button('tier-'+i,`
   ${fishIcon(i)}<b>${t.name}</b><span>${t.type} · ${t.size} 题</span>
   <em>${icon('paw')} × ${t.pay}${typeof powerBook==='undefined'?'':'　星砂 × '+powerBook.earnings(i)}</em>`,'tier '+(selection===i?'picked':''),r&&selection!==i?'disabled':'aria-pressed="'+(selection===i)+'"')).join('');
 const bottom=r?'已答对 '+r.index+' 题 · 剩 '+r.lives+' 颗心 · 已计次数':p.limit===0?'钓鱼先休息，去游乐场和小猫玩一会儿吧！':'每次有 3 颗心，答错扣 1 颗。首次作答计 1 次。';
 const play=button('cast',r?'继续钓鱼':leftToday()?'开始钓鱼':p.limit===0?'已暂停':'今日已完成','go',!r&&!leftToday()?'disabled':'');
 swap('dock',goHome()+`<h1 class="board-title">小猫钓鱼</h1>
 <div class="dock arrive"><div class="dock-status">${badge}${control}<span>今日剩余 ${leftToday()} / ${p.limit} 次</span></div>
 <div class="tiers">${levels}</div><p>${bottom}</p>
 <div class="choices">${r?button('quit','结束本局'):button('garden','回小屋')}${p.review.length?button('review','错题重练'):''}${play}</div></div>`);
 globalThis.guide?.(r?'resume':leftToday()?'dock':'limit',announce);
}
function newRun(){
 resetDay();
 if(!progress.run){
   if(!leftToday()){dock();return}
   const {grade,difficulty:g,topic}=progress;
   const qs=[];
   for(let i=0;i<tiers[g].size;i++){
     let q=questQuestion(grade,topic[grade],g);
     for(let retry=0;retry<8&&qs.some(t=>t.text===q.text);retry++)q=questQuestion(grade,topic[grade],g);
     qs.push(q);
   }
   progress.run={grade,topic:topic[grade],difficulty:g,qs,lives:3,index:0,combo:0,wrong:[],started:false};
   save();
 }
 sound.play('travel');fishGame(true);
 const r=progress.run;
 if(!anglerStage)globalThis.fishVoice?.('start',r,r.qs[r.index]);
}
function fishGame(start=false){
 const r=progress.run,q=r.qs[r.index],tier=tiers[r.difficulty];
 let fallback=false;
 if(useAngler()){
   if(!anglerStage)anglerStage=openAngler(r);
   if(anglerStage){anglerStage.question(q,start);return}
   anglerUnavailable=fallback=true;
 }
 const row=q.options.map((answer,i)=>button('catch-'+i,fishIcon(i)+'<b>'+answer+'</b>','fish fish'+i+(r.wrong.includes(i)?' escaped':''),r.wrong.includes(i)?'disabled':'aria-label="小鱼 '+answer+'"')).join('');
 swap('fish',back('dock','返回副本')+`
 <div class="fishing-top"><div aria-label="剩余 ${r.lives} 颗心">${hearts(r.lives)}</div>
 <b>${tier.name} · 第 ${r.index+1} / ${tier.size} 题</b><span>连对 ${r.combo} 题</span></div>
 <div class="catch-layer" id="catch-feedback" role="status" aria-atomic="true"></div>
 <div class="cat-raft">${svg('-136 -195 272 270',put('pad',0,9))}<div>${companion()}</div></div>
 <div class="fish-sum"><h1>${q.text}</h1><p role="status" id="fishhelp">${r.wrong.length?q.hint:'点一点，哪条小鱼带着答案？'}</p></div>
 <div class="shoal">${row}</div>
 <div class="bubbles">${many(12,i=>`<i style="left:${(i*29+4)%100}%;animation-delay:-${(i*0.83)%4}s"></i>`)}</div>`);
 globalThis.guide?.('fish'+r.difficulty,false);
 if(r.wrong.length&&globalThis.explain)globalThis.talk?.(explain({...q,grade:r.grade}));
 if(fallback)note('这里暂时用不了摇杆，点带答案的小鱼吧！');
}
function catchBadge(right){
 if(right)return svg('0 0 112 110',`
   <path d="M48 14Q56 0 64 14L76 35 99 39Q113 41 103 53L86 70 90 94Q92 108 78 101L56 90 34 101Q20 108 22 94L26 70 9 53Q-1 41 13 39L36 35Z" fill="#ffcf4e" stroke="#b16a30" stroke-width="5" stroke-linejoin="round"/>
   ${line('M36 55L51 70 77 43','#795126',9)}`);
 return svg('0 0 112 110',`<g fill="#fa6279" stroke="#ab424c" stroke-width="5" stroke-linejoin="round">
   <g class="heart-left"><path d="M55 27C37 -5 4 12 8 41Q10 63 54 96L44 62 58 53 44 46Z"/>${oval(25,30,6,8,'#fff1e1')}</g>
   <path class="heart-right" d="M58 27C75 -5 108 12 104 41Q102 63 58 96L66 64 56 61 72 50 58 43Z"/>
 </g>`);
}
// 动效跟随本题的 DOM，一旦返回码头或换题，整层一起移除。
function showCatch(r,q,n,right,previous){
 const broken=previous>1?'连对 '+previous+' 题中断':'';
 const title=right?(r.combo>1?'连续答对 '+r.combo+' 题！':'钓到啦，答对了！'):'失去 1 颗心';
 const sum=q.text.includes('□')?q.text.replace('□',q.answer):q.text.replace(/\s*[＝=]\s*[？?]$/,'')+' ＝ '+q.answer;
 const detail=right?sum:['剩余 '+r.lives+' 颗心',broken,!r.lives?'本局结束':!broken?'小鱼溜走啦':''].filter(Boolean).join(' · ');
 const spray=many(12,k=>{
   const dx=(k%2?1:-1)*(40+Math.floor(k/2)*26),dy=85+(k*37)%79;
   return `<i style="--dx:${dx}px;--dy:-${dy}px;--lag:${(k%4)*27}ms"></i>`;
 });
 const bits=many(6,k=>`<i style="--x:${(k%2?1:-1)*(55+k*4)}px;--y:${(k%3-1)*64}px"></i>`);
 scene.querySelector('.cat-raft')?.classList.add(right?'catch-hit':'catch-miss');
 $('catch-feedback').innerHTML=`
   <div class="catch-banner ${right?'catch-good':'catch-loss'}">
     <div class="catch-badge" aria-hidden="true">${catchBadge(right)}${bits}</div>
     <div><b>${title}</b><p>${detail}</p></div>
   </div>
   <div class="catch-splash" style="left:${260+n*340}px;--delay:${right?0:420}ms" aria-hidden="true">${spray}</div>`;
}
function answerFish(n){
 if(mode!=='fish')return;
 if(progress.day!==localDay()){dock();note('新的一天，重新选一趟冒险吧！');return}
 const p=progress,r=p.run,q=r.qs[r.index],target=scene.querySelector('.fish'+n);
 if(!target||!Number.isInteger(n)||n<0||n>=q.options.length||r.wrong.includes(n))return;
 if(!r.started){
   if(!leftToday()){p.run=null;save();dock();return}
   p.spent++;r.started=true;
   online.publish('run:start',{grade:r.grade,topic:r.topic,difficulty:r.difficulty});
 }
 online.publish('run:answer',{index:r.index,choice:n});
 const right=q.options[n]===q.answer,previous=r.combo,recovered=right&&r.wrong.length>0;
 globalThis.recordAttempt?.(r,right);
 globalThis.fishFact?.(r,q,right);
 mode='judging';target.disabled=true;
 if(right){
   r.index++;r.combo++;r.wrong=[];
   globalThis.fishVoice?.('right',r,q);
   target.classList.add('got');
   scene.querySelector('.fishing-top span').textContent='连对 '+r.combo+' 题';
   sound.play('drop',r.combo+1);burst(260+n*340,anglerStage?309:475,18,125);
 }else{
   if(!r.wrong.length){
     const entry={...q,options:q.options.slice(),grade:r.grade,topic:r.topic,difficulty:r.difficulty};
     p.review=recentMistakes([entry,...p.review]);
   }
   r.lives--;r.combo=0;r.wrong.push(n);
   globalThis.fishVoice?.('wrong',r,q);
   target.classList.add('miss');
   const lifeBox=scene.querySelector('.fishing-top div');
   lifeBox.innerHTML=hearts(r.lives);
   lifeBox.setAttribute('aria-label','剩余 '+r.lives+' 颗心');
   lifeBox.setAttribute('data-lost',r.lives);
   scene.querySelector('.fishing-top span').textContent='连对 0 题';
   sound.play('escape');
 }
 showCatch(r,q,n,right,previous);
 const end=!r.lives||r.index===r.qs.length;
 if(end){
    p.run=null;
    if(right)p.trips[r.grade]+=tiers[r.difficulty].pay;
    online.publish('run:finish',{completed:right});
 }
 const sand=end&&right&&typeof powerBook!=='undefined'?powerBook.award(p,powerBook.earnings(r.difficulty,r.lives===3)):0;
 if(recovered)globalThis.petEvent?.('recover');
 if(end&&right)globalThis.petEvent?.('catch',{difficulty:r.difficulty,grade:r.grade,perfect:r.lives===3});
 save();
 const delay=right?(r.combo===2?2450:1350):end?2650:2200;
 const next=()=>end?result(r,right,sand):fishGame();
 if(anglerStage)anglerStage.feedback(n,right,delay,next);
 else turnTimer=setTimeout(next,delay);
}
function result(r,completed,sand=0){
 const tier=tiers[r.difficulty];
 const line=completed?'带回 '+tier.pay+' 枚爪印'+(sand?' · 星砂 +'+sand:'')+' · 小猫 Lv.'+petLevel():'爱心用完了，这趟没有爪印';
 const details='<div class="equation">'+line+'<p>答对 '+r.index+' 题　今天还剩 '+leftToday()+' 次</p></div>';
 const actions=button('home','回首页')+button(completed?'garden':'review',completed?'去布置小屋':'错题重练','go');
 swap('result',celebrate(completed?'满载而归！':'本局结束啦',companion(!completed),details,actions));
 globalThis.talk?.(completed?'won':'lost');
 if(completed){sound.play('win');burst(595,300,35,235)}else sound.play('hint');
}
// 错题重练单独保存。退出后仍记得用过提示和已做完的原题，不修改钓鱼中的进度。
let retry=null,reviewOrigin='dock';
function recentMistakes(rows){
 const seen=new Set();
 return rows.filter(q=>{
   const key=q.text.replace(/\s/g,'');
   if(seen.has(key))return false;
   seen.add(key);return true;
 }).slice(0,5);
}
function retryOptions(q){
 const values=Array.isArray(q.options)?q.options.map(String):[];
 const answer=String(q.answer);
 if(values.length!==3||new Set(values).size!==3||!values.includes(answer)){
   // 早期存档只有答案。分数调整分母，小数按最小数位做整数加减。
   values.length=0;values.push(answer);
   if(answer.includes('/')){
     const [a,b]=answer.split('/').map(Number);
     const gcd=(x,y)=>y?gcd(y,x%y):x;
     for(const [n,d] of [[a,b+1],[a+1,b+1]]){
       const g=gcd(n,d);
       values.push(n/g+'/'+d/g);
     }
   }else{
     const digits=(answer.split('.')[1]||'').length,scale=10**digits,n=Number(answer.replace('.',''));
     const delta=Math.random()<.5?1:2;
     for(const d of [n>=delta?-delta:1,n>=delta?1:2])values.push(String((n+d)/scale));
   }
 }
 for(let i=values.length-1;i>0;i--){
   const j=Math.floor(Math.random()*(i+1));
   [values[i],values[j]]=[values[j],values[i]];
 }
 return values;
}
function retryVariation(entry){
 const {grade,topic,difficulty}=entry;
 if(!topics[grade]?.[topic]||!tiers[difficulty])return null;
 const operations=q=>q.text.replace(/[^+−×÷%]/g,'');
 let fallback=null,sameOperation=null;
 for(let i=0;i<24;i++){
   const next=questQuestion(grade,topic,difficulty);
   if(next.text===entry.text)continue;
   if(operations(next)===operations(entry)){
     if(next.answer!==entry.answer)return next;
     sameOperation=next;
   }
   fallback=next;
 }
 return sameOperation||fallback;
}
function retryPage(title,message,body){
 const label=retry?'回到错题列表':reviewOrigin==='home'?'回首页':'回到钓鱼副本';
 swap('review',back('review-back',label)+`
 <h1 class="board-title">${title}</h1>
 <aside class="retry-friend"><p role="status">${message}</p>
   <div class="retry-cat">${svg('-136 -195 272 270',put('pad',0,9))}<div>${companion()}</div></div>
 </aside>
 <section class="retry-paper">${body}</section>`);
}
function retrySubject(q){
 const name=topics[q.grade]?.[q.topic];
 return name?yearNames[q.grade]+' · '+name:'上次的练习';
}
function review(){
 const entering=mode!=='review';
 if(mode!=='review')reviewOrigin=mode==='home'?'home':'dock';
 retry=null;
 const entries=recentMistakes(progress.review);
 if(entries.length!==progress.review.length){progress.review=entries;save()}
 if(!entries.length){
   retryPage('错题重练','想去湖边钓鱼吗？','<h2>还没有错题</h2><p>钓鱼时答错的题会留在这里。</p>'+button('fish','去钓鱼','go'));
   return;
 }
 const rows=entries.map((q,i)=>{
   const state=q.practice;
   const status=state?.done?(state.firstHint||state.hint?'提示后完成':'独立完成'):state?.next?'换题试试':state?.hint?'继续练':'再试试';
   return button('retry-'+i,`<span><b>${q.text}</b><small>${retrySubject(q)}</small></span>
    <strong>${status}</strong>${icon('arrow')}`,'retry-row'+(state?.done?' practiced':''));
 }).join('');
 retryPage('错题重练','点一道题，我陪你算！<small>重练不扣心，也不占钓鱼次数。</small>',
   '<div class="retry-list">'+rows+'</div>');
 globalThis.guide?.('review',entering);
}
function reviewBack(){
 if(retry)review();
 else if(reviewOrigin==='home')home();
 else dock();
 return true;
}
function beginRetry(entry){
 const work=entry.practice?.done?{}:entry.practice||{};
 const q=work.next||entry;
 retry={entry,work,q,options:retryOptions(q),missed:[],solved:false};
 drawRetry();
}
function drawRetry(){
 const {entry,work,q,options,missed}=retry;
 const prompt=work.hint?(missed.length?'再想想。':'')+(q.hint||'把每个选项放进算式里试试。'):'先自己算一算，再选一个答案。';
 const picks=options.map((value,i)=>button('pick-'+i,value,'white retry-pick',missed.includes(i)?'disabled':'')).join('');
 const help=work.hint?'<p>看看小猫的提示吧！</p>':button('retry-hint','请小猫提示','white retry-hint');
 retryPage(work.next?'换一道试试':'再试一次',prompt,
   `<p>${retrySubject(entry)}</p><h2>${q.text}</h2><div class="retry-options">${picks}</div>${help}`);
 globalThis.guide?.(work.next?'next':'retry',!work.hint);
 if(work.hint&&globalThis.explain)globalThis.talk?.(explain({...q,grade:entry.grade}));
}
function answerRetry(i){
 if(!retry||retry.solved)return;
 const {entry,work,q,options,missed}=retry;
 if(i!==null&&(!options[i]||missed.includes(i)))return;
 entry.practice=work;
 if(i===null||options[i]!==String(q.answer)){
   if(i!==null)missed.push(i);
   work.hint=true;
   save();drawRetry();sound.play('hint');return;
 }
 retry.solved=true;
 const second=!!work.next,assisted=!!work.hint;
 const next=second?null:retryVariation(entry);
 if(next){
   work.firstHint=assisted;work.hint=false;work.next=next;
 }else{
   work.done=true;
   globalThis.recordReview?.();
   globalThis.petEvent?.('retry');
 }
 save();
 const label=(second?'换题':'原题')+(assisted?'看提示后答对啦！':'独立答对啦！');
 const sum=q.text.includes('□')?q.text.replace('□',q.answer):q.text.replace(/\s*[＝=]\s*[？?]$/,'')+' ＝ '+q.answer;
 const feedback=next?'换一道同类题，再试试！':assisted?'练完啦！下次试着自己算。':
   work.firstHint?'这次没用提示，进步啦！':'你独立完成了！';
 const actions=button('review','回错题本',next?'white':'go')+(next?button('retry-next','换一道试试','go'):'');
 retryPage(next?'原题答对啦':'重练完成',feedback,`
   <div class="retry-success">${icon('tick')}${label}</div><h2>${sum}</h2>
   <div class="choices">${actions}</div>`);
 globalThis.guide?.(assisted?'helped':'solo');
 sound.play(next?'bloom':'meow');burst(236,405,18,128);
}
function fishAction(action){
 if(action==='fish-stick'||action==='fish-tap'){
   if(mode==='dock'){
     progress.tapFish=action==='fish-tap';anglerUnavailable=false;
     save();dock();sound.play('tap');
     if(!progress.tapFish&&!useAngler())note('这里暂时用不了摇杆，点带答案的小鱼吧！');
   }
   return true;
 }
 if(action==='fish-float'){anglerStage?.float();return true}
 if(action==='quit'){panel('quit');return true}
 if(action==='fish'||action==='dock'){
   if(progress.run&&!progress.run.started)progress.run=null;
   dock();save();return true;
 }
 if(action==='review'){review();return true}
 if(mode==='review'){
   if(action==='review-back')return reviewBack();
   if(action==='retry-next'&&retry?.solved&&retry.work.next&&!retry.work.done){beginRetry(retry.entry);return true}
   if(action==='retry-hint'){answerRetry(null);return true}
   if(/^retry-[0-4]$/.test(action)&&!retry){
     const q=progress.review[Number(action.slice(-1))];
     if(q)beginRetry(q);
     return true;
   }
   if(/^pick-[012]$/.test(action)){answerRetry(Number(action.slice(-1)));return true}
 }
 if(action==='cast'){newRun();return true}
 if(action.startsWith('tier-')){
   if(!progress.run){progress.difficulty=Number(action.slice(-1));save();dock();sound.play('tap')}
   return true;
 }
 if(action.startsWith('catch-')){if(!anglerStage)answerFish(Number(action.slice(-1)));return true}
 return false;
}
