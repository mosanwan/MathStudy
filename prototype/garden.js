const gardenDefs=`
<g id="paw" fill="#b96330">
 ${[[-14,-5,-25],[-6,-13,-9],[6,-13,9],[14,-5,25]].map(([x,y,a])=>`<ellipse rx="4.7" ry="6.4" transform="translate(${x+24} ${y+24}) rotate(${a})"/>`).join('')}
 <path d="M10 35Q9 30 17 24Q24 15 31 24Q41 32 37 38Q33 43 24 40Q9 44 10 35"/>
</g>
<g id="home-door"><path fill="#925340" d="M3 22L24 4L45 22L41 27L38 25V43H28V29H20V43H10V25L7 27Z"/></g>
<g id="gear">
 ${many(8,i=>`<rect x="19.4" y="2" width="9.2" height="12" rx="2.7" fill="#854424" transform="rotate(${45*i} 24 24)"/>`)}
 <circle cx="24" cy="24" r="12" stroke="#854424" stroke-width="9" fill="none"/>
</g>
<g id="book"><path d="M3 8Q14 5 24 12Q35 5 45 8V40Q33 37 24 43Q14 37 3 40Z" fill="#1b9d8c" stroke="#0c635b" stroke-width="3"/>${line('M24 12V40M9 16L17 18M31 18L39 16M9 23L17 25M31 25L39 23','#fff8d7',3)}</g>
<g id="yarn">
 ${oval(6,3,67,12,'#408d4666')}
 ${line('M-1 -6 C25 -50 31 22 67 -10 S83 1 95 -2','#cf4a51',6)}
 <circle cy="-38" r="42" stroke="#b43f54" stroke-width="4" fill="#fc7667"/>
 ${line('M-37 -24Q-17 -50 22 -69M-30 -15Q-4 -47 35 -58M-21 -6Q-4 -33 41 -46M-39 -48Q-25 -46 -24 -40M-34 -61L-16 -50M-26 -70L-6 -59M-10 -16L18 -2M-2 -26L29 -12M9 -36L37 -23','#ffaf91',5)}
</g>
<g id="tent">
 ${oval(1,2,127,22,'#448b4c77')}
 <path d="M-105 -8L-5 -154L110 -7Q40 28 -105 -8" fill="#ffd392" stroke="#965235" stroke-width="6"/>
 ${path('M-6 -154L110 -7L59 3Z','#ea9349')}
 ${path('M-5 -124L53 3L-70 -4Z','#7f5360')}
 ${line('M-108 -4L10 -177M-16 -177L110 -4','#954e39',9)}
 ${line('M-72 -84Q-12 -42 75 -88','#fff6be',4)}
 ${many(5,i=>`<path d="M-11 0L0 25L11 0Z" fill="${['#eb5775','#55d6c8','#ffbd3f'][i%3]}" transform="translate(${(i-2)*28} ${-62-(i-2)**2*4})"/>`)}
 ${oval(-8,-5,56,15,'#ee7b79')}${oval(-8,-10,50,10,'#ffada3')}
</g>
<g id="flowers">
 ${many(7,i=>put('twig',i*25-68,i%2*10,1.21,i*7-20)+put(i%2?'lotus':'blossom',i*24-65,-14-i*37%23,i%2?.63:1.29,i*11-40))}
</g>
<g id="fishlamp">
 ${line('M-39 0V-158Q-39 -175 -21 -175H45M21 -174V-132','#985637',9)}
 ${oval(20,-89,81,81,'url(#halo)')}
 <g class="pendulum">
 <path d="M48 -100L85 -130Q100 -94 85 -76Z" fill="#ff9634" stroke="#b55c25" stroke-width="4"/>
 ${oval(12,-100,53,39,'#ca5b26')}${oval(10,-102,49,35,'url(#gild)')}
 ${line('M3 -134Q-19 -99 3 -70M22 -133Q4 -100 20 -69M40 -126Q25 -100 37 -78','#f6952e',4)}
 ${oval(-18,-106,6,7,'#60351d')}${oval(-19,-108,2,2,'#fff')}
 ${line('M14 -60V-36M21 -62V-34M28 -63V-39','#df4a2a',5)}
 </g>
</g>
<g id="mill">
 ${line('M0 -111V0','#9c5826',8)}
 <g transform="translate(0 -112)"><g class="pinwheel">
 ${['#f45152','#ffcb24','#32c6be','#6e87e8'].map((color,i)=>`<g transform="rotate(${90*i})">${path('M0 0L-20 -69Q3 -71 30 -44Z',color)}${path('M0 0L-20 -69L-21 -25Z','#fff4cc')}</g>`).join('')}
 ${oval(0,0,11,11,'#fffcbb')}${oval(0,0,6,6,'#e98925')}</g></g>
</g>
<g id="cushion">
 ${oval(0,-1,108,31,'#963846')}${oval(0,-10,108,31,'#f47869')}${oval(0,-18,93,24,'#ffbd97')}
 ${line('M-89 -10Q-54 10 69 -3','#ffe0a9',6)}${put('blossom',72,0,.86)}
</g>
<g id="toy-parcel">
 ${path('M-85 -122L-7 -165L92 -130V-28L-8 6L-85 -25Z','#bb6642')}
 ${path('M-81 -112L0 -86V-4L-81 -30Z','#ffe3a0')}${path('M0 -86L88 -116V-31L0 -4Z','#ffb96a')}
 ${path('M-81 -119L0 -88L-29 -65L-112 -96Z M0 -88L88 -119L112 -97L32 -66Z','#e8925c')}
 ${line('M-64 -46L-24 -32','#d78b39',8)}${put('blossom',48,-48,1.72)}
 ${oval(-31,-126,14,18,'#61374e')}${oval(20,-129,14,18,'#61374e')}
 ${oval(-35,-131,5,6,'#fff')}${oval(16,-134,5,6,'#fff')}
</g>
<g id="toy-piano">
 <rect x="-118" y="-135" width="236" height="125" rx="22" fill="#995746"/>
 <rect x="-111" y="-128" width="222" height="105" rx="17" fill="#ffd577"/>
 ${['#fc7066','#ffa035','#ffd03e','#70d689','#61cdef','#b19ce8'].map((c,i)=>
   '<rect x="'+(i*35-104)+'" y="-105" width="32" height="80" rx="7" fill="'+c+'"/>'+oval(i*35-88,-86,7,7,'#fff9d9')).join('')}
 ${line('M-45 -136V-169L26 -178V-144','#81516c',10)}
 ${oval(-58,-136,19,14,'#81516c')}${oval(13,-142,19,14,'#81516c')}
</g>
<g id="toy-spring">
 ${line('M-82 -75V-16M82 -75V-16M0 -45V4','#835745',17)}
 ${oval(0,-67,110,52,'#d15e60')}${oval(0,-82,110,51,'#ff9770')}
 ${oval(0,-85,89,39,'#5ecacd')}${put('cloud',0,-73,.39)}
 ${line('M-54 -151L-40 -128M0 -173V-143M55 -151L41 -128','#ff9739',10)}
</g>
<g id="toy-moth">
 ${put('twig',-6,-2,1.45)}${put('blossom',-50,-50,1.56)}${put('blossom',40,-47,1.42)}
 ${oval(0,-111,88,80,'#fff6a3')}
 ${[-1,1].map(s=>'<g transform="scale('+s+' 1)">'+path('M0 -110Q-27 -198 -79 -169Q-100 -140 -58 -111Q-88 -66 -48 -59Q-12 -58 0 -110Z','#af70db')+
    oval(-54,-144,20,19,'#ffc4da')+oval(-43,-88,15,17,'#99e4ed')+line('M0 -124L-17 -158','#704157',7)+'</g>').join('')}
 ${oval(0,-109,12,37,'#694468')}${put('spark',62,-167,1.6)}
</g>
<g id="toy-tower">
 ${oval(0,-13,89,32,'#b26749')}${oval(0,-25,87,28,'#ffbf70')}
 ${line('M0 -127V-26','#b5794d',47)}
 ${many(5,i=>line('M-19 '+(-43-i*17)+'l38 8','#ffe1a4',12))}
 ${line('M62 -124V-71','#975030',6)}${oval(62,-64,21,21,'#f77590')}
 ${oval(0,-121,103,38,'#277d89')}${oval(0,-138,103,38,'#68c8bc')}
 ${oval(0,-141,78,25,'#ffdb98')}${put('blossom',-23,-140,1.42)}
</g>
<g id="toy-whale">
 ${path('M47 -79Q77 -134 112 -137Q122 -89 80 -73Q110 -70 108 -40Q63 -41 47 -79Z','#3d87cd')}
 ${oval(-14,-70,88,65,'#69c7ee')}${oval(-20,-40,69,29,'#ffefcf')}
 ${oval(-60,-77,12,16,'#52304c')}${oval(-63,-81,5,5,'#fff')}
 ${oval(-29,-68,13,7,'#ff8c93')}${oval(24,-58,27,16,'#288bc5')}
 ${[[-36,-156,17],[13,-143,19],[43,-182,14]].map(([x,y,r])=>oval(x,y,r,r,'#7bd9db')+oval(x-4,y-5,6,6,'#fff')).join('')}
</g>`;

const styles={ginger:'橘子',milk:'奶糖',silver:'芝麻',snow:'雪团',mocha:'摩卡',peach:'蜜桃',night:'星墨'};
const yearNames=['','一年级','二年级','三年级','四年级','五年级','六年级'];
const hats={none:'不戴',bow:'蝴蝶结',flower:'荷花帽',gold:'小皇冠'};
const gifts=[
 ['yarn','毛线球',501,490,.92],['flowers','小花园',170,467,1.03],
 ['tent','猫帐篷',218,414,.95],['mill','小风车',80,437,.82],
 ['fishlamp','小鱼灯',535,377,.92],['cushion','软坐垫',349,485,1.1],
 ['parcel','桃桃纸箱'],['piano','彩虹琴'],['spring','云朵蹦床'],
 ['moth','星光蝴蝶'],['tower','转转猫架'],['whale','泡泡鲸']
];
const catName=()=>styles[progress.style];
const companion=(asleep=false)=>catArt(progress.hat,progress.style,asleep);
const gameStars=g=>(Array.isArray(g?.best)?g.best.slice(0,3):[g?.best]).reduce((sum,n)=>sum+([1,2,3].includes(n)?n:0),0);
const totals=()=>(typeof carnival==='undefined'?0:carnival.count(progress))+(typeof courseBook==='undefined'?0:courseBook.paws(progress))+progress.done+festivalPaws(progress.festival)+progress.trips.reduce((s,v)=>s+v,0)+
  (progress.lit?2:0)+[progress.bells,progress.bowling,progress.clouds,progress.river,progress.ferry,progress.beach].reduce((n,g)=>n+gameStars(g),0);
const prices={yarn:1,flowers:1,tent:3,mill:2,fishlamp:3,cushion:2,parcel:1,piano:2,spring:3,moth:3,tower:4,whale:5};
const paws=()=>Math.max(0,totals()-progress.owned.reduce((n,id)=>n+prices[id],0));
function islandSide(){
 const built=([id,,x,y,size])=>progress.placed.includes(id)?put(id,x,y,size):'';
 return `<div class="map-art">${svg('0 0 1200 750',
   put('tree',177,392,1.58,-8)+put('tree',118,405,1.04,-12)+put('tree',517,394,1.12,9)+
   put('islet',334,438,1.8)+oval(333,465,148,25,'#35964655')+
   [2,3,4,5,1,0].map(i=>built(gifts[i])).join('')+
   put('pad',78,566,.39,7)+put('lotus',65,564,.72)+put('pad',561,573,.32,-7)+put('lotus',555,566,.66))}</div>
  ${button('petcat',companion(),'main-cat','aria-label="摸摸'+catName()+'"')}
  <div class="relation">${icon('paw')}${catName()}　Lv.${petLevel()}<small>${stages[petLevel()]?'升级还差 '+(stages[petLevel()]-totals())+' 枚':'探险搭档'}</small></div>`;
}
function garden(){
 const announce=mode!=='garden'&&mode!=='kitchen';
 if(openHouse(announce))return;
 const classic=gifts.slice(0,6),collected=classic.filter(([id])=>progress.owned.includes(id)).length;
 const deck=classic.map(([id,name],n)=>{
   const owned=progress.owned.includes(id),active=progress.placed.includes(id);
   return button('dec-'+n,svg('-130 -188 260 225',put(id,0,id==='yarn'||id==='flowers'||id==='cushion'?-48:0,id==='cushion'?1.05:1))+
     '<b>'+name+'</b><small>'+(owned?active?'已摆放':'摆上去':prices[id]+' 枚爪印')+'</small>','item '+(active?'placed':''));
 }).join('');
 swap('garden',islandSide()+goHome()+`
 <h1 class="board-title">猫咪小屋</h1>
 <div class="shelf arrive">
  <div class="shelf-title">${icon('paw')}爪印 × ${paws()}<span>收藏 ${collected} / ${classic.length}</span></div>
  <div class="items">${deck}</div>
  <p>${collected===classic.length?'点家具可以收起或摆放':paws()?'点新家具，用爪印带回家':'首次过关或完成钓鱼副本可得爪印'}</p>
 </div>
 <div class="home-footer">${button('roam','去小岛','go mini')}${button('style','伙伴','white mini','data-pal-badge')}${button('hats','换装','white mini')}</div>
 ${button('fish','去钓鱼'+icon('arrow'),'go fishing-link')}`);
 guide('garden',announce);
}
function furnish(n){
 const [id,name]=gifts[n],has=progress.owned.includes(id);
 if(!has&&paws()<prices[id]){sound.play('hint');note('还差 '+(prices[id]-paws())+' 枚爪印，去探险或钓鱼吧');return}
 if(!has)progress.owned.push(id);
 const ix=progress.placed.indexOf(id);
 if(ix===-1)progress.placed.push(id);else progress.placed.splice(ix,1);
 save();garden();
 if(ix===-1){burst(gifts[n][2],gifts[n][3]-30);sound.play('bloom')}else sound.play('back');
 note((ix===-1?'摆好了':'收起了')+name);
}
function petCat(){
 const cat=scene.querySelector('.main-cat');
 if(!cat||cat.classList.contains('is-petted'))return;
 cat.classList.add('is-petted');
 if(mode==='garden'||mode==='home')globalThis.petEvent?.('stroke');
 sound.play('meow');
 setTimeout(()=>cat.classList.remove('is-petted'),1500);
}
