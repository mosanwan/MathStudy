// 小猫画室。只保留一本小书，数字、题型和画笔坐标都在本机验证。
const comicWorks=(()=>{
 const themes=[
   ['果园来信','摘','个','苹果','篮','装'],
   ['花店来信','采','朵','小花','瓶','插'],
   ['灯市来信','挂','盏','彩灯','串','挂']
 ];
 const colors=['#663c37','#e64056','#fc9823','#268e64','#3277d5','#9d53c8'];
 const width=720,height=384,maxMarks=48,maxPoints=96;
 const bounded=(v,max,min=0)=>Number.isInteger(v)&&v>=min&&v<=max;
 function validMark(mark){
   if(!Array.isArray(mark)||mark.length<4||mark.length>2+2*maxPoints||mark.length%2||
     !bounded(mark[0],colors.length-1)||!bounded(mark[1],2)||(mark[1]&&mark.length!==4))return false;
   for(let i=2;i<mark.length;i++)if(!bounded(mark[i],i%2?height:width))return false;
   return true;
 }
 function read(raw){
   if(raw?.v!==1||!bounded(raw.theme,2)||!bounded(raw.a,6,1)||!bounded(raw.b,6,1)||!bounded(raw.ask,2)){
     return {v:1,theme:0,a:3,b:4,ask:0,ink:[],published:false};
   }
   const ink=Array.isArray(raw.ink)?raw.ink.slice(0,maxMarks).filter(validMark).map(m=>m.slice()):[];
   return {v:1,theme:raw.theme,a:raw.a,b:raw.b,ask:raw.ask,ink,published:ink.length>0&&raw.published===true};
 }
 function story({theme,a,b,ask}){
   const [title,action,unit,object,group,pack]=themes[theme];
   const first='小猫先'+action+'了 '+a+' '+unit+object,second='后来又'+action+'了 '+b+' '+unit;
   const hi=Math.max(a,b),lo=Math.min(a,b);
   const [pages,answer,expr,hint]=[
     [[first,second,'一共'+action+'了几'+unit+object+'？'],a+b,a+' ＋ '+b,'把两次数到的放在一起。'],
     [[first,second,'两次相差几'+unit+object+'？'],hi-lo,hi+' － '+lo,'两个数比一比，大数减小数。'],
     [['每'+group+pack+' '+a+' '+unit+object,pack+'好后一共 '+b+' '+group,'一共有几'+unit+object+'？'],a*b,a+' × '+b,'每'+group+'一样多，想想有几个 '+a+'。']
   ][ask];
   return {title,unit,object,pages,answer,expr,hint};
 }
 function shuffle(seed){
   return {v:1,theme:seed%3,a:2+seed%5,b:2+Math.floor(seed/5)%5,ask:Math.floor(seed/3)%3,ink:[],published:false};
 }
 return {themes,colors,width,height,maxMarks,maxPoints,read,story,shuffle};
})();

const comicArt=(()=>{
 const C=comicWorks;
 const btn=(action,label,cls='cm-btn',attr='')=>button('comic-'+action,label,cls,attr);
 const pressed=b=>'aria-pressed="'+b+'"';
 const star='M0 -24L7 -9L24 -7L12 5L15 22L0 14L-15 22L-12 5L-24 -7L-7 -9Z';
 function stamp(kind,color){
   return kind===1?path(star,color):path('M-18 13Q-17 5 -4 -4Q0 -7 5 -4Q20 7 18 15Q16 22 5 18Q0 16 -5 18Q-17 23 -18 13',color)+
     [-17,-6,6,17].map((x,i)=>oval(x,i===0||i===3?-6:-16,5.2,7,color)).join('');
 }
 function stroke([color,kind,x,y,...pts]){
   const ink=C.colors[color];
   if(kind)return '<g transform="translate('+x+' '+y+')">'+stamp(kind,ink)+'</g>';
   return pts.length?line('M'+x+' '+y+'L'+pts.join(' '),ink,7):oval(x,y,3.5,3.5,ink);
 }
 function scenery(theme){
   const night=theme===2;
   const horizon=night?oval(482,72,43,43,'#fff3a0')+oval(499,60,36,36,'#5f619c')+
     many(16,i=>put('spark',17+(i*163)%588,18+(i*31)%140,.38+i%4*.11)):
     oval(485,61,48,48,'#fff7cc')+oval(485,61,36,36,'#ffdf84')+put('cloud',99,95,.8)+put('cloud',329,54,.53);
   return '<rect width="640" height="400" fill="'+['#a9e6ee','#ffd0bc','#5f619c'][theme]+'"/>'+horizon+
     path('M0 189Q168 51 341 191Q475 82 640 146V385H0Z',night?'#545184':'#94d8a3')+
     oval(340,351,507,160,night?'#47648b':'#ccea95')+
     (night?put('house',590,223,.57)+put('house',56,221,.56):
       put('tree',580,231,1.1)+put('tree',64,218,.86)+put('tree',-1,240,.98))+
     path('M0 266Q201 198 430 241Q568 225 640 211V385H0Z',night?'#859fc1':theme===1?'#ffcda1':'#ffdfa5')+
     put('twig',34,350,1.17,-13)+put('twig',608,313,.93,18)+
     (theme===1?'':put('blossom',55,343,.98)+put('blossom',581,321,.6));
 }
 function item(theme){
   if(theme===0)return line('M-2 -14Q0 -28 6 -31','#794730',5)+path('M0 -21Q-2 -38 -20 -32Q-18 -17 0 -21','#388957')+
     path('M0 -16C32 -29 31 19 11 23Q5 25 0 22Q-7 26 -14 22C-34 4 -25 -29 0 -16','#e3444a')+
     path('M-17 6C-25 -17 -7 -18 0 -12C18 -23 30 7 7 15Q-9 24 -17 6','#ff6660')+oval(-10,-5,5,7,'#fff1cd');
   if(theme===1)return many(6,i=>'<ellipse cy="-15" rx="10" ry="12" transform="rotate('+i*60+')" fill="#fa6998" stroke="#bb456e" stroke-width="2"/>')+
     oval(0,0,12,12,'#ffaf36')+oval(0,-2,10,9,'#ffe76c')+oval(-3,-5,3,3,'#fff');
   return line('M0 -28V28','#8e3837',6)+oval(0,0,23,21,'#d83f3e')+oval(0,-2,18,18,'#ff754a')+oval(0,-1,10,19,'#ffbd57')+
     line('M-11 -20H11M-11 20H11','#943737',6)+line('M-7 -21H8M-7 19H8','#ffdc69',3);
 }
 function container(theme,count){
   // 每一份按故事里的实际数量绘制，不能用固定的装饰数字干扰孩子计数。
   const holder=theme===0?path('M-29 1H29L21 29H-21Z','#c77e3e')+line('M-27 5H27M-22 15H21M-18 24H18','#ffce70',6):
     theme===1?path('M-13 0H13C8 10 23 17 16 29H-16C-23 17 -8 10 -13 0','#42a7b1')+line('M-12 3H12M-15 17H15','#b7efe1',5):
       line('M-29 -28H29V8H-29Z','#8a4438',3)+line('M0 9V25','#d9982c',4);
   return holder+many(count,i=>{
     const row=i>=3?1:0,len=Math.min(3,count-3*row);
     const x=(i%3-(len-1)/2)*18,y=(count>3&&!row)?-21:-5;
     return '<g transform="translate('+x+' '+y+') scale(.31)">'+item(theme)+'</g>';
   });
 }
 function frame(d,page,answer=false){
   const s=C.story(d),which=page===1,n=which?d.b:d.a,grouped=which&&d.ask===2;
   const cx=which?191:431,cy=202;
   let detail=oval(cx,cy,290/2,109,'#9f633b3b')+oval(cx,cy-8,145,109,'#fff9de');
   if(page<2){
     const prop=grouped?container(d.theme,d.a):item(d.theme);
     detail+=many(n,i=>{
       const row=i>=3?1:0,len=Math.min(3,n-3*row);
       const x=cx+(i%3-(len-1)/2)*82,y=cy-5+(n<=3?0:row?43:-43);
       return '<g transform="translate('+x+' '+y+') scale(1.22)">'+prop+'</g>';
     });
   }else{
     detail+=path('M315 121H546V270H315Z','#ffcd78')+line('M319 263L428 179L542 263','#c78643',4)+
       path('M314 119L431 207L547 119Z','#f8a864')+oval(431,194,57,57,'#e95156')+
       '<text x="431" y="224" font-size="83" text-anchor="middle" fill="#fffbd2">'+(answer?s.answer:'?')+'</text>'+
       put('spark',328,153,1.6)+put('spark',525,228,1.4);
   }
   return '<span class="cm-view">'+svg('0 0 620 350',scenery(d.theme)+detail)+
     '<span class="cm-kitty'+(which?' cm-right':'')+'">'+companion()+'</span></span>';
 }
 function board(d,draw=false){
   const scene='<g transform="scale(1.17 1.1)">'+scenery(d.theme)+'</g>'+
     '<rect x="102" y="27" width="561" height="312" rx="64" fill="#fff9df" opacity=".9"/>'+
     many(4,i=>'<g transform="translate('+(540+i*35)+' 339) rotate('+(18-i*7)+') scale(.63)">'+item(d.theme)+'</g>');
   return '<div class="cm-cover"'+(draw?' id="cm-draw" tabindex="0" aria-label="画封面，也可以按方向键和空格盖章"':'')+'>'+
     svg('0 0 720 384',scene)+'<span class="cm-cover-cat">'+companion()+'</span>'+
     '<svg class="cm-ink" viewBox="0 0 720 384" aria-hidden="true"><g id="cm-lines">'+d.ink.map(stroke).join('')+'</g>'+
     '<g id="cm-pen"></g></svg>'+(draw?'<i id="cm-cursor" hidden></i>':'')+'</div>';
 }
 function strip(d,order=[0,1,2],picks=null){
   const s=C.story(d);
   return '<div class="cm-strip">'+order.map(i=>{
     const selected=picks?picks.indexOf(i):i;
     const inside=frame(d,i)+'<span class="cm-caption">'+s.pages[i]+'</span><i class="cm-rank">'+
       (selected>=0?selected+1:'·')+'</i>';
     return picks?btn('pick-'+i,inside,'cm-frame',pressed(selected>=0)):'<div class="cm-frame">'+inside+'</div>';
   }).join('')+'</div>';
 }
 function sort(d,order,picks){
   return '<h2>先发生什么？依次点选三幅画</h2>'+strip(d,order,picks)+
    '<div class="cm-ribbon">'+many(3,i=>'<i class="'+(picks.length>i?'done':'')+'">'+(picks.length>i?'✓':i+1)+'</i>')+'</div>'+
    '<footer>'+btn('reset','重新排')+'<b id="cm-msg" role="status">再点一次，可以取消选择。</b>'+btn('check','排好啦','go')+'</footer>';
 }
 function quiz(d){
   return '<h2>'+C.story(d).title+'　·　请你解开信里的问题</h2>'+strip(d)+
     '<div class="cm-digits">'+many(10,i=>btn('digit-'+(i+1)%10,(i+1)%10))+
      btn('erase','⌫','cm-btn','aria-label="擦掉一个数"')+'</div>'+
     '<footer>'+btn('hint','小提示')+'<b id="cm-msg" role="status">写下答案，再点确认。</b>'+
     '<strong><output id="cm-input">？</output>'+C.story(d).unit+'</strong>'+btn('check','确认','go')+'</footer>';
 }
 function edit(d,chosen){
   function adjust(k){
     return '<div class="cm-count">'+btn(k+'-down','−','cm-btn','aria-label="减少第'+(k==='a'?'一':'二')+'幅数量"'+(d[k]===1?' disabled':''))+
       '<strong>'+d[k]+'</strong>'+btn(k+'-up','＋','cm-btn','aria-label="增加第'+(k==='a'?'一':'二')+'幅数量"'+(d[k]===6?' disabled':''))+'</div>';
   }
   return '<div class="cm-themes">'+C.themes.map(([t],i)=>btn('theme-'+i,svg('-40 -40 80 80',item(i))+t,'cm-btn',pressed(i===d.theme))).join('')+'</div>'+
     strip(d)+'<div class="cm-edits">'+adjust('a')+adjust('b')+'<div class="cm-ask">'+
     ['合计','相差','每份'].map((q,i)=>btn('ask-'+i,q,'cm-btn',pressed(chosen&&d.ask===i))).join('')+
     '</div></div><footer><b id="cm-msg" role="status">改一改画里的数量，再选一种提问。</b>'+btn('publish','收进小书','go')+'</footer>';
 }
 function paint(d,color,kind){
   return '<div class="cm-studio">'+board(d,true)+'<aside><h2>'+C.story(d).title+'</h2>'+
     '<p>给故事画封面</p><div class="cm-palette">'+C.colors.map((ink,i)=>btn('color-'+i,'','cm-crayon',
     'style="--crayon:'+ink+'" aria-label="'+['棕','红','橙','绿','蓝','紫'][i]+'色" '+pressed(color===i))).join('')+
     '</div><div class="cm-stamps">'+['画笔','星星','猫爪'].map((label,i)=>btn('tool-'+i,
       svg('-32 -32 64 64',i?stamp(i,C.colors[color]):line('M-15 20L16 -17',C.colors[color],14)+path('M-21 15L-10 24L-24 28Z','#9c674f'))+
       label,'cm-btn',pressed(kind===i))).join('')+'</div>'+btn('undo','撤回一笔','cm-btn','id="cm-undo"'+(!d.ink.length?' disabled':''))+
     '</aside></div><footer><b id="cm-msg" role="status">在画纸上画一画，也可以点一颗星星或猫爪。</b>'+btn('quiz','画好啦，来算算','go')+'</footer>';
 }
 function read(d,page,replay){
   const s=C.story(d),end=page===4;
   return '<div class="cm-book"><div class="cm-sheet">'+(page?frame(d,Math.min(2,page-1),end):board(d))+'</div>'+
     '<aside><small>我的连环画　'+(page+1)+' / 5</small><h2>'+s.title+'</h2>'+
     '<p>'+(page===0?'把平板递给家人，一起读一读。':end?s.expr+' ＝ '+s.answer+'（'+s.unit+'）':s.pages[page-1])+
     '</p><span>'+(page===0?'先说说，你画了什么？':page===1?'故事从哪里开始？':page===2?'后来发生了什么？':page===3?'先请家人猜一猜。':'讲一讲，你是怎么算的？')+
     '</span></aside></div><footer>'+btn('redraw','再画画')+'<b id="cm-msg" role="status">'+(replay?'作品已保存在这台设备上':'翻一页，讲一讲。')+'</b>'+
     btn('prev','上一页','cm-btn',page?'':'disabled')+
     (end?(replay?button('bk-return','回手册','go'):btn('finish','我讲完啦','go')):btn('next',page===3?'看答案':'下一页','go'))+'</footer>';
 }
 function layout(stage){
   return back('bk-return','回手册')+'<section id="cm-room"><header><small>小猫画室　'+(stage+1)+' / 3</small><h1>'+
     ['乱序的信','我来编故事','故事分享会'][stage]+'</h1></header><div id="cm-main"></div></section>';
 }
 return {layout,sort,quiz,edit,paint,read,stroke};
})();

let comicSession=null,comicSeed=-1;
function comicAction(a){
 if(!comicSession||mode!=='comic'||!a.startsWith('comic-'))return false;
 comicSession(a.slice(6));return true;
}
function openComic(stage){
 if(!Number.isInteger(stage)||stage<0||stage>2)return false;
 const C=comicWorks,A=comicArt;
 swap('comic',A.layout(stage));
 const events=new AbortController(),opt={signal:events.signal},root=$('cm-main');
 const active=()=>live&&mode==='comic'&&!document.hidden&&
   (typeof systemActive==='undefined'||systemActive)&&(typeof sheet==='undefined'||sheet.hidden);
 let live=true;
 if(stage===0){
   const next=Math.floor(Math.random()*225);
   comicSeed=next===comicSeed?(next+1)%225:next;
 }
 const d=stage===0?C.shuffle(comicSeed):C.read(progress.book?.comic);
 const order=[[1,0,2],[2,0,1],[1,2,0],[2,1,0],[0,2,1]][comicSeed%5];
 let state=['sort','edit',d.published?'read':'paint'][stage],picks=[],answer='',wrong=false;
 let changed=false,chosen=false,stars=3,page=0,replay=d.published;
 let color=1,kind=0,pen=null,cursor=[360,192];
 function store(){
   if(!progress.book)progress.book={};
   progress.book.comic=C.read(d);save();
 }
 function close(){
   if(!live)return;
   finishMark();live=false;events.abort();
   if(globalThis.finishIsland===close){globalThis.finishIsland=null;comicSession=null}
 }
 function clear(){
   if(stage===2){d.published=true;store()}
   close();globalThis.finishLesson('comic',stage,stars);
 }
 function say(message,retry=false){
   const n=$('cm-msg');if(!n)return;
   n.textContent=message;n.dataset.tone=retry?'retry':'';
   if(retry)sound.play('hint');
 }
 function render(){
   const focus=document.activeElement?.dataset?.act;
   root.dataset.state=state;
   root.innerHTML=state==='sort'?A.sort(d,order,picks):state==='quiz'?A.quiz(d):
     state==='edit'?A.edit(d,chosen):state==='paint'?A.paint(d,color,kind):A.read(d,page,replay);
   if(focus?.startsWith('comic-'))root.querySelector('[data-act="'+focus+'"]')?.focus({preventScroll:true});
   if(state==='paint'){
     const board=$('cm-draw');
     board.onpointerdown=draw;
     board.onpointermove=move;
     board.onpointerup=e=>{move(e);finishMark(e)};
     board.onpointercancel=board.onlostpointercapture=finishMark;
   }
 }
 function grade(){
   const s=C.story(d);
   if(!answer){say('先点数字写答案。',true);return}
   if(+answer!==s.answer){
     if(!wrong)stars=Math.max(1,stars-1);
     wrong=true;say(s.hint,true);return;
   }
   if(stage===0){clear();return}
   state='read';page=0;replay=false;render();sound.play('bloom');burst(618,212,18,101);
 }
 // 画纸始终按 720 × 384 的逻辑尺寸记录，缩放、重放不依赖设备像素。
 function saveMark(mark){
   if(d.ink.length>=C.maxMarks){say('画纸满啦，可以撤回一笔或去算算。',true);return}
   d.ink.push(mark);d.published=false;store();
   $('cm-lines').innerHTML=d.ink.map(A.stroke).join('');
   $('cm-undo').disabled=false;
   say('封面已保存在这台设备上。');
   if(mark[1])sound.play('drop',1+color);
 }
 function point(e){
   const b=$('cm-draw').getBoundingClientRect();
   const limit=(v,max)=>Math.max(0,Math.min(max,Math.round(v)));
   return [limit((e.clientX-b.left)*C.width/b.width,C.width),limit((e.clientY-b.top)*C.height/b.height,C.height)];
 }
 function draw(e){
   if(!active()||pen||e.isPrimary===false||e.button!==0)return;
   e.preventDefault();
   if(d.ink.length===C.maxMarks){say('画纸满啦，可以撤回一笔或去算算。',true);return}
   $('cm-cursor').hidden=true;
   cursor=point(e);
   const mark=[color,kind,...cursor];
   if(kind){saveMark(mark);return}
   pen={id:e.pointerId,mark};$('cm-draw').setPointerCapture(e.pointerId);
   $('cm-pen').innerHTML=A.stroke(mark);
 }
 function move(e){
   if(!active()||pen?.id!==e.pointerId)return;
   const [x,y]=point(e),m=pen.mark;
   if(Math.hypot(x-m[m.length-2],y-m[m.length-1])<3)return;
   // 长线逐级抽稀，保留起点和最后触点，一笔再长也不会无限增长。
   if(m.length>=C.maxPoints*2+2){
     let j=4;
     for(let i=6;i<m.length;i+=4){m[j++]=m[i];m[j++]=m[i+1]}
     m.length=j;
   }
   cursor=[x,y];m.push(x,y);
   $('cm-pen').innerHTML=A.stroke(m);
 }
 function finishMark(e){
   if(!pen||e&&pen.id!==e.pointerId)return;
   const {mark}=pen;pen=null;
   $('cm-pen').innerHTML='';saveMark(mark);
 }
 function action(op){
   if(!active())return;
   if(state==='sort'){
     if(/^pick-[012]$/.test(op)){
       const n=Number(op.slice(-1)),old=picks.indexOf(n);
       if(old<0)picks.push(n);else picks.splice(old,1);
       sound.play('drop',1+picks.length);render();
       say(picks.length===3?'三幅画都选好啦，检查一下顺序。':'再点第 '+(picks.length+1)+' 幅画。');
     }else if(op==='reset'){
       picks=[];render();sound.play('back');
     }else if(op==='check'){
       if(picks.length<3){say('再点 '+(3-picks.length)+' 幅画，就排好啦。',true);return}
       if(picks.some((n,i)=>n!==i)){
         stars=Math.max(1,stars-1);picks=[];render();
         say('先看小猫做了什么，最后才是提问。',true);return;
       }
       state='quiz';render();sound.play('bloom');burst(624,302,15,88);
     }
   }else if(state==='quiz'){
     if(/^digit-\d$/.test(op)||op==='erase'){
       if(op==='erase')answer=answer.slice(0,-1);
       else{
         if(wrong||answer.length>=2||answer==='0')answer='';
         answer+=op.slice(-1);
       }
       wrong=false;$('cm-input').textContent=answer||'？';sound.play('tap');
     }else if(op==='hint'){stars=Math.min(2,stars);say(C.story(d).hint,true)}
     else if(op==='check')grade();
   }else if(state==='edit'){
     const step=/^([ab])-(up|down)$/.exec(op);
     if(step){
       const k=step[1],value=d[k]+(step[2]==='up'?1:-1);
       if(value<1||value>6)return;
       d[k]=value;changed=true;
     }else if(/^theme-[012]$/.test(op))d.theme=Number(op.slice(-1));
     else if(/^ask-[012]$/.test(op)){d.ask=Number(op.slice(-1));chosen=true}
     else if(op==='publish'){
       if(!changed||!chosen){
         say(!changed?'用 ＋ 或 − 改一改数量。':'从右边选一种提问方式。',true);return;
       }
       d.published=false;store();clear();return;
     }else return;
     sound.play('drop',d.a);render();
     if(chosen)say(C.story(d).pages[2]+(changed?'　喜欢这个故事就收起来吧！':'　再改一改数量。'));
     else if(changed)say('想问什么？从右边选一种提问。');
   }else if(state==='paint'){
     if(pen)return;
     if(/^color-[0-5]$/.test(op))color=Number(op.slice(-1));
     else if(/^tool-[012]$/.test(op))kind=Number(op.slice(-1));
     else if(op==='undo'&&d.ink.length){d.ink.pop();d.published=false;store()}
     else if(op==='quiz'){
       if(!d.ink.length){say('先给小书画点什么吧！点一下就能盖章。',true);return}
       state='quiz';answer='';wrong=false;
     }else return;
     sound.play('tap');render();
     if(state==='paint'&&kind)say('点一下画纸，盖一枚'+(kind===1?'星星':'猫爪')+'印章。');
   }else if(state==='read'){
     if(op==='prev'&&page>0)page--;
     else if(op==='next'&&page<4)page++;
     else if(op==='redraw')state='paint';
     else if(op==='finish'&&!replay&&page===4){clear();return}
     else return;
     render();sound.play('drop',page+1);
   }
 }
 function key(e){
   if(!active()||e.ctrlKey||e.altKey||e.metaKey||pen)return;
   const k=e.key;
   if(e.repeat&&!k.startsWith('Arrow'))return;
   if(state==='quiz'&&/^\d$/.test(k))action('digit-'+k);
   else if(state==='quiz'&&k==='Backspace')action('erase');
   else if(state==='sort'&&/^[123]$/.test(k))action('pick-'+order[+k-1]);
   else if(state==='read'&&['ArrowLeft','ArrowRight'].includes(k))action(k==='ArrowRight'?'next':'prev');
   else if(state==='paint'&&k.startsWith('Arrow')){
     const dx=Number(k==='ArrowRight')-Number(k==='ArrowLeft'),dy=Number(k==='ArrowDown')-Number(k==='ArrowUp');
     cursor=[Math.min(696,Math.max(24,cursor[0]+dx*16)),Math.min(360,Math.max(24,cursor[1]+dy*16))];
     const dot=$('cm-cursor');dot.hidden=false;dot.style.left=cursor[0]/C.width*100+'%';dot.style.top=cursor[1]/C.height*100+'%';
     $('cm-draw').focus({preventScroll:true});
   }else if(state==='paint'&&k===' '&&!e.target?.closest?.('button'))saveMark([color,kind,...cursor]);
   else if(k==='Enter'&&!e.target?.closest?.('button')){
     action(({sort:'check',edit:'publish',paint:'quiz',quiz:'check',read:page===4?'finish':'next'})[state]);
   }else return;
   e.preventDefault();
 }
 globalThis.finishIsland=close;comicSession=action;
 addEventListener('keydown',key,opt);
 document.addEventListener('visibilitychange',()=>finishMark(),opt);
 render();guide('bookComic'+stage);return true;
}
