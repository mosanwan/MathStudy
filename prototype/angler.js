// 站上脚印再扑鱼。横向经过、冲刺或在空地跳起都不会交卷。
const anglerSpots=[-5.38,0,5.38];
const anglerLine=2.26,anglerRadius=1.43;
function anglerSpot(x,z,wrong){
 return anglerSpots.findIndex((u,i)=>!wrong.includes(i)&&Math.hypot(x-u,z-anglerLine)<=anglerRadius);
}
function anglerMove(pos,dx,dz){
 pos.x=Math.max(-6.58,Math.min(6.58,pos.x+dx));
 pos.z=Math.max(1.62,Math.min(4.41,pos.z+dz));
}
// 浮漂一局一次。只记录被排除的干扰项，重进场景也不能重新抽选。
function anglerFloat(r,random=Math.random){
 if(r.floatHint||r.wrong.length)return false;
 const q=r.qs[r.index],other=[0,1,2].filter(i=>q.options[i]!==q.answer);
 r.floatHint={index:r.index,skip:other[random()<.5?0:1]};
 return true;
}

// 灯塔湾，岸景与栈桥合批，鱼尾、网兜和水花独立驱动。
function makeAnglerLake(world,quiet){
 const T=THREE,pi=Math.PI,tau=pi*2,sin=Math.sin,cos=Math.cos;
 const sphere=new T.SphereGeometry(1,14,9),small=new T.SphereGeometry(1,8,5);
 const cylinder=new T.CylinderGeometry(1,1,1,18),box=new T.BoxGeometry();
 const ring=new T.TorusGeometry(1,.043,6,48).rotateX(-pi/2);
 const disk=new T.CircleGeometry(1,32).rotateX(-pi/2);
 const pad=new T.CircleGeometry(1,18,.18,tau-.36).rotateX(-pi/2);
 const colors=new T.Color(),pose=new T.Object3D();
 const lit=new T.MeshLambertMaterial(),flat=new T.MeshBasicMaterial();
 const cream=0xfff4cf,bark=0xa96142,rope=0xffda8d,red=0xf47563;
 let seed=8341;
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 function group(parent,x=0,y=0,z=0){
   const out=new T.Group();parent.add(out);out.position.set(x,y,z);return out;
 }
 function mesh(parent,geo,mat,x=0,y=0,z=0){
   const o=new T.Mesh(geo,mat);o.position.set(x,y,z);parent.add(o);return o;
 }
 const basic=color=>new T.MeshBasicMaterial({color});
 const batches=new Map();
 function stamp(shape,c,x,y,z,w,h,d,rx=0,ry=0,rz=0){
   pose.position.set(x,y,z);pose.scale.set(w,h,d);pose.rotation.set(rx,ry,rz,'YXZ');pose.updateMatrix();
   if(!batches.has(shape))batches.set(shape,[]);
   batches.get(shape).push([pose.matrix.clone(),c]);
 }
 function flush(parent){
   for(const [shape,entries] of batches){
     const inst=new T.InstancedMesh(shape,shape===disk||shape===ring?flat:lit,entries.length);
     entries.forEach(([m,c],k)=>{inst.setMatrixAt(k,m);inst.setColorAt(k,colors.set(c))});
     parent.add(inst);
   }
   batches.clear();
 }
 const ball=(...args)=>stamp(sphere,...args);
 const bud=(...args)=>stamp(small,...args);
 const plank=(...args)=>stamp(box,...args);
 const post=(c,x,y,z,r,h)=>stamp(cylinder,c,x,y,z,r,h,r);
 const mark=(c,x,y,z,w,d,a=0)=>stamp(disk,c,x,y,z,w,1,d,0,a);
 // 远岸的浅绿湖水过渡到深蓝色，使用顶点渐变，不需要贴图。
 const lake=new T.PlaneGeometry(28,24,1,16).rotateX(-pi/2);
 const points=lake.attributes.position,tints=[];
 const blue=new T.Color(0x329ece);
 for(let i=0;i<points.count;i++){
   colors.set(0x89edd6).lerp(blue,Math.max(0,Math.min(1,(points.getZ(i)+7)/14)));
   tints.push(colors.r,colors.g,colors.b);
 }
 lake.setAttribute('color',new T.Float32BufferAttribute(tints,3));
 mesh(world,lake,new T.MeshBasicMaterial({vertexColors:true}),0,-.23,0);
 for(const side of [-1,1]){
   const x=side*7.83;
   mark(0x70cbbb,x,-.207,-6.84,3.67,2.56);
   ball(0xd6a079,x,-.19,-6.89,3.37,.77,2.12);
   ball(side<0?0xb9df85:0x9bdb90,x,.1,-6.87,3.42,.69,2.09);
   for(let j=0;j<6;j++){
     const u=x-2.35+j*.96;
     ball(j%2?0x6fbe80:0x53ae7c,u,.65,-6.63,.76,.73+random()*.45,.73);
     ball(j%2?0xaadd78:0x83d77a,u+.13,.56,-6.09,.55,.61,.6);
     for(const s of [-1,0,1])bud(s?cream:0xffad96,u+s*.17,.86+.08*s,-5.62,.09,.1,.095);
   }
   for(let j=0;j<2;j++){
     const u=x+side*(1.23+j*1.26);
     post(bark,u,1.44,-5.93,.155,2);
     ball(j?0xffbdc7:0xf397ae,u,2.31,-5.95,1.05,.92,.96);
     ball(0xffc1c7,u-.26,2.72,-5.72,.77,.71,.68);
     ball(0xffafc7,u+.59,2.53,-5.89,.72,.65,.81);
   }
 }
 // 红白小灯塔与左侧的花棚。
 const cone=new T.CylinderGeometry(.72,1,1,16);
 for(let i=0;i<3;i++){
   const r=.75-i*.091;
   stamp(cone,i===1?red:cream,6.91,.793+.345*i,-5.64,r,.39,r);
 }
 post(bark,6.91,1.698,-5.64,.64,.156);
 post(0xffd572,6.91,1.993,-5.64,.411,.51);
 for(const d of [-1,1])post(bark,6.91+.32*d,1.99,-5.39,.042,.56);
 stamp(new T.ConeGeometry(1,1,16),red,6.91,2.398,-5.64,.729,.54,.729);
 ball(rope,6.91,2.707,-5.64,.123,.16,.123);
 for(let i=0;i<7;i++){
   const u=-8.84+i*.525,c=i%2?cream:0xf1818d;
   plank(c,u,1.91,-6.06,.525,.13,1.74,.34);
   ball(c,u,1.555,-5.25,.26,.246,.144);
 }
 for(const x of [-8.67,-5.98])post(bark,x,.99,-5.42,.094,1.7);
 plank(0xffb672,-7.23,.84,-5.45,3.09,.61,.72);
 for(const [x,z,s] of [[-8.5,-2.42,.73],[-7.8,-3.25,.43],[-8.19,.39,.55],[8.36,-1.68,.71],
   [7.65,-2.1,.42],[8.52,.66,.48],[-3.25,-5.15,.44],[3.47,-4.92,.63],[-2.75,6.97,.59],[3.15,7.5,.53]]){
   mark(0x319ba7,x,-.191,z+.082,s*1.06,s*.95);
   stamp(pad,0x71d17c,x,-.135,z,s,1,s*.89,0,-.65);
   if(s>.48)for(let j=0;j<10;j++){
     const a=j*tau/10,b=j%2;
     bud(b?0xffd7dd:0xff8cab,x+s*.33*sin(a),.014+b*.098,z+s*.33*cos(a),s*.223,s*.13,s*.42,b?-.89:-.43,a);
   }
 }
 // 横向大栈桥，脚印标记的中心和实际扑鱼的判定范围一致。
 plank(0xa35e49,0,-.185,3.14,15.27,.33,4.27);
 for(let i=-9;i<=9;i++){
   const x=i*.80;
   plank([0xf6b875,0xffcf8b,0xffc580][(i+9)%3],x,-.085,3.14,.784,.17,4.24);
   mark(0xe39764,x-.22,.012,1.73+random()*2.8,.023,.39);
   mark(0xffdb91,x+.19,.012,1.61+random()*2.76,.022,.281);
   for(const z of [1.22,5.066])mark(0xb57451,x,.008,z,.056,.056);
 }
 for(const x of anglerSpots){
   mark(0xc98257,x,.014,anglerLine,1.50,1.50);
   mark(0xffdfa3,x,.019,anglerLine,1.44,1.44);
   mark(0xf5b774,x,.027,anglerLine+.166,.419,.343);
   for(const i of [-1.5,-.5,.5,1.5])mark(0xf5b774,x+i*.275,.027,anglerLine-.47+Math.abs(i)*.136,.119,.144);
 }
 const arc=new T.TorusGeometry(.54,.155,9,12,pi/2).rotateX(-pi/2);
 for(const sign of [-1,1]){
   const x=sign*7.29;
   for(const z of [1.17,3.18,5.03]){
     post(bark,x,.16,z,.174,1.25);
     post(rope,x,.52,z,.194,.143);
     post(0xed9961,x,.79,z,.212,.112);
   }
   for(const z of [2.14,4.08])for(const d of [-1,1])
     plank(0xffdb93,x,.386,z+d*.489,.103,.097,1.02,-d*.226);
   // 救生圈与系缆。
   const x1=sign*8.19,z=3.1;
   mark(0x308da5,x1,-.208,z,.78,.772);
   for(let j=0;j<4;j++){
     stamp(arc,j%2?red:cream,x1,-.102,z,1,1,1,0,j*pi/2);
   }
 }
 flush(world);
 // 彩色浮标随着涟漪上下轻晃。
 const floats=[];
 for(const x of [-2.696,2.696]){
   const buoy=group(world,x,0,-.94);
   ball(cream,0,.014,0,.239,.25,.238);
   post(red,0,.128,0,.236,.134);
   post(bark,0,.44,0,.033,.58);
   ball(red,0,.742,0,.082,.078,.082);
   stamp(ring,0xb0f4ee,0,-.173,0,.41,.33,.41);
   flush(buoy);floats.push(buoy);
 }
 const glints=[];
 for(let i=0;i<146;i++){
   const x=random()*19-9.5,z=random()*15.7-7.85;
   if(Math.abs(x)<7.55&&z>1&&z<5.28)continue;
   glints.push([x,z,random()*tau,.11+.36*random()]);
 }
 const shimmer=new T.InstancedMesh(disk,flat,glints.length);
 glints.forEach((_,i)=>shimmer.setColorAt(i,colors.set(i%3?0x91e8e4:0xcdfaf0)));
 world.add(shimmer);
 shimmer.frustumCulled=false;shimmer.instanceMatrix.setUsage(T.DynamicDrawUsage);
 const stations=anglerSpots.map((x,i)=>{
   const type=[[0xff8956,0xe75a52],[0x52cae5,0x398ecf],[0xffbd44,0xee754f]][i];
   const glow=mesh(world,ring,basic(cream),x,.052,anglerLine);
   glow.scale.set(anglerRadius,1.5,anglerRadius);
   const empty=group(world,x,.036,anglerLine);
   mark(0xd99360,0,0,0,1.44,1.44);
   for(const d of [-1,1])plank(0xb76a4e,0,.012,0,.91,.015,.114,0,d*.785);
   flush(empty);
   const wake=mesh(world,ring,basic(0xd2fff7),x,-.172,-.94);
   const shade=mesh(world,disk,basic(0x48b8c2),x,-.188,-.94);
   shade.scale.set(1.14,1,.77);
   const fish=group(world),tail=group(fish,.692,0,0);
   // 鱼腹、圆鳍和高光沿着鱼身一起转动。
   for(const d of [-1,1])ball(type[1],.35,.177*d,0,.46,.199,.13,0,0,.51*d);
   flush(tail);
   ball(type[1],.066,.493,0,.42,.217,.13,0,0,.18);
   ball(type[0],-.021,0,0,.893,.633,.49);
   ball(0xffedca,-.13,-.213,.077,.761,.436,.441);
   ball(type[0],-.093,.081,.123,.82,.52,.424);
   ball(type[1],.339,-.104,.51,.278,.15,.088,0,0,-.29);
   ball(0x5e3841,-.489,.116,.519,.118,.151,.064);
   ball(0xfffdf3,-.514,.181,.574,.044,.052,.019);
   ball(0xff9c9d,-.444,-.102,.535,.15,.075,.023);
   ball(0x984450,-.755,-.028,.416,.072,.051,.032);
   for(const d of [-1,0,1])bud(0xffebaa,.24+.152*d,.197+.085*cos(d*2),.533-.046*d,.054,.051,.03);
   flush(fish);
   if(i===0)fish.scale.x=-1;
   return {fish,tail,glow,empty,wake,shade,x};
 });
 // 小抄网是独立的三维网圈、网面与伸缩手柄，落网时由猫爪向水面展开。
 const net=group(world),rod=mesh(world,cylinder,new T.MeshLambertMaterial({color:0xb86341}));
 stamp(ring,0xffad46,0,-.064,0,1.005,1.75,1.005);
 stamp(ring,0xffed87,0,0,0,1,1.55,1);
 stamp(ring,0xa2e6ed,0,-.241,0,.64,.55,.64);
 stamp(ring,0xa2e6ed,0,-.451,0,.33,.55,.33);
 flush(net);
 const web=new T.ConeGeometry(1,.67,14,4,true);
 const bag=mesh(net,web,new T.MeshBasicMaterial({color:0xe1faff,transparent:true,opacity:.84,wireframe:true}),0,-.334,0);
 bag.rotation.x=pi;
 const grip=new T.Vector3(),tip=new T.Vector3(),axis=new T.Vector3(),up=new T.Vector3(0,1,0);
 function netAt(cat,x,y,z,size){
   rod.visible=net.visible=size>0;
   if(!size)return;
   net.position.set(x,y,z);net.scale.setScalar(size);
   grip.set(cat.x+.37*Math.sign(x-cat.x),cat.y+.54,cat.z+.061);
   tip.set(x,y,z);
   axis.subVectors(tip,grip);
   const length=axis.length();
   axis.normalize();tip.addScaledVector(axis,-Math.min(size,length*.75));
   rod.position.lerpVectors(grip,tip,.5);rod.scale.set(.062,tip.distanceTo(grip),.062);
   rod.quaternion.setFromUnitVectors(up,axis);
 }
 const splash=new T.InstancedMesh(small,flat,24);
 splash.frustumCulled=false;world.add(splash);
 splash.instanceMatrix.setUsage(T.DynamicDrawUsage);
 const star=new T.Shape();
 for(let i=0;i<10;i++){
   const a=i*pi/5,r=i%2?.52:1;
   star[i?'lineTo':'moveTo'](sin(a)*r,cos(a)*r);
 }
 const stars=new T.InstancedMesh(new T.ExtrudeGeometry(star,{depth:.12,bevelSize:.082,bevelThickness:.078,bevelSegments:1}),lit,5);
 stars.frustumCulled=false;world.add(stars);
 for(let i=0;i<5;i++)stars.setColorAt(i,colors.set(i%2?0xffcf38:0xffeb62));
 function streak(x,z,count,age){
   stars.visible=count>=2&&age>.26;
   if(!stars.visible)return;
   stars.count=Math.min(5,count);
   for(let i=0;i<stars.count;i++){
     const a=(i-(stars.count-1)*.5)*.51,spin=quiet?0:sin(6*age+i);
     const s=.268*(quiet?1:Math.max(0,Math.min(1,(age-.26-.051*i)/.16))+.09*spin);
     pose.position.set(x+1.72*sin(a),1.96+.963*cos(a)+.082*spin,z);
     pose.rotation.set(-.73,spin*.6,-a*.55);pose.scale.setScalar(s);pose.updateMatrix();
     stars.setMatrixAt(i,pose.matrix);
   }
   stars.instanceMatrix.needsUpdate=true;
 }
 function spray(x,z,t,win){
   splash.visible=!quiet&&t>=0&&t<.72;
   if(!splash.visible)return;
   for(let i=0;i<splash.count;i++){
     const a=i*2.4,dist=(1.6+i%5*.37)*t;
     const y=t*(6.1+.77*(i%4))-12.4*t*t;
     const s=y<0?0:.096-.044*t;
     pose.position.set(x+sin(a)*dist,y,z+cos(a)*dist);
     pose.rotation.set(a,t*7,i);pose.scale.set(s*.8,s*1.63,s*.84);pose.updateMatrix();
     splash.setMatrixAt(i,pose.matrix);
     splash.setColorAt(i,colors.set(win&&i%3===0?0xffdc54:i%2?0x9bfaff:0xfffeef));
   }
   splash.instanceMatrix.needsUpdate=splash.instanceColor.needsUpdate=true;
 }
 function water(t){
   floats.forEach((o,i)=>{o.position.y=.048*sin(t*2.2+i);o.rotation.z=.16*sin(t*1.8+i)});
   glints.forEach(([x,z,a,w],i)=>{
     const p=a+t*1.27;
     pose.position.set(x+.17*cos(p),-.21,z+.042*sin(p));
     pose.rotation.set(0,.07*cos(p),0);pose.scale.set(w*(.64+.32*sin(p)),1,.036+.012*cos(p));
     pose.updateMatrix();shimmer.setMatrixAt(i,pose.matrix);
   });
   shimmer.instanceMatrix.needsUpdate=true;
 }
 water(0);
 return {water,stations,netAt,spray,streak};
}

function anglerHUD(skill){
 const tags=anglerSpots.map((_,i)=>'<span class="ang-answer fish'+i+'" id="ang-fish-'+i+'"></span>').join('');
 const float=skill?button('fish-float','<i></i>浮漂 × 1','white ang-float','id="ang-float" aria-label="用浮漂找出两条候选鱼，每局一次"'):'';
 return `<div id="angler">
   ${back('dock','返回钓鱼码头')}
   <div class="fishing-top"><div></div><b id="ang-progress"></b><span></span></div>
   <h1 id="ang-equation"></h1>
   <div class="catch-layer" id="catch-feedback" role="status" aria-atomic="true"></div>
   <div class="ang-tags">${tags}</div>
   ${float}
   <div id="stick" role="group" aria-label="移动摇杆"><i></i></div>
   <button id="hop" class="jump-action" aria-keyshortcuts="Space">扑鱼</button>
   <button id="dash" class="dash-action" aria-keyshortcuts="Shift">冲刺</button>
   <div id="ang-tip" role="status"></div>
 </div>`;
}

// 一个副本共用同一水面与角色，只在离开场景时释放 GPU 资源。
function openAngler(run){
 if(typeof THREE==='undefined'||typeof gameRenderer!=='function')return null;
 let world,renderer,release,frame,live=true,judgment=null;
 const session={},events=new AbortController();
 function dispose(){
   if(!live)return;
   live=false;if(frame!==undefined)cancelAnimationFrame(frame);release?.();events.abort();
   if(globalThis.finishIsland===dispose)globalThis.finishIsland=null;
   if(anglerStage===session)anglerStage=null;
   if(world&&renderer)clearStage(world,renderer);
 }
 function fallback(){
   if(!live)return;
   const next=judgment?.next;
   dispose();anglerUnavailable=true;
   if(next)next();
   else if(mode==='fish'&&progress.run===run)fishGame();
   if(mode==='fish')note('画面已切换，点带答案的小鱼吧！');
 }
 try{
   const T=THREE,pi=Math.PI,quiet=reduce;
   renderer=gameRenderer();
   world=new T.Scene();world.background=new T.Color(0x89edd6);
   const camera=new T.OrthographicCamera(-9.5,9.5,5.9375,-5.9375,.1,70);
   camera.position.set(0,17,19);camera.lookAt(0,0,0);camera.updateMatrixWorld();
   world.add(new T.HemisphereLight(0xfff8ed,0xcdebfc,2.08));
   const light=new T.DirectionalLight(0xfff6dd,2.1);light.position.set(-5,10,6);world.add(light);
   const lake=makeAnglerLake(world,quiet);
   const kitten=makeKitten3D(progress.style,progress.hat,globalThis.equippedOutfit?.()||'');
   const cat=kitten.root,pos=cat.position;
   cat.scale.setScalar(1.09);pos.set(0,.053,4.11);world.add(cat);
   const shade=new T.Mesh(new T.CircleGeometry(1,28),new T.MeshBasicMaterial({
     color:0x98503c,transparent:true,opacity:.26,depthWrite:false
   }));
   shade.rotation.x=-pi/2;world.add(shade);
   const skill=!!globalThis.catPower?.('float');
   swap('fish',anglerHUD(skill));
   globalThis.finishIsland=dispose;
   const stage=$('angler'),tip=$('ang-tip'),hop=$('hop'),dash=$('dash'),buoy=$('ang-float');
   const tags=anglerSpots.map((_,i)=>$('ang-fish-'+i));
   const counter=scene.querySelector('.fishing-top div');
   const input={x:0,z:0};
   let last=0,t=0,near=-1,cast=null,jump=0,boost=0,cool=0,pace=0,heading=0,travel=pi;
   let q,extra='',until=0,idle=0;
   const active=()=>!document.hidden&&(typeof systemActive==='undefined'||systemActive)&&
     (typeof sheet==='undefined'||sheet.hidden);
   const canAct=()=>live&&mode==='fish'&&active()&&!cast&&!judgment;
   const lerp=(a,b,k)=>a+(b-a)*k;
   const ease=k=>k*k*(3-2*k);
   const arc=u=>4*u*(1-u);
   stage.prepend(renderer.domElement);
   renderer.domElement.addEventListener('webglcontextlost',fallback,{signal:events.signal});

   function message(text,seconds){
     extra=text;until=t+seconds;
   }
   function updateTip(){
     const s=t<until?extra:near>=0?'圈亮了！点「扑鱼」选 '+q.options[near]:
       run.wrong.length?q.hint:'拖摇杆跑到脚印上，亮圈后点「扑鱼」';
     if(s!==tip.textContent)tip.textContent=s;
   }
   function updateFloat(){
     const hint=run.floatHint;
     if(skill){
       buoy.disabled=!!hint||!!run.wrong.length;
       buoy.innerHTML='<i></i>'+(hint?'已用浮漂':'浮漂 × 1');
     }
     tags.forEach((el,i)=>{
       const showing=hint?.index===run.index&&!run.wrong.length;
       el.classList.toggle('candidate',!!showing&&hint.skip!==i);
       el.classList.toggle('outside',!!showing&&hint.skip===i);
     });
   }
   session.float=()=>{
     if(!skill||!canAct()||!anglerFloat(run))return;
     updateFloat();save();sound.play('bloom');
     message('浮漂圈出了两条鱼，哪条才对呢？',3.1);
     globalThis.talk?.('anglerFloat');
   };
   session.question=(question,start)=>{
     mode='fish';q=question;judgment=null;cast=null;
     stage.classList.remove('ang-result','ang-cast');
     $('catch-feedback').innerHTML='';
     counter.innerHTML=hearts(run.lives);
     counter.setAttribute('aria-label','剩余 '+run.lives+' 颗心');
     counter.removeAttribute('data-lost');
     $('ang-progress').textContent=tiers[run.difficulty].name+' · 第 '+(run.index+1)+' / '+run.qs.length+' 题';
     scene.querySelector('.fishing-top span').textContent='连对 '+run.combo+' 题';
     $('ang-equation').textContent=q.text;
     tags.forEach((el,i)=>{
       el.classList.remove('got','miss','ready');
       el.hidden=run.wrong.includes(i);el.textContent=q.options[i];
     });
     near=-1;jump=boost=cool=idle=until=0;heading=0;pace=0;
     dash.classList.remove('tired');hop.classList.remove('armed');
     if(run.wrong.length)message(q.hint,3);
     updateTip();updateFloat();
     globalThis.guide?.('angler'+run.difficulty,start);
     if(!start&&run.wrong.length&&globalThis.explain)globalThis.talk?.(explain({...q,grade:run.grade}));
   };
   session.feedback=(index,right,delay,next)=>{
     judgment={index,right,start:t,delay:delay/1000,next};
     cast=null;stage.classList.remove('ang-cast');stage.classList.add('ang-result');
   };
   function pounce(){
     if(!canAct()||jump>0)return;
     const index=anglerSpot(pos.x,pos.z,run.wrong);
     sound.play('hop');
     if(index<0){
       jump=.49;message('再靠近一点，等圆圈亮了再扑！',1.78);
       globalThis.talk?.('anglerHint');
       return;
     }
     cast={index,x:pos.x,z:pos.z,start:t};
     boost=0;stage.classList.add('ang-cast');
   }
   function rush(){
     if(!canAct()||cool>0)return;
     boost=.2;cool=.88;dash.classList.add('tired');sound.play('rush');
   }
   release=bindIslandControls(input,pounce,rush);
   function runOnPier(dt){
     const dx=input.x+Number(!!input.right)-Number(!!input.left);
     const dz=input.z+Number(!!input.down)-Number(!!input.up);
     const mag=Math.hypot(dx,dz),moving=mag>.12||boost>0;
     if(mag>.12)travel=Math.atan2(dx,dz);
     if(moving){
       heading=travel;idle=0;
       const dist=dt*(boost>0?13.5:6.64*Math.min(1,mag));
       anglerMove(pos,dist*Math.sin(travel),dist*Math.cos(travel));
     }else{
       idle+=dt;if(idle>.78)heading=0;
     }
     pace=lerp(pace,moving?1:0,Math.min(1,dt*14));
     boost=Math.max(0,boost-dt);
     if(cool>0&&(cool-=dt)<=0)dash.classList.remove('tired');
     jump=Math.max(0,jump-dt);
     const leap=arc(jump/.49);
     pos.y=.053+leap*(quiet?.24:1.23);
     const index=anglerSpot(pos.x,pos.z,run.wrong);
     if(index!==near){
       near=index;
       if(near>=0){
         until=0;sound.play('tap');
         if(boost>0)boost=0;
       }
       hop.classList.toggle('armed',near>=0);
       tags.forEach((el,i)=>el.classList.toggle('ready',i===near));
     }
     updateTip();
     const side=pos.x>0?-1:1;
     lake.netAt(pos,pos.x+side*1.23,1.12+pos.y,pos.z-.25,near<0?0:.6);
     kitten.update(t,pace,leap,false,0,{action:!quiet&&idle>3?'sniff':'idle',age:idle-3,lookX:near<0?.25:0,lookY:.25});
   }
   function takeOff(){
     // 按键锁定起跳时亮起的那条鱼，网圈真正落下时才提交答案。
     const {index,x,z,start}=cast,u=Math.min(1,(t-start)/.39),k=ease(u);
     const tx=anglerSpots[index],leap=arc(u);
     heading=pi;pos.set(lerp(x,tx,k),.053+leap*(quiet?.14:1.08),lerp(z,1.17,k));
     lake.netAt(pos,lerp(x+(x>0?-1:1)*1.23,tx,k),lerp(1.17,.52,k)+(quiet?0:1.18*leap),lerp(z-.25,-.94,k),.6+.49*k);
     kitten.update(t,0,leap,false,0);
     if(u>=1)answerFish(index);
   }
   function onLanding(){
     const {index,right,start}=judgment,age=t-start;
     const x=anglerSpots[index],u=Math.min(1,age/.49),k=ease(u),leap=arc(u);
     const retreat=ease(Math.min(1,Math.max(0,(age-.38)/(judgment.delay-.45))));
     pos.set(x,.053+(quiet?0:.71*leap),lerp(1.17,2.4,k)+(right?1.62*retreat:0));
     heading=0;
     const side=x>0?-1:1;
     lake.netAt(pos,x+side*k*1.42,lerp(.52,.78,k)+(quiet?0:.86*leap),
       lerp(-.94,pos.z+.16,k),1.09-.22*k);
     const act=quiet?'idle':right?'wave':'surprised';
     kitten.update(t,0,leap,false,right?1:0,{action:act,age});
   }
   function swim(){
     const now=quiet?0:t;
     lake.streak(pos.x,pos.z,judgment?.right?run.combo:0,judgment?t-judgment.start:0);
     lake.stations.forEach(({fish,tail,glow,empty,wake,shade,x},i)=>{
       const selected=judgment?.index===i,away=run.wrong.includes(i)&&!selected;
       fish.visible=!away;wake.visible=shade.visible=!away&&!selected;
       glow.visible=!away;empty.visible=away;
       if(away)return;
       const armed=near===i&&!judgment,wave=quiet?0:Math.sin(now*3.13+i);
       glow.material.color.set(armed?0x13ae75:0xfff8cb);
       glow.scale.y=armed?3.1:1.4;
       const pulse=armed&&!quiet?.04*Math.sin(t*6):0;
       glow.scale.x=glow.scale.z=anglerRadius+pulse;
       const bob=quiet?0:.078*wave;
       fish.position.set(x+(quiet?0:.122*Math.cos(now*2+i)),.48+bob,-.94);
       fish.rotation.set(-.715,.08*wave,.075*wave);
       tail.rotation.y=quiet?0:.49*Math.sin(now*(selected?19:7.5)+i);
       wake.scale.set(1.19+bob,1,.83+bob);
       if(!selected)return;
       const {start,right}=judgment,age=t-start;
       if(right){
         const u=Math.min(1,age/.49),k=ease(u);
         fish.position.set(x+(x>0?-1:1)*1.42*k,.48+.706*k+(quiet?0:1.51*arc(u))+bob,lerp(-.94,pos.z+.16,k));
         fish.rotation.z+=quiet?0:.24*Math.sin(age*8);
       }else{
         const u=Math.min(1,age/.87);
         fish.visible=age<(quiet?.15:.87);
         if(!quiet){
           fish.position.set(x+(x>0?1:-1)*2.51*u*u+.135*Math.sin(age*26),.48+1.44*arc(u)-1.56*u*u,-.94-1.84*u*u);
           fish.rotation.z=(x>0?-1:1)*(.43*Math.sin(age*13)+.47*u);
         }
       }
     });
     if(judgment){
       const x=anglerSpots[judgment.index],age=t-judgment.start;
       if(!judgment.right&&age>.74)lake.spray(x+(x>0?2:-2),-2.36,age-.74,false);
       else lake.spray(x,-.94,age,judgment.right);
     }else lake.spray(0,0,-1,false);
   }
   function draw(now){
     if(!live)return;
     const dt=last?Math.max(0,Math.min(.05,(now-last)/1000)):.016;
     last=now;
     if(!active()){frame=requestAnimationFrame(draw);return}
     t+=dt;
     if(judgment&&t-judgment.start>=judgment.delay){
       const done=judgment.next;judgment=null;done();
       if(!live)return;
     }
     if(judgment)onLanding();else if(cast)takeOff();else runOnPier(dt);
     if(!live)return;
     const turn=heading-cat.rotation.y;
     cat.rotation.y+=Math.atan2(Math.sin(turn),Math.cos(turn))*Math.min(1,dt*16);
     shade.position.set(pos.x,.062,pos.z);
     shade.scale.set(.92-.17*pos.y,1,.63-.12*pos.y);
     if(!quiet)lake.water(t);
     swim();
     try{renderer.render(world,camera)}
     catch(e){console.warn('钓鱼场景无法绘制',e.message);fallback();return}
     if(live)frame=requestAnimationFrame(draw);
   }
   frame=requestAnimationFrame(draw);
   return session;
 }catch(e){
   console.warn('摇杆钓鱼不可用',e.message);dispose();return null;
 }
}
