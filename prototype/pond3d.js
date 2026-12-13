// 水岸用起伏的圆角等高线塑形。草地中央 y=0，摄像机朝向远处的负 z。
function makePond3D(world, room=false) {
  const T=THREE, pi=Math.PI, tau=2*pi, sin=Math.sin, cos=Math.cos;
  const island=new T.Group();
  island.name='花见小洲';
  world.add(island);
  let seed=5832;
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const pick=xs=>xs[Math.floor(rand()*xs.length)];
  const lit=new T.MeshLambertMaterial();
  const flat=new T.MeshBasicMaterial();
  const ground=new T.MeshLambertMaterial({vertexColors:true});
  const water=new T.MeshBasicMaterial({vertexColors:true});
  const pose=new T.Object3D(), color=new T.Color();
  const parts=new Map();
  function stamp(shape, tint, x,y,z, sx,sy,sz, rx=0,ry=0,rz=0) {
    pose.position.set(x,y,z);
    pose.rotation.set(rx,ry,rz,'YXZ');
    pose.scale.set(sx,sy,sz);
    pose.updateMatrix();
    if(!parts.has(shape))parts.set(shape,[]);
    parts.get(shape).push([pose.matrix.clone(),tint]);
  }
  const round=new T.SphereGeometry(1,14,9);
  const bud=new T.SphereGeometry(1,8,5);
  const stem=new T.CylinderGeometry(.8,1,1,10);
  const box=new T.BoxGeometry();
  const dot=new T.CircleGeometry(1,18).rotateX(-pi/2);
  const pad=new T.CircleGeometry(1,22,.20,tau-.40).rotateX(-pi/2);
  const mark=(c,x,y,z,u,v,a=0)=>stamp(dot,c,x,y,z,u,1,v,0,a);
  const ball=(...args)=>stamp(round,...args);
  const bean=(...args)=>stamp(bud,...args);

  // 每圈的顺序为 [半宽, 半深, 圆角, 高度, 色彩]。海岸的浅滩和阴影直接烘入顶点。
  function contour(name, layers, material) {
    const vertices=[],colors=[],faces=[];
    const count=4*22;
    layers.forEach(([w,h,r,y,c],j)=>{
      color.set(c);
      const ring=[];
      for(let k=0;k<4;k++){
        const a=k*pi/2, x=(w-r)*(k===0||k===3?1:-1), z=(h-r)*(k<2?1:-1);
        for(let i=0;i<=9;i++)ring.push([x+r*cos(a+i*pi/18),z+r*sin(a+i*pi/18)]);
        for(let i=1;i<=12;i++){
          const f=1-2*i/13;
          ring.push(k%2?[x+r*cos(a+pi/2),z*f]:[x*f,z+r*sin(a+pi/2)]);
        }
      }
      ring.forEach(([x,z],i)=>{
        const angle=i*tau/count;
        const wave=Math.min(w*.02,1)*(.29*sin(7*angle)+.16*cos(13*angle));
        vertices.push(x*(1+wave/w),y,z*(1+wave/h));
        colors.push(color.r,color.g,color.b);
        const p=j*count+i,q=j*count+(i+1)%count;
        if(j)faces.push(p-count,q-count,p,q-count,q,p);
        else if(i>0&&i<count-1)faces.push(0,i+1,i);
      });
    });
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    geo.setIndex(faces);
    geo.computeVertexNormals();
    const mesh=new T.Mesh(geo,material);
    mesh.name=name;
    island.add(mesh);
  }
  contour('湖水',[
    [7.9,5.6,1.7,-.72,0x289ea5],[8.34,6.01,1.88,-.72,0x289ea5],
    [8.49,6.16,2,-.72,0x75dcd1],[8.68,6.35,2.18,-.72,0xaff6dc],
    [8.75,6.42,2.25,-.72,0x79e7dc],[9.42,7.09,2.92,-.72,0x62d8dc],
    [10.9,8.57,4.4,-.72,0x48bade],[20,19,6,-.72,0x308fd1]
  ],water);
  contour('草甸',[
    [1,.7,.6,0,0xd7ef9e],[5.8,4.05,1.52,0,0xccee91],
    [7.82,5.56,1.58,0,0xb4e384],[8.12,5.86,1.78,0,0xb5e582],
    [8.27,6.01,1.93,-.055,0xbcf08a],[8.36,6.10,2.02,-.19,0x8bce72],
    [8.35,6.09,2.01,-.31,0x75b274],[8.28,6.02,1.94,-.35,0xad9561],
    [8.28,6.02,1.94,-.40,0xecc38a],[8.25,5.99,1.91,-.65,0xe5b27f],
    [8.15,5.89,1.81,-.95,0xb2786b]
  ],ground);
  function flower(x,y,z,s,c,tilt=0) {
    for(let i=0;i<5;i++){
      const a=1.25664*i;
      bean(c,x+s*.56*sin(a),y-s*.56*cos(a)*sin(tilt),z+s*.56*cos(a)*cos(tilt),
        .42*s,.24*s,.55*s,tilt*cos(a),a);
    }
    bean(0xffb84b,x,y+.16*s,z+.12*s,.39*s,.33*s,.39*s);
  }
  function grass(x,z,h){
    for(let i=-1;i<=1;i++){
      bean(i===0?0x68bb69:0x8bcf62,x+i*h*.43,h*.42,z+.05*i,h*.17,h*.54,h*.14,.32,0,-.62*i);
    }
  }
  // 活动区的纹样保持低对比度，醒目的花与草只排在岸边。
  for(let i=0;i<84;i++){
    const x=rand()*15-7.5,z=rand()*10.6-5.3;
    const c=pick([0xc8e889,0xe2f39c,0xbfe18a]);
    mark(c,x,.003,z,.052+rand()*.076,.04);
    if(i%3===0)mark(c,x+.16,.004,z+.06,.047,.03);
  }
  for(let i=0;i<41;i++){
    const vertical=i%3===1,side=i%2?1:-1;
    const x=vertical?side*(7.75+rand()*.28):(rand()-.5)*13.95;
    const z=vertical?(rand()-.5)*9.35:side*(5.48+rand()*.24);
    grass(x,z,.21+rand()*.2);
    if(i%3!==2){
      flower(x+.13,.125,z,.14+rand()*.07,pick([0xfffce9,0xfffce9,0xff9eab,0xffdf79]),.49);
      if(i%4===0)flower(x-.19,.10,z+.08,.125,0xfffdea,.46);
    }
  }
  // 边缘的石矶、树影和樱花树。树冠伸向湖面，不挡住岛上的路径。
  function bank(x,z,s){
    ball(0xd8aa82,x,-.55,z,s,.45,.96*s);
    ball(0x96d47e,x,-.24,z,s*1.04,.31,s*.95);
    mark(0x6ab876,x,.078,z,s*.74,s*.60);
  }
  function shrub(x,z,s){
    ball(0x58ab79,x,s*.36,z,s,s*.65,s*.77);
    ball(0x79c97a,x-s*.35,s*.57,z+s*.14,s*.65,s*.66,s*.59);
    ball(0x9adb76,x+s*.33,s*.46,z+s*.39,s*.63,s*.56,s*.49);
    flower(x+s*.12,s*.99,z+s*.62,.163*s,0xfff2c1,.75);
  }
  function sakura(x,z,s){
    const side=x<0?-1:1;
    bank(x,z,1.09*s);
    stamp(stem,0x995c47,x,.87*s,z,.26*s,1.85*s,.26*s,.11,0,-.16*side);
    stamp(stem,0xbc775b,x-.21*side*s,1.38*s,z,.16*s,1.23*s,.15*s,0,0,.55*side);
    for(const [u,y,v,r,c] of [
      [0,1.91,-.14,1.18,0xef88a4],[-.62,1.90,.16,.70,0xffafbf],
      [.78,2.05,.16,.93,0xffa0bb],[.12,2.5,-.20,.97,0xffb6ca],
      [.21,2.16,.72,.73,0xffb1c2],[-.42,2.56,.30,.6,0xffc9d4]
    ])ball(c,x+u*s*side,y*s,z+v*s,s*r,s*r*.87,s*r*.94);
    for(const [u,y,v] of [[-.67,2.21,.81],[.60,2.44,1.02],[-.27,2.89,.68],[.05,2.13,1.42],[1.19,2.27,.89]])
      flower(x+u*s*side,y*s,z+v*s,s*.18,0xffe7e4,.92);
    shrub(x,z+.53*s,.65*s);
    shrub(x+.56*side*s,z+.15*s,.62*s);
  }
  sakura(-9.03,-2.54,1.04);
  sakura(-7.76,-6.79,.84);
  if(!room)sakura(9.10,-3.37,1.12);
  for(const [x,z,s] of [[-9.21,-5.57,.82],[8,-6.02,.94],[9.26,-5.7,.79],[-8.48,-.83,.52],[8.73,-1.69,.69]]){
    bank(x,z,s*1.09);shrub(x,z,s);
  }
  // 小屋藏在背岸上。猫窝的拱门和屋顶耳朵朝向镜头。
  if(room){
    const x=8.82,z=-3.64;
    bank(x,z,1.49);
    stamp(box,0xffe2ad,x,.78,z,1.92,1.48,1.68);
    ball(0xffdcaa,x,1.45,z,.96,.90,.84);
    for(const sign of [-1,1]){
      stamp(box,0xe87770,x+.56*sign,1.95,z,1.58,.28,2.16,0,0,-sign*.66);
      stamp(stem,0xff967b,x+.72*sign,2.10,z-.25,.20,.74,.24,0,0,sign*.24);
      stamp(stem,0xfb9d78,x+.92*sign,.80,z+.8,.12,1.58,.12);
    }
    ball(0xc47958,x,.49,z+.85,.65,.92,.065);
    ball(0x69454a,x,.48,z+.887,.56,.82,.065);
    ball(0xffb5a8,x,.10,z+1,.71,.12,.37);
    flower(x,1.59,z+.926,.24,0xfff5ec,1.35);
  }
  for(let i=0;i<13;i++){
    const x=(i-6)*.94;
    ball(i%2?0xbab4a7:0xb4bfa7,x,-.44,-6.08,.64,.59,.61);
    if(i%3===0)shrub(x,-6.09,.58);
  }
  // 荷叶有天然缺口和放射状叶脉，花瓣分两层错开。
  function lily(x,z,r,flowering) {
    const a=rand()*tau;
    mark(0x47b7ac,x+.025,-.691,z+.08,r*1.1,r*.96,a);
    stamp(pad,pick([0x75ce8c,0x8bdc7a,0x60c484]),x,-.635,z,r,1,r*.87,0,a);
    for(let i=1;i<=5;i++){
      const b=i*tau/6,dx=.49*r*cos(b),dz=-.43*r*sin(b);
      mark(0xafe295,x+dx*cos(a)+dz*sin(a),-.628,z-dx*sin(a)+dz*cos(a),r*.32,.014,b+a);
    }
    if(!flowering)return;
    for(let i=0;i<12;i++){
      const b=i*pi/6,outer=i%2===0,d=r*(outer?.37:.2);
      bean(outer?0xff94ad:0xffcfdb,x+d*sin(b),outer?-.48:-.37,z+d*cos(b),
        r*.24,r*.14,r*.42,outer?-.43:-.98,b);
    }
    bean(0xffbe64,x,-.27,z,r*.21,.083,r*.21);
  }
  for(const pos of [
    [-9.29,.88,.62,1],[-8.88,1.85,.40],[-9.52,3.65,.54],[-8.54,5.34,.69,1],
    [-7.84,6.36,.43],[-5.5,7.52,.43],[-3.58,6.88,.56,1],[-2.64,7.29,.37],
    [.86,7.75,.49],[3.77,7.04,.67,1],[4.77,7.27,.42],[7.33,6.58,.51],
    [9.17,4.02,.66,1],[8.92,3.02,.39],[9.44,1.43,.55],[9.08,.11,.58,1]
  ])lily(...pos);

  function batch(geometry,material,items) {
    const mesh=new T.InstancedMesh(geometry,material,items.length);
    items.forEach(([matrix,c],i)=>{
      mesh.setMatrixAt(i,matrix);
      mesh.setColorAt(i,color.set(c));
    });
    island.add(mesh);
    return mesh;
  }
  for(const [shape,items] of parts)batch(shape,shape===dot?flat:lit,items);
  parts.clear();
  // 水面细纹和飘落的樱花共用两个动态实例批次。每帧只写矩阵。
  const glints=[],petals=[];
  for(let i=0;i<51;i++){
    const x=i%2?(i%4===1?-1:1)*(8.54+1.4*rand()):rand()*19-9.5;
    const z=i%2?rand()*10-4:6.45+rand()*1.9;
    glints.push({x,z,phase:rand()*tau,width:.10+.38*rand()});
  }
  for(let i=0;i<17;i++){
    const side=room||i%2===0?-1:1;
    petals.push({x:side*(7.6+1.74*rand()),z:-3.2+rand()*3.1,phase:rand(),speed:.14+.082*rand()});
  }
  function drift(shape,material,data,tints){
    const items=data.map(()=>[pose.matrix,pick(tints)]);
    const mesh=batch(shape,material,items);
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    mesh.frustumCulled=false;
    return mesh;
  }
  const sheen=drift(dot,flat,glints,[0xcafff3,0x9af2ed,0xe3fff7]);
  const petalsMesh=drift(bud,lit,petals,[0xffb3c0,0xffd9d9,0xff99bd]);
  function tick(t){
    glints.forEach(({x,z,phase,width},i)=>{
      const a=phase+t*1.36;
      pose.position.set(x+.12*cos(a),-.702,z+.045*sin(a));
      pose.rotation.set(0,.07*cos(a),0);
      pose.scale.set(width*(.62+.38*sin(a)),1,.028+.012*sin(a));
      pose.updateMatrix();sheen.setMatrixAt(i,pose.matrix);
    });
    petals.forEach(({x,z,phase,speed},i)=>{
      const u=(phase+t*speed)%1,a=t*1.9+i*2.04;
      const s=.077*Math.min(1,u*11,(1-u)*9);
      pose.position.set(x+.37*sin(a),2.55*(1-u)+.04,z+u*1.66+.12*cos(a));
      pose.rotation.set(a*.64,a,a*.87);
      pose.scale.set(.7*s,.21*s,s);
      pose.updateMatrix();petalsMesh.setMatrixAt(i,pose.matrix);
    });
    sheen.instanceMatrix.needsUpdate=petalsMesh.instanceMatrix.needsUpdate=true;
  }
  tick(0);
  return tick;
}
