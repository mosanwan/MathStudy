// 家具保留旧版的所有权记录，位置与朝向单独保存。编辑时先预览。
const houseDefaults={
  yarn:[3.6,1.55,0],flowers:[-6.1,-2.6,0],tent:[-2.4,-2.75,0],
  mill:[6.1,-2.5,0],fishlamp:[2.35,-2.8,0],cushion:[-3.8,1.7,0],
  parcel:[-6.35,1.12,0],piano:[0,3.53,0],spring:[6.13,1.4,0],
  moth:[4.15,-.76,0],tower:[-4.34,-.92,0],whale:[0,-3.27,0]
};
const toyRadii={yarn:.74,flowers:1.1,tent:1.35,mill:.88,fishlamp:.9,cushion:1.2,
  parcel:1.01,piano:1.39,spring:1.04,moth:.8,tower:1.05,whale:.9};
function safePose(id,saved){
  const p=saved?.[id];
  if(!Array.isArray(p)||p.length!==3||!p.every(Number.isFinite))return [...houseDefaults[id]];
  return [clamp3(p[0],-6.8,6.8),clamp3(p[1],-3.72,3.72),Math.round(p[2])%8];
}
function fitsHouse(id,[x,z],layout,placed){
  return Math.abs(x)<=6.8&&Math.abs(z)<=3.72&&!placed.some(other=>{
    if(id===other||!layout[other])return false;
    const [u,v]=layout[other];
    return Math.hypot(x-u,z-v)<toyRadii[id]+toyRadii[other]+.17;
  });
}
function placeToy(p,id,pose,layout,balance){
  if(!Object.prototype.hasOwnProperty.call(houseDefaults,id)||!Array.isArray(pose)||pose.length!==3||
     !pose.every(Number.isFinite)||!fitsHouse(id,pose,layout,p.placed))return false;
  const owned=p.owned.includes(id);
  if(!owned&&balance<prices[id])return false;
  if(!owned)p.owned.push(id);
  if(!p.placed.includes(id))p.placed.push(id);
  layout[id]=[...pose];p.houseLayout={...layout};return true;
}
// 仅调整新物件的预览。旧存档中移动过的家具和朝向始终留在原处。
function toyPreview(id,layout,placed){
  const origin=layout[id];
  if(placed.includes(id)||fitsHouse(id,origin,layout,placed))return [...origin];
  let best=origin,score=Infinity;
  for(let i=-27;i<=27;i++)for(let j=-14;j<=14;j++){
    const x=i*.25,z=j*.25,d=(x-origin[0])**2+(z-origin[1])**2;
    if(d<score&&fitsHouse(id,[x,z],layout,placed)){score=d;best=[x,z,origin[2]]}
  }
  return [...best];
}
const roomActions={yarn:'pounce',flowers:'sniff',tent:'nap',mill:'spin',fishlamp:'surprised',cushion:'nap',
  parcel:'surprised',piano:'knead',spring:'pounce',moth:'hunt',tower:'wave',whale:'beg'};
const roomVerbs={yarn:'扑球',flowers:'闻花',tent:'钻一钻',mill:'转圈',fishlamp:'点灯',cushion:'打盹',
  parcel:'躲猫猫',piano:'弹琴',spring:'蹦高',moth:'追蝶',tower:'转一转',whale:'戳泡泡'};
const toyDurations={parcel:4.45,piano:Infinity,spring:3.1,moth:4.2,tower:3.9,whale:Infinity};
const pianoTunes=[[1,2,3,4],[2,4,6,4],[5,3,1,3],[1,3,5,3,1],[6,5,4,3,2,1]];
const pianoHues=['#ff9589','#ffb556','#ffe370','#80e5ae','#85d9ff','#d7b4ff'];
function pianoKey(pose,x,z){
  const [cx,cz,r]=pose,u=r*Math.PI/4;
  const across=(x-cx)*Math.cos(u)-(z-cz)*Math.sin(u);
  const along=(x-cx)*Math.sin(u)+(z-cz)*Math.cos(u);
  return Math.abs(across)>1.22||Math.abs(along)>.54?0:clamp3(Math.floor(across/.402+3)+1,1,6);
}
// 猫和玩具共用一条时间线，让箱盖先开、脚掌落下时才压低蹦床。
function toyMotion(id,t,quiet=false){
  const ramp=(a,b)=>{const k=clamp3((t-a)/(b-a),0,1);return k*k*(3-2*k)};
  const m={h:.04,scale:1.14,jump:0,angle:0,lookX:0,lookY:.15,action:roomActions[id],age:t};
  if(id==='piano'){
    m.scale=.91;m.h=.386;m.age=t%3.8;m.lookY=-.64;
  }else if(id==='whale'){
    m.age=t%3.2;m.lookY=.78;m.lookX=quiet?0:Math.sin(t*2.8);
  }else if(id==='tower'){
    m.scale=.86;m.h=1.502;m.age=t%2.4;
    m.angle=quiet?0:Math.PI*2*ramp(.16,3.68);
  }else if(id==='parcel'){
    const tucked=ramp(0,.49)-ramp(1.38,1.8)+ramp(2.3,2.7)-ramp(3.14,3.51);
    m.closed=ramp(.47,.8)-ramp(1.09,1.39)+ramp(2.67,2.89)-ramp(2.96,3.18);
    m.scale=.733-.392*tucked;m.h=.176+.276*(1-tucked);
    m.lookX=t<2.5?-.82:.83;m.lookY=.79;
    m.age=Math.max(0,t-(t<2.5?1.37:3.15));
  }else if(id==='spring'){
    const n=Math.min(2,Math.floor(t)),phase=clamp3((t-n-.155)/.84,0,1);
    m.compression=clamp3(1-Math.abs(t-n-.087)/.088,0,1);
    m.jump=4*phase*(1-phase);
    m.h=.477-.131*m.compression+(quiet?.35:1.05+n*.565)*m.jump;
    m.scale=.99;m.action='idle';m.lookY=m.jump;
  }else if(id==='moth'){
    m.phase=quiet?0:t*Math.PI*1.72;
    m.lookX=Math.sin(m.phase);m.lookY=.39+.61*Math.cos(m.phase*2);
  }
  return m;
}
const lengths3={groom:3.6,stretch:2.6,nap:18,wave:2.4,pounce:1.4,sniff:2.8,spin:2,rub:3,surprised:1.6,eat:3.2,sit:6,roll:3.4,beg:3.2,hunt:4.2,knead:3.8,drink:3.6,hurt:1.8,cheer:2.6,hello:2.4};
function openHouse(announce){
 if(typeof THREE==='undefined')return false;
 try{
  const T=THREE,renderer=gameRenderer(),world=new T.Scene(),view=renderer.domElement;
  world.background=new T.Color(0xffdeba);
  const camera=new T.OrthographicCamera(-9.5,9.5,5.9375,-5.9375,.1,80);
  camera.position.set(0,15.75,21);camera.lookAt(0,.75,0);camera.updateMatrixWorld();
  world.add(new T.HemisphereLight(0xfff7e9,0xffe6db,2));
  const sun=new T.DirectionalLight(0xfff8eb,2);
  sun.position.set(-5,10,5);world.add(sun);
  const animateRoom=makeRoom3D(world);
  globalThis.plushOnShelf?.(world);
  const cat=makeKitten3D(progress.style,progress.hat,globalThis.equippedOutfit?.()||''),pos=cat.root.position;
  cat.root.name='room-kitten';
  cat.root.scale.setScalar(1.3);pos.set(0,0,1.32);world.add(cat.root);
  const shade=new T.Mesh(new T.CircleGeometry(.98,28),new T.MeshBasicMaterial({color:0x7c3f31,transparent:true,opacity:.21}));
  shade.rotation.x=-Math.PI/2;world.add(shade);
  const ring=new T.Mesh(new T.TorusGeometry(1,.05,8,54),new T.MeshBasicMaterial({color:0xfff8aa}));
  ring.rotation.x=-Math.PI/2;ring.visible=false;world.add(ring);
  const bowl=globalThis.catBowl?.(world);
  const acts={rub:'摸摸',roll:'打滚',hunt:'扑扑',knead:'踩奶',beg:'讨食',spin:'转圈',wave:'招手',groom:'洗脸',stretch:'伸腰',pounce:'扑球',nap:'打盹',sit:'坐下'};
  const behaviors=Object.keys(acts);
  let mealIndex=-1,section=gifts.slice(0,6).every(([id])=>progress.owned.includes(id))?1:0;
  let ride=null,game=null,tune=0,lastKey=0,noteAt=-1,played=0,boost=0,gameCheer=false;
  const toys={},layout={};
  for(const [id] of gifts)layout[id]=safePose(id,progress.houseLayout);
  let editing=false,chosen='',preview,dragToy,petting,near='',active='',emotion='wave';
  let live=true,frame,last=0,time=0,air=0,heading=0,speed=0,actionAt=0,idle=0,cycle=0,restCycle=0,release;
  let lookX=0,lookY=0,glance=0,baseY=0,joy=0,waitFor=0;
  let perch=null,visited='',heartAt=-9;
  const input={x:0,z:0},ray=new T.Raycaster(),ground=new T.Plane(new T.Vector3(0,1,0),0);
  function settle(){
    for(const [id] of gifts){
      const visible=chosen===id||progress.placed.includes(id);
      if(!toys[id]){
        if(!visible)continue;
        toys[id]=makeToy3D(id);world.add(toys[id].root);
      }
      const toy=toys[id].root;
      const [x,z,r]=chosen===id?preview:layout[id];toy.position.set(x,.047,z);toy.rotation.y=r*Math.PI/4;
      toy.visible=visible;
    }
    ring.visible=!!chosen;
    if(chosen){
      ring.position.set(preview[0],.09,preview[1]);ring.scale.setScalar(toyRadii[chosen]+.18);
      ring.material.color.set(fitsHouse(chosen,preview,layout,progress.placed)?0xfff599:0xe94956);
    }
  }
  function floorAt(e){
    const r=view.getBoundingClientRect();
    const u=(e.clientX-r.left)/r.width,v=(e.clientY-r.top)/r.height;
    ray.setFromCamera({x:2*u-1,y:1-2*v},camera);
    return ray.ray.intersectPlane(ground,new T.Vector3());
  }
  function screenOf(p){
    const q=p.clone().project(camera);return [600+600*q.x,375-375*q.y];
  }
  function react(kind){
    if(reduce||time-heartAt<.4)return;
    heartAt=time;
    const [x,y]=screenOf(pos.clone().add(new T.Vector3(0,2.25,0)));
    const node=document.createElement('div');node.className='cat-feeling '+kind;
    node.style.left=clamp3(x,88,1112)+'px';node.style.top=clamp3(y,140,590)+'px';
    node.innerHTML=kind==='hearts'?'<i>♥</i><i>♥</i><i>♥</i>':kind==='wonder'?'<i>!</i>':'<i>✦</i><i>♪</i><i>✦</i>';
    node.addEventListener('animationend',()=>node.remove(),{once:true});scene.append(node);
  }
  function endAction(){
    if(ride){
      if(active==='parcel'||active==='tower')pos.set(ride.exit.x,.04,ride.exit.z);
      visited=near;
      if(game){sound.stopVoice?.();guide('house',false)}
      ride=null;game=null;
      $('toy-game').hidden=true;
      $('toy-game').innerHTML='';
    }
    gameCheer=false;emotion='idle';active='';actionAt=time;perch=null;idle=0;
  }
  function ringKey(k,correct=true){
    if(!k)return;
    noteAt=time;played=k;sound.play('drop',k);
    react(correct?'sparkles':'wonder');
  }
  function beginRide(id){
    const [x,z,r]=layout[id];
    // 从八个方向找一处有空地的落点，不挤走任何玩具。
    let exit,best=-Infinity;
    for(let i=0;i<8;i++){
      const angle=i*Math.PI/4,d=toyRadii[id]+.63;
      const u=clamp3(x+Math.sin(angle)*d,-7.2,7.2),v=clamp3(z+Math.cos(angle)*d,-4.02,4.02);
      const clear=Math.min(1,...progress.placed.map(key=>Math.hypot(layout[key][0]-u,layout[key][1]-v)-toyRadii[key]));
      const score=clear-.014*Math.hypot(pos.x-u,pos.z-v)+(id==='moth'&&Math.abs(Math.sin(angle))>.9?.125:0);
      if(score>best){best=score;exit={x:u,z:v}}
    }
    const target=id==='whale'||id==='moth'?exit:{x,z};
    const travel=reduce?.32:clamp3(Math.hypot(target.x-pos.x,target.z-pos.z)*.137,.6,1.18);
    ride={start:pos.clone(),size:cat.root.scale.x,target,exit,travel,beat:-1,turn:r*Math.PI/4};
    if(id==='piano'||id==='whale'){
      game={id,seq:pianoTunes[tune%pianoTunes.length],count:0,popped:0};
      const ui=$('toy-game');
      ui.hidden=false;
      const body=id==='piano'?
        '<div id="jam-keys">'+pianoHues.map((color,i)=>button('jam-'+(i+1),i+1,'jam-key','style="--jam:'+color+'"')).join('')+'</div>':
        '<div id="jam-orbs">'+many(3,i=>button('jam-pop'+i,'<span>✦</span>','jam-orb','id="jam-pop'+i+'" aria-label="泡泡 '+(i+1)+'"'))+'</div>';
      ui.innerHTML='<div id="jam-banner"><div id="jam-goal"></div>'+button('jam-close','收好','white')+'</div>'+body;
      drawSong();
      guide(id==='piano'?'toyPiano':'toyBubble');
    }
  }
  function drawSong(){
    const {id,count,seq}=game;
    const goal=$('jam-goal');
    if(id==='whale'){goal.textContent='戳泡泡　'+count+' / 3';return}
    goal.innerHTML=seq.map((key,i)=>'<b class="'+(i<count?'hit':i===count?'next':'')+
      '" style="--jam:'+pianoHues[key-1]+'">'+key+'</b>').join('');
  }
  function gameTap(key){
    if(!game||!sheet.hidden)return;
    if(key==='close'){endAction();return}
    const {seq,count,id}=game;
    if(id==='piano'){
      if(!/^[1-6]$/.test(key))return;
      ringKey(Number(key),Number(key)===seq[count]);
      if(Number(key)!==seq[count]){
        game.reminder=time+1.25;
        return;
      }
      game.reminder=0;
    }else{
      if(!/^pop[0-2]$/.test(key))return;
      const i=Number(key.slice(-1));
      if(game.popped&(1<<i))return;
      game.popped|=1<<i;
      const orb=$('jam-'+key);
      orb.hidden=true;
      burst(parseFloat(orb.style.left)||600,parseFloat(orb.style.top)||360,12,74);
      sound.play('drop',2+count*2);joy=.44;
    }
    game.count++;drawSong();
    if(game.count===(id==='piano'?seq.length:3)){
      if(id==='piano')tune++;
      endAction();
      perform('cheer','',true);gameCheer=true;react('hearts');burst(...screenOf(pos),22,154);
      sound.play('win');
    }
  }
  function playRide(age){
    const {start,target,travel,exit,size,turn}=ride;
    const t=Math.max(0,age-travel),motion=toyMotion(active,t,reduce);
    const entry=Math.min(1,age/travel),hopping=entry<1?4*entry*(1-entry):0;
    let tx=target.x,tz=target.z,tip='';
    if(active==='piano'){
      tip=game.reminder>time?'再弹一次，找数字 '+game.seq[game.count]:'跟着上面的数字弹琴吧';
      const wobble=clamp3(1-(time-noteAt)/.44,0,1);
      const side=(played-3.5)*.18*wobble;
      tx+=side*Math.cos(turn);tz-=side*Math.sin(turn);
      motion.lookX=side*2;
    }else if(active==='whale'){
      tip='和小鲸鱼一起戳泡泡';
      const [x,y]=screenOf(toys.whale.root.position);
      const u=clamp3(x,275,925),v=clamp3(y-90,352,490);
      for(let i=0;i<3;i++){
        if(game.popped&(1<<i))continue;
        const b=$('jam-pop'+i),phase=reduce?0:time*1.9+i;
        b.style.left=u+(i-1)*144+24*Math.sin(phase)+'px';
        b.style.top=v-(i%2)*61+34*Math.cos(phase)+'px';
      }
    }else if(active==='parcel'){
      tip=motion.closed>.5?'小猫藏到哪里啦？':'喵！找到我啦！';
      const beat=t>3.28?2:t>1.57?1:0;
      if(beat!==ride.beat){
        ride.beat=beat;
        if(beat){sound.play('meow');react('wonder')}
      }
    }else if(active==='spring'){
      const n=Math.min(2,Math.floor(t));
      tip=['跳一下！','再来一下！','第三下，跳得真高！'][n];
      if(t>=n+.16&&ride.beat!==n){
        ride.beat=n;sound.play('hop');sound.play('drop',2+2*n);
        burst(...screenOf(pos),9+n*3,90+n*27);
      }
    }else if(active==='tower'){
      tip='坐稳啦，转一圈！';
      if(t>1.8&&ride.beat<0){sound.play('bloom');react('sparkles');ride.beat=1}
    }else if(active==='moth'){
      tip=t<1.8?'蝴蝶往哪儿飞？':'伸爪，扑！';
      const [x,z]=layout.moth;
      const a=Math.sin(motion.phase)*.93,b=Math.cos(motion.phase)*.25;
      const dx=x+a*Math.cos(turn)+b*Math.sin(turn)-tx,dz=z-a*Math.sin(turn)+b*Math.cos(turn)-tz;
      motion.angle=Math.atan2(dx,dz);
      if(!reduce){
        const bound=Math.max(0,1-Math.abs(t-2.34)/.58);
        const stride=.18*Math.sin(Math.min(4.2,t)*Math.PI/4.2)+.46*bound;
        tx+=stride*Math.sin(motion.angle);tz+=stride*Math.cos(motion.angle);
        motion.h+=.44*bound;
      }
      if(t>2.25&&ride.beat<0){
        ride.beat=1;react('sparkles');sound.play('hop');
        const bug=toys.moth.root.getObjectByName('butterfly');
        burst(...screenOf(bug.getWorldPosition(new T.Vector3())),15,72);
      }
    }
    // 跳上、停留、跳下三个阶段，所有位置均在世界坐标中插值。
    const duration=toyDurations[active],leaving=clamp3((t-duration)/.65,0,1);
    const landing=4*leaving*(1-leaving);
    const blend=entry*entry*(3-2*entry);
    pos.x=start.x+(tx-start.x)*blend+(exit.x-tx)*leaving;
    pos.z=start.z+(tz-start.z)*blend+(exit.z-tz)*leaving;
    pos.y=start.y+(motion.h-start.y)*blend+(.04-motion.h)*leaving+(reduce?0:1.45*hopping+.91*landing);
    cat.root.scale.setScalar(size+(motion.scale-size)*blend+(1.3-motion.scale)*leaving);
    heading=active==='tower'?motion.angle:motion.angle*(1-leaving);
    motion.jump=Math.max(motion.jump,hopping,landing);
    motion.tip=tip;
    return motion;
  }
  function serve(i){
    if(editing||air||!sheet.hidden)return;
    if(ride)endAction();
    mealIndex=i;
    // 碗和猫一起找空地，避开玩家摆放的家具。
    const spots=[[0,.36],[-2,.48],[2,.48],[0,-1.5],[-4,.36],[4,.36],[0,2.3],[-4,-2],[4,-2]];
    const dist=([x,z])=>Math.min(5,...progress.placed.map(id=>{
      const [u,v]=layout[id];
      return Math.hypot(u-x,v-clamp3(v,z,z+1.5))-toyRadii[id];
    }));
    const here=[pos.x,pos.z];
    const [x,z]=dist(here)>.92&&pos.z<2.5&&Math.abs(pos.x)<6.7?here:
      spots.find(s=>dist(s)>.92)||spots.sort((a,b)=>dist(b)-dist(a))[0];
    pos.set(x,.027,z);heading=cat.root.rotation.y=0;
    cat.root.scale.setScalar(1.3);
    perform(i<0?'drink':'eat','',true);
    bowl?.serve(i,pos);sound.play('drop',2);
    if(i<0)globalThis.petEvent?.('water');
    else talk(catKinds[progress.style].favorite===i?'favoriteBite':'meal');
  }
  function perform(action,item='',quiet=false){
    if(editing||air)return;
    if(ride)endAction();
    active=item;emotion=action;actionAt=time;idle=0;perch=null;
    heading=0;
    if(item){
      const [x,z,r]=layout[item];
      if(toyDurations[item]){
        beginRide(item);
      }else if(item==='tent'||item==='cushion'){
        const a=r*Math.PI/4;
        heading=a;
        const ahead=item==='tent' ? .68 : 0;
        perch={x:x+ahead*Math.sin(a),z:z+ahead*Math.cos(a),h:item==='tent' ? .15 : .37};
      }else if(item==='yarn'||item==='flowers')heading=clamp3(Math.atan2(x-pos.x,z-pos.z),-1.16,1.16);
    }
    if(quiet)return;
    if(action==='rub')globalThis.petEvent?.('stroke');
    else if(item)globalThis.petEvent?.('toy',{id:item});
    else globalThis.petEvent?.('play');
    if(ride){sound.play('hop');react('sparkles');return}
    if(action==='pounce'||action==='spin'){sound.play('hop');react('sparkles')}
    else if(action==='surprised'){sound.play('bloom');react('wonder')}
    else if(action==='nap'){sound.play('purr');react('hearts')}
    else if(action==='rub'){sound.play('purr');react('hearts')}
    else{sound.play('meow');react('hearts')}
  }
  function playTogether(){
    if(editing||!sheet.hidden)return;
    if(game){endAction();return}
    if(emotion==='nap'){endAction();perform('stretch');return}
    if(near){visited=near;perform(roomActions[near],near);return}
    perform(behaviors[cycle++%behaviors.length]);
  }
  function hop(){
    if(editing||!sheet.hidden||air>0)return;
    if(near==='spring'&&!ride&&speed<.15){visited=near;perform('pounce',near);return}
    endAction();air=.61;sound.play('hop');
  }
  function sayAtHome(msg){if($('home-tip').textContent!==msg)$('home-tip').textContent=msg}
  function drawShelf(){
    const pages=['家具','玩具'].map((title,i)=>button('toy-page-'+i,(i+1)+' '+title,'toy-page',
      'aria-pressed="'+(i===section)+'"')).join('');
    const start=section*6;
    $('toy-shelf').innerHTML='<div class="toy-pages">'+pages+'</div>'+gifts.slice(start,start+6).map(([id,name],n)=>{
      const shape=svg('-130 -193 260 230',put(section?'toy-'+id:id,0,['yarn','flowers','cushion'].includes(id)?-48:0));
      const label=progress.placed.includes(id)?'已摆放':progress.owned.includes(id)?'放进屋':'爪印 × '+prices[id];
      return button('toy-'+(start+n),shape+'<b>'+name+'</b><small>'+label+'</small>','toy-cell','aria-pressed="'+(chosen===id)+'"');
    }).join('');
    $('toy-tools').innerHTML=chosen?
      button('toy-turn','旋转')+(progress.placed.includes(chosen)?button('toy-store','收起'):'')+
      button('toy-cancel','取消')+button('toy-save',progress.owned.includes(chosen)?'摆好':'用 '+prices[chosen]+' 枚摆好','go'):
      '<span>选一件家具，拖到喜欢的位置</span>'+button('toy-finish','完成','go');
    $('house-wallet').innerHTML=icon('paw')+paws();
    settle();
  }
  function edit(yes){
    editing=yes;chosen='';dragToy=null;bowl?.update(0,false);petting=null;endAction();air=0;boost=0;
    scene.classList.toggle('decorating',yes);
    cat.root.visible=shade.visible=!yes;
    $('room-play').hidden=yes;$('room-decor').hidden=!yes;
    heading=0;input.x=input.z=0;
    camera.zoom=1;camera.updateProjectionMatrix();
    if(yes){
      release?.();release=null;drawShelf();guide('decorate');
    }else{
      settle();release=bindIslandControls(input,hop,playTogether);
      guide('house',false);
    }
  }
  function choose(id){
    if(!progress.owned.includes(id)&&prices[id]>paws()){
      sound.play('hint');talk('needPaws');note('还差 '+(prices[id]-paws())+' 枚爪印');return;
    }
    chosen=id;preview=toyPreview(id,layout,progress.placed);
    section=Math.floor(gifts.findIndex(([key])=>key===id)/6);
    drawShelf();sound.play('tap');
  }
  function action(name){
    if(name==='escape'&&ride){endAction();return true}
    if(name.startsWith('jam-')){gameTap(name.slice(4));return true}
    if(name==='water'){serve(-1);return true}
    if(name==='house-edit'){edit(true);return true}
    if(name==='escape'&&editing)name=chosen?'toy-cancel':'toy-finish';
    if(!editing||!name.startsWith('toy-'))return false;
    const what=name.slice(4);dragToy=null;
    if(/^page-[01]$/.test(what)){
      const next=Number(what.slice(-1));
      if(section!==next){chosen='';section=next;sound.play('tap')}
    }
    if(/^\d+$/.test(what)&&gifts[Number(what)]){choose(gifts[Number(what)][0]);return true}
    if(what==='finish'){edit(false);sound.play('back');return true}
    if(what==='cancel')chosen='';
    if(what==='turn'&&chosen){preview[2]=(preview[2]+1)%8;sound.play('tap')}
    if(what==='store'&&chosen){
      progress.placed=progress.placed.filter(id=>id!==chosen);
      save();chosen='';sound.play('back');
    }
    if(what==='save'&&chosen){
      const fresh=!progress.owned.includes(chosen);
      if(!placeToy(progress,chosen,preview,layout,paws())){
        note('家具挨得太近，挪开一点吧');talk('space');return true;
      }
      save();sound.play('bloom');if(fresh){globalThis.petEvent?.('furnish');talk('bought')}
      const [x,y]=screenOf(toys[chosen].root.position);
      burst(x,y-55,18,95);chosen='';
    }
    drawShelf();return true;
  }
  function movePreview(x,z){
    preview[0]=clamp3(Math.round(x*4)/4,-6.75,6.75);
    preview[1]=clamp3(Math.round(z*4)/4,-3.5,3.5);
    settle();
  }
  const html=goHome()+
    '<div id="room-play"><div class="house-tools">'+button('style',catName()+' <span id="pal-meter"></span>','white mini','data-pal-badge')+button('hats','换装','white mini')+button('water','喝水','white mini')+button('kitchen','小厨房','white mini')+button('house-edit',icon('paw')+'布置','go mini')+'</div>'+
    '<div id="stick" role="group" aria-label="移动摇杆"><i></i></div>'+
    '<span id="sleep-puff" hidden>z  Z</span><p id="home-tip" role="status"></p><div id="toy-game" hidden></div>'+
    '<button id="hop">跳跃</button><button id="dash">撒娇</button></div>'+
    '<div id="room-decor" hidden><span id="house-wallet"></span><div id="toy-tools"></div><div id="toy-shelf"></div></div>';
  swap('garden',html);
  scene.classList.add('in-house');
  scene.prepend(view);
  view.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0||!sheet.hidden)return;
    const at=floorAt(e);
    if(!at)return;
    if(editing){
      const nearest=gifts.map(([id])=>id).filter(id=>toys[id]?.root.visible)
       .find(id=>ray.intersectObject(toys[id].root,true).length);
      if(nearest&&nearest!==chosen)choose(nearest);
      if(!chosen)return;
      if(!nearest)movePreview(at.x,at.z);
      dragToy={id:e.pointerId,x:preview[0]-at.x,z:preview[1]-at.z};
      view.setPointerCapture(e.pointerId);return;
    }
    // 也可以直接点新玩具，免得孩子需要对准小目标来回挪动摇杆。
    const catHit=ray.intersectObject(cat.root,true)[0];
    const hit=progress.placed.filter(id=>toyDurations[id]).map(id=>({
      id,d:ray.intersectObject(toys[id].root,true)[0]?.distance
    })).filter(hit=>hit.d!=null).sort((a,b)=>a.d-b.d)[0];
    if(hit&&(!catHit||hit.d<catHit.distance)){
      if(hit.id==='piano'&&game?.id==='piano'){
        const key=pianoKey(layout.piano,at.x,at.z+.53);
        if(key)gameTap(String(key));
      }else if(hit.id===active&&ride){
        // 提前点中箱盖，小猫就探头；碰到蝴蝶会立即伸出爪子。
        const t=time-actionAt-ride.travel;
        if(active==='parcel'&&t>.43&&t<3.1){
          actionAt=time-ride.travel-(t<1.4?1.45:3.17);
          react('hearts');
        }
        if(active==='moth'&&t>=0&&t<1.85)actionAt=time-ride.travel-1.85;
      }else if(hit.id!==active){
        visited=hit.id;perform(roomActions[hit.id],hit.id);
      }
      return;
    }
    if(!catHit)return;
    view.setPointerCapture(e.pointerId);
    petting={id:e.pointerId,x:e.clientX,y:e.clientY,d:0};
    perform(emotion==='nap'?'stretch':'rub');
  };
  view.onpointermove=e=>{
    if(dragToy?.id===e.pointerId&&chosen){
      const at=floorAt(e);if(at)movePreview(at.x+dragToy.x,at.z+dragToy.z);
    }else if(petting?.id===e.pointerId){
      petting.d+=Math.hypot(e.clientX-petting.x,e.clientY-petting.y);
      petting.x=e.clientX;petting.y=e.clientY;
      const area=view.getBoundingClientRect();
      lookX=clamp3(((e.clientX-area.left)*1200/area.width-screenOf(pos)[0])/70,-1,1);
      if(petting.d>92&&time-heartAt>.55){petting.d=0;react('hearts');joy=.58}
    }
  };
  view.onpointerup=view.onpointercancel=view.onlostpointercapture=e=>{
    if(dragToy?.id===e.pointerId)dragToy=null;
    if(petting?.id===e.pointerId)petting=null;
  };

  settle();guide('house',announce);
  release=bindIslandControls(input,hop,playTogether);
  globalThis.houseAction=action;globalThis.houseServe=serve;
  globalThis.finishIsland=()=>{
    live=false;cancelAnimationFrame(frame);
    view.onpointerup=view.onpointercancel=view.onlostpointercapture=view.onpointermove=view.onpointerdown=null;
    release?.();clearStage(world,renderer);
    globalThis.houseAction=null;globalThis.houseServe=null;globalThis.finishIsland=null;
    scene.classList.remove('decorating','in-house');
  };
  function moveKitten(dt){
    const dx=input.x+(input.right?1:0)-(input.left?1:0),dz=input.z+(input.down?1:0)-(input.up?1:0);
    const mag=Math.hypot(dx,dz),walking=mag>.1;
    speed+=((walking?1:0)-speed)*Math.min(1,dt*18);
    air=Math.max(0,air-dt);joy=Math.max(0,joy-dt);
    let lift=4*(air/.61)*(1-air/.61);
    if(walking){
      if(emotion!=='idle')endAction();
      heading=Math.atan2(dx,dz);idle=0;
      const d=5.6*dt*Math.min(1,mag);
      pos.x=clamp3(pos.x+Math.sin(heading)*d,-7.22,7.22);
      pos.z=clamp3(pos.z+Math.cos(heading)*d,-4.03,4.18);
      // 小件可以跳过，坐垫可以走上去，其余家具让出半个身位。
      for(const id of progress.placed){
        if(id==='cushion'||id==='piano'||id==='spring'||(lift>.7&&id==='yarn'))continue;
        const [x,z]=layout[id],sx=pos.x-x,sz=pos.z-z;
        const radius=toyRadii[id]+.37,dist=Math.hypot(sx,sz);
        if(dist<radius){
          const a=dist>.01?Math.atan2(sx,sz):0;
          pos.x=clamp3(x+Math.sin(a)*radius,-7.22,7.22);
          pos.z=clamp3(z+Math.cos(a)*radius,-4.03,4.18);
        }
      }
    }
    const nearest=progress.placed.map(id=>[id,Math.hypot(layout[id][0]-pos.x,layout[id][1]-pos.z)])
      .filter(([,d])=>d<=2.04).sort((a,b)=>a[1]-b[1])[0]?.[0]||'';
    if(near!==nearest){
      near=nearest;visited='';waitFor=time+.58;
    }
    const key=!ride&&!air&&progress.placed.includes('piano')?pianoKey(layout.piano,pos.x,pos.z):0;
    if(key!==lastKey){
      if(walking&&key)ringKey(key);
      lastKey=key;
    }
    const spring=near==='spring'&&Math.hypot(pos.x-layout.spring[0],pos.z-layout.spring[1])<.96;
    if(spring&&walking&&!air&&!boost){
      boost=time;air=.61;lift=0;
      sound.play('hop');burst(...screenOf(pos),14,85);
      globalThis.petEvent?.('toy',{id:'spring'});
    }else if(!spring&&!air)boost=0;
    if(emotion!=='idle'&&time-actionAt>(ride?toyDurations[active]+ride.travel+.65:lengths3[emotion])){
      const asleep=emotion==='nap',yum=emotion==='eat',sip=emotion==='drink';endAction();
      if(yum||sip){
        const favorite=yum&&catKinds[progress.style].favorite===mealIndex;
        perform(favorite?'cheer':'rub','',true);react('hearts');sound.play(favorite?'win':'purr');
        if(favorite)burst(...screenOf(pos),21,138);
      }
      if(asleep)perform('stretch','',true);
    }
    if(!walking&&!air&&emotion==='idle'){
      idle+=dt;
      if(near&&near!==visited&&time>waitFor){
        visited=near;
        perform(roomActions[near],near);
      }else if(idle>3.55){
        const options=catKinds[progress.style].rest;
        perform(options[restCycle++%options.length],'',true);
      }else if(idle>1.45)heading=0;
    }
    let floor=spring?.477:key?.386:.025,targetScale=1.3;
    if(perch){
      const f=1-Math.exp(-dt*8);
      pos.x+=(perch.x-pos.x)*f;pos.z+=(perch.z-pos.z)*f;
      floor=perch.h;targetScale=active==='tent' ? .87 : 1.08;
    }else if(near==='cushion'&&Math.hypot(pos.x-layout.cushion[0],pos.z-layout.cushion[1])<1.12)floor=.41;
    const age=time-actionAt,motion=ride?playRide(age):null;
    if(!ride){
      baseY+=(floor-baseY)*Math.min(1,dt*13);pos.y=baseY+lift*(boost&&!reduce?2.51:1.28);
      cat.root.scale.setScalar(cat.root.scale.x+(targetScale-cat.root.scale.x)*Math.min(1,dt*9));
    }else baseY=.04;
    const turn=heading-cat.root.rotation.y;
    cat.root.rotation.y+=Math.atan2(Math.sin(turn),Math.cos(turn))*Math.min(1,dt*16);
    shade.position.set(pos.x,.074,pos.z);
    shade.visible=!perch&&!['tower','parcel','piano'].includes(active);
    shade.material.opacity=.235-(motion?.jump??lift)*.115;
    if(time>glance&&!petting){
      lookX=near?clamp3(layout[near][0]-pos.x,-1,1):Math.sin(time*2.41)*.8;
      lookY=near?(near==='mill' ? .7 : -.52):Math.cos(time)*.5;
      glance=time+1.13;
    }
    bowl?.update(age,emotion==='eat'||emotion==='drink');
    cat.update(time,speed,motion?.jump??lift,false,Math.min(1,joy*2),motion||{action:emotion,age,lookX,lookY});
    const asleep=emotion==='nap';
    const pillow=$('sleep-puff');
    pillow.hidden=!asleep;
    if(asleep){
      const [x,y]=screenOf(pos);pillow.style.left=x+39+'px';pillow.style.top=y-109+'px';
    }
    if(!walking&&emotion==='idle'&&!near&&idle>1.3)heading=0;
    const label=game?'收好':asleep?'起床':near?roomVerbs[near]:acts[behaviors[cycle%behaviors.length]];
    if($('dash').textContent!==label)$('dash').textContent=label;
    const feel={eat:'啊呜，啊呜…',cheer:'是我最爱的味道！',drink:'咕嘟咕嘟…',sit:'陪我坐一会儿吧',roll:'翻个跟头，露肚皮！',knead:'左一爪，右一爪…',beg:'给我做点好吃的吧！',hunt:'嘘，准备扑啦！',nap:'嘘…睡着了',groom:'舔舔爪子，洗洗脸',sniff:'这是什么香味呀？',rub:'再摸摸我吧',stretch:'伸个大懒腰',surprised:'小鱼灯亮起来啦',spin:'转呀转，追尾巴！',pounce:'扑到啦！',wave:'欢迎回家呀！'};
    sayAtHome(motion?.tip||(gameCheer&&emotion==='cheer'?'太棒啦！再来玩一次吧！':feel[emotion])||
      (!progress.placed.length?'摸摸小猫，或给小屋添点家具':progress.placed.some(id=>toyDurations[id])?'点一点新玩具，或走近家具':'走近家具，看看小猫会做什么'));
    for(const [id] of gifts){
      const toy=toys[id];if(!toy?.root.visible)continue;
      toy.intensity=((toy.intensity||0)+(Number(active===id)-(toy.intensity||0))*Math.min(1,dt*8));
      let effect=active===id?motion:null;
      if(id==='piano')effect={key:played,press:clamp3(1-(time-noteAt)/.27,0,1)};
      if(id==='spring'&&!ride&&boost)effect={compression:clamp3(1-(time-boost)/.18,0,1)};
      toy.update(reduce?0:time,toy.intensity,effect);
    }
  }
  function draw(now){
    if(!live)return;
    const dt=last?Math.min(.05,(now-last)/1000):.016;last=now;
    if(!document.hidden&&sheet.hidden&&(typeof systemActive==='undefined'||systemActive)){
      time+=dt;
      if(!editing)moveKitten(dt);
      else if(chosen){
        ring.material.opacity=.85;
        toys[chosen].update(time,.38);
      }
      if(!reduce)animateRoom(time);
      renderer.render(world,camera);
    }
    frame=requestAnimationFrame(draw);
  }
  draw(performance.now());return true;
 }catch(error){
  console.warn('Kitten room unavailable',error.message);
  globalThis.finishIsland?.();return false;
 }
}
