// 花环跑道。选项由数模生成，落地触碰才作答。每个小关保留一个必经概念序列。
const trailCards=(()=>{
 function mix(arr,rng=Math.random){
   for(let i=arr.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[arr[j],arr[i]]=[arr[i],arr[j]]}
   return arr;
 }
 function pack(id,level,rng=Math.random,table=0){
   const int=(a,b)=>a+Math.floor((b-a+1)*rng()),shuffle=arr=>mix(arr,rng);
   const qs=[];
   function ask(text,answer,tip,model='',alternates=[]){
     const choices=new Set([String(answer)]);
     for(const v of alternates)choices.add(String(v));
     if(typeof answer==='number'){
       for(const off of shuffle([1,-1,2,-2,3,-3,5,-5,10]))if(answer+off>0)choices.add(String(answer+off));
     }
     const picks=shuffle([...choices].slice(0,3));
     if(picks.length!==3)throw Error('Missing alternatives for '+text);
     qs.push({text,model,choices:picks,correct:picks.indexOf(String(answer)),tip});
   }
   function factors(a,b){
     const product=a*b;
     const cn='零一二三四五六七八九';
     const result=product<10?'得'+cn[product]:product===10?'一十':(product<20?'':cn[Math.floor(product/10)])+'十'+(cn[product%10]==='零'?'':cn[product%10]);
     return cn[Math.min(a,b)]+cn[Math.max(a,b)]+result;
   }
   function mult(a,b,kind){
     const n=a*b,h='想口诀「'+factors(a,b)+'」';
     switch(kind){
     case 0:ask(a+' × '+b+' = ？',n,h,'dots:'+a+','+b,[n+a,n-b]);break;
     case 1:ask(n+' ÷ '+b+' = ？',a,h,'一起分完，每份 '+b+' 个',[b,a+1]);break;
     case 2:ask('□ × '+a+' = '+n,b,h,'找到藏在花丛里的乘数',[a,b+1]);break;
     case 3:ask(n+' ÷ □ = '+a,b,h,'想一想，几乘 '+a+' 等于 '+n+'？',[a,b+1]);break;
     case 4:ask(a+' 排花灯，每排 '+b+' 盏，一共几盏？',n,h,'dots:'+a+','+b,[a+b,n+b]);break;
     case 5:ask(n+' 盏灯，平均挂在 '+a+' 条船上',b,h,'每条船挂几盏？',[a,b-1]);break;
     }
     qs[qs.length-1].voice='chant'+Math.min(a,b)+Math.max(a,b);
     qs[qs.length-1].factType=kind%2?'div':'mul';
   }
   function market(){
     const x=int(2,5),y=x+int(1,3),z=y+int(1,2),t='table:'+shuffle(['小鱼 '+x,'红莓 '+z,'麦穗 '+y]).join(',');
     ask('按种类整理，哪一类最多？','红莓','看表里的数，找出最大的一个。',t,['小鱼','麦穗']);
     ask('红莓比小鱼多几个？',z-x,'用多的减去少的。',t,[z+x,x]);
     ask('三种食物合起来有几个？',x+y+z,'把三类各数一次，加在一起。',t,[x+y,y+z]);
     if(id==='sort'){
       ask('每种拿走 1 个，一共少了几个？',3,'表里有几类，就拿走几个。',t,[1,x+y+z-3]);
       const baskets='table:红莓 '+z+',小鱼干 '+x+',小鲜鱼 '+y;
       ask('先按种类分，小鱼一共有几条？',x+y,'先找小鱼，再把鱼干和鲜鱼合起来。',baskets,[y,x+y+z]);
       ask('再按晒干和新鲜分，哪种鱼多？','小鲜鱼','只看小鱼里的两组，分别比一比。',baskets,['小鱼干','一样多']);
     }
   }
   function patterns(){
     const colors=shuffle(['红','黄','绿']),rep=int(2,5),seq=colors.join('　');
     for(const r of shuffle([1,0,2])){
       const n=rep*3+r;
       ask('从左往右数，第 '+n+' 盏是什么颜色？',colors[(n-1)%3]+'灯',r?'每 3 盏一组，余几就看下一组第几盏。':'刚好分完，找一组里的最后一盏。','lights:'+seq+'　'+seq+'　…',colors.map(c=>c+'灯'));
     }
   }
   function rest(){
     const b=int(4,8),a=int(2,7),r=int(1,b-1),n=a*b+r;
     ask(n+' 颗糖，每盒 '+b+' 颗，能装满几盒？',a,'找不超过 '+n+' 的最大整盒数。','不够一盒的先放在旁边',[a+1,a-1]);
     ask('商是 '+a+'，框里要写几？',a*b,'用商乘除数，算出装进盒子的糖。','col:'+n+','+b+','+a+',□,?',[n,r]);
     ask('剩下几颗？',r,'用被除数减去已经装好的颗数。','col:'+n+','+b+','+a+','+(a*b)+',□',[b,b+1]);
     ask('每盒装 '+b+' 颗，余数最大能是几？',b-1,'再多一颗就可以多装一盒。','余数要比除数小',[b,b+1]);
     ask('装下全部 '+n+' 颗，至少准备几盒？',a+1,'剩下的 '+r+' 颗也需要一个盒子。',n+' ÷ '+b+' = '+a+' …… '+r,[a,a+2]);
   }
   if(table){
     const ns=shuffle(Array.from({length:table},(_,i)=>i+1));
     ns.forEach((a,i)=>mult(a,table,id==='div'?(i%2?3:1):(i%2?2:0)));
     return qs;
   }
   const a=int(2,5),b=int(2,5),n=a*b;
   if(id==='sort')market();
   if(id==='mul'){
     if(level===0){
       ask('一共有几个 '+b+' ？',a,'看有几组，每一组的个数相同。','dots:'+a+','+b);
       ask('每篮 '+b+' 颗，'+a+' 篮，一共有几颗？',n,'把每篮的数量加起来。',Array(a).fill(b).join(' ＋ '),[n+b,n-b]);
       ask('哪道乘法和这串加法一样多？',a+'×'+b,'数数有几个相同的加数。',Array(a).fill(b).join(' ＋ '),[(a+1)+'×'+b,a+'×'+(b-1)]);
       ask('哪个数是这道乘法的积？',n,'乘法算出的结果叫积。',a+' × '+b+' = '+n,[a,b]);
     }
     if(level===1){mult(1,1,0);mult(1,5,2);mult(a,5,0);mult(5,5,4)}
     if(level===2){for(const k of [2,3,4])mult(int(1,k),k,k===3?2:0);mult(4,3,4)}
     if(level===3){
       mult(int(1,6),6,0);mult(6,6,2);
       ask('买 '+a+' 块猫爪饼，一共要几元？',a*6,'单价乘购买的块数。','每块 6 元，带了 40 元去买',[a+6,40]);
       ask(a+' × 6 ＋ '+b+' = ？',a*6+b,'先算整篮，再加上散的。',a+' 篮，每篮 6 颗，还有 '+b+' 颗散的',[a*6,a*6-b]);
       ask('卖出 '+b+' 颗，还剩几颗？',a*6-b,'先算总数，再减去卖出的。',a+' 篮，每篮 6 颗',[a*6,a*6+b]);
     }
   }
   if(id==='div'){
     if(level===0){
       const y=int(2,5);
       ask('把 '+y*3+' 块鱼饼平均分给 3 只猫',''+y+'·'+y+'·'+y,'每只小猫拿到的都要一样多。','每个数是 1 只小猫分到的块数',[(y-1)+'·'+y+'·'+(y+1),(y+1)+'·'+(y+1)+'·'+(y+1)]);
       ask(n+' 块鱼饼，平均分给 '+a+' 只猫',b,'想一想，'+a+' 乘几等于 '+n+'？','每只猫分到几块？',[n-a,b+1]);
       ask('哪个数是被除数？',n,'被分的总数是被除数。',n+' ÷ '+a+' = '+b,[a,b]);
       mult(a,6,5);
     }
     if(level===1){
       ask(n+' 颗莲子，每袋 '+a+' 颗',b,'数数能分成几个 '+a+'。','能装几袋？',[n-a,b+1]);
       ask('这次应该选哪道算式？',n+'÷'+a,'总数除以每袋的个数。',n+' 颗，每袋 '+a+' 颗，求袋数',[n+'＋'+a,n+'×'+a]);
       ask('哪个数是除数？',a,'除号后面的是除数。',n+' ÷ '+a+' = '+b,[n,b]);mult(6,4,1);
     }
     if(level===2){for(const k of [2,3,4,5,6])mult(int(1,k),k,k%2?3:1)}
   }
   if(id==='table'){
     if(level<3){
       const k=7+level;
       for(const [j,v] of shuffle([int(1,2),int(3,4),int(5,6),int(7,k),k]).entries())mult(v,k,[0,1,2,3,5][j]);
     }else{
       mult(a,7,2);mult(8,b,3);mult(a,9,4);
       ask('用这道乘法求商，哪道得 7？','56÷8','用积除以其中一个乘数。','7 × 8 = 56',['56÷7','56−8']);
       ask('前 '+a+' 条船共挂几盏？',a*8,'先求相同的几份。',a+' 条船各挂 8 盏，另有 1 条挂 9 盏',[a+8,a*8+9]);
       ask('今晚一共要挂几盏？',a*8+9,'先算前 '+a+' 条船，再加最后一条。',a+' 条船各挂 8 盏，另有 1 条挂 9 盏');
     }
   }
   if(id==='remain')level===3?rest():patterns();
   if(id==='autumn'){
     if(level===0){market();mult(a,7,4)}
     if(level===1){
       ask('量一下舞台的宽，用哪个单位合适？','米','一步就有几十厘米，舞台比一步宽得多。','小猫走了十几步才走过舞台',['厘米','分钟']);
       ask('1 米长的彩带，用掉 '+a*10+' 厘米',100-a*10,'1 米就是 100 厘米。','还剩多少厘米？');
       ask('小猫从舞台往东走到摊位','西','回去的方向和来时相反。','从摊位回舞台，往哪个方向走？',['北','南']);
       ask('线段有几个端点？',2,'直直的一段，两头各有一个点。','● ━━━━━━━━━━ ●',[1,3]);
     }
     if(level===2){
       mult(6,8,1);mult(a,9,5);mult(7,b,3);
       ask('哪种买法更省钱？','买整包','先算出散买 7 个要多少钱。','烟花 4 元一个，7 个装一包 26 元',['散买','一样贵']);
     }
   }
   if(id==='spring'){
     if(level===0){
       ask('小船 8 时 45 分出发','9:15','先走 15 分到 9 时，还要走 15 分。','半小时后几点到？',['8:55','9:45']);
       ask('1 分 10 秒，一共几秒？',70,'1 分等于 60 秒。','小猫用这段时间收好了行李',[110,61]);rest();
     }
     if(level===1){
       const x=int(3,8),y=int(1,8),k=x*1000+y;
       ask('灯塔发来的数是多少？',k,'百位和十位没有，要用零占位。',x+' 个千和 '+y+' 个一',[x*100+y,x*1000+y*10]);
       ask(k+' 最接近哪个整千数？',x*1000,'比较相差多少。','先估出大约有多少尾小鱼',[(x+1)*1000,(x-1)*1000]);
       ask('仓库还剩多少箱？',k-283,'从个位开始，不够减就向前一位借。','有 '+k+' 箱，运走 283 箱',[k-273,k-183]);
       ask('仓库现在有多少箱？',k+32,'先把两个进出数凑在一起想。','原有 '+k+' 箱，运走 283 箱，又运来 315 箱',[k+132,k-32]);
       ask('找出藏起来的加数',k-150,'和减去一个加数，得到另一个加数。','150 ＋ □ = '+k,[k+150,k-50]);
       ask('找出藏起来的减数',k-300,'被减数减去差，就得到减数。',k+' − □ = 300',[k+300,k-30]);
       ask('找出藏起来的被减数',k+109,'差加上减数，就能还原被减数。','□ − 109 = '+k,[k-109,k+119]);
     }
     if(level===2){
       ask('红莓有多少颗？',n,'每一份等于蓝莓的颗数。','蓝莓 '+b+' 颗，红莓是蓝莓的 '+a+' 倍',[a+b,n+b]);
       ask('两种莓果合起来有多少颗？',n+b,'算好红莓后，还要加上蓝莓。','蓝莓 '+b+' 颗，红莓是蓝莓的 '+a+' 倍',[n,n-b]);
       ask('红莓比蓝莓多多少颗？',n-b,'要比多少，用多的减去少的。','蓝莓 '+b+' 颗，红莓是蓝莓的 '+a+' 倍',[n,n+b]);patterns();
     }
   }
   return qs;
 }
 return {pack,mix};
})();
