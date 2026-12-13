// 夜市沿用原有的题目、移灯规则和通关结算。每处脚印只对应一个操作。
const walkPads=[[-5.62,0,5.62],[-5.35,0,5.35],[-5.91,-2,2,5.91]];
const walkLine=2.15,walkRadius=1.46;
const walkDials=[['rows',-1],['rows',1],['cols',-1],['cols',1]];
function walkSpot(index,x,z){
 return walkPads[index].findIndex(u=>Math.hypot(x-u,z-walkLine)<=walkRadius);
}
function walkCounts(p){
 return p.counts.map((n,i)=>n-Number(p.selected===i));
}
function walkLight(p,i){
 if(p.selected===null){
   if(!p.counts[i])return 'empty';
   p.selected=i;return 'take';
 }
 const same=p.selected===i;
 if(!same&&!moveLight(p,p.selected,i))return 'full';
 p.selected=null;
 return same?'putBack':'hang';
}
function walkDial(p,i){
 const [field,delta]=walkDials[i];
 const n=p[field]+delta;
 if(n<1||n>(field==='cols'?9:8))return false;
 p[field]=n;return true;
}

// 河面、花灯铺、跳石、烟花墙。静态陈设按几何体合批，灯阵只在题目改变时更新。
function makeWalkMarket(world,p,quiet){
 const T=THREE,pi=Math.PI,tau=pi*2,sin=Math.sin,cos=Math.cos;
 const poses=new T.Object3D(),hue=new T.Color();
 const egg=new T.SphereGeometry(1,12,8),bead=new T.SphereGeometry(1,8,6);
 const block=new T.BoxGeometry(),pole=new T.CylinderGeometry(1,1,1,18);
 const rim=new T.TorusGeometry(1,.044,6,40).rotateX(-pi/2);
 const oval=new T.CircleGeometry(1,30).rotateX(-pi/2);
 // 透明顶点色光晕，随灯笼合批，不为每盏灯添加光源。
 const halo=new T.CircleGeometry(1,18),rgba=new Float32Array(halo.attributes.position.count*4).fill(1);
 for(let i=3;i<rgba.length;i+=4)rgba[i]=i===3 ? .53 : 0;
 halo.setAttribute('color',new T.BufferAttribute(rgba,4));halo.rotateX(-.73);
 const shine=new T.MeshBasicMaterial({vertexColors:true,transparent:true,blending:T.AdditiveBlending,depthWrite:false});
 const lit=new T.MeshLambertMaterial(),flat=new T.MeshBasicMaterial();
 const wood=0x743855,rose=0xff7779,gold=0xffcb68,cream=0xfff0c5,teal=0x65eddf,berry=0xbe86fa;
 const colors=[rose,teal,berry],deep=[0xbc3b5e,0x216b7d,0x894a9a];
 let seed=743921;
 const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 function group(parent,x=0,y=0,z=0){
   const node=new T.Group();node.position.set(x,y,z);parent.add(node);return node;
 }
 function place(x,y,z,w,h,d,rx=0,ry=0,rz=0){
   poses.position.set(x,y,z);poses.scale.set(w,h,d);poses.rotation.set(rx,ry,rz,'YXZ');
   poses.updateMatrix();return poses.matrix;
 }
 function mesh(parent,geo,mat,x,y,z){
   const model=new T.Mesh(geo,mat);model.position.set(x,y,z);parent.add(model);return model;
 }
 function instances(parent,shape,count,material){
   const o=new T.InstancedMesh(shape,material,count);parent.add(o);o.frustumCulled=false;
   return o;
 }
 const batch=new Map();
 function stamp(shape,c,...args){
   if(!batch.has(shape))batch.set(shape,[]);
   batch.get(shape).push([place(...args).clone(),c]);
 }
 function flush(parent){
   for(const [shape,entries] of batch){
     const material=shape===halo?shine:shape===oval||shape===rim?flat:lit;
     const o=instances(parent,shape,entries.length,material);
     entries.forEach(([m,c],i)=>{o.setMatrixAt(i,m);o.setColorAt(i,hue.set(c))});
   }
   batch.clear();
 }
 const box=(...args)=>stamp(block,...args);
 const ball=(...args)=>stamp(egg,...args);
 const stud=(...args)=>stamp(bead,...args);
 const post=(c,x,y,z,r,h)=>stamp(pole,c,x,y,z,r,h,r);
 const glow=(c,x,y,z,s)=>stamp(halo,c,x,y,z,s,s,s);
 const disk=(c,x,y,z,w,d=w)=>stamp(oval,c,x,y,z,w,1,d);
 function lamp(c,x,y,z,r){
   ball(c,x,y,z,r,r*1.27,r);
   post(gold,x,y,z,r*.59,r*2.43);
   post(rose,x,y-r*1.77,z,r*.17,r*.91);
   stud(cream,x-r*.24,y+.54*r,z+.89*r,.16*r,.26*r,.13*r);
   glow(c,x,y+.59*r,z+.69*r,r*2.5);
 }
 // 深靛色河面与碎金倒影。
 const sheet=new T.PlaneGeometry(25,24,1,14).rotateX(-pi/2),tints=[];
 const blue=new T.Color(0x334988);
 for(let i=0;i<sheet.attributes.position.count;i++){
   hue.set(0x211d52).lerp(blue,.5+.48*cos((sheet.attributes.position.getZ(i)+2)*.39));
   tints.push(hue.r,hue.g,hue.b);
 }
 sheet.setAttribute('color',new T.Float32BufferAttribute(tints,3));
 mesh(world,sheet,new T.MeshBasicMaterial({vertexColors:true}),0,-.37,0);
 for(let j=0;j<202;j++){
   const x=random()*19-9.5,z=random()*17.6-8.8;
   if(Math.abs(x)<7.9&&z>(p.index===1 ? .33 : -3.9)&&z<5.51)continue;
   disk(j%7?0x5262ad:0x8b88cd,x,-.353,z,random()*.36+.059,random()*.039+.012);
 }
 for(const d of [-1,1]){
   for(let j=0;j<4;j++){
     const x=d*(7.97+random()*1.08),z=-4.41+j*3.96;
     const c=[gold,rose,teal,gold][j];
     post(wood,x,-.26,z,.39,.16);
     for(let k=0;k<8;k++){
       const a=k*pi/4;
       stud(k%2?0xffa5cd:0xdf71b6,x+.32*sin(a),-.087,z+.32*cos(a),.127,.13,.276,-.44,a);
     }
     lamp(c,x,.205,z,.25);
     for(let k=0;k<4;k++)disk(k%2?0xdf869e:0xffbd78,x+.089*sin(k),-.335,z+.62+.154*k,.34-.04*k,.031);
   }
   // 河岸的樱树、屋檐和成排小灯。
   for(let i=0;i<4;i++){
     const x=d*(5.72+.99*i),z=-7.12+.39*i;
     post(wood,x,.43,z,.156,1.85);
     ball(0x703f91,x,.73,z,1.25,1.24,1.17);
     ball(i%2?0xc86db6:0xa563bb,x,.97,z+.435,.91,1.16,.87);
     ball(0xe68bb9,x+.37,.96,z+.77,.53,.53,.48);
     for(const s of [-1,1])stud(cream,x+.36*s,1.41,z+1.15,.062,.063,.064);
   }
   for(const x of [d*7.54,d*8.78]){
     post(wood,x,1.44,-3.51,.13,3.6);
     post(gold,x,3.17,-3.51,.166,.09);
     box(0xd34e6b,x,3.14,-3.53,1.29,.173,.36);
   }
 }
 for(let i=-10;i<=10;i++){
   const y=.63+.28*cos(i*.67);
   box(wood,i*.89,y+.52,-6.5,.96,.049,.065,0,0,-.20*sin(i*.67));
   lamp(i%2?gold:rose,.89*i,y,-6.5,.19);
 }
 // 黄铜包边的木舞台，过桥时只保留临水的一段。
 const backEdge=p.index===1 ? .38 : -4.3,depth=5.29-backEdge,center=5.29-depth/2;
 box(wood,0,-.254,center,15.79,.42,depth);
 for(let i=-10;i<=10;i++){
   const x=i*.746;
   box([0xd58276,0xcd746d,0xd67e71][(i+12)%3],x,-.073,center,.727,.146,depth);
   for(const z of [backEdge+.19,5.08])disk(0x814252,x,.008,z,.056);
   for(let k=0;k<2;k++)disk(0xc06d68,x+.13*(k?1:-1),.008,1+3.78*random(),.021,.42);
 }
 for(const z of [backEdge+.29,4.95])box(gold,0,.012,z,15.4,.018,.055);
 for(const d of [-1,1]){
   const x=d*7.72;
   for(const z of [.49,2.79,5.11]){
     post(wood,x,.363,z,.139,1.21);
     post(gold,x,.825,z,.163,.107);
     ball(gold,x,.999,z,.16,.16,.16);
   }
   box(0xcd5159,x,.56,2.8,.132,.14,4.73);
   box(0xffb26f,x,.608,2.8,.138,.047,4.71);
 }
 const signs=[];
 function stall(x,c,scale,wares){
   const u=x0=>x+scale*x0;
   box(0x59294d,x,1.42,-2.95,4.91*scale,2.95,.201);
   box(deep[c],x,.52,-1.76,5.01*scale,1.04,1.5);
   for(let i=0;i<9;i++){
     const a=u((i-4)*.602),color=i%2?cream:colors[c];
     box(color,a,3.01,-2.4,.605*scale,.16,2.31,.34);
     ball(color,a,2.535,-1.317,.304*scale,.262,.169);
     if(!(i%2)){
       for(const d of [-1,1])box(cream,a+d*.227*scale,3.082,-2.35,.022,.031,2.21,.34);
       stud(cream,a,2.54,-1.151,.066,.061,.044);
     }
     box(i%2?deep[c]:colors[c],a,.512,-.958,.587*scale,.82,.094);
   }
   for(const d of [-1,1])box(wood,u(2.4*d),1.35,-1.51,.17,2.69,.21);
   box(gold,x,2.683,-1.304,5.52*scale,.091,.144);
   box(wood,x,1.012,-1.72,5.39*scale,.185,1.69);
   box(gold,x,1.042,-.86,5.28*scale,.067,.15);
   box(gold,x,.131,-.85,5.2*scale,.096,.131);
   signs.push(group(world,x,3.17,-1.64));
   if(!wares)for(let j=-5;j<=5;j++){
     box(0xf6b268,u(j*.401),1.923+.00836*j*j,-1.198,.439,.029,.028,0,0,.04*j);
   }
   if(wares){
     for(const d of [-1,1])lamp(colors[c],u(d*1.95),1.94,-1.45,.24);
     for(let j=-1;j<=1;j++){
       const cx=u(j*1.02);
       post(wood,cx,1.53,-1.166,.032,1.07);
       for(let k=0;k<3;k++)ball([teal,cream,rose][k],cx,1.33+.295*k,-1.166,.194,.156,.196);
     }
   }
 }
 if(!p.index)walkPads[0].forEach((x,i)=>stall(x,i,1,false));
 if(p.index===2){
   for(const d of [-1,1])stall(d*6.18,d<0?2:0,.794,true);
   for(const d of [-1,1]){
     post(wood,d*3.563,1.51,-1.82,.17,3.73);
     post(gold,d*3.563,3.31,-1.82,.22,.14);
   }
 }
 if(p.index===1){
   for(const d of [-1,1]){
     for(let i=0;i<4;i++){
       const z=-1.23-2*i;
       post(wood,d*7.49,.122,z,.193,1.66);
       post(gold,d*7.49,.827,z,.22,.117);
       lamp(i%2?gold:rose,d*7.49,1.274,z,.345);
       if(i<3)box(0xe75168,d*7.49,.522,z-1,.151,.149,2.03);
     }
   }
   for(let j=-1;j<=1;j++){
     const x=j*4.7;
     box(0xac3c60,x,.17,-5.6,4.71,.409,1.51);
     box(0xee8063,x,.51,-5.09,4.7,.102,.17);
     for(let k=-2;k<=2;k++){
       post(wood,x+k*.94,.428,-5.087,.056,.82);
       ball(gold,x+k*.94,.896,-5.087,.099,.099,.099);
     }
   }
 }
 // 操作圈的半径与输入判定一致，烟花台有实物加减垫。
 walkPads[p.index].forEach((x,i)=>{
   const z=walkLine,c=p.index===2?(i<2?0xad66cf:0x168984):deep[i];
   disk(0x9a4c58,x,.014,z,1.535);disk(c,x,.021,z,1.464);
   disk(0xffdba1,x,.024,z,1.301);
   if(p.index===2){
     box(c,x,.037,z,1.17,.023,.253);
     if(i%2)box(c,x,.038,z,.204,.025,1.44);
   }else{
     disk(c,x,.034,z+.22,.484,.374);
     for(const k of [-1.5,-.5,.5,1.5])disk(c,x+k*.326,.036,z-.57+.137*Math.abs(k),.128,.176);
   }
 });
 flush(world);
 // 小猫摊招向走近的玩家点头，三张脸的摆动错开。
 signs.forEach(sign=>{
   if(p.index===2)sign.scale.x=.823;
   ball(cream,0,0,0,.594,.507,.399,-.53);
   for(const d of [-1,1]){
     stud(cream,.351*d,.349,-.122,.163,.278,.144,-.49,0,-d*.54);
     stud(wood,.183*d,.235,.324,.043,.081,.056,-.56);
     stud(rose,.307*d,.132,.326,.096,.049,.05);
     box(wood,.458*d,.132,.289,.242,.022,.035,0,0,d*.19);
   }
   stud(0xbb6856,0,.161,.388,.054,.036,.038);
   flush(sign);
 });
 const rings=walkPads[p.index].map(x=>mesh(world,rim,new T.MeshBasicMaterial({color:cream}),x,.066,walkLine));
 const stones=group(world);
 if(p.index===1){
   walkPads[1].forEach((x,i)=>{
     const z=-1.94;
     disk(0x181c45,x,-.329,z,1.78,1.53);
     stamp(rim,0x56b7dd,x,-.24,z,1.676,1,1.57);
     post(deep[i],x,-.16,z,1.376,.586);post(gold,x,.134,z,1.337,.101);
     post(colors[i],x,.201,z,1.252,.124);
     disk(0xffedc3,x,.274,z,1.036,.979);
     for(const d of [-1,1])lamp(colors[i],x+d*1.69,.28,z,.208);
   });
   flush(stones);
 }
 // 跳对的那组落脚石载着小猫前进，新一组从桥下驶出。
 const ferry=stones.clone();world.add(ferry);ferry.visible=false;
 function bridge(k=-1){
   ferry.visible=k>=0;
   ferry.position.set(0,-.361*k,5.91*k);
   stones.position.z=k<0?0:-3.78*(1-k);
 }
 const carry=group(world);
 if(!p.index){
   lamp(gold,0,0,0,.377);post(wood,0,.643,0,.044,.455);
   box(wood,-.346,.71,0,.799,.077,.081,0,0,.282);
   flush(carry);
 }
 const wall=group(world,0,1.947,-1.45);
 wall.rotation.x=-.73;
 if(p.index===2){
   box(0x743852,0,0,0,7.11,3.94,.135);
   box(0xffca78,0,0,.084,6.91,3.802,.112);
   box(0x42285d,0,0,.128,6.746,3.67,.1);
   flush(wall);
 }
 // 实际可数的灯始终独立可辨。灯墙上浅色空位来自已解锁的描摹技能。
 const lanterns=group(world),rowCount=p.index===2?72:30;
 const body=instances(lanterns,egg,rowCount,flat),cap=instances(lanterns,block,rowCount,lit);
 const beams=instances(lanterns,halo,rowCount,shine),flame=instances(lanterns,bead,rowCount,flat);
 const outline=instances(lanterns,new T.TorusGeometry(.152,.021,5,21),rowCount,flat);
 if(p.index===2)wall.add(lanterns);
 function lights(){
   let n=0,m=0;
   function light(x,y,z,r,c){
     body.setMatrixAt(n,place(x,y,z,r,1.1*r,r*.933));body.setColorAt(n,hue.set(c));
     cap.setMatrixAt(n,place(x,y,z,.942*r,2.49*r,.76*r));cap.setColorAt(n,hue.set(gold));
     beams.setMatrixAt(n,place(x,y,z+r,.52,.52,.52,p.index===2 ? .73 : 0));beams.setColorAt(n,hue.set(c));
     flame.setMatrixAt(n,place(x-r*.266,y+r*.13,z+r*.892,r*.223,r*.69,r*.12));
     flame.setColorAt(n,hue.set(cream));n++;
   }
   if(!p.index)walkCounts(p).forEach((count,i)=>{
     for(let k=0;k<count;k++){
       const dx=(k-(count-1)/2)*.46;
       light(walkPads[0][i]+dx,1.671+.052*dx*dx,-1.268,.19,count===7?gold:colors[i]);
     }
   });
   if(p.index===2){
     const rows=p.power?Math.max(p.rows,p.targetRows):p.rows,cols=p.power?9:p.cols;
     for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
       const u=(x-(cols-1)*.5)*.727,v=((rows-1)*.5-y)*.445;
       if(y<p.rows&&x<p.cols){
         const c=p.power&&y>=p.targetRows?0xe45162:[gold,rose,teal,berry][y%4];
         light(u,v,.29,.156,c);
       }else if(p.power&&y<p.targetRows){
         outline.setMatrixAt(m,place(u,v,.204,1,1,1));
         outline.setColorAt(m++,hue.set(0xf7cdaa));
       }
     }
   }
   for(const o of [body,cap,flame,beams,outline]){
     o.count=o===outline?m:n;
     if(o.count)o.instanceColor.needsUpdate=o.instanceMatrix.needsUpdate=true;
   }
 }
 const sparks=instances(world,bead,104,flat);
 sparks.instanceMatrix.setUsage(T.DynamicDrawUsage);
 for(let i=0;i<sparks.count;i++)sparks.setColorAt(i,hue.set([gold,cream,rose,teal][i%4]));
 function tick(t,pos,near,success,change){
   const now=quiet?0:t;
   if(!quiet){
     signs.forEach((o,i)=>{
       const a=now*2.36+i*1.7,active=Math.abs(pos.x-o.position.x)<1.86&&near>=0;
       o.rotation.z=(active ? .164 : .069)*sin(a);
       o.rotation.x=active ? .135*cos(a*2.06) : 0;
       o.position.y=3.17+.048*sin(a)+.061*Number(active);
     });
     stones.position.y=.037*sin(t*2.68);
   }
   rings.forEach((o,i)=>{
     const on=near===i;
     const radius=walkRadius+(on&&!quiet ? .042*sin(t*6) : 0);
     o.scale.set(radius,on?3.114:1.2,radius);
     o.material.color.set(on?0x64ffbd:0xffedcc);
   });
   if(!p.index){
     lanterns.position.y=.048*sin(now*2);
     carry.visible=p.selected!==null;
     carry.position.set(pos.x+1.118,pos.y+.981+.099*sin(now*4.87),pos.z+.21);
     carry.rotation.z=.16*sin(now*4.87);
     if(change?.lamp){
       const {x,dir,ratio}=change,k=dir>0?ratio:1-ratio;
       carry.visible=true;
       carry.position.lerp(poses.position.set(x,1.67,-1.26),k);
       if(!quiet)carry.position.y+=4.1*k*(1-k);
     }
   }
   const celebrating=success>=0;
   sparks.count=celebrating&&!quiet?104:34;
   for(let i=0;i<sparks.count;i++){
     const a=i*2.4;
     if(i<34){
       const w=.035+.024*sin(now*2.74+a);
       sparks.setMatrixAt(i,place(9.48*sin(a)+.246*sin(now+a),.86+.52*cos(now+a),7.2*cos(i*5.116)+.37*sin(a+now),w,w*1.62,w));
     }else{
       const u=Math.max(0,success-(i%3)*.143),r=u*(3.7+i%7*.299),w=Math.max(0,.097-.083*u);
       sparks.setMatrixAt(i,place((i%3-1)*5.2+r*sin(a),1.72+u*(4.75+cos(a)*4.3)-6.5*u*u,-1.15+r*cos(a)*.47,w,1.77*w,w,0,0,-a));
     }
   }
   sparks.instanceMatrix.needsUpdate=true;
 }
 return {lights,bridge,tick};
}

function walkHUD(p){
 const i=p.index,goal=['把 21 盏灯分成 3 串，一样多','每次跳 8 格，跳到 '+8*p.jumps,'共 '+9*p.targetRows+' 盏灯，每排 9 盏'][i];
 const tool=i?button('nw-skill',i===1?'猫爪分组':'描出灯位','white nw-tool','id="nw-tool" aria-pressed="false"'):
   button('nw-undo','↶ 撤回','white nw-tool','id="nw-tool"');
 const labels=walkPads[i].map((x,j)=>'<span id="nw-tag-'+j+'" class="nw-tag" style="left:'+(600+x*1200/19)+'px"></span>').join('');
 return `<div id="night-walk" class="nw-${i}">
  ${back('festival','回到夜市')}${tool}
  <h1 class="nw-title"><b>${festivalNames[i]}</b>${goal}</h1>
  ${labels}
  <div id="nw-meter"></div>
  <div id="stick" role="group" aria-label="移动摇杆"><i></i></div>
  <button id="hop" aria-keyshortcuts="Space">跳跃</button>
  <button id="dash" aria-keyshortcuts="Shift">冲刺</button>
  <footer class="nw-foot"><b id="nw-math"></b><p id="nw-hint" role="status"></p></footer>
 </div>`;
}

let walkSession=null,walkNoGL=false;
function nightWalkAction(action){
 if(!action.startsWith('nw-'))return false;
 if(mode==='nightWalk')walkSession?.(action);
 return true;
}
function openNightWalk(index){
 if(walkNoGL||typeof THREE==='undefined'||typeof gameRenderer!=='function'||
   !Number.isInteger(index)||index<0||index>2||index>progress.festival)return false;
 const p=newPuzzle(index,progress.festival>index);
 let renderer,world,release,frame,alive=true;
 const events=new AbortController();
 function leave(){
   if(!alive)return;
   alive=false;
   if(frame!==undefined)cancelAnimationFrame(frame);
   events.abort();release?.();
   if(globalThis.finishIsland===leave){globalThis.finishIsland=null;walkSession=null}
   if(world&&renderer)clearStage(world,renderer);
 }
 function fallback(){
   if(!alive)return;
   walkNoGL=true;leave();
   p.busy=false;
   if(puzzleDone(p))checkNight();
   else{nightStart(index,p);note('切换到点按玩法啦！')}
 }
 try{
   const T=THREE,quiet=reduce,pi=Math.PI,pads=walkPads[index];
   renderer=gameRenderer();
   world=new T.Scene();world.background=new T.Color(0x292351);
   const camera=new T.OrthographicCamera(-9.5,9.5,5.9375,-5.9375,.1,70);
   camera.position.set(0,17,19);camera.lookAt(0,0,0);camera.updateMatrixWorld();
   world.add(new T.HemisphereLight(0xfff0f3,0xdaafff,1.89));
   const key=new T.DirectionalLight(0xffefc1,2.07);key.position.set(-3,8,6);world.add(key);
   const market=makeWalkMarket(world,p,quiet);
   const kitten=makeKitten3D(progress.style,progress.hat,globalThis.equippedOutfit?.()||'');
   const cat=kitten.root,pos=cat.position;
   cat.scale.setScalar(1.12);pos.set(0,.068,4.13);world.add(cat);
   const shade=new T.Mesh(new T.CircleGeometry(1,24),new T.MeshBasicMaterial({
     color:0x52233f,opacity:.32,transparent:true,depthWrite:false
   }));
   shade.rotation.x=-pi/2;world.add(shade);
   nightPuzzle=p;
   swap('nightWalk',walkHUD(p));
   globalThis.finishIsland=leave;
   const stage=$('night-walk'),tool=$('nw-tool'),hop=$('hop'),dash=$('dash');
   const meter=$('nw-meter'),sum=$('nw-math'),hint=$('nw-hint'),tags=pads.map((_,i)=>$('nw-tag-'+i));
   stage.prepend(renderer.domElement);
   renderer.domElement.addEventListener('webglcontextlost',fallback,{signal:events.signal});
   const active=()=>alive&&mode==='nightWalk'&&!document.hidden&&
     (typeof systemActive==='undefined'||systemActive)&&(typeof sheet==='undefined'||sheet.hidden);
   const input={x:0,z:0},mix=(a,b,k)=>a+(b-a)*k,ease=u=>u*u*(3-2*u);
   const canAct=()=>active()&&!p.busy&&!bounce;
   let t=0,last=0,near=-1,motion=null,success=-1,bounce=0,pace=0,boost=0,cool=0;
   let heading=0,travel=pi,idle=0,extra='',until=0;
   function tell(text,duration=2.15){
     extra=text;until=t+duration;
   }
   function caption(){
     const carrying=p.selected!==null;
     const action=near<0?'跳跃':!index?(!carrying?'取灯':p.selected===near?'放回':'挂灯'):
       index===1?'跳跃':near%2?'增加':'减少';
     if(hop.textContent!==action)hop.textContent=action;
     let text=near<0?'拖摇杆跑到脚印上，等圆圈亮起来':
       !index?'按「'+action+'」，'+(carrying?'把灯挂到架子上':'带走一盏花灯'):
       index===1?'按「跳跃」，跳到 '+stepChoices(p.step+1)[near]:'按「'+action+'」，'+tags[near].textContent;
     if(near<0&&index===2)text='跑到加号或减号上，调一调灯墙';
     if(near<0&&carrying)text='带着灯，跑向另一串';
     if(until>t)text=extra;
     if(hint.textContent!==text)hint.textContent=text;
   }
   function paint(){
     market.lights();
     if(!index){
       const values=walkCounts(p);
       tags.forEach((el,j)=>{
         el.textContent=values[j]+' 盏'+(values[j]===7?' ✓':'');
         el.classList.toggle('balanced',values[j]===7);
       });
       tool.disabled=p.selected===null&&!p.past.length;
       sum.textContent=values.join(' ＋ ')+(p.selected===null?'':' ＋ 手上 1')+' ＝ 21';
     }else if(index===1){
       const options=stepChoices(p.step+1);
       tags.forEach((el,j)=>{el.textContent=String(options[j]);el.hidden=puzzleDone(p)});
       meter.innerHTML=Array.from({length:p.jumps+1},(_,j)=>
         '<span class="'+(j===p.step?'here':j<p.step?'past':'')+'">'+(j<=p.step?8*j:'?')+'</span>').join('');
       const dots='<i></i>'.repeat(4);
       sum.innerHTML=puzzleDone(p)?'8 × '+p.step+' ＝ '+8*p.step:
         8*p.step+' ＋ '+(p.power?'<span class="nw-eight" aria-label="四加四">'+dots+'<em></em>'+dots+'</span>':'8')+' ＝ ？';
     }else{
       tags.forEach((el,j)=>{el.textContent=['减少 1 排','增加 1 排','每排少 1 盏','每排多 1 盏'][j]});
       sum.textContent=p.rows+' 排 × 每排 '+p.cols+' 盏 ＝ '+p.rows*p.cols+' 盏';
     }
     if(index)tool.setAttribute('aria-pressed',String(p.power));
     caption();
   }
   function finish(){
     creditNight(p);
     success=t;p.busy=true;stage.classList.add('nw-clear');heading=0;
     sound.play('bloom');
     tell(['三串一样多啦！','小猫过桥啦！','花灯排好啦！'][index],3);
     caption();
   }
   function animate(change,seconds){
     motion={...change,start:t,duration:quiet ? .13 : seconds,ratio:0};
     p.busy=true;boost=0;stage.classList.add('nw-busy');
   }
   function interact(){
     if(!canAct())return;
     const i=walkSpot(index,pos.x,pos.z);
     if(i<0){
       bounce=.46;sound.play('hop');tell('进到亮圈里再按哦！',1.74);talk('walkHint');return;
     }
     const x=pads[i];
     if(!index){
       if(p.selected===null){
         if(walkLight(p,i)==='empty'){sound.play('hint');tell('这一串没有灯了。');return}
         if(!p.past.length)talk('hang');
         sound.play('tap');paint();
         animate({lamp:true,i,x,dir:-1},.35);
       }else{
         if(p.selected!==i&&p.counts[i]>=10){sound.play('hint');tell('这里挂满了，换一串吧。');return}
         animate({lamp:true,i,x,dir:1},.34);
       }
     }else if(index===1){
       const value=stepChoices(p.step+1)[i],correct=value===(p.step+1)*8;
       animate({bridge:true,i,x,value,correct,fromX:pos.x,fromZ:pos.z},correct ? .87 : .76);
       heading=pi;sound.play('hop');
     }else if(walkDial(p,i)){
       animate({i},.24);sound.play('drop',Math.min(6,p[walkDials[i][0]]));
       paint();
     }else{
       sound.play('hint');tell(['最少 1 排。','最多 8 排。','每排最少 1 盏。','每排最多 9 盏。'][i]);
     }
   }
   function land(){
     const m=motion;motion=null;
     stage.classList.remove('nw-busy');p.busy=false;heading=0;
     if(m.lamp){
       if(m.dir<0)tell('拿好一盏，跑到另一串灯前。');
       else{
         const op=walkLight(p,m.i);
         sound.play(op==='hang'?'drop':'back',m.i+2);
         if(op==='putBack')tell('花灯放回去啦。',1.1);
         else if(!puzzleDone(p))tell('看看哪串多，哪串少？',1.2);
       }
     }else if(m.bridge){
       market.bridge();
       if(m.correct){
         p.step++;sound.play('drop',1+(p.step-1)%6);
         pos.set(m.x,.068,3.97);
         tell('跳到 '+p.step*8+' 啦，再加 8！',1.4);
       }else{
         pos.set(m.fromX,.068,m.fromZ);
         talk('jump');sound.play('hint');
         const distance=m.value-8*p.step;
         tell('跳了 '+distance+' 格，'+(distance<8?'还差 '+(8-distance):'多了 '+(distance-8))+' 格。');
       }
     }else{
       tell(p.cols===9?'每排够 9 盏啦，再看看总数。':'每排现在有 '+p.cols+' 盏。',1.3);
     }
     paint();
     if(puzzleDone(p))finish();
   }
   function action(id){
     if(!canAct())return;
     if(!index&&id==='nw-undo'){
       if(p.selected!==null)p.selected=null;
       else if(p.past.length)p.counts=p.past.pop();
       else return;
       sound.play('back');tell('放回去了。',1.2);paint();
     }
     if(index&&id==='nw-skill'){
       if(petLevel()<index+1){tell('小猫升到 '+(index+1)+' 级就能帮忙啦。');sound.play('hint');return}
       p.power=!p.power;paint();
       if(p.power){talk('power'+index,true);sound.play('meow')}else sound.play('back');
       tell(!p.power?'自己试一试吧！':index===1?'把 8 拆成两组，每组 4 个。':'把灯挂到浅色圆圈里吧。');
     }
   }
   function dashAhead(){
     if(!canAct()||cool>0)return;
     boost=.2;cool=.84;dash.classList.add('tired');sound.play('rush');
   }
   function run(dt){
     const dx=input.x+Number(!!input.right)-Number(!!input.left);
     const dz=input.z+Number(!!input.down)-Number(!!input.up);
     const mag=Math.hypot(dx,dz),moving=mag>.12||boost>0;
     if(mag>.12)travel=Math.atan2(dx,dz);
     if(moving){
       idle=0;heading=travel;
       const distance=dt*(boost>0?14.15:7.08*Math.min(1,mag));
       pos.x=Math.max(-6.91,Math.min(6.91,pos.x+distance*Math.sin(travel)));
       pos.z=Math.max(index===2?2.08:1.77,Math.min(4.46,pos.z+distance*Math.cos(travel)));
     }else if((idle+=dt)>.68)heading=0;
     pace=mix(pace,moving?1:0,Math.min(1,dt*14));
     boost=Math.max(0,boost-dt);
     if(cool>0&&(cool-=dt)<=0)dash.classList.remove('tired');
     bounce=Math.max(0,bounce-dt);
     const leap=4*(bounce/.46)*(1-bounce/.46);
     pos.y=.068+(quiet ? .21 : 1.12)*leap;
     const next=walkSpot(index,pos.x,pos.z);
     if(near!==next){
       near=next;
       if(near>=0){until=0;boost=0;sound.play('tap')}
       tags.forEach((el,i)=>el.classList.toggle('ready',near===i));
       hop.classList.toggle('armed',near>=0);
     }
     caption();
     kitten.update(t,pace,leap,false,0,{action:!quiet&&idle>4?'sniff':'idle',age:idle-4,lookY:.27});
   }
   function move(){
     const m=motion,u=Math.min(1,(t-m.start)/m.duration);
     m.ratio=ease(u);
     let leap=4*u*(1-u);
     if(m.bridge){
       const flight=m.correct ? .58 : .5;
       const back=u>flight,step=back?(u-flight)/(1-flight):u/flight;
       leap=4*step*(1-step);
       if(!quiet){
         const k=ease(step);
         if(!back)pos.set(mix(m.fromX,m.x,k),.068+1.47*leap+.218*k,mix(m.fromZ,-1.94,k));
         else if(m.correct){
           market.bridge(k);
           pos.set(m.x,.068+.64*leap+.218*(1-k),mix(-1.94,3.97,k));
           heading=0;
         }else{
           pos.set(mix(m.x,m.fromX,k),.068+1.021*leap+.218*(1-k),mix(-1.94,m.fromZ,k));heading=0;
         }
         stage.classList.toggle('nw-flight',u>.18);
       }
     }else pos.y=.068+(quiet ? 0 : m.lamp ? .22 : .53)*leap;
     kitten.update(t,0,quiet?0:leap,false,0);
     if(u>=1){
       stage.classList.remove('nw-flight');pos.y=.068;land();
     }
   }
   function frameTick(ms){
     if(!alive)return;
     const dt=last?Math.max(0,Math.min(.05,(ms-last)/1000)):.016;last=ms;
     if(!active()){frame=requestAnimationFrame(frameTick);return}
     t+=dt;
     if(success>=0){
       const age=t-success;
       if(age>1.43){checkNight();return}
       kitten.update(t,0,0,false,1,{action:quiet?'idle':'cheer',age});
     }else if(motion)move();else run(dt);
     const turn=heading-cat.rotation.y;
     cat.rotation.y+=Math.atan2(Math.sin(turn),Math.cos(turn))*Math.min(1,dt*15.5);
     shade.position.set(pos.x,.081,pos.z);shade.scale.set(.89-.13*pos.y,1,.612-.089*pos.y);
     shade.visible=pos.z>.39;
     market.tick(t,pos,near,success<0?-1:t-success,motion);
     try{renderer.render(world,camera)}
     catch(e){console.warn('夜市场景无法绘制',e.message);fallback();return}
     if(alive)frame=requestAnimationFrame(frameTick);
   }
   walkSession=action;
   release=bindIslandControls(input,interact,dashAhead);
   paint();sound.play('travel');guide('walk'+index);
   frame=requestAnimationFrame(frameTick);return true;
 }catch(e){
   console.warn('夜市摇杆不可用',e.message);walkNoGL=true;leave();return false;
 }
}
