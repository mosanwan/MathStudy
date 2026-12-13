// 移动、碰撞和路线验证不依赖渲染。校园里先认方位，再跟队，最后让玩家自编去程。
const courseWalk=(()=>{
 const labels=['校门','图书馆','教学楼','花园'],dirs=['北','东','南','西'];
 function create(id,i,table=0,rng=Math.random){
   const school=id==='tour',square=school&&i>0;
   const stops=square?[[-3.9,3],[-3.9,-2.55],[3.9,-2.55],[3.9,3]]:
     school?[[0,-3.45],[5.4,0],[0,3.35],[-5.4,0]]:[[-4.72,-.89],[0,-.89],[4.72,-.89]];
   const route=i===1?(rng()<.5?[1,2,3,0]:[3,2,1,0]):i===2?[]:trailCards.mix([0,1,2,3],rng);
   const cards=school?[]:trailCards.pack(id,i,rng,table);
   const [x,z]=school?(square?stops[0]:[0,0]):[0,3.95];
   return {id,i,school,square,stops,route,cards,n:school?4:cards.length,x,z,start:[x,z],last:square?0:-1,
     score:0,bad:0,wrong:-1,done:false,armed:false,lock:0,t:0,y:0,vy:0,yaw:0,joy:0,extra:false,speed:0,
     sprint:0,cool:0,pick:-1,active:-1,got:[],bonus:0};
 }
 const dir=(a,b)=>a[0]===b[0]?(a[1]>b[1]?'北':'南'):(a[0]>b[0]?'西':'东');
 function prompt(s){
   if(!s.school)return s.cards[s.score];
   if(!s.square)return {text:'从操场中心出发，往'+dirs[s.route[s.score]]+'走！',model:'跟着指南针，寻找正确的花环',choices:['图书馆','食堂','校门','花园'],correct:s.route[s.score],tip:'上北下南，左西右东。'};
   const from=s.last,to=s.route[s.score];
   if(s.i===2&&s.score<2)return {text:'从'+labels[from]+'出发，'+(s.score?'再选一站':'选一站参观'),model:'沿小路直走，选一个没去过的地方',choices:labels,tip:'按原路返回，不能斜穿操场。'};
   const d=dir(s.stops[from],s.stops[to]);
   return {text:'从'+labels[from]+'往'+d+'走，'+(s.i===2?'原路返回':'去下一站'),model:s.i===2?'去程　校门 → '+labels[s.route[0]]+' → '+labels[s.route[1]]:'沿小路直走，看看能到哪里',choices:labels,correct:to,tip:'朝'+d+'走，去'+labels[to]+'。'};
 }
 function hit(s,k){
   if(s.done||k===s.last||s.lock>0||!s.armed)return;
   const q=prompt(s),planning=s.school&&s.i===2&&s.score<2;
   const ok=planning?k!==0&&!s.route.includes(k)&&Math.abs(k-s.last)%2===1:q.correct===k;
   if(q.voice&&q.factType&&s.wrong===-1)globalThis.rememberFact?.(q.voice.slice(5),q.factType,ok);
   s.armed=false;s.sprint=0;s.y=s.vy=0;s.extra=false;s.pick=k;
   if(!ok){
     s.bad++;s.wrong=k;s.lock=.92;s.from=[s.x,s.z];s.yaw=0;
     return {type:'miss',msg:q.tip};
   }
   if(planning){
     s.route.push(k);if(s.score===1)s.route.push(s.route[0],0);
   }
   s.score++;s.wrong=-1;s.joy=.9;
   if(s.score===s.n){s.done=true;return {type:'done',stars:Math.max(1,3-s.bad)}}
   if(s.square){s.last=k;s.start=s.stops[k]}
   s.lock=.7;s.from=[s.x,s.z];s.yaw=0;
   return {type:'yes',msg:s.school?'到达'+q.choices[k]+'！':'花环点亮了！'};
 }
 function step(s,input,dt,skills={}){
   if(s.done)return;
   s.t+=dt;s.cool=Math.max(0,s.cool-dt);s.joy=Math.max(0,s.joy-dt);s.sprint=Math.max(0,s.sprint-dt);
   if(s.lock>0){
     s.lock=Math.max(0,s.lock-dt);s.speed=0;
     const f=Math.min(1,s.lock/(s.wrong>=0?.8:.55));
     s.x=s.start[0]+(s.from[0]-s.start[0])*f;s.z=s.start[1]+(s.from[1]-s.start[1])*f;
     s.y=Math.sin(f*Math.PI)*(s.wrong>=0?1.2:.84);
     if(s.lock===0){s.pick=-1;s.active=-1;if(s.wrong===-1)s.got=[];s.y=0;return {type:'ready'}}
     return;
   }
   let {x,z}=input;
   const mag=Math.hypot(x,z),m=Math.max(1,mag);
   if(mag<.1){s.armed=true;x=z=0}
   if(!s.armed)return;
   if(input.hop&&(s.y<=0||s.extra)){
     s.extra=s.y<=0&&!!skills.glide;s.vy=6.7;
   }
   s.vy-=dt*17.2;s.y=Math.max(0,s.y+s.vy*dt);
   if(!s.y)s.vy=0;
   if(input.dash&&s.cool<=0&&mag>.1){s.sprint=.21;s.cool=skills.dash?.7:1.52}
   s.speed=Math.min(1,mag);if(mag>.1)s.yaw=Math.atan2(x,z);
   const d=(s.sprint?11.4:5.8)*dt/m,clamp=(x,n)=>Math.max(-n,Math.min(n,x));
   let nx=clamp(s.x+d*x,6.46),nz=clamp(s.z+d*z,4.42);
   // 操场中央的草坪不可穿越，防止沿对角方向跳站。
   if(s.square){
     if(Math.abs(nx)<3.06&&s.z>-1.7&&s.z<2.14)nx=s.x;
     if(nz>-1.7&&nz<2.14&&Math.abs(nx)<3.06)nz=s.z;
   }
   s.x=nx;s.z=nz;
   let event;
   s.active=-1;
   for(const [k,[px,pz]] of s.stops.entries()){
     if(!s.school&&!s.got.includes(k)&&s.y>.32&&Math.hypot(px*.67-s.x,1.85-s.z)<(skills.nose?1.22:.86)){
       s.got.push(k);s.bonus++;event={type:'coin',k};
     }
     const dist=Math.hypot(s.x-px,s.z-pz);
     if(dist<1.66&&s.last!==k)s.active=k;
     if(dist<1.08&&k!==s.last&&s.vy<=0&&s.y<=.12)return hit(s,k);
   }
   return event;
 }
 return {create,prompt,step,hit};
})();
function trailModel(str){
 const [type,data]=str.split(':');
 if(type==='dots'){
   const [a,b]=data.split(',').map(Number);
   return '<div class="cw-dots">'+many(a,()=>'<b>'+many(b,()=>'<i></i>')+'</b>')+'</div>';
 }
 if(type==='table')return '<div class="cw-table">'+data.split(',').map(s=>'<b>'+s+'</b>').join('')+'</div>';
 if(type==='col'){
   const [n,b,a,p,r]=data.split(',');
   return `<div class="cw-col"><span>${a}</span><b>${b}</b><span>${n}</span><span>${p}</span><span>${r}</span></div>`;
 }
 if(type==='lights')return data.split('　').map(v=>'<em style="background:'+({'红':'#ed6369','黄':'#ffcb42','绿':'#44ce91'}[v]||'#fff1ca')+'">'+v+'</em>').join('');
 return str;
}
function courseWorld(s){
 const T=THREE,world=new T.Scene(),night=['table','autumn','remain'].includes(s.id);
 const camera=new T.OrthographicCamera(-9.5,9.5,5.9375,-5.9375,.1,90);
 camera.position.set(0,18.8,17.85);camera.lookAt(0,.88,0);
 world.background=new T.Color(night?0x344d85:0x6ddacf);
 world.add(new T.HemisphereLight(0xfffaf5,0xbacfde,1.86));
 const sun=new T.DirectionalLight(0xffe4bd,1.94);sun.position.set(6,11,5);world.add(sun);
 const geo={ball:new T.SphereGeometry(1,14,10),box:new T.BoxGeometry(1,1,1),disk:new T.CylinderGeometry(1,1,1,32),
   ring:new T.TorusGeometry(1,.105,9,40),roof:new T.ConeGeometry(1,1,4)},mats={};
 function piece(name,color,x,y,z,w,h=w,d=w){
   const key=color+'-'+(name==='ring');
   const mat=mats[key]??(mats[key]=name==='ring'?new T.MeshBasicMaterial({color}):new T.MeshLambertMaterial({color}));
   const o=new T.Mesh(geo[name],mat);o.position.set(x,y,z);o.scale.set(w,h,d);world.add(o);return o;
 }
 const ball=(...v)=>piece('ball',...v),box=(...v)=>piece('box',...v),disk=(...v)=>piece('disk',...v);
 const tones=[0xf47a7e,0x3eafbd,0xffad43,0x9074d6],lawn=night?0x539e94:0xa9d977,sand=night?0x99ceac:0xffe6ac;
 disk(0xbe8159,0,-.73,0,9.4,1.1,8.9);disk(lawn,0,-.16,0,9.4,.32,8.87);
 for(let i=0;i<24;i++){
   const angle=i*Math.PI/12,x=9.16*Math.cos(angle),z=7.68*Math.sin(angle);
   if(z>5.3)continue;
   disk(0x976240,x,.46,z,.2,1.25);
   const puff=night?0x63989f:[0x51b78a,0x7fcb79,0xffb2b8][i%3];
   ball(puff,x,1.62,z,1.02,1.22,1);ball(puff,x+.68,1.25,z,.7,.8,.68);
   ball(i%2?0xffce57:0xf98467,x-.33,1.63,z+.95,.23);
 }
 for(let i=0;i<34;i++){
   const x=(i%2?-1:1)*(6.65+(i*31%13)/10),z=((i*67)%104-52)/10;
   ball(tones[i%3],x,.14,z,.12,.17,.12);ball(0xfffae1,x+.18,.1,z+.13,.11);
 }
 const gates=[],coins=[],lanterns=[];
 // 各站共用碰撞范围，变化的景物都在跑道以外。
 if(!s.school){
   const shore=s.id==='spring'||s.id==='remain',pastry=s.id==='div',harvest=s.id==='sort';
   if(shore){
     for(const side of [-1,1]){
       disk(0xffdba4,side*8.28,.024,0,1.64,.05,4.6);disk(0x4ecbd6,side*8.28,.073,0,1.38,.058,4.21);
       for(let j=0;j<3;j++){
         const x=side*(7.62+j%2*.62),z=j*1.86-1.81;
         disk(0x55b17a,x,.123,z,.49,.08,.51);
         for(let p=0;p<4;p++)ball(0xff9ab7,x+Math.sin(1.57*p)*.18,.24,z+Math.cos(1.57*p)*.18,.16,.2,.16);
         ball(0xffef8b,x,.39,z,.13);
       }
     }
   }
   if(night){
     for(const side of [-1,1])for(let j=0;j<3;j++){
       const x=side*(6.6+j*.66),z=j*2.1-3.48;
       disk(0x865442,x,.7,z,.058,1.87);
       const lamp=ball(j%2?0xffba4d:0xff725b,x,2,z,.46,.62,.46);
       disk(0xffdf71,x,2.59,z,.24,.14);disk(0xffdf71,x,1.41,z,.24,.14);
       lanterns.push(lamp);
     }
   }else if(!shore){
     for(const side of [-1,1])for(const z of [-2.1,1.65]){
       const x=side*7.34;
       box(0xc07c46,x,.39,z,1.48,.75,1.24);box(0xffd589,x,.71,z,1.54,.22,1.29);
       for(let j=0;j<4;j++){
         const x1=x+(j%2?-.32:.32),z1=z+(j>1?-.25:.25);
         if(pastry){
           ball(0xd58545,x1,.96,z1,.33,.21,.33);
           ball(0xffecd5,x1,1.09,z1,.3,.16,.3);ball(0xff6f76,x1,1.24,z1,.138);
         }else if(harvest){
           ball(0x6dc4db,x1,1,z1,.19,.21,.36);
           piece('roof',0x329abe,x1,1,z1-.36,.21,.32,.22).rotation.x=1.57;
         }else{
           ball(j%2?0xff5e58:0xffbc38,x1,1,z1,.29);ball(0x58ab68,x1+.12,1.3,z1,.18,.08,.1);
         }
       }
     }
   }
 }
 if(s.square){
   for(const x of [-3.9,3.9])box(sand,x,.01,.17,2,.04,6);
   for(const z of [-2.55,3])box(sand,0,.01,z,8,.04,2);
   disk(0xf2d99d,0,.08,.12,2,.18,1.25);disk(0x6bdcd8,0,.19,.12,1.84,.1,1.1);
   for(let k=0;k<5;k++)ball(0xffacc6,Math.sin(1.257*k)*.37,.29,Math.cos(1.257*k)*.37+.1,.28,.2,.28);
   ball(0xffcd5f,0,.4,.13,.24);
 }else if(s.school){
   box(sand,0,.012,0,11,.04,1.72);box(sand,0,.015,0,1.88,.042,7);
 }else{
   disk(sand,0,.018,3.82,1.34,.06,1.12);
   for(let i=0;i<3;i++){
     const x=(i-1)*4.72;
     for(let j=0;j<4;j++)disk(sand,x*(j+1)/5,.021,j*-.92+3,.05+.47,.05,.34);
     const coin=piece('ring',0xffc533,x*.67,1.14,1.85,.334);
     coins.push([coin,ball(0xffea73,x*.67,1.14,1.85,.224)]);
   }
 }
 for(const [k,[x,z]] of s.stops.entries()){
   const c=tones[k];
   disk(c,x,.054,z,1.41,.108,1.34);disk(0xfff5ca,x,.128,z,1.19,.05,1.1);disk(c,x,.158,z,1.02,.06,.96);
   const ring=piece('ring',c,x,1.12,z-.37,1.31);
   if(s.school){
     const rx=x+(x===0?2.08:Math.sign(x)*1.95),rz=x===0?z-.36:z-.98;
     box(0xffe4b7,rx,.81,rz,1.72,1.58,1.37);
     piece('roof',c,rx,2,rz,1.61,1,1.53).rotation.y=Math.PI/4;
     box(0x825143,rx,.54,rz+.706,.56,1.04,.07);
     for(const v of [-1,1])box(0x61bcca,rx+.56*v,.99,rz+.71,.29,.43,.08);
   }
   for(let i=0;i<7;i++){
     const a=.41*i+.35;
     ball(i%2?0xfffbc4:0xffcb59,x+1.31*Math.cos(a),1.12+1.31*Math.sin(a),z-.32,.157);
   }
   gates.push(ring);
 }
 const cat=makeKitten3D(progress.style,progress.hat,globalThis.equippedOutfit?.()||'');world.add(cat.root);
 const shadow=ball(0x71a76b,0,.201,0,.82,.015,.45);
 const bubble=piece('ring',0x9bffff,0,1,0,1.24);
 const sparkles=Array.from({length:19},(_,i)=>piece('ring',i%2?0xffff9c:0xffefe8,(i*17%69)/4-8.5,.3,0,.075));
 let yaw=0;
 function paint(dt){
   const t=reduce?0:s.t;
   lanterns.forEach((o,i)=>o.scale.y=.61+.05*Math.sin(i+t*2));
   for(let k=0;k<gates.length;k++)gates[k].scale.setScalar(s.active===k?1.44:1.31);
   coins.forEach((pair,k)=>pair.forEach(o=>{o.visible=!s.got.includes(k);o.position.y=1.13+.11*Math.sin(4*t+k);o.rotation.y=2.7*t}));
   sparkles.forEach((o,i)=>{o.position.set((i*17%69)/4-8.5,.36+.25*Math.cos(t*2.1+i),(i*71%91)/10-4.5);o.visible=Math.sin(t*2+i)>-.16});
   bubble.visible=s.wrong!==-1&&s.lock>0;bubble.position.set(s.x,s.y+1.12,s.z+.04);bubble.rotation.x=-.66;
   shadow.position.set(s.x,.19,s.z);
   yaw+=Math.atan2(Math.sin(s.yaw-yaw),Math.cos(s.yaw-yaw))*Math.min(1,dt*18);
   cat.root.position.set(s.x,s.y+.18,s.z);cat.root.rotation.y=yaw;
   cat.update(t,s.speed,Math.min(1,s.y),false,s.joy,s.joy>0?{action:'cheer',age:.9-s.joy}:
     bubble.visible?{action:'surprised',age:.92-s.lock}:s.sprint?{action:'pounce',age:.21-s.sprint}:{});
 }
 return {world,camera,paint};
}
function openCourseTrail(id,i,table=0){
 const C=courseWalk,s=C.create(id,i,table),u=courseBook.unit(id),input={x:0,z:0};
 let frame,last=0,art,renderer,release,closed=false;
 const skills={glide:globalThis.catPower?.('glide'),dash:globalThis.catPower?.('dash'),nose:globalThis.catPower?.('nose')};
 function close(){
   if(closed)return;
   closed=true;cancelAnimationFrame(frame);release?.();
   if(art)clearStage(art.world,renderer);
   if(globalThis.finishIsland===close)globalThis.finishIsland=null;
 }
 try{renderer=gameRenderer();art=courseWorld(s)}catch(e){
   close();openBook(id);note('暂时无法启动 3D 场景');console.warn(e.message);return;
 }
 const voice=table?'bookChantRun':id==='sort'?'bookFind':s.school?['bookNorth','bookTour','bookScout'][i]:id==='remain'?i===4?'bookRule':'bookLeft':
   id==='mul'?'bookSlide':id==='div'?'bookDivide':id==='spring'||id==='autumn'?'bookStory':'bookPath';
 const tags=s.stops.map(([x,z],k)=>`<div class="cw-gate cw-g${k}" style="left:${600+x*1200/19}px;top:${Math.round(416+z*45.8-(s.school?91:116))}px"></div>`).join('');
 const title=table?table+' 的口诀':u.rows[i][0];
 swap('trail',back('bk-return','回手册')+`<div class="cw-heading"><strong>${title}</strong><span id="cw-count"></span></div>
   <div id="cw-card"></div>${tags}<div id="cw-hint"></div>
   ${s.school?'<div class="cw-compass"><b>北</b><b>东</b><b>南</b><b>西</b></div>':'<div id="cw-bonus">✦ 0</div>'}
   <div id="stick" role="group" aria-label="移动摇杆"><i></i></div><button id="hop">跳跃</button><button id="dash">冲刺</button>`);
 scene.prepend(renderer.domElement);
 globalThis.finishIsland=close;
 const message=$('cw-hint'),tagsEl=Array.from(scene.querySelectorAll('.cw-gate'));
 function display(){
   const q=C.prompt(s);
   $('cw-card').classList.toggle('cw-column',q.model.startsWith('col:'));
   $('cw-card').innerHTML='<h2>'+q.text+'</h2><div>'+trailModel(q.model)+'</div>';
   $('cw-count').textContent=(s.score+1)+' / '+s.n;
   tagsEl.forEach((el,k)=>{el.textContent=q.choices[k];el.classList.toggle('cw-past',s.last===k)});
   message.textContent='松开摇杆，再次出发';
 }
 display();
 const signal=()=>{if(systemActive&&sheet.hidden&&!document.hidden&&s.armed&&!s.lock)return true};
 release=bindIslandControls(input,()=>{if(signal())input.hop=true},()=>{if(signal())input.dash=true});
 function play(dt){
   const armed=s.armed,active=s.active,prevY=s.y,cool=s.cool;
   const e=C.step(s,{x:input.x+Number(!!input.right)-Number(!!input.left),z:input.z+Number(!!input.down)-Number(!!input.up),hop:input.hop,dash:input.dash},dt,skills);
   input.hop=input.dash=false;
   if(!prevY&&s.y>0&&!s.lock)sound.play('hop');
   if(cool<=0&&s.cool)sound.play('rush');
   $('dash').classList.toggle('cw-tired',s.cool>0);
   $('hop').textContent=s.extra?'再跳':'跳跃';
   if(!armed&&s.armed&&s.wrong!==-1)message.textContent=C.prompt(s).tip;
   if(!armed&&s.armed&&s.wrong===-1)message.textContent=s.school?'走进花环，到达下一站':s.bonus?'走进花环 · 收集 2 枚金铃可得红莓':'用摇杆走进花环，跳起碰金铃';
   if(active!==s.active)tagsEl.forEach((el,k)=>el.classList.toggle('cw-active',k===s.active));
   if(!e)return;
   if(e.type==='done'){finishLesson(id,i,e.stars,s.bonus);return}
   if(e.type==='ready'){display();return}
   if(e.type==='coin'){
     sound.play('drop',1+s.bonus%6);$('cw-bonus').textContent='✦ '+s.bonus;burst(600+s.x*63,440,11,65);return;
   }
   message.textContent=e.msg;
   if(e.type==='miss'){sound.play('hint');talk(C.prompt(s).voice||'bookOops')}
   else{sound.play('bloom');burst(600+s.x*63,378+s.z*46,24,114);if(s.score===2)talk('nice')}
 }
 function tick(ms){
   if(closed)return;
   const dt=Math.min(.05,(ms-last)*.001||.016);last=ms;
   if(!document.hidden&&systemActive&&sheet.hidden){
     play(dt);if(closed)return;
     art.paint(dt);renderer.render(art.world,art.camera);
   }
   frame=requestAnimationFrame(tick);
 }
 guide(voice);tick(performance.now());
}
