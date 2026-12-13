// 首页 · 洞庭春日。天空、猫咪、交互和镜头在主场景中管理。
function makePicnic(world,night,reduce){
  const T=THREE,{sin,cos,PI:pi}=Math,tau=2*pi;
  const root=new T.Group();root.name='湖畔野餐';world.add(root);
  let seed=3389;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const pick=a=>a[Math.floor(random()*a.length)],tone=(sun,moon)=>night?moon:sun;
  const wood=0x995033,honey=0xe7984e,cream=0xfff3d0,rose=0xff7273,stone=0xf9cc89;
  const lakeY=-.32,lamp=tone(0x68bfc1,0xffd474);
  const bean=new T.SphereGeometry(1,12,8),bud=new T.SphereGeometry(1,7,4),
    disk=new T.CircleGeometry(1,12).rotateX(-pi/2),patch=new T.CircleGeometry(1,9),
    box=new T.BoxGeometry(),post=new T.CylinderGeometry(1,1,1,10),
    cone=new T.ConeGeometry(1,1,10);
  const cool=tone(0xffffff,0xb0c7f5);
  const matte=new T.MeshLambertMaterial({color:cool}),paint=new T.MeshBasicMaterial();
  const flat=new T.MeshBasicMaterial({vertexColors:true}),lit=new T.MeshLambertMaterial({vertexColors:true,color:cool});
  const pose=new T.Object3D(),tint=new T.Color(),v=new T.Vector3(),normalMat=new T.Matrix3();
  function layer(){return {matrix:new T.Matrix4(),groups:[new Map(),new Map()]}}
  const field=layer(),sky=layer(),rotor=layer(),boat=layer(),wake=layer();
  function transform(g,x,y,z,a,b,d,rx,ry,rz){
    pose.position.set(x,y,z);pose.scale.set(a,b,d);pose.rotation.set(rx,ry,rz,'YXZ');pose.updateMatrix();
    return new T.Matrix4().multiplyMatrices(g.matrix,pose.matrix);
  }
  function at(g,x,y,z,rx=0,ry=0,rz=0,scale=1){
    return {matrix:transform(g,x,y,z,scale,scale,scale,rx,ry,rz),groups:g.groups};
  }
  function draw(g,geo,c,x=0,y=0,z=0,a=1,b=1,d=1,rx=0,ry=0,rz=0,solid=false){
    const map=g.groups[+solid];
    if(!map.has(geo))map.set(geo,[]);
    map.get(geo).push({geo,c,m:transform(g,x,y,z,a,b,d,rx,ry,rz)});
  }
  const round=(g,c,x,y,z,a,b=a,d=a,angle=0)=>draw(g,bean,c,x,y,z,a,b,d,0,0,angle);
  const pea=(g,c,x,y,z,a,b=a,d=a,angle=0)=>draw(g,bud,c,x,y,z,a,b,d,0,0,angle);
  const block=(g,c,x,y,z,w,h,d,rz=0,solid=false)=>draw(g,box,c,x,y,z,w,h,d,0,0,rz,solid);
  const dot=(g,c,x,y,z,w,d,a=0)=>draw(g,disk,c,x,y,z,w,1,d,0,a,0,true);
  const pole=(g,c,x,y,z,r,h)=>draw(g,post,c,x,y,z,r,h,r);
  function line(g,c,r,points,segments=12){
    const spline=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
    draw(g,new T.TubeGeometry(spline,segments,r,6),c);
  }
  function polygon(g,c,points,depth,solid=false){
    const p=new T.Shape(points.map(([x,y])=>new T.Vector2(x,y)));
    const shape=depth?new T.ExtrudeGeometry(p,{depth,bevelEnabled:false}):new T.ShapeGeometry(p);
    draw(g,shape,c,0,0,0,1,1,1,0,0,0,solid);
  }
  // 树冠、花瓣、木板等相同几何用实例。其他零件直接合进一个带顶点色的静态网格。
  function batch(g,name){
    const target=new T.Group();target.name=name;root.add(target);
    g.groups.forEach((map,k)=>{
      const bits=[];
      for(const [geo,items] of map){
        if(g!==field||items.length<22){bits.push(...items);continue}
        const mesh=new T.InstancedMesh(geo,k?paint:matte,items.length);
        items.forEach(({m,c},i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,tint.set(c))});
        target.add(mesh);
      }
      map.clear();
      if(!bits.length)return;
      const pos=[],normal=[],colors=[],ids=[];
      for(const {geo,m,c} of bits){
        const offset=pos.length/3,{position:p,normal:n,color}=geo.attributes,index=geo.index?.array;
        normalMat.getNormalMatrix(m);tint.set(c);
        for(let i=0;i<p.count;i++){
          v.fromBufferAttribute(p,i).applyMatrix4(m).toArray(pos,pos.length);
          v.fromBufferAttribute(n,i).applyNormalMatrix(normalMat).toArray(normal,normal.length);
          if(color)v.fromBufferAttribute(color,i).toArray(colors,colors.length);else tint.toArray(colors,colors.length);
        }
        for(let i=0;i<(index?.length??p.count);i++)ids.push(offset+(index?index[i]:i));
      }
      const geo=new T.BufferGeometry();
      geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('normal',new T.Float32BufferAttribute(normal,3));
      geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.setIndex(ids);
      target.add(new T.Mesh(geo,k?flat:lit));
    });
    return target;
  }
  function surface(g,w,h,fn,solid=true){
    const geo=new T.BufferGeometry(),p=[],rgb=[],index=[];
    for(let j=0;j<=h;j++)for(let i=0;i<=w;i++){
      const [x,y,z,c]=fn(i,j),k=j*(w+1)+i;
      p.push(x,y,z);tint.set(c).toArray(rgb,rgb.length);
      if(i<w&&j<h)index.push(k,k+w+1,k+1,k+1,k+w+1,k+w+2);
    }
    geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));geo.setIndex(index);geo.computeVertexNormals();
    draw(g,geo,0xffffff,0,0,0,1,1,1,0,0,0,solid);
  }
  // 从雾蓝远山到近岸的浅水，不叠透明水面，避免在低端平板上出现排序闪烁。
  const water=[
    [-11.44,0x8fdcec,0x34669a],[-9.2,0x67d6e7,0x25618d],[-7.7,0x42c7dc,0x1a5585],
    [-5.3,0x44cdd6,0x226698],[-3.48,0x78e4d5,0x207595],[-1,0xc2f6c5,0x378997],[1,0xbfecc1,0x378997]];
  surface(field,2,water.length-1,(i,j)=>[i*7-7,lakeY,water[j][0],water[j][night?2:1]]);
  for(let k=0;k<2;k++){
    const z0=-11.4+k*.98;
    surface(field,100,2,(i,j)=>{
      const x=i*.14-7;
      const rolling=.25*sin(x*1.81+k*1.37)+.15*cos(x*3.34+.4-k)+.055*sin(x*6.1);
      const height=.12+.74*Math.min(1,Math.abs(x+.25)/3.3)+rolling-k*.28;
      const c=k?tone(0x81d6c7,0x365383):tone(0x9bdadf,0x486799);
      return [x,j===2?lakeY-.025:j===1?height*.44:height,z0+j*.26,
        j===2?tone(0xc2f4df,0x51729e):c];
    });
  }
  for(let j=0;j<55;j++){
    const x=j*.24-6.48,rad=.13+random()*.19;
    draw(field,bud,pick(night?[0x294b78,0x254472]:[0x72c9b1,0x8ed4af,0x79cfba]),
      x,lakeY,-9.95+.15*sin(x*2),rad*1.38,rad*.8,rad,0,0,0,true);
  }
  const clouds=[[-.21,.21,-12.18,.63],[-2.63,.32,-12.4,1.07],[3.08,.49,-12.9,.82]];
  for(const [x,y,z,r] of clouds){
    const g=at(sky,x,y,z,0,0,0,r);
    for(const [cx,cy,w,h] of [[-.80,.05,.39,.139],[-.47,.15,.34,.267],[-.06,.19,.436,.428],[.38,.13,.337,.244],[.65,.055,.299,.113],[0,.033,1.34,.087]]){
      draw(g,bean,tone(0xfffef3,0x8aa4ca),cx,cy,0,w,h,.13,0,0,0,true);
    }
    draw(g,bean,tone(0xdaf6f7,0x637eb1),-.49,-.13,.06,.48,.028,.082,0,0,0,true);
  }
  const drifting=batch(sky,'云层');
  // 小岛与湖岸的圆润色带。岸边的白线分别是浅滩和水沫。
  function island(x,z,rx,rz){
    const rings=[
      [.015,.055,0xbbe77c,0x46967a],[.70,.029,0xaae773,0x429274],[.84,.005,0x80cc60,0x247460],
      [.90,-.065,0x68b25b,0x275467],[.93,-.09,0xffdb92,0x837584],[.96,-.214,0xe7a366,0x776877],
      [.985,-.288,0xf6fff0,0x69adad],[1.04,-.301,0xaff8db,0x4b9997],[1.105,-.312,0x49c7c3,0x287190]];
    surface(field,52,rings.length-1,(i,j)=>{
      const [r,y,s,n]=rings[j],a=-i*tau/52,curve=r*(1+.056*cos(a*3+.73)+.036*sin(a*5));
      return [x+rx*curve*cos(a),y,z+rz*curve*sin(a),tone(s,n)];
    });
    dot(field,tone(0xbbe77c,0x46967a),x,.0549,z,.06,.04);
  }
  island(1.54,-7.53,1.94,1.24);
  island(-1.77,-7.92,1.18,.84);
  island(4.94,-8.76,1.16,.67);
  function pine(x,z,h){
    const root=at(field,x,.014,z,0,0,0,h);
    pole(root,wood,0,.20,0,.061,.39);
    const hue=pick([[0x277f6b,0x50af78,0x8bce72],[0x2e8970,0x68bb7d,0x91d986],[0x237e75,0x41a589,0x66be85]]);
    hue.forEach((c,i)=>draw(root,cone,c,0,.37+i*.219,0,.339-i*.062,.534,.339-i*.062));
  }
  function grove(x,z,h,c){
    const g=at(field,x,.022,z,0,0,0,h);
    pole(g,wood,0,.245,0,.063,.48);
    round(g,c,0,.591,0,.358,.509,.355);
    pea(g,c,-.203,.54,.06,.243,.294,.25);pea(g,c,.196,.532,.084,.232,.304,.224);
  }
  for(const [x,z,h] of [[.12,-7.76,.63],[1.18,-8.11,.95],[1.51,-8.19,.71],[2.87,-7.89,1.03],[3.19,-7.51,.71],
    [-1.04,-7.99,.67],[-1.53,-8.13,.91],[-2.11,-8.11,.72],[4.24,-8.83,.39],[4.52,-8.94,.61],[5.08,-8.92,.56]])pine(x,z,h);
  grove(.03,-7.31,.48,0x97cf64);grove(2.61,-7.79,.85,0x85cb5c);
  grove(3.01,-7.27,.53,0xffadba);grove(-1.31,-7.68,.63,0x71c86b);grove(4.84,-8.86,.54,0x80cf87);
  for(let i=0;i<22;i++){
    const x=i%2?2.55+.48*random():-.02+.53*random();
    pea(field,pick([0x90ce54,0x52b263,0x7ebf52]),x,.112,-7.19+.45*random(),.125,.092,.102);
  }
  for(const [x,z,r] of [[.36,-7.52,.46],[1.98,-7.45,.72],[-1.46,-7.76,.43]]){
    dot(field,tone(0x79c55f,0x2b6766),x,.058,z,r,r*.40);
  }

  const lamps=[];
  function window(g,x,y,z,w,h){
    block(g,wood,x,y,z,w+.044,h+.05,.049);
    block(g,lamp,x,y,z+.029,w,h,.017,0,true);
    block(g,cream,x,y,z+.042,.017,h,.01);block(g,cream,x,y,z+.042,w,.019,.01);
    block(g,honey,x,y-h*.5-.018,z+.04,w+.068,.028,.097);
  }
  // 瓦顶小屋。三角山墙和屋顶沿纵深真正挤出。
  const hut=at(field,1.98,.023,-7.52,0,-.34);
  polygon(at(hut,0,0,-.338),cream,[[-.48,0],[.48,0],[.48,.52],[0,.876],[-.48,.52]],.676);
  block(hut,wood,0,.058,0,1.05,.098,.729);
  for(const side of [-1,1]){
    block(hut,0xa34b32,side*.285,.722,0,.737,.086,.89,-side*.631);
    for(let j=0;j<7;j++){
      const x=side*(.041+j*.081),y=.948-j*.059;
      block(hut,j%2?0xf4864c:0xea6544,x,y,.002,.129,.072,.867,-side*.546);
    }
    block(hut,stone,side*.286,.726,.453,.738,.056,.047,-side*.631);
    for(let j=0;j<2;j++)block(hut,honey,side*.467,.265,j?.345:-.345,.055,.515,.05);
  }
  block(hut,0xae4d38,0,.948,0,.099,.101,.944);
  block(hut,0xc66f4e,.263,.882,-.158,.16,.361,.166);
  block(hut,0xffca8d,.263,1.055,-.158,.2,.068,.21);
  window(hut,-.226,.32,.344,.18,.176);
  window(at(hut,.477,0,-.046,0,pi/2),0,.321,.01,.175,.16);
  block(hut,0x246670,.201,.234,.36,.232,.41,.053);pea(hut,0xffbc45,.255,.22,.392,.021);
  round(hut,wood,0,.657,.35,.099,.099,.023);
  draw(hut,bean,lamp,0,.657,.374,.071,.071,.016,0,0,0,true);
  lamps.push([1.66,.38,-7.02,.48],[2.45,.34,-7.33,.37]);

  const mill=at(field,.719,.023,-7.48);
  draw(mill,new T.CylinderGeometry(.246,.422,.96,24),cream,0,.501,0);
  pole(mill,honey,0,.102,0,.428,.112);pole(mill,wood,0,.952,0,.326,.076);
  draw(mill,new T.ConeGeometry(.405,.432,22),0xe66548,0,1.17,0);
  draw(mill,new T.ConeGeometry(.302,.32,22),0xfe9153,0,1.268,0);
  round(mill,0xffbc45,0,1.43,0,.048);
  block(mill,wood,0,.226,.404,.198,.345,.046);block(mill,0x2c8985,0,.21,.429,.156,.32,.017);
  round(mill,0x2c8985,0,.378,.419,.085,.082,.023);pea(mill,stone,.047,.215,.45,.019);
  for(const side of [-1,1])window(at(mill,0,0,0,0,side*.78),0,.508,.342,.077,.117);
  lamps.push([.96,.548,-7.129,.31],[.488,.548,-7.129,.31]);
  for(let j=0;j<4;j++){
    const arm=at(rotor,0,0,0,0,0,j*pi/2);
    block(arm,wood,.009,.407,.006,.048,.83,.049);
    polygon(at(arm,0,0,-.001),cream,[[.028,.235],[.12,.281],[.187,.784],[.028,.802]],.023);
    block(arm,honey,.104,.779,.033,.191,.036,.044,-.086);
    block(arm,0xcc8654,.15,.516,.021,.025,.561,.035,.119);
    for(let i=0;i<3;i++)block(arm,honey,.071,.376+.13*i,.03,.134+i*.018,.018,.026);
  }
  round(rotor,wood,0,0,.032,.119,.119,.061);round(rotor,0xffbc45,0,0,.085,.082,.082,.058);
  const wheel=batch(rotor,'暖风磨坊');wheel.position.set(.719,.945,-6.991);
  
  // 木栈道和半拱桥，水上交通都避开风车叶片。
  for(let i=0;i<8;i++)block(field,i%2?0xe9a860:0xd68c54,1.65,.038,-6.978+i*.119,.477,.051,.108);
  for(const x of [1.445,1.86])for(const z of [-6.43,-6.08]){
    pole(field,wood,x,-.054,z,.04,.524);pole(field,stone,x,.196,z,.047,.034);
  }
  for(let i=0;i<9;i++){
    const t=i/8;
    block(field,i%2?0xc17845:0xe69c5f,-.98+.96*t,.054+.151*sin(t*pi),-7.46,.137,.064,.357,.432*cos(pi*t));
  }
  for(const z of [-7.634,-7.284]){
    const arc=[];
    for(let i=0;i<5;i++){
      const x=-.98+.24*i,y=.054+.151*sin(pi*i/4);
      pole(field,0xc14d46,x,y+.077,z,.021,.254);
      pea(field,0xffbc45,x,y+.201,z,.034);arc.push([x,y+.153,z]);
    }
    line(field,0xeb6455,.024,arc);
  }
  // 帆船与随船移动的水纹使用各自独立的合批，水纹只平移，不参与船身摇摆。
  const hull=[[-.646,.225],[-.514,.008],[-.403,-.044],[.357,-.044],[.545,.067],[.68,.231],[.338,.159],[-.31,.153]];
  polygon(at(boat,0,0,-.154),0xc65a3c,hull,.308);
  polygon(at(boat,0,0,.155),cream,[[-.59,.138],[-.552,.086],[.526,.094],[.602,.162],[.306,.128],[-.395,.12]],.008);
  line(boat,honey,.024,[[-.636,.227,.159],[-.327,.166,.159],[.309,.173,.159],[.663,.235,.159]]);
  pole(boat,wood,-.041,.582,0,.021,.872);
  block(boat,honey,-.062,.261,.032,.91,.036,.037,.019);
  for(let j=0;j<6;j++){
    const a=j/6,b=(j+1)/6;
    const edge=u=>-.511+.428*u-.039*sin(u*pi);
    polygon(at(boat,0,0,.031),j===2||j===4?0xff7b61:0xfff8d6,
      [[edge(a),.271+.66*a],[-.078,.271+.66*a],[-.078,.271+.66*b],[edge(b),.271+.66*b]],.009);
  }
  polygon(at(boat,0,0,.007),0xfff9d8,[[0,.271],[.486,.276],[.004,.824]],.012);
  polygon(boat,rose,[[-.041,1.049],[-.316,.988],[-.041,.912]],.013);
  for(const x of [-.218,0,.218])draw(boat,bud,tone(0x226778,0xffde85),x,.109,.181,.034,.034,.02,0,0,0,true);
  const sailing=batch(boat,'风铃帆船');
  dot(wake,tone(0x33b0b2,0x215684),0,.005,0,.668,.222);
  for(let j=0;j<6;j++)dot(wake,tone(0xe5ffec,0x74afd0),j%2?-.409:.235,.008+j*.001,.154+j*.066,.328-j*.018,.025,.065);
  for(let j=0;j<7;j++){
    dot(wake,tone(j%3===1?0xffcec0:0x9de3d8,0x4886a8),-.05+.069*cos(j*2.4),.008,.30+j*.087,.285-j*.033,.043-j*.003);
  }
  const ripples=batch(wake,'船尾水纹');
  // 水中的倒影是错落的窄色块，随下一层波纹一起产生细微明暗变化。
  for(let k=0;k<62;k++){
    const x=-.545+random()*4.40,z=-6.73+random()*1.23;
    const h=Math.abs(x-1.49)/2;
    if(h>.34&&z>-5.8-h*.48)continue;
    const color=tone(pick([0x39bbbb,0x49c9bc,0x74d6b0,0x2ebabb]),Math.abs(x-1.76)<.33?0xe9b677:0x1a4e73);
    dot(field,color,x,lakeY+.009+random()*.005,z,.074+random()*.155,.022+random()*.035);
  }
  const waves=Array.from({length:99},(_,i)=>({
    x:random()*12-6,z:-9.7+random()*8.3,w:.043+.181*random(),d:.013+.021*random(),phase:i*5.116
  }));
  const gleam=new T.InstancedMesh(disk,paint,waves.length);
  gleam.instanceMatrix.setUsage(T.DynamicDrawUsage);
  for(let i=0;i<waves.length;i++)gleam.setColorAt(i,tint.set(pick(night?[0x559aba,0x477da3,0x8abecd]:[0xb9f7ec,0xe4fff0,0x99eae3])));
  root.add(gleam);

  // 岸线向猫咪身后弯过来，地面保持在零高度，餐毯只垫高不到两厘米。
  const bank=x=>-2.32+.83*cos((x-.79)*.71)+.13*sin(1.74*x+.35);
  const turf=[
    [-1.62,-.311,0xb7f2ca,0x478d91],[-1.472,-.302,0xf6ffdc,0x77b7af],[-1.32,-.278,0xffe7a2,0x8e8c88],
    [-.83,-.148,0xe0bf72,0x756e71],[-.55,-.078,0x58b76b,0x284f5c],[-.26,0,0x82d063,0x27626c],
    [.33,0,0xa0dc73,0x31766d],[2,0,0xcbed8a,0x40867d],[5,0,0xbaeb89,0x398373],
    [9,0,0x79ce76,0x2b6572],[14,0,0x53b779,0x254766]];
  const lawnColor=new T.Color(),grassShade=new T.Color(tone(0x42b686,0x273f66));
  surface(field,70,turf.length-1,(i,j)=>{
    const x=i*.2-7,[dz,y,d,n]=turf[j],shade=Math.max(0,(Math.abs(x)-3.42)*.266);
    lawnColor.set(tone(d,n)).lerp(grassShade,shade);
    return [x,y,bank(x)+dz,lawnColor.getHex()];
  });
  for(let i=0;i<69;i++){
    const x=random()*12-6,z=bank(x)+.21+random()*9.2;
    dot(field,pick(night?[0x31716b,0x44877a]:[0x94d673,0xb1e782,0xa5de73]),
      x,.00065+random()*.0005,z,.086+random()*.20,.04+random()*.109);
  }
  const gingham=at(field,-2.15,0,2.18,0,-.126);
  const width=5.66,depth=5.23;
  function onPicnic(x,z){
    const u=x+2.15,v=z-2.18;
    return (Math.abs(u*cos(.126)+v*sin(.126))<width/2+.12&&Math.abs(v*cos(.126)-u*sin(.126))<depth/2+.09)||
      Math.hypot(x-1.083,z-2.05)<.31;
  }
  const checked=night?[0xc9c4cd,0xcf899f,0xb2567f]:[0xfff8e4,0xffb5bc,0xff788a];
  block(gingham,tone(0x81c56a,0x26566b),.035,.002,.056,width+.07,.002,depth+.084,0,true);
  block(gingham,checked[0],0,.005,0,width,.004,depth,0,true);
  const cw=(width-.157)/16,ch=(depth-.185)/14;
  for(let i=0;i<16;i++)for(let j=0;j<14;j++){
    const x=(i-7.5)*cw,z=(j-6.5)*ch;
    if(i%2+j%2)block(gingham,checked[i%2+j%2],x,.007,z,cw,.0025,ch,0,true);
  }
  for(let i=0;i<8;i++)block(gingham,checked[0],(2*i-6.5)*cw,.009,0,.018,.001,depth-.15,0,true);
  for(let i=0;i<7;i++)block(gingham,checked[0],0,.0102,(2*i-5.5)*ch,width-.15,.001,.027,0,true);
  for(const side of [-1,1]){
    block(gingham,checked[2],side*(width/2-.037),.011,0,.021,.001,depth,0,true);
    block(gingham,checked[2],0,.0117,side*(depth/2-.035),width,.001,.027,0,true);
    for(let j=0;j<28;j++){
      const fringe=at(gingham,side*(width/2+.065),.0075,(j-13.5)*.181,0,.17*sin(j*4));
      block(fringe,checked[j%2?0:1],0,0,0,.168,.011,.082,0,true);
    }
  }
  // 野餐篮。柳条的竖筋、横圈、提把和红布衬里独立建模。
  const basket=at(field,-5.012,.022,2.14,0,.18,0,1.08);
  dot(basket,tone(0x8abd64,0x3c5b6d),.015,-.007,.07,.702,.475);
  draw(basket,new T.CylinderGeometry(.637,.525,.451,30),0xbb6c39,0,.248,0,1,1,.69);
  const hoop=new T.TorusGeometry(1,.061,6,32);
  for(let j=0;j<6;j++){
    const r=.54+j*.022;
    draw(basket,hoop,j===5?0xffd07c:0xf2a954,0,.061+j*.082,0,r,r*.69,r,-pi/2);
  }
  for(let j=0;j<14;j++){
    const angle=j*.207+.22;
    line(basket,j%2?0xd88043:0xffbd69,.022,[[.54*cos(angle),.037,.376*sin(angle)],
      [.59*cos(angle+.029),.22,.416*sin(angle+.029)],[.65*cos(angle),.465,.446*sin(angle)]],4);
  }
  const handle=Array.from({length:17},(_,i)=>[.608*cos(i*pi/16),.449+.736*sin(i*pi/16),-.042]);
  line(basket,0xb76836,.049,handle,21);
  line(basket,0xf7af57,.026,handle.map(([x,y,z])=>[x,y+.018,z+.032]),21);
  round(basket,0xffeaca,0,.465,.015,.618,.080,.437);
  block(basket,cream,.232,.334,.396,.314,.334,.062,-.146);
  for(let j=0;j<3;j++)block(basket,rose,.126+j*.107,.354,.433,.035,.30,.014,-.146);
  for(let j=0;j<2;j++)block(basket,rose,.248,.266+j*.107,.443,.307,.036,.012,-.146);
  for(const sign of [-1,1]){
    round(basket,0xe64f66,-.412+sign*.089,.422,.388,.13,.075,.049,sign*.31);
    block(basket,rose,-.413+sign*.064,.346,.398,.07,.187,.037,sign*.49);
  }
  round(basket,0xffbc49,-.412,.408,.455,.064);
  const loaf=at(basket,-.264,.697,-.09,0,0,.43);
  round(loaf,0xf5ad47,0,0,0,.183,.462,.156);
  for(let j=0;j<3;j++)round(loaf,0xffde92,.002,.031+.124*j,.136-.016*j,.126-j*.012,.032,.019,-.31);
  for(const [x,z,c] of [[.14,-.086,0xff7753],[.365,.054,0xffbe47],[-.059,.219,0xf55757]]){
    round(basket,c,x,.624,z,.189,.183,.186);
    pole(basket,wood,x,.799,z,.018,.084);
    pea(basket,0x5daa4c,x+.065,.813,z,.11,.048,.054,.37);
  }
  // 猫爪小饼干和野莓汽水留在毯角，不挤占主角的动作范围。
  const tray=at(field,.03,.025,2.74,0,.28);
  dot(tray,tone(0xcc7179,0x774462),0,-.009,.074,.518,.48);
  pole(tray,0x4b9c93,0,.015,0,.493,.061);
  pole(tray,cream,0,.056,0,.457,.038);
  for(const [x,z] of [[-.217,-.052],[.109,.117]]){
    pole(tray,0xc87734,x,.124,z,.184,.097);pole(tray,0xfdb85f,x,.173,z,.169,.028);
    dot(tray,wood,x,.188,z+.035,.072,.058);
    for(let k=-1;k<=1;k++)dot(tray,wood,x+k*.075,.188,z-.061+.021*Math.abs(k),.028,.035);
  }
  for(const x of [.006,.191]){
    round(tray,0xf44859,x,.173,-.176,.089,.087,.084);
    line(tray,0x52833f,.011,[[x,.227,-.176],[x-.013,.259,-.179],[.103,.369,-.22]],5);
  }
  const drink=at(field,1.083,.013,2.05);
  dot(drink,tone(0x7cb961,0x305863),.024,-.007,.084,.269,.22);
  draw(drink,new T.CylinderGeometry(.208,.157,.436,24),0xfcf2cb,0,.227,0);
  pole(drink,0xe4833e,0,.259,0,.205,.212);
  pea(drink,cream,0,.247,.206,.043,.033,.01);
  for(let k=-1;k<=1;k++)pea(drink,cream,k*.047,.301,.20,.013,.018,.012);
  pole(drink,0xffcd58,0,.456,0,.224,.043);
  draw(drink,post,0xed696e,.039,.563,0,.027,.353,.027,0,0,-.27);
  round(drink,0x87bd5d,-.067,.495,.02,.128,.063,.068,.55);

  // 樱花树主要从左右探入，花团分明暗两层，近处才刻单朵的花瓣。
  function flower(x,y,z,r,c,center,spin=0){
    const g=at(field,x,y,z,-.33,0,spin,r);
    for(let k=0;k<5;k++){
      const a=k*tau/5;
      draw(g,patch,c,.524*sin(a),.524*cos(a),.006*k,.386,.49,1,0,0,-a,true);
    }
    draw(g,patch,center,0,0,.036,.25,.25,1,0,0,0,true);
  }
  function cherry(s){
    const bark=at(field,s*5.99,.011,-.84,0,0,s*.048);
    const branch=(pts,r,c=0x7c473d)=>line(bark,c,r,pts.map(([x,y,z])=>[-s*x,y,z]),12);
    branch([[-.14,-.16,0],[.194,.66,.04],[.044,1.51,.048],[.264,2.26,0],[.167,3.02,0]],.258);
    branch([[-.084,-.16,.238],[.196,.59,.278],[.066,1.42,.278],[.182,1.95,.27]],.057,0xaa6b4d);
    branch([[.115,1.496,0],[.482,1.95,.018],[1.156,2.32,.01],[1.608,2.85,-.08]],.128);
    branch([[.738,2.096,.027],[.998,2.19,.074],[1.62,2.227,.036],[1.926,2.641,.042]],.064);
    branch([[.183,1.835,.038],[-.203,2.34,.011],[-.498,2.49,0]],.17);
    branch([[.203,.098,.052],[.492,.086,.184],[.967,-.036,.283]],.115);
    for(let j=0;j<4;j++){
      pea(bark,0x397b59,-s*(.062+j*.155),.112+j*.087,j*.067,.256,.285,.233);
    }
    const tufts=[[.17,3.89,1.04],[.985,3.61,.89],[1.77,3.55,.852],[2.13,3.92,.624],
      [.238,2.933,.864],[.955,2.943,.698],[1.668,2.874,.616],[.025,2.356,.604],[.481,2.471,.451]];
    for(const [dx,h,r] of tufts){
      const x=s*(5.96-dx),y=h+(s>0?.123:0),z=-.88+.198*sin(dx*3+h);
      round(field,0xe786a4,x,y-.20*r,z,r,.711*r,r*.657);
      for(let j=0;j<9;j++){
        const a=tau*j/9,rad=r*(.366+random()*.186);
        const shade=j>4?pick([0xffaabc,0xf593b5,0xffbaca]):pick([0xffcfdf,0xffc4cd,0xffe0dc]);
        round(field,shade,x+.688*r*cos(a),y+.412*r*sin(a)+r*.034,z+r*(.134+random()*.246),rad,rad*.86,rad*.75);
      }
      for(let j=0;j<7;j++){
        flower(x+(random()-.5)*r*1.69,y+(.34-random())*r,z+.77*r,.06+random()*.053,
          tone(j%2?0xffe8ec:0xffd4df,j%2?0xc0a9d3:0x9d85b9),tone(0xff9d8b,0xeb9e94),j*.52);
      }
    }
    // 树影落在岸边，碎花随枝梢稀疏散开。
    for(let i=0;i<9;i++){
      const x=(5.93-.95*random())*s;
      dot(field,tone(0x69bd73,0x245b62),x,.00165+i*.000037,-.83+random()*1.47,.34+random()*.49,.19+random()*.243);
    }
    for(let i=0;i<15;i++){
      const dx=i*.118;
      flower(s*(5.74-dx),2.255+.28*dx+.082*sin(i*2.11),-.29+.028*i,.053+random()*.04,
        tone(0xffb5ca,0xb883b0),tone(0xffedbd,0xeeb2cb),i*.22);
    }
    // 挂在枝梢的纸灯，灯芯用自发光色，不开额外点光源。
    const lantern=at(field,4.988*s,2.213,-.614);
    pole(lantern,wood,0,-.324,0,.014,.78);
    draw(lantern,bean,tone(0xffbd6b,0xffb759),0,-.926,0,.224,.305,.224,0,0,0,true);
    for(let j=-2;j<=2;j++){
      const w=.226-.016*j*j;
      pole(lantern,0xf48650,0,-.926+.097*j,0,w,.016);
    }
    for(const dir of [-1,1])pole(lantern,wood,0,-.926+dir*.276,0,.126,.062);
    draw(lantern,cone,rose,0,-1.407,0,.051,.204,.051);
    lamps.push([4.988*s,1.309,-.37,.66]);
    flower(4.988*s,1.287,-.384,.083,tone(0xffebcc,0xfff8bd),tone(0xf1744b,0xffae4a));
  }
  cherry(-1);cherry(1);
  function tufts(x,z,h){
    if(onPicnic(x,z))return;
    const g=at(field,x,.001,z,0,sin(3*x)*.35,0,h);
    for(let i=-1;i<=1;i++){
      draw(g,bud,i===0?0x6fba49:0x98d648,i*.246,.39,.045*i,.126,i===0?.553:.441,.088,0,0,-i*.59);
    }
  }
  function daisies(x,z,n,r){
    for(let i=0;i<n;i++){
      const dx=(random()-.5)*r*2.1,dz=(random()-.5)*r*1.46,h=.099+random()*.172,w=.05+random()*.065;
      const xx=x+dx,zz=z+dz,col=pick(night?[0xb2c7ec,0xa989cb,0xe8b675]:[0xfffbdf,0xfff6ee,0xffbfce,0xffe061]);
      if(onPicnic(xx,zz))continue;
      pole(field,0x4ca656,xx,h*.49,zz,.012,h);
      pea(field,0x6ebc44,xx+.032,h*.45,zz,.083,.028,.034,.553);
      flower(xx,h,zz+.016,w,col,tone(0xffb438,0xf19347),i);
    }
  }
  for(let i=0;i<61;i++){
    const x=random()*12-6;
    let z=bank(x)+.074+random()*9.34;
    if(x>-5.22&&x<.811&&z>-.71&&z<5.3)z=bank(x)+.01+random()*.70;
    tufts(x,z,.08+random()*.20);
  }
  for(const [x,z,n,r] of [[-5.24,.10,8,.52],[-4.37,-1.26,4,.29],[-5.39,4.031,7,.44],
    [.78,-.346,8,.554],[1.689,.536,5,.39],[1.408,2.808,6,.377],
    [4.816,-1.344,8,.71],[4.158,1.177,5,.67],[3.464,5.92,6,.88],[-.108,6.016,7,.768]])daisies(x,z,n,r);
  for(let j=0;j<44;j++){
    const x=(j%2?1:-1)*(2.89+random()*3.2),z=-.75+random()*6.839;
    dot(field,tone(j%3?0xffccd8:0xffefea,j%3?0xbba1ca:0x9191c2),x,.016,z,.027+random()*.034,.079,random()*pi);
  }
  batch(field,'樱花树下');
  if(night){
    // 同一张网格上的加色光晕，关闭深度写入，避免遮蔽后绘制的粒子。
    const positions=[],colors=[],indices=[];
    for(const [x,y,z,r] of lamps){
      const k=positions.length/3;
      positions.push(x,y,z);colors.push(1,.394,.092,.41);
      for(let i=0;i<=18;i++){
        const a=tau*i/18;
        positions.push(x+cos(a)*r,y+sin(a)*r*.948,z-sin(a)*r*.317);
        colors.push(1,.413,.081,0);if(i)indices.push(k,k+i,k+i+1);
      }
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));geo.setAttribute('color',new T.Float32BufferAttribute(colors,4));
    geo.setIndex(indices);
    root.add(new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending})));
  }
  let angle=-.388,started=false;
  function update(t,dt=0,mood=0){
    if(started&&reduce)return;
    started=true;
    const time=reduce?0:t;
    if(!reduce)angle=(angle-Math.min(.1,dt)*(.237+.135*mood))%tau;
    wheel.rotation.set(-.114,0,angle);
    drifting.position.x=.26*sin(time*.142);
    const x=.795+.402*sin(time*.239),z=-4.123+.099*cos(time*.371);
    sailing.position.set(x,lakeY+.039+.015*sin(time*2.09),z);
    sailing.rotation.set(-.061+.025*sin(time*1.77),-.237,.041*sin(time*1.542));
    ripples.position.set(x,lakeY,z);
    for(let i=0;i<waves.length;i++){
      const w=waves[i],phase=w.phase+time*.777;
      pose.position.set(w.x+.156*sin(phase),lakeY+.016+(i%7)*.00018,w.z);
      pose.scale.set(w.w*(.76+.41*cos(phase)),1,w.d*(1+.32*sin(phase)));
      pose.rotation.set(0,0,0);pose.updateMatrix();gleam.setMatrixAt(i,pose.matrix);
    }
    gleam.instanceMatrix.needsUpdate=true;
  }
  update(0,0,0);
  return {update};
}
