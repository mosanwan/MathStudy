// 木棉小筑。窗外用层叠的剪影搭景，室内所有摆件随房间一起创建、一起回收。
function makeRoom3D(world){
  const T=THREE,pi=Math.PI,tau=2*pi,sin=Math.sin,cos=Math.cos;
  const root=new T.Group();
  root.name='木棉小筑';world.add(root);
  const lit=new T.MeshLambertMaterial(),flat=new T.MeshBasicMaterial();
  const sunshine=new T.MeshBasicMaterial({transparent:true,opacity:.31,depthWrite:false});
  const shadow=new T.MeshBasicMaterial({transparent:true,opacity:.14,depthWrite:false});
  const box=new T.BoxGeometry(),egg=new T.SphereGeometry(1,14,9),bead=new T.SphereGeometry(1,8,5);
  const pot=new T.CylinderGeometry(1,.73,1,16),cone=new T.ConeGeometry(1,1,16);
  const oval=new T.CircleGeometry(1,56).rotateX(-pi/2),circle=new T.CircleGeometry(1,48);
  const ring=new T.TorusGeometry(1,.085,7,44);
  const color=new T.Color(),pose=new T.Object3D(),batches=new Map();
  let seed=627;
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const wood=0xc88456,oak=0x9e5e43,honey=0xf0ac69,white=0xfff6dc,rose=0xf4938f;
  const ink=0x683e39,leaf=0x63af86,brass=0xf6c45d;
  function put(shape,c,x,y,z,w,h,d,rx=0,ry=0,rz=0,mat=lit){
    pose.position.set(x,y,z);pose.scale.set(w,h,d);pose.rotation.set(rx,ry,rz,'YXZ');pose.updateMatrix();
    if(!batches.has(mat))batches.set(mat,new Map());
    const bank=batches.get(mat);
    if(!bank.has(shape))bank.set(shape,[]);
    bank.get(shape).push([pose.matrix.clone(),c]);
  }
  const beam=(...args)=>put(box,...args),ball=(...args)=>put(egg,...args),bud=(...args)=>put(bead,...args);
  const spot=(c,x,y,z,w,d,a=0,mat=flat)=>put(oval,c,x,y,z,w,1,d,0,a,0,mat);
  const roundel=(c,x,y,z,w,h=w,mat=flat)=>put(circle,c,x,y,z,w,h,1,0,0,0,mat);
  const trim=(c,x,y,z,r)=>put(ring,c,x,y,z,r,r,r);
  function star(x,y,z,s,c=brass){
    bud(c,x,y,z,s*.3,s,s*.24);
    bud(c,x,y,z,s*.79,s*.27,s*.24);
  }
  function flower(x,y,z,s,c){
    for(let i=0;i<5;i++)bud(c,x+.59*s*sin(i*tau/5),y+.5*s*cos(i*tau/5),z-.29*s*cos(i*tau/5),.43*s,.46*s,.38*s);
    bud(0xffbe42,x,y,z+s*.25,.39*s,.39*s,.34*s);
  }
  function plant(x,y,z,s,c,flowers=false){
    spot(ink,x+.06*s,y+.008,z,.42*s,.29*s,0,shadow);
    put(pot,c,x,y+.225*s,z,.30*s,.45*s,.30*s);
    put(pot,c,x,y+.404*s,z,.335*s,.11*s,.335*s);
    put(pot,white,x,y+.31*s,z,.295*s,.045*s,.295*s);
    spot(0x89563d,x,y+.464*s,z,.307*s,.307*s);
    for(let i=0;i<9;i++){
      const a=i*tau/9,u=i%2===0?.18:.25;
      ball([0x429e78,0x7ec679,0xa3d66d][i%3],x+s*u*sin(a),y+s*(.69+.06*sin(7*a)),
        z+s*u*cos(a),s*.115,s*(.31+.12*rand()),s*.087,.76+.45*cos(i*3),a);
    }
    if(flowers)for(const d of [-1,0,1]){
      beam(leaf,x+d*s*.215,y+.78*s,z,.036*s,.66*s,.036*s);
      flower(x+d*s*.215,y+s*(1.17-.18*Math.abs(d)),z+.06*s,.16*s,d?0xff94a0:0xffd877);
    }
  }
  // 木地板的拼缝、结疤与磨亮的细木纹。榫头封边外保留一圈浅绿绒布。
  beam(0xb6dece,0,-1.08,0,42,.16,42);
  spot(0x95bea9,0,-.99,2.85,8.99,4.83);
  for(let j=0;j<29;j++){
    const x=-9+j*.65;
    spot(0xd9e9c7,x,-.981,7.26+.35*cos(j*1.3),.095,.075);
  }
  beam(oak,0,-.425,.34,17.4,.75,11.75);
  beam(wood,0,-.40,.34,17.55,.39,11.9);
  beam(honey,0,-.24,.34,17.62,.10,11.98);
  beam(0xc58d63,0,-.073,.3,17.05,.11,11.48);
  const boards=[0xffd699,0xffdca6,0xffd39b,0xffdfb3,0xffd9a7];
  for(let i=0;i<15;i++){
    const z=-5.37+(i+.5)*.758;
    let x=-8.47;
    while(x<8.45){
      const w=Math.min(8.47-x,x===-8.47?1.26+(i%3)*1.23:4.22);
      beam(boards[Math.floor(rand()*boards.length)],x+w*.5,-.036,z,w-.017,.072,.743);
      if(w>1.6){
        const u=x+w*(.28+.45*rand()),v=z+rand()*.34-.17;
        spot(0xeebb88,u,.004,v,.14,.034);
        spot(0xffe8b9,u+.17,.004,v+.106,.35,.014);
        spot(0xf5c390,u-.08,.004,v-.115,.36,.011);
      }
      x+=w;
    }
  }
  beam(0xe6a970,0,-.065,6.08,17.45,.16,.18);
  // 奶油护墙板和通透的侧墙截面，近端低矮以免挡住活动区。
  beam(0xffedce,0,2.07,-5.5,17.19,4.24,.3);
  for(let i=0;i<34;i++)beam(i%2?0xf3c485:0xfad197,(i-16.5)*.5,.446,-5.31,.485,.89,.125);
  for(const [y,h,c] of [[.09,.18,wood],[.96,.15,honey],[3.95,.31,wood],[3.74,.099,honey]])
    beam(c,0,y,-5.25,17.17,h,.235);
  for(const side of [-1,1]){
    beam(wood,8.35*side,2.01,-5.24,.39,4.09,.42);
    beam(0xf2bd86,8.48*side,1.5,-3.88,.25,3,2.8);
    beam(wood,8.48*side,3.01,-3.88,.39,.13,2.81);
    beam(0xffdfb0,8.48*side,.55,1.68,.27,1.1,8.65);
    beam(honey,8.48*side,1.13,1.7,.38,.12,8.74);
    for(let j=0;j<4;j++){
      const z=-2.52+j*2.81;
      beam(wood,8.46*side,.64,z,.39,1.28,.28);
      beam(0xf3c079,8.46*side,1.29,z,.46,.1,.36);
    }
    beam(0xf7b375,side*3.11,1.93,-5.27,.18,3.78,.185);
    beam(0xb96f4b,side*7.84,3.30,-5.14,.19,1.4,.17,0,0,-side*.72);
  }
  // 大拱窗。多层彩色浅浮雕压在窗框后，最前层是奶白色分隔条。
  const outline=new T.Shape();
  outline.moveTo(-1,0);outline.lineTo(1,0);outline.lineTo(1,1);
  outline.absarc(0,1,1,0,pi,false);outline.closePath();
  const windowShape=new T.ShapeGeometry(outline,28);
  put(windowShape,oak,0,.57,-5.31,2.63,1.64,1,0,0,0,flat);
  put(windowShape,0xffdda2,0,.63,-5.28,2.52,1.55,1,0,0,0,flat);
  put(windowShape,0x8ddcf3,0,.69,-5.24,2.36,1.44,1,0,0,0,flat);
  for(const [x,y,w] of [[-1.08,2.52,.65],[1.36,2.43,.47],[-.25,1.91,.32]]){
    for(const d of [-1,0,1])roundel(0xfffdf1,x+d*.48*w,y+(d?0:.14)*w,-5.222+.005*d,w*(d?.46:.51),w*(d?.24:.43));
  }
  roundel(0xffe797,.37,2.83,-5.205,.287);
  for(const [x,y,w,h,c,z] of [[-1.20,1.31,1.04,.48,0x74bfa6,-5.19],[.52,1.25,1.42,.52,0x89caa7,-5.179],[1.16,1.17,.93,.40,0xb1d876,-5.168]])
    roundel(c,x,y,z,w,h);
  beam(0x79cddb,0,1,-5.137,4.58,.544,.035);
  for(const x of [-1.78,1.76]){
    beam(oak,x,1.43,-5.09,.081,.88,.045);
    for(const d of [-1,0,1])roundel(d?0xffb5bf:0xffc8d1,x+d*.231,1.79+(d?0:.25),-5.056+.012*d,.296,.32);
  }
  for(const d of [-1,1])beam(white,d*.824,2.124,-5.01,.084,2.928,.067);
  beam(white,0,2.12,-5,4.64,.094,.087);
  beam(wood,0,.7,-4.95,5.79,.24,.73);
  beam(0xffdfa1,0,.835,-4.93,5.92,.095,.78);
  beam(0xb97858,0,3.81,-4.97,6.14,.077,.08);
  // 纱帘的褶子在束带处收窄，底部重新铺开。
  function drape(side){
    const vertices=[],indices=[],colors=[];
    const levels=[[3.82,2.13,1.30],[3.50,2.16,1.27],[2.88,2.24,1.13],[2.18,2.40,.85],
      [1.92,2.47,.49],[1.79,2.47,.49],[1.47,2.46,.67],[.91,2.41,.94],[.84,2.41,.94]];
    const steps=32;
    levels.forEach(([y,cx,w],j)=>{
      for(let i=0;i<=steps;i++){
        const u=i/steps,a=tau*u*4;
        color.set(j===8||i<=1?0xffdfbc:i%8<3?0xf39189:0xffb1a1);
        vertices.push(side*(cx+w*(u-.5)),y+(j===8?.04*cos(a):0),-4.84+w*.067*sin(a));
        colors.push(color.r,color.g,color.b);
        const p=j*(steps+1)+i,q=p-steps-1;
        if(j&&i)indices.push(...(side===1?[p-1,p,q,q,q-1,p-1]:[p,p-1,q,q-1,q,p-1]));
      }
    });
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    g.setIndex(indices);g.computeVertexNormals();
    root.add(new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})));
    ball(brass,side*2.47,1.85,-4.78,.33,.113,.129);
    flower(side*2.45,1.84,-4.64,.19,white);
    ball(brass,side*3,3.82,-4.97,.121,.121,.121);
  }
  drape(-1);drape(1);
  plant(-1.91,.89,-4.794,.71,0x75c8b0,true);
  plant(1.94,.89,-4.788,.78,0xffac70);

  // 墙边绘本柜。每本都有布脊和细烫金线，下面是两只抽屉。
  const covers=[0xe5897e,0xffcd68,0x75bdaa,0xa598cb,0xf2a17a,0x7bb9d2,0xffaeaf];
  const bx=-5.59,showPlush=typeof progress!=='undefined'&&progress.claw?.toys?.includes(progress.claw.onShelf);
  spot(ink,bx+.068,.014,-4.624,1.817,.481,0,shadow);
  beam(0xab6b50,bx,1.15,-5.15,3.28,2.24,.16);
  for(const d of [-1,1]){
    beam(wood,bx+1.59*d,1.18,-4.857,.16,2.36,.756);
    beam(0xffce8b,bx+.739*d,.38,-4.797,1.433,.50,.69);
    ball(oak,bx+.739*d,.38,-4.405,.109,.094,.079);
  }
  for(const y of [.082,.669,1.47,2.31]){
    if(showPlush&&y===1.47)beam(wood,bx-.884,y,-4.833,1.71,.134,.84);
    else beam(y===2.31?honey:wood,bx,y,-4.833,3.46,.134,.84);
  }
  if(showPlush){
    beam(wood,bx-.05,1.47,-4.828,.12,1.58,.78);
    beam(honey,bx+.749,1.47,-5.044,1.49,1.55,.13);
    beam(0xffaf91,bx+.749,.766,-4.612,1.53,.13,.82);
  }
  const book=(x,y,h,w,c)=>{
    beam(c,x,y+h/2,-4.822,w,h,.518);
    beam(white,x,y+.79*h,-4.551,w*.86,.042,.026);
  };
  for(let i=0;i<12;i++){
    const height=.44+.28*rand();
    if(!showPlush||i<6)book(bx-1.362+i*.247,.74,height,.215,pickBook(i));
  }
  function pickBook(i){return covers[(i*3+2)%covers.length]}
  for(let i=0;i<6;i++)book(bx-1.36+i*.242,1.54,.48+.22*rand(),.22,covers[i]);
  if(!showPlush)for(let i=0;i<4;i++){
    const x=bx+.51+i*.03;
    beam(covers[i],x,1.61+i*.155,-4.79,.83,.143,.54);
    beam(white,x+.02,1.61+i*.155,-4.51,.734,.082,.02);
  }
  plant(bx-.98,2.382,-4.83,.89,0xffd26a,true);
  for(let i=0;i<3;i++)beam(covers[i+2],bx+.66,2.46+.162*i,-4.87,1.08-.06*i,.146,.534,0,.1*i);
  // 木相框里的橘猫。
  beam(wood,4.65,1.87,-5.18,2.13,1.93,.196);
  beam(white,4.65,1.87,-5.066,1.946,1.75,.055);
  beam(0x9eddd2,4.65,1.87,-5.023,1.72,1.53,.049);
  for(const d of [-1,1]){
    put(cone,0xf6a153,4.65+d*.401,2.11,-4.966,.256,.575,.062,0,0,-d*.225);
    put(cone,0xffbf9f,4.65+d*.401,2.10,-4.927,.17,.392,.056,0,0,-d*.225);
  }
  roundel(0xffb963,4.65,1.80,-4.894,.618,.49);
  roundel(0xffefd5,4.65,1.646,-4.87,.446,.305);
  for(const d of [-1,1]){
    roundel(ink,4.65+d*.236,1.835,-4.85,.065,.089);
    roundel(0xff9a8c,4.65+d*.41,1.68,-4.853,.099,.052);
    star(4.65+d*.66,2.261,-4.94,.109,white);
  }
  roundel(0x9e5549,4.65,1.70,-4.82,.07,.048);
  beam(0xff776f,4.65,1.31,-4.85,.686,.102,.067);
  ball(brass,4.65,1.21,-4.77,.112,.112,.065);
  // 小摆钟和两盏纸罩灯。
  const clockX=6.84;
  roundel(oak,clockX,2.038,-5.074,.776);
  roundel(0xfff4cc,clockX,2.038,-5.031,.67);
  trim(honey,clockX,2.038,-5.008,.72);
  for(let i=0;i<12;i++)roundel(wood,clockX+.558*sin(i*pi/6),2.038+.558*cos(i*pi/6),-4.987,i%3?.027:.054);
  beam(ink,clockX-.145,2.134,-4.961,.07,.391,.046,0,0,.97);
  beam(ink,clockX+.173,2.216,-4.954,.061,.539,.05,0,0,-.77);
  roundel(rose,clockX,2.04,-4.919,.084);
  const swing=new T.Group();
  swing.position.set(clockX,1.435,-5.029);root.add(swing);
  const bar=new T.Mesh(box,new T.MeshBasicMaterial({color:wood}));
  bar.scale.set(.067,.679,.06);bar.position.y=-.281;swing.add(bar);
  const bob=new T.Mesh(egg,new T.MeshLambertMaterial({color:brass}));
  bob.scale.set(.187,.19,.083);bob.position.y=-.629;swing.add(bob);
  for(const side of [-1,1]){
    const x=side*7.82;
    roundel(0xffc660,x,2.22,-5.32,.672,.78, sunshine);
    beam(oak,x,2.446,-5.084,.113,.126,.53);
    beam(honey,x,2.61,-4.838,.421,.119,.426);
    put(pot,0xffe099,x,2.319,-4.846,.349,.518,.349,pi,0,0,flat);
    ball(0xffc653,x,2.041,-4.843,.123,.104,.123);
    star(x,2.271,-4.517,.129,0xfffbe6);
    for(const [z,s] of [[-3.63,1.33],[1.87,.99],[5.34,1.16]]){
      plant(side*7.952,.01,z,s,z>3?0xffac75:0x8acabb,z<0||z>3);
    }
    for(let i=0;i<9;i++){
      const z=-2.08+i*.355;
      bud(i%2?leaf:0x9ac77d,side*(8.287-.088*sin(i*2)),1.151-.036*(i%3),z,.182,.092,.256,0,side*.727);
      if(i%3===2)flower(8.17*side,1.201,z,.154,white);
    }
    for(const [dx,y,s] of [[3.54,2.94,.124],[3.61,1.37,.079],[5.99,2.47,.089],[6.37,3.19,.106],[7.25,1.39,.085]])
      star(side*dx,y,-5.287,s,0xf8ca80);
  }
  // 小猫爪印的编织地毯。
  const rugZ=.975;
  for(const [radius,y,tint] of [[2.206,.008,0xd78e71],[2.176,.012,0xffb29b],[2.065,.016,0xffe8bf],
    [1.988,.020,0xe88e7a],[1.958,.024,0xffb6a0],[1.693,.028,0xffe9cb]])
    spot(tint,0,y,rugZ,radius,radius);
  for(let j=0;j<42;j++){
    const a=j*tau/42;
    spot(0xfff2d6,1.827*sin(a),.034,rugZ+1.827*cos(a),.085,.028,a);
  }
  for(const s of [-1,1]){
    spot(rose,.25*s,.035,rugZ+.393,.458,.36,-s*.36);
    spot(rose,.32*s,.035,rugZ-.602,.216,.30,s*.137);
    spot(rose,.82*s,.035,rugZ-.238,.203,.273,s*.455);
  }
  spot(rose,0,.035,rugZ+.202,.519,.425);
  // 窗棂将阳光切成六束，斜着落在地板与地毯上。
  const patch=new T.PlaneGeometry(1,1).rotateX(-pi/2);
  patch.applyMatrix4(new T.Matrix4().makeShear(0,0,0,0,.702,0));
  for(const x of [-1.39,0,1.39])for(const row of [0,1])
    put(patch,0xfff8cb,x+.69+row*.99,.052,-3.42+row*1.88,1.295,1,1.746,0,0,0,sunshine);
  for(const [mat,bank] of batches){
    for(const [geo,items] of bank){
      const mesh=new T.InstancedMesh(geo,mat,items.length);
      items.forEach(([matrix,tint],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color.set(tint))});
      root.add(mesh);
    }
  }
  batches.clear();
  const flecks=Array.from({length:21},()=>[rand()*4.21-1.37,rand()*1.83,rand()*2.9-3.75,rand()*tau]);
  const dust=new T.InstancedMesh(bead,new T.MeshBasicMaterial({color:0xfffee1}),flecks.length);
  dust.instanceMatrix.setUsage(T.DynamicDrawUsage);dust.frustumCulled=false;root.add(dust);
  function tick(t){
    swing.rotation.z=.316*sin(t*3.18);
    flecks.forEach(([x,y,z,p],i)=>{
      const a=.83*t+p,s=.014+.012*sin(1.73*a);
      pose.position.set(x+.18*sin(a),y+.423+.342*cos(a),z+.13*cos(a));
      pose.scale.set(s,s,s);pose.updateMatrix();dust.setMatrixAt(i,pose.matrix);
    });
    dust.instanceMatrix.needsUpdate=true;
  }
  tick(0);return tick;
}
