// 本机家长设置，密码与游戏存档分开。授权只持续到关闭、离开前台或闲置超时。
const parentGate=(()=>{
 const sizes={min:0,max:10};
 let session=false,until=0,dialog=null,seq=0,timer=0,expiry=0,draft=0;
 const isParent=()=>session&&systemActive&&!document.hidden&&Date.now()<until;
 function clear(){
   seq++;dialog=null;session=false;until=0;
   clearTimeout(timer);clearTimeout(expiry);
 }
 function lock(){
   if(!session&&!dialog)return;
   clear();
   if(!sheet.hidden)closeSheet();
   if(mode==='family')home();
 }
 function touch(){
   if(!session&&!dialog)return;
   if(!systemActive||document.hidden||Date.now()>=until){lock();return}
   until=Date.now()+120000;
   clearTimeout(expiry);expiry=setTimeout(lock,120000);
 }
 function enter(destination){
   clear();
   if(!systemActive||document.hidden)return;
   session=true;until=Date.now()+120000;touch();
   if(typeof destination==='function'){destination();return}
   if(destination==='family'){
     if(!sheet.hidden)closeSheet(true);
     family();
   }else panel(destination);
 }
 function ask(destination,reason=''){
   if(!systemActive||document.hidden)return;
   if(sheet.hidden)lastTrigger=document.activeElement;
   clear();
   const status=pinStore.status();
   dialog={target:destination,stage:status.state==='new'?'create':destination==='change'?'old':'verify',
           reason,input:'',previous:'',repeat:'',busy:false};
   until=Date.now()+120000;touch();
   sound.stopVoice();sheet.hidden=false;scene.inert=true;$('sound').inert=true;
   const keys=[1,2,3,4,5,6,7,8,9,'del',0,'ok'];
   sheet.innerHTML=`<section class="paper pg-panel" role="dialog" aria-modal="true" aria-labelledby="stitle">
      ${button('close','×','round close','aria-label="取消"')}
      <div class="pg-side"><div class="pg-cat">${companion()}</div><h2 id="stitle"></h2>
        <p id="pg-tip"></p><div class="pg-dots" role="img" aria-label="未输入">${many(6,()=>'<i></i>')}</div>
        <p id="pg-error" role="status" aria-live="polite"></p>
      </div>
      <div class="pg-keys">${keys.map(n=>button('pin-'+n,n==='ok'?'确定':n==='del'?'退格':n+'',n==='ok'?'go':'white',n==='del'?'aria-label="删除一位"':'')).join('')}</div>
   </section>`;
   refresh();
   sheet.querySelector('[data-act="close"]').focus({preventScroll:true});
 }
 function refresh(message=''){
   const d=dialog;if(!d)return;
   const check=pinStore.status(),failed=check.state==='error',pause=check.seconds;
   const text={
     create:['设置家长密码','首次使用，请家长设置 6 位数字。<br>请妥善保存，只在本机生效。'],
     confirm:['再输入一次','请重复输入刚才的 6 位数字。'],
     verify:['家长验证','输入 6 位家长密码后再进入。'],
     old:['修改家长密码','请先输入现在的 6 位密码。'],
     replace:['设置新密码','请输入新的 6 位数字。']
   }[d.stage];
   $('stitle').textContent=failed?'家长设置已锁定':text[0];
   if(d.reason&&!failed&&d.stage==='verify')$('pg-tip').textContent=d.reason;
   else $('pg-tip').innerHTML=failed?'暂时无法读取本机密码。<br>请检查本机存储后重试。':text[1];
   $('pg-error').textContent=failed?'':pause?'请在 '+pause+' 秒后再试':d.busy?'正在验证…':message;
   const dots=sheet.querySelector('.pg-dots');
   dots.setAttribute('aria-label','已输入 '+d.input.length+' 位');
   Array.from(dots.children).forEach((dot,i)=>dot.classList.toggle('full',d.input.length>i));
   for(const b of sheet.querySelectorAll('[data-act^="pin-"]')){
     b.disabled=failed||!!pause||d.busy||(b.dataset.act==='pin-ok'&&d.input.length!==6)||(b.dataset.act==='pin-del'&&!d.input);
   }
   clearTimeout(timer);if(pause)timer=setTimeout(()=>refresh(),500);
 }
 function go(target){
   if(isParent())return true;
   ask(target);return false;
 }
 async function input(k){
   const d=dialog;
   if(!d||d.busy||!systemActive||document.hidden)return;
   const state=pinStore.status();
   if(state.state==='error'||state.seconds){refresh();return}
   if(/^[0-9]$/.test(k)){if(d.input.length<6)d.input+=k;refresh();return}
   if(k==='del'){d.input=d.input.slice(0,-1);refresh();return}
   if(k!=='ok'||d.input.length!==6)return;
   const pin=d.input;d.input='';
   if(['create','replace'].includes(d.stage)){
     if(pin===d.previous){refresh('新密码要和原密码不同');return}
     d.repeat=pin;d.stage='confirm';refresh();return;
   }
   if(d.stage==='confirm'&&d.repeat!==pin){
     d.repeat='';d.stage=d.previous?'replace':'create';refresh('两次输入不一致，请重新设置');return;
   }
   const saving=d.stage==='confirm',id=seq;
   d.busy=true;refresh();
   const result=saving?await pinStore.set(pin,d.previous):await pinStore.verify(pin);
   if(id!==seq||dialog!==d)return;
   if(!systemActive||document.hidden||Date.now()>=until){lock();return}
   d.busy=false;
   if(!result.ok){
     if(saving){d.repeat='';d.stage=d.previous?'old':pinStore.status().state==='ready'?'verify':'create';d.previous=''}
     refresh(result.code==='wrong'?'密码不对，请重试':'暂时无法验证，请稍后再试');return;
   }
   if(d.stage==='old'){d.previous=pin;d.stage='replace';refresh();return}
   const change=d.target==='change';
   enter(change?'settings':d.target);
   if(saving)note(change?'家长密码已修改':'家长密码已设置');
 }
 function settings(volume){
   draft=progress.limit;
   const year=yearNames[progress.grade];
   return `${button('slot-open',icon('home-door')+'存档管理','white pg-saves')}
     <div class="pg-grid"><section class="pg-budget"><h3>每日副本次数</h3>
       <p class="pg-active-name">${saveSlots.current()?.name||'存档不可用'} · 各年级共用</p>
       <div class="pg-counter">${button('budget-less','−','white','aria-label="减少次数"')}
       <strong id="pg-max"></strong>${button('budget-more','＋','white','aria-label="增加次数"')}</div>
       <p id="pg-left" role="status"></p>
       ${button('budget-save','保存次数','go')}
       <small>每天 0～10 次，0 表示暂停新副本。<br>不影响已经计次的本局。</small>
     </section><section class="pg-options">
       <h3>声音</h3>${volume('music','背景音乐')}${volume('effects','游戏音效')}${volume('voice','语音讲解')}
       <div>${button('grade',year+' · 切换年级','white')}${button('family','练习周报','white')}</div>
       <div>${button('change','修改密码','white')}${button('budget-finish','完成','go')}</div>
     </section></div>`;
 }
 function budget(k){
   if(!isParent()||!$('pg-max'))return;
   if(k==='more')draft=Math.min(sizes.max,draft+1);
   if(k==='less')draft=Math.max(sizes.min,draft-1);
   let failed=false,msg='';
   if((k==='save'||k==='finish')&&draft!==progress.limit){
     const old=progress.limit;
     progress.limit=draft;
     if(!save()){progress.limit=old;failed=true;msg='未能保存，请检查本机存储'}
     else{sound.play('bloom');msg='已保存　'}
   }
   if(k==='finish'&&!failed){closeSheet();return}
   const used=progress.day===localDay()?progress.spent:0;
   const set=(key,off)=>sheet.querySelector('[data-act="budget-'+key+'"]').disabled=off;
   set('less',draft===sizes.min);set('more',draft===sizes.max);set('save',draft===progress.limit);
   $('pg-max').textContent=draft;
   $('pg-left').textContent=failed?msg:(draft===progress.limit?msg:'保存后　')+'今日已用 '+used+' 次，还剩 '+Math.max(0,draft-used)+' 次';
 }
 document.addEventListener('keydown',e=>{
   if(!dialog)return;
   if(e.key==='Escape')return;
   const key=e.key==='Enter'?'ok':e.key==='Backspace'?'del':/^[0-9]$/.test(e.key)?e.key:'';
   if(key){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat){touch();input(key)}}
 },true);
 for(const key of ['pointerdown','keydown'])document.addEventListener(key,touch,true);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)lock()});
 addEventListener('blur',lock);addEventListener('pagehide',lock);
 return {isParent,clear,lock,go,ask,input,settings,budget};
})();
