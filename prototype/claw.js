// 玩偶机。命中用爪子落下时锁定的桌面投影计算，空抓和主动听提示不记口诀首答。
const clawGame=(()=>{
 const names=['雪兔','鲸鲸','草莓','团团熊','蘑菇','小橘鱼'];
 const slots=[[-4,-2.67],[0,-2.67],[4,-2.67],[-4,2.58],[0,2.58],[4,2.58]];
 const kinds=['order','memory','mul','div'];
 const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
 function init(p){
   const old=p.claw,legal=i=>Number.isInteger(i)&&i>=0&&i<6;
   const toys=[...new Set((Array.isArray(old?.toys)?old.toys:[]).filter(legal))];
   p.claw={toys,onShelf:toys.includes(old?.onShelf)?old.onShelf:toys[0]??-1,
     best:kinds.map((_,k)=>[1,2,3].includes(old?.best?.[k])?old.best[k]:0)};
 }
 function create(p,kind,pinned='',rng=Math.random){
   const math=['div','mul'].includes(kind),memory=kind==='memory',mix=a=>trailCards.mix(a,rng);
   const toys=mix([0,1,2,3,4,5]),order=mix(toys.slice()).sort((a,b)=>Number(p.claw.toys.includes(a))-Number(p.claw.toys.includes(b)));
   const jobs=math?factLog.plan(p,kind,pinned,factLog.day(),rng).map((id,i)=>{
     const f=factLog.entry(id),swap=rng()<.5;
     const x=swap?f.a:f.b,y=swap?f.b:f.a;
     const ask=kind==='mul'?x+' × '+y+' = ？':f.n+' ÷ '+x+' = ？',answer=kind==='mul'?f.n:y;
     const candidates=kind==='mul'?[...new Set(factLog.ids.map(k=>factLog.entry(k).n))]:[1,2,3,4,5,6,7,8,9];
     const options=mix(candidates.filter(n=>n!==answer).sort((a,b)=>Math.abs(a-answer)-Math.abs(b-answer)).slice(0,9)).slice(0,5);
     const goal=toys.indexOf(order[i]);options.splice(goal,0,answer);
     return {ask,id,answer,goal,options};
   }):order.slice(0,3).map(type=>({goal:toys.indexOf(type),ask:names[type]}));
   return {kind,math,memory,toys,jobs,pos:{x:-1.96,z:.17},cursor:null,t:0,age:0,index:0,
     stage:memory?'peek':'aim',grab:-1,errors:0,assists:0,caught:[],unlocked:[],won:false,
     hold:0,slow:false,done:false,tipTime:0};
 }
 function where(s,k){
   const [x,z]=slots[k];
   const t=s.t;
   return {x:x+.41*Math.sin(t*.98+k*1.96),z:z+.22*Math.sin(t*1.39+k*1.25)};
 }
 function target(s){
   let best=-1,range=1.3;
   for(let k=0;k<6;k++){
     const p=where(s,k),d=Math.hypot(s.pos.x-p.x,s.pos.z-p.z);
     if(d<=range){best=k;range=d}
   }
   return best;
 }
 function start(s){
   if(s.stage==='peek'){s.stage='aim';s.age=0;return 'begin'}
   if(s.stage!=='aim')return '';
   s.grab=target(s);s.stage='down';s.age=0;
   s.start={...s.pos};s.cursor=null;
   s.lock=s.grab<0?s.start:where(s,s.grab);
   return 'down';
 }
 function hint(s){
   if(s.stage!=='aim')return;
   if(!s.math&&!s.memory){s.slow=!s.slow;return 'slow'}
   const q=s.jobs[s.index];
   if(!q.assisted&&!q.attempt){s.assists++;q.assisted=true}
   s.tipTime=3.2;return s.math?'chant'+q.id:'peek';
 }
 function step(s,dt,input){
   if(s.done||s.stage==='peek')return;
   s.age+=dt;s.tipTime=Math.max(0,s.tipTime-dt);
   if(s.stage==='aim'){
     s.t+=dt*(s.slow?.22:1);
     const dx=s.cursor?s.cursor.x-s.pos.x:input.x,dz=s.cursor?s.cursor.z-s.pos.z:input.z;
     const m=Math.hypot(dx,dz),d=s.cursor?Math.min(1,dt*13/(m||1)):dt*6.45/Math.max(1,m);
     if(m>.055){
       s.pos.x=clamp(s.pos.x+d*dx,-5.1,5.1);
       s.pos.z=clamp(s.pos.z+d*dz,-3.06,3.28);
     }
     return;
   }
   const q=s.jobs[s.index];
   if(s.stage==='down'&&s.age>=.54){
     s.age=0;
     if(s.grab<0){s.stage='return';return {kind:'empty'}}
     const ok=s.grab===q.goal,first=!q.attempt&&!q.assisted;
     q.attempt=true;
     if(ok){
       s.caught.push(s.toys[s.grab]);s.stage='lift';
       if(s.index+1===s.jobs.length)s.won=true;
     }else{s.errors++;s.stage='return'}
     return {kind:ok?'catch':'wrong',fact:first&&s.math?q.id:null,ok};
   }
   if(s.stage==='return'&&s.age>=.5){
     s.age=0;s.stage='aim';s.grab=-1;return {kind:'aim'};
   }
   if(s.stage==='lift'&&s.age>=1.25){
     s.age=0;s.index++;s.grab=-1;s.tipTime=0;
     if(s.won){s.done=true;s.stage='end';return {kind:'end'}}
     s.stage='aim';s.pos={x:-1.96,z:.17};return {kind:'next'};
   }
 }
 function reward(p,s){
   const e=s.jobs[s.index];
   if(s.stage!=='lift'||e.paid)return;
   e.paid=true;
   const id=s.toys[s.grab],stock=p.claw,added=!stock.toys.includes(id);
   if(added){
     stock.toys.push(id);s.unlocked.push(id);
     if(stock.onShelf===-1)stock.onShelf=id;
   }
   if(s.won){
     const k=kinds.indexOf(s.kind);
     s.stars=Math.max(1,3-s.errors-s.assists);
     stock.best[k]=Math.max(stock.best[k],s.stars);
   }
   return {added,id};
 }
 return {init,create,where,target,start,hint,step,reward,names,kinds,slots};
})();

// 同一套软陶玩偶用于机器、收藏架和小猫家的绘本柜。所有圆点和五官随实体一起运动。
function buildPlush(index){
 const T=THREE,g=new T.Group(),geo=new T.SphereGeometry(1,18,13),mats={};
 const ink=0x5a3542,cream=0xfff3da,pink=0xff8b8f,blue=0x68c9ee,mint=0x64bd8a;
 function blob(color,x,y,z,w,h=w,d=w,r=0){
   const mesh=new T.Mesh(geo,mats[color]??(mats[color]=new T.MeshLambertMaterial({color})));
   mesh.position.set(x,y,z);mesh.scale.set(w,h,d);mesh.rotation.z=r;g.add(mesh);return mesh;
 }
 const coat=[0xfff7ef,blue,0xff6d77,0xbd815e,0xffeed5,0xffad4c][index];
 const h=index===0?.51:index===4?.40:.62;
 const radius=index===5?.76:.65;
 const faceZ=index===4?.439:.575;
 blob(coat,0,h,0,radius,index===4?.48:index===5?.56:.64,index===4?.47:.62);
 if(index===2){
   for(let j=0;j<6;j++){
     const a=j*Math.PI/3;
     blob(mint,.29*Math.sin(a),1.22,.29*Math.cos(a),.17,.09,.31).rotation.y=a;
     blob(0xffec8f,.51*Math.sin(a),.813+.12*Math.sin(2*a),.53*Math.cos(a),.05,.08,.065);
   }
   blob(0x57955e,.04,1.38,0,.068,.21,.077,-.26);
 }else if(index===4){
   blob(0xec5c5a,0,.995,0,.856,.557,.702);
   for(let i=0;i<6;i++){
     const a=i*Math.PI/3;blob(cream,.71*Math.sin(a),1.20,.563*Math.cos(a),.15,.134,.14);
   }
   blob(cream,0,1.52,0,.22,.05,.186);
 }else if(index===1||index===5){
   const s=index===1?-.89:1;
   for(const side of [-1,1]){
     blob(coat,s*.79,h+.22*side,-.20,.18,.34,.10,-side*s*.74);
     blob(cream,.13*side,.26,.335,.35,.20,.22);
   }
   if(index===1){
     for(const side of [-1,1])blob(0xa2e4eb,.122*side,1.34,0,.077,.245,.08,-side*.46);
     blob(0xa2e4eb,0,1.6,0,.085);
   }else{
     blob(0xff763e,.06,1.13,0,.295,.191,.078,-.42);
     blob(0xffe8ad,-.43,.94,.26,.08,.18,.12,-.28);
   }
 }else{
   const bunny=index===0;
   for(const side of [-1,1]){
     const x=(bunny?.28:.49)*side,y=bunny?1.19:1.09;
     blob(coat,x,y,0,bunny?.202:.284,bunny?.51:.293,.18,-side*.22);
     blob(bunny?0xffbec3:0xf4af89,x,y,.139,bunny?.104:.173,bunny?.34:.164,.07,-side*.22);
     blob(coat,.397*side,.124,.218,.236,.148,.27);
   }
   blob(cream,0,h-.095,.55,.243,.158,.115);
 }
 for(const side of [-1,1]){
   blob(ink,.23*side,h+.052,faceZ,.079,.097,.048);
   blob(0xffffff,.23*side-.024,h+.094,faceZ+.045,.026);
   blob(pink,side*.396,h-.066,faceZ-.078,.108,.058,.065);
 }
 blob(ink,0,h-.057,faceZ+(index===0||index===3?.1:.036),.072,.043,.043);
 g.name='plush-'+index;return g;
}
function plushOnShelf(world){
 if(typeof progress==='undefined'||!progress.claw?.toys?.includes(progress.claw.onShelf))return;
 const toy=buildPlush(progress.claw.onShelf);
 toy.scale.setScalar(.87);toy.rotation.set(-.31,.18,0);toy.position.set(-4.83,1.01,-4.415);world.add(toy);
}
function clawStudio(lobby,s){
 const T=THREE,world=new T.Scene(),camera=new T.OrthographicCamera(-9.6,9.6,6,-6,.1,90);
 camera.position.set(0,16.5,18);camera.lookAt(0,.92,0);camera.updateMatrixWorld();
 world.background=new T.Color(0xffc39e);
 world.add(new T.HemisphereLight(0xfff9ff,0xffecde,2.09));
 const sun=new T.DirectionalLight(0xfff3d8,1.77);sun.position.set(-5,10,3);world.add(sun);
 const geo={orb:new T.SphereGeometry(1,20,12),box:new T.BoxGeometry(1,1,1),tube:new T.CylinderGeometry(1,1,1,38),loop:new T.TorusGeometry(1,.072,9,40)},mats={};
 function part(kind,c,x,y,z,w,h=w,d=w,parent=world){
   const mat=mats[c]??(mats[c]=new T.MeshLambertMaterial({color:c}));
   const o=new T.Mesh(geo[kind],mat);
   o.scale.set(w,h,d);o.position.set(x,y,z);parent.add(o);return o;
 }
 const pink=0xf7798e,white=0xfff3dd,mint=0x62c2b7,navy=0x535184,brown=0x8b4a52,gold=0xffbd4f;
 const box=(...v)=>part('box',...v),disk=(...v)=>part('tube',...v),ball=(...v)=>part('orb',...v);
 box(0xf7968e,0,-.72,0,19.8,.75,19.5);
 for(let i=0;i<26;i++)box(i%2?0xffd496:0xffe2aa,-10+i*.8,-.3,0,.81,.08,20);
 for(const side of [-1,1]){
   box(pink,side*6.07,.12,.41,.27,.72,8.5);
   box(white,side*6.07,.49,.41,.29,.07,8.5);
   box(0xf26070,side*6.07,1.07,-3.75,.37,2.44,.45);
   ball(gold,side*6.07,2.32,-3.75,.318);
   box(0xf76079,side*7.75,1.07,-4.9,3.2,3,.54);
   for(let i=0;i<5;i++)box(i%2?0xffb3ad:white,side*(6.56+i*.6),1.35,-4.58,.57,2.5,.17);
   ball(0xffdf79,side*7.81,2.08,-4.29,.76,.745,.164);
 }
 box(0x3da5ad,0,-.19,.36,12.0,.4,8.36);
 for(let j=0;j<8;j++)for(let i=0;i<12;i++)box((j+i)%2?0xa6e1d3:0xb9ebde,-5.5+i,.02,-3.1+j,1.01,.035,1.01);
 for(const z of [-3.67,4.59]){
   box(brown,0,.025,z,12.5,.56,.38);
   box(pink,0,.27,z,12.49,.23,.42);
   for(let i=0;i<23;i++)ball(i%2?white:gold,-5.74+.52*i,.447,z,.097);
 }
 const kitten=makeKitten3D(progress.style,progress.hat,globalThis.equippedOutfit?.()||'');
 world.add(kitten.root);kitten.root.position.set(-7.73,.74,-1.25);kitten.root.scale.setScalar(1.17);kitten.root.rotation.y=.48;
 disk(mint,-7.73,.19,-1.25,1.37,.95);disk(white,-7.73,.69,-1.25,1.43,.14);
 disk(0xe36278,7.52,.21,-1.27,1.37,.91);disk(white,7.52,.72,-1.27,1.44,.15);disk(0x864555,7.52,.81,-1.27,1.2,.10);
 const arm=new T.Group(),tray=[],holders=[],fingers=[];
 world.add(arm);arm.visible=!lobby;
 const cursor=part('loop',gold,0,.26,0,1.03);cursor.rotation.x=-Math.PI/2;cursor.visible=!lobby;
 const cable=disk(navy,0,2,0,.05,5);cable.visible=!lobby;
 ball(pink,0,0,0,.5,.34,.5,arm);
 disk(gold,0,-.21,0,.435,.121,.435,arm);
 ball(white,0,.214,0,.318,.22,.318,arm);
 for(let i=0;i<3;i++){
   const spoke=new T.Group(),finger=new T.Group();arm.add(spoke);spoke.add(finger);spoke.rotation.y=2*Math.PI*i/3+.58;
   finger.position.set(.25,-.19,0);
   box(navy,.218,-.28,0,.149,.808,.154,finger).rotation.z=.61;
   ball(gold,.44,-.57,0,.151,.151,.151,finger);
   box(white,.34,-.92,0,.178,.789,.169,finger).rotation.z=-.35;
   ball(pink,.188,-1.27,0,.155,.144,.15,finger);fingers.push(finger);
 }
 for(let k=0;k<6;k++){
   const id=lobby?k:s.toys[k],toy=buildPlush(id);
   world.add(toy);tray.push(toy);
   const group=new T.Group();world.add(group);holders.push(group);
   disk(0x58aea7,0,.079,0,.89,.102,.76,group);
   disk(lobby&&progress.claw.onShelf===k?gold:white,0,.16,0,.853,.098,.73,group);
   if(lobby&&!progress.claw.toys.includes(id)){
     toy.traverse(o=>{if(o.isMesh)o.material.color.lerp(new T.Color(0xfff3e1),.07)});
   }
 }
 const clamp=n=>Math.min(1,Math.max(0,n)),smooth=n=>n*n*(3-2*n);
 const position=(x,y,z)=>{
   const p=new T.Vector3(x,y,z).project(camera);return {x:(1+p.x)*600,y:(1-p.y)*375};
 };
 function paint(t,labels=[]){
   const win=s?.stage==='lift',grab=s?.grab??-1,move=s?.stage==='aim',down=s?.stage==='down',ret=s?.stage==='return';
   const k=lobby?progress.claw.onShelf:move?clawGame.target(s):grab;
   const now=reduce?0:t;
   kitten.update(now,0,0,false,win?.93:0,win?{action:'cheer',age:s.age}:ret?{action:'surprised',age:s.age}:{action:'wave',age:now%6,lookX:.4});
   if(!lobby){
     let {x,z}=s.pos,y=3.62;
     const opening=down?clamp(s.age/.54):ret?1-clamp(s.age/.50):0;
     if(down||ret||win){
       const v=win?1:smooth(clamp(opening*2.2));
       x+=(s.lock.x-x)*v;z+=(s.lock.z-z)*v;
       if(win){
         const a=smooth(clamp((s.age-.29)/.76));x+=(7.52-x)*a;z+=(-1.27-z)*a;
         y=1.74+smooth(clamp(s.age/.37))*2.03;
       }else y-=1.88*smooth(opening);
     }
     const a=win?1-clamp((s.age-1)/.23):clamp((opening-.71)/.27);
     arm.position.set(x,y,z);arm.rotation.z=reduce?0:.035*Math.cos(t*4);
     for(const finger of fingers)finger.rotation.z=.357-.51*a;
     cable.position.set(x,y+3,z);cable.scale.y=6;
     cursor.position.set(s.pos.x,.29,s.pos.z);cursor.visible=move;
     cursor.material.color.setHex(k>=0?0xff416d:0x7667d9);
   }
   for(let i=0;i<6;i++){
     const toy=tray[i],p=lobby?{x:clawGame.slots[i][0],z:clawGame.slots[i][1]}:clawGame.where(s,i);
     holders[i].position.set(p.x,0,p.z);
     const focused=k===i,held=win&&i===grab;
     toy.rotation.set(-.28,Math.sin(now*1.6+i*7)*.11,held?.19*Math.sin(s.age*8):0);
     toy.position.set(p.x,.31+(focused?.066:0)+.039*Math.cos(now*3+i),p.z);
     const size=lobby?1.08:1.025;toy.scale.setScalar(size*(focused?1.055:1));
     if(held){
       const drop=clamp((s.age-1)/.25);
       toy.position.set(arm.position.x,arm.position.y-1.43-drop*drop*2.05,arm.position.z);
       toy.scale.multiplyScalar(1-drop*.78);
     }
     const el=labels[i];if(!el)continue;
     const anchor=position(p.x,.01,p.z+.27);
     el.style.left=anchor.x+'px';el.style.top=anchor.y+'px';
     el.classList.toggle('cl-target',focused);el.hidden=held;
   }
 }
 return {world,camera,paint};
}

let clawOrigin='park',clawRun=null;
function exitClawLobby(){
 clawRun=null;
 if(clawOrigin==='home')home();
 else if(clawOrigin==='park')openPark();
 else chantGarden.view();
}
function openClawLobby(first=false){return mountClaw(null,first)}
function playClaw(kind,pinned=''){
 if(!clawGame.kinds.includes(kind))return;
 const from=mode==='facts'||mode==='clawWin'&&clawRun?.from==='facts'?'facts':'clawLobby';
 const s=clawGame.create(progress,kind,pinned);s.from=from;
 return mountClaw(s,true);
}
function leaveClaw(){
 if(clawRun?.from==='facts'){clawRun=null;flowerLog.show();return}
 openClawLobby();
}
function clawWin(s){
 swap('clawWin',back('cl-back','返回')+`<section class="bk-won cl-win">
   <h2>${s.unlocked.length?'新玩偶来啦！':'玩偶全部到家！'}</h2>
   <div class="bk-result-stars">${many(3,j=>'<i class="'+(s.stars>j?'got':'')+'">★</i>')}</div>
   <div class="bk-prize">${companion()}</div>
   <p>${s.caught.map(k=>clawGame.names[k]).join('　·　')}</p>
   <div>${s.math?'独立首答 '+s.jobs.filter(q=>q.hit).length+' / '+s.jobs.length+'　·　':'收藏 '+progress.claw.toys.length+' / 6　·　'}可在收藏架选一只摆进小屋</div>
   <footer>${s.from==='facts'?button('cl-back','看记录'):button('cl-exit',clawOrigin==='home'?'回首页':clawOrigin==='park'?'回游乐场':'回花园')}${button('cl-lobby','收藏架')}${button('cl-again','再抓一轮','go')}</footer></section>`);
 sound.play('win');talk(s.unlocked.length?'clawKeep':'clawGood');burst(602,281,32,221);
}
function clawAction(a){
 if(a==='claw'&&['home','park','chants'].includes(mode)){
   clawOrigin=mode;openClawLobby(true);return true;
 }
 if(!['claw','clawLobby','clawWin'].includes(mode))return false;
 if(a==='escape'||a==='cl-back'){
   if(mode!=='clawLobby')leaveClaw();
   else exitClawLobby();
   return true;
 }
 if(a==='cl-exit'){exitClawLobby();return true}
 if(a==='cl-lobby'){openClawLobby();return true}
 if(a==='cl-again'&&clawRun){playClaw(clawRun.kind);return true}
 if(mode==='clawLobby'){
   if(a==='facts')return false;
   if(a.startsWith('cl-play-'))playClaw(a.slice(8));
   if(/^cl-place-[0-5]$/.test(a)){
     const i=Number(a.slice(-1));
     if(!progress.claw.toys.includes(i)){note('抓到这只玩偶就能摆进小屋啦');return true}
     progress.claw.onShelf=i;save();sound.play('meow');
     for(const el of scene.querySelectorAll('.cl-label')){
       const n=Number(el.dataset.act.slice(-1));
       if(progress.claw.toys.includes(n))el.textContent=clawGame.names[n]+(i===n?' ✓':'');
     }
     note(clawGame.names[i]+'已摆在小屋的书柜上');
   }
 }
 return true;
}
function mountClaw(s,announce){
 const C=clawGame,lobby=!s,input={x:0,z:0},available=()=>!closed&&systemActive&&!document.hidden&&sheet.hidden;
 let renderer,art,closed=false,release,frame,t=0,last=0,flashUntil=0;
 function close(){
   if(closed)return;
   closed=true;cancelAnimationFrame(frame);release?.();
   if(art)clearStage(art.world,renderer);
   if(globalThis.finishIsland===close)globalThis.finishIsland=null;
 }
 try{renderer=gameRenderer();art=clawStudio(lobby,s)}catch(err){
   close();note('设备暂时无法启动玩偶机');console.warn(err.message);return false;
 }
 if(lobby){
   const nav=['接订单','记顺序','乘法抓抓','除法抓抓'].map((name,k)=>button('cl-play-'+C.kinds[k],name+'<small>★ '+progress.claw.best[k]+'</small>',k===0?'go':'white')).join('');
   const labels=C.names.map((name,k)=>button('cl-place-'+k,progress.claw.toys.includes(k)?name+(progress.claw.onShelf===k?' ✓':''):'待收集','cl-label'+(progress.claw.toys.includes(k)?'':' cl-muted'),'aria-label="玩偶 '+name+'"')).join('');
   swap('clawLobby',back('cl-back','返回')+`<h1 class="cl-banner">玩偶抓抓机</h1>
     ${button('facts','口诀花圃','white cl-facts')}
     <div class="cl-legend">收藏 ${progress.claw.toys.length} / 6　·　选一只摆到小屋书柜上</div>
     ${labels}<footer>${nav}</footer>`);
 }else{
   swap('claw',back('cl-back','返回')+`<div class="cl-count"></div><div class="cl-banner" id="cl-task"></div>
    ${many(6,()=>'<span class="cl-label"></span>')}
    <div id="stick" role="group" aria-label="移动抓爪"><i></i></div>
    <div id="cl-advice"></div>
    <button id="hop">抓取</button><button id="dash">提示</button>`);
 }
 clawRun=s;scene.prepend(renderer.domElement);globalThis.finishIsland=close;
 const tags=Array.from(scene.querySelectorAll('.cl-label')),caption=$('cl-task'),bar=$('cl-advice'),count=scene.querySelector('.cl-count');
 const flash=(str,seconds=1.45)=>{bar.textContent=str;flashUntil=t+seconds};
 function updateTask(){
   const job=s.jobs[s.index],peek=s.stage==='peek'||s.tipTime>0;
   count.textContent=(s.index+1)+' / '+s.jobs.length;
   const title=s.memory?(peek?s.jobs.map(q=>C.names[s.toys[q.goal]]).join(' → '):'第 '+(s.index+1)+' 个玩偶是？'):
     s.math?(s.tipTime?job.ask.replace('？',job.answer):job.ask):'帮我抓「'+job.ask+'」';
   caption.textContent=title;
   $('hop').textContent=s.stage==='peek'?'记好了':'抓取';
   $('dash').textContent=s.math?'听一听':s.memory?'再看':'慢速';
   $('dash').classList.toggle('cl-slow',s.slow);
   for(let i=0;i<6;i++)tags[i].textContent=s.math?job.options[i]:C.names[s.toys[i]];
 }
 function grab(){
   if(!available())return;
   const effect=C.start(s);
   if(!effect)return;
   if(effect==='begin'){sound.play('travel');updateTask();return}
   sound.play('drop',2);
 }
 function help(){
   if(!available())return;
   const hint=C.hint(s);if(!hint)return;
   if(s.math)talk(hint,true);
   else sound.play('meow');
   updateTask();
 }
 if(!lobby){
   updateTask();
   release=bindIslandControls(input,grab,help);
   const v=renderer.domElement;
   let touch=null;
   function follow(e){
     if(!available()||e.pointerId!==touch||s.stage!=='aim')return;
     const box=v.getBoundingClientRect(),x=((e.clientX-box.left)/box.width*2-1)*9.6,y=(.5-(e.clientY-box.top)/box.height)*12;
     const angle=Math.atan2(15.58,18);
     s.cursor={x,z:((.29-.92)*Math.cos(angle)-y)/Math.sin(angle)};
   }
   v.onpointerdown=e=>{
     if(touch!==null||s.stage!=='aim'||!available())return;
     touch=e.pointerId;v.setPointerCapture(touch);follow(e);
   };
   v.onpointermove=follow;
   v.onlostpointercapture=v.onpointercancel=v.onpointerup=e=>{if(touch===e.pointerId){touch=null;s.cursor=null}};
   const stop=release;
   release=()=>{stop();v.onpointerdown=v.onpointermove=v.onpointerup=v.onpointercancel=v.onlostpointercapture=null};
 }
 function play(dt){
   const prev=s.tipTime;
   const e=C.step(s,dt,{x:input.x+Number(!!input.right)-Number(!!input.left),z:input.z+Number(!!input.down)-Number(!!input.up)});
   if(prev&&!s.tipTime&&!s.done)updateTask();
   if(s.math&&!s.reminded&&s.stage==='aim'&&s.age>18&&!s.jobs[s.index].assisted&&!s.jobs[s.index].attempt){
     s.reminded=true;talk('clawHelp');flash('想听口诀，可以按「听一听」',2.8);
   }
   if(e){
     if(e.fact)rememberFact(e.fact,s.kind,e.ok);
     if(e.kind==='end'){clawWin(s);return}
     if(e.kind==='empty'){flash('空抓不扣星 · 对准脚下的粉圈');sound.play('back');talk('clawEmpty')}
     if(e.kind==='wrong'){
       flash(s.math?'再听听这句口诀':s.memory?'想一想刚才的顺序':'再看一眼订单');sound.play('hint');
       talk(s.math?'chant'+s.jobs[s.index].id:'clawAgain');
     }
     if(e.kind==='catch'){
       const item=C.reward(progress,s);s.jobs[s.index].hit=!!e.fact;
       save();sound.play('bloom');burst(600+s.lock.x*62,409+s.lock.z*41,18,96);
       flash((item.added?'新收藏 · ':'抓到啦 · ')+C.names[item.id],1.18);
       if(s.won)globalThis.petEvent?.('lesson',{id:'claw',level:C.kinds.indexOf(s.kind),item:item.id%3});
       if(!s.won)talk('clawGood');
     }
     if(e.kind==='next')updateTask();
   }
   if(t>=flashUntil){
     const k=C.target(s),label=k<0?'':tags[k].textContent;
     const msg=s.stage==='peek'?'记好顺序，按「记好了」开始':s.stage!=='aim'?'爪子出动！':k<0?'摇杆移爪 · 对准后按抓取':'已对准「'+label+'」 · 按抓取';
     if(bar.textContent!==msg)bar.textContent=msg;
   }
 }
 function render(ms){
   if(closed)return;
   const dt=Math.min(.05,(ms-last)*.001||.016);last=ms;
   if(available()){
     t+=dt;
     if(s)play(dt);if(closed)return;
     art.paint(t,tags);renderer.render(art.world,art.camera);
   }
   frame=requestAnimationFrame(render);
 }
 guide(lobby?'clawStart':s.math?'clawMath':s.memory?'clawMemo':'clawFree',announce);
 render(performance.now());return true;
}
