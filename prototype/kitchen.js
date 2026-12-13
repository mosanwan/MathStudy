// 小厨房。食材和成品都以 (0, 0) 为中心，配方、食材包、碗和盘子共用同一份图形。
function kitchenArt(){
 const rim='#8e4930';
 const cut=(d,c,w=3)=>`<path d="${d}" fill="${c}" stroke="${rim}" stroke-width="${w}" stroke-linejoin="round"/>`;
 const fruit=`<g id="kt-berry">
   ${cut('M-26 -7C-28 -22 -8 -27 1 -21C19 -26 31 -14 25 3Q17 29 0 33Q-17 29 -26 -7Z','url(#kt-rose)')}
   ${many(3,j=>many(4-j,i=>oval(10*i-15+5*j,j*9,1.6,2.5,'#ffe78b')))}
   ${cut('M-21 -17Q-12 -27 -6 -24Q-10 -33 -6 -34Q1 -34 6 -24Q13 -27 21 -21Q19 -16 10 -15L13 -8L2 -13L-6 -6L-8 -14Q-19 -11 -21 -17Z','#7ac74c',2.6)}
   ${oval(-18,-7,3,4,'#fff4cd')}
 </g>`;
 const sprig=`<g id="kt-grain">
   ${line('M0 40Q-5 -8 0 -38M-2 27Q-17 15 -18 4',rim,6)}${line('M0 40Q-5 -8 0 -38M-2 27Q-17 15 -18 4','#ffda71',3)}
   ${cut('M0 -18Q-14 -30 0 -45Q12 -29 0 -18Z','#ffd85d',2.4)}
   ${many(3,i=>`<g transform="translate(-1 ${i*13-11})">${cut('M0 5Q-20 5 -17 -17Q-3 -16 0 5Z M0 5Q1 -15 17 -18Q22 -1 0 5Z','url(#kt-honey)',2.4)}${line('M-13 -11L-11 -7M10 -8L12 -11','#fff8bc',2.6)}</g>`)}
 </g>`;
 const fish=`<g id="kt-raw-0">
   ${cut('M-19 -13Q-11 -35 11 -32L8 -17M-13 17Q-6 33 10 30L8 15','#ffad66')}
   ${cut('M23 0Q41 -25 47 -21Q51 -11 43 0Q51 12 47 21Q40 25 23 0Z','#6cd6dc')}
   ${cut('M34 0C2 -37 -37 -25 -45 0C-39 26 4 32 34 0Z','url(#kt-aqua)')}
   ${path('M-43 1Q-12 12 26 4Q-15 38 -39 9Z','#fff6d7')}
   ${line('M-14 -14Q-6 -4 -13 13 M-44 2Q-39 5 -36 2',rim,2.5)}
   ${oval(-27,-3,5.4,6,'#53383c')}${oval(-29,-5,2.2,2.3,'#fff')}${oval(-24,6,5,2.8,'#ffaaa5')}
   ${cut('M-2 -1Q14 -13 14 -3Q12 9 -2 -1Z','#ffd381',2)}
   ${line('M-7 -13Q0 -13 5 -10','#d2fffa',4)}
 </g>`;
 const plate=`<g id="kt-dish">
   ${oval(0,21,56,26,'#944936')}${oval(0,18,55,26,'#fcb379')}
   ${oval(0,12,58,26,'#a6583c')}${oval(0,11,56,24,'#fffbeb')}
   ${oval(0,12,49,19,'#90d4c1')}${oval(0,13,45,16,'#fff3d7')}${oval(0,15,43,13,'#da865865')}
 </g>`;
 const taiyaki=`<g id="kt-cake">
   ${cut('M-22 -15Q-3 -38 12 -28L11 -12M-14 17Q-4 34 10 28L9 12M20 -3Q42 -22 48 -20Q54 -14 45 1Q55 14 47 20Q42 24 21 6Z','#e6833b')}
   ${cut('M26 0C15 -33 -37 -30 -45 0C-39 29 9 35 26 0Z','url(#kt-honey)')}
   ${line('M-13 -19Q-2 -1 -12 19M-41 3Q-36 6 -32 2 M-2 -13Q7 -10 -1 -3Q9 0 -1 6Q8 10 1 14M10 -8Q21 -4 11 0Q19 4 10 9 M33 -3L42 -10M33 4L42 11','#ba612a',3)}
   ${oval(-26,-4,4.7,5,'#63362e')}${oval(-27,-5,1.7,2,'#fff')}${oval(-22,6,6,3,'#f78861')}
   ${line('M-29 -12L-24 -15M-4 -18L6 -15','#fff2a7',4)}
 </g>`;
 const pie=`<g id="kt-food-1">${put('kt-dish')}
   ${cut('M-45 -6L-39 15Q-2 38 40 15L45 -6Z','url(#kt-honey)')}
   ${many(9,i=>line('M'+(i*9-36)+' 0l'+(4-i)+' '+(16-Math.abs(i-4)),'#ce692d',3))}
   ${oval(0,-6,48,21,rim)}
   ${many(18,i=>oval(42*Math.cos(i*Math.PI/9),-5+16*Math.sin(i*Math.PI/9),7,7,'#ffc353'))}
   ${oval(0,-6,40,15,'#e84960')}${line('M-33 -4L-10 -18 M-21 4L15 -16 M-2 7L32 -9 M16 6L32 -3 M-21 -14L11 7 M-35 -6L-14 6 M5 -15L32 2','#ffda70',5)}
   ${put('kt-berry',18,-23,.51,20)}${put('kt-berry',-12,-23,.64,-21)}${put('blossom',6,-17,.72)}
 </g>`;
 const paw=`<g id="kt-food-2">${put('kt-dish')}${put('twig',32,7,.78,55)}${put('twig',-33,7,.63,-70)}
   ${cut('M-28 8Q-27 1 -15 -3Q-1 -20 15 -3Q36 4 26 16Q20 23 4 19Q-1 17 -10 21Q-30 23 -28 8Z','url(#kt-honey)')}
   ${cut('M-19 10Q0 -13 19 9Q20 16 9 14Q-1 12 -10 15Q-18 15 -19 10Z','#ff8885',1.8)}
   ${many(4,i=>`<g transform="translate(${(i-1.5)*21} ${i===0||i===3?-12:-24}) rotate(${(i-1.5)*16})">${oval(0,0,11.8,15,rim)}${oval(0,0,9.3,12,'#ffd267')}${oval(0,0,6.3,8,'#fd7870')}${oval(-1.5,-3,2,2.5,'#fff4cd')}</g>`)}
   ${put('kt-berry',33,12,.36,24)}${put('kt-berry',-35,10,.38,-30)}
 </g>`;
 return `<defs>
   ${grad('kt-rose','#ff9b88','#fb4561','#c73252')}${grad('kt-aqua','#4499c1','#77e1df','#defff7')}
   ${grad('kt-honey','#fff09a','#ffbf4d','#df7330')}${grad('kt-mint','#c9ffe5','#76dad1','#4eb6b6')}
   ${grad('kt-wood','#ffd88c','#f1a959','#ce6938')}${grad('kt-sky','#8ddeed','#e8ffe0')}
   ${fruit}${sprig}${fish}${plate}${taiyaki}${pie}${paw}
   <g id="kt-raw-1">${put('kt-grain',-13,3,.85,-23)}${put('kt-grain',8,-2,1,20)}${line('M-11 25L3 22 M-9 30L4 26','#d55340',5)}</g>
   <g id="kt-raw-2">${put('kt-berry',0,0,1.26,-14)}${put('blossom',13,-24,.98)}</g>
   <g id="kt-food-0">${put('kt-dish')}${put('twig',21,6,.62,57)}${put('kt-cake',1,-10,1,-13)}${put('blossom',19,16,.74)}</g>
   <g id="kt-basket">${line('M-23 0C-23 -39 23 -39 23 0',rim,7)}${put('kt-raw-1',12,-4,.5,20)}${put('kt-berry',-13,-3,.55,-19)}${cut('M-30 0H30L24 22Q0 28 -24 22Z','url(#kt-honey)')}${line('M-31 1H31M-14 9L-13 18M0 9V18M14 9L13 18',rim,4)}</g>
 </defs>`;
}

function kitchenRoom(){
 const box=(x,y,w,h,r,fill,edge='#a95934',stroke=4)=>
   `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${edge}" stroke-width="${stroke}"/>`;
 const cabinet=`<g id="kt-cupboard">
   ${box(-36,-28,341,300,20,'url(#kt-wood)')}
   ${many(2,i=>`<g transform="translate(${i*154} 0)">${box(-7,-36,146,266,15,'#eaa15d')}
     ${box(4,-24,124,241,12,'#ffc970','#ffd994')}
     ${line('M17 195V16M108 147V63M34 181Q38 102 35 67','#f4b55f',5)}
     ${oval(i?17:115,115,13,14,'#9a522e')}${oval(i?17:115,112,10,10,'#fa8753')}${oval(i?14:112,109,4,4,'#ffe5aa')}
   </g>`)}
   ${box(-30,238,346,24,11,'#ec9954')}${line('M-10 245H304','#ffda84',5)}
 </g>`;
 const sill=`<g id="kt-planter">
   ${put('twig',0,0,1.4,-24)}${put('twig',27,-7,1.6,14)}${put('twig',48,-5,.96,38)}
   ${put('blossom',-29,-32,1.16)}${put('blossom',20,-59,1.2)}${put('blossom',57,-22)}
   ${box(-27,-6,84,54,12,'#ee8062')}${box(-32,-9,95,15,6,'#ffb585')}
   ${put('blossom',17,26,1.05)}
 </g>`;
 return svg('0 0 1200 750',kitchenArt()+`<defs>${cabinet}${sill}
   <pattern id="kt-tile" width="65" height="65" patternUnits="userSpaceOnUse">
    ${box(0,0,65,65,7,'#ffedbd','#fffce6',4)}${line('M6 56V7H58','#ffdc99',4)}
   </pattern>
   <pattern id="kt-check" width="58" height="58" patternUnits="userSpaceOnUse">
    <rect width="58" height="58" fill="#ffefd6"/><path d="M0 14H58M14 0V58" stroke="#ff9c81" stroke-opacity=".46" stroke-width="29"/>
   </pattern>
 </defs>
 <rect width="1200" height="750" fill="url(#kt-tile)"/>
 ${box(301,-50,598,451,14,'#efac57')}${box(326,-30,548,421,12,'url(#kt-sky)')}
 ${put('cloud',410,195,.54)}${put('cloud',790,120,.45)}
 ${path('M330 314Q395 209 501 318Q714 203 870 289V373H330Z','#95d68c')}
 ${path('M330 340Q550 247 710 345Q800 258 870 304V378H330Z','#c9e57c')}
 ${line('M331 234H867M464 0V374M737 0V374','#fff8cb',13)}
 ${box(282,371,636,32,8,'url(#kt-wood)')}
 ${many(8,i=>`<path d="M${302+i*74} 0v47q37 53 74 0V0" fill="${i%2?'#fffcdd':'#7ed7bd'}" stroke="#478d73" stroke-width="3"/>`)}
 ${put('kt-cupboard')}<g transform="translate(1200 0) scale(-1 1)">${put('kt-cupboard')}</g>
 ${put('kt-planter',338,335,.86)}${put('kt-planter',832,335,.86,3)}
 ${line('M465 -12V57M735 -12V57','#82422e',12)}
 ${line('M465 -12V57M735 -12V57','#edbf65',5)}
 ${box(415,25,370,82,33,'#a05532')}${box(413,19,374,82,33,'url(#kt-wood)')}
 ${box(423,28,354,61,25,'#fff6cf','#da8045',3)}
 ${put('kt-grain',462,59,.61,-25)}${put('kt-grain',737,59,.61,25)}
 ${box(-22,408,1244,380,8,'url(#kt-wood)')}
 ${many(6,i=>line('M0 '+(426+i*58)+'H1200','#d17b3e',4))}
 ${many(8,i=>line('M'+(i*181-64)+' 410l'+(i*23-80)+' 375','#d17b3e',3))}
 ${path('M303 411H900L950 750H252Z','url(#kt-check)')}
 ${line('M291 423H906M300 425L250 750M904 425L953 750','#fff8e8',9)}
 ${oval(595,517,175,22,'#9e573d35')}${oval(1027,447,119,18,'#9e573d4d')}
 ${put('kt-raw-1',1175,728,1.33,42)}${put('kt-raw-2',37,727,1.2,24)}`);
}

function kitchenBowl(items,stirs,drop){
 const batter=stirs>0;
 const places=[210,129,291,168,252,210],mid=items.length===2;
 return svg('0 0 420 210',`
   <g stroke="#83472d" stroke-width="5" stroke-linejoin="round">
     <path d="M119 166Q105 197 140 198Q210 208 280 198Q315 197 301 166Z" fill="#388a89"/>
     <ellipse cx="210" cy="77" rx="177" ry="43" fill="#fffbee"/>
     <ellipse cx="210" cy="78" rx="162" ry="32" fill="#c9794d"/>
   </g>
   ${oval(210,89,149,26,batter?'#ffdd8c':'#ffc88a')}
   ${batter?line('M98 82Q115 105 210 89Q285 69 312 90M146 77Q167 81 208 73','#fff1cd',8):''}
   <g class="kt-spoon ${batter?'kt-turn':''}">
     <path d="M229 99L351 9Q372 -4 380 12Q386 23 372 30L245 110Z" fill="url(#kt-wood)" stroke="#8c462c" stroke-width="4"/>
     ${oval(363,16,6,6,'#934925')}${line('M297 55L343 23','#fff2bf',5)}
   </g>
   ${items.map((k,i)=>`<g transform="translate(${mid?163+94*i:places[i]} ${(i>2?49:77)+stirs*9})">
      <g class="${drop&&i===items.length-1?'kt-drop':batter?'kt-swirl':''}" style="animation-delay:${batter?i*.02:0}s">
       ${put('kt-raw-'+k,0,0,(1.14-stirs*.26)*(i>2?.85:1),i%2?12:-14)}
      </g></g>`).join('')}
   <path d="M39 82C61 127 362 127 381 82Q357 191 210 191Q63 191 39 82Z" fill="url(#kt-mint)" stroke="#79442c" stroke-width="5"/>
   ${line('M38 82C61 127 360 127 382 82','#8d472c',17)}
   ${line('M38 82C61 127 360 127 382 82','#fff8df',9)}
   ${line('M70 116Q78 130 98 142','#e7fff5',8)}
   ${oval(210,148,33,29,'#398882')}${oval(210,146,32,28,'#fffddd')}
   ${path('M196 155Q195 151 204 147Q210 140 216 147Q233 158 216 158Q210 156 203 158Q196 159 196 155Z','#ee8d62')}
   ${many(4,i=>oval(194+i*10.65,134+(i===0||i===3?7:0),4,5.4,'#ee8d62'))}
   ${put('blossom',145,147,.85,-14)}${put('blossom',275,147,.85,14)}`);
}

// 移动超过指尖抖动范围后由工作台接管整次手势，轻点和键盘则沿用 data-act。
function kitchenGestures(work,handle){
 let held=null,dragged=false;
 const bowl=$('kt-bowl'),ghost=$('kt-ghost');
 const inside=(x,y)=>{
   const b=bowl.getBoundingClientRect();
   return x>=b.left&&x<=b.right&&y>=b.top&&y<=b.bottom;
 };
 work.addEventListener('pointerdown',e=>{
   if(!e.isPrimary||e.button!==0)return;
   dragged=false;
   const el=e.target.closest('[data-item],#kt-bowl');
   if(!el||el.disabled)return;
   const rect=work.getBoundingClientRect();
   held={id:e.pointerId,kind:el.dataset.item,x:e.clientX,y:e.clientY,rect,z:rect.width/1200};
 });
 work.addEventListener('pointermove',e=>{
   if(!held||e.pointerId!==held.id)return;
   const {x,y,kind,z,rect}=held;
   const dx=e.clientX-x,dy=e.clientY-y;
   if(!dragged){
     if(Math.hypot(dx,dy)<10*z)return;
     dragged=true;
     work.setPointerCapture(e.pointerId);
     if(kind!==undefined){
       ghost.innerHTML=svg('-52 -47 104 94',put('kt-raw-'+kind));
       ghost.hidden=false;
     }
   }
   if(kind!==undefined){
     ghost.style.transform=`translate(${(e.clientX-rect.left)/z-52}px,${(e.clientY-rect.top)/z-66}px)`;
     bowl.classList.toggle('kt-hover',inside(e.clientX,e.clientY));
   }else if(Math.hypot(dx,dy)>122*z&&inside(e.clientX,e.clientY)){
     held.x=e.clientX;held.y=e.clientY;
     handle('kt-stir');
   }
 });
 function end(e){
   if(!held||e.pointerId!==held.id)return;
   const kind=held.kind;
   held=null;ghost.hidden=true;bowl.classList.remove('kt-hover');
   if(dragged&&e.type==='pointerup'&&kind!==undefined&&inside(e.clientX,e.clientY))handle('kt-add-'+kind);
 }
 work.addEventListener('pointerup',end);
 work.addEventListener('pointercancel',end);
 work.addEventListener('lostpointercapture',e=>{if(e.target===work)end(e)});
 work.addEventListener('click',e=>{
   if(dragged&&e.detail){e.stopPropagation();e.preventDefault();dragged=false}
 },true);
}

function openKitchen(from='garden'){
 const a=progress.pals,favorite=catKinds[progress.style].favorite;
 const illustration=(type,k)=>svg('-60 -45 120 90',put('kt-'+type+'-'+k));
 const menu=dishes.map((dish,k)=>button('kt-recipe-'+k,
   illustration('food',k)+`<span>${dish.name}<small id="kt-stock-${k}"></small></span>${k===favorite?'<b aria-label="最爱">♥</b>':''}`,
   'kt-recipe',`id="kt-menu-${k}" style="--flavor:${dish.theme}"`)).join('');
 const pantry=produce.map((name,k)=>button('kt-add-'+k,illustration('raw',k)+
   `<span>${name} <b id="kt-qty-${k}"></b></span>`,'kt-item',`data-item="${k}" id="kt-item-${k}"`)).join('');
 swap('kitchen',`<section id="kt-work">
   <div class="kt-room">${kitchenRoom()}</div>
   ${back('escape',from==='album'?'回到伙伴手账':'回到小屋')}
   <h1>猫咪小厨房</h1>
   <div class="kt-book"><h2>点心食谱</h2>${menu}</div>
   ${button('kt-gather',svg('-37 -32 74 64',put('kt-basket'))+'去采集','white kt-gather','id="kt-gather"')}
   <div id="kt-require" class="kt-board"></div>
   <div id="kt-hint" role="status"></div>
   ${button('kt-bowl','','kt-bowl','id="kt-bowl" aria-label="点碗或划动搅拌"')}
   <div class="kt-pantry"><h2>食材包</h2>${pantry}</div>
   <div id="kt-say"></div>
   ${button('kt-help',companion(),'kt-chef','id="kt-chef" aria-label="请'+catName()+'提示下一步"')}
   <div class="kt-tools">
    ${button('kt-stir','','go','id="kt-stir"')}
    ${button('kt-undo',icon('return')+'撤回','white','id="kt-undo"')}
    ${button('kt-again','再做一份','white','id="kt-again" hidden')}
    ${button('kt-feed','喂给'+catName(),'white','id="kt-feed"')}
   </div>
   <div id="kt-ghost" hidden></div>
   <div id="pal-toast" hidden role="status"></div>
 </section>`);
 // 放入碗里的食材只是临时选择。换食谱、返回、撤回均不动背包。
 let choice=favorite,items=[],stirs=0,baked=0;
 const counts=()=>produce.map((_,k)=>items.reduce((n,id)=>n+Number(id===k),0));
 let focus;
 function nextStep(){
   if(baked)return {target:'kt-feed',text:'把点心喂给'+catName()+'吧！'};
   const current=counts(),need=dishes[choice].need;
   const extra=need.findIndex((n,k)=>current[k]>n);
   if(extra!==-1)return {target:'kt-undo',text:produce[extra]+'多了，点撤回试试'};
   const low=need.findIndex((n,k)=>n>a.bag[k]);
   if(low!==-1)return {target:'kt-gather',text:produce[low]+'不够啦，去采集吧！'};
   const next=need.findIndex((n,k)=>current[k]<n);
   if(next===-1)return {target:'kt-stir',text:'点碗或划一划，再搅 '+(3-stirs)+' 次！'};
   return {target:'kt-item-'+next,text:'还要 '+(need[next]-current[next])+[' 条',' 束',' 颗'][next]+produce[next]};
 }
 function hint(message,voice){
   $('kt-hint').textContent=message;
   $('kt-hint').classList.toggle('kt-warn',!!voice);
   if(voice){sound.play('hint');talk(voice)}
 }
 function render(drop=false){
   focus?.classList.remove('kt-guide');
   const current=counts(),dish=dishes[choice],step=nextStep(),ready=step.target==='kt-stir';
   dishes.forEach((_,k)=>{
     const menu=$('kt-menu-'+k);
     menu.setAttribute('aria-pressed',String(k===choice));
     menu.classList.toggle('kt-learned',!!(a.recipes&(1<<k)));
     $('kt-stock-'+k).textContent='存有 '+a.food[k]+' 份';
     const stock=a.bag[k]-current[k];
     $('kt-qty-'+k).textContent='×'+stock;
     $('kt-item-'+k).classList.toggle('kt-empty',!stock);
   });
   $('kt-require').innerHTML=`<div>${dish.name}<small>${baked?'一共存了 '+a.food[choice]+' 份':'碗里 / 需要'}</small></div>`+
     (baked?`<strong>做好了 ${baked} 份！</strong>`:dish.need.map((n,k)=>{
       if(!n&&!current[k])return '';
       return `<div class="kt-count ${current[k]===n?'kt-right':current[k]>n?'kt-extra':''}" aria-label="${produce[k]}碗里有${current[k]}，需要${n}">
         ${illustration('raw',k)}<span>${current[k]} / ${n}</span></div>`;
     }).join(''));
   $('kt-say').textContent=baked?(baked===2?'双份的香香点心！':'好香呀，喵～'):
     ready?['一起搅一搅！','一圈～','两圈～'][stirs]:'我最爱'+dishes[favorite].name+'！';
   $('kt-chef').classList.toggle('is-petted',!!baked);
   $('kt-chef').classList.toggle('kt-excited',ready);
   $('kt-feed').disabled=!a.food[choice];
   $('kt-undo').hidden=!!baked;
   $('kt-undo').disabled=!items.length;
   $('kt-again').hidden=!baked;
   $('kt-stir').disabled=!!baked;
   $('kt-stir').textContent=baked?'出炉啦！':ready?'搅拌 '+stirs+' / 3':'搅一搅';
   $('kt-stir').classList.toggle('kt-ready',ready);
   const bowl=$('kt-bowl');
   bowl.disabled=!!baked;
   bowl.innerHTML=baked?`<div class="kt-finish">${illustration('food',choice)}<i></i><i></i><i></i></div>`:
     kitchenBowl(items,stirs,drop);
   if(baked){
     const gain=Math.min(30-a.cats[progress.style].love,choice===favorite?4:2);
     hint(gain?'喂给'+catName()+'，亲密 +'+gain:step.text);
   }else hint(!items.length&&step.target!=='kt-gather'?'点一点，或拖食材到碗里':step.text);
 }
 function reset(){
   items=[];stirs=0;baked=0;
 }
 function action(name){
   if(mode!=='kitchen')return false;
   if(name==='escape'){
     globalThis.kitchenAction=null;
     if(from==='album'){mode='album';openAlbum()}else garden();
     return true;
   }
   if(name==='kt-gather'){
     act('roam');
     if(mode!=='kitchen')globalThis.kitchenAction=null;
     return true;
   }
   if(name==='kt-help'){
     const step=nextStep();
     focus=$(step.target);focus.classList.toggle('kt-guide',true);
     hint(step.text);sound.play('meow');burst(1034,315,10,140);
     return true;
   }
   if(name==='kt-feed'){
     if(feedDish(progress,choice)){
       globalThis.kitchenAction=null;
       garden();globalThis.houseServe?.(choice);petEvent('feed',{id:choice});
     }else hint('先给'+catName()+'做一份吧！');
     return true;
   }
   const item=/^kt-(recipe|add)-([0-2])$/.exec(name);
   if(item){
     const k=Number(item[2]);
     if(item[1]==='recipe'){
       if(k!==choice){choice=k;reset();render();sound.play('tap')}
     }else if(items.length>=6){
       hint('碗满啦，点撤回试试','dishHint');
     }else if(a.bag[k]<=counts()[k]){
       if(counts()[k]&&counts()[k]>=dishes[choice].need[k])hint(produce[k]+'已经够啦！','dishHint');
       else hint(produce[k]+'用完啦，去采集吧！','dishLow');
     }else{
       if(baked)reset();
       stirs=0;items.push(k);
       render(true);sound.play('drop',items.length);
     }
     return true;
   }
   if(name==='kt-again'){reset();render();sound.play('tap');return true}
   if(name==='kt-undo'){
     if(items.length){items.pop();stirs=0;render();sound.play('back')}
     return true;
   }
   if(name!=='kt-stir'&&name!=='kt-bowl')return false;
   if(baked)return true;
   const step=nextStep();
   if(step.target!=='kt-stir'){hint(step.text,step.target==='kt-gather'?'dishLow':'dishHint');return true}
   if(++stirs<3){
     render();sound.play('drop',stirs+3);burst(600,396,8,89);
     return true;
   }
   baked=makeDish(progress,choice);
   if(!baked){
     stirs=0;render();hint('盘子装满啦，先喂一份吧！','dishHint');
     return true;
   }
   items=[];stirs=0;
   petEvent('bake',{id:choice});
   render();burst(600,409,30,206);sound.play('bloom');talk('dishOK',true);
   return true;
 }
 render();
 kitchenGestures($('kt-work'),action);
 globalThis.kitchenAction=action;
 guide('kitchen');
}
