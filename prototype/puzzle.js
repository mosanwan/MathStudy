// 花窗的每种底稿都能只靠排除填完。成对交换行、列和宫，再统一换数字，保留唯一解。
const flowerPuzzle=(()=>{
  const digits=[1,2,3,4],base='1234341223414123';
  const patterns=[
    ['.23434.22.41412.'],
    ['1..43.1..34..1.3','.23.3.1.2..1.1.3'],
    ['..3..4.....14..3','.2....1.2..1...3']
  ];
  const row=i=>i>>2,col=i=>i%4,box=i=>(row(i)>>1)*2+(col(i)>>1);
  const groups=[row,col,box],groupNames=['这一行','这一列','这个粗框'];
  const peers=(a,b)=>groups.some(f=>f(a)===f(b));
  const options=(board,i)=>board[i]?[]:digits.filter(n=>!board.some((v,j)=>v===n&&peers(i,j)));
  const simple=(board,i)=>options(board,i).length===1;
  const easiest=board=>board.findIndex((_,i)=>simple(board,i));
  function make(round,previous,random){
    const pick=a=>a[Math.floor(random()*a.length)];
    const pair=i=>random()<.5?[i,i+1]:[i+1,i];
    const order=()=>pair(0).flatMap(k=>pair(k*2));
    const rows=order(),cols=order(),flip=random()<.5,mask=pick(patterns[round]);
    const rest=[...digits],map=[0,...digits.map(()=>rest.splice(Math.floor(random()*rest.length),1)[0])];
    const indices=Array.from({length:16},(_,i)=>flip?4*rows[col(i)]+cols[row(i)]:4*rows[row(i)]+cols[col(i)]);
    const answer=indices.map(i=>map[base[i]]);
    // 即使随机数刚好重复，换题键仍会给孩子不同的题。
    if(previous&&answer.every((v,i)=>v===previous[i]))answer.forEach((v,i)=>answer[i]=v%4+1);
    return {answer,board:indices.map((k,i)=>mask[k]==='.'?0:answer[i])};
  }
  function start(s,round){
    const {answer,board}=make(round,s.answer,s.random);
    Object.assign(s,{round,answer,board,at:easiest(board),given:board.slice(),bad:[],lit:-1,help:0,
      complete:false,switching:false,text:'点一个空格，再选一片数字花瓣。'});
    return s;
  }
  function create(random=Math.random){return start({random,done:false,shown:[false,false,false]},0)}
  function advice(s){
    if(!simple(s.board,s.at))s.at=easiest(s.board);
    const i=s.at;
    const g=groups.findIndex(f=>s.board.filter((n,j)=>n&&f(j)===f(i)).length===3);
    if(g>=0)return groupNames[g]+'只差一个数。缺谁呢？';
    const used=new Set(),tips=[];
    groups.forEach((f,k)=>{
      const values=s.board.filter((n,j)=>n&&f(i)===f(j)&&!used.has(n));
      if(values.length)tips.push(['行里','列里','框里'][k]+'有'+values.join('、'));
      values.forEach(n=>used.add(n));
    });
    return tips.join('，')+'。缺谁呢？';
  }
  function action(s,key){
    if(s.done)return '';
    if(s.complete){
      if(key!=='next')return '';
      start(s,s.round+1);return 'new';
    }
    if(!/^(change|hint|cell-([0-9]|1[0-5])|num-[1-4])$/.test(key))return '';
    s.bad=[];s.lit=-1;
    if(key==='change'){
      if(!s.switching&&s.board.some((n,i)=>n&&!s.given[i])){
        s.switching=true;s.text='再点一次换题，会重来这一扇。';return 'select';
      }
      start(s,s.round);return 'new';
    }
    s.switching=false;
    if(key==='hint'){
      if(!s.help){
        s.text=advice(s);s.help=1;
      }else{
        s.shown[s.round]=true;s.help=2;
        s.text='排除另外三个数字，这里只能填 '+s.answer[s.at]+'。';
      }
      return 'hint';
    }
    const n=Number(key.split('-')[1]);
    if(key.startsWith('cell-')){
      if(s.board[n])return '';
      s.help=0;s.at=n;s.text='看看亮起来的行、列和粗框。';return 'select';
    }
    const i=s.at;
    s.help=0;
    if(s.answer[i]!==n){
      const g=groups.findIndex(f=>s.board.some((v,j)=>{
        if(v===n&&f(j)===f(i)){s.bad.push(j);return true}
        return false;
      }));
      s.text=g>=0?groupNames[g]+'已经有 '+n+' 啦。换个数试试！':'这样填，别处就填不完啦。点提示找突破口吧！';
      return 'wrong';
    }
    s.board[i]=n;s.lit=i;s.at=easiest(s.board);
    if(s.at<0){
      s.complete=true;
      if(s.round===2){s.done=true;return 'finish'}
      s.text='整扇窗亮起来啦！去点亮下一扇吧。';return 'pass';
    }
    s.text='花瓣亮了！看看下一格吧。';return 'light';
  }
  function arrow(s,key){
    if(s.complete)return -1;
    const d={ArrowUp:-4,ArrowDown:4,ArrowLeft:-1,ArrowRight:1}[key];
    if(!d)return -1;
    for(let step=1;step<16;step++){
      const i=(s.at+d*step+64)%16;
      if(!s.board[i]&&i!==s.at)return i;
    }
    return s.board.findIndex((v,i)=>!v&&i!==s.at);
  }
  const rank=s=>Math.max(1,3-s.shown.filter(Boolean).length);
  return {create,action,rank,options,peers,arrow};
})();

const puzzleView=(()=>{
  const names=['迎春','荷香','桂月'];
  const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
  const cmd=(key,label,style,attrs='')=>button('puzzle-'+key,label,style,attrs);
  const flower=(x,y,r,tint)=>`<g transform="translate(${x} ${y}) scale(${r/26})">
    ${repeat(5,i=>`<ellipse ry="14" rx="10.5" cy="-12" fill="${tint}" stroke="#fff8de" stroke-width="1.5" transform="rotate(${i*72})"/>`)}
    <circle r="7" fill="#ffb642" stroke="#fff1ae" stroke-width="3"/></g>`;
  function landscape(){
    return `<svg class="puz-dusk" viewBox="0 0 1200 750" aria-hidden="true">
     <defs><linearGradient id="puzSky" x2="0" y2="1"><stop stop-color="#34396e"/><stop offset=".64" stop-color="#9777bc"/><stop offset="1" stop-color="#ffd3ad"/></linearGradient>
      <radialGradient id="puzGlow"><stop stop-color="#ffe594" stop-opacity=".63"/><stop offset="1" stop-color="#fff0a3" stop-opacity="0"/></radialGradient></defs>
     <rect width="1200" height="750" fill="url(#puzSky)"/>
     <circle cx="940" cy="103" r="173" fill="url(#puzGlow)"/><circle cx="940" cy="103" r="56" fill="#fff2b4"/>
     ${repeat(43,i=>`<path d="M0 -8Q1 0 7 0Q0 0 0 9Q-1 0 -7 0Q0 0 0 -8" transform="translate(${(i*193+56)%1200} ${(i*97+42)%533}) scale(${.6+i%4*.16})" fill="#fff6b6"/>`)}
     <path d="M0 500Q89 405 174 490Q350 381 562 502Q700 366 871 446Q1040 337 1200 439V750H0Z" fill="#63598e"/>
     <path d="M0 536H1200V750H0Z" fill="#5e80a1"/>
     ${repeat(31,i=>`<rect x="${(i*211)%1200}" y="${541+i*7}" width="${27+i%5*18}" rx="3" height="5" fill="#c8ebed" opacity=".3"/>`)}
     ${[0,1].map(k=>`<g transform="translate(${k*1200} 0) scale(${k?-1:1} 1)">
       <path d="M-8 640Q80 651 134 710Q197 671 324 705L341 758H0Z" fill="#225766"/>
       ${repeat(11,i=>`<ellipse cx="${25+i*26}" cy="${673+(i*21)%49}" rx="16" ry="49" fill="${i%2?'#368677':'#53ad8d'}" transform="rotate(${i%2?-41:43} ${25+i*26} ${673+(i*21)%49})"/>`)}
       ${flower(27,671,34,'#f69fb7')}${flower(75,713,24,'#ffc481')}${flower(270,687,29,'#b8a7f3')}${flower(225,731,18,'#f79db3')}
     </g>`).join('')}</svg>`;
  }
  function rules(){
    const diagrams=['每行','每列','每个粗框'].map((label,k)=>{
      const cells=[[4,5,6,7],[1,5,9,13],[0,1,4,5]][k];
      return '<div><span aria-hidden="true">'+repeat(16,i=>'<i class="'+(cells.includes(i)?'on':'')+'"></i>')+'</span>'+label+'</div>';
    }).join('');
    return '<section class="puz-rules">'+diagrams+'<p>都要有 1、2、3、4<br>每个数只用一次</p></section>';
  }
  function sceneHtml(){
    return landscape()+back('bk-return','回到手册')+
      '<header class="puz-head"><strong>数独花窗</strong><span id="puz-level"></span></header>'+
      rules()+'<div id="puz-change"></div><div id="puz-board" aria-label="四行四列数独花窗"></div>'+
      '<div class="puz-cat">'+companion()+'</div><div id="puz-tip" role="status"></div><div id="puz-picks"></div>';
  }
  const point=i=>[399+(i%4)*128+(i%4>1?12:0),220+(i>>2)*128+(i>=8?12:0)];
  function boardHtml(s){
    return s.board.map((n,i)=>{
      const chosen=s.at===i,bad=s.bad.includes(i),lit=s.lit===i;
      const cls='puz-pane'+(chosen?' picked':!s.complete&&flowerPuzzle.peers(i,s.at)?' near':'')+
        (n?' puz-'+n:'')+(n&&!s.given[i]?' won':'')+(bad?' clash':'')+(lit?' bloom':'');
      const label='第'+((i>>2)+1)+'行第'+(i%4+1)+'列，'+(n||'空格');
      const [x,y]=point(i);
      const attrs=`style="left:${x-375}px;top:${y-196}px" aria-label="${label}"`;
      return n?`<span class="${cls}" ${attrs}>${n}</span>`:
        cmd('cell-'+i,chosen?'？':'',cls,attrs+' aria-pressed="'+chosen+'"');
    }).join('')+'<i aria-hidden="true" class="puz-heart">✦</i>';
  }
  function paint(s){
    const id=document.activeElement?.dataset?.act;
    const board=$('puz-board');
    board.className=s.complete?'puz-all':'';
    board.innerHTML=boardHtml(s);
    $('puz-level').innerHTML=names.map((name,i)=>'<b class="'+(i===s.round?'now':i<s.round?'done':'')+'">'+(i<s.round?'✓':i+1)+' '+name+'</b>').join('');
    $('puz-tip').textContent=s.text;
    $('puz-change').innerHTML=s.complete?'':cmd('change',s.switching?'确定换题':'换一题','white');
    $('puz-picks').innerHTML=s.complete?cmd('next','下一扇 ›','go'):
      '<div>'+repeat(4,i=>cmd('num-'+(i+1),i+1,'puz-key puz-'+(i+1)))+'</div>'+
      cmd('hint',s.help===2?'试着填一填':s.help?'看答案':'小猫提示','go',s.help===2?'disabled':'')+
      '<small>'+(s.shown[s.round]||flowerPuzzle.rank(s)===1?'本扇看答案不再扣星':s.help?'看答案会少一颗星':'第一次提示不扣星')+'</small>';
    if(id?.startsWith('puzzle-')){
      const next=s.complete?'puzzle-next':id.startsWith('puzzle-cell-')?'puzzle-cell-'+s.at:id;
      scene.querySelector('[data-act="'+next+'"]')?.focus({preventScroll:true});
    }
  }
  return {sceneHtml,paint,point};
})();

function openPuzzle(){
  const P=flowerPuzzle,V=puzzleView,s=P.create();
  swap('puzzle',V.sceneHtml());
  let closed=false;
  function close(){
    if(closed)return;
    closed=true;globalThis.removeEventListener?.('keydown',keydown);
    if(globalThis.finishIsland===close){
      globalThis.finishIsland=null;globalThis.puzzleAction=null;
    }
  }
  function play(a){
    if(closed||!a.startsWith('puzzle-'))return false;
    const result=P.action(s,a.slice(7));
    if(!result)return true;
    if(result==='finish'){
      close();globalThis.finishLesson('sums',3,P.rank(s));return true;
    }
    if(result==='pass'||result==='light'){
      const [x,y]=V.point(s.lit);
      sound.play(result==='pass'?'bloom':'drop',s.board[s.lit]);
      burst(x,y,result==='pass'?22:8,result==='pass'?152:61);
    }else sound.play(result==='hint'||result==='wrong'?'hint':'tap');
    V.paint(s);return true;
  }
  function keydown(e){
    if(closed||e.defaultPrevented||e.altKey||e.ctrlKey||e.metaKey||document.hidden||!sheet.hidden)return;
    const at=P.arrow(s,e.key);
    let op=at>=0?'cell-'+at:/^[1-4]$/.test(e.key)?'num-'+e.key:'';
    if(s.complete&&e.key==='Enter'&&e.target?.tagName!=='BUTTON')op='next';
    if(!op)return;
    e.preventDefault();if(!e.repeat)play('puzzle-'+op);
  }
  globalThis.finishIsland=close;globalThis.puzzleAction=play;
  globalThis.addEventListener?.('keydown',keydown);
  V.paint(s);guide('bookMaze');return true;
}
