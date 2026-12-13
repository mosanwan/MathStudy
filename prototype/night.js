// 星灯夜市。灯具和花枝共用同一套图形，关卡里点灯只需换一个引用。
function lantern(x,y,scale=1,lit=true,color=0){
 const n=lit?Math.abs(color|0)%4:4;
 return `<g transform="translate(${x} ${y}) scale(${scale})"><use href="#nm-lamp-${n}"/></g>`;
}

function nightScene(){
 const paint=id=>'url(#nm-'+id+')';
 const glow=(id,c,opacity)=>`<radialGradient id="nm-${id}">
  <stop stop-color="${c}" stop-opacity="${opacity}"/>
  <stop offset=".44" stop-color="${c}" stop-opacity="${opacity*.46}"/>
  <stop offset="1" stop-color="${c}" stop-opacity="0"/>
 </radialGradient>`;
 const lamps=[
  ['#fffad1','#ffbd46','#fa4930','#b5303c','#ff824c'],
  ['#fffddd','#fff097','#ff971d','#b95a26','#ffcf57'],
  ['#fffde5','#ffb7ac','#ef4589','#a83669','#ff86cc'],
  ['#fffed0','#88fbea','#18abae','#206581','#35f8e1'],
  ['#8986ac','#696891','#404772','#28284e','#757394']
 ].map(([core,mid,edge,trim,aura],i)=>{
   const off=i===4, metal=off?'#a5a0b4':'#ffdb6d';
   return `
    <radialGradient id="nm-silk-${i}" cy=".46" r=".55">
     <stop stop-color="${core}"/><stop offset=".52" stop-color="${mid}"/><stop offset="1" stop-color="${edge}"/>
    </radialGradient>
    ${off?'':glow('glow-'+i,aura,.94)}
    <g id="nm-lamp-${i}">
     ${off?'':oval(0,-5,55,54,paint('glow-'+i))}
     ${line('M-5 -32Q-5 -45 0 -45T5 -32',trim,3)}
     ${line('M0 18V32',metal,3)}
     ${path('M-3 29L-7 43Q0 47 7 43L3 29Z',off?trim:'#cf3746')}
     ${line('M-1 32L-2 42M2 32L3 41',off?mid:'#ff8451',2)}
     ${oval(0,29,4.5,4,metal)}
     <rect x="-28" y="-31" width="56" height="54" rx="24" fill="${paint('silk-'+i)}" stroke="${trim}" stroke-width="2.6"/>
     <g stroke-opacity=".48">${line('M-11 -29C-24 -19 -24 12 -11 21M11 -29C24 -19 24 12 11 21M-5 -29Q-11 -5 -5 21M5 -29Q11 -5 5 21',trim,1.6)}</g>
     ${[-32,23].map(y=>`<rect x="-14" y="${y-4}" width="28" height="8" rx="3" fill="${trim}" stroke="#642f47" stroke-width="1.4"/>`+line('M-10 '+y+'h20',metal,2.5)).join('')}
     ${off?'':put('nm-glint',0,-5,.75)+line('M-20 -17Q-18 -21 -15 -22','#fffad3',2.7)}
    </g>`;
 }).join('');
 const sakura=`
  <g id="nm-flower">
   ${many(5,i=>`<path transform="rotate(${i*72})" d="M0 0C-7 -4 -9 -12 -3 -14L0 -11L3 -14C9 -12 7 -4 0 0" fill="url(#nm-petal)"/>`)}
   ${oval(0,0,4,4,'#e77082')}${oval(-1,-1,2.4,2.4,'#fff29f')}
  </g>
  <g id="nm-spray">
   ${path('M-38 8Q-54 -21 -22 -25Q-16 -49 10 -39Q38 -45 41 -21Q69 -12 47 8Q60 28 28 31Q6 51 -7 31Q-48 44 -38 8',paint('sakura'))}
   ${many(9,i=>put('nm-flower',[0,25,-19,39,-27,12,-9,20,-4][i],[-23,-16,-15,3,0,13,16,-2,-3][i],.58+i%3*.25,i*67))}
  </g>
  <g id="nm-branch">
   ${path('M-30 292Q-8 172 60 107L102 93L165 37Q209 50 315 -20H150L102 70L79 71L102 39L49 61L14 146Q44 51 0 21Z','#251c45')}
   ${line('M-7 186Q24 122 54 109M64 85L121 44M113 74Q152 34 212 27','#77416d',6)}
   ${[[-22,113,1.13],[18,60,1.26],[85,20,1.19],[114,48,.8],[195,7,1.22],[248,-12,.85],[69,84,.58],[9,145,.72],[299,-17,.55]].map(([x,y,s],i)=>put('nm-spray',x,y,s,i*47)).join('')}
   ${put('nm-flower',47,129,.9,34)}${put('nm-flower',133,74,.54)}${put('nm-flower',229,51,.47)}
  </g>`;
 const town=`
  <g id="nm-roof">
   ${path('M-70 -18Q-33 -8 0 -38Q33 -8 70 -18L58 -4Q12 7 -58 -4Z','#202050')}
   ${path('M-69 -18Q-20 -15 0 -41Q22 -15 69 -18Q12 -5 -56 -11Z','#453577')}
   ${line('M-70 -19Q-27 -12 0 -40Q27 -12 70 -19','#ef8598',2)}
   ${line('M-62 -7Q0 2 62 -7','#ffbf6f',2.8)}
   ${oval(0,-40,3,3,'#ffcf90')}
  </g>
  <g id="nm-pavilion">
   ${many(3,i=>`<g transform="translate(0 ${-i*39}) scale(${1-i*.15} 1)">
    <rect x="-44" y="-39" width="88" height="40" fill="#672b57"/>
    ${many(7,k=>`<rect x="${-39+12*k}" y="-32" width="7" height="20" rx="1" fill="url(#nm-window)"/>`)}
    ${line('M-43 -25H43M-43 -9H43','#a8515c',2)}
    ${line('M-50 -3H50','#231946',5)}
    ${put('nm-roof',0,-36)}
    ${[-54,54].map(x=>lantern(x,-24,.25,true,0)).join('')}
   </g>`)}
   ${line('M0 -154V-168','#45285e',3)}${oval(0,-168,3,3,'#ffe09a')}
  </g>
  <g id="nm-house">
   <rect x="-16" y="-19" width="32" height="19" fill="#433464"/>
   ${line('M-11 -7V-13M-5 -7V-13M7 -7V-13M12 -7V-13','#ffd396',3)}
   ${put('nm-roof',0,-17,.35)}
  </g>
  <g id="nm-wharf">
   ${path('M-30 -42Q9 -31 46 -25L108 -17Q176 -30 210 -4L211 2H-30Z','#222752')}
   ${line('M-10 -16H188M-10 -5H205','#915067',3)}
   ${many(10,i=>line('M'+i*20+' -19V0','#342349',4)+oval(i*20,-20,2.7,2,'#ffd392'))}
  </g>`;
 const waterFlowers=`
  <g id="nm-river-lamp">
   ${oval(0,5,39,9,'#252b5d')}${oval(0,13,57,26,paint('fire'))}
   ${line('M-49 3H-19M24 3H46M-17 9H27M-12 15H9M-4 21H14','#ffc48e',2.5)}
   ${path('M-34 -18Q-5 -16 0 3Q-22 7 -34 -18M34 -18Q5 -16 0 3Q22 7 34 -18','#ff73a1')}
   ${path('M0 0Q-26 -4 -21 -30Q-3 -25 0 -7Q3 -25 21 -30Q26 -4 0 0',paint('petal'))}
   ${oval(0,-18,55,53,paint('fire'))}
   ${path('M0 -9Q-14 -12 -1 -38Q16 -13 0 -9','#fff6b3')}
   ${path('M0 3Q-17 0 -12 -13Q-4 -14 0 -7Q4 -14 12 -13Q17 0 0 3','#ff9d61')}
  </g>
  <g id="nm-reeds">
   ${many(6,i=>`<g transform="rotate(${i*22-54}) scale(${.75+.16*((i*5)%3)})">
    ${path('M0 0Q-32 -53 -11 -93Q18 -43 0 0',i%2?'#153662':'#215276')}
    ${line('M0 -10Q0 -42 -9 -77','#407b96',2)}
   </g>`)}
  </g>`;
 const resources=`<defs>
  <style>
   @media (prefers-reduced-motion:no-preference) {
    .nm-float{animation:nmDrift 5s ease-in-out infinite}
    .nm-shine{animation:nmShine 4s ease-in-out infinite}
   }
   @keyframes nmDrift{0%,100%{transform:translate(-3px,-2px)}50%{transform:translate(5px,2px)}}
   @keyframes nmShine{0%,100%{opacity:.35}50%{opacity:1}}
  </style>
  ${grad('nm-sky','#101c55','#493888','#aa619f','#ffb377')}
  ${grad('nm-water','#ce73a3','#6e5da2','#435998','#274881','#1a2e61')}
  ${grad('nm-petal','#fff6cf','#ffb6c9','#ff779f')}
  ${grad('nm-sakura','#f8a1bb','#bb548f','#733580')}
  ${grad('nm-window','#ffad56','#ffefa7','#ffa147')}
  ${glow('fire','#ffac49',.83)}${glow('moonlight','#fff3bc',.62)}
  <g id="nm-glint">${path('M0 -13Q1 -1 10 0Q1 1 0 13Q-1 1 -10 0Q-1 -1 0 -13','#fffbd9')}</g>
  ${lamps}${sakura}${town}${waterFlowers}
 </defs>`;
 const sky=`
  <rect x="-360" y="-450" width="1920" height="455" fill="#101c55"/>
  <rect x="-360" width="1920" height="327" fill="url(#nm-sky)"/>
  ${many(68,i=>oval((i*317+23)%1261-32,(i*43+13)%190,.8+i%3*.37,.8+i%3*.37,i%3?'#b3b8ff':'#fff5b8'))}
  ${many(11,i=>`<g class="nm-shine" style="animation-delay:-${i%4}s">${put('nm-glint',65+i*113,(i*71+33)%163,.37+i%3*.21)}</g>`)}
  ${oval(916,103,125,125,paint('moonlight'))}
  ${oval(916,103,50,50,'#fff2af')}${oval(915,101,48,48,'#fffada')}
  ${oval(896,88,10,10,'#fff1c1')}${oval(910,75,5,5,'#fff1c1')}${oval(938,114,8,8,'#fff1c1')}
  <g fill="#ffe4cf" opacity=".38">
   <path d="M772 144Q807 137 827 139Q841 117 864 130Q888 122 897 138L962 143Q881 149 772 144M903 155Q965 148 998 154Q942 160 903 155"/>
   <path d="M128 174Q161 167 202 166Q219 148 243 159Q268 151 277 166Q291 164 338 174ZM265 184Q306 178 392 183Q310 189 265 184"/>
  </g>`;
 const hills=`
  ${path('M-360 330V172Q-23 112 113 195T325 197Q375 144 444 221Q504 201 550 223Q632 259 725 204Q785 164 820 215Q875 275 957 205Q1025 134 1120 202Q1240 96 1560 144V330Z','#93548f')}
  ${path('M-360 330V197Q-63 90 160 237Q262 267 315 235T489 259Q615 304 721 246Q824 215 890 255Q960 260 1021 214Q1094 155 1199 199L1560 155V330Z','#664987')}
  ${path('M-360 330V231Q-14 196 95 243Q151 261 195 249Q260 242 297 278Q379 258 482 290Q584 261 699 293Q817 277 862 279Q942 232 1026 255Q1122 220 1229 241L1560 225V330Z','#443774')}
  ${many(26,i=>put('nm-house',i*54-65,313-(i*31)%17,.46+(i%4)*.14))}
  ${many(17,i=>oval(i*79-14,317,67,7+(i*13)%15,'#342c64'))}
  ${put('nm-pavilion',93,315,.85)}${put('nm-pavilion',1114,315,.97)}
  ${put('nm-wharf',0,327)}
  <g transform="translate(1200 327) scale(-1 1)">${put('nm-wharf')}</g>
  ${line('M-360 326H1560','#ffa4a3',2)}`;
 const water=`
  <rect x="-360" y="327" width="1920" height="423" fill="url(#nm-water)"/>
  <rect x="-360" y="750" width="1920" height="460" fill="#1a2e61"/>
  <g opacity=".42">${oval(916,341,78,141,paint('moonlight'))}
   ${many(15,i=>oval(910+Math.sin(i*17)*22,330+i*8,i%2?20:43-i,1.7,'#fff1ab'))}
  </g>
  ${[96,1116].map(x=>`<g opacity=".61">${oval(x,346,66,96,paint('fire'))}
   ${many(15,i=>oval(x+i*29%44-21,331+i*6,17+i*19%28,1.8,i%2?'#ffcf76':'#ff8a78'))}</g>`).join('')}
  <g opacity=".26">${many(72,i=>oval(i*197%1380-83,333+(i*101)%415,5+i*47%38,1.3,i%3?'#9ac3ff':'#ffadba'))}</g>
  ${[[60,430,.55],[105,483,.83],[27,538,.38],[1066,395,.39],[1146,451,.74],[1100,508,.45],[1182,580,.84],[153,609,.79],[262,704,.53],[1003,676,.68],[891,729,.35],[342,652,.3]].map(([x,y,s],i)=>
   `<g class="nm-float" style="animation-delay:-${i%5}s">${put('nm-river-lamp',x,y,s)}</g>`).join('')}
  ${many(13,i=>put('nm-glint',i*107%1194,643+i*23%94,.32+i%3*.17))}
  ${[0,1200].map(x=>`<g transform="translate(${x} 750) scale(${x?-1:1} 1)">
    ${put('nm-reeds',4,-7,1.72)}${put('nm-reeds',118,17,1.11)}
    ${put('nm-spray',61,-19,1.18)}${put('nm-spray',153,4,.69,75)}
    ${put('nm-river-lamp',74,-105,1.34)}
   </g>`).join('')}`;
 const frame=`
  ${put('nm-branch')}
  <g transform="translate(1200 0) scale(-1 1)">${put('nm-branch',0,0,.9)}</g>
  ${[[54,89,170,1.32,0],[142,48,107,.91,1],[1115,43,133,1.22,2],[1169,123,209,1.05,1]].map(([x,y,cy,s,c])=>
   line('M'+x+' '+y+'V'+(cy-38*s),'#f6ae6b',2.5)+lantern(x,cy,s,true,c)).join('')}
  ${many(18,i=>`<path transform="translate(${i%2?1200-i*59%154:i*37%155} ${128+i*73%582}) rotate(${i*47})" d="M0 0Q-12 -2 -11 -12L-7 -10L-5 -15Q1 -9 0 0" fill="#ffb7cd" opacity=".77"/>`)}
 `;
 return svg('0 0 1200 750',resources+sky+hills+water+frame);
}
