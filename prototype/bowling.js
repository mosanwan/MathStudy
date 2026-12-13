// 毛球保龄赛。球道用独立存档，计星只看完整打完三轮的成绩。
function recordBowling(p,s){
 if(s.stage!=='done'||s.paid||![1,2,3].includes(s.stars)||s.down!==s.total||
    !Number.isInteger(s.shots)||s.shots<3)return;
 const old=p.bowling,valid=n=>Number.isSafeInteger(n)&&n>=3;
 const best=[1,2,3].includes(old?.best)?old.best:0;
 const record=valid(old?.low)?old.low:Infinity;
 s.paid=true;
 p.bowling={best:Math.max(s.stars,best),low:Math.min(s.shots,record)};
 return {earned:p.bowling.best-best,record:s.shots<record};
}
function openBowling(){
 let renderer,world,frame,release,active=true;
 function close(){
   if(!active)return;
   active=false;cancelAnimationFrame(frame);release?.();
   if(world&&renderer)clearStage(world,renderer);
   if(globalThis.finishIsland===close)globalThis.finishIsland=null;
 }
 try{
   const T=THREE,R=bowlingRules,s=R.create(),input={x:0,z:0};
   renderer=gameRenderer();world=new T.Scene();world.background=new T.Color(0x87e3e2);
   const camera=new T.OrthographicCamera(-11,11,6.875,-6.875,.1,80);
   camera.position.set(0,18,15.5);camera.lookAt(0,0,0);camera.updateMatrixWorld();
   const sun=new T.DirectionalLight(0xfff4da,1.93);sun.position.set(-4,7,6);
   world.add(sun,new T.HemisphereLight(0xfffaef,0xffd4eb,2.14));
   const art=makeBowlingArt(world),cat=makeKitten3D(progress.style,progress.hat,equippedOutfit());
   world.add(cat.root);cat.root.rotation.y=Math.PI;
   const view=renderer.domElement,pins=[],dots=[];
   const circle=new T.CircleGeometry(1,20).rotateX(-Math.PI/2);
   const dark=new T.MeshBasicMaterial({color:0x6c343b,transparent:true,opacity:.21,depthWrite:false});
   const paint=(g,m)=>{const obj=new T.Mesh(g,m);world.add(obj);return obj};
   const shade=(w,d)=>{
     const a=paint(circle,dark);a.scale.set(w,1,d);return a;
   };
   const catShadow=shade(.79,.57),ballShadow=shade(.55,.49);
   const lane=new T.MeshBasicMaterial({color:0x067f89}),light=new T.MeshBasicMaterial({color:0xff5279});
   for(let i=0;i<21;i++)dots.push(paint(circle,lane));
   const ring=paint(new T.RingGeometry(.64,.74,34).rotateX(-Math.PI/2),light);
   const position=new T.Vector3(),rot=new T.Vector3();
   function pop(x,z,n){
     position.set(x,.9,z).project(camera);
     burst(600+600*position.x,375-375*position.y,n,n>15?157:81);
   }
   function rack(){
     while(pins.length<s.pins.length)pins.push({model:art.spawnPin(pins.length),shadow:shade(.47,.34)});
     pins.forEach(({model,shadow},i)=>model.visible=shadow.visible=i<s.pins.length);
   }
   rack();
   swap('bowling',back('park','回游乐场')+`<header class="bw-title"><b>毛球保龄赛</b><span id="bw-round"></span></header>
   <div class="bw-card"><div id="bw-left"></div>
   <p id="bw-shots"></p></div>
   <div id="bw-prompt" class="bw-card"></div><b id="bw-hit" hidden></b>
   <div id="bw-pad"><div id="stick" aria-label="移动小猫和瞄准"><i></i></div>
   <div id="bw-energy"><i></i></div><button id="hop">踢球</button><button id="dash">复位</button></div>
   <section id="bw-win" hidden></section>`);
   globalThis.finishIsland=close;scene.prepend(view);
   const tip=$('bw-prompt'),tag=$('bw-hit'),hop=$('hop'),bar=$('bw-energy').firstElementChild;
   let last=0,t=0,mood=0,flashUntil=0,kick=0,shotHits=0,lastClear=0,yaw=Math.PI,fails=0;
   const available=()=>active&&!document.hidden&&systemActive&&sheet.hidden;
   const note=msg=>{if(tip.innerHTML!==msg)tip.innerHTML=msg};
   const status=()=>{
     $('bw-round').textContent='第 '+(s.round+1)+' / 3 轮';
     const left=s.pins.filter(p=>!p.fallen).length;
     $('bw-left').innerHTML=s.pins.map((_,k)=>'<i class="'+(k>=left?'fallen':'')+'"></i>').join('');
     $('bw-shots').textContent='还剩 '+left+' 瓶　·　共 '+s.shots+' 球';
   };
   const flash=(msg,sec=1)=>{
     flashUntil=t+sec;tag.hidden=false;tag.textContent=msg;
     tag.classList.toggle('bw-wow',msg.includes('！'));
   };
   const reset=()=>{
     if(!available()||!R.reset(s))return;
     sound.play('back');shotHits=0;kick=0;
   };
   const press=()=>{
     if(available()&&R.press(s))sound.play('tap');
   };
   const end=cancel=>{
     if(s.stage!=='charging')return;
     if(cancel||!available()){R.reset(s);return}
     const dir=R.aim(s);
     if(!R.release(s))return;
     shotHits=0;kick=.42;yaw=Math.atan2(dir.x,dir.z);
     sound.play('rush');status();
   };
   release=bindIslandControls(input,press,reset,end);
   function handle(e){
     switch(e.kind){
       case 'hit':
         shotHits+=e.count;fails=0;mood=1;pop(e.x,e.z,10);
         sound.play('drop',Math.min(6,shotHits+1));
         if(shotHits>1)flash(shotHits+' 连击！',.8);
         break;
       case 'clear':{
         const strike=s.shots-lastClear===1;lastClear=s.shots;
         mood=1;flash(strike?'一球全倒！':'清场啦！',1.24);
         sound.play('bloom');pop(0,-3,28);
         if(s.round<2)talk(strike?'pinStrike':'pinClear');
         break;
       }
       case 'reset':
         if(!shotHits){
           fails++;flash('换个角度吧',1.2);
           if(fails===1)talk('pinMiss');
         }
         break;
       case 'next':rack();sound.play('travel');break;
       case 'done':{
         const score=recordBowling(progress,s);if(!score)break;
         release();release=null;save();petEvent('bowling',{stars:s.stars});
         $('bw-pad').hidden=tip.hidden=tag.hidden=true;
         const win=$('bw-win');win.hidden=false;
         win.innerHTML=`<h2>${'★'.repeat(s.stars)}${'☆'.repeat(3-s.stars)}　${s.total} 瓶全倒！</h2>
          <p>用了 ${s.shots} 球　·　${score.record?'新纪录！':'最佳 '+progress.bowling.low+' 球'}${score.earned?'　爪印 +'+score.earned:''}</p>
          <div>${button('park','回游乐场','white')}${button('bowling','再来一局','go')}</div>`;
         burst(600,285,40,247);sound.play('win');talk('pinFinish');mood=1;
         break;
       }
     }
     status();
   }
   function trajectory(){
     const aiming=s.stage==='ready'||s.stage==='charging';
     if(!aiming){
       ring.visible=false;for(const dot of dots)dot.visible=false;
       return;
     }
     const dir=R.aim(s),held=s.stage==='charging';
     yaw=Math.atan2(dir.x,dir.z);
     ring.material=held?light:lane;ring.visible=true;
     ring.position.set(s.ball.x,.06,s.ball.z);
     ring.scale.setScalar(1+.17*s.charge);
     let stop=false;
     for(let i=0;i<dots.length;i++){
       const dot=dots[i],d=.97+i*.48+(reduce?0:t*1.38%.48);
       const x=s.ball.x+dir.x*d,z=s.ball.z+dir.z*d;
       if(Math.abs(x)>4.38||Math.abs(z)>5.65)stop=true;
       dot.visible=!stop;if(stop)continue;
       dot.position.set(x,.048,z);dot.scale.setScalar(.12-.002*i);
       dot.material=held&&i<1+20*s.charge?light:lane;
       if(s.pins.some(pin=>!pin.fallen&&Math.hypot(pin.x-x,pin.z-z)<.76))stop=true;
     }
   }
   function draw(now){
     if(!active)return;
     const dt=last?Math.max(0,Math.min(.055,(now-last)/1000)):.016;last=now;
     if(!available()){
       if(s.stage==='charging')end(true);
       frame=requestAnimationFrame(draw);return;
     }
     t+=dt;mood=Math.max(0,mood-.98*dt);kick=Math.max(0,kick-dt);
     const {x,z}=s.pos;
     const events=R.step(s,dt,{x:input.x+Number(!!input.right)-Number(!!input.left),z:input.z+Number(!!input.down)-Number(!!input.up)});
     for(const e of events)handle(e);
     const won=s.stage==='done',cheer=won||s.stage==='clear',held=s.stage==='charging';
     if(!won){
       if(t>flashUntil)tag.hidden=true;
       bar.style.transform='scaleX('+s.charge+')';
       const label=held?'松开':'踢球';if(hop.textContent!==label)hop.textContent=label;
       hop.classList.toggle('bw-hold',held);
       note(held?'<b>左右瞄准</b>松开踢球':s.stage==='ready'?'<b>按住踢球</b>推摇杆瞄准':cheer?'<b>好球！</b>太棒了':'<b>滚呀滚</b>看毛球撞瓶子');
     }
     trajectory();
     const b=s.ball;
     art.ball.position.set(b.x,.52,b.z);ballShadow.position.set(b.x,.029,b.z);
     const speed=Math.hypot(b.vx,b.vz);
     if(speed>.008)art.ball.rotateOnWorldAxis(rot.set(b.vz,0,-b.vx).normalize(),speed*dt/.52);
     s.pins.forEach((pin,i)=>{
       const {model,shadow}=pins[i],fall=pin.fall;
       const k=1-Math.max(0,fall-.68)*3.125;
       model.visible=shadow.visible=fall<.999;if(!model.visible)return;
       model.scale.setScalar(k);model.position.set(pin.x,fall*k*.31,pin.z);
       model.rotation.set(fall*Math.PI/2,pin.angle,0,'YXZ');
       shadow.position.set(pin.x,.023,pin.z);shadow.scale.set(k*.47,1,k*.36);
     });
     const pace=Math.min(1,Math.hypot(s.pos.x-x,s.pos.z-z)/Math.max(.001,dt*4));
     const leap=Math.sin(Math.PI*kick/.42),dx=leap*.51*Math.sin(yaw),dz=leap*.51*Math.cos(yaw);
     cat.root.position.set(s.pos.x+dx,leap*.23,s.pos.z+dz);
     const delta=(cheer?0:yaw)-cat.root.rotation.y;
     cat.root.rotation.y+=Math.atan2(Math.sin(delta),Math.cos(delta))*Math.min(1,dt*13);
     cat.root.rotation.x=leap*.29;
     catShadow.position.set(s.pos.x+dx,.031,s.pos.z+dz);
     cat.update(t,pace,leap*.78,false,0,{action:cheer?'cheer':held?'hunt':'idle',age:held?.58+.76*s.charge:t%2.3,lookY:held?-.23:.12});
     art.update(reduce?0:t,reduce?0:dt,reduce?0:mood);renderer.render(world,camera);
     frame=requestAnimationFrame(draw);
   }
   status();draw(performance.now());guide('pinOpen');return true;
 }catch(error){
   console.warn('毛球保龄赛暂时不可用',error.message);close();
   if(mode==='bowling')openPark();return false;
 }
}
