// 每次打开管理页都按存储中的小岛 ID 选取，不把昵称作为存储键或指令。
globalThis.saveDesk=(()=>{
 let screen='',selected=0,operation='',incoming=null,fileRequest='';
 const db=saveSlots;
 const item=()=>db.list().find(s=>s.id===selected);
 const html=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
 const btn=(id,label,cls='white',attr='')=>button('slot-'+id,label,cls,attr);
 function close(){screen='';selected=0;incoming=null;operation=''}
 function show(page,title,content,extra=''){
   screen=page;
   if(sheet.hidden)lastTrigger=document.activeElement;
   scene.inert=true;$('sound').inert=true;sheet.hidden=false;
   sheet.innerHTML='<section class="paper sv-panel '+extra+'" role="dialog" aria-modal="true" aria-labelledby="stitle">'+
    btn('back',icon('return')+(page==='list'?'设置':'返回'),'white sv-back')+
    '<h2 id="stitle">'+title+'</h2>'+button('close','×','round close','aria-label="关闭存档管理"')+
    content+'<div class="sv-msg" id="slot-msg" role="status" aria-live="polite"></div></section>';
   sheet.querySelector('button')?.focus({preventScroll:true});
 }
 function message(text,ok=false){
   const el=$('slot-msg');
   if(el){el.textContent=text;el.classList.toggle('sv-good',ok)}
   else note(text);
 }
 function stamp(ms){
   if(!ms)return '尚未备份';
   const d=new Date(ms),pad=n=>String(n).padStart(2,'0');
   return (d.getMonth()+1)+'月'+d.getDate()+'日 '+pad(d.getHours())+':'+pad(d.getMinutes());
 }
 function cat(p){
   return catArt(Object.hasOwn(hats,p.hat)?p.hat:'',Object.hasOwn(styles,p.style)?p.style:'ginger');
 }
 function open(){
   if(!parentGate.isParent()||mode!=='home'||switchingSave)return;
   sound.stopVoice();
   selected=db.current()?.id;
   if(!selected){
     show('list','存档管理','<p class="sv-warning">无法读取存档，原数据已保留。<br>请检查存储空间后重新打开游戏。</p>');
     return;
   }
   if(noSave&&!save()){
     show('rescue','进度暂未保存','<div class="sv-confirm"><div>'+cat(progress)+'</div><h3>'+
       html(db.current().name)+'</h3><p>'+html(db.error())+'<br>离开前可先导出这次游玩的进度，以后作为新存档导入。</p>'+
       '<div class="sv-pair">'+btn('open','重新保存')+btn('export','导出当前进度','go')+'</div></div>','sv-small');
     return;
   }
   list();
 }
 function list(notice=''){
   operation='';incoming=null;
   const all=db.list(),current=db.current(),s=all.find(e=>e.id===selected)||current;
   if(!s)return;
   selected=s.id;
   const p=s.data,today=p.day===localDay(),full=all.length>=6,active=s.id===current.id;
   const used=today?p.spent:0,blocked=full?'disabled':'';
   const islands=all.map((row,i)=>{
     const picked=s.id===row.id,live=current.id===row.id;
     return btn('select-'+row.id,'<span>'+cat(row.data)+'</span><b>'+html(row.name)+'</b>'+
       (live?'<em>在玩</em>':'<small>'+yearNames[row.data.grade]+'</small>'),
       'sv-row sv-hue-'+i,'aria-pressed="'+picked+'"');
   }).join('');
   const hint=all.length>3?'':'<div class="sv-hint"><div>'+svg('0 0 360 164',
     put('islet',180,104,.72)+put('tree',124,100,.59)+put('tree',245,100,.46)+
     put('house',184,108,.56)+put('blossom',135,118,.78)+put('twig',219,121,.76))+
     '</div>每座小岛的进度和次数分开保存</div>';
   const owned=(Array.isArray(p.owned)?p.owned.length:0);
   const friends=p.pals?.known?.length||1;
   const banner='<div class="sv-hero"><div class="sv-cat">'+cat(p)+'</div><div class="sv-info">'+
     '<h3>'+html(s.name)+'</h3><p>'+yearNames[p.grade]+' · '+friends+' 只伙伴 · '+owned+' 件家具</p>'+
     '<p>今日钓鱼 '+used+' / '+p.limit+' 次'+(today&&p.run?.started?' · 可续玩':'')+'</p></div></div>';
   const content='<div class="sv-layout"><aside><div class="sv-heading">我的小岛 <b>'+all.length+' / 6</b></div>'+
     '<div class="sv-islands">'+islands+hint+'</div><div class="sv-pair">'+btn('new','＋ 新建','go',blocked)+
     btn('import','导入文件','white',blocked)+'</div></aside><div class="sv-detail">'+banner+
     '<div class="sv-actions">'+btn('rename','改名')+btn('copy','复制一份','white',blocked)+
     btn(active?'return':'switch',active?'继续游戏':'切换存档','go')+'</div>'+
     '<div class="sv-backup"><div class="sv-heading">本机备份 <small>'+stamp(s.backupAt)+'</small></div>'+
     '<div class="sv-actions">'+btn('backup',s.backupAt?'更新备份':'立即备份')+
     btn('restore','恢复备份','white',s.backupAt?'':'disabled')+btn('export','导出文件')+'</div></div>'+
     '<div class="sv-bottom"><span>上次保存　'+(s.updated?stamp(s.updated):'刚刚')+'</span>'+btn('clean','清理与删除','sv-link')+'</div></div></div>';
   show('list','存档管理',content);
   if(notice)message(notice,true);
   else if(full)message('已存满 6 座小岛。要新建或导入，请先导出并删除一份闲置存档。');
 }
 function suggest(prefix='小岛'){
   const names=db.list().map(s=>s.name);
   for(let i=1;i<=7;i++){
     const name=prefix+' '+i;
     if(!names.includes(name))return name;
   }
 }
 function nameForm(which){
   const s=item(),importing=which==='import',copying=which==='copy',rename=which==='rename';
   operation=which;
   const name=rename?s.name:importing&&!db.list().some(x=>x.name===incoming.name)?incoming.name:
    suggest(importing?'导入':copying?'副本':'小岛');
   const title={rename:'给小岛改名',copy:'复制存档',new:'新建存档',import:'导入存档'}[which];
   const info=rename?'其他进度保持不变。':importing?'来自「'+html(incoming.name)+'」。导入到新存档，不会覆盖已有进度。':
     copying?'复制「'+html(s.name)+'」的当前进度。之后两份存档分别保存。':
     '和橘子重新出发。年级、每日上限和声音沿用正在玩的存档。';
   show('name',title,'<div class="sv-form"><label for="slot-name">小岛名字 <small>最多 12 个字</small></label>'+
     '<input id="slot-name" type="text" maxlength="24" autocomplete="off" enterkeyhint="done" aria-describedby="slot-msg" value="'+html(name)+'">'+
     '<p>'+info+'</p><div class="sv-pair">'+btn('back','取消')+btn('commit',rename?'保存名字':'保存并进入','go')+'</div></div>','sv-small');
   const input=$('slot-name');
   input.value=name;
   input.onfocus=()=>input.select?.();
   input.onkeydown=e=>{
     if(e.key==='Enter'&&!e.isComposing){e.preventDefault();action('commit')}
   };
 }
 function fresh(p,reset=false){
   const data=defaults();
   for(const k of ['grade','limit','music','effects','voice','mute','tapFish','classic'])
     if(k in p)data[k]=p[k];
   if(reset){data.topic=p.topic;data.day=p.day;data.spent=p.spent}
   return data;
 }
 function cleanup(){
   const s=item(),active=s.id===db.current().id;
   function row(id,label,hint,disabled=false){
     return '<div><p>'+hint+'</p>'+btn(id,label,'white',disabled?'disabled':'')+'</div>';
   }
   show('clean','清理与删除','<div class="sv-clean"><h3>'+html(s.name)+'</h3>'+
    row('study','清除练习记录','清空周报、错题和口诀记录。保留猫咪、作品和关卡星级。')+
    row('reset','重新开始','从橘子开始。保留设置、今天已用的钓鱼次数和本机备份。')+
    row('remove','删除存档',active?'这座岛正在使用。切换到其他存档后才能删除。':'移除这座岛及其本机备份，无法撤销。',active)+'</div>','sv-small');
 }
 const prompts={
   backup:['更新备份','用现在的进度替换上一次本机备份。导出的文件不会改变。','更新备份'],
   restore:['恢复备份','将当前进度与本机备份交换。再次恢复可以换回来，今天用过的次数不会退回。','恢复备份'],
   study:['清除练习记录','清空练习周报、错题和口诀记录。本机备份和正在进行的钓鱼局会保留。','继续验证'],
   reset:['重新开始','清除游戏进度、收藏、作品和练习记录。已做的本机备份仍可恢复。','继续验证'],
   remove:['删除存档','将永久删除这份存档和它的本机备份。其他小岛不受影响。','继续验证']
 };
 function confirm(which){
   operation=which;
   const s=item(),[title,explain,label]=prompts[which];
   show('confirm',title,'<div class="sv-confirm"><div>'+cat(s.data)+'</div><h3>'+html(s.name)+'</h3><p>'+explain+'</p>'+
    '<div class="sv-pair">'+btn('back','取消')+btn('confirm',label,'go')+'</div></div>','sv-small');
 }
 function reopen(){
   // 已写入新档后阻止离场回调再保存旧对象，重建运行时的地图、题局和角色。
   switchingSave=true;
   parentGate.clear();close();sound.stopVoice();globalThis.finishIsland?.();
   sheet.innerHTML='<section class="paper"><h2>正在前往小岛…</h2></section>';
   location.reload();
 }
 function changed(ok,notice,reload=false){
   if(!ok){message(db.error());return}
   if(reload){reopen();return}
   const current=db.current();
   if(selected===current.id&&mode==='home'&&operation==='rename')home();
   list(notice);sound.play('bloom');
 }
 function verify(which){
   const s=item(),id=s.id,active=id===db.current().id;
   if(which==='remove'&&active)return;
   const reason='输入家长密码，确认'+prompts[which][0]+'「'+s.name+'」。';
   close();
   parentGate.ask(()=>{
     if(mode!=='home'||!parentGate.isParent())return;
     selected=id;
     const ok=which==='reset'?db.reset(id,fresh(s.data,true)):which==='study'?db.clearStudy(id):db.remove(id);
     if(ok&&active){reopen();return}
     if(ok&&which==='remove')selected=db.current().id;
     if(ok&&which==='remove'&&db.list().length===1&&db.current().name==='小岛 1')home();
     list(ok?'已完成「'+prompts[which][0]+'」':'');
     if(!ok)message(db.error());
   },reason);
 }
 function back(){
   if(!screen||sheet.hidden||!parentGate.isParent())return false;
   if(screen==='list'||screen==='rescue'){close();panel('settings')}
   else if(screen==='confirm'&&['study','remove','reset'].includes(operation))cleanup();
   else list();
   return true;
 }
 function exportFile(){
   try{
     const json=encodeSaveFile(screen==='rescue'?
       {name:db.current().name,data:JSON.parse(JSON.stringify(progress))}:item());
     if(globalThis.CatFiles){
       fileRequest='export';CatFiles.exportSave(json);return;
     }
     const a=document.createElement('a');
     a.download='MathStudy-'+Date.now()+'.json';
     a.href=URL.createObjectURL(new Blob([json],{type:'application/json'}));
     a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
     message('已发起下载。请保管好存档文件，里面含有练习记录。',true);
   }catch{fileRequest='';message('无法导出，请检查存档后重试。')}
 }
 function importFile(){
   fileRequest='import';
   try{
     if(globalThis.CatFiles){CatFiles.importSave();return}
     const input=document.createElement('input');input.type='file';input.accept='.json,application/json';
     input.onchange=async()=>{
       const f=input.files[0];
       if(!f){onFile('cancel');return}
       if(f.size>524288){onFile('error');return}
       try{onFile('imported',await f.text())}catch{onFile('error')}
     };
     input.oncancel=()=>onFile('cancel');
     input.click();
   }catch{onFile('error')}
 }
 function onFile(status,payload){
   const request=fileRequest;fileRequest='';
   if(!request||mode!=='home'||switchingSave)return;
   if(status==='cancel')return;
   if(request==='export'&&status==='exported'){message('存档文件已导出',true);return}
   if(request!=='import'||status!=='imported'){message('文件操作失败。请检查文件和存储空间。');return}
   // 系统文件选择器会触发切后台锁定。验证通过前不显示文件内容。
   const receive=()=>{
     if(!parentGate.isParent()||mode!=='home')return;
     open();
     if(screen!=='list')return;
     if(db.list().length>=6){message('已存满 6 座小岛。');return}
     try{incoming=decodeSaveFile(payload)}catch{message('文件无效或已损坏，请选择游戏导出的 JSON 存档。');return}
     nameForm('import');
   };
   if(parentGate.isParent())receive();
   else parentGate.ask(receive,'输入家长密码后查看并导入存档。');
 }
 globalThis.onCatFile=onFile;
 function action(id){
   if(switchingSave||mode!=='home'||!parentGate.isParent()){parentGate.lock();return}
   if(id==='open'){open();return}
   if(!screen||sheet.hidden)return;
   if(id==='back'){back();return}
   if(screen==='rescue'){if(id==='export')exportFile();return}
   const s=item();
   if(!s)return;
   const active=s.id===db.current().id;
   if(screen==='name'&&id==='commit'){
     const name=$('slot-name').value;
     if(operation==='rename'){changed(db.rename(s.id,name),'名字已保存');return}
     const data=operation==='copy'?s.data:operation==='import'?incoming.data:fresh(progress);
     changed(db.create(name,data),'',true);return;
   }
   if(screen==='clean'&&['study','reset','remove'].includes(id)){
     if(id!=='remove'||!active)confirm(id);
     return;
   }
   if(screen==='confirm'&&id==='confirm'){
     if(operation==='backup')changed(db.backup(s.id),'本机备份已更新');
     else if(operation==='restore')changed(db.restore(s.id),'已恢复备份',active);
     else if(['study','reset','remove'].includes(operation))verify(operation);
     return;
   }
   if(screen!=='list')return;
   if(/^select-[0-9]+$/.test(id)){selected=Number(id.slice(7));list();return}
   if(id==='return'){closeSheet();return}
   if(id==='switch'&&!active){changed(db.switchTo(s.id),'',true);return}
   if(id==='new'||id==='rename'||id==='copy'){nameForm(id);return}
   if(id==='clean'){cleanup();return}
   if(id==='backup'&&!s.backupAt){changed(db.backup(s.id),'已在本机备份');return}
   if(id==='backup'||id==='restore'){confirm(id);return}
   if(id==='export')exportFile();
   if(id==='import')importFile();
 }
 return {open,action,back,close};
})();
