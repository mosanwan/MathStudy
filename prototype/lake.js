function blossoms(){
 const flowers=(x,y,n)=>many(n,i=>{
   const r=14+(i*43%22),cx=x+i*39%127,cy=y+27*Math.sin(i*7);
   return oval(cx,cy,r,r*.92,['#ffc5cf','#ffb0bd','#ffd9d6'][i%3])+put('sakura',cx+3,cy-5,.55+i%3*.27,i*81);
 });
 return `<defs>
 <g id="sakura">${many(5,i=>`<path transform="rotate(${i*72})" d="M0 0Q-15 -11 -4 -19L0 -15L4 -19Q15 -10 0 0" fill="#fff1ee"/>`)}
 ${oval(0,0,4,4,'#fd9ea4')}${oval(1,-1,2,2,'#ffc563')}</g>
 <g id="bough">${path('M-30 -19L260 -20Q167 32 47 48L102 115L18 56L-30 118Z','#a16457')}
 ${flowers(-49,88,10)}${flowers(90,0,10)}${flowers(-25,19,11)}${flowers(182,-31,7)}</g></defs>
 ${put('bough',0,0,1.05)}<g transform="translate(1200 0) scale(-1 1)">${put('bough',0,0,.85)}</g>
 ${many(19,i=>`<g transform="translate(${i*137%1270-42},0)"><path class="drift" style="animation-delay:-${i*4.33%15}s;animation-duration:${14+i%4}s" d="M0 0Q-17 -4 -15 -17L-11 -14L-10 -19Q2 -16 0 0" fill="#ffbaca" /></g>`)}
 `;
}
function scenery(){
 const mist = many(5,i=>put('cloud',[-15,255,710,960,1210][i],[115,87,143,70,133][i],[1.4,.5,.65,.42,1.18][i]));
 const mountain = (y,f,c) => path(`M-210 310V${y} `+many(11,i=>`q80 ${-f*(1.24+Math.cos(i*1.9))} 155 ${i%2===0?-27:27}`)+ 'V310Z',c);
 const banks = many(19,i=>oval(i*79-82,256,50+i*37%45,17+i*107%28,'#4cb6a0'));
 const waves = many(74,i=>oval((113*i+25)%1220,292+(i*167)%464,8+i*37%36,1+i%2,'#eaffed'));
 const glints = many(25,i=>`<g class="twinkle" style="animation-delay:-${(i*0.77)%3}s">${put('spark',100+i*277%1080,300+i*111%436,.3+i%4*.18)}</g>`);
 const plants = [[-6,515,.78],[90,598,.51],[155,667,.44],[30,723,1.06],[249,760,.71],[1189,547,.64],[1150,682,.91],[1058,747,.62],[1215,771,.95]];
 return `<rect x="-300" y="-280" width="1800" height="565" fill="url(#sky)"/>
 ${oval(841,116,165,165,'url(#halo)')}${oval(841,116,50,50,'#fffbd3')}
 <g opacity=".9">${mist}</g>
 ${mountain(210,80,'#a2dcd4')}${mountain(239,63,'#75cabc')}
 ${put('tower',1065,220,1.12)}${put('tower',93,228,.7)}${banks}
 ${path('M-100 160Q71 176 120 229Q230 221 354 269H-100Z M1300 133Q1206 146 1106 208Q1015 199 888 269H1300Z','#329f88')}
 ${many(17,i=>oval(i<9?i*29:930+(i-9)*39,255,27+i*59%31,16+i*151%20,'#88d49d'))}

 <rect x="-300" y="266" width="1800" height="850" fill="#55abc4"/><rect x="-300" y="266" width="1800" height="484" fill="url(#lake)"/>
 ${line('M-100 268H1300','#c6fff0',5)}
 <g opacity=".34">${waves}</g>${glints}
 ${many(6,i=>put('pad',95+i*194,291+i*79%63,.13+i%2*.11,6*i-12))}
 ${plants.map(([x,y,z],i)=>put('pad',x,y,z,i%2?7:-10)+(i%3!==2?put('lotus',x,y-4,z*1.12,-8+i*4):'')).join('')}
 ${[0,1].map(i=>`<g transform="translate(${1200*i} 750) scale(${i?-1:1} 1)">
 ${many(10,j=>put('twig',j*12-6,j*5-20,1.87+(10-j)*.21,35*(j%2)))}${put('blossom',80,-47,1.4)}${put('blossom',36,-100,1.1)}</g>`).join('')}
 ${put('lotus',152,763,1.47,21)}${put('lotus',1131,672,1.6,-12)}`;
}

function islandMap(){
 const trail='M254 476 C353 546 532 562 575 411 S839 278 977 456';
 const decoration=`
 ${put('tree',143,449,1.14,-8)}${put('tree',185,437,.72,1)}${put('islet',249,461,1.08)}
 ${put('tree',657,334,1.07,12)}${put('tree',549,329,.85,-15)}${put('islet',601,351,.83)}
 ${put('pad',603,345,.7)}${put('lotus',603,341,1.57)}
 ${put('tree',1038,430,.88,10)}${put('tree',864,436,.88,-12)}
 ${put('islet',955,449,.94)}${put('house',948,441,.83)}
 ${put('pad',754,544,.28,-11)}${put('lotus',745,541,.6)}
 ${put('pad',360,677,.36,6)}${put('lotus',358,672,.75)}`;
 return svg('0 0 1200 750', `<path d="${trail}" fill="none" stroke="#0f98a2" stroke-width="17" opacity=".45"/><path d="${trail}" fill="none" stroke="#fffac4" stroke-width="10" stroke-dasharray="4 22" stroke-linecap="round"/>`+decoration);
}

function seedPad(count,index,dim){
 const slots = count<4 ? [count] : [Math.ceil(count/2),Math.floor(count/2)];
 const grains = slots.map((n,row)=>many(n,i=>put('grain',(i-(n-1)/2)*42-21,-28+(slots.length===1?0:(row===0?-20:18)),.87))).join('');
 return `<div class="raft ${dim?'dim':''}" style="--n:${index}">
 ${svg('-132 -97 264 190', put('pad',0,0,1,[-5,2,6,-4,1,4][index])+grains)}
 </div>`;
}

$('backdrop').innerHTML=defs+'<defs>'+catDefs+gardenDefs+'</defs>'+scenery()+blossoms();
