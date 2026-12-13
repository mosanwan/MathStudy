// 萤火灯塔、湖畔补给站。十进制小端数组与画面的个位、十位、百位、千位、万位一一对应。
const stockLab=(()=>{
  const names=['萤火成灯','灯塔报码','航标排队','港口备货','仓库点货','补给出航'];
  const places=['个','十','百','千','万'];
  const units=['一','十','百','千','万'];
  const weights=[1,10,100,1000,10000];
  const digits=(value,width=5)=>Array.from({length:width},(_,i)=>Math.floor(value/weights[i])%10);
  const number=arr=>arr.reduce((v,n,i)=>v+n*weights[i],0);
  function spoken(value){
    if(value===0)return '零';
    const chars='零一二三四五六七八九',d=digits(value);
    let text='',gap=false;
    for(let k=4;k>=0;k--){
      if(!d[k]){if(text)gap=true;continue;}
      if(gap)text+='零';
      if(!(k===1&&d[k]===1&&!text))text+=chars[d[k]];
      if(k)text+=places[k];
      gap=false;
    }
    return text;
  }
  function missions(unit,stage,random=Math.random){
    const rand=(a,b)=>a+Math.floor(random()*(b-a+1));
    const pick=arr=>arr[rand(0,arr.length-1)];
    const shuffle=items=>{
      const arr=items.slice();
      for(let i=arr.length-1;i>0;i--){
        const j=rand(0,i);[arr[i],arr[j]]=[arr[j],arr[i]];
      }
      if(arr.every((v,i)=>v===items[i]))arr.push(arr.shift());
      return arr;
    };
    const pack=(a,k)=>({kind:'pack',a,k,answer:a+weights[k]});
    const route=(seq,label)=>({kind:'route',seq,label,options:shuffle(seq)});
    const count=(a,step)=>route([0,1,2,3].map(i=>a+i*step),'每次'+(step>0?'多':'少')+Math.abs(step));
    const rod=answer=>({kind:'rod',answer});
    const read=(answer,near)=>({kind:'read',answer,options:shuffle([answer,...near])});
    const write=answer=>({kind:'write',answer});
    const compare=(a,b,other)=>({kind:'compare',a,b,other,answer:Math.sign(a-b)});
    const near=(v,step)=>{
      const lo=Math.floor(v/step)*step;
      return {kind:'near',v,step,options:[lo,lo+step],answer:Math.round(v/step)*step};
    };
    const math=(kind,a,op,b,story='',proof='')=>({kind,a,b,op,story,proof,answer:op==='+'?a+b:a-b});
    const mental=(...args)=>math('mental',...args);
    const column=(...args)=>math('column',...args);
    const story=(...args)=>math('story',...args);
    const estimate=(a,b,up)=>{
      // 取同方向的界限。向上估仍装得下、向下估仍超载，判断才有把握。
      const round=v=>(up?Math.ceil(v/100):Math.floor(v/100))*100;
      const rough=[round(a),round(b)],cap=rough[0]+rough[1]-(up?0:100);
      return {kind:'estimate',a,b,rough,cap,up,answer:Number(a+b<=cap)};
    };
    const h=rand(2,8),t=rand(2,8),u=rand(1,8);
    if(unit==='numbers'){
      if(stage===0)return [
        pack(h*100+t*10+9,0),count(h*100+98,1),pack(990,1),
        count(h*1000+980,10),pack(h*1000+900,2),pack(9000,3)
      ];
      if(stage===1)return [
        rod(h*100+u),read(t*100+u,[t*100+u*10,t*1000+u]),
        write(h*1000+u),rod(h*1000+t*10+u),
        read(h*1000+t*10,[h*1000+t*100,h*1000+t]),write(t*1000+h*100)
      ];
      const v=h*1000+t;
      return [
        compare(h*100+u,1000),compare(h*1000+t*10,v),
        compare(t*100,t*100,t+' 个百'),
        route([h*1000-1,v,h*1000+t*10,h*1000+t*100],'从小到大'),
        near(rand(2,8)*100+pick([13,24,42,61,73,88]),100),
        near(v+pick([140,270,620,840]),100),mental(h*100,'+',t*100),mental(9000,'−',u*1000)
      ];
    }
    if(stage===0){
      const up=estimate(200+rand(7,82),300+rand(6,76),true);
      const down=estimate(400+rand(7,86),200+rand(4,72),false);
      return [mental(h*100,'+',t*100),mental(9000,'−',h*1000),mental(h*1000,'−',u*100),
        mental(t*1000,'+',1000),...(rand(0,1)?[up,down]:[down,up])];
    }
    if(stage===1)return [
      column(218+10*rand(0,2),'+',123+rand(0,4)),
      column(470+rand(6,9),'+',350+rand(5,9)),
      column(864,'−',243+rand(3,6)),
      column(522+rand(0,2),'−',267+rand(0,2)),
      column(100*h,'−',100*(h-2)+rand(31,79)),
      column(h*1000+38,'+',967)
    ];
    const a=rand(235,379),b=rand(135,262),sum=a+b;
    const start=rand(701,894),away=rand(218,348),left=start-away;
    return [
      story(a,'+',b,'早上收到 '+a+' 箱红莓，下午又到 '+b+' 箱。今天一共收到几箱？'),
      story(sum,'−',b,'验算一下。把下午的货移开，还剩几箱？',a+' ＋ '+b+' ＝ '+sum),
      story(start,'−',away,'仓里有 '+start+' 箱小鱼，送走 '+away+' 箱。还剩几箱？'),
      story(left,'+',away,'倒过来验算。把剩下的和送走的合起来，能还原原来的箱数吗？',start+' − '+away+' ＝ '+left)
    ];
  }
  function reset(s){
    s.q=s.list[s.index];
    const q=s.q;
    s.word='';s.sign='';s.part=0;s.tip='';s.checked=false;s.miss=false;s.packed=false;
    s.chosen=[];s.stacks=[0,0,0,0,0];
    if(q.kind==='pack')s.stacks=digits(q.a);
    if(q.kind==='column'){
      const n=Math.max(String(q.a).length,String(q.answer).length);
      s.top=digits(q.a,n);s.bottom=digits(q.b,n);s.written=[];s.shift=false;
      s.original=s.top.slice();
    }
  }
  function create(unit,stage,random){
    const s={unit,stage,title:names[stage+(unit==='sums'?3:0)],list:missions(unit,stage,random),
      index:0,missed:0,done:false,posted:false};
    reset(s);return s;
  }
  const need=s=>s.q.op==='+'?s.top[s.part]+s.bottom[s.part]>=10:s.top[s.part]<s.bottom[s.part];
  const digit=s=>s.q.op==='+'?(s.top[s.part]+s.bottom[s.part])%10:s.top[s.part]-s.bottom[s.part];
  const rank=s=>1+Number(s.missed<=1)+Number(s.missed===0);
  function feedback(s,text,wrong=false){
    s.tip=text;
    if(wrong&&!s.miss){s.missed++;s.miss=true;}
    return wrong?'wrong':'hint';
  }
  function success(s,text){
    s.tip=text;s.checked=true;
    if(s.index===s.list.length-1){s.done=true;return 'finish';}
    return 'pass';
  }
  function columnAction(s,op,k){
    const q=s.q,i=s.part,add=q.op==='+',a=s.top[i],b=s.bottom[i];
    if(op==='exchange'){
      if(s.shift)return '';
      if(!need(s))return feedback(s,add?'这一位不满十，直接写下得数。':'这一位够减，直接算一算。',true);
      if(add){
        s.top[i+1]+=1;
        s.tip=a+' ＋ '+b+' 满十，向'+places[i+1]+'位进 1。';
      }else{
        let j=i+1;
        while(j<s.top.length&&s.top[j]===0)j++;
        if(j===s.top.length)return '';
        s.top[j]--;
        for(let n=j-1;n>i;n--)s.top[n]=9;
        s.top[i]+=10;
        s.tip=j===i+1?'退 1 个'+units[j]+'，换成 10 个'+units[i]+'。':
          '先从'+places[j]+'位退 1，逐位换十。中间的 0 变成 9。';
      }
      s.shift=true;return 'move';
    }
    if(op!=='digit'||!Number.isInteger(k)||k<0||k>9)return '';
    if(!s.shift&&need(s))return feedback(s,add?'满十啦。先点「进 1」，再写这一位。':'不够减。先点「退 1」，再算一算。');
    if(k!==digit(s))return feedback(s,add?
      '把 '+a+' 和 '+b+' 合起来，写个位上的数。':
      '这一列用 '+a+' 减 '+b+'，从上往下算。',true);
    s.written.push(k);s.part++;s.shift=false;
    if(s.part===s.top.length)return success(s,q.a+' '+q.op+' '+q.b+' ＝ '+q.answer);
    s.tip='轮到'+places[s.part]+'位了。';return 'move';
  }
  function action(s,key){
    if(s.done)return '';
    if(s.checked){
      if(key!=='next')return '';
      s.index++;reset(s);return 'next';
    }
    const q=s.q,[op,arg]=key.split('-'),k=Number(arg);
    if(key==='help')return feedback(s,hint(s));
    if(q.kind==='column')return columnAction(s,op,k);
    if(q.kind==='pack'){
      if(!s.packed){
        if(key!=='catch')return '';
        s.stacks[q.k]++;s.packed=true;s.tip='哪一栏凑够 10 个了？点它合成。';return 'move';
      }
      if(s.stacks.includes(10)){
        if(op!=='pack'||!Number.isInteger(k)||k<0||k>3)return '';
        if(s.stacks[k]!==10)return feedback(s,'这里有 '+s.stacks[k]+' 个'+units[k]+'，还不够 10 个。',true);
        s.stacks[k]=0;s.stacks[k+1]++;
        s.tip='10 个'+units[k]+'合成 1 个'+units[k+1]+'！';return 'move';
      }
    }
    if(q.kind==='rod'){
      if(op==='bead'&&/^[0-3]$/.test(arg)){
        const n=Number(key.split('-')[2]);
        if(!(Number.isInteger(n)&&n>=0&&n<=9))return '';
        s.stacks[k]=n;s.tip='';return 'move';
      }
      if(key!=='check')return '';
      if(number(s.stacks)===q.answer)return success(s,spoken(q.answer)+'，写作 '+q.answer+'。');
      const expected=digits(q.answer),i=[3,2,1,0].find(i=>s.stacks[i]!==expected[i]);
      return feedback(s,'再看看'+places[i]+'位。没有的数位要空着。',true);
    }
    if(q.kind==='route'){
      if(key==='undo'&&s.chosen.length){s.chosen.pop();s.tip='';return 'move';}
      if(op!=='buoy'||!Number.isInteger(k)||q.options[k]===undefined||s.chosen.includes(k))return '';
      if(q.options[k]!==q.seq[s.chosen.length])return feedback(s,hint(s),true);
      s.chosen.push(k);s.tip='';
      return s.chosen.length===q.seq.length?success(s,q.seq.join(' → ')):'move';
    }
    if(q.kind==='estimate'){
      if(op!=='pick'||![0,1].includes(k))return '';
      if(s.part<2){
        const value=s.part?q.b:q.a,v=Math.floor(value/100)*100+k*100;
        if(v!==q.rough[s.part])return feedback(s,q.up?'往大估，看看哪个整百数比它大。':'往小估，看看哪个整百数比它小。',true);
        s.part++;s.tip=s.part===2?'把两个整百数合起来，比一比。':'另一批也往同方向估一估。';return 'move';
      }
      return k===q.answer?success(s,q.up?'往大估也装得下，放心出航！':'往小估都超了，需要多一条船。'):feedback(s,hint(s),true);
    }
    if(['read','near','compare'].includes(q.kind)){
      if(op!=='pick'||!Number.isInteger(k)||k<0||k>(q.kind==='near'?1:2))return '';
      const v=q.kind==='compare'?k-1:q.options[k];
      if(v!==q.answer)return feedback(s,hint(s),true);
      return success(s,q.kind==='read'?spoken(v):q.kind==='near'?q.v+' 离 '+v+' 更近。':'两边的大小关系找对了！');
    }
    if(q.kind==='story'){
      if(key==='plus'||key==='minus'){
        s.sign=key==='plus'?'+':'−';s.tip='';return 'move';
      }
      if(!s.sign&&key==='check')return feedback(s,'先选加号或减号，再点确认。');
    }
    if(!['story','write','pack','mental'].includes(q.kind))return '';
    if(op==='digit'&&/^[0-9]$/.test(arg)&&s.word.length<5){
      s.word=s.word==='0'?arg:s.word+arg;s.tip='';return 'move';
    }
    if(key==='erase'&&s.word){s.word=s.word.slice(0,-1);s.tip='';return 'move';}
    if(key!=='check')return '';
    if(!s.word)return feedback(s,'先点下方数字，写出你的答案。');
    if(q.kind==='story'&&s.sign!==q.op)return feedback(s,hint(s),true);
    if(Number(s.word)!==q.answer){
      s.word='';
      return feedback(s,q.kind==='story'?'运算选对了！从个位开始再算一次。':hint(s),true);
    }
    return success(s,q.kind==='write'?spoken(q.answer)+'，写作 '+q.answer+'。':
      q.kind==='pack'?'十个一组，灯塔亮到 '+q.answer+'！':q.a+' '+q.op+' '+q.b+' ＝ '+q.answer);
  }
  function hint(s){
    const q=s.q;
    switch(q.kind){
      case 'pack':return !s.packed?'先接住新来的灯，再找满十的一栏。':s.stacks.includes(10)?'点满 10 个的数位，向左合成 1 个。':'从最高位开始写，空着的位写 0。';
      case 'rod':return '一颗珠子表示这一位的一个单位。点亮第几颗，就有几颗。';
      case 'read':return '中间连续的 0 只读一个零，末尾的 0 不读。';
      case 'write':return '先找千位，再依次写百位、十位、个位。空位写 0。';
      case 'compare':return q.other?'把几个百写成数，再比较。':'位数多的数大。位数相同，从最高位比起。';
      case 'route':return q.label==='从小到大'?'先找最小的。位数相同，从最高位比起。':
        s.chosen.length?'从 '+q.seq[s.chosen.length-1]+' 出发，'+q.label+'。':'先找到起点 '+q.seq[0]+'。';
      case 'near':return '小船在两个整百数之间。看看它在中点的哪一边。';
      case 'estimate':return q.up?'往大估还装得下，实际就能装下。':'往小估都装不下，实际更装不下。';
      case 'mental':return q.a%1000===0&&q.b%1000===0?'先算几个千，再写出总数。':'把两个数都看成几个百。1 个千是 10 个百。';
      case 'column':return s.shift?'看上面换好的数，再算这一位。':q.op==='+'?'从右向左算，满十向前一位进 1。':'上面的数不够减时，向前一位退 1 当 10。';
      case 'story':return q.op==='+'?'要把两批合在一起，数量会变多。':'移走一批后，还剩的数量会变少。';
    }
  }
  return {names,places,weights,spoken,number,digits,missions,create,action,rank,hint,need,digit};
})();

// 岸边的信号灯随任务逐渐点亮。所有图形在本机绘制。
const stockView=(()=>{
  const L=stockLab;
  const list=(n,draw)=>Array.from({length:n},(_,i)=>draw(i)).join('');
  const svg=(w,h,body,cls='')=>'<svg viewBox="0 0 '+w+' '+h+'" class="'+cls+'" aria-hidden="true">'+body+'</svg>';
  const circle=(x,y,r,c)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
  const panel=(x,y,w,h,r,c)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`;
  const cmd=(key,text,cls='white',extra='')=>button('stock-'+key,text,cls,extra);
  const disabled=flag=>flag?'disabled':'';
  function lighthouse(){
    return `<g transform="translate(177 172)" stroke="#5b375c" stroke-width="4" stroke-linejoin="round">
      <path d="M-74 136Q-84 98 -39 86L50 92Q93 95 91 134Z" fill="#64ad8a"/>
      <path d="M-36 -5L-54 108Q0 129 54 108L36 -5Z" fill="#fff4c7"/>
      <path d="M-40 22L39 2L43 31L-46 53ZM-48 78L46 54L50 83L-52 109Z" stroke="none" fill="#f06b71"/>
      ${panel(-17,67,34,48,17,'#603760')}${panel(-10,70,20,19,9,'#ffa74b')}
      ${panel(-36,-58,72,62,8,'#ffe984')}
      <path d="M-44 -53Q-10 -65 -4 -91L4 -91Q9 -65 44 -53L44 -45L-44 -45Z" fill="#e57073"/>
      ${circle(0,-92,7,'#ffc76c')}${panel(-49,-7,98,16,8,'#6865a4')}
      <path d="M-22 -44V-8M22 -44V-8" fill="none"/>
      ${circle(0,-26,12,'#fffcdb')}${circle(0,34,10,'#85deef')}
      <path d="M18 -32L166 -80L166 31L18 -20Z" fill="url(#stkRay)" stroke="none"/>
    </g>`;
  }
  function storehouse(){
    return `<g transform="translate(166 208)" stroke="#863d32" stroke-width="4" stroke-linejoin="round">
      ${panel(-101,-40,202,120,13,'#ffce85')}
      <path d="M-119 -30L-70 -99L70 -99L119 -30Z" fill="#e96451"/>
      ${list(7,i=>panel(-111+i*32,-36,32,25,10,i%2?'#fff6cd':'#db553d'))}
      ${panel(-43,-12,86,94,9,'#873c37')}
      ${list(3,i=>panel(-28,61-21*i,56,18,5,'#e19851'))}
      ${[-1,1].map(d=>panel(d*71-14,11,28,31,6,'#80e8e1')).join('')}
      <path d="M-35 -66L-21 -76L-13 -70H15L24 -76L36 -66L32 -43H-32Z" fill="#fff2c3"/>
      ${circle(-13,-57,2,'#603036')}${circle(13,-57,2,'#603036')}
      <path d="M-5 -57L0 -53L5 -57" fill="none"/>
    </g>`;
  }
  function sky(night){
    const horizon=night?'#ffc1a9':'#fff4bb',top=night?'#323167':'#69ceef';
    const mountain=night?'#6462a3':'#65bea7',near=night?'#293566':'#3c9586';
    return svg(1200,750,`
      <defs>
        <linearGradient id="stkAir" x1="0" y1="0" x2="0" y2="1">
          <stop stop-color="${top}"/><stop offset=".6" stop-color="${night?'#916aa9':'#b0eddf'}"/><stop offset="1" stop-color="${horizon}"/>
        </linearGradient>
        <linearGradient id="stkSea" x1="0" y1="0" x2="0" y2="1">
          <stop stop-color="${night?'#7866ad':'#64d9d9'}"/><stop offset="1" stop-color="${night?'#172c5b':'#238bb4'}"/>
        </linearGradient>
        <linearGradient id="stkRay"><stop stop-color="#fff9bb" stop-opacity=".9"/><stop offset="1" stop-color="#fff9bb" stop-opacity="0"/></linearGradient>
      </defs>
      ${panel(0,0,1200,435,0,'url(#stkAir)')}
      ${circle(259,61,41,'#ffef98')}${night?circle(275,49,35,top):''}
      ${list(night?54:7,i=>night?circle(i*193%1192,11+i*43%296,1+i%3,'#fff4bf'):
        panel(11+i*171,i*179%241+15,83+i*7,16,10,'#fffcde'))}
      <path d="M0 244Q105 165 216 299Q390 193 604 261Q819 178 996 228Q1108 163 1200 214V463H0Z" fill="${mountain}"/>
      <path d="M0 331Q172 241 259 306Q612 249 792 307Q1057 190 1200 283V410H0Z" fill="${near}"/>
      ${panel(0,365,1200,390,0,'url(#stkSea)')}
      ${list(64,i=>panel(i*163%1200,371+i*171%376,14+i%5*11,2+i%4,3,i%3?'#ffffff45':'#ffed9666'))}
      ${night?lighthouse():storehouse()}
      <g fill="#eb9b4c" stroke="#673c39" stroke-width="4">${panel(8,290,309,18,6,'#d67e3d')}
        ${[24,84,196,281].map(x=>panel(x,302,17,73,6,'#9e6143')).join('')}
      </g>
      ${list(17,i=>`<g class="stk-glow" style="animation-delay:-${i*.33}s" transform="translate(${12+i*129%283} ${148+i*49%452})">
        ${circle(0,0,9,'#ffc4434a')}${circle(0,0,4,'#fff6ae')}</g>`)}
      <g stroke="#70412e" stroke-width="4" stroke-linejoin="round">
        <path d="M1063 -9Q1118 128 1209 107" fill="none"/>
        ${list(4,i=>`<path d="M${1089+i*30} ${33+i*20} l12 35 18 -21Z" fill="${['#ff927d','#ffe592','#6ccabf','#ffb781'][i]}"/>`)}
      </g>`);
  }
  function boat(){
    return svg(278,104,`<ellipse cx="139" cy="88" rx="132" ry="11" fill="#16315557"/>
     <g stroke="#793f33" stroke-width="5" stroke-linejoin="round">
      <path d="M11 17Q126 38 267 15Q252 89 201 89H73Q35 84 11 17Z" fill="#ed8355"/>
      <path d="M16 36Q124 56 261 36L255 53Q124 74 25 53Z" fill="#fff8cb"/>
      <path d="M10 11Q146 30 268 9Q278 14 269 24Q138 46 11 25Q1 21 10 11Z" fill="#ffd568"/>
      ${[54,92,186,224].map(x=>circle(x,41,7,'#68ddd7')).join('')}
      ${circle(139,48,28,'#fff6cc')}${circle(139,48,13,'#47aebf')}
      <path d="M139 22V34M139 62V74M113 48H125M153 48H166" stroke="#ed6a4d" stroke-width="11"/>
     </g>`);
  }
  function supply(label,value,skin=''){
    return `<div class="stk-parcel ${skin}"><span>${label}</span><b>${value}</b></div>`;
  }
  function sceneHtml(s){
    const night=s.unit==='numbers';
    return back('stock-back','返回课本地图')+`
      <div class="stk-sky">${sky(night)}</div>
      <header class="stk-heading"><b>${s.title}</b><div id="stk-lamps"></div><span id="stk-index"></span></header>
      <div class="stk-crew"><div class="stk-kitten">${companion()}</div><div class="stk-boat">${boat()}</div></div>
      ${cmd('help','<b>小猫提示　?</b><span id="stk-advice"></span>','stk-help','aria-label="查看小猫提示"')}
      <div id="stk-board"></div><div id="stk-footer" aria-live="polite"></div>`;
  }
  const keypad=(erase=true)=>'<div class="stk-keys">'+list(10,i=>cmd('digit-'+i,i,'white stk-digit','aria-keyshortcuts="'+i+'"'))+
    (erase?cmd('erase','退一格','white stk-erase','aria-keyshortcuts="Backspace"'):'')+'</div>';
  const display=s=>'<b class="stk-display">'+(s.word||'？')+'</b>';
  const keypadScene=(s,lead='')=>`<div class="stk-answer">${lead}${display(s)}${cmd('check','确认','go stk-check')}</div>${keypad()}`;
  const choices=labels=>'<div class="stk-choices">'+labels.map((x,i)=>cmd('pick-'+i,x,'white')).join('')+'</div>';
  function bundle(s){
    const q=s.q,packed=s.packed,full=s.stacks.includes(10);
    const rack=list(5,index=>{
      const i=4-index,n=s.stacks[i],can=packed&&full&&i<4;
      const lights=list(10,j=>'<i class="'+(j<n?'is-on':'')+'"></i>');
      const item=`<b>${L.places[i]}位</b><div>${lights}</div><strong>${n}</strong>`;
      const cls='stk-stack stk-place'+i+(n===10?' stk-full':'');
      return can?cmd('pack-'+i,item,cls,'aria-label="'+L.places[i]+'位有'+n+'个，尝试合成"'):'<div class="'+cls+'">'+item+'</div>';
    });
    return `<h2>原来有 <b>${q.a}</b> 只萤火虫，又飞来 <b>${L.weights[q.k]}</b> 只</h2>
      <div class="stk-stacks">${rack}</div>`+
      (!packed?cmd('catch','接住 '+L.weights[q.k]+' 只萤火虫','go stk-catch'):
        full?'<p class="stk-guide">哪一栏有 10 个？点它合成一盏更大的灯</p>':keypadScene(s,'现在一共'));
  }
  function abacus(s){
    const q=s.q,dial=q.kind==='rod',d=dial?s.stacks:L.digits(q.answer);
    const width=Math.max(3,String(q.answer).length);
    const rods=list(width,k=>{
      const i=width-1-k,n=d[i],unit=L.places[i];
      const line=list(9,j=>{
        const pos=9-j,cls='stk-bead'+(pos<=n?' is-on':'');
        const next=n===pos?n-1:pos;
        return dial?cmd('bead-'+i+'-'+next,'<i></i>',cls,'aria-label="'+unit+'位调到 '+next+'"'):
          '<span class="'+cls+'"><i></i></span>';
      });
      const spin=(diff,label)=>cmd('bead-'+i+'-'+(n+diff),label,'stk-step',disabled(n+diff<0||n+diff>9)+' aria-label="'+unit+'位'+(diff===1?'添一颗':'去一颗')+'"');
      return `<div class="stk-rod stk-place${i}">
        <b>${unit}位</b><div class="stk-beads">${line}</div>
        <div class="stk-spinner">${dial?spin(-1,'−'):''}<strong>${n}</strong>${dial?spin(1,'＋'):''}</div></div>`;
    });
    return `<h2>${dial?'把计数器拨成 <b>'+L.spoken(q.answer)+'</b>':'灯塔发出信号，应该怎样读？'}</h2>
      <div class="stk-counter ${dial?'':'stk-read'}">${rods}</div>
      ${dial?cmd('check','发出信号','go stk-check'):choices(q.options.map(L.spoken))}`;
  }
  function routes(s){
    const q=s.q;
    const trail=list(q.seq.length,k=>'<span>'+(s.chosen[k]===undefined?'·':q.options[s.chosen[k]])+'</span>');
    const buoys=q.options.map((v,i)=>cmd('buoy-'+i,'<span>'+v+'</span>','stk-buoy',disabled(s.chosen.includes(i)))).join('');
    return `<h2>${q.label==='从小到大'?'按从小到大的顺序点航标':'从 '+q.seq[0]+' 出发，'+q.label+'，依次点航标'}</h2>
      <div class="stk-trail">${trail}</div><div class="stk-bay">${buoys}</div>
      ${cmd('undo','撤回一步','white stk-undo',disabled(!s.chosen.length))}`;
  }
  function compare(q){
    return `<h2>两边的灯有多少？选一个符号放在中间</h2>
      <div class="stk-pair">${supply('左岸',q.a)}<strong>？</strong>${supply('右岸',q.other||q.b,'cool')}</div>
      ${choices(['＜','＝','＞'])}`;
  }
  function atSea(q){
    const [lo,hi]=q.options,k=(q.v-lo)/(hi-lo);
    return `<h2>小船停在 <b>${q.v}</b>，离哪个整百数更近？</h2>
      <div class="stk-axis"><div class="stk-dock" style="left:${(100*k).toFixed(3)}%">
        <b>${q.v}</b>${boat()}</div>
        ${list(11,i=>'<i>'+(i%5?'':'<b>'+(lo+i*q.step/10)+'</b>')+'</i>')}</div>
        ${choices(['靠岸 '+lo,'靠岸 '+hi])}`;
  }
  function mental(s){
    const q=s.q;
    const pile=v=>{
      const thousands=Math.floor(v/1000),hundreds=v%1000/100;
      const cartons=list(thousands,()=>'<i class="big">千</i>')+list(hundreds,()=>'<i>百</i>');
      return `<div class="stk-load"><strong>${v} 箱</strong><div>${cartons}</div></div>`;
    };
    return `<h2>${q.op==='+'?'把两批货合在一起，一共有多少箱？':'送走右边这批货，还剩多少箱？'}</h2>
      <div class="stk-loads">${pile(q.a)}<b>${q.op}</b>${pile(q.b)}</div>
      ${keypadScene(s,q.a+' '+q.op+' '+q.b+' ＝')}`;
  }
  function estimate(s){
    const q=s.q,j=s.part,n=j?q.b:q.a,lo=Math.floor(n/100)*100;
    const load=(v,i)=>`<div class="stk-crate ${i===j?'active':''}"><strong>${v} 箱</strong>
      <small>${i<j?'估成 '+q.rough[i]+' 箱':i===j?'估成多少？':'等一等'}</small></div>`;
    const prompt=j===2?'按照估出的箱数，一条船能装下吗？':'把亮着的一批往'+(q.up?'大':'小')+'估到整百数';
    return `<h2>小船能装 <b>${q.cap}</b> 箱，估一估</h2>
      <div class="stk-loads">${load(q.a,0)}<b>＋</b>${load(q.b,1)}</div>
      <p class="stk-guide">${prompt}</p>
      ${choices(j===2?['装不下','装得下']:[lo+' 箱',(lo+100)+' 箱'])}`;
  }
  function column(s){
    const q=s.q,i=s.part,n=s.top.length,plus=q.op==='+';
    function row(type,sign,draw){
      return '<div class="stk-row '+type+'"><span>'+sign+'</span>'+list(n,j=>{
        const k=n-1-j;
        return '<span class="'+(k===i?'active':'')+'">'+draw(k)+'</span>';
      })+'</div>';
    }
    function marks(k){
      if(s.top[k]===s.original[k])return '';
      return '<strong>'+(plus?'＋1':s.top[k])+'</strong>';
    }
    function numeral(v,k){return String(v)[String(v).length-1-k]||'';}
    const grid=row('stk-places','',k=>L.places[k])+row('stk-marks','',marks)+
      row('stk-top','',k=>s.top[k]!==s.original[k]&&!plus?'<s>'+s.original[k]+'</s>':numeral(q.a,k))+
      row('stk-lower',q.op,k=>numeral(q.b,k))+
      row('stk-result','',k=>s.written[k]??(i===k?'？':''));
    const guide=s.checked?'全部点好啦！':(s.shift?'已换好，写下':'点数字写下')+L.places[i]+'位的得数';
    const expression=s.checked?q.answer+' 箱':s.top[i]+' '+q.op+' '+s.bottom[i];
    const exchange=s.checked?'':cmd('exchange',plus?'进 1':'退 1','go stk-trade',disabled(s.shift));
    return `<h2>从个位向左点货　<b>${q.a} ${q.op} ${q.b}</b></h2>
      <div class="stk-sums"><div class="stk-grid">${grid}</div><div class="stk-notes">
       <b>${expression}</b><p>${guide}</p>${exchange}</div></div>${keypad(false)}`;
  }
  function story(s){
    const q=s.q,op=(sign,key)=>cmd(key,sign,'white stk-sign '+(s.sign===sign?'chosen':''),'aria-pressed="'+(s.sign===sign)+'"');
    return `<h2 class="stk-story">${q.story}</h2>
      <div class="stk-proof">${q.proof?'上一笔　'+q.proof:'选对加减号，再算出箱数'}</div>
      <div class="stk-pair stk-problem">${supply('第一笔',q.a)}
        <div>${op('+','plus')}${op('−','minus')}</div>${supply('第二笔',q.b,'cool')}</div>
      ${keypadScene(s,q.a+' '+(s.sign||'□')+' '+q.b+' ＝')}`;
  }
  function panelHtml(s){
    const q=s.q;
    switch(q.kind){
      case 'pack':return bundle(s);
      case 'read':case 'rod':return abacus(s);
      case 'write':return `<h2>灯塔发来的数，写作多少？</h2>
        <div class="stk-scroll">${L.spoken(q.answer)}</div>${keypadScene(s,'写作')}`;
      case 'route':return routes(s);
      case 'near':return atSea(q);
      case 'compare':return compare(q);
      case 'mental':return mental(s);
      case 'estimate':return estimate(s);
      case 'column':return column(s);
      case 'story':return story(s);
    }
  }
  function instructions(s){
    const q=s.q;
    if(s.checked)return '漂亮！点下一站继续吧。';
    switch(q.kind){
      case 'pack':return !s.packed?'先点击接住，再把满十的一组合起来。':s.stacks.includes(10)?'每 10 个换成左边的 1 个。':'看灯的数量，写出总数。';
      case 'rod':return '点珠子，或者按加减号，调整每个数位。';
      case 'write':case 'read':return '先找最高位，再看哪些地方有零。';
      case 'route':return '点航标，带我的船走完这段航线吧。';
      case 'compare':return '大口朝大数，尖头对小数。';
      case 'near':return '两座码头相隔 100，每小格是 10。';
      case 'mental':return '橙箱是百，蓝箱是千。先看清单位。';
      case 'estimate':return '两批货都往'+(q.up?'大':'小')+'估，算一算够不够。';
      case 'column':return q.op==='+'?'满十先点进 1，记得加上进来的 1。':'不够减先点退 1，注意被借走的数。';
      case 'story':return q.proof?'换个方向想一想，检查上一笔。':'留意货物是在变多，还是变少。';
    }
  }
  return {sceneHtml,panelHtml,instructions,cmd};
})();

function openStock(unit,stage){
  if(!['numbers','sums'].includes(unit)||![0,1,2].includes(stage))return false;
  const L=stockLab,V=stockView,s=L.create(unit,stage);
  swap('stock',V.sceneHtml(s));
  const board=$('stk-board'),footer=$('stk-footer'),lamps=$('stk-lamps'),advice=$('stk-advice');
  let closed=false;
  function close(){
    if(closed)return;
    closed=true;
    scene.classList.remove('stk-good');
    globalThis.removeEventListener?.('keydown',keydown);
    if(globalThis.finishIsland===close){
      globalThis.finishIsland=null;globalThis.stockAction=null;
    }
  }
  globalThis.finishIsland=close;
  function paint(result){
    const next=s.checked;
    const focus=document.activeElement?.dataset?.act;
    const inside=focus?.startsWith('stock-');
    board.innerHTML=V.panelHtml(s);
    board.className='stk-'+s.q.kind+'-panel';
    if(next)for(const el of board.querySelectorAll('button'))el.disabled=true;
    lamps.innerHTML=s.list.map((_,i)=>'<i class="'+(i<s.index||next&&i===s.index?'lit':i===s.index?'here':'')+'"></i>').join('');
    $('stk-index').textContent=(s.index+1)+' / '+s.list.length;
    advice.textContent=V.instructions(s);
    footer.className=next?'passed':result==='wrong'?'retry':'';
    const text=s.tip||'需要帮忙时，点左边的「小猫提示」';
    footer.innerHTML='<span>'+text+'</span>'+(next?V.cmd('next','下一站 ›','go'):'');
    scene.classList.toggle('stk-good',next);
    if(inside){
      const target=next?footer.querySelector('button'):board.querySelector('[data-act="'+focus+'"]:enabled')||board.querySelector('button:enabled');
      target?.focus({preventScroll:true});
    }
  }
  function actStock(action){
    if(closed||s.posted)return false;
    if(action==='stock-back'||action==='escape'){
      close();globalThis.openBook(unit);return true;
    }
    if(!action.startsWith('stock-'))return false;
    const result=L.action(s,action.slice(6));
    if(result==='finish'){
      // 操作完成即同步交给课本结算，离开场景后没有延时领奖或多次提交。
      s.posted=true;close();globalThis.finishLesson(unit,stage,L.rank(s));return true;
    }
    if(!result)return true;
    if(result==='pass'){sound.play('bloom');burst(747,357,21,136);}
    else if(result==='wrong')sound.play('hint');
    else sound.play(result==='move'?'drop':'tap',s.part+1);
    paint(result);return true;
  }
  function keydown(e){
    if(closed||e.defaultPrevented||e.altKey||e.ctrlKey||e.metaKey||document.hidden||!sheet.hidden)return;
    const key=e.key;
    let op='';
    if(s.checked&&key==='Enter')op='next';
    else if(!s.checked){
      if(/^[0-9]$/.test(key))op='digit-'+key;
      if(key==='Backspace')op='erase';
      if(key==='Enter'&&e.target?.tagName!=='BUTTON')op='check';
      if(s.q.kind==='story'&&(key==='+'||key==='-'))op=key==='+'?'plus':'minus';
    }
    if(!op)return;
    e.preventDefault();
    if(!e.repeat)actStock('stock-'+op);
  }
  globalThis.stockAction=actStock;
  globalThis.addEventListener?.('keydown',keydown);
  paint();guide('stock'+(stage+(unit==='sums'?3:0)));return true;
}
