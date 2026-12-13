// 湖畔游园会：以触摸动作完成运算。每种游戏三轮，共享音效、暂停和结算。
const fairRules=(()=>{
 const names={mul:'弹跳果园',div:'小鱼分餐',table:'糖串小火车',remain:'旋转小船',times:'彩虹弹弓'};
 const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
 const cakeCell=i=>[188+i%5*206,259+Math.floor(i/5)*132];
 const lane=(q,i)=>600+(i-(q.groups-1)/2)*(q.groups===2?413:831/(q.groups-1));
 const pull=k=>345-43*k;
 const landing=k=>345+k*124;
 const power=t=>6-Math.abs(5-Math.floor(t/470)%10);
 const turn=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
 const paths=[
   [0,1,6,5,10,11,12,7,8],
   [5,0,1,2,7,12,13,8,9],
   [10,11,6,7,2,3,4,9,14],
   [6,1,2,7,8,13,14,9,4],
   [2,1,0,5,6,11,12,13,8]
 ];
 function plan(id,r,seed){
   const n=seed+11*r;
   if(id==='mul'){
     const one=2+r+seed%3,groups=2+r;
     return {one,groups,total:one*groups};
   }
   if(id==='div'){
     const groups=2+r+n%2,one=2+n%3;
     return {groups,one,total:groups*one};
   }
   if(id==='table'){
     const one=7+(seed+r)%3;
     const route=paths[n%paths.length].map(k=>(n%2?4-k%5:k%5)+5*(n%4>=2?2-Math.floor(k/5):Math.floor(k/5)));
     if(n%7<3)route.reverse();
     const cells=Array.from({length:15},(_,i)=>{
       const step=route.indexOf(i);
       return step!==-1?one*(step+1):one*(1+(5*i+n)%9)+(i%2?1:-1);
     });
     return {one,route,cells};
   }
   if(id==='remain'){
     const one=3+n%3,groups=2+n%2,left=r===0?1:r===1?1+n%(one-1):n%(one-1);
     return {one,groups,total:one*groups+left,left};
   }
   const one=2+n%4,groups=2+r+seed%3;
   return {one,groups,total:one*groups};
 }
 function fresh(q){
   return {level:1,count:0,lane:0,plates:Array(q.groups||0).fill(0),history:[],step:0,aboard:0,arrived:false};
 }
 const head=(q,m)=>q.route[m.step];
 const rest=(q,m)=>q.total-m.count*q.one-m.aboard;
 function checkpoint(q,m,k){
   if(!Number.isInteger(k)||!q.cells[k]||m.step===8)return false;
   const [x,y]=cakeCell(k),[cx,cy]=cakeCell(head(q,m));
   if(x!==cx&&y!==cy||Math.abs(x-cx)>206||Math.abs(y-cy)>145)return false;
   if(q.cells[k]!==q.one*(m.step+2))return false;
   m.step++;return true;
 }
 function feed(q,m,i){
   if(!Number.isInteger(i)||i<0||i>=q.groups||m.history.length===q.total||m.plates[i]>=6)return false;
   m.lane=i;m.history.push(i);m.plates[i]++;return true;
 }
 function take(q,m,i){
   const j=m.history.lastIndexOf(i);
   if(j<0)return false;
   m.history.splice(j,1);m.plates[i]--;m.lane=i;return true;
 }
 function wheel(q,m,delta){
   m.aboard=clamp(m.aboard+delta,0,Math.min(6,q.total-m.count*q.one));return m.aboard;
 }
 function done(id,q,m){
   if(id==='mul')return m.count===q.groups;
   if(id==='div')return m.plates.length===q.groups&&m.plates.every(n=>n===q.one);
   if(id==='table')return m.step===8;
   if(id==='remain')return m.aboard===0&&rest(q,m)<q.one;
   return m.arrived;
 }
 return {names,clamp,cakeCell,lane,pull,landing,power,turn,plan,fresh,head,rest,checkpoint,feed,take,wheel,done};
})();

const fairArt=(()=>{
 const F=fairRules;
 const label=(x,y,t,size=27,c='#683c2a')=>'<text x="'+x+'" y="'+y+'" text-anchor="middle" dominant-baseline="central" fill="'+c+'" font-size="'+size+'" font-weight="900">'+t+'</text>';
 const at=(x,y,body,attr='')=>'<g transform="translate('+x+' '+y+')" '+attr+'>'+body+'</g>';
 const box=(x,y,w,h,r,fill,stroke='none',sw=3)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+sw+'"/>';
 const plaque=(x,y,w,t,c='#fff6d7',fg='#7d3f2f')=>box(x-w/2,y-27,w,60,27,'#975238')+box(x-w/2,y-29,w,56,26,c,'#8a5034')+label(x,y-1,t,26,fg);
 function cat(x,y,k=1){
   return at(x,y,'<g id="fa-kitty"><g transform="scale('+k+') translate(-100 -188)">'+catPose(progress.hat,progress.style,false)+'</g></g>');
 }
 const symbols=()=>'<defs>'+
   grad('fa-apple','#ffb16d','#ff584e','#db3559')+grad('fa-water','#9df3e6','#51d2d8','#229bbd')+
   grad('fa-sky','#74d7f3','#d1f4ec','#fff0ae')+grad('fa-hill','#9ded91','#49bd8b')+
   grad('fa-petal','#ffebc2','#ffa9b8','#fc7ea1')+grad('fa-wood','#ffd486','#e78d4f')+
   '<g id="fa-apple-icon">'+line('M-1 -12Q-4 -21 5 -26','#97562f',4)+
     path('M-1 -17Q-7 -33 -22 -24Q-20 -13 -1 -17','#3a965a')+
     '<path d="M0 -14C-28 -28 -29 11 -13 20Q-6 25 0 21Q12 26 19 11C28 -6 19 -24 0 -14" fill="url(#fa-apple)" stroke="#ac3943" stroke-width="2.5"/>'+
     oval(-11,-6,4,6,'#fff0b6')+'</g>'+
   '<g id="fa-fish">'+path('M-15 -3Q-34 -20 -33 0Q-35 17 -14 4','#e36e3d')+
     path('M-5 -10Q-8 -29 9 -12M-4 10Q-8 28 12 10','#de6643')+
     oval(2,0,23,15,'#a14530')+oval(2,-1,21,13,'#ff9846')+oval(6,6,14,5,'#ffd283')+
     line('M-6 -9Q-11 -1 -6 9M1 -11Q-4 -2 2 11','#fff2cc',4)+oval(13,-3,3.6,4,'#584039')+oval(14,-4,1.2,1.2,'white')+'</g>'+
   '<g id="fa-kitten">'+oval(0,15,21,7,'#a46a50')+oval(0,13,20,7,'#fff0bd')+
     path('M-21 1Q-26 -31 -19 -26L-3 -16H3L19 -26Q26 -31 21 1Z','#b8643c')+
     path('M-18 -9L-19 -22L-6 -13M18 -9L19 -22L6 -13','#ffa590')+
     oval(0,-1,23,17,'#b8643c')+oval(0,-1,21.5,15.5,'#ffbc5f')+oval(0,6,13,8,'#fff8e3')+
     oval(-9,-2,2.8,3.7,'#583935')+oval(9,-2,2.8,3.7,'#583935')+oval(0,3,2.5,2,'#bd624f')+
     oval(15,4,3.5,2.3,'#f78069')+oval(-15,4,3.5,2.3,'#f78069')+
     line('M-4 6Q-2 9 0 6Q2 9 4 6','#9b5e4c',1.5)+'</g>'+
   '<g id="fa-candy">'+path('M0 0L-31 -17L-27 0L-31 17ZM0 0L31 -17L27 0L31 17Z','#dc5375')+
     oval(0,0,18,18,'#c25965')+oval(0,-1,16,15,'#fff3bd')+
     line('M0 0Q9 -4 2 -10Q-13 -14 -12 0Q-10 17 8 11','#ee658a',5)+'</g>'+
   '<g id="fa-wave">'+line('M-15 0Q0 5 15 0','#b6ffff',4)+'</g></defs>';
 function backdrop(id){
   const pond=id==='remain'||id==='div',pink=id==='table';
   return svg('0 0 1200 750',symbols()+box(0,0,1200,750,0,pink?'#ffbdca':'url(#fa-sky)')+
     oval(1045,184,83,83,'#ffefac')+oval(1045,184,66,66,'#fff5cd')+
     '<g class="fa-float">'+put('cloud',106,172,.99)+put('cloud',1011,216,.79)+put('cloud',292,137,.43)+put('cloud',787,124,.46)+'</g>'+
     many(6,i=>oval(i*260-44,458,256,157+(i*33)%80,pink?'#ea93b3':'#80d4a7'))+
     many(5,i=>oval(i*294-32,473,234,158+(i*54)%87,pink?'#ffd99b':'url(#fa-hill)'))+
     (id==='times'?many(4,i=>'<path d="M632 356Q847 '+(-84+i*31)+' 1124 350" fill="none" stroke="'+['#ff9ca5','#ffdb68','#fffbea','#8eeddb'][i]+'" stroke-width="14"/>'):'')+
     put('tree',25,390,1.62,-11)+put('tree',1136,339,1.04,8)+put('tree',1170,437,1.74,7)+
     (pond?put('tower',1038,304,.85)+box(0,311,1200,440,0,'url(#fa-water)')+
       many(55,i=>put('fa-wave',i*117%1200,332+i*73%386,.45+i%6*.09))+
       many(9,i=>put('pad',i*157,660+27*Math.sin(i),.86)+put('lotus',i*157+22,642+27*Math.sin(i),.79)):
       oval(582,750,1143,395,pink?'#fff0bb':'url(#grass)')+
       oval(596,634,668,147,pink?'#ffc893':'#ffe7a9')+
       many(22,i=>put('blossom',i*59,490+(i*89)%224,.55+i%4*.26)))+
     many(2,i=>at(i*1170+7,567,put('twig',0,57,1.45)+put('twig',22,88,1.12,23)+put('blossom',18,33,.84)))+
     many(8,i=>put('spark',65+i*161,168+Math.sin(1.2*i)*20,.66)));
 }
 function layout(id){
   return '<section id="fair" class="fa-'+id+'"><div class="fa-world">'+backdrop(id)+'</div>'+
     '<div id="fa-board" tabindex="0" aria-label="'+F.names[id]+'操作场"></div>'+
     back('bk-return','回手册')+button('fair-reset','重来','white fa-reset')+
     '<header><h1>'+F.names[id]+'</h1><span id="fa-stage"></span></header>'+
     '<div id="fa-goal"></div><footer>'+button('fair-hint','提示','white')+
     '<p role="status" id="fa-msg"></p><div id="fa-tools"></div></footer></section>';
 }
 function orchard(q,m){
   const left=90,fy=i=>436-i*47;
   return svg('0 0 1200 750',
     many(2,i=>at(i?790:369,501,oval(0,7,79,15,'#42925f77')+
       line('M0 0Q25 -118 -2 -223','#975836',35)+line('M0 -143L'+(i?-88:88)+' -222','#995737',18)+
       oval(0,-251,136,86,'#2f955d')+oval(5,-271,152,84,'#5ebf64')+oval(-5,-305,96,63,'#a7df65')+
       put('twig',0,-321,.82)+put('blossom',65,-280)+put('blossom',-80,-251,.79)))+
     box(left,235,273,300,33,'#995336')+box(left,227,273,300,33,'#fff1bd','#97543b',5)+
     plaque(227,227,212,'果园订单','#ffcd67')+label(226,287,'每棵摘 '+q.one+' 个',30)+
     many(6,i=>at(148+78*(i%3),344+Math.floor(i/3)*67,
       box(-31,-27,62,55,15,i<m.count?'#ffe0a1':'#f6d697','#d79860',2)+
       (i<m.count?many(q.one,j=>put('fa-apple-icon',(j%3-1)*17,j<3?-8:11,.34)):label(0,0,i+1,22,'#a76635'))))+
     plaque(227,483,218,'摘了 '+m.count*q.one+' 个','#b4efc0','#22604d')+
     box(518,183,164,359,76,'#fffaf0a0','#ffffed',5)+
     many(6,i=>at(600,fy(i),
       oval(0,0,29,23,i<m.level?'#fff983':'#eda45838')+
       '<g id="fa-fruit-'+i+'" opacity="'+(i<m.level?1:.46)+'">'+put('fa-apple-icon',0,0,i<m.level?.94:.82)+'</g>'+
       label(-46,0,i+1,22,'#85432d')))+
     oval(599,581,133,20,'#be744e44')+line('M569 573L630 567L569 560L630 552L569 545L630 538','#8f5540',7)+
     box(485,573,230,21,10,'#97493c')+box(495,526,210,29,15,'#b94747')+box(493,519,214,25,14,'#ffcd43','#924525',4)+
     cat(600,529,.46)+
     box(821,243,259,241,44,'#985139')+box(821,236,259,241,44,'#fff6d9','#91522f',5)+
     label(950,275,'跳跃高度',27)+
     many(6,i=>box(859+i*31,368-i*10,24,32+i*10,8,i<m.level?'#21af8a':'#f1d5a1'))+
     label(950,440,'摘 '+m.level+' 个',34,'#197766')+put('twig',1093,498,1.47,21)+put('blossom',1074,461,1.15));
 }
 function dining(q,m){
   return svg('0 0 1200 750',
     box(0,498,1200,120,3,'url(#fa-wood)')+
     many(16,i=>line('M'+(80*i)+' 498l'+(i-7)*3+' 120','#c87e4c',4))+
     many(q.groups,i=>{
       const selected=i===m.lane,n=m.plates[i],x=F.lane(q,i);
       return at(x,0,oval(0,387,84,15,selected?'#fffa96':'#6ab3bf')+
         line('M-75 377Q0 343 75 377',selected?'#fff7bf':'#d5fff7',5)+
         '<g id="fa-swim-'+i+'"><g class="fa-swim" style="animation-delay:-'+i*.3+'s">'+put('fa-fish',0,263,1.54,-13)+
         put('spark',56,227,.75)+'</g></g>'+
         oval(0,548,100,42,'#985b3f66')+oval(0,539,95,43,selected?'#cb6d2e':'#438bb1')+
         oval(0,531,96,41,selected?'#ffd45d':'#c9f9fb')+oval(0,531,83,32,'#fff9d9')+
         many(n,j=>put('fa-fish',(j%3-1)*47,j<3?520:543,.71))+
         plaque(0,592,113,n+' 条',selected?'#ffea8d':'#fff9e2'));
     })+
     at(F.lane(q,m.lane),485,oval(0,0,72,13,'#155d7666')+cat(0,0,.62)+
       line('M35 -19L63 -80','#AC6433',8)+oval(64,-77,26,13,'#fff9c9')+oval(64,-77,22,8,'#73c8c7'),'id="fa-runner"')+
     plaque(600,187,240,'还剩 '+(q.total-m.history.length)+' 条','#e0fbff','#146454'));
 }
 function station(q,m){
   const point=i=>F.cakeCell(i).join(' ');
   const ties=many(15,i=>(i%5<4?'M'+point(i)+'L'+point(i+1):'')+(i<10?'M'+point(i)+'L'+point(i+5):''));
   const trail=q.route.slice(0,m.step+1).map(point);
   const top=F.cakeCell(F.head(q,m));
   const [px,py]=F.cakeCell(q.route[Math.max(0,m.step-1)]);
   return svg('0 0 1200 750',
     line(ties,'#a05f40',23)+line(ties,'#ffd795',16)+
     '<path fill="none" stroke="#9f6449" stroke-width="10" stroke-dasharray="4 12" d="'+ties+'"/>'+
     (m.step?line('M'+trail.join('L'),'#217e71',30)+line('M'+trail.join('L'),'#72ebbd',19):'')+
     q.cells.map((n,i)=>{
       const past=q.route.slice(0,m.step).includes(i),here=F.head(q,m)===i;
       return at(...F.cakeCell(i),oval(0,10,79,51,'#994d46')+
         oval(0,4,79,50,here?'#ffbc41':past?'#45bd93':'#e68a89')+
         oval(0,-1,77,47,here?'#ffea82':past?'#d1fcaa':'#fff6d4')+
         (past?put('fa-candy',0,-18,.84):'')+
         label(0,past||here?17:0,n,past||here?26:39,past?'#267360':'#743839'));
     }).join('')+
     at(...top,'<g class="fa-train" style="--fx:'+(px-top[0])+'px;--fy:'+(py-top[1])+'px">'+
       cat(0,-16,.39)+box(-53,-43,106,33,9,'#e86b57','#843a36')+put('fa-candy',0,-28,.73)+
       oval(-33,-9,9,9,'#76413a')+oval(33,-9,9,9,'#76413a')+'</g>')+
     plaque(600,601,465,m.step===8?'糖果装好啦！':'下一站　'+q.one+' × '+(m.step+2),'#fff2bd'));
 }
 function marina(q,m){
   const left=F.rest(q,m);
   const ring=many(8,i=>'<g transform="rotate('+45*i+')">'+
     line('M0 -86V-188','#874b32',24)+line('M0 -86V-184','#ffc474',15)+
     oval(0,-182,22,22,'#9e4933')+oval(0,-184,19,19,i%2?'#e35b55':'#ffbc39')+oval(-5,-190,6,4,'#ffe699')+'</g>');
   const raft=oval(0,131,232,21,'#126c8659')+
     path('M-254 47Q-215 134 -161 134H168Q228 131 254 47Z','#8c4732')+
     path('M-238 56Q-205 118 -155 118H150Q205 121 240 56Z','#e8925c')+
     line('M-206 82H209','#ffbf73',12)+
     box(-255,22,510,47,20,'url(#fa-wood)','#914b31',5)+
     many(6,i=>at((i-2.5)*77,0,box(-33,-43,66,73,11,i<q.one?'#fff4ba':'#efa570','#af6741',3)+
       (i<m.aboard?put('fa-kitten',0,-16,1.05):i<q.one?label(0,-8,i+1,25,'#a3633f'):'')))+
     plaque(0,97,219,'船上 '+m.aboard+' 位','#fff4bc');
   return svg('0 0 1200 750',
     box(555,218,564,163,27,'#9c5632')+box(554,207,565,162,27,'url(#fa-wood)','#8f4732',4)+
     many(2,i=>line('M567 '+(272+i*55)+'H1105','#c57942',4))+
     many(left,i=>put('fa-kitten',584+55*(i%10),267+Math.floor(i/10)*59,.9))+
     plaque(831,205,255,'岸上 '+left+' 位','#fff8c7')+
     at(288,383,oval(0,19,193,193,'#854430')+oval(0,5,195,195,'#ffe2a1')+
       oval(0,0,174,174,'#32989a')+
       '<g transform="rotate('+m.aboard*45+')">'+ring+oval(0,-181,13,13,'#fff5be')+'</g>'+
       oval(0,0,106,106,'#914537')+oval(0,-4,97,97,'#fdedbf')+cat(0,18,.55)+
       label(0,52,'转一格',25)+
       line('M-143 -72Q-58 -194 68 -140','#fff8bd',8)+path('M57 -158L91 -129L48 -125Z','#fff8bd')+
       label(132,0,'＋',35,'#fff')+label(-132,0,'−',35,'#fff'))+
     at(836,439,'<g id="fa-boat">'+raft+'</g>')+
     plaque(288,596,236,'已开 '+m.count+' 船','#aff4df','#215b57'));
 }
 function spring(q,m,r){
   const ready=m.arrived,k=m.level,start=F.pull(k),end=F.landing(k);
   const dots=many(9,i=>{
     const t=(i+1)/10;
     return oval(start+t*(end-start),440-4*t*(1-t)*(103+k*13),5.5,5.5,'#fff4c9');
   });
   const marker=ready?at(end+54,411,line('M0 0V-146','#89432b',7)+
     path('M-2 -145H-79L-60 -121L-79 -98H-2Z','#ef5663')+put('spark',-30,-121,1.13)+
     oval(0,-149,9,9,'#ffd65e'))+put('spark',end-59,314,.92):'';
   return svg('0 0 1200 750',put('house',1080,351,.86)+
     many(6,i=>{
       const x=F.landing(i+1),hot=i+1===k;
       return at(x,0,oval(0,555,74,19,'#a9704566')+
         box(-59,457,118,94,23,'url(#fa-wood)','#984c32',4)+
         box(-60,438,120,38,16,hot?'#ffdf54':i%2?'#9fe4a5':'#b6f6ca',hot?'#c57226':'#3a925c',4)+
         many(q.one-1,j=>line('M'+(-58+116*(j+1)/q.one)+' 441v11',hot?'#da972a':'#5bab6e',3))+
         label(0,509,(i+1)*q.one+' 米',25)+
         (hot?path('M-17 386L0 411L17 386Z','#db4748'):''));
     })+
     box(45,445,359,106,36,'#965036')+box(44,433,363,97,32,'#ffe69e','#9a5035')+
     many(6,i=>box(F.pull(i+1),473,38,29,9,i<k?'#208f82':'#e1b06d'))+
     line('M350 434V348','#864127',30)+line('M350 430V345','#e18c53',17)+oval(349,343,19,15,'#ffe681')+
     (ready?'':'<g id="fa-band">'+dots+line('M353 340L'+start+' 400L377 367','#873942',16)+
       line('M353 337L'+start+' 396L377 364','#ff8e96',9)+'</g>')+
     cat(ready?end:start,433,.56)+marker+
     line('M380 438V372','#834633',27)+line('M381 438V373','#f5ae62',15)+oval(380,368,17,12,'#ffdd72')+
     plaque(228,586,286,'拉了 '+k+' 格','#fff0bb')+
     plaque(747,590,483,ready?q.one+' × '+k+' ＝ '+q.total+'（米）':'每大格 '+q.one+' 米','#c5f6d6','#215f53')+
     (r===1?plaque(632,237,316,'旗子在 '+q.total+' 米处','#ffe2ad'):''));
 }
 const draw={mul:orchard,div:dining,table:station,remain:marina,times:spring};
 function goal(id,q,r){
   return {
     mul:'每棵摘 '+q.one+' 个苹果，送满 '+q.total+' 个',
     div:'把 '+q.total+' 条鱼平均分到 '+q.groups+' 个盘子里',
     table:'小火车每站装 '+q.one+' 颗糖，连到第 9 站',
     remain:q.total+' 位乘客，每船坐 '+q.one+' 位，只开满船',
     times:r===1?'每次跳 '+q.one+' 米，跳几倍远能到 '+q.total+' 米？':'小兔跳 '+q.one+' 米，跳到小兔的 '+q.groups+' 倍远'
   }[id];
 }
 function controls(id,solved,end){
   const b=(k,t,cls='white',extra='')=>button('fair-'+k,t,cls,extra);
   if(solved)return b('next',end?'收下彩旗':'下一轮 ➜','go');
   const step=b('less','−','round','aria-label="减一格"')+b('more','＋','round','aria-label="加一格"');
   const undo=b('undo','撤回');
   if(id==='mul')return undo+step+b('jump','按住跳','go','id="fa-pad"')+b('check','交货');
   if(id==='div')return undo+b('catch','接一条','go')+b('check','开饭');
   if(id==='table')return b('undo','倒车')+b('check','送到家','go');
   if(id==='remain')return b('less','下船')+b('more','登船')+b('sail','出航','go')+b('check','收船');
   return step+b('launch','发射','go');
 }
 return {layout,draw,goal,controls};
})();

const fairSeeds={};
let fairSession;
function fairAction(a){
 if(mode!=='fair'||!fairSession||!a.startsWith('fair-'))return false;
 fairSession(a.slice(5));return true;
}
function openFair(id){
 const F=fairRules,A=fairArt;
 if(typeof id!=='string'||!Object.hasOwn(F.names,id))return false;
 const old=fairSeeds[id];
 let seed=Math.floor(Math.random()*60);
 if(old!==undefined&&JSON.stringify(F.plan(id,0,old))===JSON.stringify(F.plan(id,0,seed)))seed=(seed+1)%60;
 fairSeeds[id]=seed;
 swap('fair',A.layout(id));
 const root=$('fair'),board=$('fa-board'),tools=$('fa-tools'),msg=$('fa-msg');
 const events=new AbortController(),opt={signal:events.signal};
 const calm=typeof reduce!=='undefined'&&reduce;
 const active=()=>live&&mode==='fair'&&!document.hidden&&
   (typeof systemActive==='undefined'||systemActive)&&(typeof sheet==='undefined'||sheet.hidden);
 let live=true,r=0,q,m,helped=false,solved=false,stars=0,drag=null,charge=null,jump=null;
 let frame=null,last=null;
 function say(t,tone=''){
   msg.textContent=t;msg.dataset.tone=tone;
 }
 function problem(t,count=false){
   if(count)helped=true;
   say(t,'retry');sound.play('hint');
 }
 function hint(){
   helped=true;
   const help={
     mul:'每跳一次多 '+q.one+' 个，数到 '+q.total+' 就交货。',
     div:'每个盘子轮流接一条，分完再开饭。',
     table:'从现在的站牌再加 '+q.one+'，只走横竖相邻的站。',
     remain:'坐满 '+q.one+' 位就出航。岸上不够一船时收船。',
     times:r===1?'几个 '+q.one+' 米是 '+q.total+' 米？':'每个大格代表小兔跳一次的距离。'
   };
   sound.play('hint');say(help[id]);
 }
 function goal(){
   const tip={
     mul:'按住跳，亮够就松手。也能点苹果跳！',
     div:'滑到盘子上松手接鱼。点盘里的鱼能取回。',
     table:'从小猫出发，连划或点相邻的站。',
     remain:'顺时针转船舵登船，反过来就下船。',
     times:'向左拉小猫再松手，或点跳台试一试。'
   };
   say(tip[id]);
 }
 function paint(){
   board.innerHTML=A.draw[id](q,m,r);
 }
 function hud(){
   $('fa-stage').innerHTML=many(3,i=>'<i class="'+(i<r||i===r&&solved?'won':i===r?'on':'')+'">'+(i<r||i===r&&solved?'✓':i+1)+'</i>');
   tools.innerHTML=A.controls(id,solved,r===2);
   if(id==='mul'&&!solved){
     const btn=$('fa-pad');
     btn.onpointerdown=e=>{
       if(!active()||charge||jump||drag||e.button>0||e.isPrimary===false)return;
       e.preventDefault();btn.setPointerCapture(e.pointerId);begin(e.pointerId);
     };
     btn.onpointercancel=btn.onlostpointercapture=e=>{if(charge?.id===e.pointerId)cancelCharge()};
     btn.onpointerup=e=>{if(charge?.id===e.pointerId)release()};
     // 按住并松手已完成一次跳跃，忽略浏览器合成的第二次点击。
     btn.onclick=e=>{if(e.detail)e.stopPropagation()};
   }
 }
 function load(reset=false){
   drag=null;solved=false;cancelCharge();jump=null;
   if(!reset){helped=false;q=F.plan(id,r,seed)}
   m=F.fresh(q);
   $('fa-goal').textContent=A.goal(id,q,r);
   root.classList.remove('fa-solved');board.inert=false;
   hud();paint();goal();
 }
 function close(){
   if(!live)return;
   live=false;drag=charge=jump=null;events.abort();
   if(frame!==null)cancelAnimationFrame(frame);
   if(globalThis.finishIsland===close){globalThis.finishIsland=null;fairSession=null}
 }
 function win(){
   if(!live)return;
   close();globalThis.finishQuest(id,Math.max(1,stars));
 }
 function solvedRound(){
   if(solved||!F.done(id,q,m))return;
   solved=true;drag=null;board.inert=true;
   if(!helped)stars++;
   // 交货、开饭、送达、收船都是最后一次主动确认。当场结算，不等待粒子或音效。
   // 弹弓落地后还需主动收旗，保留完整飞行过程。
   if(r===2&&id!=='times'){win();return}
   const message={
     mul:q.one+' × '+m.count+' ＝ '+q.total+'，果篮装好啦！',
     div:q.total+' ÷ '+q.groups+' ＝ '+q.one+'，每盘一样多！',
     table:q.one+' × 9 ＝ '+q.one*9+'，糖果送到啦！',
     remain:q.total+' ÷ '+q.one+' ＝ '+m.count+(q.left?' …… '+q.left+'，还剩 '+q.left+' 位。':'，刚好坐满！'),
     times:q.one+' × '+q.groups+' ＝ '+q.total+'，到达 '+q.total+' 米！'
   };
   root.classList.add('fa-solved');
   hud();say(message[id],'yes');sound.play('bloom');burst(600,352,23,146);
 }
 function check(){
   if(F.done(id,q,m)){solvedRound();return}
   if(id==='mul'){
     problem(m.count*q.one<q.total?'还差一些，继续摘！':'超过订单啦，撤回最后一篮。',true);
   }else if(id==='div'){
     if(m.history.length!==q.total)problem('还有小鱼没分完！');
     else problem('盘里的鱼不一样多。点多的盘子取回一条。',true);
   }else if(id==='table')problem('先连到第 9 站，再把糖果送回家。');
   else if(id==='remain'){
     if(m.aboard)problem('船上还有乘客，坐满就出航，不够就下船。');
     else problem('还有一船能坐满，再开一船吧！',true);
   }
 }
 // 仅在蓄力或短动画中请求帧。应用失去焦点时丢弃蓄力，飞行按有效时间续播。
 function schedule(){
   if(frame===null&&live&&!document.hidden&&(charge||jump))frame=requestAnimationFrame(tick);
 }
 function tick(ms){
   frame=null;
   if(!live)return;
   if(!active()){
     cancelCharge();last=null;drag=null;schedule();return;
   }
   const dt=last===null?0:Math.min(90,Math.max(0,ms-last));last=ms;
   if(charge){
     charge.ms+=dt;
     const k=F.power(charge.ms);
     if(k!==m.level)setLevel(k);
   }else if(jump){
     jump.ms+=dt;
     const u=Math.min(1,jump.ms/jump.duration);
     jump.animate(u);
     if(u===1){const end=jump.end;jump=null;last=null;end()}
   }
   schedule();
 }
 function play(duration,animate,end){
   if(calm){end();return}
   jump={duration,animate,end,ms:0};last=null;schedule();
 }
 function setLevel(n){
   m.level=F.clamp(n,1,6);paint();sound.play('drop',m.level);
 }
 function begin(pointer){
   if(charge||drag||jump||solved||id!=='mul')return;
   charge={id:pointer,ms:(m.level-1)*470};last=null;
   root.classList.add('fa-charging');schedule();
 }
 function cancelCharge(){
   charge=null;root.classList.remove('fa-charging');last=null;
 }
 function release(){
   if(!charge)return;
   cancelCharge();if(active())hop();
 }
 function hop(){
   if(m.count>=6){problem('果篮满了，交货或撤回一篮。');return}
   const k=m.level,success=k===q.one;
   const kitty=$('fa-kitty'),fruit=Array.from({length:k},(_,i)=>$('fa-fruit-'+i));
   sound.play('hop');
   play(540+k*47,u=>{
     const h=(43+(k-1)*47)*4*u*(1-u);
     kitty.setAttribute('transform','translate(0 '+(-h)+') rotate('+(8*Math.sin(u*2*Math.PI))+')');
     const n=u>=.5?k:Math.max(0,Math.floor((h-23)/47)+1);
     fruit.forEach((el,i)=>el.setAttribute('visibility',n>i?'hidden':'visible'));
   },()=>{
     if(success){
       m.count++;burst(600,370,15,88);sound.play('drop',m.count);
       say(m.count+' 棵 × '+q.one+' 个，已经摘了 '+m.count*q.one+' 个。','yes');
     }else problem(k+' 个'+(k<q.one?'不够':'太多')+'，每棵要 '+q.one+' 个。再来！');
     paint();
   });
 }
 function catchFish(from){
   const i=m.lane;
   const runner=$('fa-runner'),dest=F.lane(q,i),start=from??dest;
   runner.setAttribute('transform','translate('+dest+' 485)');
   if(m.history.length===q.total){problem('分完啦，检查一下再开饭。');return}
   if(m.plates[i]===6){problem('盘子满了，试试另一个盘子。');return}
   const fish=$('fa-swim-'+i),hero=$('fa-kitty');
   sound.play('hop');
   play(395,u=>{
     const h=4*u*(1-u);
     runner.setAttribute('transform','translate('+(dest+(start-dest)*Math.max(0,1-4*u))+' 485)');
     fish.setAttribute('transform','translate('+(h*67)+' '+(u*266-93*h)+')');
     hero.setAttribute('transform','translate(0 '+(-58*h)+') rotate('+(h*8)+')');
   },()=>{
     F.feed(q,m,i);paint();sound.play('drop',m.plates[i]);burst(F.lane(q,i),508,9,53);
     if(m.history.length===q.total)say('小鱼分完啦。每盘都一样多吗？');
     else say('还剩 '+(q.total-m.history.length)+' 条，下一条给谁？');
   });
 }
 function returnFish(i){
   if(!F.take(q,m,i))return;
   paint();sound.play('back');say('取回一条，重新分给需要的盘子。');
 }
 function stopAt(i,quiet=false){
   if(i===F.head(q,m)||m.step===8)return;
   if(!F.checkpoint(q,m,i)){
     if(!quiet)problem('从 '+q.one*(m.step+1)+' 再加 '+q.one+'，只走相邻的站。',true);
     return;
   }
   paint();sound.play('drop',m.step%6+1);burst(...F.cakeCell(i),8,55);
   say(m.step===8?'九站都到了，快把糖果送到家！':q.one+' × '+(m.step+1)+' ＝ '+q.one*(m.step+1),'yes');
 }
 function boardKitten(delta){
   const before=m.aboard;
   F.wheel(q,m,delta);
   if(m.aboard===before){
     if(delta>0)problem(!F.rest(q,m)?'岸上没人啦。':'已经装了六位。');
     return;
   }
   paint();sound.play(delta>0?'drop':'back',m.aboard);
   say('船上 '+m.aboard+' 位，岸上 '+F.rest(q,m)+' 位。');
 }
 function sail(){
   if(m.aboard!==q.one){
     problem(m.aboard>q.one?'船上太挤啦！请几位乘客下船。':'还没坐满。岸上不够时，让乘客下船再收船。',true);return;
   }
   const boat=$('fa-boat');sound.play('travel');
   play(690,u=>boat.setAttribute('transform','translate('+(u*u*670)+' '+(-37*u)+' ) rotate('+Math.sin(6.28*u)*4+')'),()=>{
     m.count++;m.aboard=0;paint();burst(1010,491,12,66);
     say('开出 '+m.count+' 船，还能坐满一船吗？','yes');
   });
 }
 function launch(){
   const end=F.landing(m.level),distance=end-F.pull(m.level),kitty=$('fa-kitty');
   $('fa-band').setAttribute('visibility','hidden');sound.play('rush');
   play(575+m.level*62,u=>{
     const h=(103+m.level*13)*4*u*(1-u);
     kitty.setAttribute('transform','translate('+(u*distance)+' '+(-h)+') rotate('+(16*Math.sin(u*Math.PI*2))+')');
   },()=>{
     m.arrived=m.level===q.groups;paint();
     if(m.arrived){burst(end,382,16,91);solvedRound()}
     else problem('跳了 '+m.level*q.one+' 米。再拉'+(m.level<q.groups?'长':'短')+'一点！',true);
   });
 }
 function undo(){
   if(id==='div'){returnFish(m.history.at(-1));return}
   if(id==='mul'&&m.count)m.count--;
   else if(id==='table'&&m.step)m.step--;
   else return;
   paint();sound.play('back');goal();
 }
 function lane(i){
   i=F.clamp(i,0,q.groups-1);
   if(i!==m.lane){m.lane=i;paint();sound.play('tap')}
 }
 function action(op){
   if(!active()||jump||charge||drag)return;
   if(solved){
     if(op==='next'){
       if(r===2){win();return}
       r++;load();sound.play('travel');
     }
     return;
   }
   if(op==='reset'){load(true);sound.play('back');return}
   if(op==='hint'){hint();return}
   if(op==='check'){check();return}
   if(op==='undo'){undo();return}
   if(op==='less'||op==='more'){
     const n=op==='less'?-1:1;
     if(id==='mul'||id==='times')setLevel(m.level+n);
     if(id==='remain')boardKitten(n);
     if(id==='div')lane(m.lane+n);
   }else if(id==='mul'&&op==='jump')hop();
   else if(id==='div'&&op==='catch')catchFish();
   else if(id==='remain'&&op==='sail')sail();
   else if(id==='times'&&op==='launch')launch();
   else if(id==='table'&&/^stop-(?:[0-9]|1[0-4])$/.test(op))stopAt(+op.slice(5));
 }
 function position(e){
   const b=board.getBoundingClientRect();
   return [(e.clientX-b.left)*1200/b.width,(e.clientY-b.top)*750/b.height];
 }
 function atStation(x,y){
   const c=Math.round((x-188)/206),row=Math.round((y-259)/132);
   const i=5*row+c,[a,b]=F.cakeCell(i);
   return c>=0&&c<5&&row>=0&&row<3&&Math.abs(a-x)<87&&Math.abs(b-y)<63?i:-1;
 }
 function atLane(x){return Math.round((x-F.lane(q,0))/(F.lane(q,1)-F.lane(q,0)))}
 function down(e){
   if(!active()||jump||charge||drag||solved||e.isPrimary===false||e.button>0)return;
   const [x,y]=position(e);
   if(y<159||y>631)return;
   e.preventDefault();
   if(id==='mul'){
     if(x>=503&&x<=692&&y>=175&&y<476){setLevel(Math.round((436-y)/47)+1);hop()}
     else if(x>=463&&x<=732&&y>=476){begin(e.pointerId);board.setPointerCapture(e.pointerId)}
     return;
   }
   if(id==='remain'){
     if(x>550&&x<1132&&y>205&&y<382){boardKitten(1);return}
     if(x>574&&x<1090&&y>393&&y<575){boardKitten(-1);return}
     const radius=Math.hypot(x-288,y-383);
     if(radius<69||radius>218)return;
   }
   if(id==='div'&&(y<200||y>619))return;
   if(id==='times'&&(y<266||y>550))return;
   drag={id:e.pointerId,x,y,angle:Math.atan2(y-383,x-288),sum:0,moved:false,step:m.step};
   board.setPointerCapture(e.pointerId);
   if(id==='div')lane(atLane(x));
   if(id==='times')dragAim(x);
 }
 function dragAim(x){
   const n=F.clamp(Math.round(x<=404?(345-x)/43:(x-345)/124),1,6);
   if(n!==m.level)setLevel(n);
 }
 function move(e){
   if(!drag||drag.id!==e.pointerId||!active())return;
   const [x,y]=position(e);
   if(Math.hypot(x-drag.x,y-drag.y)>12)drag.moved=true;
   if(id==='times')dragAim(x);
   if(id==='div'){
     lane(atLane(x));
     if(drag.moved){
       drag.runner=F.clamp(x,104,1096);
       $('fa-runner').setAttribute('transform','translate('+drag.runner+' 485)');
     }
   }
   if(id==='table'&&drag.moved){
     const k=atStation(x,y);
     if(k>=0)stopAt(k,true);
   }
   if(id==='remain'&&Math.hypot(x-288,y-383)>64){
     const angle=Math.atan2(y-383,x-288);
     drag.sum+=F.turn(drag.angle,angle);drag.angle=angle;
     const steps=Math.trunc(drag.sum/(Math.PI/4)+Math.sign(drag.sum)*.12);
     if(steps){drag.sum-=steps*Math.PI/4;boardKitten(steps)}
   }
 }
 function up(e){
   if(charge?.id===e.pointerId){release();return}
   if(!drag||drag.id!==e.pointerId)return;
   move(e);
   const prev=drag;drag=null;
   if(!active())return;
   const [x,y]=position(e);
   if(id==='div'){
     if(!prev.moved&&y>=498&&m.plates[m.lane])returnFish(m.lane);else catchFish(prev.runner);
   }
   if(id==='table'){
     const i=atStation(x,y);
     if(i>=0&&prev.step===m.step)stopAt(i);
   }
   if(id==='times')launch();
   if(id==='remain'&&!prev.moved)boardKitten(x<288?-1:1);
 }
 function cancel(e){
   if(charge?.id===e.pointerId)cancelCharge();
   if(drag?.id===e.pointerId){drag=null;if(id==='div')paint()}
 }
 function key(e){
   if(!active()||e.ctrlKey||e.metaKey||e.altKey||drag||jump)return;
   const k=e.key,focused=e.target?.closest?.('button');
   if(e.repeat&&(!k.startsWith('Arrow')||id==='table'))return;
   if((k===' '||k==='Enter')&&focused&&!(k===' '&&focused.id==='fa-pad'))return;
   if(solved){if(k==='Enter'||k===' ')action('next');else return}
   else if(k===' '&&id==='mul')begin('key');
   else if(charge)return;
   else if(k==='Enter')action(id==='times'?'launch':'check');
   else if(k===' ')action(({div:'catch',remain:'sail',times:'launch',table:'check'})[id]);
   else if(k==='Backspace')action(id==='remain'?'less':'undo');
   else if(k==='h'||k==='H')action('hint');
   else if(k==='j'||k==='J')action('jump');
   else if(k.startsWith('Arrow')){
     if(id==='table'){
       const i=F.head(q,m)+({ArrowUp:-5,ArrowDown:5,ArrowLeft:-1,ArrowRight:1})[k];
       if(q.cells[i])stopAt(i);
     }else{
       const more=k==='ArrowUp'||k===(id==='times'?'ArrowLeft':'ArrowRight');
       action(more?'more':'less');
     }
   }else return;
   e.preventDefault();
 }
 function pause(){
   cancelCharge();
   if(drag&&id==='div')paint();
   drag=null;last=null;
 }
 function visibility(){
   pause();
   if(document.hidden){
     root.classList.add('fa-paused');
     if(frame!==null){cancelAnimationFrame(frame);frame=null}
   }else{
     root.classList.remove('fa-paused');schedule();
   }
 }
 board.onpointerdown=down;board.onpointermove=move;board.onpointerup=up;
 board.onpointercancel=board.onlostpointercapture=cancel;
 addEventListener('keydown',key,opt);
 addEventListener('keyup',e=>{if(e.key===' '&&charge?.id==='key')release()},opt);
 addEventListener('blur',pause,opt);
 document.addEventListener('visibilitychange',visibility,opt);
 globalThis.finishIsland=close;fairSession=action;
 load();guide('fair'+id[0].toUpperCase()+id.slice(1));return true;
}
