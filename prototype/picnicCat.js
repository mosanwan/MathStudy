// 首页的小猫。短按打招呼，抚摸会蹭手，拖到远处再松手会扑向蝴蝶。
function picnicGesture(distance,travel){
 if(distance>149)return 'pounce';
 if(travel>46)return 'rub';
 return 'hello';
}
function picnicSky(T,night){
 const data=new Uint8Array(4*96),bottom=night?[135,117,185]:[255,249,207],top=night?[27,36,91]:[68,187,243];
 for(let n=0;n<96;n++){
   const f=Math.max(0,(n-60)/35);
   data.set([...bottom.map((c,i)=>Math.round(c+(top[i]-c)*f)),255],4*n);
 }
 const tex=new T.DataTexture(data,1,96,T.RGBAFormat);
 tex.colorSpace=T.SRGBColorSpace;tex.magFilter=T.LinearFilter;tex.needsUpdate=true;
 return tex;
}
function picnicButterfly(T,world,night,camera){
 const root=new T.Group(),orb=new T.SphereGeometry(1,12,8);
 world.add(root);
 const dot=(parent,c,x,y,z,w,h,d,tilt=0)=>{
   const piece=new T.Mesh(orb,new T.MeshBasicMaterial({color:c}));
   piece.position.set(x,y,z);piece.rotation.z=tilt;piece.scale.set(w,h,d);parent.add(piece);return piece;
 };
 const wings=[-1,1].map(sign=>{
   const wing=new T.Group();root.add(wing);
   dot(wing,0x874038,.114*sign,.062,0,.113,.169,.025,-.67*sign);
   dot(wing,night?0xffd05e:0xff8d3a,.114*sign,.062,.014,.099,.152,.023,-.67*sign);
   dot(wing,0xfff5b3,.131*sign,.126,.037,.043,.052,.011,-.67*sign);
   dot(wing,0x9e5444,.096*sign,-.081,0,.086,.095,.022,-.35*sign);
   dot(wing,night?0xff899c:0xffcd30,.096*sign,-.081,.011,.074,.079,.023,-.35*sign);
   dot(root,0x6f3832,.04*sign,.127,.021,.009,.075,.009,-.55*sign);
   return wing;
 });
 dot(root,0x6f3832,0,-.022,.029,.036,.136,.035);
 // 正交相机向下看。让蝴蝶停在固定的世界深度，屏幕坐标随手指。
 const slope=Math.tan(-camera.rotation.x),stretch=Math.hypot(1,slope);
 return (t,x,y,moving)=>{
   const z=4.32;
   root.position.set((x-600)/100,.95+(375-y)*stretch/100+z*slope,z);
   root.rotation.set(-.39,.21*Math.sin(4*t),.42*Math.cos(t*3));
   wings[0].rotation.y=.61+.51*Math.sin((moving?28:17)*t);
   wings[1].rotation.y=-wings[0].rotation.y;
 };
}
function createPicnic(night){
 const T=THREE,world=new T.Scene(),camera=new T.OrthographicCamera(-6,6,3.75,-3.75,.1,80);
 let renderer,cat,view,art,fly,pad,frame,down=null,alive=true;
 const close=()=>{
   if(!alive)return;
   alive=false;cancelAnimationFrame(frame);
   if(pad)pad.onpointerdown=pad.onpointermove=pad.onpointerup=pad.onpointercancel=pad.onlostpointercapture=pad.onclick=null;
   world.background?.dispose?.();if(renderer)clearStage(world,renderer);
   if(globalThis.finishIsland===close)globalThis.finishIsland=null;
 };
 try{
   renderer=gameRenderer();view=renderer.domElement;
   camera.position.set(0,6.3,16);camera.lookAt(0,.95,0);camera.updateMatrixWorld();
   world.background=picnicSky(T,night);
   const sun=new T.DirectionalLight(night?0xffe7cf:0xfff6e2,night?1.45:1.94);
   sun.position.set(-4,7,6);
   world.add(sun,new T.HemisphereLight(night?0xbccaff:0xfffdf1,night?0xffafc6:0xffdcd3,night?1.71:2.17));
   art=makePicnic(world,night,reduce);fly=picnicButterfly(T,world,night,camera);
   cat=makeKitten3D(progress.style,progress.hat,globalThis.equippedOutfit?.()||'');
   cat.root.scale.setScalar(1.57);world.add(cat.root);
 }catch(error){
   close();console.warn('野餐场景暂不可用',error.message);return null;
 }
 const shadow=new T.Mesh(new T.CircleGeometry(1,32).rotateX(-Math.PI/2),
   new T.MeshBasicMaterial({color:0x5c2733,transparent:true,opacity:.23,depthWrite:false}));
 world.add(shadow);shadow.scale.set(1.17,1,.82);
 const idle=catKinds[progress.style].rest;
 let t=0,last=0,pose='wave',began=0,warmth=0,next=5.8,index=0,strokes=0,lean=0,tx=375,ty=324;
 const available=()=>alive&&!document.hidden&&systemActive&&sheet.hidden;
 const clamp=(v,low,high)=>Math.max(low,Math.min(high,v));
 function aim(e){
   const r=scene.getBoundingClientRect(),x=clamp((e.clientX-r.left)*1200/r.width,95,725),y=clamp((e.clientY-r.top)*750/r.height,150,492);
   if(down)down.travel+=Math.hypot(x-tx,y-ty);
   tx=x;ty=y;
 }
 function respond(action){
   if(!available()||warmth>.79)return;
   if(action==='hello')action=['hello','wave','beg','cheer'][strokes++%4];
   pose=action;began=t;warmth=1;next=t+5.4;
   sound.play(action==='rub'?'purr':action==='pounce'?'hop':'meow');
   globalThis.petEvent?.(action==='pounce'?'play':'stroke');
   if(!reduce)burst(action==='pounce'?tx:437,action==='pounce'?ty:241,11,82);
 }
 function bind(){
   pad=$('wc-cat');
   pad.onpointerdown=e=>{
     if(down||!available())return;
     pad.setPointerCapture(e.pointerId);aim(e);
     down={id:e.pointerId,x:tx,y:ty,travel:0};
     pose='idle';began=t;
   };
   pad.onpointermove=e=>{if(e.pointerId===down?.id&&available())aim(e)};
   pad.onpointerup=e=>{
     if(e.pointerId!==down?.id)return;
     aim(e);const gesture=picnicGesture(Math.hypot(tx-down.x,ty-down.y),down.travel);
     down=null;respond(gesture);
   };
   pad.onlostpointercapture=pad.onpointercancel=e=>{if(e.pointerId===down?.id)down=null};
   pad.onclick=e=>{if(!e.detail)respond('hello')};
 }
 function frameAt(ms){
   if(!alive)return;
   const dt=last?clamp((ms-last)/1000,0,.056):.016;last=ms;
   if(!available()){down=null;frame=requestAnimationFrame(frameAt);return}
   try{
     if(renderer.getContext().isContextLost())throw Error('WebGL context lost');
     draw(dt);
   }catch(error){
     console.warn('切换至平面首页',error.message);
     close();home(true);return;
   }
   frame=requestAnimationFrame(frameAt);
 }
 function draw(dt){
   t+=dt;warmth=Math.max(0,warmth-.67*dt);
   if(!down&&t>=next){
     pose=idle[index++%idle.length];began=t;next=t+(pose==='nap'?7.5:5.9);
   }
   const age=t-began,tracking=down||warmth>0,playing=pose==='pounce'&&warmth>0;
   const clock=reduce?0:t;
   const approach=Math.pow(.5-.5*Math.cos(clock*.78),6);
   const x=clamp((tx-375)/253,-1,1),y=clamp((307-ty)/166,-1,1);
   const focus=tracking?x:Math.sin(clock*1.37)*.23+.69*approach,look=tracking?y:.02*Math.sin(clock)+.27*approach;
   const leap=playing&&!reduce?Math.sin(Math.PI*clamp(age/1.29,0,1)):0;
   lean+=(focus-lean)*(1-Math.exp(-dt*6));
   const cx=-2.25+lean*.19+leap*x*.85;
   cat.root.position.set(cx,.025,1.32);
   cat.root.rotation.y=.083+lean*.35;
   shadow.position.set(cx,.036,1.39);
   shadow.material.opacity=.23-.095*leap;
   const action=reduce?'idle':down&&down.travel>46?'hunt':pose;
   cat.update(clock,0,0,false,warmth*.8,{action,age:down?Math.min(age,1.21):age,lookX:focus,lookY:look,greeting:began===0});
   const bx=618+Math.sin(clock*1.83)*35-119*approach,by=327+Math.sin(clock*2.15)*31-88*approach;
   const f=down?1:playing?Math.min(1,warmth*1.82):0;
   fly(clock,bx+(tx-bx)*f,by+(ty-by-19)*f,!!down);
   art.update(clock,reduce?0:dt,reduce?0:warmth);
   renderer.render(world,camera);
 }
 return {mount(){
   globalThis.finishIsland=close;
   scene.querySelector('.wc-view').prepend(view);
   bind();frameAt(performance.now());
 }};
}
