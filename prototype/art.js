/* 独立绘制的图形。所有素材和动画保留在本地，不依赖字体图标或外部资源。 */
const $ = id => document.getElementById(id);
const many = (n, make) => Array.from({length:n}, (_,i)=>make(i)).join('');
const svg = (box,body) => `<svg aria-hidden="true" focusable="false" viewBox="${box}">${body}</svg>`;
const put = (name,x=0,y=0,s=1,r=0) => `<use href="#${name}" transform="translate(${x} ${y}) rotate(${r}) scale(${s})"/>`;
const shape = (name,w,h=w) => svg(`0 0 ${w} ${h}`, put(name));
const grad = (id,...cols) => `<linearGradient id="${id}" x2="0" y2="1">${cols.map((c,i)=>`<stop offset="${i/(cols.length-1)}" stop-color="${c}"/>`).join('')}</linearGradient>`;
const path = (d,fill) => `<path d="${d}" fill="${fill}"/>`;
const oval = (x,y,a,b,c) => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${c}"/>`;
const line = (d,c,w) => `<path d="${d}" fill="none" stroke="${c}" stroke-linecap="round" stroke-linejoin="round" stroke-width="${w}"/>`;
const icon = name=>svg('0 0 48 48',put(name));
const defs = `<defs>
${grad('sky','#89d9ee','#bcedf3','#ffefda')}
${grad('lake','#a1f0de','#7bdedc','#57c6d2','#55abc4')}
${grad('grass','#e8f6a4','#bedf7c','#9dd766')}
${grad('sand','#fff2aa','#ffca67','#ed9548')}
${grad('jade','#a9ed63','#48c967','#20ab7c')}
${grad('petal','#fffbe8','#ffa8ad','#f44f81')}
${grad('gild','#fff98c','#ffcc36','#f08627')}
${grad('roof','#ffb43e','#fc7537','#ce4529')}
${grad('ball','#fffdda','#ffd432','#ff9523')}
<radialGradient id="halo"><stop stop-color="#fffcd1"/><stop offset="1" stop-color="#ffed91" stop-opacity="0"/></radialGradient>
<g id="spark"><path d="M0 -15 Q2 -2 11 0 Q2 2 0 15 Q-2 2 -11 0 Q-2 -2 0 -15" fill="#fffde3"/></g>
<g id="cloud">${path('M-140 0Q-129 -23 -85 -21Q-76 -59 -40 -49Q-3 -114 56 -53Q74 -55 89 -26Q125 -32 149 0Z','#fffdee')}${oval(12,-1,167,6,'#fffdee')}</g>
<g id="blossom">${many(5,i=>`<ellipse cy="-6" rx="4.6" ry="6.6" fill="#fffdf4" transform="rotate(${i*72})"/>`)}${oval(0,0,4.6,4.6,'#ffad29')}</g>
<g id="twig">
 ${line('M0 0Q-4 -18 -22 -36 M0 0Q4 -24 17 -32','#388541',3)}
 ${path('M0 0Q-7 -49 -34 -43Q-45 -23 0 0M2 -3Q40 -25 24 -40Q4 -41 2 -3','#5ebf4c')}
 ${path('M0 0Q-38 0 -39 -19Q-19 -31 0 0M0 0Q16 -25 39 -14Q32 0 0 0','#9adc38')}
</g>
<g id="lotus">
 ${oval(0,2,38,5,'#32735a')}
 ${[-51,-26,0,26,51].map((a,i)=>`<path transform="rotate(${a}) scale(${i===2?1.12:1})" d="M0 2Q-26 -17 0 -52Q26 -20 0 2Z" fill="url(#petal)" stroke="#e96582" stroke-width="1.4"/>`).join('')}
 ${oval(0,-15,14,8,'#ffc537')}
 ${path('M0 0Q-31 4 -42 -24Q-14 -24 0 -7Q15 -25 42 -24Q29 5 0 0','url(#petal)')}
 ${path('M0 2Q-19 -3 0 -25Q20 -4 0 2','url(#petal)')}
</g>
<g id="pad">
 ${oval(0,9,121,62,'#086a77')}${oval(0,3,119,61,'#158f55')}
 <path d="M-8 -56 A118 61 0 1 0 34 -54L6 -19Z" fill="url(#grass)" stroke="#edff95" stroke-width="4"/>
 ${line('M-3 6L-68 -34 M-3 6L-101 -1 M-3 6L-83 34 M-3 6L-13 54 M-3 6L66 40 M-3 6L101 -5 M-3 6L71 -35','#8fca6f',3)}
 ${oval(-80,-21,10,6,'#f9ffc6')}${oval(-63,-27,4,3,'#fff')}${oval(83,22,6,4,'#f9ffc6')}
</g>
<g id="tree">
 ${path('M-7 0L-5 -49L6 -52L10 0Z','#a34d25')}
 ${oval(1,-78,40,58,'#139464')}${oval(-4,-87,39,53,'url(#jade)')}
 ${path('M-31 -106Q-26 -132 1 -127Q-12 -109 -31 -106M19 -85Q18 -108 31 -107Q32 -96 19 -85','#d3fa7d')}
 ${line('M0 0Q-2 -23 0 -67 M0 -27L-19 -43 M0 -41L14 -56','#775334',6)}
</g>
<g id="islet">
 ${oval(0,22,189,56,'#057888')}${oval(0,19,188,53,'#9cfff1')}
 ${oval(0,12,178,51,'url(#sand)')}${oval(0,3,163,45,'#548e30')}
 ${oval(0,-4,164,44,'url(#grass)')}${oval(0,0,114,24,'#b1dc79')}
 ${put('twig',-127,-3,.93)}${put('twig',118,9,.8,25)}${put('blossom',-111,-14)}${put('blossom',102,10,.8)}${put('blossom',134,-8,.63)}
 ${line('M-198 16Q-191 46 -105 63 M97 69Q161 63 193 34','#affff3',5)}
</g>
<g id="tower">
 ${many(3,i=>`<g transform="translate(0 ${-i*23}) scale(${1-i*.14} 1)">
 <path d="M-29 0H29V-25H-29Z M-38 -3H38V1H-38Z" fill="#bc6444"/>
 ${many(5,k=>`<rect x="${k*10-23}" y="-19" width="6" height="13" fill="#ffe097"/>`)}
 ${path('M-51 -31Q-31 -24 0 -45Q31 -24 51 -31L37 -18H-37Z','#206869')}
 ${line('M-51 -31Q-33 -20 0 -44Q33 -20 51 -31','#ffcc66',3)}
 </g>`)}
 ${line('M0 -92V-101','#165f65',3)}
</g>
<g id="house">
 <rect x="-68" y="-109" width="136" height="117" rx="16" fill="#aa532e"/>
 <rect x="-65" y="-99" width="130" height="99" rx="11" fill="#ffe7ab"/>
 ${many(4,i=>line('M-60 '+(-i*20-14)+'h120','#f4bf75',3))}
 <path d="M-29 6V-33A29 29 0 0 1 29 -33V6Z" fill="#146978" stroke="#8d502c" stroke-width="6"/>
 <path d="M-25 5V-32A25 25 0 0 1 25 -32V5Z" fill="#2eb1a4"/>
 ${oval(13,-19,5,5,'#ffdc47')}
 <path d="M-86 -72Q-37 -174 0 -157Q54 -159 86 -72Q69 -56 49 -72Q25 -57 0 -72Q-27 -55 -49 -72Q-73 -59 -86 -72Z" fill="url(#roof)" stroke="#ad542c" stroke-width="6"/>
 ${line('M-64 -96Q-42 -134 -17 -144','#ffe382',7)}
 ${oval(0,-105,24,24,'#8c492a')}${oval(0,-105,18,18,'#ffeb82')}
 ${line('M0 -123V-87 M-18 -105H18','#be652e',5)}${put('twig',0,-154,.9)}
 ${put('blossom',29,-150,1.1)}
</g>
<g id="grain">
 ${oval(24,28,20,20,'#ad6127')}
 <circle cx="24" cy="24" r="20" fill="url(#ball)" stroke="#fff5a1" stroke-width="3"/>
 ${oval(17,16,7,5,'white')}${oval(33,31,3,3,'#ffe878')}
</g>
<g id="crown"><path d="M-31 0L-42 -41L-14 -24L0 -51L16 -25L44 -42L31 0Z" fill="url(#gild)" stroke="#ad5719" stroke-width="4"/>${oval(0,-14,7,9,'#ff6851')}</g>
<g id="lock" fill="#785034"><path d="M14 21V16A10 10 0 0 1 34 16V21" stroke="#785034" stroke-width="5" fill="none"/><rect x="8" y="19" width="32" height="24" rx="7"/>${oval(24,30,4,5,'#ffedbc')}</g>
<g id="tick">${line('M8 23L19 35L40 12','#178462',8)}</g>
<g id="arrow">${path('M12 6L41 24L12 42Z','#874018')}</g>
<g id="return">${line('M21 9L6 24L21 39M6 24H40','#84451f',6)}</g>
<g id="voice">${path('M4 17H12L24 7V41L12 31H4Z','#84451f')}</g>
<g id="music">${put('voice')}${line('M31 17Q37 24 31 31 M37 10Q50 24 37 38','#84451f',4)}</g>
<g id="silent">${put('voice')}${line('M31 17L44 31M44 17L31 31','#84451f',4)}</g>
</defs>`;
