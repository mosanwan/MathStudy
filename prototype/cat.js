/* 造型在底图的 defs 中共用，换花色、表情或头饰只切换对应的图层。 */
const catCoats = {
 ginger: {edge:'#763b22', fur:['#ffdc86','#ffad3e','#f98329'], stripe:'#dd651c', light:'#fff1bc'},
 milk:   {edge:'#362b36', fur:['#595567','#403c50','#312d40'], stripe:'#282339', light:'#8b879a'},
 silver: {edge:'#423345', fur:['#dbe1f1','#b2bdd7','#8a96b6'], stripe:'#697594', light:'#f5f7ff'},
 snow:   {edge:'#5a607d', fur:['#ffffff','#fffefe','#dceafa'], stripe:'#cfdef2', light:'#cedff3', eyes:['blue','mint']},
 mocha:  {edge:'#583633', fur:['#fff1d3','#f6d8b5','#cc926d'], stripe:'#684340', light:'#c3885d', eyes:['blue','blue']},
 peach:  {edge:'#673838', fur:['#fff9ec','#fff2dc','#ffe1cf'], stripe:'#493340', light:'#fff0c4', eyes:['jade','jade']},
 night:  {edge:'#181831', fur:['#3c3b59','#282641','#1b1830'], stripe:'#594d75', light:'#806c97', eyes:['amber','amber']}
};

function catLayers(kind) {
 const {edge,fur,stripe,light}=catCoats[kind];
 const ink='url(#fur-'+kind+')';
 const milk=kind==='milk',snow=kind==='snow',mocha=kind==='mocha',peach=kind==='peach',night=kind==='night';
 const cream=night?'#332e4b':mocha?'#76504a':snow?'#fff':'url(#catCream)';
 const outline=(d,fill=ink,w=4)=>`<path d="${d}" stroke="${edge}" stroke-width="${w}" fill="${fill}"/>`;
 const paired=f=>f(false)+`<g transform="translate(200 0) scale(-1 1)">${f(true)}</g>`;
 // 耳根留在脸颊后，下沿与脸相叠，转动时不会露出背景。
 const ear=(right=false)=>`
   ${outline(mocha||night?'M24 69C22 40 21 -1 32 -1Q45 -2 77 37L65 66Z':'M24 69C22 40 23 6 35 6Q45 4 77 37L65 66Z',
     peach?(right?'#f6933a':stripe):mocha?stripe:ink)}
   ${path('M34 53Q30 26 38 17Q47 17 62 36Q47 39 34 53','#a34735')}
   ${path('M36 51Q34 31 39 22Q47 23 58 37Q47 39 36 51','#ff958b')}
   ${path('M32 53L34 42L39 45L41 37L46 42L53 39L50 55','#fff0d5')}
   ${line('M30 35Q30 17 36 13',light,4)}`;
 function marking(){
   if(night)return put('spark',105,42,.64,9)+put('spark',91,48,.28,-5);
   if(snow)return path('M76 35Q80 21 69 18Q83 13 93 22Q94 14 89 8Q121 12 119 32Z','#fff')+
     line('M76 29Q81 22 69 18Q83 13 93 22Q94 14 89 8Q113 12 119 29',edge,3.8);
   if(mocha)return path('M33 75C43 48 61 55 83 47Q100 35 118 47C139 55 157 48 167 75Q172 106 130 119Q100 127 70 119Q28 106 33 75','#694446');
   if(peach)return path('M32 49Q59 27 88 28Q101 66 71 87Q46 103 18 91Q14 68 32 49',stripe)+
     path('M117 29Q157 32 175 55Q188 82 175 99Q146 91 132 77Q110 61 117 29','#f89740')+oval(96,41,6,8,'#ffbf69');
   if(milk)return path('M82 30C85 51 80 63 77 74Q65 84 61 94Q41 117 20 94C23 124 60 133 100 132C154 132 190 113 177 77Q175 56 139 35Q115 24 82 30','#fffaf0');
   return paired(()=>path('M70 33Q82 25 89 29Q87 52 70 33 M24 65Q32 65 42 73Q28 77 21 73Z M20 83Q31 81 39 88Q28 92 20 91Z',stripe))
     +path('M92 28Q100 24 108 28Q106 49 100 50Q94 49 92 28',stripe);
 }
 const cheeks=snow?'M174 54L186 62L182 67L193 75L186 81L196 94L184 96L191 105L178 105L181 116Q151 135 100 133Q49 135 19 116L22 105L9 105L16 96L4 94L14 81L7 75L18 67L14 62L26 54':
   'M174 54Q185 73 182 93L187 96L181 102Q171 132 100 133Q29 132 19 102L13 96L18 93Q15 73 26 54';
 const brow='M63 34Q100 19 137 34';
 return `
 ${grad('fur-'+kind,...fur)}
 <g id="cat-ear-${kind}">${ear()}</g>
 ${peach?'<g id="cat-ear-right-peach">'+ear(true)+'</g>':''}
 <g id="cat-tail-${kind}">
   ${outline(snow?'M124 163Q171 167 166 140L164 129L169 132Q146 100 183 104Q202 108 204 134L210 129L207 150L212 149Q190 205 127 185Z':'M124 163C150 175 174 171 174 146C173 132 161 126 172 115C185 103 201 122 199 147C197 186 157 197 127 185Z',mocha?stripe:peach?'#ff9d50':ink)}
   ${path('M175 153Q188 150 196 157L193 165Q186 159 171 161ZM160 170Q174 172 176 182L169 185Q166 177 154 173Z',stripe)}
   ${path('M176 144C175 134 165 126 173 117Q186 106 196 132Q188 140 176 144',peach?stripe:cream)}
 </g>
 <g id="cat-body-${kind}">
  ${outline('M57 111Q41 121 44 143C16 174 47 192 73 185Q100 192 127 185C153 192 184 174 156 143Q159 121 143 111Z')}
  ${oval(100,150,41,36,cream)}
  ${paired(()=>`
   <g transform="rotate(-21 53 170)">
    ${outline('M31 170C30 139 67 133 74 165C81 198 37 204 31 170Z',cream,3.7)}
    ${path('M45 175Q45 163 53 163Q59 163 62 171Q68 181 58 181L50 181Q41 181 45 175','#fb9185')}
    ${oval(41,164,3.3,4.4,'#ffac9c')}${oval(50,157,3.7,4.3,'#ffac9c')}${oval(61,159,3.4,4.2,'#ffac9c')}
   </g>`)}
 </g>
 <g id="cat-leg-${kind}">
   ${outline('M67 137C65 149 68 179 73 185C79 192 96 190 97 179L96 158',cream,3.1)}
   ${line('M77 185L78 179 M86 186L87 180',night?'#716686':'#c78b69',2.3)}
 </g>
 <g id="cat-wave-${kind}">
   ${outline('M111 146Q113 172 130 168Q151 161 170 140C192 120 168 95 147 109Q138 116 138 130Q128 140 119 137',cream,3.4)}
   ${path('M149 134Q148 121 157 121Q166 123 164 132Q161 138 154 136Q150 136 149 134','#f28284')}
   ${oval(148,119,3.3,4,'#ffaba6')}${oval(158,114,3.4,4,'#ffaba6')}${oval(168,119,3.2,4.1,'#ffaba6')}
 </g>
 <g id="cat-collar-${kind}">
  ${outline('M52 120Q98 134 148 120L143 137Q101 158 57 137Z','#008873',3)}
  ${line('M59 131Q98 148 141 131','#2be3ba',5)}
 </g>
 <g id="cat-head-${kind}">
   ${path(cheeks+'Q41 37 63 34Q100 19 137 34Q159 37 174 54Z',ink)}
   ${marking()}
   ${night||mocha?oval(100,101,29,16,night?'#80728c':'#bb8876'):path('M20 95C32 82 50 110 73 88C85 78 89 62 100 62C111 62 115 78 127 88C150 110 168 82 180 95Q175 131 100 131Q25 131 20 95',cream)}
   ${paired(()=>line('M47 53Q51 49 58 48',light,4))}
   ${line(cheeks+' '+brow,edge,4)}
   ${paired(()=>oval(43,99,14,7,'#ffa393')+line('M29 98L7 93M29 105L10 110',night?'#a99abe':edge,3))}
 </g>`;
}

const catDefs=`
${grad('catCream','#fffef5','#fff9e9','#ffe8c9')}
${grad('catEye','#24182c','#362336','#9a562e')}
${grad('catBow','#ff9193','#ff4563','#cf2648')}
<g id="cat-bell">
 <circle r="12" fill="url(#gild)" stroke="#8c471a" stroke-width="3.2"/>
 ${line('M-10 0Q0 -4 10 0M0 6V10','#a25223',2.2)}${oval(0,5,2.5,2.5,'#8e411b')}${oval(-4,-6,3.2,2,'#fff')}
</g>
<g id="cat-eye">
 ${oval(0,0,15.9,18.6,'#fff')}${oval(0,-1,14.3,17.7,'url(#catEye)')}
 ${oval(0,-3,9.8,13,'#281d2b')}${oval(-5,-8,5.6,5.6,'#fff')}${oval(6,2,2.7,2.9,'#fff')}
 ${line('M-5 11Q0 14 5 11','#f6bd76',2.8)}
</g>
${Object.entries({mint:'#29be97',jade:'#97b643',blue:'#429eeb',amber:'#f8bb32'}).map(([id,c])=>`
<g id="cat-eye-${id}">
 ${oval(0,0,16,19,'#fff')}${oval(0,-1,15,18,'#26213d')}${oval(0,1,14,15,c)}
 ${oval(0,-2,9.5,13,'#25213b')}${oval(-5,-8,5.6,5.6,'#fff')}${oval(6,2,2.7,2.9,'#fff')}
 ${line('M-5 12Q0 15 5 12','#fff8b6',2.5)}
</g>`).join('')}
<g id="cat-star">${path('M0 -13L4 -4L14 -4L6 3L8 12L0 7L-8 12L-6 3L-14 -4L-4 -4Z','#fffff4')}</g>
<g id="cat-mouth" stroke-linecap="round">
 ${path('M94 102Q99 96 106 102Q106 111 100 111Q94 111 94 102','#f47678')}
 ${line('M87 99Q93 107 100 98Q107 107 113 99 M100 96V99','#603128',3.1)}
 <path d="M94 93Q94 89 100 90Q106 89 106 93L100 98Z" fill="#ff8f88" stroke="#8e4036" stroke-width="2.2"/>
</g>
<g id="cat-happy">
 ${line('M51 84Q65 64 79 84M121 84Q135 64 149 84','#fff4db',8)}
 ${line('M51 84Q65 64 79 84M121 84Q135 64 149 84','#50293a',5)}
 ${oval(44,99,15,7.5,'#ff8c89')}${oval(156,99,15,7.5,'#ff8c89')}
 ${line('M38 100l3 -4M46 101l3 -4M150 100l3 -4M158 101l3 -4','#ffdbbf',2.6)}
 ${path('M90 102Q100 98 110 102Q109 117 100 117Q91 117 90 102','#a7434c')}
 ${oval(100,112,6,4.4,'#ff939d')}${put('cat-mouth')}
</g>
<g id="cat-heart">
 <path d="M0 -7C-11 -25 -33 -6 0 15C33 -6 11 -25 0 -7Z" stroke="#fffaf1" stroke-width="3" fill="url(#catBow)"/>
 ${line('M-10 -4Q-10 -8 -6 -8','#ffccdb',3)}
</g>
<g id="cat-bubble">
 <circle cx="118" cy="81" r="17.2" stroke="#559cbe" stroke-width="2.2" fill="#b4f1ffcc"/>
 ${line('M109 77Q111 70 119 70','#fff',3.5)}${oval(127,85,2.7,2.7,'white')}
</g>
<g id="cat-dream">
 ${line('M172 5h11l-11 12h12 M188 -9h14L188 7h15','#fff',8)}
 ${line('M172 5h11l-11 12h12 M188 -9h14L188 7h15','#226d8b',3.6)}
</g>
<g id="cat-sleep">
 ${line('M51 80Q64 93 79 80M121 80Q136 93 149 80','#fff9e8',8)}
 ${line('M51 80Q64 93 79 80M121 80Q136 93 149 80','#50303a',4.8)}
 ${put('cat-mouth')}
</g>
<g id="cat-surprise">
 ${put('cat-eye',65,80,1.08)}${put('cat-eye',135,80,1.08)}
 ${oval(100,94,5.4,4.1,'#df776c')}${oval(100,106,6.6,7.6,'#783b49')}${oval(100,110,3.8,2.8,'#ff99a7')}
 ${line('M48 58l8 -5 M144 53l8 5','#673640',3.1)}
 <path d="M171 46C193 75 154 76 171 46Z" fill="#8be0ff" stroke="#fffbe5" stroke-width="2.8"/>
</g>
<g id="cat-bow" stroke-linejoin="round">
 <path d="M0 -4Q-32 -38 -30 -3Q-33 34 0 6Q33 34 30 -3Q32 -38 0 -4Z" fill="url(#catBow)" stroke="#a3283a" stroke-width="3"/>
 ${line('M-21 -10L-14 -7M15 -9L22 -11','#ffbcb5',4)}
 <circle r="9" fill="url(#gild)" stroke="#a64424" stroke-width="3"/>
</g>
${Object.keys(catCoats).map(catLayers).join('')}
<g id="kitty">${catPose('','ginger',false)}</g>`;

// 各关节单独包在可动的 g 组里。表情留在当前 SVG 内，能直接响应页面状态。
function catPose(hat,style,sleep) {
 const coat=Object.hasOwn(catCoats,style)?style:'ginger';
 const layer=name=>put('cat-'+name+'-'+coat);
 const eye=i=>put(catCoats[coat].eyes?'cat-eye-'+catCoats[coat].eyes[i]:'cat-eye',i?135:65,80);
 const accessory=hat==='flower'?put('lotus',141,52,.9,18):
   hat==='gold'?put('crown',99,33,.91,-6):
   hat==='bow'?put('cat-bow',148,36,.91,19):'';
 const face=sleep
   ? `${put('cat-sleep')}<g class="kitty-bubble">${put('cat-bubble')}</g><g class="kitty-dream">${put('cat-dream')}</g>`
   : `<g class="kitty-rest"><g class="kitty-eyes">${eye(0)}${eye(1)}</g>${put('cat-mouth')}</g>
      <g class="kitty-smile">${put('cat-happy')}</g><g class="kitty-oops">${put('cat-surprise')}</g>`;
 return `<g class="kitty ${sleep?'kitty-asleep':'kitty-awake'}" stroke-linecap="round" stroke-linejoin="round">
   <g class="kitty-tail">${layer('tail')}</g>
   ${layer('body')}${layer('leg')}
   <g class="kitty-leg" transform="translate(200 0) scale(-1 1)">${layer('leg')}</g>
   ${coat==='night'?put('cat-star',100,170,.79):''}
   ${layer('collar')}<g class="kitty-bell">${put('cat-bell',100,148)}</g>
   <g class="kitty-neck"><g class="kitty-head">
     <g class="kitty-ear kitty-left">${layer('ear')}</g>
     <g transform="translate(200 0) scale(-1 1)"><g class="kitty-ear kitty-right">${layer(coat==='peach'?'ear-right':'ear')}</g></g>
     ${layer('head')}${face}${accessory}
   </g></g>
   ${sleep?'':`<g class="kitty-wave">${layer('wave')}</g>
     <g class="kitty-love"><g>${put('cat-heart',15,51,.85,-13)}</g><g>${put('cat-heart',183,39,.76,14)}</g><g>${put('cat-heart',39,19,.48,10)}</g></g>`}
 </g>`;
}
function catArt(hat='',style='ginger',sleep=false) {
 return svg('-16 -23 232 238',catPose(hat,style,sleep));
}
