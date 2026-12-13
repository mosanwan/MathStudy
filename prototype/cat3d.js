/* 幼猫的地面原点在四脚之间，朝向本地 +Z。动画不接管外层的位置和朝向。 */
function makeKitten3D(style='ginger',hat='',outfit=''){
 const T=THREE, pi=Math.PI, sin=Math.sin, cos=Math.cos;
 const {clamp,smoothstep}=T.MathUtils;
 const milk=style==='milk',snow=style==='snow',mocha=style==='mocha',peach=style==='peach',night=style==='night';
 const coats={
   ginger:[0xffac45,0xde641b],milk:[0x464055,0x302b41],silver:[0xbfcbe2,0x7c87ab],
   snow:[0xfffefa,0xc8e4fa,0x42beff,0x36ddac],mocha:[0xffe6bd,0x684138,0x4bb7ff],
   peach:[0xfff5e5,0x453747,0xbbc75a],night:[0x302d4b,0x201e33,0xffbf2e]
 };
 const [fur,stripe,irisLeft,irisRight]=Object.hasOwn(coats,style)?coats[style]:coats.ginger;
 const cream=snow?0xfffefe:0xfff6df,pink=0xff908f,cocoa=0x4a2735,teal=0x0ab89b;
 const amber=0xff953f,boot=mocha||night?stripe:cream;
 const vec=(x,y,z)=>new T.Vector3(x,y,z);
 const paint=new Map();
 const ink=(color,gloss=false)=>{
   const key=color+'/'+gloss;
   if(!paint.has(key))paint.set(key,gloss==='light'?new T.MeshBasicMaterial({color}):
     new T.MeshPhongMaterial({color,shininess:gloss?62:12,specular:gloss?0x503a37:0x101019}));
   return paint.get(key);
 };
 const shaded=new T.MeshPhongMaterial({vertexColors:true,shininess:9,specular:0x0b0911});
 const root=new T.Group();
 function group(parent,x=0,y=0,z=0,name=''){
   const g=new T.Group();g.name=name;g.position.set(x,y,z);parent.add(g);return g;
 }
 function mesh(parent,geometry,material,x=0,y=0,z=0){
   const m=new T.Mesh(geometry,material);
   m.position.set(x,y,z);parent.add(m);return m;
 }
 // 眼睛高光、铃铛和花蕊等小物件共用低面数的球体。
 const round=new T.SphereGeometry(1,16,12),small=new T.SphereGeometry(1,10,8);
 function bean(parent,c,x,y,z,rx,ry,rz,gloss=false){
   const m=mesh(parent,Math.max(rx,ry,rz)<.118?small:round,ink(c,gloss),x,y,z);
   m.scale.set(rx,ry,rz);return m;
 }
 function curve(parent,c,r,points,sides=6,segments=12){
   const spline=new T.CatmullRomCurve3(points.map(p=>vec(...p)));
   return mesh(parent,new T.TubeGeometry(spline,segments,r,sides,false),ink(c));
 }
 function star(parent,c,x,y,z,r){
   const s=new T.Shape();
   for(let j=0;j<10;j++){
     const a=pi*j/5,l=r*(j%2?.49:1);
     s[j?'lineTo':'moveTo'](l*sin(a),l*cos(a));
   }
   s.closePath();
   return mesh(parent,new T.ExtrudeGeometry(s,{depth:.02,bevelSize:r*.055,
     bevelThickness:.006,bevelSegments:1}),ink(c,true),x,y,z);
 }
 // 花纹直接烘在顶点上，不额外加载贴图，也没有贴片和毛皮的深度冲突。
 function dye(g,at){
   const p=g.attributes.position, colors=new Float32Array(p.count*3),col=new T.Color();
   for(let i=0;i<p.count;i++)col.set(at(p.getX(i),p.getY(i),p.getZ(i),i)).toArray(colors,3*i);
   g.setAttribute('color',new T.BufferAttribute(colors,3));return g;
 }
 const pose=group(root,0,0,0,'pose'),torso=group(pose,0,0,0,'torso');
 const body=mesh(torso,dye(new T.SphereGeometry(1,32,22),(x,y,z)=>{
   if(night||snow||mocha)return fur;
   if(peach)return y<-.12?cream:sin(5*z+2*x)>.25?amber:cos(6*z-3*x)>.25?stripe:fur;
   if(y<-.25||z>.74)return cream;
   if(milk)return sin(6*x+z*2)+sin(7*z+y)>1.03?cream:fur;
   return y>.12&&Math.abs(sin(9*z+x*x))<.36?stripe:fur;
 }),shaded,0,.63,-.215);
 body.scale.set(.475,.44,.63);
 const tail=group(torso,.08,.67,-.664,'tail');
 const trail=new T.CatmullRomCurve3([
   vec(0,0,0),vec(.19,.06,-.174),vec(.48,.12,-.224),vec(.725,.298,-.196),
   vec(.795,.58,-.138),vec(.702,.74,-.064)
 ]);
 const tailR=snow?.164:mocha?.094:.119;
 const tailGeo=new T.TubeGeometry(trail,32,tailR,10,false);
 dye(tailGeo,(_x,_y,_z,i)=>{
   const u=Math.floor(i/11)/32;
   if(snow||night)return fur;
   if(mocha)return stripe;
   if(peach)return u>.79?stripe:u>.43?amber:cream;
   return u>.84?cream:(u>.56&&u<.68||u>.31&&u<.43)?stripe:fur;
 });
 // 两个连续形变由尾根向尾尖逐渐加大。节点和毛皮共用同一条曲线，不逐帧重建顶点。
 const tailOffsets=[[.087,-.11,.32],[-.102,.095,-.23]];
 tailGeo.morphTargetsRelative=true;
 tailGeo.morphAttributes.position=tailOffsets.map(([dx,dy,dz])=>{
   const values=new Float32Array(tailGeo.attributes.position.count*3);
   for(let j=0;j<values.length;j+=3){
     const f=(Math.floor(j/33)/32)**2;
     values[j]=f*dx;values[j+1]=f*dy;values[j+2]=f*dz;
   }
   return new T.BufferAttribute(values,3);
 });
 const plume=mesh(tail,tailGeo,shaded);
 const tailTip=bean(tail,mocha||peach?stripe:night?fur:cream,.702,.74,-.064,tailR,tailR,tailR);
 // 每只前掌的四块肉垫共享一次绘制。
 const pawGeometry=new T.BufferGeometry();
 const toes=[[0,-.159,-.031,.085,.033,.073],[-.078,-.144,.077,.034,.036,.038],
   [0,-.144,.108,.034,.036,.038],[.078,-.144,.077,.034,.036,.038]];
 const pawPositions=[],pawIndices=[];
 for(const [x,y,z,rx,ry,rz] of toes){
   const base=pawPositions.length/3,p=small.attributes.position;
   for(let i=0;i<p.count;i++)pawPositions.push(x+p.getX(i)*rx,y+p.getY(i)*ry,z+p.getZ(i)*rz);
   for(const i of small.index.array)pawIndices.push(base+i);
 }
 pawGeometry.setAttribute('position',new T.Float32BufferAttribute(pawPositions,3));
 pawGeometry.setIndex(pawIndices);pawGeometry.computeVertexNormals();
 const legs=[];
 for(const side of [-1,1])for(const front of [false,true]){
   const leg=group(pose,side*.282,.585,front?.246:-.51);
   const limb=bean(leg,peach&&front?(side===1?amber:stripe):fur,0,-.144,0,.167,.306,.174);
   if(milk&&side===-1&&front)limb.material=ink(cream);
   const paw=group(leg,0,-.4,.035,(front?'front':'rear')+(side===1?'Right':'Left'));
   bean(paw,boot,0,0,0,.169,.185,.203);
   // 踏步时脚掌始终朝下，起跳收脚后能看到粉色的肉垫。
   const pads=front?mesh(paw,pawGeometry,ink(pink)):bean(paw,pink,0,-.159,.026,.085,.033,.073);
   legs.push({leg,limb,paw,pads,side,front});
 }
 const neck=group(torso,0,.65,.333);
 const collar=mesh(neck,new T.TorusGeometry(.39,.074,10,30),ink(teal));
 collar.rotation.x=pi/2;
 collar.scale.y=.93;
 const bell=group(neck,0,-.03,.39,'bell');
 if(night){
   star(bell,0xffcb48,0,-.083,.026,.164);
   star(bell,0xfffefa,0,-.083,.064,.135);
 }else{
   bean(bell,0xffbe20,0,-.086,.002,.111,.111,.109,true);
   bean(bell,0x9e5129,0,-.107,.106,.022,.022,.009);
   curve(bell,0xd6801b,.009,[[-.1,-.081,.048],[0,-.081,.11],[.1,-.081,.048]]);
   bean(bell,0xfffaca,-.043,-.039,.092,.026,.019,.011,'light');
 }
 // 服装随项圈或背部移动，头饰始终随头部转动。
 const gear=group(outfit==='bag'||outfit==='cape'?torso:neck,0,0,0,'outfit');
 if(outfit==='scarf'){
   collar.material=ink(0xe94247);collar.scale.set(1.07,1,1.47);
   const stitch=mesh(gear,new T.TorusGeometry(.474,.017,6,32),ink(0xffc899),0,-.015,0);
   stitch.rotation.x=pi/2;stitch.scale.y=.94;
   bean(gear,0xff654a,-.354,-.017,.233,.137,.114,.126);
   for(const j of [0,1]){
     const ribbon=group(gear,-.367,-.01-j*.046,.187,'scarf'+j);
     const strip=mesh(ribbon,dye(new T.SphereGeometry(1,12,16),(_,y)=>
       y<-.46&&y>-.65||y<-.74?0xffdf8f:j?0xe83359:0xff5d40),shaded,0,-.315,0);
     strip.scale.set(.101,.391,.059);
   }
 }else if(outfit==='tie'){
   collar.material=ink(0xbb284f);
   gear.position.set(0,-.066,.416);
   for(const s of [-1,1]){
     const loop=bean(gear,0xff325c,s*.153,-.004,.013,.172,.129,.077,true);
     loop.rotation.z=.29*s;
     bean(gear,0xff8f89,s*.18,.019,.082,.071,.023,.013).rotation.z=s*.32;
   }
   bell.position.set(0,.024,.525);bell.scale.setScalar(.84);
 }else if(outfit==='bag'){
   // 身后可见的背带穿过肩胛，侧面的小包独立悬挂。
   for(const s of [-1,1])curve(gear,0x98582e,.038,[
     [-.391,-.037,s*.162],[-.287,.338,s*.225],[0,.445,s*.194],
     [.335,.31,s*.218],[.489,.097,s*.16]
   ]);
   const pouch=group(gear,.488,.118,0,'pouch');
   bean(pouch,0xb7542c,.003,-.08,.015,.157,.206,.261);
   bean(pouch,0xffbe51,.027,-.043,.031,.158,.202,.254);
   bean(pouch,0xe6782b,.049,.03,.035,.161,.107,.252);
   bean(pouch,0xffed86,.202,-.025,.061,.029,.053,.053,true);
   curve(pouch,0x844329,.02,[[0,.107,-.055],[0,.183,-.032],[0,.184,.088],[0,.104,.116]]);
 }else if(outfit==='cape'){
   collar.material=ink(0x6342b9);
   const rows=20,cols=24,positions=[],indices=[],colors=[];
   const c=new T.Color();
   for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
     const u=i/cols,v=j/rows,theta=(u-.5)*2.98;
     const r=.438+.172*v+.02*cos(u*8*pi)*v;
     positions.push(r*sin(theta),r*cos(theta)-.23*v*v,.313-1.098*v-.071*cos(theta*6)*v**5);
     c.set(j>=rows-1||i===0||i===cols?0xffcf59:j<=3?0x5832c4:0x5147c8);
     colors.push(c.r,c.g,c.b);
     const p=j*(cols+1)+i;
     if(j<rows&&i<cols)indices.push(p,p+1,p+cols+1,p+1,p+cols+2,p+cols+1);
   }
   const cloak=new T.BufferGeometry();
   cloak.setAttribute('position',new T.Float32BufferAttribute(positions,3));
   cloak.setAttribute('color',new T.Float32BufferAttribute(colors,3));
   cloak.setIndex(indices);cloak.computeVertexNormals();
   mesh(gear,cloak,shaded);
   for(const side of [-1,0,1]){
     const badge=star(gear,0xffe26c,side*.426,side?.309:.492,side?-.381:-.246,side?.09:.124);
     badge.rotation.set(-pi/2,side*.94,-side*.23);
   }
 }
 const scarfEnds=outfit==='scarf'?[gear.getObjectByName('scarf0'),gear.getObjectByName('scarf1')]:[];
 const pouch=gear.getObjectByName('pouch');

 const head=group(torso,0,1.073,.345,'head');
 const skull=new T.SphereGeometry(1,80,48);
 const pos=skull.attributes.position;
 for(let i=0;i<pos.count;i++){
   const y=pos.getY(i);
   pos.setX(i,pos.getX(i)*(1-.13*y));
   pos.setY(i,y<0?y*(1+.07*y):y);
 }
 skull.computeVertexNormals();
 const shade=new T.Color(fur),light=new T.Color(cream),mark=new T.Color(stripe),tip=new T.Color(),apricot=new T.Color(amber);
 dye(skull,(x,y,z)=>{
   const u=Math.abs(x);
   if(snow)return tip.copy(shade).lerp(mark,smoothstep(-y,.28,1)*.55);
   if(night)return tip.copy(shade).lerp(mark,smoothstep(-y,0,1));
   if(mocha){
     const mask=1.02-(x*x*1.47+(y+.15)**2*1.83+.055*cos(9*x));
     return tip.copy(shade).lerp(mark,smoothstep(Math.min(mask,z-.31),-.23,.25));
   }
   if(peach){
     const dark=Math.min(z+.15,-.16+.13*cos(4*y)-x,y+.31+.13*sin(9*x));
     const orange=Math.min(x-.19-.09*sin(5*y),y+.22-.11*cos(11*x),z+.42);
     return tip.copy(shade).lerp(mark,smoothstep(dark,-.06,.06))
       .lerp(apricot,smoothstep(orange,-.06,.06));
   }
   let bib=Math.max(-y-.34+.21*Math.exp(-x*x*5),Math.min(z-.57,.19-y*.44-u));
   if(milk)bib=Math.max(bib,Math.min(x+.18-.09*sin(y*5),z+.2));
   // 以连续边界混合花纹，斜视或缩小时避免棋盘状的色块。
   const brow=Math.max(Math.min(.088-u,y-.50),Math.min(.071-Math.abs(u-.32+.13*(1-y)),y-.61));
   const dash=Math.max(Math.min(.04-Math.abs(y-.09-.12*z),.52-z),
     Math.min(.044-Math.abs(y+.09-.1*z),.43-z));
   const patch=Math.max(Math.min(brow,z-.38),Math.min(dash,u-.8,z-.09),
     Math.min(-z-.4,y-.34,.038-Math.abs(sin(x*10))*.1));
   return tip.copy(shade).lerp(mark,milk?0:smoothstep(patch,-.042,.029)).lerp(light,smoothstep(bib,-.061,.061));
 });
 const face=mesh(head,skull,shaded);
 face.scale.set(.76,.555,.586);
 // 耳廓由宽到窄的椭圆截面构成，耳尖略向外弯。内耳与外耳一起转动。
 function earShell(tint){
   const sides=26, rings=20,vertices=[],indices=[];
   for(let j=0;j<=rings;j++){
     const v=j/rings;
     const r=Math.pow(1-v,.67)*Math.sqrt(1-.65*Math.exp(-40*(v-1)**2));
     for(let k=0;k<sides;k++){
       const a=2*pi*k/sides;
       vertices.push(.27*r*cos(a)+.104*v,.515*v,.175*r*sin(a)-.067*v);
       if(j<rings){
         const i=j*sides+k,next=j*sides+(k+1)%sides;
         indices.push(i,i+sides,next,next,i+sides,next+sides);
       }
     }
   }
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));g.setIndex(indices);
   g.computeVertexNormals();
   return dye(g,(x,y,z)=>{
     const v=y/.515;
     if(v>.16&&v<.86&&z+.067*v>.092*(1-v)**.4&&Math.abs(x-.104*v)<.20*(1-v)**.77)return v>.33?pink:0xffc9ac;
     return tint;
   });
 }
 const ears=[],eyes=[];
 const earGeometry=earShell(mocha||peach?stripe:fur);
 for(const s of [-1,1]){
   const ear=group(head,s*.427,.263,.001);
   const shell=mesh(ear,s===1&&peach?earShell(amber):earGeometry,shaded);
   shell.scale.set(s*(snow?1.09:1),mocha?1.18:night?1.09:snow?.92:1,1);
   if(snow){
     // 腮边的长毛与头转向，额头的白毛从帽沿旁探出。
     for(let j=0;j<2;j++){
       bean(head,fur,s*(.654-j*.04),-.08-j*.115,.038,.188,.101,.235).rotation.z=s*(.45-j*.39);
     }
     bean(head,fur,s*.088,.512,.081,.101,.137,.127).rotation.z=s*.84;
   }
   ears.push({ear,s});
   const lid=group(head,s*.296,.03,.532);
   lid.rotation.y=s*.297;
   const open=group(lid);
   bean(open,0xfff9e9,0,-.012,-.008,.156,.188,.066);
   bean(open,0x291b2d,0,0,.001,.151,.181,.077,true);
   const iris=group(open,0,0,0,s===1?'irisRight':'irisLeft');
   const pigment=s===1?irisRight||irisLeft:irisLeft;
   bean(iris,pigment||0x914726,0,pigment?-.012:-.071,.041,pigment?.135:.113,pigment?.156:.086,.043);
   bean(iris,0x24172b,0,.022,.039,pigment?.092:.115,pigment?.127:.143,.053);
   const glint=bean(iris,0xffffff,-.045,.079,.081,.048,.05,.017,'light');
   bean(iris,0xfff5cf,.057,-.034,.083,.024,.024,.011,'light');
   bean(iris,pigment?0xfffbe3:0xffcf83,-.019,-.122,.071,.034,.013,.009,'light');
   const closed=curve(lid,cocoa,.019,[[-.118,-.028,.049],[-.056,.021,.059],[0,.035,.06],[.057,.021,.059],[.118,-.028,.049]]);
   const blush=bean(head,0xff8983,s*.489,-.124,.445,.104,.052,.023);
   blush.rotation.y=s*.56;
   blush.rotation.x=.22;
   eyes.push({open,closed,iris,glint,blush,s});
   bean(head,mocha?0xcd987c:night?0x6c5e80:cream,s*.105,-.119,.555,.155,.119,.085);
   curve(head,cocoa,.012,[[0,-.12,.639],[s*.036,-.149,.643],[s*.081,-.147,.643],[s*.102,-.129,.642]]);
   for(const k of [-1,1]){
     const y=-.126+k*.04;
     curve(head,night?0xb0a0ca:0x62333d,.009,[[s*.552,y,.381],[s*.696,y+.011*k,.367],[s*.858,y+.043*k,.332]],5,6);
   }
 }
 const nose=bean(head,0xc95e62,0,-.077,.643,.063,.042,.038,true);
 bean(head,0xffbca6,-.014,-.063,.673,.024,.011,.009,'light');
 curve(head,cocoa,.011,[[0,-.103,.638],[0,-.115,.642],[0,-.129,.641]]);
 const jaw=bean(head,0x702637,0,-.164,.622,.061,.044,.016);
 const tongue=bean(head,0xff7485,0,-.163,.635,.052,.045,.018);
 const mouth=group(head,0,-.18,.862);
 mouth.name='mouth';
 if(hat==='gold'||hat==='crown'){
   const crown=group(head,0,.52,.04);crown.rotation.z=-.11;
   mesh(crown,new T.CylinderGeometry(.208,.188,.096,22),ink(0xffc22c,true));
   for(let i=0;i<5;i++){
     const a=i*2*pi/5;
     const x=.171*sin(a),z=.171*cos(a);
     mesh(crown,new T.ConeGeometry(.122,.197,5),ink(0xffd33e,true),x,.125,z);
     bean(crown,0xffec8a,x,.224,z,.027,.027,.027,true);
   }
   bean(crown,0xf64f69,0,.048,.219,.049,.055,.026,true);
 }else if(hat==='flower'||hat==='bow'){
   const clip=group(head,.401,.385,.303);
   clip.rotation.set(-.46,.35,-.28);
   if(hat==='flower'){
     for(let i=0;i<7;i++){
       const a=i*2*pi/7;
       const petal=bean(clip,i%2?0xff91b0:0xffbdc5,.101*sin(a),.101*cos(a),.022,.073,.115,.049);
       petal.rotation.z=-a;
     }
   }else{
     for(const s of [-1,1]){
       const bow=bean(clip,0xff4861,s*.128,.025,0,.126,.126,.068);
       bow.rotation.z=s*.28;
       bean(clip,0xff9293,s*.14,.058,.062,.066,.021,.014);
     }
   }
   bean(clip,0xffcb38,0,0,.078,.071,.072,.058,true);
 }

 // 翻滚期间接触地面的部位会从脚掌变为肩膀、耳朵和帽沿。
 // 仅此时计算几何支撑点，使用局部矩阵，不受外部玩法的高度、朝向或缩放影响。
 const jointMatrices=Array.from({length:10},()=>new T.Matrix4());
 function lowestPoint(node,depth=0){
   if(!node.visible||node===mouth)return Infinity;
   node.updateMatrix();
   const mat=jointMatrices[depth];
   if(depth)mat.multiplyMatrices(jointMatrices[depth-1],node.matrix);
   else mat.copy(node.matrix);
   let min=Infinity;
   if(node.isMesh){
     const v=node.geometry.attributes.position.array,e=mat.elements;
     for(let i=0;i<v.length;i+=3){
       let y=v[i]*e[1]+v[i+1]*e[5]+v[i+2]*e[9]+e[13];
       if(node===plume){
         for(let j=0;j<2;j++){
           const delta=node.geometry.morphAttributes.position[j].array;
           y+=node.morphTargetInfluences[j]*(delta[i]*e[1]+delta[i+1]*e[5]+delta[i+2]*e[9]);
         }
       }
       min=Math.min(min,y);
     }
   }
   for(const child of node.children)min=Math.min(min,lowestPoint(child,depth+1));
   return min;
 }
 // 一次性动作有各自的准备和收势。睡醒和坐姿允许被下一次互动打断。
 const down=vec(0,-1,0),axis=vec(0,0,0);
 const blend=(a,b,k)=>a+(b-a)*k;
 let phase=0,prev=-1,pickup=-10,holding=false,doze=0,seated=0,focusX=0,focusY=0;
 let trailing=0,lean=0;
 function update(t,pace=0,jump=0,carry=false,joy=0,behavior){
   const name=behavior?.action||'idle',a=Math.max(0,behavior?.age??t);
   const dt=clamp(t-prev,0,.1);
   prev=t;
   const cue=(key,duration,inTime=.32,outTime=.35)=>name===key?
     smoothstep(a,0,inTime)*(1-smoothstep(a,duration-outTime,duration)):0;
   const windowAt=(start,peak,end)=>smoothstep(a,start,peak)*(1-smoothstep(a,peak,end));
   const groom=cue('groom',3.6,.5,.54),bow=cue('stretch',2.6,.81,.67);
   const wave=cue('wave',2.4,.43,.48),rub=cue('rub',3,.41,.45);
   const sniff=cue('sniff',2.8,.62,.69),spin=cue('spin',2,.36,.4);
   const alert=cue('surprised',1.6,.16,.52),play=cue('pounce',1.4,.18,.34);
   const eat=cue('eat',3.2,.58,.83),drink=cue('drink',3.6,.72,.67);
   const roll=cue('roll',3.4,.53,.61),beg=cue('beg',3.2,.56,.62);
   const hunt=cue('hunt',4.2,.37,.51),knead=cue('knead',3.8,.53,.59);
   const hurt=cue('hurt',1.8,.29,.61),cheer=cue('cheer',2.6,.18,.52),hello=cue('hello',2.4,.48,.61);
   const hopUp=cheer*(windowAt(.23,.65,1.08)+.74*windowAt(1.29,1.64,2.02));
   const build=cheer*(windowAt(0,.2,.37)+windowAt(.93,1.15,1.39)+.68*windowAt(1.9,2.1,2.41));
   const turnOver=pi*(smoothstep(a,.36,1.54)+smoothstep(a,1.84,3.03));
   const angle=roll?turnOver:0;
   const faceUp=.5*(1-cos(angle));
   const feed=(eat+drink)*(1-clamp(jump,0,1)),bite=eat*.5*(1+cos(a*10.9));
   const lap=drink*(.5+.5*cos(a*16.3))**2,swallow=eat*windowAt(2.37,2.69,3.17);
   const pawing=sin(a*8.2),reach=beg*(.54+.46*cos(a*6.3)),stalk=hunt*windowAt(.54,1.54,2.5);
   const catchBug=hunt*windowAt(1.79,2.32,2.85),follow=hunt*windowAt(2.8,3.25,3.99);
   const nuzzle=hello*windowAt(.19,1.24,2.18);
   const wake=1-Math.exp(-dt*8);
   doze=name==='nap'?smoothstep(a,0,1.05):doze*(1-wake);
   seated=name==='sit'?smoothstep(a,0,.71):seated*(1-wake);
   const sit=seated,lower=beg*.78+feed*.46+knead*.43+roll*.51+stalk*.49+hurt*.26;
   const nap=doze,quiet=1-nap;
   const speed=clamp(pace+.93*spin,0,1)*quiet,happy=clamp(joy,0,1)*quiet;
   const hop=play*windowAt(.28,.63,.99);
   const crouch=play*(windowAt(0,.2,.38)+.78*windowAt(.84,1,1.37));
   const air=clamp(jump+hop+hopUp+catchBug,0,1);
   const turn=name==='spin'?smoothstep(a,.12,1.9)*pi*2:0;
   const dance=sin(a*6.4),breath=sin(t*(name==='nap'?2.45:3));
   const sniffBeat=sniff*Math.pow(.5+.5*sin(a*9.2),2);
   // 洗脸分为两轮。爪子先挨到舌尖，再绕着脸颊擦到耳根，最后放回嘴边。
   const wash=(a+.86)%1.28;
   const wipe=groom*smoothstep(wash,.34,.77)*(1-smoothstep(wash,.86,1.27));
   const lick=groom*(1-smoothstep(wash,.21,.45))*Math.pow(sin(wash*15),2);
   const yawn=bow*windowAt(.5,1.28,2.25);
   const surprise=alert*windowAt(0,.19,.53);
   const watch=quiet*(1-groom)*(1-rub)*(1-bow)*(1-feed)*(1-roll)*(1-hurt);
   const x=watch*clamp(behavior?.lookX??(hunt*sin(a*2.5)),-1,1);
   const y=watch*clamp(behavior?.lookY??(hunt*(.35+.65*sin(3*a))+.49*beg),-1,1);
   focusX+=wake*(x-focusX);focusY+=wake*(y-focusY);
   trailing+=(1-Math.exp(-dt*5.8))*(speed+.54*air-trailing);
   lean+=(1-Math.exp(-dt*7))*(focusX-lean);
   if(carry&&!holding)pickup=t;
   holding=carry;
   phase+=dt*(8+7*speed);
   const walk=speed*(1-air),step=sin(phase),bounce=step*step;
   const dip=sin(pi*clamp((t-pickup)/.54,0,1))*(carry?1:0);
   pose.position.set(.069*rub*dance+.19*catchBug*focusX+.68*sin(angle)-.28*faceUp,
     .46*hop+.071*surprise+.62*hopUp+.29*catchBug,.33*hop+.13*crouch+.225*catchBug+.077*nuzzle);
   pose.rotation.set(0,turn,angle);
   torso.position.y=(.054*bounce-.018)*walk+.012*breath+.047*happy*Math.abs(sin(t*10))-.032*dip;
   torso.rotation.z=.04*walk*step-.082*wave+.064*rub*dance-.074*knead*pawing+.13*hopUp*cos(a*5);
   body.scale.set(.475+.074*nap+.05*lower,.44+.011*breath-.106*nap-.034*crouch-.081*lower,
     .63+.054*bow-.112*sit+.04*lower);
   body.position.y=.63-.28*nap-.065*bow-.118*crouch-.046*sniff-.234*lower-.123*sit-.109*build;
   body.rotation.x=.435*bow+.115*sniff-.12*hop-.458*sit+.162*feed-.196*hopUp;
   neck.position.y=.65-.273*nap-.254*bow-.16*crouch-.15*sniff-.047*groom
     -.295*lower-.108*feed-.132*build+.061*sit;
   neck.position.z=.333+.13*bow+.079*sniff+.12*feed+.1*beg-.092*sit;
   neck.rotation.x=.26*bow+.23*nap+.09*sniff+.21*feed-.054*sit;
   bell.rotation.z=.27*walk*step+.08*sin(4*t)+.31*rub*dance+.18*wave*sin(11*a)
     +.35*(focusX-lean)+.24*knead*pawing+.37*hopUp*sin(a*7);
   head.rotation.x=-.43+.061*walk*cos(2*phase)+.51*dip+(carry?.056:0)-.065*air
      -.2*focusY+.175*nap+.139*bow-.124*yawn+.385*sniff+.064*sniffBeat
      +.32*groom-.18*wipe+.052*lick-.13*surprise+.18*crouch-.06*rub
      +.76*feed+.085*bite+.06*lap-.25*swallow+.18*hurt-.13*beg-.06*sit+
      .09*knead*pawing*pawing+.17*nuzzle-.107*hopUp-.145*catchBug+.42*faceUp;
   head.rotation.y=.065*sin(t*1.6)*(1-walk)*quiet+.041*walk*step+.35*focusX
      +.146*nap+.08*groom-.27*wipe+.133*rub*dance+.68*spin+.071*sniff*sin(a*5)
      +.072*eat*sin(a*6.3)+.15*hunt*focusX+.093*hello*sin(a*5)-.153*hurt;
   head.rotation.z=.04*sin(t*1.82)+.092*happy*sin(t*8)+.152*nap-.19*wave
      +.246*rub*dance-.171*wipe+.33*alert*smoothstep(a,.17,.53)-.094*spin
      +.146*beg*sin(a*4.8)+.141*sit*sin(t*1.71)+.19*swallow+.126*hello-.156*follow
      +.15*cheer*sin(a*8.1)+.084*roll*sin(a*8);
   head.position.y=1.073+.014*breath-.11*dip-.453*nap-.32*bow-.196*crouch-.24*sniff
      -.051*sniffBeat-.126*groom+.086*wipe-.033*lick+.052*alert-.057*rub*cos(a*12.8)
      -.306*lower-.196*feed-.051*bite-.031*lap+.06*swallow+.032*sit-.052*knead*pawing*pawing
      -.101*hurt-.058*nuzzle-.168*build+.046*catchBug;
   head.position.z=.345+.052*dip+.15*nap+.203*bow+.148*sniff+.03*sniffBeat+.087*rub+
     .201*feed-.156*sit+.124*beg+.237*nuzzle+.057*knead+.04*stalk+.076*roll;
   // 伸懒腰时抬高后腰和尾根，趴下时尾巴顺着地面绕回身侧。
   tail.position.y=.67-.386*nap+.161*bow-.1*crouch-.181*lower-.198*sit-.098*build;
   const wrapped=clamp(nap+roll+.86*sit+.55*hurt,0,1);
   tail.rotation.y=blend(.29*sin(t*2.8+.12*step)+.16*walk-.23*air+.46*spin-.24*lean,-.19,wrapped);
   tail.rotation.x=blend(.21+.11*sin(3.5*t)-.31*trailing+.12*happy-.3*bow,1.58,wrapped);
   tail.rotation.z=blend(-.25+.21*cos(3.4*t)+.11*happy*sin(10*t)+.36*bow+
     .35*alert+.185*(rub+wave)*sin(a*10)+.154*stalk*sin(14*a)+.171*cheer,.032*sin(t*4.1),wrapped);
   const flick=(.39+.35*trailing+.24*stalk+.16*cheer)*(1-.76*wrapped)*sin(t*3.25-.8+step*.23+.64*lean);
   const flex=plume.morphTargetInfluences;
   flex[0]=Math.max(0,flick);flex[1]=Math.max(0,-flick);
   tailTip.position.set(.702,.74,-.064);
   for(let i=0;i<2;i++){
     const delta=tailOffsets[i];
     tailTip.position.x+=delta[0]*flex[i];tailTip.position.y+=delta[1]*flex[i];tailTip.position.z+=delta[2]*flex[i];
   }
   for(const {leg,limb,paw,pads,front,side} of legs){
     const d=side*(front?1:-1),swing=d*walk*step;
     const lift=walk*Math.max(0,d*cos(phase));
     leg.position.y=.585+.09*lift-.039*swing*swing-.28*nap-.12*crouch+(front?-.153:.085)*bow;
     leg.rotation.set(-.56*swing+(front?-.89:.76)*air,0,side*(.08*lift+.21*air+.16*happy));
     paw.position.set(0,-.4,.035);
     paw.rotation.set(-leg.rotation.x*.48,0,0);
     const settle=(front?-.057:.26)*sit+.168*lower+.103*build;
     leg.position.y-=settle;
     paw.position.y+=settle;
     paw.position.z+=front?.23*feed+.11*knead+.128*stalk+.129*nuzzle-.1*sit:.27*sit+.143*lower;
     paw.position.x+=side*((front?.06:.14)*sit+.096*lower);
     const rest=nap+bow+crouch;
     if(rest>0){
       // 前掌向前平铺，后掌在腹下折叠，掌底贴着地面。
       paw.position.x=side*(.103*nap+.117*bow+.07*crouch);
       paw.position.y+=(front?.171:-.078)*bow+.28*nap+.119*crouch;
       paw.position.z+=(front?.817:-.115)*bow+(front?.478:.127)*nap+.125*crouch;
       paw.rotation.x-=.46*(bow+nap);
     }
     if(front&&side===1){
       const greeting=sin(a*11.2);
       paw.position.x+=wave*(.461+.113*greeting)-.104*groom+.298*wipe;
       paw.position.y+=wave*(.87+.054*cos(a*11.2))+.521*groom+.421*wipe;
       paw.position.z+=.682*wave+.702*groom-.104*wipe;
       paw.rotation.x-=2.1*wave+1.79*groom;
       paw.rotation.z+=.58*greeting*wave+.42*wipe;
     }
     if(front){
       const press=knead*Math.max(0,side*pawing);
       const ask=side===1?reach:.29*beg;
       paw.position.y+=.206*press+.165*ask+.269*cheer+.082*cheer*sin(9*a+side);
       paw.position.z+=.098*press+.464*beg+.225*ask+.211*cheer;
       paw.position.x+=side*(.136*cheer+.074*hopUp);
       paw.rotation.x-=1.02*ask+.4*press+cheer*(1.37-.84*hopUp);
       if(side===1){
         paw.position.y+=.222*follow;
         paw.position.z+=.438*follow;
         paw.rotation.x-=.92*follow;
       }
     }
     if(roll>0){
       paw.position.z+=roll*(front?.222:-.057);
       paw.position.y+=roll*(.136+.093*side*sin(a*12+(front?0:pi)));
       paw.position.x+=roll*side*.157;
       paw.rotation.x-=roll*(1.14+.47*side*sin(a*11));
     }
     pads.visible=air>.06||walk>.01||paw.rotation.x<-.11||roll>.01||leg.rotation.z*side>.06;
     // 支撑脚向后蹬时补偿髋部旋转，另一只脚再抬起。
     if(walk>0){
       const foot=-.4*cos(leg.rotation.x)-.035*sin(leg.rotation.x);
       leg.position.y+=walk*(.598+.091*lift+(-.4-foot)-leg.position.y);
     }
     // 前臂随着腕部轨迹伸展。用肩与腕的中点保持关节连续。
     axis.copy(paw.position);axis.z-=.035;
     limb.position.copy(axis).multiplyScalar(.39);
     limb.scale.y=.306+.47*(axis.length()-.4);
     limb.quaternion.setFromUnitVectors(down,axis.normalize());
   }
   for(const {ear,s} of ears){
     const twitch=Math.pow(Math.max(0,sin(t*1.54+s*1.8)),24);
     ear.rotation.z=-s*(.104+.23*twitch+.064*walk*cos(2*phase)+.155*happy+
       .36*nap+.12*yawn+.28*wipe*(s===1?1:0)-.19*alert+.112*rub*sin(a*9+s)+
       .86*hurt+.39*roll+.152*bite+.046*lap-.161*stalk+.19*hopUp+.12*(focusX-lean)*s);
     ear.rotation.x=-.12-.17*air-.09*walk+.053*sin(t*2.35+s)-.34*nap+.18*alert-.15*bow+
       .16*hunt-.307*hurt-.333*roll+.085*hello+.101*cheer*sin(10*a+s);
     ear.rotation.y=.18*focusX+.14*sin(a*7+s)*sniff+.37*hunt*focusX+.14*beg*s;
   }
   const blink=smoothstep(sin(t*1.87+.56*sin(t*1.23)),.986,1)*(1-alert)*(1-hunt);
   const waveSmile=wave*.87*(behavior?.greeting?smoothstep(a,.82,1.08):1);
   const smile=clamp(happy*1.8+.94*rub+waveSmile+.86*yawn+wipe+.98*swallow+.92*cheer+
     .94*faceUp+.86*nuzzle+.83*knead*windowAt(.94,1.86,3.18),0,1);
   const close=Math.max(nap,smile,.83*groom+.13*lick,.47*drink+.19*lap,.27*eat+.32*bite,.47*hurt);
   const warmth=smile+.23*groom+.36*nap+.41*beg+.29*hello;
   for(const {open,closed,iris,glint,blush,s} of eyes){
     const shut=close>.79;
     closed.visible=shut;open.visible=!shut;
     closed.scale.y=nap>.48?-.66:1;
     open.scale.y=(1-.96*blink)*(1-.93*close+.18*alert-.26*sniffBeat+.118*(beg+hunt));
     open.scale.x=1+.1*alert+.071*beg;
     open.rotation.z=-s*.214*hurt;
     iris.position.x=.04*focusX+.019*spin-.018*s*sniff-.013*s*groom-.009*s*hello;
     iris.position.y=.032*focusY-.024*sniff-.021*groom+.01*alert+.019*beg-.028*hurt-.014*feed;
     iris.scale.setScalar(1+.064*alert-.08*play+.06*stalk+.052*beg);
     glint.scale.x=.048+.012*alert+.008*play+.023*beg+.014*stalk;
     blush.scale.set(.104+.024*warmth,.052+.018*warmth,.023+.01*warmth);
   }
   const gape=clamp(.86*happy+yawn+.69*alert+.61*wave+.37*rub+.49*lick+.79*cheer+
     .71*bite+.59*lap+.41*faceUp+.21*hello+.31*reach,0,1)*quiet;
   jaw.visible=!carry&&gape>.1;
   jaw.scale.y=.012+.051*gape;jaw.position.y=-.139-.043*gape;
   tongue.visible=!carry&&gape>.11&&alert<.34;
   tongue.scale.y=.022+.021*gape+.044*lick+.056*lap;
   tongue.position.set(.014*lick,-.146-.066*gape-.036*lick-.054*lap,.635+.038*lick+.055*lap);
   nose.scale.x=.063+.008*sniffBeat+.005*bite+.006*nuzzle;
   const tug=trailing-speed,flutter=sin(phase-.7)*trailing;
   if(outfit==='scarf'){
     for(let j=0;j<2;j++){
       const end=scarfEnds[j];
       end.rotation.set(.69+.37*j+.62*trailing+.137*sin(t*5-j)+.15*flutter,
         -.12*j,-1.07+j*.28+.1*breath-.19*lean-.21*nap);
     }
   }else if(outfit==='bag'||outfit==='cape'){
     gear.position.copy(body.position);
     gear.rotation.set(body.rotation.x+.085*flutter+.16*tug,0,.03*breath-.066*lean);
     gear.scale.set(body.scale.x/.475,body.scale.y/.44,body.scale.z/.63);
     if(pouch)pouch.rotation.set(.14*flutter+.09*breath,0,.166*tug+.061*step*walk);
   }else if(outfit==='tie'){
     gear.rotation.z=.078*sin(t*3)+.077*step*walk+.145*hopUp;
   }
   if(roll>0)pose.position.y-=lowestPoint(pose);
 }
 update(0);
 return {root,mouth,update};
}
