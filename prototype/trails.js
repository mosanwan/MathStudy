// 三岛自由探索。所有物件只负责显示，入口、碰撞和拾取由游戏管理。
function makeTrails3D(world,night=false) {
  const T=THREE, pi=Math.PI, tau=2*pi, sin=Math.sin, cos=Math.cos;
  const map=new T.Group();
  map.name='洞庭三岛';world.add(map);
  const light=new T.MeshLambertMaterial(),paint=new T.MeshBasicMaterial();
  const ground=new T.MeshLambertMaterial({vertexColors:true});
  const water=new T.MeshBasicMaterial({vertexColors:true});
  if(night){
    ground.color.set(0x4f78ff);light.color.set(0xbdbfff);
    paint.color.set(0x7887c5);water.color.set(0x404a87);
  }
  const pose=new T.Object3D(),color=new T.Color();
  const sphere=new T.SphereGeometry(1,12,8),bud=new T.SphereGeometry(1,7,5);
  const disk=new T.CircleGeometry(1,16).rotateX(-pi/2);
  const pad=new T.CircleGeometry(1,20,.18,tau-.36).rotateX(-pi/2);
  const box=new T.BoxGeometry(),pole=new T.CylinderGeometry(1,1,1,12);
  const cap=new T.SphereGeometry(1,24,8,0,tau,0,pi/2);
  const ear=new T.ConeGeometry(1,1,12);
  const arch=new T.TorusGeometry(1,.104,8,32,pi);
  const starPath=new T.Shape();
  for(let j=0;j<10;j++){
    const r=j%2?.53:1,a=j*pi/5;
    if(j)starPath.lineTo(r*sin(a),r*cos(a));else starPath.moveTo(0,1);
  }
  starPath.closePath();
  const star=new T.ExtrudeGeometry(starPath,{depth:.20,bevelSize:.065,bevelThickness:.07,bevelSegments:2});
  let seed=9029;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const pick=list=>list[Math.floor(rand()*list.length)];
  // 按岛分批。远处的树林和房屋能被视锥剔除，同时复用同一套低面数几何。
  let zone;
  const parts=new Map();
  function start(name,x) {
    zone=new T.Group();zone.position.x=x;zone.name=name;map.add(zone);
  }
  function stamp(shape,c,x,y,z,sx,sy,sz,rx=0,ry=0,rz=0){
    pose.position.set(x,y,z);pose.scale.set(sx,sy,sz);
    pose.rotation.set(rx,ry,rz,'YXZ');pose.updateMatrix();
    if(!parts.has(shape))parts.set(shape,[]);
    parts.get(shape).push([pose.matrix.clone(),c]);
  }
  function finish(){
    for(const [geo,items] of parts){
      const mesh=new T.InstancedMesh(geo,geo===disk?paint:light,items.length);
      items.forEach(([mat,c],i)=>{mesh.setMatrixAt(i,mat);mesh.setColorAt(i,color.set(c))});
      zone.add(mesh);
    }
    parts.clear();
  }
  const ball=(...a)=>stamp(sphere,...a),bean=(...a)=>stamp(bud,...a);
  const plank=(...a)=>stamp(box,...a);
  const post=(c,x,y,z,r,h)=>stamp(pole,c,x,y,z,r,h,r);
  const mark=(c,x,y,z,w,d,a=0)=>stamp(disk,c,x,y,z,w,1,d,0,a);
  const badge=(x,y,z,s)=>stamp(star,0xffdc75,x,y,z,s,s,s,-.42);
  const wood=0xac6749,milk=0xfff4d0,pink=0xff9fb2;

  // 由内向外铺设草坡、奶油色沙岸和浅水色带，平地 y=0。
  function shore(name,rings,material){
    const vertices=[],colors=[],faces=[],count=4*11;
    rings.forEach(([w,d,r,y,c],j)=>{
      color.set(c);
      for(let i=0;i<count;i++){
        const k=Math.floor(i/11),a=(k+(i%11)/10)*pi/2;
        const x=(w-r)*(k===0||k===3?1:-1),z=(d-r)*(k<2?1:-1);
        vertices.push(x+r*cos(a),y,z+r*sin(a));colors.push(color.r,color.g,color.b);
        const p=j*count+i,q=j*count+(i+1)%count;
        if(j)faces.push(p-count,q-count,p,q-count,q,p);
        else if(i>0&&i<count-1)faces.push(0,i+1,i);
      }
    });
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    geo.setIndex(faces);geo.computeVertexNormals();
    const mesh=new T.Mesh(geo,material);mesh.name=name;zone.add(mesh);
  }
  function meadow([center,grass,edge]){
    shore('草地',[
      [3.8,2.6,1,0,center],[6.68,4.71,1.15,0,grass],[7.58,5.43,1.28,0,grass],
      [7.73,5.58,1.43,-.065,grass],[7.84,5.69,1.54,-.24,edge],
      [7.79,5.64,1.49,-.30,0xc79963],[7.76,5.61,1.46,-.37,0xffd894],
      [7.7,5.55,1.4,-.64,0xe9b17e],[7.55,5.4,1.25,-.92,0xbb785c]
    ],ground);
    shore('浅滩',[
      [7.52,5.37,1.32,-.72,0x2a9eab],[7.89,5.74,1.69,-.72,0x5fdacd],
      [8.15,6,1.95,-.72,0xcafbe0],[8.24,6.09,2.04,-.72,0x88efda],
      [9.15,7,2.95,-.72,0x69dede],[10.69,8.54,4.49,-.72,0x54c5e0]
    ],water);
  }
  function bloom(x,y,z,r,c){
    for(let i=0;i<5;i++){
      const a=tau*i/5;
      bean(c,x+r*.6*sin(a),y+r*.36*cos(a),z-r*.53*cos(a),r*.44,r*.41,r*.44);
    }
    bean(0xffbe56,x,y+r*.16,z+r*.18,.41*r,.36*r,.41*r);
  }
  function bush(x,z,r,c){
    mark(0x80bc79,x,.012,z,r,.73*r);
    ball(0x50ab7b,x,r*.27,z,r,r*.58,r*.73);
    ball(c,x-r*.32,r*.48,z+.04,r*.62,r*.57,r*.61);
    ball(0x9fdd78,x+r*.39,r*.35,z+.16,r*.61,r*.48,r*.54);
    bloom(x-r*.24,r*.93,z+r*.39,r*.24,0xfff4bf);
  }
  const canopies=[
    [0xee8aa8,0xffacc6,0xffcbd3],[0x78be69,0xa8dc6d,0xc0e67b],[0xffad61,0xffcb64,0xffde88]
  ];
  function tree(x,z,s,index){
    const [deep,mid,hi]=canopies[index];
    mark(0x88bf76,x-.1,.012,z,1.05*s,.79*s);
    post(wood,x,.75*s,z,.18*s,1.61*s);
    for(const d of [-1,1])stamp(pole,0xba7750,x+d*.22*s,1.27*s,z,.105*s,.88*s,.1*s,0,0,-.71*d);
    for(const [dx,y,dz,r,c] of [[0,1.77,0,1,deep],[-.59,1.95,.1,.72,mid],[.63,1.94,0,.72,mid],
      [.11,2.34,-.1,.88,hi],[-.02,2.05,.53,.69,mid]])
      ball(c,x+dx*s,y*s,z+dz*s,r*s,r*s*.94,r*s);
    for(const [dx,y,dz] of [[-.72,2.16,.75],[.67,2.36,.60],[.12,2.80,.65],[-.1,2.05,1.19]]){
      if(index===1)ball(0xff8482,x+dx*s,y*s,z+dz*s,.14,.15,.14);
      else bloom(x+dx*s,y*s,z+dz*s,.15*s,milk);
    }
    bush(x-.47*s,z+.18*s,.55*s,0x75c67d);
  }
  function lily(x,z,r,open){
    const a=rand()*tau;
    mark(0x3cafb6,x,-.673,z+.08,r*1.04,r*.92,a);
    stamp(pad,pick([0x65c084,0x8bda7c,0x94dc91]),x,-.625,z,r,1,.89*r,0,a);
    for(let i=1;i<=4;i++){
      const b=a+i*tau/5;
      mark(0xb1e89b,x+.46*r*cos(b),-.62,z-.46*r*sin(b),.29*r,.014,b);
    }
    if(!open)return;
    for(let i=0;i<10;i++){
      const b=i*pi/5,t=i%2,dist=(t?.22:.35)*r;
      bean(t?0xffdfe7:0xff92b2,x+dist*sin(b),-.5+t*.12,z+dist*cos(b),r*.25,r*.15,r*.4,t?-.9:-.4,b);
    }
    bean(0xffc363,x,-.31,z,.16*r,.08,.16*r);
  }
  function garden(index){
    const accent=[0xff9fbc,0xffaa91,0xa9b7ff][index];
    for(let i=0;i<65;i++){
      const x=rand()*14.6-7.3,z=rand()*9.9-4.95;
      const col=pick([[0xd6f4bb,0x99dc99],[0xe6ef98,0xb1da75],[0xf9ecad,0xc8de82]][index]);
      mark(col,x,.004,z,.06+rand()*.07,.045,.28);
      if(i%3===0)mark(col,x+.16,.004,z-.025,.047,.032);
    }
    // 松散的石子小径沿着桥面延伸，中心留给光圈、猫和收集物。
    for(const sign of [-1,1]){
      if((!index&&sign<0)||(index===2&&sign>0))continue;
      for(let j=0;j<8;j++){
        const x=sign*(7.02-.70*j),z=.19*sin(j*1.33)+.06;
        const c=j%2?0xf6dfaa:0xf8e7b7;
        mark(c,x,.009,z,.31,.23,.23*sign);
        mark(c,x+.13,.009,z+.4,.145,.095,-.35);
      }
    }
    for(const d of [-1,1]){
      tree(d*6.38,-4.44,.78+.11*rand(),index);
      bush(d*7.08,-3.24,.56,0x80c773);
      bush(d*6.96,3.52,.53,0x87ce71);
      for(let i=0;i<12;i++){
        const x=(i-5.5)*1.13+rand()*.22,z=d*(4.85+rand()*.39);
        const h=.165+.145*rand();
        for(const dir of [-1,1])bean(0x7ebf60,x+dir*.07,h*.48,z,.06,h*.68,.065,.22,0,-dir*.67);
        bloom(x+.18,.10,z,.105+rand()*.09,i%3===0?milk:accent);
      }
      for(let i=0;i<8;i++){
        const x=(i-3.5)*2.28+rand()*.64,z=d*(6.35+rand()*1.89);
        lily(x,z,.34+rand()*.34,(i+index)%3===0);
      }
      for(let i=0;i<5;i++){
        const x=d*(8.41+rand()*1.65),z=(i%2?-1:1)*(3.25+rand()*2.28);
        lily(x,z,.31+rand()*.33,i===2);
      }
    }
  }
  function lantern(x,y,z,s,c){
    post(0x98604d,x,y,z,.22*s,.92*s);
    ball(c,x,y,z,.36*s,.4*s,.36*s);
    ball(0xffeb9c,x,y,z,.38*s,.126*s,.38*s);
    post(0xe86b51,x,y-.56*s,z,.07*s,.28*s);
  }
  function cottage(){
    const x=4,z=-4.72;
    mark(0x87c573,x,.018,z,1.67,1.06);
    stamp(pole,0xffe2ad,x,.68,z,1.26,1.28,.93);
    stamp(pole,0xc47857,x,.14,z,1.29,.17,.95);
    stamp(cap,0xfa8880,x,1.18,z,1.55,1.04,1.17);
    stamp(pole,0xda675e,x,1.18,z,1.55,.14,1.17);
    for(const d of [-1,1]){
      stamp(ear,0xef726f,x+d*.92,2.05,z,.51,.96,.48,0,0,-.21*d);
      stamp(ear,0xffbdad,x+d*.92,2.08,z+.23,.28,.63,.27,0,0,-.21*d);
      ball(0x603d42,x+d*.5,1.89,z+.83,.089,.123,.095);
      ball(milk,x+d*.5-.022,1.955,z+.9,.033,.033,.03);
      ball(0xffc3b7,x+d*.74,1.72,z+.88,.14,.074,.075);
      ball(wood,x+d*.86,.72,z+.68,.232,.26,.119);
      ball(0xffdf66,x+d*.86,.72,z+.74,.181,.195,.124);
    }
    ball(0x8a4650,x,1.82,z+.97,.102,.071,.065);
    ball(wood,x,.38,z+.91,.57,.72,.088);
    ball(0x6d454a,x,.36,z+.96,.46,.62,.09);
    ball(0xffbd84,x,.054,z+1.08,.57,.103,.23);
    bloom(x-1.12,1.53,z+.71,.24,milk);
    bush(x+1.37,z+.31,.56,0x7ad586);
  }
  function market(){
    const x=-4,z=-4.69;
    mark(0x90bf72,x,.018,z,1.94,1.08);
    plank(0x864e70,x,.83,z-.52,2.7,1.63,.16);
    for(const d of [-1,1])post(wood,x+d*1.25,.89,z+.41,.089,1.84);
    plank(0xed8468,x,.35,z+.23,2.84,.65,.85);
    plank(0xffdc92,x,.69,z+.23,3.07,.13,1.01);
    for(let i=-4;i<=4;i++){
      const u=x+i*.365,c=i%2?0xffecd0:0xe76d88;
      plank(c,u,1.88,z,.366,.15,1.87,.36);
      ball(c,u,1.54,z+.861,.182,.177,.127);
    }
    for(const i of [-1,0,1])badge(x+i*.84,.36,z+.67,.146);
    for(const i of [-1,1]){
      post(wood,x+i*1.43,1.4,z+.93,.035,.5);
      lantern(x+i*1.43,1.035,z+.93,.79,0xff6b51);
      ball(0xffcf72,x+i*.69,.82,z+.57,.21,.22,.20);
      ball(0xff8067,x+i*.39,.82,z+.57,.18,.25,.18);
    }
    badge(x,2.14,z+.3,.43);
    for(const d of [-1,1])ball(0x9d5460,x+d*.10,2.145,z+.425,.034,.051,.034);
    bush(x-1.58,z,.41,0x89d66f);
  }
  function lotusGate(){
    const z=-3.67;
    mark(0x8acb78,0,.011,z,2.18,.67);
    for(const d of [-1,1]){
      post(0x458e71,d*1.48,.39,z,.16,.81);
      post(0xf6cb75,d*1.48,.58,z,.188,.15);
      bush(d*1.56,z,.68,0x74d796);
      for(let i=0;i<3;i++)ball(0x5cbb86,d*(1.72+.28*i),.43,z-.04,.15,.71-i*.08,.24,0,.1,-d*(.42+.34*i));
      lantern(d*1.06,1.21,z,.48,0xff8797);
    }
    stamp(arch,0x40a68c,0,.75,z,1.48,1.45,1.37);
    stamp(arch,0xffdc87,0,.75,z+.064,1.32,1.28,1.19);
    for(const d of [-1,1])bloom(d*1.28,1.58,z+.19,.25,milk);
    for(let i=-2;i<=2;i++){
      const a=i*.62;
      ball(i%2?0xff7fa3:0xffa7c8,.62*sin(a),2.13+.39*cos(a),z+.23,.302,.69,.24,.08,0,-a);
    }
    for(const d of [-1,1])ball(0xffdae3,d*.3,2.16,z+.44,.22,.51,.17,-.2,0,-d*.88);
    bloom(0,2.1,z+.61,.25,0xffdc7e);
  }
  function harbour(){
    const z=-3.97;
    for(let i=0;i<9;i++)plank(i%2?0xd79261:0xe6aa75,0,-.09,z+.42-i*.39,3.6,.208,.378);
    for(const d of [-1,1]){
      post(wood,d*1.44,.68,z,.145,2.1);
      post(0xffdf96,d*1.44,1.62,z,.163,.14);
      post(wood,d*1.44,-.14,z-2.68,.16,1.61);
      ball(0xfbf3ce,d*1.44,.68,z-2.68,.19,.11,.19);
    }
    plank(0xa9674d,0,1.46,z,3.45,.38,.36);
    plank(0x60bec0,0,1.71,z,3.59,.18,.58);
    // 双色锦鲤木牌。
    for(const d of [-1,1])ball(0xf08066,1.05,1.48+d*.21,z+.32,.45,.24,.11,0,0,.57*d);
    ball(0xff9759,-.14,1.54,z+.34,1.09,.68,.33);
    ball(0xffe8c5,-.26,1.34,z+.47,.9,.443,.27);
    ball(0xfe965a,-.23,1.61,z+.526,.98,.42,.276);
    for(const s of [-1,1]){
      ball(0x613e45,-.43+s*.25,1.86,z+.754,.087,.104,.075);
      ball(milk,-.46+s*.25,1.909,z+.81,.029,.029,.026);
      ball(0xffaca1,-.43+s*.32,1.71,z+.771,.121,.065,.049);
    }
    ball(0xad544a,-.43,1.72,z+.813,.078,.046,.044);
    ball(0xf17250,.31,1.44,z+.77,.27,.151,.084,0,0,.23);
    ball(0xffcc7c,.17,2.12,z+.38,.36,.18,.13);
    for(const d of [-1,1])lantern(d*1.43,1.07,z+.27,.61,0x71dce1);
    for(const d of [-1,1])bush(d*2,z-.44,.55,0x81d8a9);
  }
  function bridge(cx){
    start('木栈桥',cx);
    plank(0x95594a,0,-.149,0,7.12,.296,4.03);
    for(let i=0;i<13;i++){
      const x=(i-6)*7.1/13;
      plank([0xffcd81,0xeeb479,0xf4bf78][i%3],x,-.048,0,7.1/13-.017,.118,4.04);
      for(const d of [-1,1])mark(0x915a46,x,.014,d*1.78,.052,.052);
      mark(0xd69b63,x+.141,.014,rand()*1.76-.88,.024,.18+rand()*.30);
    }
    for(const d of [-1,1]){
      const z=d*2.08;
      for(let i=-2;i<=2;i++){
        const x=i*1.7,h=d<0?.87:.62;
        post(0x965444,x,(h-.84)/2,z,.138,h+.84);
        post(0xffd190,x,h-.10,z,.164,.14);
        post(0xbf724a,x,h+.012,z,.158,.096);
        if(d<0&&Math.abs(i)===2)lantern(x,h+.32,z,.66,cx<0?0xff908d:0x6bd7da);
        if(i===2)continue;
        for(const side of [-1,1])plank(0xffcc87,x+.85+side*.423,h-.306,z,.904,.093,.107,0,0,.22*side);
      }
    }
    for(const side of [-1,1]){
      lily(side*1.43,3.53,.57,true);
      lily(side*1.16,-3.07,.41,false);
    }
    finish();
  }
  const horizon=new T.Mesh(new T.PlaneGeometry(104,46).rotateX(-pi/2),new T.MeshBasicMaterial({color:night?0x172b6b:0x54c5e0}));
  horizon.position.y=-.738;map.add(horizon);
  const lawns=[[0xd3f2af,0xadec9e,0x64c287],[0xe0f09b,0xc0e68a,0x7cc477],[0xffefae,0xdee88f,0x94c377]];
  for(let i=0;i<3;i++){
    start(['荷花湾','家园','渔港'][i],(i-1)*22);
    meadow(lawns[i]);garden(i);
    if(!i)lotusGate();
    else if(i===1){market();cottage()}
    else harbour();
    finish();
  }
  bridge(-11);bridge(11);

  // 湖面细光和树梢飞花分两批更新，不增删场景对象。
  const motion=[];
  function drift(shape,mat,points,colors){
    const mesh=new T.InstancedMesh(shape,mat,points.length);
    points.forEach((p,i)=>mesh.setColorAt(i,color.set(pick(colors))));
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.frustumCulled=false;
    map.add(mesh);motion.push({mesh,points,petal:shape===bud});
  }
  const ripples=[],petals=[];
  for(let i=0;i<238;i++){
    const x=rand()*78-39,z=rand()*28-14;
    if(Math.abs(x-22*Math.round(x/22))<8&&Math.abs(z)<5.96)continue;
    ripples.push([x,z,rand()*tau,.12+.39*rand()]);
  }
  for(const x of [-22,0,22])for(const d of [-1,1])for(let j=0;j<7;j++)
    petals.push([x+d*(5.22+rand()*2.19),-4.34+rand()*1.16,rand(),.135+rand()*.08]);
  drift(disk,paint,ripples,[0xbafff6,0xdafaff,0x92f5f2]);
  drift(bud,light,petals,[0xffacc3,0xffe2db,0xffefab]);
  function tick(t){
    for(const {mesh,points,petal} of motion){
      for(let i=0;i<points.length;i++){
        const [x,z,phase,speed]=points[i];
        if(petal){
          const u=(t*speed+phase)%1,a=1.69*t+i,s=.073*Math.min(1,12*u,11-11*u);
          pose.position.set(x+.36*sin(a),2.1*(1-u)+.07,z+1.8*u+.15*cos(a));
          pose.rotation.set(.68*a,a,1.17*a);pose.scale.set(.67*s,.23*s,s);
        }else{
          const a=t*1.24+phase;
          pose.position.set(x+.11*sin(a),-.70,z+.04*cos(a));
          pose.rotation.set(0,.08*cos(a),0);pose.scale.set(speed*(.63+.35*sin(a)),1,.033+.011*sin(a));
        }
        pose.updateMatrix();mesh.setMatrixAt(i,pose.matrix);
      }
      mesh.instanceMatrix.needsUpdate=true;
    }
  }
  tick(0);
  return tick;
}
