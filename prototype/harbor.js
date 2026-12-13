// 支线按局生成，手势、点按和键盘共用一份可撤销的操作状态。
const harborLab=(()=>{
  const catalog={
    time:['时刻小站','hbTime'],numbers:['宝箱拼锁','hbNumbers'],sums:['账本医生','hbSums'],
    comic:['猫爪画报','hbComic'],spring:['环湖远足','hbSpring']
  };
  const shuffle=(a,random)=>{
    for(let i=a.length-1;i>0;i--){
      const j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j],a[i]];
    }
    return a;
  };
  const hhmm=m=>Math.floor(m/60)+':'+String(m%60).padStart(2,'0');
  const sorted=a=>a.slice().sort((x,y)=>x-y);
  const index=[0,1,2,3];
  function lockNumbers(digits){
    const list=[];
    function arrange(remaining,n){
      if(!remaining.length){list.push(n);return}
      for(const d of remaining)if(n||d)arrange(remaining.filter(k=>k!==d),n*10+d);
    }
    arrange(digits,0);return sorted(list);
  }
  function repairs(rand){
    const q=(a,op,b,err,why)=>{
      const value=op==='＋'?a+b:a-b,wrong=String(value+err);
      return {a,op,b,why,value,wrong,place:[...wrong].findIndex((v,i)=>v!==String(value)[i])};
    };
    return [
      q(rand(0,1)*rand(1,7)*1000+rand(2,4)*100+rand(1,4)*10+rand(5,9),'＋',rand(1,3)*100+rand(1,4)*10+rand(5,9),-10,
        '个位满十了，给十位的 1 别漏掉。'),
      q(rand(0,1)*rand(1,8)*1000+rand(5,8)*100+rand(4,8)*10+rand(0,4),'－',rand(1,3)*100+rand(1,3)*10+rand(5,9),10,
        '个位借走了 1 个十，十位要少 1。'),
      q(rand(1,8)*1000+rand(0,4),'－',rand(1,6)*100+rand(1,8)*10+rand(5,9),100,
        '连续退位，百位借来 10 个百，又给了十位 1 个百。')
    ];
  }
  // 步行图为双向。状态包含已到访的两站，用最短路验证所有可行走法（包括回头路）。
  const places=['家','果园','灯塔','渡口','小桥'];
  const links=[[0,1],[1,3],[3,2],[2,0],[0,4],[1,4],[2,4],[3,4]];
  function cost(s,i,j){
    const k=links.findIndex(([a,b])=>i===a&&j===b||i===b&&j===a);
    return s.fares[k];
  }
  const minutes=s=>s.path.slice(1).map((v,i)=>cost(s,s.path[i],v));
  const total=s=>minutes(s).reduce((x,y)=>x+y,0);
  const home=s=>s.path.includes(1)&&s.path.includes(2)&&s.path.at(-1)===0;
  function fastest(s){
    const queue=[{at:0,seen:0,time:0}],visited=new Set();
    while(queue.length){
      queue.sort((x,y)=>x.time-y.time);
      const {at,seen,time}=queue.shift(),key=at*4+seen;
      if(at===0&&seen===3)return time;
      if(visited.has(key))continue;
      visited.add(key);
      for(let j=0;j<places.length;j++){
        const t=cost(s,at,j);
        if(t)queue.push({at:j,seen:seen|(j===1?1:j===2?2:0),time:time+t});
      }
    }
  }
  function reset(s){
    s.tip='';s.bad=false;s.ready=false;
    if(s.id==='time'||s.id==='numbers'){
      s.slots=[-1,-1,-1,-1];s.target=0;s.elapsed=0;
    }else if(s.id==='sums'){s.column=-1;s.ink=-1}
    else if(s.id==='comic'){
      if(s.stage===0)s.marked=[];
      if(s.stage<=1)s.stamps=[];
      s.result=0;
    }else{s.path=[0];s.answer=''}
  }
  function create(id,random=Math.random){
    if(!Object.hasOwn(catalog,id))return null;
    const rand=(a,b)=>a+Math.floor(random()*(b+1-a));
    const s={id,stage:0,done:false,misses:[]};
    if(id==='time'){
      const times=[rand(7,10)*60+rand(7,10)*5];
      for(let j=0;j<3;j++)times.push(times[j]+5*rand(2,j===2?3:4));
      s.times=times;s.cards=shuffle(times.slice(),random);
      if(s.cards.every((v,i)=>v===times[i]))s.cards.reverse();
    }
    if(id==='numbers'){
      const a=rand(1,3),b=rand(7,9);
      s.cards=shuffle([a,rand(4,6),b,0],random);
      s.targetNum=rand(a+1,b)*1000;
      const values=lockNumbers(s.cards);
      s.goals=[values.at(-1),values[0],values.reduce((x,y)=>Math.abs(x-s.targetNum)<=Math.abs(y-s.targetNum)?x:y)];
    }
    if(id==='sums')s.ledgers=repairs(rand);
    if(id==='comic'){
      s.kind=rand(0,1);s.dir=1;
      s.animals=shuffle([...Array(rand(3,5)).fill(0),...Array(rand(3,5)).fill(1)],random);
    }
    if(id==='spring'){
      s.fares=links.map((_,i)=>i<4?rand(5,13):rand(2,9));s.best=fastest(s);
    }
    reset(s);return s;
  }
  const amount=s=>s.animals.filter(t=>t===s.kind).length;
  const duration=s=>s.times[s.stage+1]-s.times[0];
  function fail(s,msg,mark=false){
    s.tip=msg;s.bad=mark;
    if(mark&&!s.misses.includes(s.stage))s.misses.push(s.stage);
    return mark?'retry':'hint';
  }
  function clear(s){
    s.tip='';s.bad=false;return 'move';
  }
  function pass(s,text){
    if(s.stage===2||s.id==='spring'){s.done=true;return 'finish'}
    s.tip=text;s.ready=true;s.bad=false;return 'pass';
  }
  function rank(s){
    if(s.id==='spring')return s.best===total(s)?3:total(s)<=s.best+5?2:1;
    return Math.max(1,3-s.misses.length);
  }
  function arrange(s,key,k,n){
    if(key==='slot'&&index.includes(k)){
      s.slots[k]=-1;s.target=k;return clear(s);
    }
    if((key==='put'||key==='card')&&index.includes(k)){
      const from=s.slots.indexOf(k),to=key==='put'?n:s.target;
      if(!index.includes(to)||from===to)return '';
      if(from!==-1)s.slots[from]=s.slots[to];
      s.slots[to]=k;s.target=s.slots.indexOf(-1);
      return clear(s);
    }
    if(key!=='check')return '';
    if(s.target!==-1)return fail(s,'还有空位，先把四张都摆好。');
    const values=s.slots.map(i=>s.cards[i]);
    if(s.id==='time'){
      const i=values.findIndex((v,j)=>j>0&&v<values[j-1]);
      if(i>0)return fail(s,'第 '+i+' 张比后一张晚，调换一下吧。',true);
      return pass(s,'火车按时出发！下一站，拨动计时盘。');
    }
    const v=Number(values.join(''));
    if(!values[0])return fail(s,'千位是零，读出来就不是四位数啦。',true);
    if(s.stage===2){
      const gap=Math.abs(v-s.targetNum),best=Math.abs(s.goals[2]-s.targetNum);
      if(gap>best)return fail(s,'现在相差 '+gap+'。试试从另一边靠近，或调整低位。',true);
    }else if(v!==s.goals[s.stage])return fail(s,s.stage?'千位放最小的非零数，剩下的从小到大摆。':'先看最高位，把大的宝石放到前面。',true);
    return pass(s,'锁芯转动了！'+v+' 是能拼出的最'+(s.stage?'小':'大')+'四位数。');
  }
  function train(s,key,k){
    if(['plus','minus','dial'].includes(key)){
      const t=key==='dial'?k:s.elapsed+(key==='plus'?5:-5);
      if(!Number.isInteger(t)||t%5||t<0||t>55||t===s.elapsed)return '';
      s.elapsed=t;return clear(s);
    }
    if(key!=='check')return '';
    const target=duration(s);
    if(s.elapsed!==target){
      const hour=60-s.times[0]%60;
      return fail(s,target>hour?'先走 '+hour+' 分到整点，整点后又走了几分？':'每一小段是 5 分钟。从出发时刻往后数。',true);
    }
    return pass(s,'到站啦！这段路正好用了 '+target+' 分钟。');
  }
  function repair(s,key,k,n){
    const q=s.ledgers[s.stage],valid=i=>Number.isInteger(i)&&i>=0&&i<q.wrong.length;
    if(key==='col'&&valid(k)){s.column=k;s.ink=-1;return clear(s)}
    if(key==='roll'&&valid(k)&&Number.isInteger(n)&&n>=0&&n<=9){
      s.column=k;s.ink=n;return clear(s);
    }
    if(key==='digit'&&Number.isInteger(k)&&k>=0&&k<=9){
      if(!valid(s.column))return fail(s,'先点横线下面写错的那一位。');
      s.ink=k;return clear(s);
    }
    if(key!=='check')return '';
    if(s.ink===-1||String(s.ink)===q.wrong[s.column])return fail(s,'改一个数字，再盖章。');
    if(s.column!==q.place||s.ink!==Number(String(q.value)[q.place]))return fail(s,q.why,true);
    return pass(s,'修好啦！'+q.a+' '+q.op+' '+q.b+' = '+q.value+'。');
  }
  function story(s,key,k){
    const size=amount(s);
    if(s.stage===0){
      if(key==='kind'&&(k===0||k===1)){
        if(k!==s.kind){s.kind=k;s.marked=[]}return clear(s);
      }
      if(key==='mark'&&[0,1].includes(s.animals[k])){
        if(s.animals[k]!==s.kind)return fail(s,'这位不是主角哦，看看它有没有鱼尾巴。');
        const i=s.marked.indexOf(k);
        if(i!==-1)s.marked.splice(i,1);else s.marked.push(k);
        return clear(s);
      }
      if(key!=='check')return '';
      if(s.marked.length!==size)return fail(s,'仔细看看岸边，还有主角没圈上。');
      return pass(s,'找齐了！画里有 '+size+' '+['条小鱼','只青蛙'][s.kind]+'。');
    }
    if(s.stage===1){
      if(key==='add'||key==='take'){
        const d=key==='add'?1:-1;
        if(s.dir!==d){s.dir=d;s.stamps=[]}
        return clear(s);
      }
      if(key==='stamp'&&Number.isInteger(k)&&k>=0&&k<8){
        if((k<size)!==(s.dir===-1))return fail(s,s.dir===1?'把新朋友贴在空位上。':'点一下要游走的小伙伴。');
        const i=s.stamps.indexOf(k);
        if(i!==-1)s.stamps.splice(i,1);
        else if(s.stamps.length===3)return fail(s,'这一幕最多安排三位。再点一下能收回。');
        else s.stamps.push(k);
        return clear(s);
      }
      if(key!=='check')return '';
      if(!s.stamps.length)return fail(s,'选好故事方向，再安排 一到三位小伙伴。');
      return pass(s,'这一幕画好了！再给故事加一个结尾。');
    }
    if(key==='rewrite'){s.stage=1;s.result=0;return clear(s)}
    if(key==='plus'||key==='minus'||key==='digit'){
      const v=key==='digit'?k:s.result+(key==='plus'?1:-1);
      if(!Number.isInteger(v)||v<0||v>8)return '';
      s.result=v;return clear(s);
    }
    if(key!=='check')return '';
    if(s.result!==size+s.dir*s.stamps.length)return fail(s,s.dir===1?'新朋友来了，总数要变多。':'划掉游走的，只数还留在池塘里的。',true);
    return pass(s);
  }
  function walk(s,key,k){
    if(key==='undo'&&s.path.length>1){
      s.path.pop();s.answer='';return clear(s);
    }
    if(key==='node'&&Number.isInteger(k)&&k>=0&&k<5){
      const last=s.path.at(-1);
      if(k===last)return '';
      if(home(s))return fail(s,'已到家，先算一算。想换路线可以重画。');
      if(!cost(s,last,k))return fail(s,'这两个地方没有直达的路。去相连的地方吧。');
      if(s.path.length>=9)return fail(s,'路绕得太远了。退一步，或重画一条近路。');
      s.path.push(k);s.answer='';return clear(s);
    }
    if(!home(s))return key==='check'?fail(s,'果园和灯塔都要去，最后回到家。'):'';
    if(key==='erase'){s.answer=s.answer.slice(0,-1);return clear(s)}
    if(key==='digit'&&Number.isInteger(k)&&k>=0&&k<=9&&s.answer.length<3){
      s.answer=s.answer==='0'?String(k):s.answer+k;return clear(s);
    }
    if(key!=='check')return '';
    if(!s.answer)return fail(s,'沿着脚印，把每段的时间加起来。');
    if(+s.answer!==total(s))return fail(s,'从家出发，走过的每一段都算一次。按退格可以改。',true);
    if(total(s)===s.best)return pass(s);
    s.ready=true;s.bad=false;s.tip='算对啦！再省 '+(total(s)-s.best)+' 分就是最短路线，也可以现在出发。';
    return 'pass';
  }
  function act(s,action){
    if(!s||s.done||typeof action!=='string')return '';
    if(s.ready){
      if(s.id==='spring'){
        if(action==='next')return pass(s);
        if(action==='reset'){reset(s);return 'new'}
      }else if(action==='next'){s.stage++;reset(s);return 'new'}
      return '';
    }
    if(action==='reset'){reset(s);return 'new'}
    if(!/^[a-z]+(?:-\d+){0,2}$/.test(action))return '';
    const [key,a,b]=action.split('-'),k=Number(a),n=Number(b);
    if(s.id==='time'&&s.stage)return train(s,key,k);
    if(s.id==='numbers'||s.id==='time')return arrange(s,key,k,n);
    if(s.id==='sums')return repair(s,key,k,n);
    if(s.id==='comic')return story(s,key,k);
    return walk(s,key,k);
  }
  return {catalog,create,rank,act,hhmm,duration,links,places,cost,minutes,total,home,amount};
})();

// 每个场景的关键物件都是本地矢量图。数字也有文字标记，操作不依赖颜色。
const harborView=(()=>{
  const H=harborLab;
  const btn=(key,label,cls='white',attrs='')=>button('harbor-'+key,label,cls,attrs);
  const pressed=b=>'aria-pressed="'+b+'"';
  const wrap=(cls,body)=>'<div class="'+cls+'">'+body+'</div>';
  const label=s=>'aria-label="'+s+'"';
  const drag=(what,to)=>' data-drag="'+what+'"'+(to?' data-drop="'+to+'"':'');
  const hero=['小鱼','青蛙'];
  const mapXY=[[76,222],[380,61],[380,383],[684,222],[380,222]];
  function heading(s){
    const title=H.catalog[s.id][0];
    const objective={
      time:['从早到晚排好车票','出发到第三站用了几分？','从出发到终点用了几分？'],
      numbers:['拼出最大的四位数','拼出最小的四位数','拼得最接近 '+s.targetNum],
      sums:['补上漏掉的进位','找出退位的小失误','中间有零，仔细查'],
      comic:['选主角，圈出小伙伴','给故事贴上第二幕','画结局，念给家人听'],
      spring:['去果园和灯塔，再回家']
    }[s.id][s.stage];
    const stage=s.id==='spring'?'最短 '+s.best+' 分':(s.stage+1)+' / 3';
    return '<strong>'+title+'</strong><span>'+objective+'</span><b>'+stage+'</b>';
  }
  function hints(s){
    if(s.tip)return s.tip;
    switch(s.id){
      case 'time':return s.stage?'转动中间的指针，或点加减号。每次走 5 分钟。':'把车票拖到车厢，也可以依次点票。点车厢能退票。';
      case 'numbers':return '拖宝石进锁孔，也能按顺序点。点一下已放好的宝石能取出。';
      case 'sums':return '上下滑动横线下的数字，或点选一个数再用印章修改。';
      case 'comic':return ['点左边选主角，再把池塘里同样的小伙伴都圈起来。',
        s.dir===1?'拖贴纸到空位，或直接点空位。再点一次收回。':'点一下要游走的朋友，或把它拖回左边。再点一次能回来。',
        '点加减号，画出最后还有几位小伙伴。'][s.stage];
      case 'spring':return H.home(s)?'走完啦！把每段路用的分钟数加起来。':'从家出发，沿路拖到下一站，或直接点相连的地点。';
    }
  }
  function actions(s){
    if(s.ready)return (s.id==='spring'?btn('reset','再规划'):'')+btn('next',s.id==='spring'?'出发 ★'+H.rank(s):'继续 ›','go');
    const reset=s.id==='comic'&&s.stage===2?btn('rewrite','改故事'):btn('reset',s.id==='spring'?'重画':'重来');
    const final={time:'到站',numbers:'开锁',sums:'盖章',comic:['圈好了','贴好了','完成画报'][s.stage],spring:'验算'};
    if(s.id==='spring'&&!H.home(s))return reset+btn('undo','退一步','go',s.path.length<2?'disabled':'');
    return reset+btn('check',s.id==='time'&&!s.stage?'发车':final[s.id],'go');
  }
  function background(id){
    const night=id==='numbers',warm=id==='sums';
    return svg('0 0 1200 750',`<defs><linearGradient id="hb-sky" x2="0" y2="1">
      <stop stop-color="${night?'#3d4585':warm?'#ffa98b':'#73cdea'}"/><stop offset=".62" stop-color="${night?'#a589c0':warm?'#fff3cb':'#feffe1'}"/></linearGradient></defs>
      <rect width="1200" height="750" fill="url(#hb-sky)"/>`+
      (night?many(26,i=>put('spark',i*83%1200,i*61%440,.28+i%4*.2)):
        put('cloud',50,177,.9)+put('cloud',1120,164,.74)+put('cloud',723,87,.8))+
      path('M0 320Q94 231 250 303Q573 195 771 280Q1024 165 1200 268V750H0Z',night?'#6d68a0':'#81c892')+
      path('M0 396H1200V750H0Z',night?'#44658e':'#6dcfce')+
      many(27,i=>`<rect x="${i*277%1200}" y="${404+i*12}" height="6" width="${46+i%5*19}" rx="3" fill="#fffeda" opacity=".34"/>`)+
      path('M0 591Q169 536 351 614Q651 574 896 632Q1078 563 1200 589V750H0Z',night?'#485d7b':'#70bb80')+
      many(8,i=>put('twig',i*174,736,1.43,(i%3-1)*18)+put('blossom',i*174+18,690,.88)));
  }
  function sceneHtml(id){
    return wrap('hb-bay',background(id))+back('bk-return','回到手册')+
      '<header id="hb-head"></header><section id="hb-work"></section>'+
      '<div id="hb-float" hidden></div>'+wrap('hb-kitty',companion())+
      '<div id="hb-tip" role="status" aria-live="polite"></div><footer id="hb-actions"></footer>';
  }
  function clockFace(t,dial=false,tiny=false){
    const marks=many(12,i=>`<g transform="rotate(${i*30})"><path d="M0 -93V-85" stroke="#85614a" stroke-width="3" stroke-linecap="round"/>
      ${tiny?'':'<text transform="translate(0 -71) rotate('+(-30*i)+')" fill="#55342a" font-size="13" text-anchor="middle" y="4">'+(dial?5*i:i||12)+'</text>'}</g>`);
    const hand=(minutes,c,len,w)=>`<path transform="rotate(${minutes*6})" d="M0 7V-${len}" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;
    return svg('-106 -106 212 212',oval(0,2,104,104,'#874d35')+oval(0,0,99,99,dial?'#fff7cf':'#fffcf2')+
      (dial?`<circle cx="0" cy="0" r="82" fill="none" stroke="#ffba48" stroke-width="28" transform="rotate(-90)" pathLength="60" stroke-dasharray="${t} 60"/>`:'')+
      marks+(dial?'':hand(t/12,'#145860',43,tiny?14:8))+hand(t%60,'#e85b47',dial?60:tiny?75:58,tiny?11:6)+
      (dial?`<circle transform="rotate(${t*6})" cy="-59" r="9" fill="#d85738" stroke="white" stroke-width="2"/>`:'')+oval(0,0,7,7,'#99422c'));
  }
  function engine(){
    return svg('0 0 180 145',oval(47,19,16,11,'#fff')+oval(25,8,12,8,'#fff')+
      '<g stroke="#773e2b" stroke-width="5" stroke-linejoin="round"><path d="M30 53L23 34H63L55 53V89H31Z" fill="#ffcb55"/>'+
      '<rect x="87" y="20" width="72" height="91" rx="10" fill="#e76850"/><rect x="78" y="15" width="90" height="12" rx="6" fill="#ffbd4c"/>'+
      '<rect x="102" y="35" width="42" height="33" rx="7" fill="#aceef8"/><rect x="15" y="66" width="86" height="44" rx="16" fill="#44ae9d"/>'+
      '<rect x="7" y="95" width="166" height="18" rx="8" fill="#fcc553"/>'+
      many(3,i=>'<circle cx="'+(36+47*i)+'" cy="118" r="18" fill="#624943"/><circle cx="'+(36+47*i)+'" cy="118" r="8" fill="#ffdeb2"/>')+'</g>'+
      line('M36 119H130','#ffe2a8',6));
  }
  function card(s,i){
    const n=s.cards[i];
    if(s.id==='time')return wrap('hb-ticket','<i>'+clockFace(n,false,true)+'</i><b>'+H.hhmm(n)+'</b>');
    return wrap('hb-gem hb-cut'+i,'<b>'+n+'</b>');
  }
  function arrange(s){
    const train=s.id==='time';
    const names=train?['出发','第二站','第三站','终点']:['千位','百位','十位','个位'];
    const slots=s.slots.map((i,j)=>{
      const active=i!==-1,name=names[j];
      return wrap('hb-socket','<small>'+name+'</small>'+
        btn('slot-'+j,active?card(s,i):'<b>＋</b>','hb-slot'+(s.target===j?' next':'')+(active?' filled':''),
          label(name+(active?'，'+(train?H.hhmm(s.cards[i]):s.cards[i]):'，空位'))+' data-drop="slot-'+j+'"'+(active?drag('tile-'+i):'')));
    }).join('');
    const tray=s.cards.map((n,i)=>{
      const filled=s.slots.includes(i);
      return btn('card-'+i,filled?'✓':card(s,i),'hb-card'+(filled?' used':''),filled?'disabled':drag('tile-'+i));
    }).join('');
    return wrap(train?'hb-yard':'hb-vault',
      (train?wrap('hb-engine',engine()):'<i class="hb-brass"></i><i class="hb-brass other"></i>')+
      wrap('hb-sockets',slots)+wrap('hb-tray',tray));
  }
  function adjust(value,step,max,word){
    return wrap('hb-adjust',btn('minus','−','round',label('减少'+step)+(value<=0?' disabled':''))+
      '<b>'+value+' '+word+'</b>'+btn('plus','＋','round',label('增加'+step)+(value>=max?' disabled':'')));
  }
  function clocks(s){
    const panel=(title,t)=>wrap('hb-timecard','<b>'+title+'</b>'+wrap('hb-clock',clockFace(t))+'<span>'+H.hhmm(t)+'</span>');
    return wrap('hb-clocks',panel('出发时刻',s.times[0])+
      '<div class="hb-elapsed"><div data-drag="dial" class="hb-dial">'+clockFace(s.elapsed,true)+'</div>'+
      adjust(s.elapsed,5,55,'分')+'</div>'+panel((s.stage===1?'第三站':'终点')+'到达时刻',s.times[s.stage+1]));
  }
  const pad=()=>wrap('hb-pad',many(10,i=>btn('digit-'+i,i,'hb-key')));
  function ledger(s){
    const q=s.ledgers[s.stage],len=q.wrong.length;
    const row=(v,prefix='')=>'<div><i>'+prefix+'</i>'+[...String(v).padStart(len,' ')].map(ch=>'<b>'+ch+'</b>').join('')+'</div>';
    const cells=[...q.wrong].map((v,i)=>{
      const selected=i===s.column,d=selected&&s.ink!==-1?s.ink:v;
      return btn('col-'+i,d,'hb-number'+(selected?' selected':'')+(String(d)!==v?' corrected':''),
        pressed(selected)+drag('roll-'+i)+' '+label('个十百千'[len-1-i]+'位 '+d));
    }).join('');
    return wrap('hb-ledger','<h2>'+['收货单','发货单','月末盘点'][s.stage]+'</h2>'+row(q.a)+row(q.b,q.op)+'<div class="hb-answer"><i></i>'+cells+'</div>')+
      wrap('hb-stamper','<h2>修复印章</h2><p>只有一个数字错了</p>'+pad()+
        '<div class="hb-ink">'+(s.column===-1?'先找写错的那一位':'原来是 '+q.wrong[s.column]+'　改为 '+(s.ink===-1?'？':s.ink))+'</div>');
  }

  function animal(kind){
    const eye=(x,y)=>oval(x,y,4,5,'#523534')+oval(x-1,y-1,1.6,1.6,'white');
    const cheeks=oval(-21,-4,6,3,'#ff9182')+oval(21,-4,6,3,'#ff9182');
    return svg('-55 -49 110 98',oval(0,35,46,6,'#459eac77')+(kind===0?
      '<g stroke="#aa4c36" stroke-width="3.5" stroke-linejoin="round">'+
      '<path fill="#ff904b" d="M-22 -14Q-58 -42 -47 -4Q-54 36 -17 13ZM-19 -17Q-13 -48 10 -36L27 -15Z"/>'+
      '<ellipse cx="7" cy="0" rx="37" ry="30" fill="#ffae51"/>'+
      '<path fill="#ff8446" d="M-15 5Q-40 5 -25 22Q-12 25 -10 13Z"/></g>'+
      oval(11,13,25,13,'#ffda8d')+oval(-10,-19,7,3,'#fff1b6')+oval(3,-21,3,3,'#fff1b6')+
      eye(0,-7)+eye(26,-7)+oval(-8,3,6,3,'#ff8672')+oval(33,3,6,3,'#ff8672')+
      line('M7 2Q13 9 19 2','#99432f',3):
      '<g stroke="#24665b" stroke-width="3.5"><ellipse cy="18" rx="30" ry="19" fill="#72cc78"/>'+
      '<path fill="#9adf7c" d="M-31 -18C-37 -44 -7 -48 0 -30C8 -48 37 -44 31 -18C55 28 -55 28 -31 -18Z"/></g>'+
      oval(-18,-24,10,11,'#fff')+oval(18,-24,10,11,'#fff')+eye(-17,-22)+eye(17,-22)+cheeks+
      line('M-9 -5Q0 2 9 -5','#285348',3)+oval(0,22,17,8,'#fffbc2')+
      oval(-28,26,12,6,'#95dc7d')+oval(28,26,12,6,'#95dc7d')));
  }
  function comic(s){
    const n=H.amount(s),name=hero[s.kind],unit=s.kind?'只':'条',arriving=s.dir===1;
    if(s.stage===2){
      const panel=(title,value,footer)=>wrap('hb-strip','<b>'+title+'</b>'+wrap('hb-figures',many(value,()=>'<i>'+animal(s.kind)+'</i>'))+footer);
      return wrap('hb-frames',panel('原来有 '+n+' '+unit+name,n,'<p>① 故事开始</p>')+
        panel((arriving?'又来':'游走')+'了 '+s.stamps.length+' '+unit,s.stamps.length,'<p>② '+(arriving?'来了 ＋':'走了 －')+'</p>')+
        panel('现在有几'+unit+'？',s.result,adjust(s.result,1,8,unit)));
    }
    let tools,cells;
    if(s.stage===0){
      tools='<b>选主角</b>'+hero.map((text,i)=>btn('kind-'+i,animal(i)+text,'hb-kind',pressed(s.kind===i))).join('')+
        '<p>圈了 '+s.marked.length+' '+unit+'</p>';
      cells=s.animals.map((t,i)=>btn('mark-'+i,animal(t),'hb-buddy',pressed(s.marked.includes(i))+' '+label('第'+(i+1)+'位，'+hero[t]))).join('');
    }else{
      tools=btn('add','又来了','hb-kind',pressed(arriving))+btn('take','游走了','hb-kind',pressed(!arriving))+
        '<div class="hb-stock" '+(arriving?'data-drag="sticker"':'data-drop="shore"')+'>'+animal(s.kind)+'</div>'+
        '<p>'+(arriving?'来了':'游走')+' '+s.stamps.length+' '+unit+'</p>';
      cells=many(8,i=>{
        const marked=s.stamps.includes(i),visible=i<n||marked;
        const text=marked?(arriving?'刚来的':'游走的')+name:i<n?name:'空位';
        return btn('stamp-'+i,visible?animal(s.kind):'＋','hb-buddy'+(visible?'':' empty')+(marked&&!arriving?' gone':''),
          pressed(marked)+' '+label('第'+(i+1)+'格，'+text)+' data-drop="stamp-'+i+'"'+(!arriving&&i<n?drag('friend-'+i):''));
      });
    }
    return wrap('hb-tools',tools)+wrap('hb-pond',(s.stage?'<p>原来有 '+n+' '+unit+name+'，选 1 到 3 '+unit+'来或走</p>':'<p>圈出池塘里所有的'+name+'</p>')+
      wrap('hb-water'+(s.stage?' eight':''),cells));
  }
  function mapArt(s){
    const step=(i,j)=>'M'+mapXY[i].join(' ')+'L'+mapXY[j].join(' ');
    const body=path('M0 282Q98 156 210 228T436 252T761 167V445H0Z','#b4dc86')+
      path('M146 0Q270 170 117 271T220 445H280Q59 389 195 285T203 0Z','#79cec6')+
      put('twig',93,62,1.06)+put('twig',696,399,.97)+put('lotus',131,323,.63)+put('lotus',193,100,.6)+
      put('blossom',166,415,.9)+put('blossom',600,408,1.1)+put('blossom',653,45,1.2)+
      H.links.map(([i,j])=>line(step(i,j),'#ba9864',23)+line(step(i,j),'#ffe3ac',17)).join('')+
      s.path.slice(1).map((j,k)=>line(step(s.path[k],j),'#e96351',10)).join('')+
      H.links.map(([i,j],k)=>{
        const x=(mapXY[i][0]+mapXY[j][0])/2,y=(mapXY[i][1]+mapXY[j][1])/2;
        return oval(x,y,26,21,'#8c5a3d')+oval(x,y-1,23,18,'#fff9df')+
          '<text x="'+x+'" y="'+(y+6)+'" font-size="21" text-anchor="middle" fill="#673c28">'+s.fares[k]+'</text>';
      }).join('');
    const icons=[put('house',39,48,.33),put('tree',37,46,.46)+oval(29,17,5,5,'#ff6c47')+oval(46,14,5,5,'#ff6c47'),
      put('tower',38,43,.48),put('lotus',37,34,.84),
      line('M5 41Q37 6 69 41','#99633a',12)+line('M5 27Q37 -9 69 27M9 23V43M34 13V32M63 23V43','#be7947',5)];
    return svg('0 0 760 444',body)+mapXY.map(([x,y],k)=>{
      const current=s.path.at(-1)===k,visited=s.path.includes(k);
      return btn('node-'+k,'<i>'+svg('0 0 76 50',icons[k])+'</i>'+H.places[k],
        'hb-place'+(current?' here':'')+(visited?' visited':''),drag('node-'+k,'node-'+k)+
        ' style="left:'+(x-53)+'px;top:'+(y-43)+'px" '+label(H.places[k]+(current?'，当前位置':visited?'，已到过':'')));
    }).join('');
  }
  function map(s){
    const complete=H.home(s),stops=H.minutes(s);
    const route='<p class="hb-route">'+(stops.length?stops.join(' + '):'每段路标着分钟数')+'</p>';
    const ready=complete?wrap('hb-tally','<div><b>'+(s.answer||'？')+' 分</b>'+
      btn('erase','退格','hb-key')+'</div>'+pad()):'';
    const list=complete?ready:'<div class="hb-list">'+[1,2,0].map(i=>'<span>'+(i&&s.path.includes(i)?'✓ ':'○ ')+
      (i?H.places[i]:'回到家')+'</span>').join('')+'</div>';
    const trace='<svg id="hb-trace" viewBox="0 0 760 444" aria-hidden="true"></svg>';
    return wrap('hb-map',mapArt(s)+trace)+wrap('hb-plan','<h2>'+(complete?'一共几分？'+btn('undo','退一步','hb-redraw'):'远足清单')+'</h2>'+route+list);
  }
  function paint(s,dragging=false){
    const before=document.activeElement?.dataset?.act;
    $('hb-head').innerHTML=heading(s);
    const work=$('hb-work');
    work.className='hb-'+s.id+(s.ready?' hb-success':'');
    work.innerHTML=s.id==='numbers'||s.id==='time'&&!s.stage?arrange(s):s.id==='time'?clocks(s):
      s.id==='sums'?ledger(s):s.id==='comic'?comic(s):map(s);
    if(s.ready)for(const el of work.querySelectorAll('button'))el.disabled=true;
    $('hb-tip').textContent=hints(s);
    $('hb-tip').className=s.ready?'passed':s.bad?'retry':'';
    $('hb-actions').innerHTML=actions(s);
    if(!dragging&&before?.startsWith('harbor-')){
      const target=s.ready?'harbor-next':before;
      (scene.querySelector('[data-act="'+target+'"]:enabled')||work.querySelector('button:enabled'))?.focus({preventScroll:true});
    }
  }
  return {sceneHtml,paint,mapXY};
})();

function openHarbor(id){
  const H=harborLab,V=harborView,s=H.create(id);
  if(!s)return false;
  swap('harbor',V.sceneHtml(id));
  const work=$('hb-work'),ghost=$('hb-float'),cleanup=[];
  let held=null,closed=false,skip=false;
  const paused=()=>closed||document.hidden||!sheet.hidden||(typeof systemActive!=='undefined'&&!systemActive);
  function on(el,type,fn,capture=false){
    el.addEventListener(type,fn,capture);
    cleanup.push(()=>el.removeEventListener(type,fn,capture));
  }
  function release(){
    const h=held;held=null;
    ghost.hidden=true;ghost.innerHTML='';
    if(h?.key==='node')$('hb-trace').innerHTML='';
    work.querySelector('.hb-over')?.classList.remove('hb-over');
    h?.from.classList.remove('hb-dragged');
    if(h&&work.hasPointerCapture?.(h.id))work.releasePointerCapture(h.id);
  }
  function close(){
    if(closed)return;
    closed=true;release();for(const fn of cleanup)fn();
    if(globalThis.finishIsland===close){
      globalThis.finishIsland=null;globalThis.harborAction=null;
    }
  }
  function play(a){
    if(paused()||typeof a!=='string'||!a.startsWith('harbor-'))return false;
    const result=H.act(s,a.slice(7));
    if(result==='finish'){
      close();globalThis.finishQuest(id,H.rank(s));return true;
    }
    if(!result)return true;
    if(result==='pass'){sound.play('bloom');burst(572,341,22,157)}
    else sound.play(result==='move'?'drop':result==='new'?'tap':'hint',s.stage+1);
    V.paint(s,Boolean(held?.moved));return true;
  }
  function down(e){
    skip=false;
    if(paused()||held||s.ready||e.isPrimary===false||e.button!==0)return;
    const from=e.target.closest('[data-drag]');
    if(!from||from.disabled)return;
    const [key,index]=from.dataset.drag.split('-'),k=Number(index);
    if(key==='node'&&k!==s.path.at(-1))return;
    const rect=from.getBoundingClientRect(),scale=work.getBoundingClientRect().width/1128;
    held={from,key,k,rect,scale,id:e.pointerId,x:e.clientX,y:e.clientY,moved:false,
      ink:key==='roll'?(s.column===k&&s.ink!==-1?s.ink:+s.ledgers[s.stage].wrong[k]):0};
  }
  const dropAt=e=>document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-drop]');
  function turn(e){
    const h=held;
    if(h.key==='dial'){
      const r=h.rect,x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2;
      if(Math.hypot(x,y)<20*h.scale)return;
      const minutes=((Math.round(Math.atan2(x,-y)*6/Math.PI)+12)%12)*5;
      if(minutes!==s.elapsed)play('harbor-dial-'+minutes);
    }else if(h.key==='roll'){
      const n=((h.ink+Math.round((h.y-e.clientY)/(h.scale*29)))%10+10)%10;
      if(n!==s.ink||h.k!==s.column)play('harbor-roll-'+h.k+'-'+n);
    }else if(h.key==='node'){
      const p=work.getBoundingClientRect(),x=(e.clientX-p.left)/h.scale,y=(e.clientY-p.top)/h.scale;
      // 低帧率下，一次移动事件可能已经越过整座桥。按途经的先后顺序处理各站。
      const x0=h.px??(h.x-p.left)/h.scale,y0=h.py??(h.y-p.top)/h.scale;
      const dx=x-x0,dy=y-y0,len=dx*dx+dy*dy;
      h.px=x;h.py=y;
      if(!len)return;
      const hits=[];
      V.mapXY.forEach(([cx,cy],i)=>{
        const t=Math.min(1,Math.max(0,((cx-x0)*dx+(cy-y0)*dy)/len));
        if(Math.hypot(cx-x0-t*dx,cy-y0-t*dy)<=52)hits.push([t,i]);
      });
      for(const [,i] of hits.sort((a,b)=>a[0]-b[0])){
        if(i===s.path.at(-1)||i===h.last||H.home(s))continue;
        h.last=i;play('harbor-node-'+i);
      }
      if(h.last!=null&&Math.hypot(x-V.mapXY[h.last][0],y-V.mapXY[h.last][1])>52)h.last=null;
      const [cx,cy]=V.mapXY[s.path.at(-1)];
      $('hb-trace').innerHTML=H.home(s)?'':'<path d="M'+cx+' '+cy+'L'+x+' '+y+'" fill="none" stroke="#d4483c" stroke-width="8" stroke-dasharray="2 14" stroke-linecap="round"/>';
    }else{
      const r=scene.getBoundingClientRect();
      ghost.style.left=(e.clientX-r.left)/h.scale+'px';ghost.style.top=(e.clientY-r.top)/h.scale+'px';
      const target=dropAt(e);
      work.querySelector('.hb-over')?.classList.remove('hb-over');
      target?.classList.add('hb-over');
    }
  }
  function move(e){
    const h=held;
    if(!h||h.id!==e.pointerId)return;
    if(paused()){release();return}
    if(!h.moved){
      if(Math.hypot(e.clientX-h.x,e.clientY-h.y)<8*h.scale)return;
      h.moved=true;skip=true;work.setPointerCapture?.(e.pointerId);
      if(['tile','sticker','friend'].includes(h.key)){
        ghost.hidden=false;ghost.innerHTML=h.from.innerHTML;h.from.classList.add('hb-dragged');
      }
    }
    turn(e);
  }
  function up(e){
    const h=held;
    if(!h||h.id!==e.pointerId)return;
    if(paused()||e.type==='pointercancel'){release();return}
    if(!h.moved&&h.key!=='dial'){release();return}
    turn(e);
    const dest=dropAt(e)?.dataset.drop||'';
    release();
    if(h.key==='tile'&&/^slot-[0-3]$/.test(dest))play('harbor-put-'+h.k+'-'+dest.slice(-1));
    if(h.key==='sticker'&&/^stamp-[0-7]$/.test(dest))play('harbor-'+dest);
    if(h.key==='friend'&&dest==='shore')play('harbor-stamp-'+h.k);
  }
  function keyboard(e){
    if(paused()||held||e.altKey||e.ctrlKey||e.metaKey||e.defaultPrevented)return;
    const key=e.key,up=key==='ArrowUp'||key==='ArrowRight',down=key==='ArrowDown'||key==='ArrowLeft';
    let op='';
    if(key==='Enter'&&e.target?.tagName!=='BUTTON')op=s.ready?'next':'check';
    if(!s.ready){
      if(/^[0-9]$/.test(key)){
        const n=Number(key);
        if(id==='numbers'||id==='time'&&!s.stage){
          const i=id==='numbers'?s.cards.indexOf(n):n-1;
          if(i>=0&&i<4&&!s.slots.includes(i))op='card-'+i;
        }else if(id==='sums'||id==='comic'&&s.stage===2||id==='spring'&&H.home(s))op='digit-'+key;
      }
      if((id==='time'&&s.stage||id==='comic'&&s.stage===2)&&(up||down))op=up?'plus':'minus';
      if(id==='sums'&&['ArrowLeft','ArrowRight'].includes(key)){
        const len=s.ledgers[s.stage].wrong.length;
        op='col-'+(s.column===-1?len-1:(s.column+(up?1:-1)+len)%len);
      }
      if(key==='Backspace'&&id==='spring')op=H.home(s)?'erase':'undo';
    }
    if(op){e.preventDefault();if(!e.repeat)play('harbor-'+op)}
  }
  on(work,'pointerdown',down);
  on(globalThis,'pointermove',move);on(globalThis,'pointerup',up);on(globalThis,'pointercancel',up);
  on(work,'click',e=>{if(skip&&e.detail){e.stopPropagation();skip=false}},true);
  on(globalThis,'blur',release);on(document,'visibilitychange',release);on(globalThis,'keydown',keyboard);
  globalThis.harborAction=play;globalThis.finishIsland=close;
  V.paint(s);guide(H.catalog[id][1]);return true;
}
