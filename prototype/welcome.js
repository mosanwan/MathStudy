// 岛边野餐的主界面。剧情关卡留在岛上，手册单独编排。
function picnicTitle(){
 const colors=['#05897e','#0baa93','#ed7059','#eb5371','#f68b26'];
 const letters=Array.from('喵爪奇遇岛',(ch,i)=>
    '<i style="--wc-t:'+[-8,3,-4,3,8][i]+'deg;--wc-y:'+ [7,0,-3,2,9][i]+'px;--wc-c:'+colors[i]+'" data-char="'+ch+'">'+ch+'</i>').join('');
 return '<h1 class="wc-logo" aria-label="喵爪奇遇岛"><span aria-hidden="true">'+letters+'</span>'+
  svg('0 0 456 143',
    path('M39 49Q48 -8 69 11L91 38M122 36L153 10Q171 -3 175 45','#fff8e7')+
    path('M49 38Q54 8 65 19L84 37M135 37L154 19Q164 14 165 37','#ff8a94')+
    line('M3 81L22 87M2 102L23 100M429 88L451 80M430 104L451 107','#fff7d9',6)+
    put('spark',385,22,1.08))+'</h1>';
}
function picnicFishLabel(p){
 const today=p.day===localDay();
 if(today&&p.run?.started)return '继续钓鱼';
 return (today?p.spent:0)>=p.limit?'钓鱼码头':'去钓鱼';
}
function refreshPicnicDock(){
 const label=$('wc-dock-name');
 if(label)label.textContent=picnicFishLabel(progress);
}
function picnicDestinations(p,flat){
 const options=[['park','游乐场'],['fish',picnicFishLabel(p)]];
 const links=[['style','伙伴'],['garden','小屋']];
 if(!flat)links.push(['claw','抓抓机']);
 if(p.grade===2)links.push(['book','探险手册']);
 const signs=options.map(([id,text])=>button(id,picnicIcon(id)+(id==='fish'?'<b id="wc-dock-name">':'<b>')+text+'</b>'+icon('arrow'),'wc-board wc-'+id)).join('');
 const shortcuts=links.map(([id,text])=>button(id,picnicIcon(id)+'<b>'+text+'</b>','wc-link wc-'+id,id==='style'?'data-pal-badge aria-label="伙伴手账"':id==='garden'?'aria-label="猫咪小屋"':'')).join('');
 const road=svg('0 0 444 153',path('M14 102L31 98L37 81L43 98L60 102L43 108L37 124L31 108Z','#fff6c2')+
  put('spark',387,34,1.18)+line('M373 68L389 82L373 98M394 68L410 82L394 98','#86432e',10));
 return `<nav class="wc-destinations" aria-label="去哪里玩">${signs}</nav>
  <nav class="wc-shortcuts" aria-label="我的小岛">${shortcuts}</nav>
  ${button('roam',road+'<em>'+icon('paw')+'</em><b>'+(flat?'小岛地图':'出发探险')+'</b>','wc-start')}`;
}
function picnicBar(p,night){
 const sky=p.festival===3?button('night-toggle',night?
  svg('0 0 48 48',many(8,i=>'<path d="M24 4V9" transform="rotate('+i*45+' 24 24)" stroke="#d16d26" stroke-width="4" stroke-linecap="round"/>')+oval(24,24,11,11,'#ffae19')):
  svg('0 0 48 48',path('M29 4C5 1 -2 34 18 42Q38 49 44 26C26 35 17 16 29 4','#725fa0')+put('spark',36,13,.73)),
  'wc-sky round','aria-label="切换到'+(night?'白天':'夜晚')+'"'):'';
 return `<div class="wc-tools"><span class="wc-paws" aria-label="可用爪印 ${paws()}">${icon('paw')}${paws()}</span>
  ${sky}${button('settings',icon('gear'),'round','aria-label="家长设置"')}</div>`;
}
function picnicFallback(night){
 return '<div class="wc-flat">'+(night?nightBackdrop():'')+
  svg('0 0 1200 750',put('cloud',430,190,.76)+put('cloud',916,173,.87)+
    put('tree',105,430,1.86,-15)+put('tree',657,430,1.61,9)+put('islet',380,486,2.33)+put('flowers',154,483,.86)+put('yarn',546,495,.91))+
  button('petcat',companion(),'main-cat','aria-label="摸摸'+catName()+'"')+'</div>';
}
function home(flat=false){
 returnToIsland=false;playViaPark=false;
 const night=progress.night&&progress.festival===3;
 const stage=flat||typeof THREE==='undefined'?null:createPicnic(night);
 const active=saveSlots.current();
 const slot=active&&(active.name!=='小岛 1'||saveSlots.list().length>1)?
   button('saves',active.name,'wc-profile','aria-label="存档管理，当前为'+active.name+'"'):'';
 const pet=stage?'<button class="wc-cat" id="wc-cat" aria-label="摸摸'+catName()+'，或拖动逗猫"></button>':picnicFallback(night);
 swap('home',`<div class="wc-view${night?' wc-night':''}">
    ${pet}${picnicTitle()}${picnicBar(progress,night)}
    <div class="wc-tag">${slot}<b>${catName()}</b><span>Lv.${petLevel()}</span><i id="pal-meter"></i></div>
    ${picnicDestinations(progress,!stage)}
   </div>`);
 if(stage)stage.mount();
 if(night)sound.scene('night');
 if(noSave)note(saveSlots.error()||'设备未能保存进度');
}
