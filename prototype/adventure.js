// 角色只接受摇杆、键盘和动作键输入。所有拾取与放置都由地面接触触发。
let islandIndex=-1, islandEnter, returnToIsland=false, engine3d;
let roaming={x:0,z:1.4,ballX:2.9,ballZ:1.4,visited:false};
const pearlsOn=i=>i===0?2:4;
const clamp3=(v,min,max)=>Math.max(min,Math.min(max,v));
const trailLimit=x=>Math.abs(x)>7.5&&Math.abs(x)<14.5?1.66:5.32;
const routes=[
 [-22,-2.4,'荷花湾','map'],[-4,-3.3,'星灯夜市','festival'],
 [4,-3.3,'猫咪小屋','garden'],[22,-2.4,'钓鱼副本','fish'],[-17.49,-2.67,'云朵乐园','clouds'],[26.24,-2.61,'滑叶水道','river'],
 [-22,3.01,'芦苇滩','beach'],[21.87,3.48,'莲蓬渡船','ferry']
];
const starsAt=[[-6,3.2],[-2.6,-.6],[5.9,3.1],[-11,0],[-18,3],[-26.5,-1.2],[11,0],[17,-2.1],[26,3.2]];
function travel3(p,dx,dz,free){
 const x=clamp3(p.x+dx,free?-29.45:-7.45,free?29.45:7.45);
 if(!free||Math.abs(p.z)<=trailLimit(x))p.x=x;
 const edge=free?trailLimit(p.x):5.32;
 p.z=clamp3(p.z+dz,-edge,edge);
}
function newDelivery(i){
 return {i,counts:[0,0,0],carry:false,total:3*pearlsOn(i),target:pearlsOn(i)};
}
function stock(d){return d.total-d.counts.reduce((a,b)=>a+b,0)-Number(d.carry)}
function visit3(d,spot){
 if(spot===3){
   if(!d.carry&&stock(d)){d.carry=true;return 'take'}
   return '';
 }
 if(d.carry){
   if(d.counts[spot]>=6)return 'full';
   d.counts[spot]++;d.carry=false;
   if(!stock(d))return d.counts.every(n=>n===d.target)?'clear':'uneven';
   return 'drop';
 }
 if(d.counts[spot]>d.target){
   d.counts[spot]--;d.carry=true;return 'take';
 }
 return '';
}
function bindIslandControls(input,hop,dash,hopEnd=null){
 const events=new AbortController(),opt={signal:events.signal};
 const stick=$('stick'),thumb=stick.firstElementChild;
 let finger=null,charging=null;
 const keymap={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',KeyW:'up',KeyS:'down',KeyA:'left',KeyD:'right'};
 function reset(){
   if(charging!==null){charging=null;hopEnd?.(true)}
   finger=null;input.x=input.z=0;thumb.style.transform='';
   input.up=input.down=input.left=input.right=false;
 }
 function drag(e){
   if(e.pointerId!==finger)return;
   const r=stick.getBoundingClientRect(),rx=(e.clientX-r.left-r.width/2)/(r.width*.33),rz=(e.clientY-r.top-r.height/2)/(r.height*.33);
   const s=Math.max(1,Math.hypot(rx,rz));
   input.x=rx/s;input.z=rz/s;
   thumb.style.transform='translate('+input.x*56+'px,'+input.z*56+'px)';
 }
 stick.onpointerdown=e=>{
   if(finger!==null)return;
   stick.setPointerCapture(e.pointerId);finger=e.pointerId;drag(e);
 };
 stick.onpointermove=drag;
 stick.onpointercancel=stick.onpointerup=stick.onlostpointercapture=e=>{if(e.pointerId===finger)reset()};
 for(const [id,trigger] of [['hop',hop],['dash',dash]]){
   const el=$(id);
   if(id==='hop'&&hopEnd){
     el.onpointerdown=e=>{
       e.preventDefault();
       if(charging!==null)return;
       charging=e.pointerId;el.setPointerCapture(charging);trigger();
     };
     el.onpointerup=el.onpointercancel=el.onlostpointercapture=e=>{
       if(charging!==e.pointerId)return;
       charging=null;hopEnd(e.type!=='pointerup');
     };
     el.onclick=e=>{if(!e.detail&&charging===null){trigger();hopEnd(false)}};
     continue;
   }
   el.onpointerdown=e=>{e.preventDefault();trigger()};
   el.onclick=e=>{if(!e.detail)trigger()};
 }
 addEventListener('keydown',e=>{
   if(keymap[e.code])input[keymap[e.code]]=true;
   if(e.repeat)return;
   if(e.code==='Space'&&charging===null){if(hopEnd)charging='key';hop();e.preventDefault()}
   if(e.key==='Shift')dash();
   if(e.code==='KeyE')islandEnter?.();
 },opt);
 addEventListener('keyup',e=>{
   if(keymap[e.code])input[keymap[e.code]]=false;
   if(e.code==='Space'&&charging==='key'){charging=null;hopEnd(false)}
 },opt);
 addEventListener('blur',reset,opt);document.addEventListener('visibilitychange',reset,opt);
 return ()=>events.abort();
}
function gameRenderer(){
  if(!engine3d){
    engine3d=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});
    engine3d.setSize(1560,975,false);
    engine3d.outputColorSpace=THREE.SRGBColorSpace;
  }
  if(engine3d.getContext().isContextLost())throw Error('WebGL unavailable');
  return engine3d;
}
function clearStage(world,renderer){
  const disposable=new Set();
  world.traverse(o=>{
    if(o.isInstancedMesh)disposable.add(o);
    if(o.geometry)disposable.add(o.geometry);
    for(const mat of [].concat(o.material||[])){
      if(mat.map)disposable.add(mat.map);
      disposable.add(mat);
    }
  });
  disposable.forEach(item=>item.dispose());
  renderer.renderLists.dispose();
}
// 花章解锁的脚步粒子随小猫移动，跳跃落地时向四周散开。
function makePetalTrail(T,kind){
 const form=new T.Shape(),tau=Math.PI*2;
 if(kind===1){
   form.moveTo(0,.67);
   for(let i=0;i<5;i++){
     const a=i*tau/5;
     const pt=(angle,r)=>[Math.sin(angle)*r,Math.cos(angle)*r];
     form.quadraticCurveTo(...pt(a+.47,1.47),...pt(a+.63,.49));
     form.quadraticCurveTo(...pt(a+.79,1.47),...pt(a+tau/5,.67));
   }
 }else if(kind===2){
   form.moveTo(0,-.98);
   form.bezierCurveTo(-2, .45,-.51,1.39,0,.48);
   form.bezierCurveTo(.51,1.39,2,.45,0,-.98);
 }else{
   for(let j=0;j<10;j++){
     const a=j*tau/10,r=j%2?.49:1.07;
     if(!j)form.moveTo(0,r);else form.lineTo(Math.sin(a)*r,Math.cos(a)*r);
   }
 }
 form.closePath();
 return new T.ShapeGeometry(form,6);
}
function openIsland(index,tryMove=false){
 const free=index===-1,bridge=index===2;
 if(typeof THREE==='undefined')return false;
 let world,release,frame,alive=true,mounted=false,credited;
 try{
  const T=THREE;
  const renderer=gameRenderer();
  world=new T.Scene();world.background=new T.Color('#72dedf');
  const span=free?16.8:20,cam=new T.OrthographicCamera(-span/2,span/2,span*.3125,-span*.3125,.1,80);
  function camera(x,z){cam.position.set(x,17,z+19);cam.lookAt(x,0,z);cam.updateMatrixWorld()}
  camera(0,0);
  world.add(new T.HemisphereLight(0xfff7e9,0xffe6db,2.0));
  const sun=new T.DirectionalLight(0xfff8eb,2.0);sun.position.set(-5,10,5);world.add(sun);
  const night=free&&progress.night&&progress.festival===3;
  if(night){sun.color.set(0xffdcf9);sun.intensity=1.4}
  const breeze=free?makeTrails3D(world,night):makePond3D(world,false);
  const cat=makeKitten3D(progress.style,progress.hat,globalThis.equippedOutfit?.()||'');
  const pos=cat.root.position;
  pos.set(free?roaming.x:bridge?0:-2.4,0,free?roaming.z:bridge?3.7:2.2);
  cat.root.scale.setScalar(free?1.08:1.16);
  world.add(cat.root);
  const matCache=new Map(),sphere=new T.SphereGeometry(1,18,12),cylinder=new T.CylinderGeometry(1,1,1,40);
  function mesh(geometry,tint,x,y,z,a=1,b=a,c=a,flat=false,parent=world){
   const key=tint+':'+flat;
   if(!matCache.has(key))matCache.set(key,flat?new T.MeshBasicMaterial({color:tint}):new T.MeshLambertMaterial({color:tint}));
   const o=new T.Mesh(geometry,matCache.get(key));o.position.set(x,y,z);o.scale.set(a,b,c);parent.add(o);return o;
  }
  function shadow(size){
   const o=mesh(cylinder,0x46754e,0,.016,0,size,.012,.67*size,true);
   o.material.transparent=true;o.material.opacity=.26;return o;
  }
  const shade=shadow(.92);
  function ring(x,z,r,c){
   const o=mesh(new T.TorusGeometry(r,.052,7,56),c,x,.091,z,1,1,1,true);
   o.rotation.x=-Math.PI/2;return o;
  }
  function gold(parent,x,y,z,r){
   const orb=mesh(sphere,0xffad14,x,y,z,r,r,r,false,parent);
   mesh(sphere,0xfffada,-.33,.62,.68,.22,.19,.16,true,orb);
   return orb;
  }
  const jewel=gold(cat.mouth,0,0,0,.27);jewel.visible=false;
  const labels=[],targetV=new T.Vector3();
  const label=(x,y,z,text,cls='')=>{
   const el=document.createElement('span');el.className='is-tag '+cls;el.textContent=text;
   labels.push({x,y,z,el});return el;
  };
  function project(x,y,z){
   targetV.set(x,y,z).project(cam);
   return [600+600*targetV.x,375-375*targetV.y];
  }
  function sparks(x,z){
   const [a,b]=project(x,.68,z);burst(a,b,16,104);
  }
  const power=key=>!!globalThis.catPower?.(key);
  const aura=power('sparkle');
  let magnet=0,meowAt=-20;
  let quick=power('dash'),glide=power('glide'),senses=power('nose'),dolphin=power('dolphin');
  let loveAtEntry=progress.pals?.cats[progress.style].love;
  const trail=free&&!reduce&&typeof carnival!=='undefined'?carnival.trail(progress):0;
  const colorways=[null,[0xff82ab,0xffd1f4,0xffffff,0xff9ca6],[0xff526e,0xff7fba,0xffffff,0xf78494],[0xffad19,0xffe144,0xa279ee,0x12c8c6]];
  const dustGeo=trail?makePetalTrail(T,trail):(quick||aura)?new T.OctahedronGeometry(1,0):sphere;
  const dust=Array.from({length:trail?32:aura?26:quick?19:12},(_,i)=>{
    const tint=trail?colorways[trail][i%4]:aura?[0xff8cad,0xffec73,0x9deaff,0xffffff][i%4]:quick?[0xffcc46,0xff9af3,0xfffbec][i%3]:0xfff6cd;
    const dot=mesh(dustGeo,tint,0,0,0,.075,.075,.075,true);dot.visible=false;
    if(trail)dot.rotation.x=-.73;
    return dot;
  });
  let puff=0,dustAt=0;
  function traces(now,dt,land){
    if(reduce)return;
    if(land||pace>.6&&pos.y<.1&&now>=dustAt){
      dustAt=now+(dashTime>0 ? .02:aura?.047:.084);
      for(let k=0;k<(land?9:2);k++){
        const bit=dust[puff++%dust.length],a=land?k*.698:Math.PI+yaw+(k===0?-.38:.38);
        bit.position.set(pos.x+.57*Math.sin(a),.1,pos.z+.57*Math.cos(a));
        bit.userData={x:Math.sin(a),z:Math.cos(a),time:0,size:trail?(land||dashTime>0?.34:.27):aura?.19:land||dashTime>0?.16:.092};
        bit.visible=true;
      }
    }
    for(const bit of dust)if(bit.visible){
      const f=bit.userData;f.time+=dt;
      bit.position.x+=dt*f.x*1.55;bit.position.z+=dt*f.z*1.55;bit.position.y+=dt*(aura?1.57:.55);
      if(trail)bit.rotation.z=trail===2?.33*Math.sin(now*4+f.x):f.time*4*f.x;
      bit.scale.setScalar(f.size*Math.max(0,1-f.time*(trail?1.45:2.8)));bit.visible=f.time<(trail?.69:.36);
    }
  }
  const targets=[],groups=[],rings=[],pickups=[],collected=new Set(progress.stars||[]);
  const delivery=newDelivery(index);
  let ball,ballShadow,ballSpin=0,bvx=0,bvz=0,ballY=0,ballDY=0;
  let buddy,buddyShade,steps=2,paths=[],phase=0,elapsed=0,bridgeState='',pilot=false;
  const stars=[],pads=[[-4.95,-2.1],[0,-2.1],[4.95,-2.1],[0,2.7]];
  function leaf(x,z,r){
   const g=new T.Group();g.position.set(x,0,z);world.add(g);
   mesh(cylinder,0x399268,0,.105,0,r,.19,r,false,g);
   const disc=mesh(new T.CylinderGeometry(r,r,.09,42,1,false,.24,Math.PI*2-.48),0x56c88e,0,.222,0,1,1,1,false,g);
   for(let i=-2;i<=2;i++){
    const ray=mesh(sphere,0x96e983,0,.272,0,.034,.015,r*.36,true,disc);
    const a=i*1.18;ray.position.set(-Math.sin(a)*r*.45,.053,-Math.cos(a)*r*.45);ray.rotation.y=a;
   }
   return g;
  }
  // 跳起碰到泡泡，小鱼短暂跟游。没有题目、计分或次数限制。
  const friends=[];
  let lastFishCue=-20,hasMetFish=false;
  if(free){
    const midtones=[0xff9052,0xff719c,0x70bfee];
    for(const [i,[x,z]] of [[0,-2.92],[-25.8,2.75],[19.5,2.92]].entries()){
      const fish=new T.Group();world.add(fish);
      mesh(sphere,midtones[i],0,0,0,.44,.37,.51,false,fish);
      mesh(sphere,0xfff4c5,0,-.13,.095,.4,.259,.399,false,fish);
      for(const side of [-1,1]){
        mesh(sphere,0x4c2f35,.258*side,.13,.38,.062,.086,.062,true,fish);
        mesh(sphere,0xffb561,.39*side,0,0,.2,.08,.12,false,fish);
      }
      const tail=new T.Group();fish.add(tail);tail.position.z=-.39;
      for(const side of [-1,1])mesh(sphere,midtones[i],0,.12*side,-.19,.09,.14,.28,false,tail).rotation.x=side*.55;
      const bubble=new T.Group();world.add(bubble);bubble.position.set(x,0,z);
      const shell=new T.Mesh(sphere,new T.MeshBasicMaterial({color:0x96eeff,transparent:true,opacity:.26,depthWrite:false}));
      shell.scale.setScalar(.93);bubble.add(shell);
      const rim=mesh(new T.TorusGeometry(.92,.037,8,42),0xfff5ff,0,0,0,1,1,1,true,bubble);
      rim.rotation.x=-.73;
      mesh(sphere,0xffffff,-.44,.765,.13,.2,.08,.09,true,bubble).rotation.z=.5;
      mesh(sphere,0xffeaff,-.695,.5,.34,.078,.078,.078,true,bubble);
      const shadow3=shadow(.51);shadow3.position.set(x,.027,z);
      friends.push({x,z,fish,bubble,tail,shadow3,until:0});
    }
    const starShape=new T.Shape();
    for(let i=0;i<10;i++){
     const a=i*Math.PI/5,r=i%2 ? .235 : .41;
     starShape[i?'lineTo':'moveTo'](Math.sin(a)*r,Math.cos(a)*r);
    }
    starShape.closePath();
    const geom=new T.ExtrudeGeometry(starShape,{depth:.065,bevelSegments:2,bevelThickness:.05,bevelSize:.04});
    starsAt.forEach(([x,z],k)=>{
     const o=mesh(geom,0xffbb13,x,.85,z);
     o.rotation.x=-.45;o.visible=!collected.has(k);
     stars.push(o);
     mesh(sphere,0xfff9a8,-.06,.115,.127,.075,.055,.024,true,o);
    });
    routes.forEach(([x,z,name],k)=>{
     rings.push(ring(x,z,1.12,0xffed94));
     targets.push(label(x,1.6,z,name,'poi'));
    });
    ball=mesh(sphere,0xf96e87,roaming.ballX,.5,roaming.ballZ,.49);
    for(let i=-2;i<=2;i++){
     const strand=mesh(new T.TorusGeometry(Math.sqrt(1-i*i*.11),.056,7,32),0xffbbba,0,i*.32,0,1,1,1,false,ball);strand.rotation.x=Math.PI/2;
    }
    ballShadow=shadow(.51);
    for(let k=0;k<5;k++){
     const g=mesh(geom,0xffdb54,0,0,0,.32,.32,.32,true);
     g.visible=false;pickups.push(g);
    }
  }else if(bridge){
   buddy=makeKitten3D(progress.style==='milk'?'ginger':'milk','bow');world.add(buddy.root);
   buddy.root.position.set(4.5,0,2.5);buddyShade=shadow(.85);
   for(const [i,[x,z,col,s]] of [[-5.6,.9,0xde858c,'−'],[5.6,.9,0x48bea1,'＋'],[-1.8,1.15,0xff9826,'爪'],[1.8,1.15,0x4cabec,'爪']].entries()){
    mesh(cylinder,col,x,.09,z,1.13,.16,1.13);
    rings.push(ring(x,z,1.1,0xfff8be));rings.at(-1).position.y=.2;
    const tag=label(x,.25,z,s,'tile t'+i);
    if(i>1)tag.innerHTML=icon('paw');
    targets.push(tag);
   }
   for(let i=0;i<6;i++){
    const g=leaf(0,-2.97,1.07);
    for(const x of [-.49,0,.49])gold(g,x,.5,0,.22).visible=false;
    paths.push(g);
   }
  }else{
   pads.forEach(([x,z],i)=>{
    const g=i===3?new T.Group():leaf(x,z,1.74);
    if(i===3){g.position.set(x,0,z);world.add(g);mesh(cylinder,0xf7ab45,0,.08,0,1.55,.18,1.55,false,g);mesh(cylinder,0xffe9a0,0,.185,0,1.4,.05,1.4,false,g)}
    const orbs=[],n=i===3?delivery.total:6;
    for(let j=0;j<n;j++){
     const cols=i===3&&n>6?4:3;
     orbs.push(gold(g,(j%cols-(cols-1)/2)*.59,.54,(Math.floor(j/cols)-(n/cols-1)/2)*.53,.266));
    }
    groups.push(orbs);
    rings.push(ring(x,z,i===3?1.56:1.78,0xfffdb8));
    targets.push(label(x,.3,z-(i===3?-2.3:2.24),'','number-tag'));
   });
  }
  const lanterns=night&&globalThis.makeGlowIsland?.(world,pos,project);
  const wildlife=free&&globalThis.makeWorldLife?.(world,pos,sparks,mesh,sphere,cylinder,label);
  function refresh(){
    if(free){
     $('is-score').textContent='★ '+collected.size+' / '+starsAt.length;return;
    }
    if(bridge){
     paths.forEach((g,i)=>{
      g.visible=i<steps;g.position.x=(i-(steps-1)/2)*2.36;
      g.children.slice(-3).forEach(o=>o.visible=i<phase&&i<4);
     });
     $('is-score').textContent=steps+' 片荷叶';return;
    }
    jewel.visible=delivery.carry;
    groups.forEach((group,k)=>{
      const n=k===3?stock(delivery):delivery.counts[k];
      group.forEach((o,i)=>o.visible=i<n);
      targets[k].textContent=k===3?'还剩 '+n+' 颗':String(n);
      targets[k].classList.toggle('enough',k!==3&&n===delivery.target);
    });
    $('is-score').textContent=delivery.carry?'叼着 1 颗':'已送 '+(delivery.total-stock(delivery))+' 颗';
  }
  function endScene(){
    if(!alive)return;
    alive=false;cancelAnimationFrame(frame);release?.();
    if(free){
      scene.classList.remove('mv-playing');
      roaming.x=pos.x;roaming.z=pos.z;roaming.ballX=ball.position.x;roaming.ballZ=ball.position.z;
    }
    clearStage(world,renderer);
    globalThis.finishIsland=null;islandEnter=null;
  }
  const title=free?catName()+'  Lv.'+petLevel():['每片荷叶放 2 颗金珠','把 12 颗金珠平均分给 3 片荷叶','12 颗金珠，每片 3 颗，要几片？'][index];
  swap('island',(free?button('menu',icon('home-door')+'首页','white island-menu')+button('atlas','地图','white island-atlas')+(progress.grade===2?button('book','手册','go bk-shortcut','aria-label="探险手册"'):''):back('map','回荷花湾'))+
    (free?
     button('style',catName()+' <small>Lv.'+petLevel()+'</small><span id="pal-meter"></span><span id="is-score"></span>','is-heading pal-hud','data-pal-badge aria-label="伙伴手账"')+
     button('park','游乐场','white cloud-link'):
     '<div class="is-heading"><b>'+title+'</b><span id="is-score"></span></div>')+
    '<div id="poi-tags"></div><div id="stick" role="group" aria-label="移动摇杆"><i></i></div>'+
    '<div id="is-hint" role="status"></div>'+
    '<button id="hop" class="jump-action">跳跃</button><button id="dash" class="dash-action">冲刺</button>'+
    button('portal','','go portal','id="portal" hidden')+
    (free?'<button id="call-team" hidden>喵喵</button><span id="way-left" class="way"></span><span id="way-right" class="way"></span>':'')+
    (free&&typeof moveHud==='function'?moveHud():''));
  globalThis.finishIsland=endScene;islandIndex=index;mounted=true;
  scene.prepend(renderer.domElement);
  labels.forEach(l=>$('poi-tags').append(l.el));
  const hint=$('is-hint'),enter=$('portal');
  const moves=free&&typeof islandMoves==='function'?islandMoves({world,mesh,sphere,pos,project,sparks,night}):null;
  let close=-1,air=0,dashTime=0,cooldown=0,pace=0,joy=0,yaw=0,t=0,last=0,spot=-1,first=true,wonAt=0;
  let double=false,fromY=0;
  let mapCue=false;
  let standing=0,special='',specialAt=0;
  const input={x:0,z:0};
  function setHint(msg){if(hint.textContent!==msg)hint.textContent=msg}
  refresh();
  setHint(free?(moves?'拖摇杆跑动，按「'+catMoves[progress.style].name+'」放绝招':'拖摇杆跑动，去找星星吧'):bridge?'踩 ＋ 或 − 铺桥，再踩橙色脚印':'靠近金珠叼起来，送到荷叶上');
  function hop(){
    const multi=moves?.active?.id==='snow'||moves?.active?.tag==='kite';
    if(wonAt||air>0&&((!multi&&(!glide||double))||air>.54))return;
    double=air>0;fromY=double?Math.min(1.62,pos.y):0;
    if(double)sparks(pos.x,pos.z);
    if(glide||multi)$('hop').textContent=double&&!multi?'跳跃':'再跳';
    air=.61;sound.play('hop');
  }
  function dash(){
    if(cooldown>0||wonAt)return;
    const skill=moves?.active;
    dashTime=skill?.tag==='train' ? .32 : .23;
    cooldown=(skill?.id==='night'||skill?.tag==='wave') ? .34 : quick ? .52 : 1.05;
    $('dash').classList.add('tired');sound.play('rush');
  }
  release=bindIslandControls(input,hop,dash);
  if(free&&$('call-team')){
    const call=$('call-team');
    call.hidden=!power('call');
    call.onclick=()=>{
      if(!power('call')||t-meowAt<8)return;
      meowAt=t;magnet=1.43;joy=.85;
      sound.play('meow');sparks(pos.x,pos.z);talk('sing');
      if(!reduce){
        const [left,top]=project(pos.x,.12,pos.z);
        const ripple=document.createElement('i');
        ripple.className='team-wave';ripple.style.left=left+'px';ripple.style.top=top+'px';
        ripple.addEventListener('animationend',()=>ripple.remove(),{once:true});
        scene.append(ripple);
      }
    };
  }
  islandEnter=()=>{
    if(!free||close<0||moves?.active)return;
    const dest=routes[close][3];
    returnToIsland=true;
    if(['map','festival'].includes(dest)&&progress.grade!==2){
     returnToIsland=false;note('切换到二年级，就能去这里探险啦');return;
    }
    act(dest);
  };
  function swim(dt){
    let nearby=false;
    for(const [i,f] of friends.entries()){
      const {fish,bubble,tail,x,z,shadow3}=f;
      const d=Math.hypot(pos.x-x,pos.z-z);
      if(!f.until&&d<1.13&&(pos.y>.53||dolphin)){
        special="surprised";specialAt=t;
        f.until=t+(dolphin?24:12);joy=1;lastFishCue=t;
        globalThis.petEvent?.('bubble',{id:i});
        sound.play('bloom');sparks(x,z);
        if(!hasMetFish){hasMetFish=true;talk('follow')}
      }
      if(f.until&&t>f.until){
        f.until=0;
        if(Math.abs(pos.x-fish.position.x)<8)sparks(fish.position.x,fish.position.z);
      }
      const h=1.52+.11*Math.cos(2.7*t+i);
      const chasing=f.until>0;
      bubble.visible=shadow3.visible=!chasing;
      tail.rotation.y=Math.sin(9*t+i)*.53;
      if(!chasing){
        fish.position.set(x,h,z);bubble.position.y=h;
        fish.rotation.y=.73*Math.sin(2.45*t+i);fish.rotation.x=-.54;
        if(d<2.05){
          nearby=true;
          if(!hasMetFish&&t>5&&t-lastFishCue>15){lastFishCue=t;talk('bubble')}
        }
      }else{
        const a=pos.x-1.53*Math.sin(yaw)+.65*Math.cos(2.4*t+i*2),
              b=pos.z-1.53*Math.cos(yaw)+.65*Math.sin(2.4*t+i*2);
        const dx=a-fish.position.x,dz=b-fish.position.z,k=1-Math.exp(-dt*5);
        fish.position.x+=dx*k;fish.position.z+=dz*k;
        fish.position.y+=(1.1+.32*Math.sin(4*t)+pos.y*.65-fish.position.y)*k;
        const theta=Math.hypot(dx,dz)<.38?0:Math.atan2(dx,dz);
        const turn=theta-fish.rotation.y;
        fish.rotation.y+=Math.atan2(Math.sin(turn),Math.cos(turn))*k;
        fish.rotation.x=-.3+.19*Math.cos(4*t);
      }
    }
    return nearby;
  }
  // 绝招期间让出右侧的动作键区域，越过桥头后仍能自由移动镜头。
  let framing=0,focus=0;
  function freePlay(dt,land){
    const casting=moves?.active;
    if(casting)focus=casting.origin+.87;
    const target=casting?1:0;
    if(framing!==target){
      framing+=clamp3(target-framing,-dt*2.3,dt*2.3);
      if(reduce)framing=target;
      cam.zoom=1-framing*.235;
      cam.updateProjectionMatrix();
    }
    const cx=clamp3(pos.x,-23.5,23.5),cz=Math.max(-3.2,pos.z*.52-1.75);
    camera(cx+clamp3(focus-cx,-5.7,5.7)*framing,cz+(-1.24-cz)*framing);
    magnet=Math.max(0,magnet-dt);
    const escort=wildlife?.(t,dt,magnet>0||moves?.active?.tag==='train',moves?.active);
    moves?.step(dt,land,dashTime>0,escort);
    const currentLove=progress.pals?.cats[progress.style].love;
    if(loveAtEntry!==currentLove){
      loveAtEntry=currentLove;quick=power('dash');glide=power('glide');
      senses=power('nose');dolphin=power('dolphin');
    }
    if(t>10&&!mapCue&&!night&&progress.pals?.known.length===1&&!progress.pals.mapCue&&standing>1){
      mapCue=progress.pals.mapCue=true;talk('tapMap');save();
    }
    const call=$('call-team');
    if(call){
      const can=power('call');
      if(call.hidden===can)call.hidden=!can;
      const rem=Math.ceil(8+meowAt-t),name=rem>0?rem+'秒':'喵喵';
      if(call.textContent!==name){call.textContent=name;call.disabled=rem>0}
    }
    const b=ball.position,x=b.x-pos.x,z=b.z-pos.z,d=Math.hypot(x,z);
    if(d<1.28&&pos.y<.87&&ballSpin<=0){
      const f=dashTime>0?15:8;bvx=f*(d?x/d:1);bvz=f*(d?z/d:0);ballDY=f*.47;ballSpin=.32;sound.play('drop',3);
      if(first){first=false;globalThis.petEvent?.('ball');if(t>5)talk('playCat')}
    }
    ballSpin-=dt;
    const oldX=b.x,oldZ=b.z;travel3(b,bvx*dt,bvz*dt,true);
    if(oldX===b.x)bvx*=-.73;if(oldZ===b.z)bvz*=-.73;
    ball.rotation.z-=bvx*dt*2;ball.rotation.x+=bvz*dt*2;
    bvx*=Math.exp(-1.6*dt);bvz*=Math.exp(-1.6*dt);
    ballDY-=17*dt;ballY+=ballDY*dt;
    if(ballY<0){ballY=0;ballDY=Math.abs(ballDY)>.6?-ballDY*.55:0}
    b.y=ballY+.5;ballShadow.position.set(b.x,.018,b.z);
    stars.forEach((s,i)=>{
     if(!s.visible)return;
     s.rotation.y=t*1.9+i;s.position.y=.8+.16*Math.sin(t*3+i);
     if(magnet&&Math.hypot(s.position.x-pos.x,s.position.z-pos.z)<6.55){
       s.position.x+=(pos.x-s.position.x)*Math.min(1,dt*7);
       s.position.z+=(pos.z-s.position.z)*Math.min(1,dt*7);
     }
     if(Math.hypot(s.position.x-pos.x,s.position.z-pos.z)<(senses?2.48:1.15)){
      s.visible=false;joy=.8;sparks(s.position.x,s.position.z);sound.play('bloom');
      collected.add(i);progress.stars=[...collected];save();refresh();globalThis.petEvent?.('star');
      if(collected.size===stars.length)talk('allStars');
     }
    });
    if(collected.size===stars.length)pickups.forEach((o,k)=>{
     o.visible=true;const a=t*1.5+k*1.257;
     o.position.set(pos.x+Math.cos(a)*1.24,(dashTime>0?1.25:.36)+.21*Math.cos(a*2),pos.z+Math.sin(a)*1.24);o.rotation.z=t;
    });
    const near=moves?.active?-1:routes.findIndex(([x,z])=>Math.hypot(pos.x-x,pos.z-z)<1.83);
    if(close!==near){
      close=near;enter.hidden=near<0;hint.hidden=near>=0;
      if(near>=0){enter.textContent='进入'+routes[near][2]+'  ›';sound.play('tap')}
    }
    const nightTip=lanterns?lanterns(t,dt):'';
    const bubble=swim(dt);
    if(moves?.active){
      const run=moves.active;
      setHint(run.duo?styles[progress.pals.helper]+'和我一起！'+run.duo[3]:
        run.id==='silver'?'对准金色的圈，跳起来！':run.id==='night'?'移动摇杆瞄准，再按冲刺':run.id==='snow'?'空中还能再跳！':'跟着发光的圆圈跑');
    }
    else if(bubble)setHint('跳起来，碰一碰彩泡！');
    else if(nightTip)setHint(nightTip);
    else if(t>6)setHint(pos.x< -14?'沿着发光的圆圈找荷花湾':pos.x>14?'走到钓鱼招牌旁，进入副本':Math.abs(pos.x)>7?'沿木桥跑向下一个小岛':'到发光圈里探险，撞一撞毛线球');
    const left=pos.x<-15?'':pos.x>8?'◀ 回家':'◀ 荷花湾';
    const right=pos.x>15?'':pos.x< -8?'回家 ▶':'钓鱼副本 ▶';
    if($('way-left').textContent!==left)$('way-left').textContent=left;
    if($('way-right').textContent!==right)$('way-right').textContent=right;
  }
  function deliver(){
    const near=pads.findIndex(([x,z],k)=>Math.hypot(pos.x-x,pos.z-z)<(k===3?1.63:1.83));
    if(near===spot||pos.y>.34||wonAt)return;
    spot=near;if(near===-1)return;
    const answer=visit3(delivery,near);
    if(!answer)return;
    refresh();sparks(...pads[near]);sound.play('drop',near+2);
    if(answer==='clear'){
      joy=1.4;wonAt=t+1.1;setHint('每片一样多啦！');sound.play('bloom');
    }else if(answer==='take'){
      if(first){first=false;talk('carried')}
      setHint('叼住啦，送到一片荷叶上');
    }else if(answer==='uneven'){
      setHint('去放多了的荷叶上，再叼一颗');talk('movePearl');
    }else if(answer==='full'){
      talk('returnPearl');setHint('这片满啦，换一片吧');
    }else{setHint('再叼一颗金珠吧');joy=.45}
  }
  function cooperate(dt){
    const b=buddy.root.position;
    const near=[[-5.6,.9],[5.6,.9],[-1.8,1.15]].findIndex(([x,z])=>Math.hypot(x-pos.x,z-pos.z)<1.2);
    if(!bridgeState&&near!==spot&&pos.y<.2){
      spot=near;
      if(near===0||near===1){
        steps=clamp3(steps+(near===1?1:-1),1,6);
        phase=0;refresh();sparks(near?5.6:-5.6,.9);sound.play('drop',steps);
        setHint('走出再踩一次，或去踩橙色脚印');
      }
      if(near===2){pilot=true;setHint('踩住脚印，等伙伴过来');talk('peer');sound.play('bloom')}
    }
    if(!bridgeState&&Math.hypot(pos.x+1.8,pos.z-1.15)>1.3)pilot=false;
    const tx=pilot?1.8:4.5,tz=pilot?1.15:2.8,dx=tx-b.x,dz=tz-b.z,l=Math.hypot(dx,dz);
    if(l>.03){
      const k=Math.min(1,dt*2.6/l);
      b.x+=dx*k;b.z+=dz*k;buddy.root.rotation.y=Math.atan2(dx,dz);
    }else buddy.root.rotation.y=-.2;
    buddy.update(t+.35,l>.03?1:0,0,false,wonAt ? .95 : 0);
    buddyShade.position.set(b.x,.025,b.z);
    if(pilot&&l<.05&&!bridgeState&&pos.y<.1){bridgeState='fill';elapsed=0;sound.play('bloom')}
    targets[2].classList.toggle('step-on',pilot);targets[3].classList.toggle('step-on',pilot&&l<.05);
    if(!bridgeState||wonAt)return;
    elapsed+=dt;
    if(elapsed<.53)return;
    elapsed=0;
    if(phase<Math.min(steps,4)){
      phase++;refresh();sparks(paths[phase-1].position.x,-2.97);sound.play('drop',phase);
      setHint('装上 '+(phase*3)+' 颗金珠');return;
    }
    if(steps===4){wonAt=t+1;joy=1.4;setHint('两只小猫合力搭好桥啦！');sound.play('win');return}
    setHint(steps<4?'还剩 '+(12-phase*3)+' 颗，去踩加号':'有空荷叶，去踩减号');
    talk(steps<4?'threeMore':'threeLess');sound.play('hint');bridgeState='';pilot=false;
  }
  function draw(now){
    if(!alive)return;
    const dt=last?Math.min(.05,(now-last)/1000):.016;last=now;
    if(document.hidden||(typeof systemActive!=='undefined'&&!systemActive)){frame=requestAnimationFrame(draw);return}
    const landing=air>0&&air<=dt;
    t+=dt;joy=Math.max(0,joy-dt);air=Math.max(0,air-dt);dashTime=Math.max(0,dashTime-dt);
    if(cooldown>0){cooldown-=dt;if(cooldown<=0)$('dash').classList.remove('tired')}
    const dx=input.x+(input.right?1:0)-(input.left?1:0),dz=input.z+(input.down?1:0)-(input.up?1:0),mag=Math.hypot(dx,dz);
    const moving=mag>.11||dashTime>0;
    if(mag>.11)yaw=Math.atan2(dx,dz);
    if(!wonAt&&!bridgeState){
      const speed=moves?.active?.tag==='kite'?11.6:moves?.active?.id==='ginger'?10.3:6.6;
      const stride=dt*(dashTime>0?13:speed*Math.min(1,mag));
      if(moving)travel3(pos,Math.sin(yaw)*stride,Math.cos(yaw)*stride,free);
    }else yaw=0;
    pace+=((moving&&!wonAt&&!bridgeState?1:0)-pace)*Math.min(1,dt*15);
    const turn=yaw-cat.root.rotation.y;
    cat.root.rotation.y+=Math.atan2(Math.sin(turn),Math.cos(turn))*Math.min(1,dt*18);
    const leap=4*(air/.61)*(1-air/.61);
    pos.y=leap*1.35+fromY*air/.61;
    if(landing)$('hop').textContent='跳跃';
    traces(t,dt,landing);
    shade.position.set(pos.x,.033,pos.z);
    if(free)freePlay(dt,landing);else if(bridge)cooperate(dt);else deliver();
    standing=moving||delivery.carry||air>0||bridgeState||joy>0?0:standing+dt;
    if(!standing&&special!=='surprised')special='';
    if(standing>4&&!special){
      const actions=typeof catKinds==='undefined'?['wave','groom','stretch','sniff','surprised']:catKinds[progress.style].rest;
      special=actions[Math.floor(t/4)%actions.length];specialAt=t;
    }
    if(special&&t-specialAt>(typeof lengths3==='undefined'?3:Math.min(5.5,lengths3[special]||3))){standing=0;special=''}
    if(standing>2&&free)yaw=0;
    const cue=moves?.pose;
    cat.update(t,pace,leap,delivery.carry,Math.min(1,joy*2),{action:cue?.action||special||'idle',age:cue?.age??t-specialAt,
      lookX:free?clamp3((ball.position.x-pos.x)*.33,-1,1):Math.sin(t*1.65)*.53,lookY:.18});
    if(wonAt&&credited===undefined)credited=globalThis.creditLotus?.(index);
    if(wonAt&&t>=wonAt){round={i:index};win(credited);return}
    if(!reduce)breeze(t);
    rings.forEach((o,k)=>{
     const highlight=free?close===k:bridge?k===2&&pilot:delivery.carry?k<3:k===3&&stock(delivery)>0;
     const pulse=highlight&&!reduce?1.04+.043*Math.sin(t*5):1;
     o.scale.setScalar(pulse);
     o.visible=free?!moves?.active:bridge||highlight;
    });
    labels.forEach(({x,y,z,el})=>{
      const [a,b]=project(x,y,z),off=free&&(a<80||a>1120||b<113||targets[close]===el);
      el.hidden=off;
      if(!off&&(!el.style.transform||free))el.style.transform='translate('+Math.round(a)+'px,'+Math.round(b)+'px) translate(-50%,-50%)';
    });
    renderer.render(world,cam);
    frame=requestAnimationFrame(draw);
  }
  draw(performance.now());
  if(night){sound.scene('night');guide('moonlit',!roaming.sawLights);roaming.sawLights=true}
  else guide(free?'world':'carry'+index,!free||!roaming.visited);
  if(free)roaming.visited=true;
  if(tryMove&&moves){
    moves.start();
    if(!moves.active)note('等绝招键亮起来就能再玩啦！');
  }
  return true;
 }catch(e){
  console.warn('3D scene unavailable',e.message);
  if(mounted)globalThis.finishIsland?.();
  else if(world&&engine3d)clearStage(world,engine3d);
  return false;
 }
}
