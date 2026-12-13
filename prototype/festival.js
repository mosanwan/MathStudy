const festivalNames=['彩灯街','八步桥','烟花台'];
const nightRewards=[1,2,3];
function festivalPaws(count){
 return nightRewards.slice(0,count).reduce((total,reward)=>total+reward,0);
}
const nightBackdrop=()=>'<div class="night-scene">'+nightScene()+'</div>';
let nightPuzzle=null;
const nightTimers=new Set();
function nightDelay(fn,ms){
 const id=setTimeout(()=>{nightTimers.delete(id);fn()},ms);
 nightTimers.add(id);
}
function resetFestivalMotion(){
 for(const t of nightTimers)clearTimeout(t);
 nightTimers.clear();
}

// 三道机关的状态与画面分开，让触摸与键盘走同一套规则。
function newPuzzle(index,replay=false,random=Math.random){
 const draw=n=>Math.floor(random()*n);
 const start=replay?[[8,5,8],[6,6,9],[9,4,8]][draw(3)]:[4,9,8];
 return {index,counts:start,selected:null,past:[],step:0,
   jumps:replay?7+draw(3):6,rows:2,cols:5,targetRows:replay?5+draw(3):4,
   power:false,busy:false};
}
function moveLight(p,source,dest){
 if(source===dest||!p.counts[source]||!(p.counts[dest]<10))return false;
 p.past.push(p.counts.slice());
 p.counts[source]--;p.counts[dest]++;
 return true;
}
function puzzleDone(p){
 if(p.index===0)return p.counts.every(n=>n===7);
 if(p.index===1)return p.step===p.jumps;
 return p.cols===9&&p.rows===p.targetRows;
}
function awardNight(data,idx){
 if(idx!==data.festival||idx<0||idx>2)return false;
 data.festival++;
 if(data.festival===3)data.night=true;
 return true;
}
function stepChoices(k){
 const n=8*k, options=[n,n-(k%3+1),n+(k%2+1)];
 return [[1,0,2],[2,1,0],[0,2,1],[1,2,0],[0,1,2],[2,0,1]][(k-1)%6].map(i=>options[i]);
}

function stall(i,clear){
 const colors=['#e75762','#228c95','#a75eae'],dark=['#963c55','#285471','#714574'];
 const c=colors[i],shade=dark[i];
 return svg('0 0 350 300',`
  ${oval(175,251,169,25,'#112140aa')}
  <path d="M10 237H340L322 259H26Z" fill="#965043" stroke="#683747" stroke-width="5"/>
  <rect x="33" y="61" width="284" height="167" rx="9" fill="${shade}" stroke="#603449" stroke-width="7"/>
  <rect x="53" y="82" width="244" height="126" rx="6" fill="#ffdea8"/>
  ${many(9,k=>line('M'+(64+k*28)+' 83v114','#ffc67c',4))}
  <path d="M10 76L55 14H295L340 76Z" fill="${c}" stroke="#663448" stroke-width="5"/>
  ${many(7,k=>{
    const x=10+k*47,y=55+k*34;
    return path('M'+x+' 75L'+y+' 15h34L'+(x+47)+' 75v13q-24 30 -47 0Z',k%2?'#fff7d8':c);
  })}
  ${line('M53 13H296','#ffc361',9)}
  ${put('blossom',175,13,1.62)}
  ${[49,301].map((x,j)=>lantern(x,124,.84,clear,i+j)).join('')}
  ${i===0?many(3,k=>lantern(120+k*55,k===1?139:158,.88,true,k)):
    i===1?line('M90 183Q175 72 260 183','#bc483e',13)+many(5,k=>lantern(109+k*33,106+Math.pow(k-2,2)*9,.44,true,1)):
    many(3,k=>put('nm-river-lamp',117+58*k,k===1?138:178,1.24))}
  <rect x="25" y="188" width="300" height="50" rx="7" fill="${c}" stroke="#703441" stroke-width="5"/>
  ${line('M27 192h296','#ffd57c',8)}
  ${many(6,k=>put('blossom',54+48*k,216,.78))}
  ${line('M14 238H335','#ffb666',9)}
 `);
}
function festivalMap(){
 const done=progress.festival,at=Math.min(done,2);
 const nodes=festivalNames.map((name,i)=>{
   const lock=i>done,clear=i<done;
   const flag=lock?icon('lock'):clear?icon('tick'):'<span class="number">'+(i+1)+'</span>';
   return button('night-level-'+i,stall(i,!lock)+(i===at?'<span class="stall-cat">'+companion()+'</span>':'')+
    '<span class="tag">'+flag+name+'</span>','stall '+(lock?'locked':i===at?'active':''),'aria-label="'+name+(lock?'，待解锁':clear?'，已通过':'')+'"');
 }).join('');
 const subtitle=['让三串花灯一样多','让小猫跟着 8 的口诀过桥','用 9 的口诀点亮夜空','烟花升空，夜景已带回小岛'][done];
 swap('festival',nightBackdrop()+goHome()+`
 <h1 class="board-title">星灯夜市</h1>
 <div class="night-intro">${subtitle}</div>
 <div class="stalls arrive">${nodes}</div>
 ${button(done===3?'home':'night-level-'+done,(done===3?'回到小岛':'去'+festivalNames[done])+icon('arrow'),'go map-play')}`);
}
function nightStart(i,resume=null){
 if(i>progress.festival){talk('locked');sound.play('hint');note('先去「'+festivalNames[progress.festival]+'」吧');return}
 if(!resume&&!progress.classic&&globalThis.openNightWalk?.(i))return;
 nightPuzzle=resume||newPuzzle(i,progress.festival>i);
 const p=nightPuzzle;
 const objective=['把 21 盏灯分成 3 串，每串一样多','每次跳 8 格，带小猫跳到 '+p.jumps*8,'用 '+p.targetRows*9+' 盏灯排成灯墙，每排 9 盏'][i];
 const directions=['点一串取灯，再点另一串挂上。','点下一块落脚石。每次比上次多 8。','用加减号调整排数和每排的灯数。'][i];
 const skills=['','猫爪分组','描出灯位'];
 const tool=i===0?button('night-undo','撤回','white'):
    button('night-skill',icon('paw')+'<span id="skill-name">'+skills[i]+'</span>','white cat-power','aria-pressed="'+!!p.power+'"');
 const commit=i===1?'':button('night-light',i===0?'试着点亮':'放烟花','go');
 const critter=i===1?'':'<div class="night-pal">'+companion()+'</div>';
 swap('festPlay',nightBackdrop()+back('festival','回到夜市')+`
  <div class="mission"><h1>星灯夜市 · ${festivalNames[i]}</h1><p>${objective}</p></div>
  <div class="puzzle-area" id="night-board"></div>
  ${critter}
  <footer class="night-foot">${tool}<p id="night-tip" role="status">${directions}</p>${commit}</footer>`);
 sound.play('travel');paintPuzzle();guide('night'+i);
}
function nightHint(message,soft=false){
 $('night-tip').textContent=message;
 if(!soft)sound.play('hint');
}
function paintPuzzle(focus){
 const p=nightPuzzle;
 const area=$('night-board');
 if(p.index===0){
  area.innerHTML='<div class="strings">'+p.counts.map((n,row)=>{
   const lit=n===7;
   const lights=svg('0 0 714 105',line('M7 13Q358 49 707 13','#f5c38c',4)+many(n,k=>{
    const off=(k-(n-1)/2)*67;
    return lantern(357+off,60-14*Math.pow(off/325,2),.95,true,lit?3:row);
   }));
   const text='<span>'+n+'</span>'+lights+(lit?'<b>✓</b>':'');
   return button('night-row-'+row,text,'string-line '+(p.selected===row?'taken':''),'aria-pressed="'+(p.selected===row)+'" aria-label="第'+(row+1)+'串，'+n+'盏"');
  }).join('')+'</div>';
  scene.querySelector('[data-act="night-undo"]').disabled=!p.past.length&&p.selected===null;
 }else if(p.index===1)area.innerHTML=bridgeView(p);
 else area.innerHTML=arrayView(p);
 if(focus)area.querySelector('[data-act="'+focus+'"]')?.focus({preventScroll:true});
}
function chooseString(n){
 let moved;
 const p=nightPuzzle;
 if(p.selected===null){
   if(!p.counts[n]){nightHint('这串没有灯，换一串吧。');return}
   if(!p.past.length)talk('hang');p.selected=n;nightHint('从第 '+(n+1)+' 串取一盏，挂到哪一串？',true);
   sound.play('tap');
 }else{
   const from=p.selected;
   if(n===from){p.selected=null;nightHint('放回原处啦。',true)}
   else if(!moveLight(p,from,n)){nightHint('这串挂满了，换一串吧。');return}
   else{
     p.selected=null;sound.play('drop',n+2);
     moved=from;if(puzzleDone(p))talk('lit');
     nightHint(puzzleDone(p)?'一样多了！快试着点亮。':'再看看三串灯一样多吗？',true);
   }
 }
 paintPuzzle('night-row-'+n);
 if(moved!==undefined)lampMotion(moved,n,p.past[p.past.length-1]);
}
function bridgeView(p){
 const gap=888/p.jumps;
 const spots=many(p.jumps+1,k=>{
   const x=156+k*gap,lit=k<=p.step;
   return `<g transform="translate(${x} 217)">
    ${oval(0,7,45,15,'#194471')}${oval(0,2,44,13,lit?'#ffc665':'#818bbd')}
    ${k===p.step?'':lantern(0,-39,.79,lit,(k+1)%4)}
    <text y="54" text-anchor="middle" font-size="31" font-weight="bold" fill="${lit?'#ffed99':'#fff'}">${lit?k*8:'?'}</text>
   </g>`;
 });
 const skill=p.power?'<div class="count-help" role="img" aria-label="'+(8*p.step)+' 加 4 再加 4">'+(8*p.step)+' ＋ '+many(8,k=>'<i class="'+(k>3?'second':'')+'"></i>')+'</div>':'';
 const items=p.step===p.jumps?'':stepChoices(p.step+1).map(n=>button('night-jump-'+n,n,'white jump')).join('');
 return `<div class="bridge-board">
 ${svg('0 0 1200 415',line('M156 220H1044','#9279b4',12)+spots)}
 <div class="jumper" style="left:${156+gap*p.step}px">${companion()}</div>
 ${skill}<div class="jump-choices">${items}</div></div>`;
}
function nightJump(value){
 const p=nightPuzzle;
 const next=(p.step+1)*8;
 if(next!==value){
   talk('jump');
   nightHint(value<next?'差一点才够 8 格，再往前看。':'跳得太远啦，从 '+p.step*8+' 再数 8 格。');
   return;
 }
 p.busy=true;
 const dx=888/p.jumps;
 const land=()=>{
   p.step++;p.busy=false;paintPuzzle();
   burst(156+dx*p.step,375,10,61);
   if(puzzleDone(p))checkNight();
   else nightHint('跳到 '+value+' 了，接着再跳 8 格。',true);
 };
 sound.play('drop',p.step%6+1);
 if(reduce){land();return}
 $('night-board').querySelector('.jumper').animate([
    {transform:'translate(0,0)'},{transform:'translate('+dx/2+'px,-'+(p.power?22:58)+'px) rotate(-7deg)'},
    {transform:'translate('+dx+'px,0)'}],{duration:440,easing:'ease-in-out',fill:'forwards'});
 nightDelay(land,450);
}
function arrayView(p){
 const rows=p.power?Math.max(p.targetRows,p.rows):p.rows;
 const cols=p.power?9:p.cols;
 const board=many(rows,y=>many(cols,x=>{
   const cx=335+(x-(cols-1)/2)*66,cy=198+(y-(rows-1)/2)*49;
   const outline=p.power&&y<p.targetRows?oval(cx,cy,21,21,'#fffce052'):'';
   return outline+(x<p.cols&&y<p.rows?lantern(cx,cy,.61,!p.power||y<p.targetRows,(x+y)%4):'');
 }));
 const dial=(prop,label,unit)=>`<div class="stepper"><b>${label}</b><div>
 ${button('night-'+prop+'-minus','−','round','aria-label="减少'+label+'"'+(p[prop]===1?' disabled':''))}
 <span>${p[prop]}${unit}</span>
 ${button('night-'+prop+'-plus','＋','round','aria-label="增加'+label+'"'+(p[prop]===(prop==='cols'?9:8)?' disabled':''))}
 </div></div>`;
 return `<div class="array-board">
 ${svg('0 0 670 398',board)}
 <div class="dials">${dial('rows','排数','排')}${dial('cols','每排灯数','盏')}
 <p>${p.cols} × ${p.rows} ＝ ${p.rows*p.cols}</p></div></div>`;
}
function nightPower(){
 const p=nightPuzzle;
 if(petLevel()<p.index+1){nightHint('小猫升到 '+(p.index+1)+' 级就能帮忙啦。');return}
 p.power=!p.power;paintPuzzle();
 scene.querySelector('.cat-power').setAttribute('aria-pressed',String(p.power));
 if(p.power){talk('power'+p.index,true);sound.play('meow')}else sound.play('back');
 nightHint(!p.power?'再自己试一试吧！':p.index===1?'小猫把 8 拆成两组，每组 4 个。':'浅色圆圈是灯位，把空位都填上吧。',true);
}
function creditNight(p){
 if(p.credited!==undefined)return p.credited;
 p.credited=awardNight(progress,p.index);save();
 globalThis.petEvent?.('story',{id:'night'+p.index});
 return p.credited;
}
function checkNight(){
 const p=nightPuzzle;
 if(!puzzleDone(p)){
   talk(!p.index?'shift':p.cols!==9?'columns':p.rows>p.targetRows?'many':'few');
   if(p.index===0)nightHint('从灯多的那串，挪一盏到灯少的那串。');
   else if(p.cols!==9)nightHint('先把每排的灯数调到 9 盏。');
   else nightHint(p.rows>p.targetRows?'灯太多了，试着减少排数。':'还少 '+(p.targetRows-p.rows)*9+' 盏。');
   return;
 }
 p.busy=true;
 const fresh=creditNight(p);
 const line=['21 ÷ 3 ＝ 7　每串 7 盏','8 × '+p.jumps+' ＝ '+8*p.jumps+'　共跳 '+p.jumps+' 次',p.targetRows*9+' ÷ 9 ＝ '+p.targetRows+'　排成 '+p.targetRows+' 排'][p.index];
 const prize=fresh?['学会了「猫爪分组」','学会了「描出灯位」','解锁小岛的夜晚'][p.index]+'　+'+nightRewards[p.index]+' 枚爪印':'花灯又亮起来啦！';
 const ending=p.index===2;
 const primary=ending?button('night-home','去看夜景','go'):button('night-level-'+(p.index+1),'去'+festivalNames[p.index+1],'go');
 swap('festWin',nightBackdrop()+celebrate(['彩灯亮啦！','过桥啦！','夜市开场啦！'][p.index],companion(),'<div class="equation"><b>'+line+'</b><p>'+prize+'</p></div>',button('festival','回夜市')+primary));
 talk('win'+p.index);
 sound.play(ending?'win':'bloom');
 burst(600,285,25,238);
 if(ending)for(const [k,x] of [210,978,322,882,164,1002].entries()){
   nightDelay(()=>{burst(x,k%2===0?224:346,34,154);sound.play('drop',k+1)},250+k*376);
 }
}
function festivalAction(action){
 if((action==='night-home'||action==='night-toggle')&&progress.festival!==3)return true;
 if(action==='night-home'){returnToIsland=false;progress.night=true;save();home();return true}
 if(action==='night-toggle'){progress.night=!progress.night;save();home();sound.play('bloom');return true}
 if(action==='festival'){festivalMap();sound.play('travel');return true}
 if(action.startsWith('night-level-')){nightStart(Number(action.slice(-1)));return true}
 if(!action.startsWith('night-'))return false;
 const p=nightPuzzle;
 if(mode!=='festPlay'||p.busy)return true;
 const [,what,v]=action.split('-');
 if(what==='row')chooseString(Number(v));
 if(what==='undo'){
   if(p.selected!==null)p.selected=null;
   else if(p.past.length)p.counts=p.past.pop();
   paintPuzzle();nightHint('放回去了。',true);sound.play('back');
 }
 if(what==='jump')nightJump(Number(v));
 if(what==='cols'||what==='rows'){
   p[what]=Math.min(what==='rows'?8:9,Math.max(1,p[what]+(v==='plus'?1:-1)));
   paintPuzzle(action);sound.play('drop',p[what]);
   if(puzzleDone(p))talk('fire');
   nightHint(puzzleDone(p)?'排好了！放烟花吧！':'现在挂了 '+p.rows*p.cols+' 盏。',true);
 }
 if(what==='skill')nightPower();
 if(what==='light')checkNight();
 return true;
}
