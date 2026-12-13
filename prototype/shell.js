const scene=$('scene'), sheet=$('sheet');
const key='dongting-adventure-preview-1';
const names=['暖暖窝','莲子湾','月亮渡'];
const sizes=[[3,2],[3,4],[4,3]];
const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;
const defaults=()=>({done:0,festival:0,stats:[],night:false,hat:'',mute:false,music:45,effects:70,voice:90,classic:false,grade:2,style:'ginger',
  topic:[0,0,0,0,0,0,0],trips:[0,0,0,0,0,0,0],owned:[],placed:[],
  limit:3,day:'',spent:0,run:null,review:[],difficulty:0});
const saveSlots=createSaveSlots(key,defaults),openingSlot=saveSlots.current();
const existingSave=!!openingSlot?.existing;
let progress=openingSlot?.data||defaults(),round=null,mode='home',noteTimer,turnTimer,noSave=!openingSlot,switchingSave=false;
// 早期版本只写当前年级。逐项迁移，别让缺项在首次加爪印时变成 NaN。
function normalizeYearSave(p){
 p.grade=[1,2,3,4,5,6].includes(p.grade)?p.grade:2;
 const valid=n=>Number.isSafeInteger(n)&&n>=0;
 p.trips=Array.from({length:7},(_,i)=>valid(p.trips?.[i])?p.trips[i]:0);
 p.topic=Array.from({length:7},(_,i)=>p.topic?.[i]===1?1:0);
 p.stars=[...new Set((Array.isArray(p.stars)?p.stars:[]).filter(n=>valid(n)&&n<9))];
 const items=(list,ids)=>[...new Set((Array.isArray(list)?list:[]).filter(id=>ids.includes(id)))];
 p.owned=items(p.owned,gifts.map(([id])=>id));
 p.placed=items(p.placed,p.owned);
 p.festival=[1,2,3].includes(p.festival)?p.festival:0;
 p.limit=valid(p.limit)&&p.limit<=10?p.limit:3;
 if(!valid(p.spent))p.spent=0;
 if(![0,1,2].includes(p.difficulty))p.difficulty=0;
 if(!Array.isArray(p.review))p.review=[];
 if(!Array.isArray(p.stats))p.stats=[];
}
normalizeYearSave(progress);
function save(){
 if(switchingSave)return false;
 noSave=!saveSlots.save(progress);
 return !noSave;
}
function resize(){
 const w=document.documentElement.clientWidth,h=document.documentElement.clientHeight;
 const z=Math.min(w/1200,h/750);
 $('frame').style.transform='translate('+((w-z*1200)/2)+'px,'+((h-z*750)/2)+'px) scale('+z+')';
}
resize();
addEventListener('resize',resize);addEventListener('load',resize);
window.visualViewport?.addEventListener('resize',resize);
let systemActive=true,audioAllowed=true;
function adjustAudio(){
 sound.configure(progress.mute?{music:0,effects:0,voice:0}:progress);
 const active=!progress.mute&&(progress.music||progress.effects||progress.voice);
 $('sound').innerHTML=icon(active?'music':'silent');
 $('sound').setAttribute('aria-label',active?'静音':'打开声音');
 $('sound').setAttribute('aria-pressed',String(!!active));
}
window.gameMusicWanted=()=>Boolean(!progress.mute&&(progress.music>0||progress.voice>0));
function resumeAudio(){if(systemActive&&audioAllowed&&!document.hidden)sound.resume();else sound.pause()}
// 暂时失去声音焦点时，只静音。只有真正离开前台才暂停游戏。
window.setGameAudioActive=ok=>{audioAllowed=ok;resumeAudio()};
function resumeScreen(){
 resumeAudio();
 if(mode==='home'&&systemActive&&!document.hidden)globalThis.refreshPicnicDock?.();
}
window.setGameActivityActive=ok=>{systemActive=ok;if(!ok&&typeof parentGate!=='undefined')parentGate.lock();resumeScreen()};
document.addEventListener('visibilitychange',resumeScreen);
document.addEventListener('pointerdown',sound.unlock,{passive:true});
document.addEventListener('keydown',sound.unlock);
$('sound').onclick=()=>{
 if(!progress.music&&!progress.effects&&!progress.voice){progress.voice=90;progress.music=45;progress.effects=70;progress.mute=false}
 else progress.mute=!progress.mute;
 adjustAudio();save();sound.play('meow');
};
adjustAudio();
function note(text=''){
 clearTimeout(noteTimer);$('note').textContent=text;
 if(text)noteTimer=setTimeout(()=>note(),2420);
}
function swap(state,html){
 if(mode==='family'&&state!=='family')parentGate.clear();
 globalThis.finishIsland?.();
 sound.stopVoice();
 mode=state;
 if($('pal-toast'))$('pal-toast').hidden=true;
 sound.scene(({home:'home',album:'garden',kitchen:'bake',park:'map',clouds:'parade',river:'slide',bells:'parade',bowling:'parade',nightWalk:'night',postcard:'garden',book:'map',bookWin:'reward',facts:'garden',claw:'parade',clawLobby:'bake',clawWin:'reward',fair:'parade',survey:'garden',harbor:'slide',carnival:'map',questWin:'reward',ruler:'garden',stock:'bake',clockbay:'garden',comic:'garden',puzzle:'night',trail:'parade',beach:'play',ferry:'slide',atlas:'map',garden:'garden',map:'map',festival:'night',island:'play',festPlay:'night',festWin:'reward',family:'garden',reward:'reward',dock:'map',result:'reward'})[state]||'play');
 resetFestivalMotion();clearTimeout(turnTimer);note();$('fx').replaceChildren();scene.classList.remove('crossing');
 scene.innerHTML=html;scene.dataset.page=state;
 sceneMotion(state);attachGuide(state);globalThis.updatePalHud?.();
}
function button(action,caption,type='white',extra=''){
 return `<button data-act="${action}" class="${type}" ${extra}>${caption}</button>`;
}
const back=(action='map',text='回到地图')=>button(action,icon('return'),'back round','aria-label="'+text+'"');
const goHome=()=>back('home','回到首页');
const courseTitle=()=>topics[progress.grade][progress.topic[progress.grade]];
const stages=[0,1,3,6,10,15,21,28,36,45];
const petLevel=()=>stages.filter(n=>totals()>=n).length;
const needed={none:0,bow:1,flower:2,gold:3};
const opts=(values,chosen,field)=>values.map(([v,label])=>button(field+'-'+v,label,'white choice '+(chosen==v?'selected':''),'aria-pressed="'+(chosen==v)+'"')).join('');
let lastTrigger;
function closeSheet(keepParent=false){
 if(switchingSave)return;
 globalThis.saveDesk?.close();
 if(!keepParent)parentGate.clear();
 sound.stopVoice();sheet.hidden=true;sheet.innerHTML='';scene.inert=false;$('sound').inert=false;
 if(mode==='home')globalThis.refreshPicnicDock?.();
 if(lastTrigger?.isConnected)lastTrigger.focus({preventScroll:true});
}
function panel(id){
 if(id==='saves'){if(parentGate.go(id))saveDesk.open();return}
 if((id==='grade'||id==='settings')&&!parentGate.go(id))return;
 sound.stopVoice();
 const p=progress;
 const volume=(key,label)=>`<label class="slider">${label}<input type="range" min="0" max="100" step="5" data-volume="${key}" value="${p[key]}"><output>${p[key]}</output></label>`;
 let title,body;
 switch(id){
 case 'quit':
  title='结束这趟钓鱼吗？';
  body='<p>已经用掉的次数不退回，本局没有爪印。</p><div class="choices">'+button('close','保留进度','go')+button('leave','结束本局')+'</div>';break;
 case 'grade':
  title='选择年级';
  body='<div class="year-list">'+opts(yearNames.slice(1).map((name,i)=>[i+1,name]),p.grade,'year')+'</div><p>六个年级都有钓鱼副本。二年级可在探险手册里选上下册和单元。</p>';break;
 case 'topics':
  title=yearNames[p.grade]+' · 选择练习';
  body='<div class="choices">'+opts(topics[p.grade].map((name,i)=>[i,name]),p.topic[p.grade],'topic')+'</div>';break;
 case 'settings':
  title='家长设置';body=parentGate.settings(volume);break;
 }
 if(sheet.hidden)lastTrigger=document.activeElement;
 scene.inert=true;$('sound').inert=true;sheet.hidden=false;
 sheet.innerHTML=`<section class="paper${id==='settings'?' pg-settings':''}" role="dialog" aria-modal="true" aria-labelledby="stitle"><h2 id="stitle">${title}</h2>${button('close','×','round close','aria-label="关闭"')}${body}</section>`;
 if(id==='settings')parentGate.budget();
 sheet.querySelector('button').focus({preventScroll:true});
}
sheet.addEventListener('input',e=>{
 const field=e.target.dataset.volume;
 if(!field||!parentGate.isParent()||!['music','effects','voice'].includes(field))return;
 progress[field]=Number(e.target.value);progress.mute=false;
 e.target.nextElementSibling.textContent=e.target.value;
 adjustAudio();save();
});
sheet.addEventListener('change',e=>{if(e.target.dataset.volume==='effects')sound.play('meow');if(e.target.dataset.volume==='voice')sound.say('playVoice')});
sheet.addEventListener('click',e=>{
 const el=e.target.closest('[data-act]');
 if(!el){if(e.target===sheet)closeSheet();return}
 const [what,pick]=el.dataset.act.split('-');
 if(what==='pin'){parentGate.input(pick);return}
 if(what==='slot'){saveDesk.action(el.dataset.act.slice(5));return}
 if(['family','grade','year','budget','change'].includes(what)&&!parentGate.isParent()){parentGate.lock();return}
 if(what==='budget'){parentGate.budget(pick);return}
 if(what==='change'){parentGate.ask('change');return}
 if(what==='family'){closeSheet(true);family();return}
 if(what==='grade'){panel('grade');return}
 if(what==='close'){closeSheet();return}
 if(what==='leave'){
   closeSheet();progress.run=null;save();online.publish('run:finish',{completed:false});dock();return;
 }

 if(what==='year'&&/^[1-6]$/.test(pick)){
   const old=progress.grade;progress.grade=Number(pick);
   if(!save()){progress.grade=old;note('年级未保存，请检查本机存储');return}
 }else if(what==='topic'){
   progress.topic[progress.grade]=Number(pick);save();
 }else return;
 closeSheet();sound.play('tap');
 if(mode==='garden')garden();else if(mode==='dock')dock();else home();
});
