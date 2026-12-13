// 特写钟面和实物分组共享三轮闯关流程。只在孩子主动提交时判题。
const clockbayLessons=(()=>{
 const names=['花钟报时','分秒接力','小猫的一天','果篮有几倍','几倍花园','找回一份'];
 const mod=(n,m)=>((n%m)+m)%m;
 const hour=n=>Math.floor(mod(n,720)/60)||12;
 const read=n=>hour(n)+' 时'+(mod(n,60)?' '+mod(n,60)+' 分':'');
 const digital=n=>hour(n)+':'+String(mod(n,60)).padStart(2,'0');
 function plan(level,round,seed){
   const choose=values=>values[mod(seed+round,values.length)];
   const h=choose([7,8,9,10,11]);
   if(level===0){
     const m=choose([[10,15,20,25,30],[33,48,37,54,42],[8,16,27,9,13]][round]);
     const target=60*h+m,start=round===2?60*h-12:60*h;
     return {kind:'set',start,target,caption:['去看荷花','去摘莲蓬','去坐小船'][round],
       task:'请把花钟拨到',goal:read(target),
       hint:round===2?'先让长针经过 12，短针会跟着前进。':'长针每走一大格是 5 分，每走一小格是 1 分。',
       why:read(target)+'，长针指向第 '+m+' 个小格。'};
   }
   if(level===1){
     const second=round!==2,goal=round===0?choose([2,3,4,5,6,7,8,9,10]):12;
     return {kind:'measure',second,start:h*60+(second?35:0),target:goal*5,answer:goal*5,
       caption:['秒针起跑','一分钟拍爪','一小时接力'][round],
       task:['红色秒针从 12 走到 '+goal+'，经过几秒？','试试一分钟能拍几下爪！秒针走一圈，经过几秒？','分针走一圈，时针走一大格。经过几分？'][round],
       goal:round===1?'1 分 ＝':round===2?'1 时 ＝':'经过',unit:second?'秒':'分',
       hint:round===0?'先数几个大格，每个大格有 5 小格。':'转满一圈，有 12 个大格。每大格有 5 小格。',
       why:[goal+' 个大格，每格 5 秒，共 '+goal*5+' 秒。','秒针走一圈是 60 秒，也就是 1 分。','分针走一圈是 60 分，也就是 1 时。'][round]};
   }
   if(level===2){
     if(round===2){
       const events=[
         ['上午','起床',6*60+choose([15,30,40]),'sun'],
         ['上午',seed%2?'看书':'赏花',9*60+choose([5,25,50]),seed%2?'book':'lotus'],
         ['下午',seed%2?'赏花':'看书',14*60+choose([10,20,45]),seed%2?'lotus':'book'],
         ['晚上','睡觉',20*60+choose([15,30,50]),'moon']
       ];
       const order=choose([[2,0,3,1],[1,3,2,0],[3,0,1,2],[3,2,0,1],[1,0,3,2]]);
       return {kind:'book',events,order,hint:'看看短针和长针，注意上午、下午的先后。',
         why:events.map(event=>event[1]).join('、')+'，时间小书排好啦！'};
     }
     const start=h*60+choose([35,40,45,50]),span=choose([30,35,25,40]),end=start+span;
     if(!round)return {kind:'journey',start,target:end,caption:'坐船去小岛',task:'小船什么时候到？',
       goal:'行驶 '+span+' 分',hint:'让长针从出发时刻往前走，先走到 12，再接着数。',
       why:read(start)+' 再过 '+span+' 分，是 '+read(end)+'。'};
     return {kind:'journey',start,target:end,caption:'湖畔读书会',task:'把钟拨到结束，再算读了几分。',
       goal:'读了',unit:'分',answer:span,hint:'先数开始到整时有几分，再加整时到结束的分钟数。',
       why:'到 '+hour(end)+' 时有 '+(60-start%60)+' 分，再加 '+end%60+' 分，共 '+span+' 分。'};
   }
   const [one,multiple]=choose([
      [[2,3],[3,2],[2,4],[3,3],[4,2]],
      [[3,4],[2,5],[4,3],[2,6],[3,3]],
      [[4,3],[3,4],[2,6],[6,2],[5,2]]
   ][round]);
   const total=one*multiple;
   if(level===3)return {kind:'cut',one,multiple,total,answer:multiple,
     task:'照着青果的个数分红果。红果是青果的几倍？',
     goal:'红果是青果的',unit:'倍',hint:'把 '+one+' 个青果看成 1 份。每数够 '+one+' 个红果，就在空隙处系条丝带。',
     why:total+' ÷ '+one+' ＝ '+multiple+'，红果里有 '+multiple+' 个 '+one+'。'};
   const grow=level===4;
   const small=grow?'黄花':'小猫',big=grow?'粉花':'小熊',unit=grow?'朵':'块';
   const op=round===1?'＋':'−',extra=round===1?total+one:total-one;
   return {kind:grow?'plant':'share',one,multiple,total,answer:grow?total:one,unit,
     task:grow?'黄花有 '+one+' 朵，粉花是黄花的 '+multiple+' 倍。种出粉花吧！':
       '小熊有 '+total+' 块饼干，是小猫的 '+multiple+' 倍。分一分，找出小猫的一份。',
     goal:grow?'粉花有':'小猫有',
     hint:grow?'一份粉花要和黄花一样多，再种够 '+multiple+' 份。':
       '小熊有 '+multiple+' 份。先摆好 '+multiple+' 个篮子，轮流发，直到分完。',
     why:grow?one+' × '+multiple+' ＝ '+total+'，粉花有 '+total+' 朵。':
       total+' ÷ '+multiple+' ＝ '+one+'，一份有 '+one+' 块。',
     next:round?{answer:extra,unit,goal:round===1?'一共有':'多了',
       task:round===1?small+'和'+big+'一共有多少'+unit+'？':big+'比'+small+'多多少'+unit+'？',
       hint:round===1?'把两种数量合在一起。':'从多的数量里去掉和少的一样多的部分。',
       why:total+' '+op+' '+one+' ＝ '+extra+'，'+(round===1?'一共':'多了')+extra+' '+unit+'。'}:null};
 }
 function fresh(q){
   return {position:q.kind==='measure'?0:q.start||0,answer:'',cuts:[],order:[],size:1,rows:0,part:0,taps:0};
 }
 function turn(q,m,delta){
   if(q.kind==='measure')m.position=Math.max(0,Math.min(60,m.position+delta));
   else m.position=mod(m.position+delta,720);
 }
 function tickAt(x,y){
   return mod(Math.round(Math.atan2(x,-y)*30/Math.PI),60);
 }
 function sweep(old,next){
   return mod(next-old+30,60)-30;
 }
 function parts(q,m){
   const limits=[0,...m.cuts,q.total];
   return limits.slice(1).map((end,i)=>end-limits[i]);
 }
 function judge(q,m){
   if(!m.part){
     if(q.kind==='book'){
       if(m.order.length<4)return '还有空页，把四张小卡都放进书里。';
       return m.order.every((k,i)=>k===i)?'':'时间先后有些乱。试着从早到晚再排一次。';
     }
     if(q.kind==='cut'&&parts(q,m).some(n=>n!==q.one))return '看看红果，每份都和青果一样多吗？';
     if(q.kind==='plant'){
       if(m.size!==q.one)return '先调一调每份的朵数，要和黄花一样多。';
       if(m.rows!==q.multiple)return '每份种对啦！再数数有几份粉花。';
     }
     if(q.kind==='share'){
       if(m.size!==q.multiple)return '要分成几份？再看看小熊有小猫的几倍。';
       if(m.size*m.rows!==q.total)return '还没分完，继续给每个篮子发一块吧！';
     }
     if(q.kind==='measure'&&m.position!==q.target)return q.target===60?'还没走完一圈，继续走到 12。':'先把红针拨到约好的数字。';
     if(q.kind==='set'||q.kind==='journey'){
       if(hour(m.position)!==hour(q.target))return '看看绿色短针，到了想要的小时吗？';
       if(m.position%60!==q.target%60)return '小时对了，再看看橙色长针差几个小格。';
     }
   }
   const target=m.part?q.next:q;
   if(target.answer===undefined)return '';
   if(!m.answer)return '还差最后一步，按数字填一填。';
   if(Number(m.answer)!==target.answer)return m.part?target.hint:'再数一遍，试试换个数。';
   return '';
 }
 function adjust(q,m,n){
   if(m.part)return;
   const next=Math.min(6,Math.max(1,m.size+n));
   if(next!==m.size&&q.kind==='share')m.rows=0;
   m.size=next;
 }
 function distribute(q,m){
   if(m.part)return false;
   if(q.kind==='share'){
     if((m.rows+1)*m.size>q.total||m.rows>=6)return false;
   }else if(m.rows>=6)return false;
   m.rows++;return true;
 }
 return {names,plan,fresh,turn,tickAt,sweep,judge,parts,adjust,distribute,read,digital,mod};
})();

const clockbayArt=(()=>{
 const C=clockbayLessons;
 const btn=(op,title,style='white',extra='')=>button('clockbay-'+op,title,style,extra);
 const shape=(id)=>svg('-34 -34 68 68',put('cb-'+id,0,0));
 function backdrop(times){
   const rim='#884437',paper='#fff3bb';
   const apple=(red)=>`
    ${line('M-2 -12Q-5 -22 5 -28',rim,4)}
    <path d="M0 -20Q-7 -34 -23 -26Q-22 -11 0 -20Z" fill="#67c86a" stroke="#3a835e" stroke-width="2.4"/>
    <path d="M0 -12C-27 -30 -35 0 -19 21Q-11 31 0 26Q13 32 22 17C36 -11 17 -25 0 -12Z"
      fill="${red?'#ff6b65':'#8ad94c'}" stroke="${red?'#ad4144':'#4e8843'}" stroke-width="3"/>
    ${line('M-16 -5Q-20 0 -18 6','#fff6c6',4)}
    ${line('M6 20Q15 17 17 9',red?'#dd4845':'#66b647',4)}`;
   const flower=(pink)=>`
    ${line('M0 6V28','#2e875b',5)}
    ${path('M0 24Q-16 -1 -23 13Q-23 27 0 24Q20 28 22 10Q10 8 0 24','#5abd62')}
    <g transform="translate(0 -7)">
    ${many(6,i=>`<ellipse transform="rotate(${60*i})" cy="-13" rx="9.3" ry="12.6" fill="${pink?'#ff91b5':'#ffda4e'}" stroke="${pink?'#cc4d78':'#d1822c'}" stroke-width="2.5"/>`)}
    ${oval(0,0,10,10,pink?'#ffdc66':'#bb652a')}${oval(-3,-4,3,2,cream)}</g>`;
   const bushes=many(14,i=>oval(i*99-38,529+32*Math.cos(i),112,95+i%3*19,i%2?'#6dbd74':'#81cc71'));
   return '<div class="cb-scenery">'+svg('0 0 1200 750',`<defs>
    <g id="cb-red">${apple(true)}</g><g id="cb-green">${apple(false)}</g>
    <g id="cb-pink">${flower(true)}</g><g id="cb-yellow">${flower(false)}</g>
    <g id="cb-biscuit">
      <circle cy="1" r="26" fill="#ec9952" stroke="${rim}" stroke-width="3"/>
      ${oval(0,-2,23,22,'#ffd479')}${oval(0,5,9,7,'#b76834')}
      ${many(4,i=>oval((i-1.5)*6.6,Math.abs(i-1.5)*3-12,3,4,'#b76834'))}
      ${many(12,i=>oval(20*Math.sin(i*Math.PI/6),19*Math.cos(i*Math.PI/6)-1,1.47,1.47,'#db8836'))}
    </g>
    <g id="cb-sun">${many(10,i=>`<path d="M0 -30V-24" stroke="#f49337" stroke-width="4" stroke-linecap="round" transform="rotate(${i*36})"/>`)}
    ${oval(0,0,19,19,'#ffcd43')}${oval(-6,-5,4,4,cream)}</g>
    <g id="cb-moon">${path('M1 -28A29 29 0 1 0 28 3Q-2 15 1 -28','#ffc441')}${put('spark',15,-12,.76)}</g>
    <g id="cb-lotus">${put('lotus',0,16,.67)}</g><g id="cb-book">${put('book',-25,-24,1.04)}</g>
    <g id="cb-bow">
      <path d="M0 0Q-36 -31 -24 8Q-19 18 0 4Q31 23 25 -8Q23 -23 0 0Z" fill="#ff6a8a" stroke="#ae425f" stroke-width="3"/>
      ${oval(0,2,8,8,'#ffce70')}
    </g>
    </defs>
    ${oval(980,114,78,78,'#fff8b7')}${put('cloud',985,152,.93)}${put('cloud',87,142,.8)}
    ${put('cloud',690,83,.67)}${put('cloud',331,107,.86)}
    ${path('M0 298Q122 157 262 245T559 236T855 247Q1105 132 1200 237V630H0Z','#9ee0bf')}
    ${path('M0 333Q190 212 485 324T879 319Q1050 252 1200 322V720H0Z','#74cdb6')}
    ${bushes}
    ${path('M0 528Q245 469 610 537T1200 526V750H0Z',times?'#b8e67d':'#71d9dd')}
    ${many(48,i=>oval(i*121%1200,571+i*67%190,7+i*13%19,3+i%3,times?'#d4f599':'#a5efee'))}
    ${[-1,1].map(d=>`<g transform="translate(${d===1?0:1200} 0) scale(${d} 1)">
     ${put('tree',2,364,1.67)}${put('twig',43,618,1.87)}
     ${times?put('cb-red',17,294,.75):put('lotus',17,572,1.16)}
     ${many(7,j=>put('blossom',32+j*23,741-19*Math.cos(j*1.4),1.15-.08*j))}
    </g>`).join('')}
    ${many(13,i=>put('spark',149+i*87,119+16*Math.sin(i*2.74),.54+.28*Math.cos(i)))}
   `)+'</div>';
 }
 const cream='#fffbdf';
 function layout(level){
   return `<div id="clockbay" class="${level>=3?'cb-times':'cb-time'}">
    ${backdrop(level>=3)}${back('clockbay-back','回单元地图')}
    ${btn('reset','↺ 重来','white cb-reset')}
    <header class="cb-title"><b>${C.names[level]}</b><div id="cb-progress" aria-label="闯关进度"></div></header>
    <div id="cb-board"></div>
    <footer class="cb-foot">
      ${btn('hint','提示','white cb-help')}
      <p id="cb-feedback" role="status"></p>
      ${btn('check','试一试','go cb-check','id="cb-check"')}
    </footer>
   </div>`;
 }
 function face(value,large=false){
   const nums=many(12,i=>{
     const n=i+1,a=n*Math.PI/6;
     return `<text x="${136*Math.sin(a)}" y="${-136*Math.cos(a)+13}" text-anchor="middle" font-weight="900" font-size="${large?36:41}" fill="#714033">${n}</text>`;
   });
   const ticks=many(60,i=>`<g transform="rotate(${i*6})">${line('M0 -182V'+(i%5?-176:-164),i%5?'#ceab84':'#874c3b',i%5?3:6)}</g>`);
   const needle=(key,long,color,angle)=>`<g ${large?'id="cb-'+key+'"':''} transform="rotate(${angle})">
    ${line('M0 13V-'+(long-10),'#784032',large?key==='hour'?21:15:23)}
    ${line('M0 13V-'+(long-10),color,large?key==='hour'?14:9:16)}
    <path d="M-14 -${long-17}L0 -${long+1}L14 -${long-17}Z" fill="${color}" stroke="#784032" stroke-width="3" stroke-linejoin="round"/>
   </g>`;
   return `
    ${oval(0,7,210,210,'#955039')}${oval(0,0,206,206,'#f9aa41')}${oval(0,-3,197,197,'#ffda6e')}
    ${oval(0,0,189,189,'#fcf7df')}${oval(0,5,183,181,'#fffef4')}
    ${large?'<circle id="cb-arc" r="174" fill="none" stroke="#8ee6cc" stroke-width="23" pathLength="60" stroke-dasharray="0 60" transform="rotate(-90)"/>':''}
    ${ticks}${nums}${put('blossom',0,-69,1.1)}
    ${needle('hour',100,'#129f89',value*.5)}
    ${needle('minute',165,'#ff992c',value*6)}
    ${large?'<g id="cb-second" visibility="hidden"><path d="M0 35V-177" stroke="#e33555" stroke-width="5" stroke-linecap="round"/><circle cy="-166" r="9" fill="#f74b6d" stroke="#b42045" stroke-width="3"/></g>':''}
    ${oval(0,0,17,17,'#7c4234')}${oval(0,0,12,12,'#ffc445')}${oval(-4,-5,4,4,cream)}
   `;
 }
 function clock(q){
   const petals=many(12,i=>`<g transform="rotate(${30*i})"><ellipse cy="-197" rx="48" ry="41" fill="${i%2?'#ff99a6':'#ff7f87'}" stroke="#b44754" stroke-width="4"/>${oval(-9,-223,15,5,'#ffd7bd')}</g>`);
   const steps=q.kind==='measure'?[-5,-1,1,5]:[-60,-5,-1,1,5,60];
   const unit=q.second?'秒':'分';
   const controls=steps.map(n=>btn('move-'+(n>0?'p':'m')+Math.abs(n),
     (n>0?'＋':'−')+(Math.abs(n)===60?'1时':Math.abs(n)+unit),'cb-turn '+(n>0?'ahead':''))).join('');
   return `<div class="cb-watch">
     <div id="cb-dial" tabindex="0" role="slider" aria-label="拨动${q.second?'秒':'分'}针，方向键调一小格，上下键调五格"
      aria-valuemin="0" aria-valuemax="${q.kind==='measure'?60:719}">
       ${svg('-245 -245 490 490',petals+face(q.start,true))}
     </div>
     <div class="cb-steps">${controls}</div>
    </div>`;
 }
 function keypad(q,m,locked){
   const task=m.part?q.next:q;
   if(task.answer===undefined)return '';
   const digits=many(10,i=>btn('digit-'+((i+1)%10),(i+1)%10,'cb-number',locked?'disabled':''));
   return `<div class="cb-input"><div class="cb-sum">${task.goal}<b id="cb-answer">${m.answer||'？'}</b>${task.unit}</div>
     <div class="cb-numbers">${digits}${btn('erase','⌫','cb-number cb-erase','aria-label="退一位"'+(locked?' disabled':''))}</div></div>`;
 }
 function top(title,task){
   return `<div class="cb-request"><span>${companion()}</span><div><b>${title}</b><h2>${task}</h2></div></div>`;
 }
 function timeBoard(q,m,locked){
   if(q.kind==='book'){
     const cards=q.order.map(j=>{
       const [when,name,t,art]=q.events[j],rank=m.order.indexOf(j)+1;
       return btn('event-'+j,`<b>${shape(art)}${when} · ${name}</b>${svg('-220 -220 440 440',face(t))}
         <span>${rank?'第 '+rank+' 页':'放进小书'}</span>`,'cb-card','aria-pressed="'+!!rank+'" aria-label="'+when+name+' '+C.read(t)+'"');
     }).join('');
     const route=many(4,i=>{
       const entry=q.events[m.order[i]];
       return '<span class="'+(entry?'picked':'')+'">'+(entry?entry[0]+' '+C.digital(entry[2])+' '+entry[1]:'第 '+(i+1)+' 页')+'</span>';
     });
     return top('时间小书','从早到晚点四张卡，再点一下可以取回。')+
       '<div class="cb-cards">'+cards+'</div><div class="cb-route">'+route+'</div>';
   }
   let detail='';
   if(q.kind==='set'){
     detail=`<div class="cb-target">${q.goal}</div>
      <p class="cb-legend"><i></i>短针看时　<i></i>长针看分</p>
      <div class="cb-value" id="cb-value"></div>`;
   }else if(q.kind==='journey'){
     detail=`<div class="cb-trip"><span>${q.answer?'开始':'出发'}<b>${C.digital(q.start)}</b></span>
       <i>➜</i><span>${q.answer?'结束':'行驶'}<b>${q.answer?C.digital(q.target):q.target-q.start+' 分'}</b></span></div>`;
     if(!q.answer)detail+='<div class="cb-value" id="cb-value"></div>';
   }else if(q.second&&q.target===60){
     detail=btn('clap',icon('paw')+'拍爪计时 · 1 分钟','cb-clap','id="cb-clap"');
   }else detail='<div class="cb-scale '+(q.second?'red':'')+'"><i></i>'+(q.second?'红色秒针':'橙色分针')+' · 每小格 1 '+q.unit+'</div>';
   return clock(q)+`<section class="cb-sheet">
     ${top(q.caption,q.task)}${detail}${keypad(q,m,locked)}
   </section>`;
 }
 function splitBoard(q,m){
   const fruit=Array.from({length:q.total},(_,i)=>{
     const odd=m.cuts.filter(c=>c<=i).length%2;
     const after=i+1,marked=m.cuts.includes(after);
     const knot=after===q.total?'':btn('cut-'+after,marked?shape('bow'):'＋',
       'cb-cut','aria-pressed="'+marked+'" aria-label="在第 '+after+' 个红果后系丝带"');
     return '<div class="cb-fruit '+(odd?'pink':'')+'">'+shape('red')+knot+'</div>';
   }).join('');
   return `<section class="cb-table cb-split">
     <div class="cb-sample"><strong>青果</strong><span>${many(q.one,()=>shape('green'))}</span><em>这是一份</em></div>
     <div class="cb-line"><strong>红果</strong><div class="cb-string">${fruit}</div></div>
    </section>`;
 }
 function groupsBoard(q,m){
   const grow=q.kind==='plant',left=q.total-m.rows*m.size;
   const base=grow?many(q.one,()=>shape('yellow')):many(left,()=>shape('biscuit'));
   const n=grow?m.rows:m.size,amount=grow?m.size:m.rows;
   const groups=many(n,i=>`<div class="cb-basket ${grow?'bed':'tray'}">
      <div>${many(amount,()=>shape(grow?'pink':'biscuit'))}</div>
      <b>第 ${i+1} 份</b></div>`);
   const disabled=m.part?'disabled':'';
   return `<section class="cb-table cb-groups">
     <div class="cb-model">
       <div class="cb-reference ${grow?'flowers':'biscuits'}"><strong>${grow?'黄花':'待分'}</strong>
         <span>${base||'分完啦！'}</span></div>
       <div class="cb-plots">${groups||'<em>先调好每份几朵，再种下第一份</em>'}</div>
     </div>
     <div class="cb-tools">
       <b>${grow?'每份种几朵？':'摆几个篮子？'}</b>
       <div class="cb-stepper">${btn('less','−','round',disabled||m.size===1?'disabled':'')}
        <span>${m.size}${grow?' 朵':' 个'}</span>${btn('more','＋','round',disabled||m.size===6?'disabled':'')}</div>
       <div class="cb-tend">${btn('takeback','撤回','white',disabled||!m.rows?'disabled':'')}
        ${btn('add',grow?'种一份':'各分一块','go',disabled)}</div>
     </div>
    </section>`;
 }
 function timesBoard(q,m,locked){
   const caption=m.part?q.why:q.kind==='cut'?'果园收获日':q.kind==='plant'?'种一片花海':'野餐时间';
   return top(caption,m.part?q.next.task:q.task)+(q.kind==='cut'?splitBoard(q,m):groupsBoard(q,m))+keypad(q,m,locked);
 }
 function dial(q,m){
   const measure=q.kind==='measure';
   const value=measure?q.start+(q.second?m.position/60:m.position):m.position;
   $('cb-hour').setAttribute('transform','rotate('+value*.5+')');
   $('cb-minute').setAttribute('transform','rotate('+value*6+')');
   if(q.second){
     $('cb-second').setAttribute('visibility','visible');
     $('cb-second').setAttribute('transform','rotate('+m.position*6+')');
   }
   const arc=$('cb-arc');
   const journey=q.kind==='journey'?C.mod(value-q.start,720):0;
   arc.setAttribute('stroke-dasharray',(measure?m.position:journey<=60?journey:0)+' 60');
   arc.setAttribute('transform','rotate('+(measure?-90:q.start*6-90)+')');
   const node=$('cb-dial');
   node.setAttribute('aria-valuenow',m.position);
   node.setAttribute('aria-valuetext',measure?m.position+q.unit:C.read(value));
   const shown=$('cb-value');
   if(shown)shown.textContent=(q.kind==='set'?'钟面':'到达')+'　'+C.digital(value);
 }
 return {layout,timeBoard,timesBoard,dial};
})();

let clockbaySession=null;
const clockbaySeeds=[];
function clockbayAction(action){
 if(!clockbaySession||mode!=='clockbay')return false;
 if(action!=='escape'&&!action.startsWith('clockbay-'))return false;
 clockbaySession(action==='escape'?'back':action.slice(9));
 return true;
}
function openClockbay(unit,stage){
 if(!['time','times'].includes(unit)||!Number.isInteger(stage)||stage<0||stage>2)return false;
 const C=clockbayLessons,art=clockbayArt,level=stage+(unit==='times'?3:0);
 let seed=Math.floor(Math.random()*60);
 // 同一小关紧接着重玩，第一道题也换个开头。
 const old=clockbaySeeds[level];
 if(old!==undefined){
   const before=JSON.stringify(C.plan(level,0,old));
   if(JSON.stringify(C.plan(level,0,seed))===before)seed=(seed+1)%60;
 }
 clockbaySeeds[level]=seed;
 swap('clockbay',art.layout(level));
 const root=$('clockbay'),board=$('cb-board'),feedback=$('cb-feedback'),check=$('cb-check');
 const events=new AbortController(),opt={signal:events.signal};
 let live=true,round=0,stars=0,solved=false,helped=false,attempt=false,q,m,drag;
 let timer=null,last=null,elapsed=0;
 const active=()=>live&&mode==='clockbay'&&!document.hidden&&
   (typeof systemActive==='undefined'||systemActive)&&(typeof sheet==='undefined'||sheet.hidden);
 function stopTimer(){
   if(timer!==null)cancelAnimationFrame(timer);
   timer=null;last=null;
 }
 function close(){
   if(!live)return;
   live=false;stopTimer();events.abort();drag=null;
   if(globalThis.finishIsland===close){globalThis.finishIsland=null;clockbaySession=null}
 }
 function say(text,tone=''){
   feedback.textContent=text;feedback.dataset.tone=tone;
 }
 function prompt(){
   if(m.part)return '第一步算对啦！再想一想第二步。';
   if(q.kind==='book')return '先点最早做的事，按顺序装订小书。';
   if(q.kind==='cut')return '点果子之间的 ＋ 系丝带，再填倍数。';
   if(q.kind==='plant')return '调好每份的花朵数，点「种一份」。';
   if(q.kind==='share')return '摆好篮子，点「各分一块」，分完再数。';
   if(q.kind==='measure'&&q.second&&q.target===60)return '点拍爪按钮体验一分钟，也可以直接拨针。';
   return '拖动'+(q.second?'红色秒针':'橙色分针')+'，或用钟下的按钮拨针。';
 }
 function progressBar(){
   $('cb-progress').innerHTML=many(3,i=>'<i class="'+(i<round||i===round&&solved?'done':i===round?'now':'')+'">'+
     (i<round||i===round&&solved?'✓':i+1)+'</i>');
 }
 function dialInput(){
   const node=$('cb-dial');
   const readTick=e=>{
     const rect=node.getBoundingClientRect();
     const x=(e.clientX-rect.left)/rect.width-.5,y=(e.clientY-rect.top)/rect.height-.5;
     if(Math.hypot(x,y)<.112)return null;
     return C.tickAt(x,y);
   };
   node.onpointerdown=e=>{
     if(!active()||solved||drag||e.button>0)return;
     const at=readTick(e);
     if(at===null)return;
     drag={id:e.pointerId,tick:at};node.setPointerCapture(e.pointerId);
     const before=m.position%60,delta=C.sweep(before,at);
     // 按在表盘远处可直接定位，沿着指针拖动则在经过 12 时进退一小时。
     let amount=delta;
     if(Math.abs(delta)>3){
       if((q.kind==='journey'||q.kind==='set'&&q.start%60)&&m.position===q.start)amount=C.mod(at-before,60);
       else if(q.kind==='set'&&q.start%60===0&&m.position===q.start)amount=at-before;
       else if(q.kind==='measure'&&at!==0)amount=at-m.position;
     }
     if(amount)moveHand(amount);
   };
   node.onpointermove=e=>{
     if(!active()||drag?.id!==e.pointerId||solved)return;
     const tick=readTick(e);
     if(tick===null||tick===drag.tick)return;
     moveHand(C.sweep(drag.tick,tick));drag.tick=tick;
   };
   node.onpointercancel=node.onpointerup=node.onlostpointercapture=e=>{
     if(e.pointerId===drag?.id)drag=null;
   };
 }
 function paint(){
   drag=null;
   const focus=document.activeElement?.dataset?.act;
   board.innerHTML=level<3?art.timeBoard(q,m,solved):art.timesBoard(q,m,solved);
   if(level<3&&q.kind!=='book'){
     art.dial(q,m);dialInput();
   }
   if(focus&&/^clockbay-[a-z0-9-]+$/.test(focus))board.querySelector('[data-act="'+focus+'"]')?.focus({preventScroll:true});
 }
 function load(reset=false){
   stopTimer();solved=attempt=false;drag=null;
   if(!reset){q=C.plan(level,round,seed);helped=false}
   m=C.fresh(q);
   root.classList.remove('cb-solved');
   board.inert=false;
   check.dataset.act='clockbay-check';
   check.textContent='试一试';
   progressBar();paint();say(prompt());
 }
 function moveHand(n){
   if(timer!==null){
     stopTimer();m.taps=0;
     $('cb-clap').innerHTML=icon('paw')+'重新计时';
   }
   const before=m.position;
   C.turn(q,m,n);art.dial(q,m);
   if(Math.floor(before/5)!==Math.floor(m.position/5))sound.play('tap');
   if(q.kind==='measure'&&m.position===60&&before!==60){
     sound.play('bloom');say('走完一圈啦！数一数，填上数字。');
   }
 }
 // 真正的一分钟体验完全可选。切后台停止计时，指针到点也不会自动交卷。
 function clap(){
   const node=$('cb-clap');
   if(timer===null){
     m.taps=0;m.position=0;elapsed=0;last=null;art.dial(q,m);
     say('每拍一下记一次，试试一分钟能拍几次！');
     const run=ms=>{
       if(!live||timer===null)return;
       if(active()){
         if(last!==null)elapsed+=Math.max(0,ms-last);
         last=ms;
         const seconds=Math.min(60,Math.floor(elapsed/1000));
         if(m.position!==seconds){m.position=seconds;art.dial(q,m)}
         if(seconds===60){
           timer=null;last=null;sound.play('bloom');
           node.textContent='再拍一分钟';
           say('一分钟到！你拍了 '+m.taps+' 次爪。试着填一填。','good');return;
         }
       }else last=null;
       timer=requestAnimationFrame(run);
     };
     timer=requestAnimationFrame(run);
   }
   m.taps++;node.innerHTML=icon('paw')+'拍爪 × '+m.taps;
   sound.play('drop',1+(m.taps-1)%6);
   if(m.taps%5===0)burst(882,328,5,49);
 }
 function submit(){
   if(solved)return;
   if(timer!==null){say('还没到一分钟，也可以自己拨动秒针。');return}
   const problem=C.judge(q,m);
   if(problem){
     helped=attempt=true;say(problem,'retry');sound.play('hint');return;
   }
   if(q.next&&!m.part){
     m.part=1;m.answer='';attempt=false;
     paint();say(prompt(),'good');sound.play('bloom');burst(845,284,13,89);
     return;
   }
   solved=true;stopTimer();drag=null;
   if(!helped)stars++;
   if(round===2){
     // 最后一次作答同步交给主线结算。不给返回键或后台计时留下漏存窗口。
     close();globalThis.finishLesson(unit,stage,Math.max(1,stars));return;
   }
   root.classList.add('cb-solved');board.inert=true;
   check.dataset.act='clockbay-next';check.textContent='下一题 ➜';
   progressBar();say(m.part?q.next.why:q.why,'good');
   sound.play('bloom');burst(598,291,21,116);
 }
 function action(op){
   if(!live)return;
   if(op==='back'){close();globalThis.openBook(unit);return}
   if(!active())return;
   if(solved){
     if(op==='next'){round++;load();sound.play('travel')}
     return;
   }
   if(op==='hint'){
     helped=true;say(m.part?q.next.hint:q.hint);sound.play('hint');return;
   }
   if(op==='reset'){load(true);sound.play('back');return}
   if(op==='check'){submit();return}
   const current=m.part?q.next:q;
   if(current.answer!==undefined&&(/^digit-\d$/.test(op)||op==='erase')){
     if(op==='erase')m.answer=m.answer.slice(0,-1);
     else{
       if(attempt||m.answer.length===2||m.answer==='0')m.answer='';
       m.answer+=op.slice(-1);
     }
     attempt=false;$('cb-answer').textContent=m.answer||'？';sound.play('tap');return;
   }
   if(level<3&&q.kind!=='book'){
     if(op==='clap'&&q.second&&q.target===60){clap();return}
     const step=/^move-([pm])(1|5|60)$/.exec(op);
     if(step&&!(q.kind==='measure'&&step[2]==='60'))moveHand((step[1]==='p'?1:-1)*Number(step[2]));
     return;
   }
   if(m.part)return;
   if(q.kind==='book'&&/^event-[0-3]$/.test(op)){
     const k=Number(op.slice(-1)),old=m.order.indexOf(k);
     if(old>=0)m.order.splice(old,1);else m.order.push(k);
     sound.play('drop',m.order.length+1);
   }else if(q.kind==='cut'&&/^cut-\d+$/.test(op)){
     const k=Number(op.slice(4)),old=m.cuts.indexOf(k);
     if(k<=0||k>=q.total)return;
     if(old>=0)m.cuts.splice(old,1);
     else{m.cuts.push(k);m.cuts.sort((a,b)=>a-b)}
     sound.play(old>=0?'back':'drop',Math.min(6,m.cuts.length+1));
   }else if(q.kind==='plant'||q.kind==='share'){
     if(op==='more'||op==='less'){C.adjust(q,m,op==='more'?1:-1);sound.play('tap')}
     else if(op==='takeback'&&m.rows){m.rows--;sound.play('back')}
     else if(op==='add'){
       if(!C.distribute(q,m)){
         say(q.kind==='plant'?'花园最多种 6 份。':'不够再分一轮啦，检查一下篮子数。');
         sound.play('hint');return;
       }
       sound.play('drop',m.rows);
       burst(q.kind==='plant'?112+Math.min(6,m.rows)*96:408,396,9,49);
     }else return;
   }else return;
   paint();say(prompt());
 }
 function key(e){
   if(!active()||e.repeat||e.ctrlKey||e.altKey||e.metaKey)return;
   const digits=/^[0-9]$/.test(e.key);
   const arrow={ArrowLeft:-1,ArrowRight:1,ArrowUp:5,ArrowDown:-5}[e.code];
   if(e.key==='Enter'&&!e.target?.closest?.('button'))action(solved?'next':'check');
   else if(solved)return;
   else if(digits)action('digit-'+e.key);
   else if(e.key==='Backspace')action('erase');
   else if(arrow&&level<3&&q.kind!=='book')moveHand(arrow);
   else if(arrow&&(q.kind==='plant'||q.kind==='share'))action(arrow>0?'more':'less');
   else return;
   e.preventDefault();
 }
 globalThis.finishIsland=close;clockbaySession=action;
 addEventListener('keydown',key,opt);
 document.addEventListener('visibilitychange',()=>{drag=null;last=null},opt);
 load();guide('clockbay'+level);return true;
}
