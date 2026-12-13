// 小猫轮流带铃铛。AI 走木桥和玩家走同一套地形，快跑、跳跃都能脱身。
const bellRange=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
function bellGuide(a,b){
 const side=x=>x<=-14.5?-1:x>=14.5?1:Math.abs(x)<=7.5?0:2;
 const dir=Math.sign(b.x-a.x),zone=side(a.x);
 if(zone===side(b.x)&&(zone!==2||a.x*b.x>0))return b;
 if(zone===2){
   const reach=a.x*dir>0?15.35:6.72;
   return {x:Math.sign(a.x)*reach,z:0};
 }
 if(Math.abs(a.z)>1.36){
   return {x:zone?zone*15.05:dir*6.95,z:0};
 }
 return {x:a.x+dir*4,z:0};
}
function bellStart(sign=1){
 return {p:{x:0,z:.74,y:0},q:{x:4.5*sign,z:0,y:0},sign,phase:'seek',age:0,elapsed:0,grabbedAt:0,
   gate:0,jumped:false,hits:0,guard:0,stumble:0,boost:0,cool:0,air:0,leaped:false,fromY:0,
   winding:0,lunge:0,run:0,go:false,route:0,delay:0,
   laps:[[6,0],[16,0],[21,3.7],[26,2.85],[25.6,-2.2],[19.7,-1.9],[19,2.76]],
   gates:[[22.6,-.2],[-1.8,2.56],[-21.4,-1.2]].map(([x,z])=>({x:x*sign,z})),
   moving:0,yaw:0,qYaw:0,pace:0};
}
function bellJump(d,boosted=false){
 if(d.phase==='won'||d.stumble>0||d.air>0&&(!boosted||d.leaped||d.air>.49))return false;
 d.leaped=d.air>0;d.fromY=d.air?d.p.y:0;d.air=.57;d.go=true;return true;
}
function bellDash(d,quick=false){
 if(d.phase==='won'||d.stumble>0||d.cool>0)return false;
 d.cool=quick?.74:1.12;d.boost=.235;d.go=true;return true;
}
function bellStep(d,dx,dz,dt){
 const p=d.p,q=d.q,events=[];
 d.age+=dt;
 if(d.phase==='won')return events;
 const mag=Math.hypot(dx,dz);
 if(mag>.1){d.yaw=Math.atan2(dx,dz);d.go=true}
 if(!d.go)return events;
 d.elapsed+=dt;
 const wasWinding=d.winding>0;
 for(const key of ['guard','stumble','boost','cool','delay','air','lunge','winding'])d[key]=Math.max(0,d[key]-dt);
 p.y=1.44*4*(d.air/.57)*(1-d.air/.57)+d.fromY*d.air/.57;
 const speed=d.stumble?0:d.boost>0?13.5:mag>.1?Math.min(1,mag)*6.6:0;
 d.moving=speed>0?1:0;
 travel3(p,Math.sin(d.yaw)*speed*dt,Math.cos(d.yaw)*speed*dt,true);
 const move=(target,v)=>{
   const goal=bellGuide(q,target),dist=bellRange(q,goal);
   d.qYaw=Math.atan2(goal.x-q.x,goal.z-q.z);
   const delta=Math.min(dist,dt*v);
   travel3(q,Math.sin(d.qYaw)*delta,Math.cos(d.qYaw)*delta,true);
   d.pace=Math.min(1,v/5);
 };
 const near=bellRange(p,q);
 d.pace=0;
 if(d.phase==='seek'){
    const [u,v]=d.laps[d.route],mark={x:u*d.sign,z:v};
    if(near<1.58){
      d.phase='run';d.grabbedAt=d.elapsed;d.guard=3.1;d.delay=1.45;
      events.push('grab');
    }else if(d.elapsed>17){
      // 新手走反也能遇到伙伴。
      d.delay=0;move(p,5.9);
    }else if(d.delay<=0&&near<9.8){
      move(mark,d.elapsed<4?5.24:3.78);
      if(bellRange(q,mark)<.44){
        d.route++;if(d.route===d.laps.length)d.route=2;
        if(d.route>2)d.delay=.82;
      }
    }else d.qYaw=Math.atan2(p.x-q.x,p.z-q.z);
    return events;
 }
 d.run+=dt;
 if(!d.delay){
   if(near<3.95&&!d.guard&&!d.lunge&&!d.winding){
     d.winding=.65;d.guard=2;events.push('warn');
   }
   if(wasWinding&&!d.winding){
     d.lunge=.33;d.escaped=false;d.qYaw=Math.atan2(p.x-q.x,p.z-q.z);
   }
   if(d.lunge>0){
     travel3(q,Math.sin(d.qYaw)*9.7*dt,Math.cos(d.qYaw)*9.7*dt,true);d.pace=1;
     q.y=.46*Math.sin(Math.PI*d.lunge/.33);
     if(bellRange(q,p)<1.15&&!d.escaped){
        if(p.y>.69||d.boost>0){d.escaped=true;events.push('escape')}
        else {
        d.hits++;d.guard=3.15;d.stumble=.24;d.lunge=0;d.delay=1.1;q.y=0;events.push('bump');
        }
     }
   }else{
     q.y=0;
     if(!d.winding&&near>1.32)move(p,near>9?7.95:near<1.6?2.75:5.76);
   }
 }
 if(bellRange(p,d.gates[d.gate])<1.64){
    if(p.y>.37)d.jumped=true;
    d.gate++;events.push('ring');
    if(d.gate===3){
      d.phase='won';d.stars=1+Number(!d.hits)+Number(d.jumped);
      d.moving=d.pace=0;p.y=q.y=0;d.age=0;d.yaw=d.qYaw=0;events.push('won');
    }
 }
 return events;
}
function recordBells(p,d){
 if(d.phase!=='won'||d.recorded)return 0;
 d.recorded=true;
 const old=p.bells||{},best=old.best||0;
 p.bells={best:Math.max(best,d.stars),runs:Math.min(9999,(old.runs||0)+1),
   fast:Math.min(old.fast||Infinity,Math.round(10*d.elapsed)/10)};
 return p.bells.best-best;
}
function openBells(){
 if(typeof THREE==='undefined')return false;
 let frame,release,live=true;
 try{
   const T=THREE,world=new T.Scene(),renderer=gameRenderer();
   const view=renderer.domElement;
   world.background=new T.Color(0x77dded);
   const sun=new T.DirectionalLight(0xfff7dc,1.94);sun.position.set(-3,7,6);
   world.add(sun,new T.HemisphereLight(0xfff9eb,0xffd9f1,2.17));
   const camera=new T.OrthographicCamera(-9.5,9.5,5.9375,-5.9375,.1,80);
   const breeze=makeTrails3D(world),runs=progress.bells?.runs||0;
   const d=bellStart(runs%2?-1:1),input={x:0,z:0},state=progress.pals;
   const ids=state.known.filter(id=>id!==progress.style),partner=ids.length?ids[runs%ids.length]:'milk';
   const skin=state.cats[partner];
   const player=makeKitten3D(progress.style,progress.hat,equippedOutfit());
   const friend=makeKitten3D(partner,skin.hat,skin.wear==='none'?'':skin.wear);
   world.add(player.root,friend.root);
   const mesh=(g,c,x,y,z,group=world,lit=false)=>{
      const m=new T.Mesh(g,lit?new T.MeshLambertMaterial({color:c}):new T.MeshBasicMaterial({color:c}));
      m.position.set(x,y,z);group.add(m);return m;
   };
   function shadow(){
     const o=mesh(new T.CircleGeometry(1,24),0x606245,0,.03,0);o.rotation.x=-Math.PI/2;
     o.material.transparent=true;o.material.opacity=.28;return o;
   }
   const shade=shadow(),other=shadow();
   const bell=new T.Group();world.add(bell);
   const marble=new T.SphereGeometry(1,16,12);
   mesh(marble,0xffb129,0,.12,0,bell,true).scale.set(.41,.38,.4);
   mesh(new T.CylinderGeometry(.355,.5,.25,24),0xffb114,0,-.093,0,bell,true);
   mesh(new T.TorusGeometry(.49,.055,7,24),0xffde53,0,-.21,0,bell).rotation.x=Math.PI/2;
   mesh(marble,0x8a4828,0,-.25,0,bell).scale.setScalar(.157);
   mesh(new T.TorusGeometry(.12,.05,7,18),0xa96a27,0,.51,0,bell);
   for(const side of [-1,1]){
     mesh(marble,0xff546b,side*.21,.45,0,bell,true).scale.set(.208,.132,.084);
   }
   mesh(marble,0xfffeea,-.175,.24,.332,bell).scale.set(.068,.09,.04);
   const arch=new T.Group();world.add(arch);
   [0xf05e75,0xffb13e,0xfffa9f,0x8ada6f,0x32d7ba].forEach((c,i)=>{
     mesh(new T.TorusGeometry(1.86-i*.095,.065,7,40,Math.PI),c,0,.11,0,arch);
   });
   const glow=mesh(new T.TorusGeometry(1.58,.105,7,42),0xfff09c,0,.14,0,arch);
   glow.rotation.x=-Math.PI/2;
   for(const s of [-1,1]){
     for(let i=-1;i<2;i++)mesh(marble,i?0xffeeee:0xffffff,s*(1.61+i*.22),i?.22:.32,.03,arch,true).scale.set(.31,.34,.31);
   }
   const alert=mesh(new T.TorusGeometry(1,.081,7,32),0xff655a,0,.1,0);alert.rotation.x=-Math.PI/2;
   const quick=catPower('dash'),glide=catPower('glide');
   const hud=back('park','回游乐场')+
   '<div class="bell-title"><b id="bell-title"></b><span id="bell-rings"></span></div>'+
   '<div id="bell-way"><i></i><b></b></div><div id="bell-warn" hidden>!</div>'+
   '<div id="bell-keys"><div id="stick" aria-label="移动摇杆"><i></i></div><button id="hop">跳跃</button><button id="dash">冲刺</button><p id="bell-tip"></p></div>'+
   '<div id="bell-finale" hidden></div>';
   swap('bells',hud);scene.prepend(view);
   const stepTip=text=>{if($('bell-tip').textContent!==text)$('bell-tip').textContent=text};
   $('bell-title').textContent='追上'+styles[partner]+'，拿铃铛';
   $('bell-rings').textContent='♬';
   stepTip('推摇杆，撞到戴铃铛的小猫');
   let last=0,hintUntil=0,spoken=false;
   const modify=(c,btn)=>{if(c)sound.play(btn)};
   release=bindIslandControls(input,()=>modify(bellJump(d,glide),'hop'),()=>modify(bellDash(d,quick),'rush'));
   globalThis.finishIsland=()=>{live=false;cancelAnimationFrame(frame);release?.();clearStage(world,renderer);globalThis.finishIsland=null};
   const target=new T.Vector3();
   const coords=(p,y)=>{
     target.set(p.x,p.y+y,p.z).project(camera);
     return [600+600*target.x,375-375*target.y];
   };
   function handle(event){
     const [x,y]=coords(d.p,1);
     switch(event){
       case 'grab':
         $('bell-title').textContent='送铃铛 · 穿过 3 个彩圈';
         $('bell-rings').textContent='0 / 3';
         sound.play('bloom');guide('tagRun');burst(x,y,22,143);break;
       case 'escape':
         stepTip('嘿嘿，躲开啦！');hintUntil=d.age+.96;
         sound.play('drop',3);burst(x,y,9,80);break;
       case 'bump':
         stepTip('被拍到啦！快冲刺躲开');hintUntil=d.age+1.8;
         sound.play('escape');if(d.hits===1)talk('tagHit');break;
       case 'ring':
         sound.play('drop',d.gate+2);burst(x,y,25,167);
         $('bell-rings').textContent=d.gate+' / 3';break;
       case 'won':{
         const old=progress.bells?.fast,earned=recordBells(progress,d);
         petEvent('bells',{stars:d.stars});save();release?.();release=null;
         $('bell-keys').hidden=true;$('bell-way').hidden=true;
         $('bell-title').textContent='平安送到！';
         $('bell-rings').textContent='★'.repeat(d.stars)+'☆'.repeat(3-d.stars);
         const best=progress.bells.fast;
         $('bell-finale').innerHTML='<p>送到 ✓　'+(d.jumped?'跳进圈 ✓':'试试跳进圈')+'　'+(!d.hits?'没被碰到 ✓':'被碰 '+d.hits+' 次')+'</p>'+
           '<b>'+d.elapsed.toFixed(1)+' 秒 · '+(!old||best<old?'新纪录！':'最快 '+best+' 秒')+(earned?'　爪印 +'+earned:'')+'</b>'+
           '<div>'+button('park','回乐园')+button('bells','再追一次','go')+'</div>';
         $('bell-finale').hidden=false;talk('tagFinish');sound.play('win');
         burst(600,306,38,247);break;
       }
     }
   }
   function position(cat,s,p,yaw,pace,action,scale){
     cat.root.position.set(p.x,p.y,p.z);cat.root.scale.setScalar(scale);
     const v=yaw-cat.root.rotation.y;
     cat.root.rotation.y+=Math.atan2(Math.sin(v),Math.cos(v))*.38;
     s.position.set(p.x,.047,p.z);s.scale.set(.81-p.y*.12,.54-p.y*.07,1);
     cat.update(d.age,pace,Math.min(1,p.y*.83),false,0,{action,age:d.phase==='won'?d.age:d.stumble?.15:0,lookX:0,lookY:.15});
   }
   function draw(now){
     if(!live)return;
     const dt=last?Math.min(.055,Math.max(0,(now-last)*.001)):.016;last=now;
     if(!document.hidden&&(typeof systemActive==='undefined'||systemActive)){
       const events=bellStep(d,input.x+Number(!!input.right)-Number(!!input.left),input.z+Number(!!input.down)-Number(!!input.up),dt);
       const win=d.phase==='won',seek=d.phase==='seek',p=d.p,q=d.q;
       const x=clamp3(p.x,-22.9,22.9),z=p.z*.44-1.65;
       camera.position.set(x,19,z+17.2);camera.lookAt(x,0,z);camera.updateMatrixWorld();
       if(win){
         q.x+=(p.x+2.13-q.x)*Math.min(1,dt*4.2);q.z+=(p.z-q.z)*Math.min(1,dt*4.2);
       }
       for(const event of events)handle(event);
       position(player,shade,p,d.yaw,d.moving,win?'cheer':d.stumble?'hurt':'idle',1.08);
       position(friend,other,q,d.qYaw,d.pace,win?'hello':d.winding?'hunt':'idle',.99);
       const owner=seek?q:p;
       bell.position.set(owner.x,owner.y+2.33+.1*Math.cos(d.age*6),owner.z);
       bell.rotation.z=.28*Math.sin(d.age*7);
       arch.visible=!seek&&!win;
       if(!win){
         const goal=seek?q:d.gates[d.gate],aim=bellGuide(p,goal);
         const [gx,gy]=coords({...aim,y:0},.54),[px,py]=coords(p,.5);
         const a=Math.atan2(gy-py,gx-px),arrow=$('bell-way');
         arrow.style.left=clamp3(px+154*Math.cos(a),130,1070)+'px';
         arrow.style.top=clamp3(py+133*Math.sin(a),138,576)+'px';
         arrow.firstElementChild.style.transform='rotate('+a+'rad)';
         arrow.hidden=bellRange(goal,p)<2.1;
         if(arch.visible){
           arch.position.set(goal.x,0,goal.z);
           glow.scale.setScalar(1+.061*Math.sin(d.age*5));
           if(!spoken&&d.run>4.6&&!d.jumped){spoken=true;talk('tagHop')}
           if(hintUntil<d.age)stepTip(d.winding>.31?'小心，彩圈在缩小！':d.winding?'现在跳！':!d.jumped?'跳进彩圈，多一颗星！':'冲刺躲开，跑向下一个彩圈');
         }
         $('dash').classList.toggle('tired',d.cool>0);
       }
       $('bell-warn').hidden=!d.winding||win;alert.visible=!!d.winding&&!win;
       if(alert.visible){
         alert.position.set(q.x,.075,q.z);alert.scale.setScalar(.9+d.winding*2.8);
         const [a,b]=coords(q,2.4);$('bell-warn').style.cssText='left:'+a+'px;top:'+b+'px';
       }
       if(!reduce)breeze(d.age);
       renderer.render(world,camera);
     }
     frame=requestAnimationFrame(draw);
   }
   draw(performance.now());guide('tagSeek');return true;
 }catch(error){
   console.warn('铃铛追逐不可用',error.message);if(mode==='bells')globalThis.finishIsland?.();return false;
 }
}
