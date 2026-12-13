function mainMap(){
 const done=progress.done;
 const who=Math.min(done,2);
 const spots=[[250,463],[602,352],[954,453]];
 const nodes=spots.map(([x,y],i)=>{
   const lock=i>done,clear=i<done;
   const symbol=lock?icon('lock'):clear?icon('tick'):`<span class="number">${i+1}</span>`;
   const hero=i===who?`<div class="buddy">${companion(!done)}</div>`:!i?`<div class="empty-nest">${svg('-130 -90 260 145',put('cushion'))}</div>`:'';
   const attrs=`style="left:${x-150}px;top:${y-163}px" aria-label="第${i+1}关，${names[i]}${lock?'，待解锁':clear?'，已通过':''}"`;
   return button('level-'+i, hero+`<span class="tag">${symbol}${names[i]}</span>`,'map-node '+(i===done?'active':''),attrs);
 }).join('');
 const label=done===3?'去猫咪小屋':done?'继续冒险':'叫醒小猫';
 swap('map',`<div class="map-art">${islandMap()}</div>
 ${goHome()}<h1 class="board-title">荷花湾探险</h1>
 ${button('classic',progress.classic?'换成 3D':'换成点按','white switch-mode')}
 ${nodes}${button(done===3?'garden':'level-'+done,label+icon('arrow'),'go map-play')}`);
 if(noSave)note('这里暂时不能保存进度，仍可继续玩');
}
function begin(i){
 if(i>progress.done){talk('locked');sound.play('hint');note('先去「'+names[progress.done]+'」吧！');return}
 if(!progress.classic&&openIsland(i))return;
 sound.play('travel');
 const [groups,each]=sizes[i];
 round={i,groups,each,total:groups*each,counts:Array(i===2?2:groups).fill(0),history:[],trial:false};
 const tasks=['3 片荷叶，每片放 <b>2</b> 颗金露珠','把 <b>12</b> 颗金露珠平均分给 <b>3</b> 片荷叶','<b>12</b> 颗金露珠，每片放 <b>3</b> 颗，要几片？'];
 const directions=['点荷叶放露珠，叫醒小猫吧。','每片要一样多，露珠全用完。','用 ＋ 和 － 铺一条荷叶桥。'];
 const control=i===2?button('less','−','round','aria-label="收起一片荷叶"')+button('more','＋','round','aria-label="铺一片荷叶"'):
 button('undo','撤回')+(i===1?button('share','一起放','white blue','aria-label="请小猫给每片荷叶各放一颗"'):'');
 const petView=companion(i===0);
 swap('play',back()+`<div class="mission arrive"><h1>第 ${i+1} 关 · ${names[i]}</h1><p>${tasks[i]}</p></div>
 <button class="center-pet ${i>0?'awake':''}" data-act="pet" aria-label="小提示">${petView}</button>
 <div class="counter" id="left" aria-live="polite"></div><div class="smallhint" role="status" id="hint">${directions[i]}</div>
 <div class="pads arrive" id="pads"></div><div class="controls">${control}${button('check',['唤醒它','让花开','试着过桥'][i]+icon('arrow'),'go')}</div>`);
 drawPads();guide('lotus'+i);
}
const unused=()=>round.total-round.counts.reduce((x,y)=>x+y,0);
function drawPads(){
 const {i,counts,trial,each}=round;
 const focus=document.activeElement?.dataset.act;
 $('left').innerHTML=icon('grain')+(i===2&&!trial?'已铺 '+counts.length+' 片':'还剩 '+unused()+' 颗');
 $('pads').innerHTML=counts.map((n,k)=>{
   const ok=(i===0||trial)&&n===each;
   const label=i===2&&!trial?(k+1)+' 号':n;
   const contents=seedPad(n,k,trial&&n===0)+'<div class="label">'+label+'</div>';
   return i===2?`<div class="lily ${ok?'lit':''}">${contents}</div>`:button('add-'+k,contents,'lily '+(ok?'lit':''),`aria-label="第${k+1}片荷叶，已有${n}颗，点一下放一颗"`);
 }).join('');
 if(focus?.startsWith('add-'))scene.querySelector('[data-act="'+focus+'"]')?.focus({preventScroll:true});
}
function burst(x,y,count=14,size=95){
 if(reduce)return;
 for(let i=0;i<count;i++){
   const part=document.createElement('i');
   part.className='star';
   part.style.cssText=`left:${x-10}px;top:${y-10}px;background:${['#fff8aa','#ffb633','#fff','#ff939c'][i%4]};`;
   $('fx').append(part);
   const a=i*2*Math.PI/count,r=size*(.56+.44*Math.random());
   const move=part.animate([{transform:'scale(.1)'},{transform:`translate(${Math.cos(a)*r}px,${Math.sin(a)*r-15}px) scale(.67)`,opacity:1,offset:.62},
   {transform:`translate(${Math.cos(a)*r*1.3}px,${Math.sin(a)*r*1.2+27}px) scale(.12)`,opacity:0}],{duration:460+Math.random()*360,easing:'ease-out'});
   move.onfinish=()=>part.remove();
 }
}
function sparkleAt(k){
 dropMotion(k);
 const el=$('pads').children[k];
 burst($('pads').offsetLeft+el.offsetLeft+el.offsetWidth/2,453,8,70);
}
function hint(text,quiet=false){$('hint').textContent=text;if(!quiet)sound.play('hint')}
function add(indices){
 const {counts,i,history}=round;
 if(unused()<indices.length){talk('undo');return hint(unused()?'不够每片各放一颗啦。先撤回试试。':'露珠用完啦。想换位置，点撤回。')}
 if(indices.some(k=>counts[k]>=6))return hint('这片装满了，换一片吧。');
 history.push(counts.slice());
 for(const k of indices) counts[k]++;
 drawPads();
 indices.forEach(sparkleAt);
 sound.play('drop',counts[indices[0]]);
 if(!unused()){
   talk(counts.every(n=>n===round.each)?'ready'+i:'even');
   hint(i?'分好了？点「让花开」试一试。':'点「唤醒它」，听听小猫的声音。',true)
 }else if(i===0){
   hint(counts[indices[0]]>2?'这片多了。拖一颗到别处吧！':counts[indices[0]]===2?'暖暖的！再看看别的荷叶。':'再放一颗，这片就暖啦。',true);
 }else hint(indices.length>1?'小猫给每片都放了 1 颗！':'点「一起放」，每片各加 1 颗。',true);
}
function changeBridge(step){
 const num=round.counts.length+step;
 if(num<1||num>6){hint(num>6?'已经铺到对岸啦！':'留一片给小猫站吧。');return}
 round.trial=false;round.counts=Array(num).fill(0);
 drawPads();sound.play(step>0?'drop':'back',num);
 hint('现在有 '+num+' 片，够用吗？',true);
}
function testBridge(){
 const r=round;
 r.trial=true;r.counts.fill(0);mode='cross';scene.classList.add('crossing');drawPads();
 hint('每片放 3 颗，跟小猫一起数。',true);
 const awake=scene.querySelector('.center-pet');
 const steps=Math.min(r.counts.length,r.groups);
 let last=0,flight;
 const go=k=>{
   if(k===steps){
     if(r.counts.length===r.groups){win();return}
     const extra=r.counts.length-r.groups;
     talk(extra>0?'less':'more');
     hint(extra>0?'还有 '+extra+' 片空荷叶。收起来吧！':'还剩 '+unused()+' 颗，桥还没铺完。');
     mode='play';flight?.cancel();scene.classList.remove('crossing');return;
   }
   r.counts[k]=r.each;
   drawPads();sparkleAt(k);sound.play('drop',k+1);
   const tile=$('pads').children[k];
   const dx=$('pads').offsetLeft+tile.offsetLeft+tile.offsetWidth/2-600;
   flight?.cancel();
   if(!reduce)flight=awake.animate([
     {translate:last+'px '+(k?'127px':'0px'),scale:k?.57:.8},
     {translate:(last+dx)/2+'px 98px',scale:.54},
     {translate:dx+'px 127px',scale:.57}
   ],{duration:380,fill:'forwards'});
   last=dx;
   hint((k+1)*r.each+' 颗！',true);
   turnTimer=setTimeout(()=>go(k+1),reduce?135:570);
 };
 go(0);
}
function check(){
 const {i,counts,each}=round;
 if(i===2){testBridge();return}
 const high=counts.indexOf(Math.max(...counts)),low=counts.indexOf(Math.min(...counts));
 if(i===0&&counts[high]>each){talk('even');hint('第 '+(high+1)+' 片太多啦。撤回后再放。');sparkleAt(high);return}
 if(unused()){talk('rest');hint('还有 '+unused()+' 颗，别落下啦！');return}
 if(counts[low]!==counts[high]){
   talk('even');
   hint('第 '+(high+1)+' 片比第 '+(low+1)+' 片多。拖一颗试试。');sparkleAt(high);return;
 }
 win();
}
function creditLotus(i){
 const fresh=i===progress.done;
 progress.done=Math.max(progress.done,i+1);
 save();
 globalThis.petEvent?.('story',{id:'lotus'+i});
 return fresh;
}
function win(credit){
 const {i}=round, fresh=credit??creditLotus(i);
 const desc=[
 ['小猫醒啦！','3 片荷叶，每片 2 颗','2 ＋ 2 ＋ 2 ＝ 6','2 × 3 ＝ 6'],
 ['荷花开了！','12 颗平均分成 3 份','每份 4 颗','12 ÷ 3 ＝ 4'],
 ['到家啦！','12 颗，每 3 颗放一片','正好铺满 4 片','12 ÷ 3 ＝ 4']
 ][i];
 const next=i===2?button('festival','去星灯夜市'+icon('arrow'),'go'):button('level-'+(i+1),'去'+names[i+1]+icon('arrow'),'go');
 const artwork=companion();
 const content=`<div class="equation">${desc[1]}<p>${desc[2]}　<b>${desc[3]}</b></p></div>`;
 swap('reward',celebrate(desc[0]+(fresh?"　+1 枚爪印":""),artwork,content,button('map','看地图')+next));
 talk('clear'+i);
 sound.play(['wake','bloom','win'][i]);burst(600,265,40,295);
}
function celebrate(title,artwork,details,actions){
 return `<div class="finale"><h1>${title}</h1><div class="reward"><div class="aura"></div><div class="hero">${artwork}</div></div>${details}<div class="actions">${actions}</div></div>`;
}
function act(action){
 if(action==='narrate'){replay();return}
 if(globalThis.bookAction?.(action))return;
 if(mode==='postcard'&&globalThis.postcardAction?.(action))return;
 if(mode==='album'&&globalThis.castAction?.(action))return;
 if(mode==='kitchen'&&globalThis.kitchenAction?.(action))return;
 if(action==='atlas'){atlas();return}
 if(mode==='atlas'&&action.startsWith('visit-')){visitAtlas(action.slice(6));return}
 if(mode==='ferry'&&globalThis.ferryAction?.(action))return;
 if(mode==='beach'&&globalThis.beachAction?.(action))return;
 if(action==='beach'||action==='ferry'){
    if(mode==='island')returnToIsland=true;
    if(!(action==='beach'?globalThis.openBeach?.():globalThis.openFerry?.()))note('设备暂时无法打开这个区域');
    return;
 }
 if(action==='park'){openPark();return}
 if(action==='park-exit'){playViaPark=false;act('home');return}
 if(action==='bowling'){if(!openBowling())note('设备暂时无法打开保龄场');return}
 if(action==='bells'){if(!openBells())note('设备暂时无法打开追逐场地');return}
 if(mode==='nightWalk'&&globalThis.nightWalkAction?.(action))return;
 if(mode==='river'&&globalThis.riverAction?.(action))return;
 if(mode==='clouds'&&globalThis.cloudAction?.(action))return;
 if(action==='river'){
    if(mode==='island')returnToIsland=true;
    if(!globalThis.openRiver?.())note('设备暂时无法打开水道');
    return;
 }
 if(action==='style'||action==='hats'){
   openAlbum(action==='hats',action==='style'?availableGuests(progress)[0]||progress.style:progress.style);return;
 }
 if(action==='kitchen'){openKitchen();return}
 if(action==='clouds'){
    if(mode==='island')returnToIsland=true;
    if(!openClouds())note('设备暂时无法打开乐园');
    return;
 }
 if(action==='roam'){returnToIsland=false;if(!openIsland(-1))atlas(true);return}
 if(action==='menu'){playViaPark=false;returnToIsland=false;home();return}
 if(mode==='garden'&&globalThis.houseAction?.(action))return;
 if(action==='portal'){islandEnter?.();return}
 if(action==='classic'){
    progress.classic=!progress.classic;save();mainMap();return;
 }
 if(['settings','grade','topics','saves'].includes(action)){panel(action);sound.play('tap');return}
 if(action==='home'){sound.play('back');if(['clouds','river','bells','bowling'].includes(mode)&&playViaPark){openPark();return}if(returnToIsland){returnToIsland=false;if(openIsland(-1))return}home();return}
 if(action==='garden'){garden();sound.play('tap');return}
 if(action==='petcat'){petCat();return}
 if(action.startsWith('dec-')){furnish(Number(action.slice(-1)));return}
 if(familyAction(action)||festivalAction(action)||fishAction(action))return;
 if(action==='map'){sound.play('back');mainMap();return}
 if(mode==='cross')return;
 if(action.startsWith('level-')){begin(Number(action.slice(-1)));return}
 if(mode!=='play')return;
 if(action.startsWith('add-')){add([Number(action.slice(-1))]);return}
 switch(action){
 case 'share':add([0,1,2]);break;
 case 'check':check();break;
 case 'undo':
   if(!round.history.length){hint('还没有放露珠哦。');break}
   round.counts=round.history.pop();drawPads();sound.play('back');hint('拿回来了，重新放吧。',true);break;
 case 'more':changeBridge(1);break;
 case 'less':changeBridge(-1);break;
 case 'pet':
   sound.play(round.i?'meow':'tap');
   hint(['一片放 2 颗，一共 3 片。','每次给每片 1 颗，轮流分。','从 3 开始，接着数 6、9……'][round.i],true);
   burst(600,226,10,107);break;
 }
}
let drag=null;
scene.addEventListener('pointerdown',e=>{
 const from=e.target.closest('button.lily');
 if(!from||mode!=='play'||!e.isPrimary||e.button!==0)return;
 const k=Number(from.dataset.act.slice(-1));
 if(round.counts[k])drag={from,k,x:e.clientX,y:e.clientY,id:e.pointerId};
});
scene.addEventListener('pointermove',e=>{
 if(!drag||e.pointerId!==drag.id)return;
 if(!drag.ghost){
   if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<10)return;
   scene.setPointerCapture(e.pointerId);
   const g=document.createElement('div');
   g.className='transfer';g.innerHTML=icon('grain');
   $('fx').append(g);drag.ghost=g;drag.from.classList.add('moving');
 }
 const box=scene.getBoundingClientRect(),scale=box.width/1200;
 drag.ghost.style.left=(e.clientX-box.left)/scale+'px';
 drag.ghost.style.top=(e.clientY-box.top)/scale+'px';
});
function endDrag(e){
 if(!drag||e.pointerId!==drag.id)return;
 const {ghost,from,k}=drag;
 drag=null;
 if(!ghost)return;
 ghost.remove();from.classList.remove('moving');
 const to=document.elementFromPoint(e.clientX,e.clientY)?.closest('button.lily');
 if(e.type!=='pointerup'||!to||from===to||!from.isConnected||mode!=='play')return;
 const j=Number(to.dataset.act.slice(-1)), c=round.counts;
 if(c[j]>=6)return hint('那里已经放满啦！');
 round.history.push(c.slice());c[k]--;c[j]++;
 drawPads();sparkleAt(j);sound.play('drop',c[j]);hint('现在每片有几颗？',true);
}
scene.addEventListener('pointerup',endDrag);
scene.addEventListener('pointercancel',endDrag);
scene.addEventListener('click',e=>{
 const el=e.target.closest('[data-act]');if(el)act(el.dataset.act);
});
window.gameBack=()=>{
 if(switchingSave)return true;
 if(!sheet.hidden&&globalThis.saveDesk?.back())return true;
 if(!sheet.hidden){closeSheet();return true}
 if(globalThis.bookAction?.('escape'))return true;
 if(mode==='postcard'&&globalThis.postcardAction?.('escape'))return true;
 if(mode==='album'&&globalThis.castAction?.('escape'))return true;
 if(mode==='kitchen'&&globalThis.kitchenAction?.('escape'))return true;
 if(mode==='atlas'){act(flatAtlas?'menu':'roam');return true}
 if(mode==='beach'){if(!globalThis.beachAction?.('escape'))act('home');return true}
 if(mode==='ferry'){if(!globalThis.ferryAction?.('escape'))act('home');return true}
 if(mode==='park'){act('park-exit');return true}
 if(mode==='bells'||mode==='bowling'){act('park');return true}
 if(mode==='nightWalk'){act('festival');return true}
 if(mode==='river'){if(!globalThis.riverAction?.('escape'))act('home');return true}
 if(mode==='clouds'){if(!globalThis.cloudAction?.('escape'))act('home');return true}
 if(mode==='garden'&&globalThis.houseAction?.('escape'))return true;
 if(mode==='home')return false;
 if(mode==='island'){act(islandIndex<0?'menu':'map');return true}
 if(['cross','play','reward'].includes(mode))act('map');
 else if(mode==='review')reviewBack();
 else if(mode==='festPlay'||mode==='festWin')act('festival');
 else if(['fish','judging'].includes(mode))act('dock');
 else act('home');
 return true;
};
addEventListener('keydown',e=>{if(e.key==='Escape')window.gameBack()});
if(typeof courseBook!=='undefined')courseBook.init(progress);
if(typeof carnival!=='undefined')carnival.init(progress);
if(typeof factLog!=='undefined')factLog.init(progress);
if(typeof clawGame!=='undefined')clawGame.init(progress);
if(typeof powerBook!=='undefined')powerBook.init(progress);
if(globalThis.setupPals){setupPals(progress,existingSave);save()}
resetDay();
home();
if(!document.hidden)sound.unlock();
