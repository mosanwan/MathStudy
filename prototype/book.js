// 二年级的课本顺序和起始页。书签独立于主线解锁、钓鱼每日次数和答题记录。
const courseBook=(()=>{
 const list=[
  ['sort',0,1,'一','分类与整理','芦苇滩','lotus',[
    '看形状|把贝壳送进不同的筐','找花纹|同一篮，换一种分法','比多少|读两幅实物图','赶集记账|整理数据，读统计表']],
  ['mul',0,10,'二','1～6 的表内乘法','蜜糖果园','flowers',[
    '串串果子|几个几与连加','五瓣花|1 和 5 的口诀','果篮接力|2、3、4 的口诀','小猫开店|6 的口诀、乘加与乘减']],
  ['div',0,30,'三','1～6 的表内除法','莲子厨房','yarn',[
    '分点心|平均分，每份几个','打包出发|每袋一样，装几袋','口诀开锁|用口诀求商，找出缺数']],
  ['tour',0,49,'☆','校园小导游','风铃学校','mill',[
    '认方向|东、南、西、北','校园寻宝|从不同地点出发','我来带路|自己设计往返路线']],
  ['length',0,55,'四','厘米和米','木工小铺','house',[
    '小猫量一量|尺子和厘米','断尺画线|认识、测量和画线段','百厘米长桥|米与厘米、单位选择']],
  ['body',0,68,'☆','身体上的尺子','栈桥调查队','tent',[
    '身体藏宝图|身上的四把尺子','我的身体尺|实测或跟小猫练习','小小调查员|估一估，再验证']],
  ['table',0,73,'五','7～9 的表内乘、除法','花火夜市','fishlamp',[
    '七彩小灯|7 的乘法和除法','八方来客|8 的乘法和除法','九曲桥|9 的乘法和除法','灯谜接龙|乘除互逆和实际问题']],
  ['autumn',0,91,'六','复习与关联','君山灯会','toy-whale',[
    '灯会筹备|分类、读表和等组计算','搭建舞台|测量、单位和方位','烟花盛会|乘除关系和解决问题']],
  ['time',1,1,'☆','时间在哪里','晨雾码头','mill',[
    '花钟报时|认识时针和分针','分秒接力|时、分、秒','小猫的一天|经过时间与一天的安排']],
  ['remain',1,10,'一','有余数的除法','莲蓬渡船','toy-whale',[
    '荷花湾渡口|两只一船，发现余数','小兔桃花汀|三只一船，商和余数','月光灯市|四只一船，还要再开吗','装箱高手|除法竖式，试商与检验','彩灯规律|按组找规律，用余数定位']],
  ['times',1,24,'二','数量间的乘除关系','小猫花圃','flowers',[
    '果篮有几倍|把一份圈出来','几倍花园|求一个数的几倍','找回一份|已知几倍，倒推一份']],
  ['numbers',1,40,'三','万以内数的认识','萤火灯塔','tower',[
    '萤火成灯|数到一千、一万，十进一','灯塔报码|数位、读数和写数','航标排队|大小、近似数和口算']],
  ['sums',1,63,'四','万以内的加法和减法','湖畔补给站','toy-parcel',[
    '港口备货|口算、估算与判断','仓库点货|列竖式，进位和退位','补给出航|解决问题与验算','数独花窗|用行、列和小格推理']],
  ['comic',1,83,'☆','数学连环画','小猫画室','yarn',[
    '乱序的信|看图排序，解决问题','我来编故事|选主题、改数量、提问题','故事分享会|画一画，再讲给家人听']],
  ['spring',1,87,'五','复习与关联','洞庭回家节','house',[
    '整点出航|时间、分船和余数','途中补给|数位、估算与加减','团圆晚宴|倍、两步计算和规律']]
 ].map(([id,term,page,num,title,place,art,rows])=>({id,term,page,num,title,place,art,rows:rows.map(r=>r.split('|'))}));
 const unit=id=>list.find(x=>x.id===id);
 const current=(p)=>unit(p.book?.mark)||list[0];
 function source(id,i){return i<3?(id==='sort'?'beach':id==='remain'?'ferry':''):''}
 function stars(p,id,i){
   const from=source(id,i),n=from?p[from]?.best?.[i]:p.book?.best?.[id]?.[i];
   return [1,2,3].includes(n)?n:0;
 }
 function status(p,entry){
   const row=entry.rows.map((_,i)=>stars(p,entry.id,i));
   return {done:row.filter(Boolean).length,best:row.reduce((a,b)=>a+b,0),next:row.indexOf(0)};
 }
 const tally=(p,term)=>list.filter(u=>term===undefined||u.term===term).reduce((t,u)=>{
    const x=status(p,u);t.count+=u.rows.length;t.done+=x.done;t.stamps+=Number(x.next===-1);return t;
 },{count:0,done:0,stamps:0});
 const paws=p=>list.reduce((total,u)=>total+u.rows.filter((_,i)=>!source(u.id,i)&&stars(p,u.id,i)>0).length,0);
 function init(p){
   const old=p.book;
   p.book={mark:current(p).id,best:Object.fromEntries(list.map(u=>[u.id,u.rows.map((_,i)=>source(u.id,i)?0:stars(p,u.id,i))]))};
   p.book.chants=Array.from({length:18},(_,k)=>[1,2,3].includes(old?.chants?.[k])?old.chants[k]:0);
   if(old?.comic&&typeof old.comic==='object')p.book.comic=old.comic;
 }
 function award(p,id,i,rank){
   const u=unit(id);
   if(!u||!Number.isInteger(i)||!u.rows[i]||source(id,i)||![1,2,3].includes(rank))return;
   const previous=stars(p,id,i);
   p.book.best[id][i]=Math.max(previous,rank);
   return {previous,stamp:!previous&&status(p,u).next===-1};
 }
 return {list,unit,current,source,stars,status,init,award,tally,paws};
})();
let bookOrigin='roam',bookAttempt=null;
function bookVisit(id){return bookAttempt?.id===id}
function enterBook(){
 bookOrigin=mode==='home'?'menu':mode==='atlas'?'atlas':'roam';
 openBook(null,true);
}
function bookPicture(u){
 const pic=u.art==='tower'?put('tower',208,128,1.28):put(u.art,210,133,u.art==='lotus'?1.3:.65,-5);
 return svg('0 0 300 164',put('cloud',70,42,.44)+put('cloud',250,65,.32)+put('islet',153,145,.66)+put('tree',81,133,.62,-4)+pic)+
  '<span class="bk-guide">'+companion()+'</span>';
}
function openBook(id,announce=false){
 const B=courseBook,u=B.unit(id)||B.current(progress);
 bookAttempt=null;progress.book.mark=u.id;save();
 const page=B.list.filter(q=>q.term===u.term),sum=B.tally(progress,u.term);
 const tabs=[0,1].map(k=>button('bk-term-'+k,k?'下册':'上册','bk-tab','aria-pressed="'+(u.term===k)+'"')).join('');
 const contents=page.map(q=>{
   const {done,next}=B.status(progress,q);
   return button('bk-show-'+q.id,'<i>'+q.num+'</i><span>'+q.title+'</span><b>'+(next<0?'✓':done+' / '+q.rows.length)+'</b>',
    'bk-index'+(next<0?' bk-ok':''),'aria-pressed="'+(q===u)+'"');
 }).join('');
 const rows=u.rows.map(([name,topic],i)=>{
   const n=B.stars(progress,u.id,i);
   return button('bk-play-'+i,`<i>${i+1}</i><span>${name}<small>${topic}</small></span><strong>${n?'★'.repeat(n):'出发'}</strong>${icon('arrow')}`,'bk-trip'+(n?' bk-done':''));
 }).join('');
 const complete=B.status(progress,u).next<0;
 swap('book',back('bk-exit','收起手册')+`
  <div class="bk-top"><h1>探险手册</h1><div>${tabs}</div><strong>${icon('paw')} 印章 ${sum.stamps} / ${page.length}</strong>${button('chant-open','口诀花园','go ch-link')}</div>
  <section class="bk-paper"><div class="bk-pages">
   <div class="bk-index-heading">人教版 · 二年级<b>已过 ${sum.done} / ${sum.count} 关</b></div>${contents}</div>
   <div class="bk-trips"><header><div><small>课本第 ${u.page} 页</small><h2>${u.place}</h2></div>${typeof carnival!=='undefined'?carnival.link(u.id):'<div class="bk-sticker">'+bookPicture(u)+'</div>'}
   ${complete?'<b class="bk-stamp">已集齐</b>':''}</header>
   <div class="bk-list">${rows}</div></div>
   <div class="bk-ring">${many(7,()=>'<i></i>')}</div>
  </section>`);
 guide('bookMap',announce);
}
function startLesson(id,i){
 const B=courseBook,u=B.unit(id);
 if(!u?.rows[i])return;
 progress.book.mark=id;save();
 bookAttempt={id,i};sound.play('travel');
 const native=B.source(id,i);
 if(native){
   if(!(native==='beach'?openBeach(i):openFerry(i))){openBook(id);note('暂时无法启动 3D 场景')}
 }else if(id==='length'||id==='body')openRuler(id,i);
 else if(id==='time'||id==='times')openClockbay(id,i);
 else if(id==='sums'&&i===3)openPuzzle();
 else if(id==='sums'||id==='numbers')openStock(id,i);
 else if(id==='comic')openComic(i);
 else openCourseTrail(id,i);
}
function lessonNext(id,i){
 const B=courseBook,u=B.unit(id);
 if(u.rows[i+1])return startLesson(id,i+1);
 const missing=B.status(progress,u).next;
 if(missing!==-1)return startLesson(id,missing);
 const next=B.list[B.list.indexOf(u)+1];
 openBook(next?.id||id);
}
function finishLesson(id,i,stars,bells=0){
 if(!bookVisit(id)||bookAttempt.i!==i)return;
 if(bookAttempt.table){finishChant(bookAttempt,stars,bells);return}
 const B=courseBook,u=B.unit(id),reward=B.award(progress,id,i,stars);
 if(!reward)return;
 bookAttempt=null;
 save();
 const next=u.rows[i+1]?['下一关',i+1]:B.status(progress,u).next>=0?['去补星',B.status(progress,u).next]:[u===B.list[B.list.length-1]?'看手册':'下一站'];
 const stamp=reward.stamp;
 swap('bookWin',back('bk-return','回手册')+`<section class="bk-won"><h2>${stamp?u.place+' · 印章到手！':u.rows[i][0]+'过关啦！'}</h2>
   <div class="bk-result-stars">${many(3,j=>'<i class="'+(stars>j?'got':'')+'">★</i>')}</div>
   <div class="bk-prize">${bookPicture(u)}${stamp?'<b class="bk-stamp">已集齐</b>':''}</div>
   <p>${reward.previous?'最佳 '+B.stars(progress,id,i)+' 星':'爪印 +1'}　·　本站 ${B.status(progress,u).done} / ${u.rows.length}${bells?'　·　金铃 '+bells:''}</p>
   <footer>${button('bk-return','回手册')}${button('bk-play-'+i,'再玩一次')}${button('bk-next-'+i,next[0]+icon('arrow'),'go')}</footer></section>`);
 sound.play('win');talk(stamp?'bookStamp':'bookAgain');burst(556,267,38,249);
 globalThis.petEvent?.('lesson',{id,level:i,item:(B.list.indexOf(u)+i)%3,bells});
}
function bookAction(a){
 if(a==='book'){enterBook();return true}
 if(globalThis.carnivalAction?.(a)||globalThis.clawAction?.(a)||globalThis.factAction?.(a)||globalThis.chantAction?.(a))return true;
 if(mode==='beach'&&bookVisit('sort')||mode==='ferry'&&bookVisit('remain')){
   const id=bookAttempt.id;
   if(['escape','beach-pick','ferry-select','ferry-home'].includes(a)){openBook(id);return true}
   if(a.startsWith('beach-play-')){startLesson(id,Number(a.slice(-1)));return true}
   if(a==='ferry-next'||a==='ferry-replay'){startLesson(id,bookAttempt.i+Number(a==='ferry-next'));return true}
   if(a==='bk-continue'){lessonNext(id,bookAttempt.i);return true}
   return false;
 }
 if(!['book','bookWin','trail','stock','clockbay','ruler','comic','puzzle'].includes(mode))return false;
 if(a==='bk-exit'||mode==='book'&&a==='escape'){
   if(bookOrigin==='menu')home();else if(bookOrigin==='atlas')atlas();else if(!openIsland(-1))home();return true;
 }
 const B=courseBook,u=B.current(progress);
 if(a==='escape'||a==='bk-return'){openBook(u.id);return true}
 if(a.startsWith('bk-')){
   const [,key,arg]=a.split('-');
   if(key==='play')startLesson(u.id,Number(arg));
   if(key==='next')lessonNext(u.id,Number(arg));
   if(key==='show'||key==='term'){
     const q=key==='show'?B.unit(arg):B.list.find(item=>item.term===Number(arg)&&B.status(progress,item).next!==-1)||B.list.find(item=>item.term===Number(arg));
     sound.play('tap');openBook(q?.id);
   }
   return true;
 }
 if(a.startsWith(mode+'-')){globalThis[mode+'Action']?.(a);return true}
 return false;
}
