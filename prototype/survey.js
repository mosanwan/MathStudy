// 五张实践画报。生成与判定不依赖界面或计时器。
const surveyLab=(function surveyLab(){
 const titles={sort:'果摊画报',tour:'日出寻宝',length:'折线工坊',body:'伙伴量布',autumn:'彩带派对'};
 const plans={
   sort:['kind','size','chart','count'],
   tour:['compass','plan','return'],
   length:['tool','guess','red','blue','compare'],
   body:['choose','span','more','reason'],
   autumn:['total','stock','cut','extra']
 };
 const fruits=['苹果','梨子'],groupNames=['大苹果','小苹果','大梨子','小梨子'];
 const dirs=['北','东','南','西'],vectors=[[0,-1],[1,0],[0,1],[-1,0]],arrow=['↑','→','↓','←'];
 const helpers=['小禾','阿青'];
 const sum=a=>a.reduce((x,y)=>x+y,0);
 const last=a=>a[a.length-1];
 const prior=new Map();
 function create(id,k){
   if(!Object.hasOwn(plans,id))return null;
   if(k===undefined){
     k=prior.has(id)?(prior.get(id)+1)%5040:Math.floor(Math.random()*5040);
     prior.set(id,k);
   }
   const s={id,k,plan:plans[id],index:0,mistakes:0,done:false};
   if(id==='sort'){
     s.counts=[1+k%3,1+(Math.floor(k/3)+1)%3,1+(k+1)%3,1+(Math.floor(k/9)+2)%3];
     s.items=s.counts.flatMap((count,g)=>Array(count).fill(g));
     for(let i=s.items.length-1;i>0;i--){
       const j=(k*7+3*i+5)%(i+1);
       [s.items[i],s.items[j]]=[s.items[j],s.items[i]];
     }
     s.bars=[0,0,0,0];
   }
   if(id==='tour'){
     // 方位编号顺时针。north 记录纸面上北方所在的位置。
     s.north=k%4;s.dial=(s.north+1+Math.floor(k/4)%3)%4;
     s.start=(k%2?3:0)+(k%4<2?8:0);
     s.end=11-s.start;s.book=5+Math.floor(k/2)%2;
     s.path=[s.start];s.back=0;
   }
   if(id==='length'){
     const a=5+k%4,b=3+Math.floor(k/3)%3,c=3+Math.floor(k/5)%3;
     const short=[a,b,c],long=[a-1,3+(b-2)%3,c+2+k%2];
     if(sum(long)<=sum(short))long[0]+=2;
     s.roads=k%2?[short,long]:[long,short];
     s.totals=s.roads.map(sum);s.longest=Math.max(...s.roads.flat());
     s.measured=[[false,false,false],[false,false,false]];s.ruler=-1;s.guess=-1;
   }
   if(id==='body'){
     const [length,w1,w2]=[[60,12,15],[72,12,18],[80,16,20],[90,15,18]][k%4];
     s.widths=k%2?[w2,w1]:[w1,w2];s.length=length;
     s.spans=[0,0];s.need=s.widths.map(w=>length/w);
     s.small=s.widths[0]<s.widths[1]?0:1;
   }
   if(id==='autumn'){
     s.cats=2+k%3;s.each=3+Math.floor(k/3)%4;s.total=s.cats*s.each;
     s.stock=s.total+[-2,0,2,s.each,1,-1][(k+Math.floor(k/6))%6];
     // 不拼接短料。库存不足时，仓库换一整卷，裁剪始终使用同一卷。
     s.roll=Math.max(s.stock,s.total);s.given=0;s.left=s.roll;s.mark=0;
   }
   start(s);
   return s;
 }
 function direction(s,a,b){
   const d=vectors.findIndex(([x,y])=>b%4-a%4===x&&Math.floor(b/4)-Math.floor(a/4)===y);
   return d<0?-1:(d-s.north+4)%4;
 }
 function neighbor(s,i,dir){
   const [dx,dy]=vectors[(dir+s.north)%4],x=i%4+dx,y=Math.floor(i/4)+dy;
   return x<0||x>3||y<0||y>2?-1:y*4+x;
 }
 function start(s){
   s.phase=s.plan[s.index];s.ready=s.failed=false;s.message='';s.flash='';s.options=null;
   const choose=(value,alts,why)=>{
     const list=[value,...alts];
     const n=(s.k+2*s.index+Math.floor(s.k/4))%list.length;
     s.options=list.slice(n).concat(list.slice(0,n));s.answer=value;s.why=why;
   };
   switch(s.phase){
     case 'kind':case 'size':
       s.placed=[];s.selected=0;break;
     case 'count':{
       const n=s.items.length;
       choose(n,[n-1,n+1],'每一行的印章都要数，别漏了小水果。');break;
     }
     case 'tool':{
       const a=s.longest;
       choose(a+1,[a-1,a+5],'尺子不能比最长的那段短，再比一比哪把更短。');break;
     }
     case 'red':case 'blue':{
       s.road=s.phase==='red'?0:1;s.ruler=-1;
       const [a,b,c]=s.roads[s.road];
       choose(a+b+c,[a+c,a+b+c+1],'拐角间有三段，把三段的长度加起来。');break;
     }
     case 'compare':{
       const [a,b]=s.totals,d=Math.abs(a-b),long=a>b?'红':'蓝',short=a>b?'蓝':'红';
       choose(long+'路长 '+d+' 厘米',[short+'路长 '+d+' 厘米',long+'路长 '+(d+1)+' 厘米'],'先比一比总长，再用长的减去短的。');break;
     }
     case 'choose':{
       const n=s.k%4;
       const tools=['一拃','一步','一庹','一脚'];
       choose(tools[n],tools.filter((_,i)=>i!==n),'想一想张手、迈步、伸平双臂和脚长分别能量什么。');break;
     }
     case 'more':
       choose(helpers[s.small],[helpers[1-s.small],'一样多'],'看看两行的小手，数一数每行量了几拃。');break;
     case 'reason':
       choose('一拃更短',['一拃更长','布更长'],'两行布一样长，比较一下一拃有多少厘米。');break;
     case 'total':
       choose(s.total,[s.each+s.cats,s.total+s.each],'每只小猫都要一条，用每条的长度乘小猫的只数。');break;
     case 'stock':
       choose(s.stock===s.total?'正好':s.stock>s.total?'有剩余':'不够用',
         ['不够用','正好','有剩余'].filter((_,i)=>i!==Math.sign(s.stock-s.total)+1),
         '比较整卷的长度和总用量，一样长时刚好够用。');break;
     case 'extra':
       choose(s.left>=s.each?'还够一条':'不够一条',[s.left>=s.each?'不够一条':'还够一条'],
         '比较余下的厘米数和一条的长度，一样长也够。');break;
   }
 }
 function nextFruit(s){
   s.selected=s.items.findIndex((_,i)=>!s.placed.includes(i));
 }
 function measured(s){return s.measured[s.road].every(Boolean)}
 function stars(s){return Math.max(1,3-s.mistakes)}
 function step(s,cmd){
   if(s.done||typeof cmd!=='string')return;
   if(s.ready){
     if(cmd!=='next')return;
     s.index++;start(s);return 'next';
   }
   const phase=s.phase;
   function pass(message){
     s.message=message;s.flash='';
     if(s.index===s.plan.length-1){s.done=true;return 'done'}
     s.ready=true;return 'right';
   }
   function hint(message,bad=false,flash='panel'){
     s.message=message;s.flash=flash;
     if(bad&&!s.failed){s.failed=true;s.mistakes++}
     return bad?'miss':'hint';
   }
   function moved(){s.message='';s.flash='';return 'move'}
   const match=cmd.match(/^([a-z]+)(?:-(\d+))?$/);
   if(!match)return;
   const [,key]=match,n=Number(match[2]);
   if(key==='pick'&&s.options&&s.options[n]!==undefined){
     if((phase==='red'||phase==='blue')&&!measured(s))return hint('先让直尺量完三个彩色路段。');
     if(s.options[n]!==s.answer)return hint(s.why,true);
     const notes={
       choose:'选得合适！现在到桌边，用手来量一块布。',
       more:'同一块布，'+helpers[s.small]+'量出的拃数更多。',
       total:s.cats+' × '+s.each+' ＝ '+s.total+'（厘米）',
       stock:s.stock<s.total?'少了 '+(s.total-s.stock)+' 厘米，换一整卷 '+s.total+' 厘米的。':
         s.stock===s.total?'不多不少，刚好够用。':'够用！裁好以后会剩 '+(s.stock-s.total)+' 厘米。',
       tool:'这把直尺能量每一段。出发去花园吧！',
       red:'红路全长 '+s.answer+' 厘米。',blue:'蓝路全长 '+s.answer+' 厘米。'
     };
     return pass(notes[phase]||'完成啦！');
   }
   if(phase==='kind'||phase==='size'){
     const second=phase==='size';
     if(key==='fruit'&&s.items[n]!==undefined&&!s.placed.includes(n)){s.selected=n;return moved()}
     if(key==='put'&&n<(second?4:2)){
       const g=s.items[s.selected],need=second?g:Math.floor(g/2);
       if(n!==need)return hint(second?'看发亮的水果，种类和大小都要相同。':'先看它是红苹果，还是绿梨子。',true,'fruit-'+s.selected);
       s.placed.push(s.selected);nextFruit(s);
       return s.selected<0?pass(second?'四小组都分好啦，去画报上盖章！':'分成两大类啦！接着在每一类里再分。'):moved();
     }
   }
   if(phase==='chart'){
     if(['stamp','erase'].includes(key)&&n<4){
       s.bars[n]=Math.min(6,Math.max(0,s.bars[n]+(key==='stamp'?1:-1)));return moved();
     }
     if(cmd==='check'){
       const bad=s.bars.findIndex((v,i)=>v!==s.counts[i]);
       if(bad!==-1)return hint(groupNames[bad]+'这一行，一个水果要对着一个印章。',true,'row-'+bad);
       return pass('每个印章都能对上水果，画报完成！');
     }
   }
   if(phase==='compass'){
     if(cmd==='cw'||cmd==='ccw'){s.dial=(s.dial+(cmd==='cw'?1:3))%4;return moved()}
     if(cmd==='check')return s.dial===s.north?pass('方向都标好了，看看小猫从哪里出发。'):
       hint('清晨太阳从东方升起，让「东」字朝着太阳。',true,'compass');
   }
   if(phase==='plan'){
     if(cmd==='undo'||cmd==='reset'){
       s.path.length=cmd==='reset'?1:Math.max(s.path.length-1,1);return moved();
     }
     if((key==='cell'&&n<12)||(key==='dir'&&n<4)){
       const to=key==='cell'?n:neighbor(s,last(s.path),n);
       if(to===-1||direction(s,last(s.path),to)<0)return hint('沿路走，每次只走相邻的一格。');
       if(s.path.length>=6)return hint('五步已经画完，想改路可以撤回。');
       s.path.push(to);return moved();
     }
     if(cmd==='check'){
       if(s.path.length<6)return hint('再走 '+(6-s.path.length)+' 步就能交出路线图。');
       if(!s.path.includes(s.book))return hint('路上还要去图书馆取钥匙。撤回几步试试。',true,'cell-'+s.book);
       if(last(s.path)!==s.end)return hint('终点要到宝箱。试试往它的方向走。',true,'cell-'+s.end);
       return pass('打开宝箱啦！记住去程，沿原路走回校门。');
     }
   }
   if(phase==='return'&&key==='dir'&&n<4){
     const at=5-s.back,a=s.path[at],b=s.path[at-1];
     if(direction(s,a,b)!==n)return hint('去时往'+dirs[direction(s,b,a)]+'，这次往相反方向走。',true,'cell-'+b);
     return ++s.back===5?pass('回到校门！'):moved();
   }
   if(phase==='guess'&&key==='guess'&&n<2){
     s.guess=n;return pass('你猜'+['红','蓝'][n]+'路长。估计可以不准，接下来量一量！');
   }
   if((phase==='red'||phase==='blue')&&key==='measure'&&n<3){
     s.measured[s.road][n]=true;s.ruler=n;return moved();
   }
   if(phase==='span'&&key==='lay'&&n<2&&s.spans[n]<s.need[n]){
     s.spans[n]++;
     return s.spans.every((a,i)=>a===s.need[i])?pass('两个人都从布头量到布尾，没有空隙。'):moved();
   }
   if(phase==='cut'){
     if(cmd==='plus'||cmd==='minus'||(key==='mark'&&Number.isFinite(n))){
       s.mark=Math.min(s.left,Math.max(0,key==='mark'?n:s.mark+(key==='plus'?1:-1)));return moved();
     }
     if(cmd==='check'){
       if(!s.mark)return hint('先把剪刀移到彩带上。');
       if(s.mark!==s.each)return hint('这一段'+(s.mark<s.each?'短':'长')+'了。要从 0 量到 '+s.each+' 厘米。',true,'scissors');
       s.given++;s.left-=s.mark;s.mark=0;
       return s.given===s.cats?pass('每只小猫都系上彩带啦！还剩 '+s.left+' 厘米。'):moved();
     }
   }
 }
 return {titles,fruits,groupNames,dirs,helpers,arrow,sum,create,step,direction,neighbor,measured,stars};
})();

const surveyArt=(function surveyArt(){
 const L=surveyLab;
 const btn=(action,caption,css='white',attrs='')=>button('survey-'+action,caption,css,attrs);
 const check=caption=>btn('check',caption,'go');
 const panel=(inside,css='')=>`<div class="sv-board ${css}">${inside}</div>`;
 const label=(x,y,text,size=22,color='#673c24')=>`<text x="${x}" y="${y}" text-anchor="middle" font-size="${size}" fill="${color}">${text}</text>`;
 const flower=(x,y,size=1,c='#fff5da')=>`<g transform="translate(${x} ${y}) scale(${size})">${many(5,i=>`<ellipse transform="rotate(${72*i})" cy="-8" rx="5.8" ry="7.7" fill="${c}"/>`)}${oval(0,0,5,5,'#ffad44')}</g>`;
 const bg=()=>svg('0 0 1200 750',
   put('cloud',35,110,1.2)+put('cloud',1115,91,.85)+put('cloud',901,60,.7)+
   path('M0 209Q150 10 372 230Q477 120 612 205Q957 64 1200 228V750H0Z','#a6dc82')+
   path('M0 275Q165 141 366 239T821 260Q983 110 1200 193V750H0Z','#75c998')+
   many(12,i=>`<g transform="translate(${i%2?1191:7} ${265+Math.floor(i/2)*85}) rotate(${i%2?32:-32})">
     ${oval(-15,-17,20,39,'#419d79')}${oval(16,2,23,32,'#63b47e')}${flower(0,0,1.43,i%3?'#fff6bd':'#ffacb2')}</g>`)+
   many(25,i=>flower(i*55,650+Math.sin(i*7)*68,1+i%2*.2,i%3?'#fff5d2':'#ffc082')));
 function prompt(s){
   const time=s.phase;
   switch(time){
     case 'kind':return ['先按种类分。把水果送进对应的筐。','拖动水果，或点一下筐，送出发亮的水果。'];
     case 'size':return ['现在，每种水果再按大小分一分。','选对种类，还要看果子是大的还是小的。'];
     case 'chart':return ['一枚印章代表一个水果。做一张统计图！','点右边的格子盖章，多盖了就点减号。'];
     case 'count':return ['看看做好的画报，一共有几个水果？','先数每行的印章，再把四行加起来。'];
     case 'compass':return ['校园地图转过了。看日出，给地图标方向。','转动方向盘，让「东」字对着太阳，再按确认。'];
     case 'plan':return ['画一条五步路线，先去图书馆，再到宝箱。','从校门出发。点相邻的路口，或按方向键，一次走一格。'];
     case 'return':return ['小猫拿到了宝藏，沿原路回校门吧！','看右边的方向盘。下一步往哪个方向走？'];
     case 'tool':return ['最长一段有 '+s.longest+' 厘米。哪把尺够用又最短？','量一段时不挪尺。先找能量完的，再选最短的。'];
     case 'guess':return ['先估一估，花园里哪条路更长？','看一看 1 厘米的样子。先猜一猜，不扣星。'];
     case 'red':case 'blue':return [
       '量一量，'+(s.road?'蓝':'红')+'路的三段合起来有多长？',
       L.measured(s)?'三个长度都量好了，把它们加起来。':'点每段彩色小路，或把直尺拖到那一段上。'];
     case 'compare':return ['哪条路更长？长多少厘米？','你开始时猜'+['红','蓝'][s.guess]+'路长。现在看看量到的结果。'];
     case 'choose':return [
       ['坐在课桌前，用一只手估计书的长。选哪把？','自然向前走，估计走廊的长。选哪把？','两臂向两侧平伸，估计长绳的长。选哪把？','脚跟紧接脚尖，估计地垫的长。选哪把？'][s.k%4],
       '身体上也有很多尺子，选出正好符合动作的一把。'];
     case 'span':return ['同一块布，让两位伙伴各量一次。','点小伙伴的名字，每次摆一拃。前后要接紧。'];
     case 'more':return ['两人量的是同一块布，谁量出的拃数更多？','左端和右端都对齐，数一数每行有几拃。'];
     case 'reason':return [L.helpers[s.small]+'量出的拃数比较多，这是因为……','同一块布，看看两人一拃的长度。'];
     case 'total':return ['每只猫一条彩带，每条 '+s.each+' 厘米。一共要多长？','先数小猫，再看看每条彩带的长度。'];
     case 'stock':return ['仓库有一卷 '+s.stock+' 厘米的彩带，够给大家用吗？','要用 '+s.total+' 厘米。比一比两条彩带的长短。'];
     case 'cut':return ['给每只小猫裁一条 '+s.each+' 厘米的彩带。','每次从 0 量起，点刻度或拖剪刀，选好再剪。'];
     case 'extra':return ['又来一只猫，余下的彩带还能裁一条吗？','新伙伴也想要一条 '+s.each+' 厘米的。'];
   }
 }
 function fruit(g){
   const apple=g<2;
   return svg('0 0 86 86',
     oval(44,78,30,5,'#9b56242a')+
     line('M43 28Q40 14 47 5','#81442a',5)+
     path('M44 17Q52 1 69 7Q64 22 44 17Z','#328559')+
     `<path d="${apple?'M43 24Q18 11 10 36C4 54 20 83 39 76Q43 74 47 76C66 82 83 53 76 35Q68 13 43 24Z':'M43 17Q30 16 27 36C22 44 10 48 13 63C17 83 68 84 73 63C76 48 64 44 59 36Q56 16 43 17Z'}" stroke="${apple?'#b13f27':'#628a30'}" stroke-width="3.4" fill="${apple?'#f45f4f':'#bada49'}"/>`+
     oval(apple?26:34,apple?34:31,6,7,'#fff9bc')+
     line('M32 56Q43 65 54 56',apple?'#8b2c21':'#466b24',3)+
     oval(30,49,2.4,3.8,'#633823')+oval(56,49,2.4,3.8,'#633823'));
 }
 const mark=(g,cls='')=>`<span class="sv-fruit ${g%2?'small':''} ${cls}">${fruit(g)}</span>`;
 const seal=()=>svg('0 0 44 44',oval(22,27,14,11,'#d96c44')+many(4,i=>oval(6+10*i,i===1||i===2?9:15,4.1,6,'#d96c44')));
 function sort(s){
   if(s.phase==='kind'||s.phase==='size'){
     const size=s.phase==='size';
     const item=(g,i)=>{
       if(size&&Math.floor(g/2)!==row)return '';
       const cls='sv-tile'+(s.selected===i?' selected':'');
       return s.placed.includes(i)?'<i class="sv-empty"></i>':
         btn('fruit-'+i,mark(g),cls,`data-fruit="${i}" aria-pressed="${s.selected===i}" aria-label="${L.groupNames[g]}"`);
     };
     let row=0;
     const tray=size?many(2,i=>{
       row=i;
       return `<div class="sv-tray-row"><b>${L.fruits[i]}</b>${s.items.map(item).join('')}</div>`;
     }):s.items.map(item).join('');
     const bins=many(size?4:2,g=>{
       const title=size?L.groupNames[g]:L.fruits[g],items=s.placed.filter(i=>(size?s.items[i]:Math.floor(s.items[i]/2))===g);
       return btn('put-'+g,`<strong>${title}</strong><div>${items.map(i=>mark(s.items[i])).join('')}</div>`,'sv-bin',`data-bin="${g}" aria-label="${title}，已放 ${items.length} 个"`);
     });
     return [panel(`<div class="sv-tray ${size?'sv-tray-split':''}">${tray}</div><div class="sv-bins ${size?'sv-split':''}">${bins}</div>`,'sv-table'),
       `<span class="sv-note">入筐　${s.placed.length} / ${s.items.length}</span>`];
   }
   const edit=s.phase==='chart'&&!s.ready;
   const rows=many(4,g=>{
     const dots=many(6,j=>`<i>${j<s.bars[g]?seal():''}</i>`);
     return `<div class="sv-record" data-row="${g}"><b>${L.groupNames[g]}</b>
       <div class="sv-stock">${many(s.counts[g],()=>mark(g))}</div>`+
       (edit?btn('stamp-'+g,dots,'sv-dots',`aria-label="${L.groupNames[g]}加盖一枚，目前 ${s.bars[g]} 枚"`)+
         btn('erase-'+g,'−','sv-remove',`aria-label="${L.groupNames[g]}擦掉一枚"`):
         `<div class="sv-dots">${dots}</div><strong>${s.bars[g]}</strong>`)+'</div>';
   });
   return [panel(rows,'sv-chart'),s.phase==='chart'?check('印好啦'):''];
 }
 function compass(s){
   const dial=s.phase==='compass';
   const title=i=>L.dirs[(i-s.dial+4)%4];
   const html=`<div class="sv-dial">${many(4,i=>`<b class="${title(i)==='东'?'east':''}">${title(i)}</b>`)}
     <i style="transform:rotate(${s.dial*90}deg)"></i></div>`;
   return dial?btn('cw',html,'sv-turn','aria-label="顺时针转四分之一圈"'):html;
 }
 function location(i){return [109+(i%4)*166,77+Math.floor(i/4)*108]}
 function landmark(type){
   const box=(x,y,w,h,c,r=4)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}" stroke="#854630" stroke-width="3"/>`;
   if(type==='宝箱')return svg('0 0 90 72',box(9,12,72,50,'#f0a539',12)+box(9,26,72,33,'#da7145')+box(9,26,72,9,'#ffe17b')+
     box(36,24,18,22,'#fff690')+oval(45,34,3,4,'#814422'));
   if(type==='图书馆')return svg('0 0 90 72',box(12,20,66,44,'#ffeab0')+box(35,35,20,29,'#a06442')+
     box(18,36,10,16,'#6ccad6')+box(62,36,10,16,'#6ccad6')+path('M3 27L45 2 87 27Z','#ef734a')+oval(45,17,5,5,'#ffffe6'));
   return svg('0 0 90 72',box(12,15,12,49,'#cf8052')+box(66,15,12,49,'#cf8052')+
     box(7,10,76,18,'#ffda84')+box(24,34,42,30,'#b9dfc8')+line('M45 34V64','#854630',3));
 }
 function sunrise(){
   return svg('0 0 82 76',many(10,i=>`<path transform="translate(41 38) rotate(${i*36})" d="M0 -31v-4" stroke="#ee7d1f" stroke-width="5" stroke-linecap="round"/>`)+
     oval(41,38,24,24,'#f67227')+oval(41,35,22,21,'#ffd54b')+oval(36,33,2,3,'#933d22')+oval(48,33,2,3,'#933d22')+
     line('M37 40Q42 45 47 40','#933d22',2.4)+line('M10 53H72M26 61H58','#fff6d4',5));
 }
 function tour(s){
   const dial=s.phase==='compass',plan=s.phase==='plan',k=s.path.length-1-s.back;
   const points=s.path.map(location);
   const stroke=(p,c,w,dash='')=>`<polyline points="${p.join(' ')}" stroke="${c}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round" stroke-dasharray="${dash||'none'}" fill="none"/>`;
   const roads=many(3,i=>line(`M109 ${77+108*i}h498`,'#fff3bf',23))+many(4,i=>line(`M${109+166*i} 77v216`,'#fff3bf',23));
   const spots=many(12,i=>{
     const [x,y]=location(i),name=i===s.start?'校门':i===s.book?'图书馆':i===s.end?'宝箱':'';
     const attrs=`style="left:${x}px;top:${y}px" data-cell="${i}" aria-label="${name||'路口 '+(i+1)}"`;
     const content=(name?`<i>${landmark(name)}</i><b>${name}</b>`:'<span></span>')+
       (s.path[k]===i?`<div class="sv-walker">${companion()}</div>`:'');
     return plan&&!s.ready?btn('cell-'+i,content,'sv-spot',attrs):`<div class="sv-spot" ${attrs}>${content}</div>`;
   });
   const sun=`<div class="sv-sun sv-pos${(s.north+1)%4}">${sunrise()}<b>日出</b></div>`;
   const map=`<div class="sv-map">`+svg('0 0 716 370',
     many(6,i=>flower(192+166*(i%3),130+Math.floor(i/3)*108,1.35,i%2?'#ffbbbf':'#fff7c9'))+
     roads+stroke(points,'#e47d4a',14)+stroke(points,'#ffe9a4',4,'4 10')+(s.back?stroke(points.slice(k),'#148b91',12):''))+
     spots+sun+'</div>';
   const directions=points.slice(1).map((_,i)=>L.dirs[L.direction(s,s.path[i],s.path[i+1])]);
   const list=many(5,i=>`<b class="${i>=5-s.back?'past':''}">${directions[i]||'·'}</b>`);
   const detail=`<div class="sv-orient">${compass(s)}${dial?'<span>太阳升起的方向是东</span>':`<span>去程</span><div class="sv-trip">${list}</div>`}</div>`;
   const bar=dial?btn('ccw','↶ 左转')+btn('cw','右转 ↷')+check('确认方向'):plan?
     btn('undo','撤回')+btn('reset','重新画')+check('检查路线'):
     many(4,i=>btn('dir-'+i,L.dirs[i],'white sv-dir'));
   return [panel(map+detail,'sv-camp'),bar];
 }

 function ruler(width,n,short=false){
   const space=width/n;
   return svg(`0 0 ${width+16} 54`,
     `<rect x="0" width="${width+16}" y="1" height="51" rx="6" fill="#ffe092" stroke="#9f5b2b" stroke-width="3"/>`+
     many(n+1,j=>line(`M${8+j*space} 3v15`,'#94502e',2.6)+label(8+j*space,42,j,short?15:18)+
       (j===n?'':line(`M${8+(j+.5)*space} 4v8`,'#b87938',2))));
 }
 const colors=['#e55d4d','#338cc2'];
 function geometry(s,i){
   const [a,b,c]=s.roads[i],x=(520-26*(a+c))/2,y=236,r=x+26*a,h=y-26*b;
   return [[x,y,r,y],[r,y,r,h],[r,h,r+26*c,h]];
 }
 function road(s,i){
   const points=geometry(s,i),measuring=i===s.road&&['red','blue'].includes(s.phase),showAll=s.phase==='compare'||s.road===1&&i===0;
   const path=points.map(([x,y,r,h])=>`M${x} ${y}L${r} ${h}`).join(' ');
   const graphic=svg('0 0 520 345',
     many(10,j=>flower((27+157*j)%510,j<5?55:321,.68,j%3?'#ffd782':'#ffb1cb'))+
     line(path,'#fefbee',32)+line(path,colors[i],20)+`<path d="${path}" fill="none" stroke="#fff5bd" stroke-width="3.5" stroke-dasharray="6 7"/>`+
     [...points.map(([x,y])=>[x,y]),points[2].slice(2)].map(([x,y])=>oval(x,y,13,13,'#935029')+oval(x,y,9,9,'#fff7bd')).join('')+
     flower(points[0][0],236,1.3,'#ffbab0')+flower(points[2][2],points[2][3],1.3,'#fff7b7'));
   const segments=points.map(([x,y,r,h],j)=>{
     const w=26*s.roads[i][j],measured=s.measured[i][j],active=measuring&&s.ruler===j;
     const pos=`left:${(x+r)/2}px;top:${(y+h)/2}px;`;
     const area=`${pos}width:${j===1?56:w-6}px;height:${j===1?w-6:56}px`;
     const tick=active?`<div class="sv-snap" style="width:${w+16}px;left:${x}px;top:${y}px;--angle:${j===1?-90:0}deg">${ruler(w,s.roads[i][j])}</div>`:'';
     const bubble=measured?`<b class="sv-cm sv-cm${j}" style="${pos}">${s.roads[i][j]} 厘米</b>`:'';
     const spot=measuring&&!s.ready?btn('measure-'+j,measured?'':'<i>'+(j+1)+'</i>',
       'sv-edge',`style="${area}" data-edge="${j}" aria-label="量第 ${j+1} 段"`):'';
     return tick+spot+bubble;
   }).join('');
   const name=i?'蓝路':'红路';
   return `<section class="sv-garden ${measuring?'is-here':''}" style="--road:${colors[i]}">${graphic}
     <span class="sv-road-name">${name}${showAll||measuring&&s.ready?'　'+s.totals[i]+' 厘米':''}</span>${segments}</section>`;
 }
 function length(s){
   if(s.phase==='tool'){
     const tools=s.options.map((n,i)=>{
       const r=ruler(n*18,n,true);
       return btn('pick-'+i,`<div style="width:${n*18+16}px">${r}</div><b>${n} 厘米</b>`,'sv-box');
     }).join('');
     return [panel(tools,'sv-tools'),''];
   }
   const red=road(s,0),blue=road(s,1);
   const area=panel(red+blue,'sv-roads');
   if(s.phase==='guess')return [area,btn('guess-0','我猜红路')+'<span class="sv-note"><i class="sv-one"></i>1 厘米示意</span>'+btn('guess-1','我猜蓝路')];
   const tool=`<span class="sv-tool" data-grab="rule">${ruler((s.longest+1)*20,s.longest+1,true)}<b>拖到路上</b></span>`;
   return [area,s.phase==='compare'||L.measured(s)?'':tool+'<span class="sv-note">量好 '+s.measured[s.road].filter(Boolean).length+' / 3 段</span>'];
 }
 // 手掌从大拇指尖量到中指尖。沿上方的基准线排，不让相邻手掌之间留空。
 function hand(index){
   const cls=['#31a08a','#dc6556'][index];
   return svg('0 0 130 100',
     `<path d="M45 97L42 81Q25 74 22 52L1 18Q-2 10 7 9Q18 9 34 32L39 17Q41 12 47 15Q57 20 59 34L112 6Q128 -2 129 8Q129 13 122 17L83 40L112 31Q123 27 126 34Q128 40 119 43L88 57L107 55Q114 55 115 61Q117 67 105 70L84 79L81 98Z" stroke="#a56240" stroke-width="2.7" stroke-linejoin="round" fill="#ffd3a1"/>`+
     line('M36 44Q49 49 48 65M60 43L68 50','#d08c5a',2.8)+
     `<rect x="33" y="82" rx="6" width="58" height="17" fill="${cls}" stroke="#945537" stroke-width="3"/>`+
     flower(62,90,.49));
 }
 function bodyIcon(i){
   if(!i)return hand(0);
   const foot=`<path fill="#f0ae64" stroke="#a36132" stroke-width="3" d="M-22 26Q-12 8 -22 -8C-32 -46 -3 -53 14 -35Q32 -21 19 0Q9 16 16 28Q14 46 -5 46Q-28 46 -22 26Z"/>`+
     line('M-16 20Q-4 13 11 20M-15 -9Q0 -21 14 -8','#fff1ac',6);
   if(i===2)return svg('0 0 200 136',
     line('M12 73H188','#995430',20)+line('M12 73H188','#ffd3a1',14)+
     path('M49 62H151V87H125V126H75V87H49Z','#2b9d8e')+
     oval(100,34,27,27,'#995430')+oval(100,39,24,21,'#ffd3a1')+
     oval(90,35,2.5,3,'#66381c')+oval(110,35,2.5,3,'#66381c')+
     line('M94 46Q100 50 106 46','#7b3523',2));
   return svg('0 0 180 130',i===3?`<g transform="translate(90 64) rotate(90) scale(1.28)">${foot}</g>`:
     `<g transform="translate(46 77) scale(.86)">${foot}</g><g transform="translate(133 46) scale(-.86 .86)">${foot}</g>`+
     line('M75 99L103 46M83 55L103 46L105 68','#298c75',5));
 }
 function body(s){
   if(s.phase==='choose')return [panel(s.options.map((name,i)=>btn('pick-'+i,
     `<div>${bodyIcon(['一拃','一步','一庹','一脚'].indexOf(name))}</div><b>${name}</b>`,'sv-box')).join(''),'sv-tools sv-body-tools'),''];
   const rows=many(2,i=>{
     const complete=s.spans[i]===s.need[i],width=100/s.need[i];
     const caption=`<strong>${L.helpers[i]}</strong><span>一拃 ${s.widths[i]} 厘米</span>`;
     const name=s.phase==='span'&&!complete?btn('lay-'+i,caption,'sv-helper'):`<div class="sv-helper">${caption}</div>`;
     const palm=hand(i).replace('<svg ','<svg preserveAspectRatio="none" ');
     const units=many(s.spans[i],k=>`<div class="sv-hand" style="width:${width}%">${palm}<b>${k+1}</b></div>`);
     return `<div class="sv-measure-row">${name}<div class="sv-fabric">${units}</div><b>${s.spans[i]} 拃</b></div>`;
   });
   return [panel(rows,'sv-cloth'),s.phase==='span'?`<span class="sv-note">同一块布　长 ${s.length} 厘米</span>`:''];
 }
 const unit=s=>Math.min(60,960/s.roll);
 function scissors(){
   return svg('0 0 90 88',
     line('M24 80L53 24L69 8M66 80L37 24L21 8','#6b5551',10)+
     line('M24 80L53 24M66 80L37 24','#cfe5ee',5)+
     oval(65,16,17,16,'#d54a36')+oval(65,16,9,8,'#fff4d6')+
     oval(25,16,17,16,'#d54a36')+oval(25,16,9,8,'#fff4d6')+
     oval(45,40,7,7,'#a35a2b')+oval(45,40,4,4,'#ffdb59'));
 }
 function ribbon(s){
   const u=unit(s),w=s.left*u;
   const rulerSvg=svg('0 0 1000 80',`<rect x="3" width="994" y="1" height="76" rx="12" fill="#ffe293" stroke="#b47635" stroke-width="3"/>`+
     many(s.left+1,i=>line(`M${20+u*i} 3v22`,'#845331',2.8)+label(20+u*i,56,i,20)+
       (i===s.left?'':line(`M${20+u*(i+.5)} 3v10`,'#b87938',2))));
   const roll=`<div class="sv-roll" style="width:${w}px"></div>`;
   const scissor=`<span id="sv-scissors" style="left:${20+u*s.mark}px">${scissors()}<b>${s.mark}</b></span>`;
   return `<div id="sv-ribbon" data-grab="ribbon" role="slider" aria-label="彩带厘米数" aria-valuemin="0" aria-valuemax="${s.left}" aria-valuenow="${s.mark}" tabindex="0">
     ${roll}<div class="sv-scale">${rulerSvg}</div>${scissor}</div>`;
 }
 function bow(){
   return svg('0 0 90 60',`<path d="M43 23L18 9Q1 4 4 23L6 40Q8 54 26 43L46 33L67 45Q85 53 85 37L87 18Q88 1 70 9Z" fill="#ef5a5f" stroke="#922f32" stroke-width="4"/>`+
     line('M20 22L43 29 70 22','#ffbd9b',5)+oval(45,28,12,13,'#bd4627')+oval(45,27,10,10,'#ffda5b'));
 }
 function autumn(s){
   const cutting=s.phase==='cut',extra=s.phase==='extra',u=unit(s);
   const cats=many(s.cats+(extra?1:0),i=>`<div class="sv-guest ${i<s.given?'is-petted':''}">${i?catArt('',['ginger','milk','snow','mocha','peach'][i]):companion()}
     ${i<s.given?`<i>${bow()}</i>`:`<b>${i===s.cats?'新伙伴':s.each+' 厘米'}</b>`}</div>`);
   const strip=(n,who)=>`<div class="sv-compare"><b>${who} ${n} 厘米</b><div class="sv-strip" style="width:${n*u*.75}px"></div></div>`;
   const graphic=s.phase==='total'?`<div class="sv-example">${many(s.cats,()=>`<div><div class="sv-strip"></div><b>${s.each} 厘米</b></div>`)}</div>`:
     s.phase==='stock'?strip(s.total,'需要')+strip(s.stock,'整卷'):
     cutting&&!s.ready?ribbon(s):strip(s.left,'剩下');
   return [panel(`<div class="sv-guests">${cats}</div>${graphic}`,'sv-ribbons '+(cutting?'is-cut':'')),
     cutting?btn('minus','−','white sv-dir','aria-label="剪刀往左移"')+`<span id="sv-mark" class="sv-note">${s.mark} 厘米</span>`+
     btn('plus','＋','white sv-dir','aria-label="剪刀往右移"')+check('剪一刀'):`<span></span>`];
 }
 function view(s){
   const [board,controls]=({sort,tour,length,body,autumn})[s.id](s);
   let bar=controls;
   if(s.ready)bar=btn('next','下一步'+icon('arrow'),'go');
   else if(s.options&&!['choose','tool'].includes(s.phase)&&(!['red','blue'].includes(s.phase)||L.measured(s))){
     const suffix=s.phase==='count'?' 个':['red','blue','total'].includes(s.phase)?' 厘米':'';
     bar=s.options.map((value,i)=>btn('pick-'+i,value+suffix)).join('');
   }
   return board+`<footer class="sv-bar">${bar}</footer>`;
 }
 return {prompt,bg,view,fruit,ruler,unit};
})();

function openSurvey(id){
 const L=surveyLab,A=surveyArt,s=L.create(id);
 if(!s)return false;
 const voice='sv'+id[0].toUpperCase()+id.slice(1),events=new AbortController(),opt={signal:events.signal};
 let closed=false,held=null,dragged=false;
 function active(){
   return !closed&&!document.hidden&&(typeof systemActive==='undefined'||systemActive)&&(typeof sheet==='undefined'||sheet.hidden);
 }
 function close(){
   if(closed)return;
   closed=true;held=null;events.abort();
   if(globalThis.surveyAction===action)globalThis.surveyAction=null;
   if(globalThis.finishIsland===close)globalThis.finishIsland=null;
 }
 swap('survey',`<section id="sv-lab">
   <div class="sv-bg">${A.bg()}</div>${back('bk-return','回到手册')}
   <header class="sv-top"><h1>${L.titles[id]}</h1><div id="sv-meter"></div></header>
   ${button('survey-help',companion(),'sv-friend','id="sv-friend" aria-label="请小猫再讲一次"')}
   <div class="sv-talk"><h2 id="sv-task"></h2><p role="status" id="sv-say"></p></div>
   <div id="sv-work"></div><div id="sv-ghost" hidden></div></section>`);
 const root=$('sv-lab'),area=$('sv-work'),ghost=$('sv-ghost');
 function notice(){
   const [task,hint]=A.prompt(s);
   $('sv-task').textContent=task;
   $('sv-say').textContent=s.message||hint;
   $('sv-say').className=s.ready?'good':s.flash?'retry':'';
   $('sv-friend').classList.toggle('is-petted',s.ready);
   $('sv-friend').classList.toggle('catch-miss',!!s.flash);
 }
 function paint(){
   const focus=document.activeElement?.dataset?.act;
   area.innerHTML=A.view(s);
   area.classList.toggle('finished',s.ready);
   if(s.flash){
     const [type,index]=s.flash.split('-');
     const selector=index?`[data-${type}="${index}"]`:({panel:'.sv-board',compass:'.sv-dial',scissors:'#sv-scissors'})[type];
     area.querySelector(selector)?.classList.add('sv-flash');
   }
   if(focus?.startsWith('survey-'))area.querySelector(s.ready?'[data-act="survey-next"]':`[data-act="${focus}"]`)?.focus({preventScroll:true});
   $('sv-meter').innerHTML=many(s.plan.length,i=>`<b class="${i<s.index||i===s.index&&s.ready?'passed':i===s.index?'here':''}">${i<s.index||i===s.index&&s.ready?'✓':i+1}</b>`);
   notice();
 }
 function handle(result){
   if(!result)return;
   if(result==='done'){
     close();
     globalThis.finishQuest(id,L.stars(s));return;
   }
   if(result==='miss'||result==='hint'){
     sound.play('hint');if(result==='miss')talk('svRetry');
   }else if(result==='right'){
     sound.play('bloom');talk('svNext');burst(608,263,20,110);
   }else sound.play(result==='next'?'tap':'drop',s.index+1);
   paint();
 }
 // 在画好新状态后补一小段位移动画。快速连点、切换关卡不需要等待动画。
 function play(cmd){
   const motion=typeof reduce!=='undefined'&&!reduce;
   const drop=motion&&/^put-[0-3]$/.test(cmd)&&!dragged;
   const walk=motion&&id==='tour'&&['return','plan'].includes(s.phase)&&cmd!=='next';
   const origin=drop?'[data-fruit="'+s.selected+'"]':walk?'.sv-walker':'';
   const from=origin&&area.querySelector(origin)?.getBoundingClientRect();
   const result=L.step(s,cmd);
   handle(result);
   if(!from||!['right','move'].includes(result))return;
   const target=area.querySelector(drop?'[data-bin="'+cmd.slice(4)+'"] .sv-fruit:last-child':'.sv-walker');
   if(!target?.animate)return;
   const to=target.getBoundingClientRect(),scale=root.getBoundingClientRect().width/1200;
   const dx=(from.left-to.left+(from.width-to.width)/2)/scale;
   const dy=(from.top-to.top+(from.height-to.height)/2)/scale;
   if(Math.hypot(dx,dy)<10)return;
   if(drop)target.style.position='relative';
   target.animate([
     {transform:'translate('+dx+'px,'+dy+'px) scale('+(drop?1.5:1)+')'},
     {transform:'translate('+dx*.43+'px,'+(dy*.43-(drop?48:20))+'px) rotate('+(dx>0?-9:9)+'deg)'},
     {transform:'none'}
   ],{duration:drop?300:220,easing:'ease-out'});
 }
 function action(name){
   if(closed||typeof name!=='string')return false;
   if(name==='escape'||name==='bk-return'){close();globalThis.openBook(id);return true}
   if(!name.startsWith('survey-'))return false;
   if(active()&&!held){
     if(name==='survey-help')guide(voice);
     else play(name.slice(7));
   }
   return true;
 }
 function keyboard(e){
   if(!active()||held||e.metaKey||e.ctrlKey||e.altKey)return;
   const key=e.key,dir=['ArrowUp','ArrowRight','ArrowDown','ArrowLeft'].indexOf(key);
   const n=/^[1-9]$/.test(key)?Number(key)-1:-1;
   let cmd='';
   if(['Enter',' '].includes(key)){
     if(e.target?.closest?.('button'))return;
     cmd=s.ready?'next':'check';
   }else if(!s.ready){
     if(n>=0){
       if(['red','blue'].includes(s.phase)&&!L.measured(s))cmd='measure-'+n;
       else if(s.options)cmd='pick-'+n;
       else if(s.phase==='chart')cmd=(e.shiftKey?'erase-':'stamp-')+n;
       else if(s.phase==='cut')cmd='mark-'+(n+1);
       else if(s.phase==='compass')cmd=n?'cw':'ccw';
       else if(['plan','return'].includes(s.phase))cmd='dir-'+n;
       else if(s.phase==='guess')cmd='guess-'+n;
       else if(s.phase==='span')cmd='lay-'+n;
       else if(['kind','size'].includes(s.phase))cmd='put-'+n;
     }
     if(dir!==-1){
       if(['plan','return'].includes(s.phase))cmd='dir-'+((dir-s.north+4)%4);
       else if(dir%2&&s.phase==='compass')cmd=dir===1?'cw':'ccw';
       else if(dir%2&&s.phase==='cut')cmd=dir===1?'plus':'minus';
     }
     if(key==='Backspace'&&s.phase==='plan')cmd='undo';
   }
   if(!cmd)return;
   e.preventDefault();
   if(!e.repeat||s.phase==='cut'&&dir!==-1)action('survey-'+cmd);
 }
 function slide(e){
   const tape=$('sv-ribbon'),r=tape.getBoundingClientRect();
   const pos=Math.round(((e.clientX-r.left)*1000/r.width-20)/A.unit(s));
   const old=s.mark;
   L.step(s,'mark-'+Math.max(0,pos));
   if(old!==s.mark){
     const cut=$('sv-scissors');
     cut.style.left=(20+A.unit(s)*s.mark)+'px';
     cut.querySelector('b').textContent=s.mark;
     $('sv-mark').textContent=s.mark+' 厘米';
     tape.setAttribute('aria-valuenow',s.mark);
     sound.play('drop',s.mark%6+1);
     notice();
   }
 }
 function move(e){
   if(!held||e.pointerId!==held.id||!active())return;
   if(held.type==='ribbon'){slide(e);return}
   if(!dragged&&Math.hypot(e.clientX-held.x,e.clientY-held.y)<6)return;
   dragged=true;
   const rect=root.getBoundingClientRect();
   const x=(e.clientX-rect.left)*1200/rect.width,y=(e.clientY-rect.top)*750/rect.height;
   ghost.hidden=false;ghost.style.transform=`translate(${x}px,${y}px) translate(-50%,-50%)`;
 }
 function down(e){
   if(held||!active()||e.button!==0||e.isPrimary===false)return;
   dragged=false;
   if(s.ready)return;
   const el=e.target.closest('[data-grab],[data-fruit]');
   if(!el)return;
   const type=el.dataset.grab||'fruit',i=Number(el.dataset.fruit);
   held={type,i,id:e.pointerId,x:e.clientX,y:e.clientY};
   el.setPointerCapture(e.pointerId);
   if(type==='ribbon'){e.preventDefault();slide(e)}
   else{
     ghost.className='sv-ghost-'+type;
     ghost.innerHTML=type==='fruit'?A.fruit(s.items[i]):A.ruler((s.longest+1)*20,s.longest+1,true);
   }
 }
 function up(e){
   if(!held||held.id!==e.pointerId)return;
   const {type,i}=held;
   if(e.type==='pointerup')move(e);
   held=null;ghost.hidden=true;
   if(!active()||e.type!=='pointerup'||!dragged)return;
   const el=document.elementFromPoint(e.clientX,e.clientY);
   if(type==='fruit'){
     const bin=el?.closest('[data-bin]');
     if(bin){L.step(s,'fruit-'+i);action('survey-put-'+bin.dataset.bin)}
   }else if(type==='rule'){
     const edge=el?.closest('[data-edge]');
     if(edge)action('survey-measure-'+edge.dataset.edge);
   }
 }
 globalThis.finishIsland=close;globalThis.surveyAction=action;
 root.addEventListener('pointerdown',down,opt);
 root.addEventListener('pointermove',move,opt);
 for(const event of ['pointerup','pointercancel','lostpointercapture'])root.addEventListener(event,up,opt);
 root.addEventListener('click',e=>{
   if(dragged&&e.detail){e.preventDefault();e.stopPropagation();dragged=false}
 },{capture:true,signal:events.signal});
 document.addEventListener('visibilitychange',()=>{held=null;ghost.hidden=true},opt);
 addEventListener('keydown',keyboard,opt);
 paint();guide(voice);
 return true;
}
