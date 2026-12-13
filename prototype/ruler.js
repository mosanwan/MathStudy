// 木棉测量铺。刻度是可放大的图示，实际调查必须用身边的尺子。
const rulerLab=(()=>{
 const names=['小猫量一量','断尺画线','百厘米长桥','身体藏宝图','我的身体尺','小小调查员'];
 const body=[
   {name:'一拃',hint:'张开手掌，量大拇指尖到中指尖的距离',label:'大拇指尖与中指尖',sample:14,points:[[40,178],[190,42],[295,26],[385,142]],pair:[0,2]},
   {name:'一步',hint:'自然走一步，量前一个脚跟到后一个脚跟的距离',label:'前后两个脚跟',sample:46,points:[[45,207],[122,207],[274,100],[396,100]],pair:[0,2]},
   {name:'一庹',hint:'把两臂向两侧平伸，量两个中指尖之间的距离',label:'两手的中指尖',sample:122,points:[[15,138],[148,130],[271,130],[405,138]],pair:[0,3]},
   {name:'一脚',hint:'从脚跟量到最长脚趾的前端',label:'脚跟与最长脚趾前端',sample:20,points:[[45,150],[167,103],[375,150],[251,227]],pair:[0,2]}
 ];
 const targets=['课桌的长边','一本书的长边','小桌的短边'];
 const cap=(n,a,b)=>Math.max(a,Math.min(n,b));
 function values(old){
   return body.map((_,i)=>{
     const v=old?.cm?.[i];
     return Number.isInteger(v)&&v>0&&v<=999?v:0;
   });
 }
 function options(s,correct,others){
   const answers=[correct,...others];
   const turn=(s.seed+s.index)%answers.length;
   return answers.slice(turn).concat(answers.slice(0,turn));
 }
 const number=(s,answer,a,b)=>options(s,answer,[a,b]);
 function quiz(s,title,choices,correct,why,art){
   return {kind:'quiz',title,choices:options(s,correct,choices),correct,why,art};
 }
 function plan(id,k){
   if(id===0)return [
     {kind:'zero',item:'button',object:'衣扣',len:1,at:240,zero:100},
     {kind:'zero',item:'rubber',object:'橡皮',len:3+k%3,at:170,zero:310},
     {kind:'zero',item:'pencil',object:'铅笔',len:7+Math.floor(k/3)%3,at:240,zero:65}
   ];
   if(id===1)return [
     {kind:'segment'},{kind:'edge'},
     {kind:'read',start:4+k%2,len:3+Math.floor(k/2)%4},
     {kind:'draw',start:3+k%3,len:4+Math.floor(k/3)%4}
   ];
   if(id===2)return [
     {kind:'bridge'},
     {kind:'unit'},
     {kind:'relation'},
     {kind:'estimate'}
   ];
   if(id===3){
     const order=body.map((_,i)=>(i+k)%body.length);
     return [...order.map(part=>({kind:'points',part})),{kind:'tool'}];
   }
   if(id===4)return [{kind:'mode'},...body.map((_,i)=>({kind:'record',part:i})),{kind:'compare'}];
   return [{kind:'mode'},{kind:'span'},{kind:'count'},{kind:'estimateCm'},{kind:'verify'},{kind:'difference'}];
 }
 const repeatSeeds=new Map();
 function create(unit,stage,old={},seed){
   if(!['length','body'].includes(unit)||!Number.isInteger(stage)||stage<0||stage>2)return null;
   const id=(unit==='length'?0:3)+stage;
   if(seed===undefined){
     seed=repeatSeeds.has(id)?(repeatSeeds.get(id)+1)%900:Math.floor(Math.random()*900);
     repeatSeeds.set(id,seed);
   }
   const session={unit,stage,id,seed,index:0,mistakes:0,plan:plan(id,seed),done:false,
     own:values(old),demo:false,cm:[0,0,0],object:seed%3,count:0,actual:0};
   start(session);
   return session;
 }
 function start(s){
   const k=s.seed;
   let p={...s.plan[s.index]};
   s.help='';s.feedback='';s.value='';s.ready=false;s.error=false;
   switch(p.kind){
    case 'zero':
      p.title='量一量，这'+({pencil:'支',button:'颗',rubber:'块'}[p.item])+p.object+'有多长？';
      p.flag=0;p.locked=false;break;
    case 'segment':
      p.title='哪一条是线段？';
      p.choices=options(s,'straight',['curve','bend']);p.correct='straight';
      p.why='线段是直的，两端各有一个端点。';break;
    case 'edge':
      p.title='猫屋的门框上，哪些边是线段？全部选出来。';
      p.selected=[];p.curve=k%4;
      break;
    case 'read':
      p.title='这把尺子断了。彩带有多长？';
      p.flag=p.start;p.choices=number(s,p.len,p.start+p.len,p.len+1);
      p.why='从 '+p.start+' 到 '+(p.start+p.len)+'，中间有 '+p.len+' 个 1 厘米。';break;
    case 'draw':
      p.title='从刻度 '+p.start+' 开始，向右画 '+p.len+' 厘米的线段。';p.flag=p.start;break;
    case 'bridge':
      p.title='把短尺首尾相接，帮小猫铺一座 1 米长的桥！';
      p.parts=[];p.sizes=[10,20,k%2?30:50];break;
    case 'unit':{
      const items=[
        ['教室门高约 2','米','厘米','door','教室门比人高，高度通常用米表示。'],
        ['数学书长约 26','厘米','米','book','一本书比 1 米短得多，长度可以用厘米表示。'],
        ['黑板长约 4','米','厘米','board','教室里的大黑板比米尺长，长度通常用米表示。'],
        ['新铅笔长约 18','厘米','米','pencil','铅笔可以放进笔袋，长度通常用厘米表示。']
      ];
      const [text,unit,other,art,why]=items[k%items.length];
      p=quiz(s,text+'（　）。用哪个单位合适？',[other],unit,why,art);break;
    }
    case 'relation':
      {
        const n=94+k%6;
        p=quiz(s,'两根彩带，哪根更长？',['一样长',n+' 厘米'],'1 米','1 米 = 100 厘米，比 '+n+' 厘米长 '+(100-n)+' 厘米。','compare');
        p.short=n;break;
      }
    case 'estimate':{
      const wide=k%2===0;
      p=wide?quiz(s,'对照米尺，长椅大约有多长？',['2 厘米','8 米'],'2 米','长椅大约有两把米尺那么长。','bench'):
        quiz(s,'对照米尺，长桌大约有多长？',['3 厘米','9 米'],'3 米','长桌大约有三把米尺那么长。','table');break;
    }
    case 'points':
      p.title='量“'+body[p.part].name+'”，要选哪两个点？';
      p.selected=[];break;
    case 'tool':{
      const arm=k%2===0;
      p=arm?quiz(s,'估一估操场一边有多长，哪种方法更方便？',['一拃一拃地量'],'一步一步地量','长距离用步数估测更方便。','yard'):
        quiz(s,'估一估书的长边，哪种方法更方便？',['一步一步地量'],'一拃一拃地量','短一些的物品可以用手来估测。','book');break;
    }
    case 'mode':p.title=s.id===4?'今天来做一张身体尺记录卡！':'用身体尺做一次长度调查！';break;
    case 'record':case 'span':
      p.part=p.part??0;p.title=(s.demo?'读出示范记录中':'用真尺量一量自己')+'的“'+body[p.part].name+'”';
      p.sample=body[p.part].sample+((k+2*p.part)%3-1)*(p.part+1);
      if(!s.demo&&s.own[p.part]){s.value=String(s.own[p.part]);p.reused=true}
      break;
    case 'compare':
      p.title='看一看记录，哪把身体尺最长？';
      p.choices=options(s,0,[1,2,3]);break;
    case 'count':
      p.title=(s.demo?'看图数一数，':'张开手量一量，')+targets[s.object]+'大约有几拃？';
      p.sample=[5,2,3][s.object]+(k%2);break;
    case 'estimateCm':
      p.title='一拃约 '+s.cm[0]+' 厘米，'+s.count+' 拃估计有多长？';break;
    case 'verify':
      p.title=s.demo?'再看米尺，读出实际长度。':'换真尺子量同一条边，记下实际长度。';
      p.sample=s.cm[0]*s.count+[-3,2,0,4,-1][k%5];break;
    case 'difference':{
      const estimate=s.cm[0]*s.count,delta=Math.abs(estimate-s.actual);
      p.title='估测和实测相差多少厘米？';
      p.choices=number(s,delta,delta+1,delta===0?2:delta-1);
      p.correct=delta;
      p.why='用大数减小数。身体尺量的是大约的长度。';break;
    }
   }
   s.p=p;
 }
 function tip(s){
   if(s.feedback)return s.feedback;
   const p=s.p;
   switch(p.kind){
    case 'zero':return p.locked?'推小旗对准右端，也可以点尺上的刻度。':'拖动下面的尺子，用 0 刻度对准左边的红线。';
    case 'draw':return '拖动笔尖，或点刻度决定终点。';
    case 'read':return p.flag===p.start+p.len?'旗子对准了。选出彩带的长度。':'先拖小旗对准彩带的右端，再数两端之间的格子。';
    case 'segment':return '找一条直的、两端都有端点的线。';
    case 'bridge':return '点短尺铺桥。10 个 10 厘米就是 1 米。';
    case 'edge':return '点门框的边或数字选中，再点一次可以取消。';
    case 'points':return p.selected.length===2?'看看连线，选好就确认。':'点两个小圆点。再点一次可以取消。';
    case 'mode':return '实测请用身边的尺子。屏幕上的图不能当真尺子。';
    case 'record':case 'span':return body[p.part].hint+'。';
    case 'count':return '每一拃紧接上一拃，从左向右量，不留空隙。';
    case 'estimateCm':return '想一想，每一拃都要算进去。';
    case 'verify':return '从同一端开始。尺子不够长，就在末端做记号，接着量。';
    case 'difference':return '先看哪个数大，再用大数减小数。';
    case 'compare':return '每个人的身体尺都不一样，按这张记录卡来选。';
    default:return '看看图，选一选。';
   }
 }
 const sum=p=>p.parts.reduce((a,b)=>a+b,0);
 function hint(s,text,miss=false){
   s.feedback=text;s.error=true;
   if(miss)s.mistakes++;
   return miss?'miss':'hint';
 }
 function success(s,text){
   if(s.index===s.plan.length-1){s.done=true;return 'done'}
   s.ready=true;s.feedback=text;s.error=false;return 'right';
 }
 function next(s){s.index++;start(s);return 'next'}
 function setTool(s,n){
   const p=s.p;
   if(s.ready||s.done||!Number.isFinite(n))return false;
   s.error=false;s.feedback='';
   if(p.kind==='zero'&&!p.locked){
     p.zero=cap(n,45,325);return true;
   }
   if(!['zero','draw','read'].includes(p.kind))return false;
   p.flag=cap(Math.round(n),p.start??0,p.kind==='zero'?10:14);return true;
 }
 function align(s){
   const p=s.p;
   if(p.kind!=='zero'||p.locked||s.ready||s.done)return;
   if(Math.abs(p.zero-p.at)>16)return hint(s,'要对准数字 0 上面的长刻度，尺边还多一小段。');
   p.locked=true;p.zero=p.at;s.error=false;s.feedback='';return 'align';
 }
 function step(s,key){
   if(!s||s.done||typeof key!=='string')return;
   const p=s.p;
   if(s.ready)return key==='next'?next(s):undefined;
   s.feedback='';s.error=false;
   if(p.kind==='mode'){
     if(!['real','demo'].includes(key))return;
     s.demo=key==='demo';return next(s);
   }
   if(['zero','read','draw'].includes(p.kind)){
     const slide=p.kind==='zero'&&!p.locked;
     if(key==='minus'||key==='plus'){
       const d=key==='plus'?1:-1;
       if(slide){
         setTool(s,p.zero+d*35);
         if(Math.abs(p.zero-p.at)<=18){p.zero=p.at;return align(s)}
       }else setTool(s,p.flag+d);
       return 'tap';
     }
     if(key==='reset'){
       if(p.kind==='zero'){p.locked=false;p.zero=s.plan[s.index].zero}
       p.flag=p.start??0;return 'tap';
     }
     if(key==='check'&&slide)return align(s);
     if(p.kind==='read'&&p.flag!==p.start+p.len){
       if(key==='check'||key.startsWith('pick-'))return hint(s,'先找到彩带的右端，把小旗移到那里。');
       return;
     }
     if(key==='check'&&p.kind!=='read'){
       if(p.flag===(p.start??0)+p.len)return success(s,'从 '+(p.start??0)+' 到 '+p.flag+'，长 '+p.len+' 厘米。');
       return hint(s,p.kind==='draw'?'数格子，不数刻度线。起点是 '+p.start+'。':'小旗还没对准右端的虚线。',true);
     }
   }
   if(p.kind==='bridge'){
     if(key==='undo'){p.parts.pop();return 'tap'}
     if(key==='reset'){p.parts.length=0;return 'tap'}
     const n=Number(key.slice(6));
     if(!key.startsWith('piece-')||!p.sizes.includes(n))return;
     if(n+sum(p)>100)return hint(s,'还差 '+(100-sum(p))+' 厘米，换一把短些的尺吧。');
     p.parts.push(n);
     if(sum(p)===100)return success(s,'桥通啦！100 厘米 = 1 米。');
     return 'tap';
   }
   if(p.kind==='edge'){
     if(/^point-[0-3]$/.test(key)){
       const n=Number(key.slice(-1)),i=p.selected.indexOf(n);
       if(i!==-1)p.selected.splice(i,1);else p.selected.push(n);
       return 'tap';
     }
     if(key==='reset'){p.selected=[];return 'tap'}
     if(key!=='check')return;
     if(!p.selected.length)return hint(s,'先点一条直直的边吧。');
     if(p.selected.includes(p.curve)||p.selected.length!==3)return hint(s,'弯弯的边不是线段，直直的边都要找出来。',true);
     return success(s,'找齐了！每条直边的两头都是端点。');
   }
   if(p.kind==='points'){
     if(/^point-[0-3]$/.test(key)){
       const n=Number(key.slice(-1)),i=p.selected.indexOf(n);
       if(i!==-1)p.selected.splice(i,1);
       else{if(p.selected.length===2)p.selected.shift();p.selected.push(n)}
       return 'tap';
     }
     if(key==='reset'){p.selected=[];return 'tap'}
     if(key!=='check')return;
     if(p.selected.length<2)return hint(s,'还要选出两个端点。');
     const info=body[p.part];
     if(!info.pair.every(n=>p.selected.includes(n)))return hint(s,info.hint+'。',true);
     return success(s,'找对了！量的是'+info.label+'之间的距离。');
   }
   if(['record','span','count','estimateCm','verify'].includes(p.kind)){
     if(p.kind==='count'&&!s.demo&&/^target-[0-2]$/.test(key)){
       s.object=Number(key.slice(-1));p.title='张开手量一量，'+targets[s.object]+'大约有几拃？';
       s.value='';return 'tap';
     }
     if(key==='erase'){p.reused=false;s.value=s.value.slice(0,-1);return 'tap'}
     if(key==='clear'){p.reused=false;s.value='';return 'tap'}
     if(/^digit-[0-9]$/.test(key)){
       if(p.reused){s.value='';p.reused=false}
       if(s.value.length<(p.kind==='count'?2:p.kind==='estimateCm'?5:3))
         s.value=(s.value==='0'?'':s.value)+key.slice(-1);
       return 'tap';
     }
     if(key!=='check')return;
     const n=Number(s.value);
     if(!Number.isInteger(n)||n<1)return hint(s,'先输入一个大于 0 的数。');
     if(p.kind==='estimateCm'){
       if(n!==s.cm[0]*s.count)return hint(s,'一共 '+s.count+' 拃，每次加 '+s.cm[0]+' 厘米。',true);
       return success(s,'记下估测值 '+n+' 厘米。接下来用尺子验证。');
     }
     if(s.demo&&n!==p.sample)return hint(s,p.kind==='count'?'每个手掌算一拃，再顺着边数一遍。':'再看图中的数字，按厘米记录。',true);
     if(p.kind==='count'){
       if(n>12)return hint(s,'请选择不超过 12 拃的物品，比如书或小桌子。');
       s.count=n;
     }else if(p.kind==='verify')s.actual=n;
     else s.cm[p.part]=n;
     return next(s);
   }
   if(!/^pick-[0-3]$/.test(key)||!p.choices)return;
   const picked=p.choices[Number(key.slice(-1))];
   if(picked===undefined)return;
   if(p.kind==='compare'){
     if(s.cm[picked]!==Math.max(...s.cm))return hint(s,'看记录卡，找出最大的厘米数。',true);
     return success(s,'找到最长的身体尺了！');
   }
   const correct=p.kind==='read'?p.len:p.correct;
   if(picked!==correct)return hint(s,p.kind==='read'?'右端刻度减去左端刻度，才是长度。':p.why,true);
   return success(s,p.why);
 }
 const stars=s=>s.done?Math.max(1,3-s.mistakes):0;
 return {names,body,targets,create,tip,step,setTool,align,sum,stars,values};
})();

// 用固定比例的正视图画尺子。每个大格精确等宽，拖动根据画布实际缩放换算位置。
const rulerArt=(()=>{
 const ink='#754630',leaf='#25856a',red='#cf433e',blue='#19689b';
 const shape=(d,fill,edge=ink,w=4)=>`<path d="${d}" fill="${fill}" stroke="${edge}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`;
 const box=(x,y,w,h,r,c,edge='none',sw=3)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}" stroke="${edge}" stroke-width="${sw}"/>`;
 const label=(x,y,value,size=25,c=ink,anchor='middle')=>`<text x="${x}" y="${y}" fill="${c}" font-size="${size}" font-weight="900" text-anchor="${anchor}">${value}</text>`;
 const g=(x,y,body,s=1,a=0)=>`<g transform="translate(${x} ${y}) rotate(${a}) scale(${s})">${body}</g>`;
 const dash=(x,y,u,v,c,w=3)=>`<path d="M${x} ${y}L${u} ${v}" stroke="${c}" stroke-dasharray="7 6" stroke-linecap="round" stroke-width="${w}"/>`;
 function measure(x,y,u,v,c=blue){
   const a=Math.atan2(v-y,u-x)*180/Math.PI;
   const cap=shape('M0 0L17 -8V8Z',c,c,2);
   return line('M'+x+' '+y+'L'+u+' '+v,c,4)+g(x,y,cap,1,a)+g(u,v,cap,1,a+180);
 }
 function background(){
   const gradients=grad('ru-sky','#79d5ef','#bdf7ef','#fff4c8')+grad('ru-lake','#91e1d6','#3dbdbb','#32899f')+
    grad('ru-wood','#ffedb7','#ffce85','#e99259')+grad('ru-rule','#ffea92','#ffdc5a','#ffbe41')+
    grad('ru-pink','#ffc1ad','#fd7779','#e1576b')+grad('ru-green','#d6f9bf','#70d6b5','#319792')+
    grad('ru-skin','#ffefd0','#ffd6a0','#ffbd94')+grad('ru-white','#fffdf4','#fff9dc','#ffedbf');
   return svg('0 0 1200 750',`<defs>${gradients}
    <pattern id="ru-square" width="35" height="35" patternUnits="userSpaceOnUse">
      <rect width="35" height="35" fill="#fffdf3"/>${path('M0 1H35V0H0V35H1V1','#cdebdc')}
    </pattern>
    <g id="ru-vine">
      ${line('M0 0Q47 -147 241 -197','#488649',15)}
      ${many(8,i=>put('twig',i*25, -38-i*20,1.37,i*13-53))}
      ${many(6,i=>put('blossom',26+i*31,-56-i*20,1.28+i%2*.3,i*13))}
    </g>
    <g id="ru-leaf">
      ${path('M0 0Q-13 -39 19 -32Q32 -12 0 0','#54b55e')}
      ${line('M2 -4L14 -26','#9eda68',3)}
    </g>
   </defs>
   <rect width="1200" height="750" fill="url(#ru-sky)"/>
   ${put('cloud',248,85,.94)}${put('cloud',970,116,.79)}${put('cloud',73,195,.7)}
   ${path('M0 198Q168 71 319 223Q563 97 798 189Q1038 66 1200 179V433H0Z','#79cba6')}
   ${path('M0 220Q248 113 447 226Q711 149 890 246Q1089 144 1200 201V433H0Z','#abdf75')}
   ${put('tree',1149,271,1.7,4)}${put('tree',46,278,1.84,-18)}
   ${box(0,266,1200,489,0,'url(#ru-lake)')}
   ${many(14,i=>line('M'+(i%2?16:1118)+' '+(279+i*20)+'h61','#bcfff5',5))}
   ${put('pad',61,440,.86)}${put('lotus',42,422,.9,-11)}
   ${put('pad',1167,406,.71)}${put('lotus',1166,390,.94,9)}
   ${box(-30,532,1260,260,10,'url(#ru-wood)',ink,5)}
   ${many(4,i=>line('M0 '+(548+i*56)+'H1200','#d58948',3))}
   ${many(8,i=>line('M'+i*178+' 531l'+(i*24-86)+' 224','#dd8e54',3))}
   ${put('twig',25,757,1.53,28)}${put('blossom',51,722,1.51,-13)}
   ${put('twig',1171,757,1.6,-31)}${put('blossom',1159,709,1.45,23)}
   ${put('ru-vine',-26,143,.93,4)}<g transform="translate(1200 0) scale(-1 1)">${put('ru-vine',-30,132,.88,3)}</g>
   ${many(6,i=>`<g class="ru-fall" style="animation-delay:-${i*2.78}s">${put('ru-leaf',i%2?1166:14,70+i*55,.68,i*55)}</g>`)}`);
 }
 function pencil(len){
   const a=len-48;
   return shape('M2 0L48 -25H'+(len-12)+'Q'+(len-2)+' -25 '+(len-2)+' -15V15Q'+(len-2)+' 25 '+(len-12)+' 25H48Z','#ffdda1')+
    path('M3 0L18 -9V9Z','#573437')+box(48,-23,len-50,46,8,'url(#ru-rule)')+
    line('M51 -13H'+(a-1),'#fff1ab',8)+line('M51 14H'+(a-1),'#ef952d',10)+
    box(a,-24,46,48,7,'url(#ru-pink)',ink,3)+box(a,-26,19,52,3,'#c0d3db',ink,3)+
    line('M'+(a+7)+' -18v33','#fff5dc',4);
 }
 function object(id,len){
   if(id==='button')return oval(35,2,35,35,ink)+oval(35,-1,32,32,'url(#ru-pink)')+
      oval(35,-1,24,24,'#cf4360')+oval(35,1,21,21,'#ff999c')+
      many(4,i=>oval(27+(i%2)*16,-7+16*Math.floor(i/2),4.5,4.5,ink));
   if(id==='rubber')return box(2,-38,len-4,76,19,'url(#ru-pink)',ink,4)+
     box(52,-40,len-107,80,6,'url(#ru-green)',ink,4)+put('blossom',len/2,0,1.83,22)+
     line('M18 -20h19M'+(len-38)+' -20h20','#ffd6c4',6);
   if(id==='tape')return box(2,-24,len-4,48,3,'url(#ru-green)',ink,4)+
     many(Math.floor(len/35),i=>put('blossom',17+i*35,0,.76,i*12));
   return pencil(len);
 }
 const tick=70;
 function scale(p){
   const zero=p.kind==='zero',drawing=p.kind==='draw',first=zero?0:2,last=zero?10:14;
   const x=n=>(zero?p.zero:112)+(n-first)*tick;
   const left=zero?p.at:x(p.start),right=left+p.len*tick;
   const mark=x(p.flag),movable=zero&&!p.locked;
   const ruler=box(x(first)-34,186,x(last)-x(first)+68,116,15,'#ad5a24',ink,4)+
    box(x(first)-34,180,x(last)-x(first)+68,115,15,'url(#ru-rule)',ink,4)+
    line('M'+(x(first)-14)+' 282H'+(x(last)+12),'#fff1a5',6)+
    (!zero?shape('M80 180L61 190L78 205L62 220L80 236L60 255L78 273L67 289L88 297L98 278L84 259L97 244L83 221L95 202L82 185Z','#e0a54b',ink,3):'')+
    many(last-first+1,i=>{
      const n=i+first,major=zero?n===0:n===p.start;
      return line('M'+x(n)+' 182v38',major?red:ink,major?5:3.5)+
        label(x(n),257,n,major?35:29,major?red:ink)+
        (n===last?'':many(9,j=>line('M'+(x(n)+(j+1)*7)+' 183v'+(j===4?25:14),ink,j===4?2.5:1.55)));
    })+label(x(last)-37,275,'厘米',17,'#854827');
   let art=box(0,0,1080,342,25,'url(#ru-square)')+
    label(1044,32,'刻度示意图',19,'#56877b','end');
   if(!drawing){
     art+=g(left,88,object(p.item||'tape',p.len*tick))+
       dash(left,32,left,180,red,3)+dash(right,32,right,180,blue,3);
   }else{
     art+=dash(left,84,left,180,red,3)+line('M'+left+' 97H'+mark,blue,6)+
       oval(left,97,9,9,red)+label(left,60,'起点 '+p.start,24,red)+
       (mark!==left?oval(mark,97,9,9,blue)+dash(mark,110,mark,180,blue):'');
   }
   art+=ruler;
   if(movable){
     art+=shape('M'+(left-12)+' 148h24l-12 23Z',red,red,2)+
       g(x(0)+350,278,line('M-43 0H43M-43 0l9 -8M-43 0l9 8M43 0l-9 -8M43 0l-9 8','#a66627',3));
   }else if(drawing){
     art+=g(mark,97,pencil(147),.77,-43);
   }else{
     const side=mark>952?-1:1;
     art+=g(mark,179,line('M0 -59V0',blue,5)+
       shape('M0 -60h'+side*56+'l'+(-side*10)+' 14l'+side*10+' 15H0Z','#398ecd',blue,3)+
       put('spark',side*22,-45,.68)+oval(0,0,6.5,6.5,blue));
   }
   if(!movable&&(sized(p)>0))art+=many(sized(p),i=>line('M'+(left+5+i*70)+' 153h60',i%2?'#52b29f':'#fac979',6));
   return svg('0 0 1080 342',art);
 }
 function sized(p){return p.flag-(p.start||0)}
 function useScale(p,x){
   return p.kind==='zero'?(x-p.zero)/tick:2+(x-112)/tick;
 }

 function segment(kind){
   const d={straight:'M32 102L267 47',curve:'M32 102Q142 -67 267 47',bend:'M32 102L126 30L267 47'}[kind];
   return svg('0 0 300 145',line(d,'#238d8b',8)+oval(32,102,11,11,red)+oval(267,47,11,11,red));
 }
 function edge(p){
   const paths=['M360 72H720','M720 72V274','M360 274H720','M360 72V274'];
   const rounded=['M360 72Q540 -27 720 72','M720 72Q824 173 720 274','M360 274Q540 371 720 274','M360 72Q256 173 360 274'];
   paths[p.curve]=rounded[p.curve];
   const selected=i=>p.selected.includes(i);
   const frame=paths.map((d,i)=>line(d,ink,27)+line(d,selected(i)?'#50cd92':'#f6ac58',18)).join('')+
     many(4,i=>oval(i%2?720:360,i<2?72:274,12,12,ink)+oval(i%2?720:360,i<2?72:274,6,6,'#fff4d4'));
   const art=svg('0 0 1080 342',box(0,0,1080,342,25,'url(#ru-square)')+
     box(360,72,360,202,5,'#ffe1a4')+box(377,90,325,169,8,'#ffd297')+
     many(6,i=>line('M'+(401+i*55)+' 93v161','#edaa69',3))+box(422,108,167,128,25,'#89d8e0',ink,5)+
     line('M505 110V232 M425 174H588','#fff2ce',9)+oval(658,174,21,21,ink)+oval(658,171,17,17,'#ffd657')+
     put('blossom',658,169,.88)+put('twig',224,253,2.3,-16)+put('twig',879,252,2.12,24)+put('blossom',199,175,2)+
     put('blossom',894,181,2.15)+frame);
   const coords=[[540,72],[720,173],[540,274],[360,173]];
   return art+coords.map(([x,y],i)=>{
     const bend=p.curve===i;
     if(bend){x+=i===1?46:i===3?-46:0;y+=i===0?-42:i===2?38:0}
     return button('ruler-point-'+i,'<b>'+(i+1)+'</b>','ru-side '+(i%2?'vertical':''),
       `style="left:${x}px;top:${y}px" aria-label="第${i+1}条边" aria-pressed="${selected(i)}"`);
   }).join('');
 }
 function bridge(p){
   const n=rulerLab.sum(p);
   let built=0;
   const planks=p.parts.map((size,i)=>{
     const x=160+7.6*built,w=7.6*size;
     built+=size;
     return box(x+1,182,w-2,62,4,i%2?'url(#ru-green)':'url(#ru-rule)',ink,3)+
      many(size/10,k=>line('M'+(x+7.6*k*10+2)+' 184v12',ink,2))+
      label(x+w/2,226,size,25);
   }).join('');
   const lake=box(0,0,1080,342,24,'url(#ru-sky)')+put('cloud',273,91,.62)+put('cloud',815,72,.57)+
     box(0,150,1080,192,7,'url(#ru-lake)')+
     many(16,i=>line('M'+(80+i*187%865)+' '+(174+i*19%153)+'h45','#b8fdf0',4))+
     put('pad',938,311,.48)+put('lotus',939,297,.57)+put('pad',313,331,.45)+put('lotus',309,313,.58);
   const banks=many(2,i=>g(i?920:0,170,
     box(0,8,160,111,15,'#c57744',ink,3)+box(0,1,160,47,14,'#86d875','#519453',4)+
     put('twig',i?130:25,7,1.3)+put('blossom',i?120:22,-11,1.1)));
   return svg('0 0 1080 342',lake+banks+
     line('M160 183H920M160 237H920','#816344',7)+box(160,186,760,48,6,'#c8eae0')+
     many(10,i=>box(163+i*76,188,70,42,3,'#edfffb'))+planks+measure(160,271,920,271)+
     box(449,247,182,49,24,'#fffbe4',ink,3)+label(540,281,'1 米',27)+
     line('M960 171V51',ink,6)+shape('M961 49H1039L1021 75L1039 101H961Z','#ff836e')+put('spark',994,75))+
     `<div id="ru-builder" style="left:${101+n*7.6}px">${companion()}</div>`;
 }
 function thing(id){
   if(id==='book')return box(-92,-126,184,241,12,'#835940',ink,4)+box(-90,-129,181,233,9,'#fff9dc',ink,4)+
     box(-93,-138,181,230,10,'url(#ru-green)',ink,5)+line('M-74 -128V82','#509a70',6)+
     box(-53,-103,121,48,9,'#fff9df')+label(7,-69,'数学',29)+put('house',5,50,.5);
   if(id==='door')return box(-90,-134,180,267,7,'#a5673c',ink,5)+box(-78,-122,156,254,3,'url(#ru-wood)',ink,4)+
     box(-54,-99,108,113,10,'#87d7e1',ink,4)+line('M-54 -43H54M0 -99V13','#fff9d2',5)+oval(50,44,12,12,ink)+oval(49,40,10,10,'#ffdc69')+
     line('M-137 135H138',ink,5);
   if(id==='board')return box(-277,-104,554,195,9,'url(#ru-wood)',ink,4)+box(-261,-88,522,162,6,'#267562',ink,4)+
     line('M-288 100H287',ink,12)+line('M106 91h52','#fff',8)+label(0,11,'8 + 6 = 14',45,'#fffbe2');
   if(id==='yard')return box(-346,-124,692,250,122,'#e88964')+box(-276,-62,552,124,62,'#8bce6e')+
     many(3,i=>box(-331+i*18,-110+i*16,662-i*36,221-i*32,101-i*16,'none','#fff3d5',3))+
     line('M0 -59V61','#fff',3)+oval(0,0,32,32,'#fff')+oval(0,0,29,29,'#8bce6e');
   if(id==='pencil')return g(-260,16,pencil(520),1,-6);
   return '';
 }
 function quiz(p){
   const b=box(0,0,1080,342,25,'url(#ru-square)');
   if(p.art==='compare'){
     return svg('0 0 1080 342',b+dash(237,39,237,308,red)+dash(987,39,987,308,blue)+
       g(237,104,object('tape',750))+g(237,232,object('tape',7.5*p.short))+
       label(134,115,'1 米',32)+label(134,243,p.short+' 厘米',32));
   }
   if(p.art==='table'||p.art==='bench'){
     const table=p.art==='table',u=table?246:353,w=u*(table?3:2),l=(1080-w)/2;
     const block=box(l,107,w,46,8,'url(#ru-wood)',ink)+
       many(2,i=>box(l+39+i*(w-112),151,35,61,3,'#cf865c',ink,4))+
       (!table?box(l,38,w,56,8,'url(#ru-wood)',ink,4)+many(2,i=>box(l+52+i*(w-134),92,24,15,3,'#a45a31')):'');
     return svg('0 0 1080 342',b+block+
       dash(l,153,l,276,red)+dash(l+w,153,l+w,276,red)+
       box(l,226,u,56,4,'url(#ru-rule)',ink,3)+label(l+u*.5,267,'1 米',26)+
       many(11,i=>line('M'+(l+i*u/10)+' 228v11',ink,2)));
   }
   return svg('0 0 1080 342',b+oval(540,294,198,19,'#b6cfa86b')+
      put('twig',162,282,1.65,-12)+put('blossom',137,221,1.6)+put('twig',922,288,1.72,20)+put('blossom',923,225,1.36)+g(540,160,thing(p.art)));
 }

 function hand(){
   return shape('M130 298L138 254Q104 232 99 220Q68 193 40 190Q22 182 40 166Q90 143 139 183L171 47Q180 15 205 38Q214 49 209 67L196 131L278 22Q291 6 309 24Q318 33 304 53L238 146L343 68Q361 56 375 73Q391 94 364 108L275 178L374 126Q394 119 402 140Q408 157 391 165L298 217Q265 267 222 271L224 297Z','url(#ru-skin)','#ab6247',4)+
     line('M127 190Q165 206 166 235M192 174Q220 189 235 209M65 173L62 183M180 79l18 4M265 67l15 12M327 110l10 10M357 154l5 12','#dc916a',4)+
     box(116,271,120,43,10,'url(#ru-green)',ink,4)+put('blossom',177,291,1.1);
 }
 function shoe(){
   return shape('M-60 0Q-60 -26 -34 -24Q-4 -15 17 -28Q59 -40 62 -4Q64 19 37 29Q20 35 -6 26Q-23 18 -39 22Q-60 20 -60 0Z','#ffb467',ink,4)+
      shape('M-48 0Q-48 -19 -28 -13Q-10 -11 -14 3Q-15 19 -40 13Q-48 9 -48 0Z','#ffedb1',ink,2)+
      line('M11 -14L8 17M26 -17L24 17M42 -15L39 13','#b65845',6);
 }
 function arm(){
   const body=shape('M158 235L160 167L137 152L139 115Q172 93 209 98Q257 92 281 115L283 152L258 165L261 235Z','url(#ru-green)')+
    box(173,149,76,73,6,'#5d9eca',ink,3)+line('M186 154L176 109M236 154L244 109','#5585a9',14)+
    box(158,207,103,54,12,'#548cc5',ink,4)+line('M210 239V261',ink,4)+put('blossom',211,183,1.52);
   return many(2,i=>`<g transform="translate(${i?420:0} 0) scale(${i?-1:1} 1)">
      ${shape('M157 122L49 125L32 112Q24 109 26 118L31 126H18Q10 126 13 133Q3 141 17 145Q17 154 33 153L55 148L157 150Z','#ffdaa3',ink,3)}
      ${box(171,250,24,38,8,'#ffdaa3',ink,3)}${box(151,274,51,24,11,'url(#ru-pink)',ink,3)}
    </g>`)+body+oval(210,62,67,59,ink)+oval(210,70,57,48,'#ffdbb4')+
    path('M152 73Q143 18 210 9Q275 9 267 69Q241 55 232 34Q215 52 185 53L191 41Q170 63 152 73',ink)+
    oval(188,77,5,8,ink)+oval(231,77,5,8,ink)+oval(174,88,8,4,'#ff9594')+oval(245,88,8,4,'#ff9594')+
    line('M199 90Q210 101 221 90',ink,3)+put('blossom',157,41,1.31);
 }
 function footprint(){
   return shape('M45 150C45 89 90 70 135 92Q185 113 221 87Q292 35 365 121Q384 151 360 194Q325 247 240 225Q174 208 133 216Q45 235 45 150Z','url(#ru-skin)','#a66546',4)+
     many(5,i=>line('M'+(294+i*3)+' '+(99+i*27)+'q12 15 39 17','#d3926f',4))+
     line('M111 115Q88 135 105 176M230 122Q245 147 234 190','#d9926c',4);
 }
 function bodyArt(i){
   if(i===0)return hand();
   if(i===1)return g(105,207,shoe())+g(334,100,shoe(),1,-3)+
     line('M133 126L208 92M208 92L190 91M208 92L197 109','#4f9c91',6);
   if(i===2)return arm();
   return footprint();
 }
 function endpoints(i,selected=[]){
   const pts=rulerLab.body[i].points;
   return selected.length===2?measure(...pts[selected[0]],...pts[selected[1]],'#247c84'):'';
 }
 function detail(i,mark=true){
   return svg('-22 -12 464 337',bodyArt(i)+(mark?endpoints(i,rulerLab.body[i].pair):''));
 }
 function bodyPanel(p){
   const b=rulerLab.body[p.part],zoom=.97,x0=92,y0=24;
   const spots=b.points.map(([x,y],j)=>button('ruler-point-'+j,j+1,'ru-dot',
      `style="left:${x0+x*zoom}px;top:${y0+y*zoom}px" aria-label="标记 ${j+1}" aria-pressed="${p.selected.includes(j)}"`)).join('');
   const words=[
     ['一拃','张开手掌','找大拇指尖和中指尖'],
     ['一步','自然地走一步','找前后两个脚跟'],
     ['一庹','把手臂向两侧平伸','找两个中指尖'],
     ['一脚','不用穿鞋','找脚跟和最长脚趾的前端']
   ][p.part];
   return svg('0 0 1080 342',box(0,0,1080,342,25,'url(#ru-square)')+
     g(x0,y0,bodyArt(p.part)+endpoints(p.part,p.selected),zoom)+
     box(579,37,443,261,23,'url(#ru-white)','#d7a45d',4)+
     line('M619 152H977','#edd59c',3)+put('blossom',623,80,1.4)+put('blossom',981,80,1.4)+
     label(801,114,words[0],51,leaf)+label(801,201,words[1],29)+label(801,251,words[2],26))+
     spots;
 }
 function counting(s){
   const p=s.p,example=p.kind==='count',n=example?p.sample:s.count;
   const w=540,h=268;
   let art=box(17,32,w-34,183,13,'url(#ru-wood)',ink,4)+many(4,i=>line('M27 '+(69+i*35)+'H513','#dc904e',2))+
     many(2,i=>box(54+i*392,215,39,36,7,'#bd734e',ink,3))+
     label(270,90,rulerLab.targets[s.object],26);
   if(s.object===1)art=box(17,32,w-34,186,14,'url(#ru-green)',ink,4)+box(26,38,22,173,4,'#489467')+
     label(267,98,'数 学',35)+put('blossom',466,79,1.6);
   if((!example||s.demo)&&p.kind!=='verify'){
     const unit=462/n;
     const scale=Math.min(.338,unit/435);
     art+=many(n,i=>g(39+i*unit,156,box(0,-15,unit-2,33,5,i%2?'#67b5a4':'#f5d55a',ink,2.5)+
       (example?g(unit/2-209*scale,-44,hand(),scale):label(unit/2,9,s.cm[0],Math.min(24,unit*.49)))));
   }else if(p.kind==='verify'&&s.demo){
     const len=p.sample;
     art+=box(3,156,534,65,8,'url(#ru-rule)',ink,4)+
       many(len+1,i=>line('M'+(17+i*506/len)+' 158v'+(i%5?10:18),ink,1.5))+
       label(19,203,0,25)+label(270,204,'厘米',22)+label(521,204,len,24,red,'end')+
       dash(523,95,523,176,red)+dash(17,95,17,176,red);
   }else art+=measure(39,159,495,159,blue)+label(267,143,'从左端量到右端',21);
   return svg('0 0 '+w+' '+h,art);
 }
 return {background,scale,useScale,segment,edge,bridge,quiz,bodyPanel,detail,counting};
})();

function openRuler(unit,stage){
 const R=rulerLab,A=rulerArt,s=R.create(unit,stage,progress.ruler);
 if(!s)return false;
 const events=new AbortController(),opt={signal:events.signal};
 let closed=false,held=null,preventClick=false;
 const active=()=>!closed&&mode==='ruler'&&!document.hidden&&sheet.hidden&&
   (typeof systemActive==='undefined'||systemActive);
 const btn=(key,caption,css='white',attr='')=>button('ruler-'+key,caption,css,attr);
 const field=kind=>['record','span','count','estimateCm','verify'].includes(kind);
 const tool=kind=>['zero','draw','read'].includes(kind);
 const controlPad=()=>
   btn('minus','←','white ru-arrow','aria-label="向左"')+btn('plus','→','white ru-arrow','aria-label="向右"');
 const reset=()=>btn('reset','重来');
 const confirm=(title='确定')=>btn('check',title,'go');
 function choice(p){
   return p.choices.map((text,k)=>btn('pick-'+k,
     '<b>'+(k+1)+'</b>'+(p.kind==='read'||p.kind==='difference'?text+' 厘米':text),'white ru-choice')).join('');
 }
 function entry(p){
   const measuring=p.kind==='record'||p.kind==='span';
   const count=p.kind==='count',solve=p.kind==='estimateCm';
   const graphic=measuring?A.detail(p.part):A.counting(s);
   const suffix=count?'拃':'厘米';
   const sample=s.demo&&measuring;
   const objects=count&&!s.demo?'<nav class="ru-targets">'+R.targets.map((text,i)=>
     btn('target-'+i,text,'white','aria-pressed="'+(i===s.object)+'"')).join('')+'</nav>':'';
   let explain='从 0 刻度量起，记下最接近的整厘米。';
   if(p.reused)explain='这是上次的记录。直接确认，或输入新的数值。';
   if(sample)explain='示范记录　'+R.body[p.part].name+'约 '+p.sample+' 厘米';
   if(count)explain=s.demo?'数清手掌的个数。':'量一量，大约是几拃？选不超过 12 拃的物品。';
   if(solve)explain='一拃约 '+s.cm[0]+' 厘米，一共 '+s.count+' 拃。';
   if(p.kind==='verify')explain='上一步估计长 '+s.cm[0]*s.count+' 厘米。';
   const keys=[1,2,3,4,5,6,7,8,9,'clear',0,'erase'].map(k=>
     btn(typeof k==='number'?'digit-'+k:k,k==='clear'?'清空':k==='erase'?'退格':k,'white ru-key')).join('');
   return `<div class="ru-sheet">
     <div class="ru-observe"><b>${s.demo?'小猫示范　不保存':'我的调查　实测记录'}</b>
       ${objects}<div>${graphic}</div><p>${explain}</p>
     </div>
     <div class="ru-entry">
       <div class="ru-field"><strong id="ru-value">${s.value||'？'}</strong> ${suffix}</div>
       <div class="ru-pad">${keys}</div>${confirm(solve?'算好了':'记下来')}
     </div>
   </div>`;
 }
 function modePanel(){
   const left='<span>'+A.detail(0)+'</span><b>我来实测</b><small>准备直尺或卷尺，记录只留在本机</small>';
   const right='<span>'+companion()+'</span><b>跟小猫练习</b><small>用示范数据，不会改动自己的记录</small>';
   return '<div class="ru-mode">'+btn('real',left,'ru-path')+btn('demo',right,'ru-path')+'</div>';
 }
 function materials(){
   const p=s.p;
   if(field(p.kind)&&!s.ready)return [entry(p),'','ru-long'];
   let art='',buttons='';
   switch(p.kind){
    case 'zero':case 'read':case 'draw':{
      const slide=p.kind==='zero'&&!p.locked;
      const label=slide?'拖动尺子':p.kind==='draw'?'终点刻度':'小旗刻度';
      const place=slide?'对准 0':label+'　'+p.flag;
      const title=slide?'对齐了':p.kind==='draw'?'画好了':'量好了';
      art=`<div id="ru-scale" data-ruler="tool" role="slider" tabindex="0" aria-label="${label}" aria-valuemin="${slide?45:p.start||0}" aria-valuemax="${slide?325:p.kind==='zero'?10:14}" aria-valuenow="${slide?p.zero:p.flag}">${A.scale(p)}</div>`;
      if(p.kind==='read'&&p.flag===p.start+p.len)buttons=choice(p);
      else buttons=reset()+controlPad()+'<strong class="ru-read">'+place+'</strong>'+confirm(title);
      break;
    }
    case 'segment':
      art='<div class="ru-lines">'+p.choices.map((kind,i)=>btn('pick-'+i,
        A.segment(kind)+'<b>'+(i+1)+'</b>','ru-option',`aria-label="第 ${i+1} 条"`)).join('')+'</div>';
      buttons='<span>点图选择，也可以按数字 1、2、3</span>';break;
    case 'edge':case 'points':
      art=p.kind==='edge'?A.edge(p):A.bodyPanel(p);
      buttons=reset()+'<strong class="ru-read">选了 '+p.selected.length+(p.kind==='edge'?' 条边':' 个点')+'</strong>'+confirm();break;
    case 'bridge':
      art=A.bridge(p);
      buttons=btn('undo','撤回','white',p.parts.length?'':'disabled')+
       p.sizes.map((n,i)=>btn('piece-'+n,'<b>'+(i+1)+'</b>'+n+' 厘米','white ru-piece',`data-piece="${n}"`)).join('')+
       '<strong class="ru-read">已铺 '+R.sum(p)+' 厘米</strong>';break;
    case 'quiz':art=A.quiz(p);buttons=choice(p);break;
    case 'mode':
      art=modePanel();buttons='<span>屏幕上是放大的示意图，不能用来量实物。</span>';break;
    case 'compare':
      art='<div class="ru-records">'+p.choices.map((part,i)=>btn('pick-'+i,
        '<span>'+A.detail(part,false)+'</span><b>'+(i+1)+'　'+R.body[part].name+'</b><small>'+s.cm[part]+' 厘米</small>','ru-option')).join('')+'</div>';
      buttons='<span>'+(s.demo?'这是示范数据，点最大的数。':'这是你自己量的，点最长的身体尺。')+'</span>';break;
    case 'estimateCm':case 'difference':{
      const estimate=s.cm[0]*s.count;
      art='<div class="ru-report"><div>'+A.counting(s)+'</div><section><b>'+R.targets[s.object]+'</b>'+
        '<p>'+s.count+' 拃，每拃约 '+s.cm[0]+' 厘米</p>'+
        '<strong>估计　'+estimate+' 厘米</strong>'+
        (p.kind==='difference'?'<strong>实测　'+s.actual+' 厘米</strong>':'')+'</section></div>';
      if(p.kind==='difference')buttons=choice(p);
      break;
    }
   }
   if(s.ready)buttons='<b class="ru-yay">做好啦！</b>'+btn('next','继续'+icon('arrow'),'go');
   return [art,buttons,''];
 }
 function notice(){
   const tip=$('ru-hint');
   tip.textContent=R.tip(s);tip.classList.toggle('wrong',s.error);tip.classList.toggle('right',s.ready);
 }
 function paint(){
   const [panel,toolbar,tall]=materials();
   const area=$('ru-work');
   const previous=s.p.kind==='bridge'?parseFloat($('ru-builder')?.style.left):NaN;
   const focus=document.activeElement?.dataset?.act;
   $('ru-task').textContent=s.p.title;
   $('ru-buddy').classList.toggle('is-petted',s.ready);
   $('ru-meter').innerHTML=many(s.plan.length,i=>'<i class="'+(i<s.index||i===s.index&&s.ready?'done':i===s.index?'here':'')+'">'+(i+1)+'</i>');
   area.innerHTML=`<div id="ru-table" class="${tall}">${panel}</div>${toolbar?'<div id="ru-bar">'+toolbar+'</div>':''}`;
   if(Number.isFinite(previous)&&typeof reduce!=='undefined'&&!reduce){
     const kitty=$('ru-builder'),dx=previous-parseFloat(kitty.style.left);
     if(dx)kitty.animate([
       {transform:'translateX('+dx+'px)'},
       {transform:'translate('+dx*.47+'px,-47px) rotate('+(dx>0?-12:12)+'deg)'},
       {transform:'translateY(4px) scale(1.1,.88)',offset:.84},
       {transform:'none'}
     ],{duration:480,easing:'ease-in-out'});
   }
   if(focus?.startsWith('ruler-'))area.querySelector('[data-act="'+focus+'"]')?.focus({preventScroll:true});
   notice();
 }
 function close(){
   if(closed)return;
   closed=true;held=null;events.abort();
   if(globalThis.rulerAction===action)globalThis.rulerAction=null;
   if(globalThis.finishIsland===close)globalThis.finishIsland=null;
 }
 function handle(result){
   if(!result)return;
   if(result==='done'){
     const rating=R.stars(s);
     if(!s.demo&&(s.id===4||s.id===5)){
       const cm=s.id===4?s.cm.slice():s.own.slice();
       cm[0]=s.cm[0];progress.ruler={cm};save();
     }
     // 最后一题同步结算，不让动画回调在返回或切后台后触发第二次。
     close();
     globalThis.finishLesson(unit,stage,rating);
     return;
   }
   if(result==='miss'||result==='hint'){
     sound.play('hint');notice();
     if(['zero','draw','read'].includes(s.p.kind))talk('rulerHint');
     return;
   }
   if(result==='right'){
     burst(610,365,19,148);sound.play('bloom');talk('rulerRight');
   }else if(result==='align'){
     burst(60+s.p.at,405,12,57);sound.play('drop',4);
   }else sound.play(result==='next'?'tap':'drop',s.index+1);
   paint();
 }
 function action(a){
   if(closed||typeof a!=='string')return false;
   if(a==='escape'||a==='ruler-back'){
     close();globalThis.openBook(unit);return true;
   }
   if(!a.startsWith('ruler-'))return false;
   if(!active())return true;
   const k=a.slice(6);
   if(k==='help'){
     $('ru-buddy').classList.toggle('is-petted',true);
     guide('ruler'+s.id);return true;
   }
   if(held)return true;
   handle(R.step(s,k));return true;
 }
 function local(e){
   const r=$('ru-table').getBoundingClientRect();
   return {x:1080*(e.clientX-r.left)/r.width,y:342*(e.clientY-r.top)/r.height};
 }
 function moveTool(e){
   if(!held||held.id!==e.pointerId||!active())return;
   const {x,y}=local(e),p=s.p;
   if(held.size){
     if(Math.hypot(x-held.x,y-held.y)<10&&!preventClick)return;
     preventClick=true;
     const ghost=$('ru-ghost');ghost.hidden=false;
     ghost.textContent=held.size+' 厘米';ghost.style.transform=`translate(${x-68}px,${y-35}px)`;
     return;
   }
   const prev=held.slide?p.zero:p.flag;
   R.setTool(s,held.slide?Math.round(held.zero+x-held.x):A.useScale(p,x-held.grip));
   if(prev!==(held.slide?p.zero:p.flag)){
     if(!held.slide)sound.play('drop',p.flag%6+1);
     $('ru-scale').innerHTML=A.scale(p);
     $('ru-scale').setAttribute('aria-valuenow',held.slide?p.zero:p.flag);
     notice();
   }
 }
 function down(e){
   if(!active()||held||e.button!==0||!e.isPrimary)return;
   preventClick=false;
   if(s.ready)return;
   const target=e.target.closest('[data-ruler],[data-piece]');if(!target)return;
   const {x,y}=local(e),slide=s.p.kind==='zero'&&!s.p.locked;
   const size=Number(target.dataset.piece);
   const offset=s.p.kind==='draw'?(A.useScale(s.p,x)-s.p.flag)*70:0;
   const grip=offset>=0&&offset<91&&Math.abs(97-y-offset*.93)<24?offset:0;
   held={id:e.pointerId,x,y,slide,size,zero:s.p.zero,grip};
   if(!size){e.preventDefault();$('ru-lab').setPointerCapture(e.pointerId);moveTool(e)}
   else target.setPointerCapture(e.pointerId);
 }
 function up(e){
   if(!held||held.id!==e.pointerId)return;
   if(e.type==='pointerup')moveTool(e);
   const {size,slide}=held;held=null;
   $('ru-ghost').hidden=true;
   if(!active())return;
   if(e.type!=='pointerup'){paint();return}
   if(size){
     const {x,y}=local(e);
     if(preventClick&&x>=0&&x<=1080&&y>=0&&y<=342)action('ruler-piece-'+size);
   }else if(slide){
     const result=R.align(s);
     if(result==='align')handle(result);else paint();
   }else paint();
 }
 function keyboard(e){
   if(!active()||held||e.altKey||e.ctrlKey||e.metaKey)return;
   const p=s.p,key=e.key;
   let command='';
   if(s.ready&&['Enter',' '].includes(key))command='next';
   else if(!s.ready){
     if(['Enter',' '].includes(key)){
       if(e.target?.closest?.('button'))return;
       command='check';
     }else if(tool(p.kind)&&['ArrowLeft','ArrowRight'].includes(key))command=key==='ArrowLeft'?'minus':'plus';
     else if(key==='Backspace')command=field(p.kind)?'erase':p.kind==='bridge'?'undo':'reset';
     else if(/^[0-9]$/.test(key)){
       const index=Number(key)-1;
       if(field(p.kind))command='digit-'+key;
       else if(p.kind==='mode'&&(key==='1'||key==='2'))command=key==='1'?'real':'demo';
       else if(p.kind==='bridge'&&p.sizes[index])command='piece-'+p.sizes[index];
       else if(['edge','points'].includes(p.kind)&&index>=0&&index<=3)command='point-'+index;
       else if(p.choices?.[index]!==undefined)command='pick-'+index;
     }
   }
   if(!command)return;
   e.preventDefault();
   if(!e.repeat||key.startsWith('Arrow'))action('ruler-'+command);
 }
 swap('ruler',`<section id="ru-lab">
   <div class="ru-bg">${A.background()}</div>
   ${back('ruler-back','回到探险手册')}
   <header class="ru-title"><b>${R.names[s.id]}</b><span id="ru-meter"></span></header>
   <div class="ru-say"><h2 id="ru-task"></h2><p id="ru-hint" role="status"></p></div>
   ${btn('help',companion(),'ru-buddy','id="ru-buddy" aria-label="请小猫再讲一次"')}
   <section id="ru-work"></section><span id="ru-ghost" hidden></span>
 </section>`);
 globalThis.rulerAction=action;globalThis.finishIsland=close;
 const root=$('ru-lab');
 root.addEventListener('pointerdown',down,opt);
 root.addEventListener('pointermove',moveTool,opt);
 for(const event of ['pointercancel','pointerup','lostpointercapture'])root.addEventListener(event,up,opt);
 root.addEventListener('click',e=>{
   if(preventClick&&e.detail){e.stopPropagation();e.preventDefault();preventClick=false}
 },{capture:true,signal:events.signal});
 addEventListener('keydown',keyboard,opt);
 document.addEventListener('visibilitychange',()=>{held=null;$('ru-ghost').hidden=true},opt);
 paint();guide('ruler'+s.id);
 return true;
}
