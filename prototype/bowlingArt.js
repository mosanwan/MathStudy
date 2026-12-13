// 湖畔木球道。场景、观众、毛线球、瓶各自合批；物理、投影、光照交给球局。
function makeBowlingArt(world){
  const T=THREE,{PI:pi,sin,cos,sqrt}=Math,tau=2*pi;
  const calm=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  const shade=new T.MeshLambertMaterial({vertexColors:true});
  const print=new T.MeshBasicMaterial({vertexColors:true});
  const shell=new T.MeshPhongMaterial({vertexColors:true,shininess:38,specular:0x383734});
  const scene=new T.Group();scene.name='湖畔猫咪保龄馆';world.add(scene);
  const staticArt=new T.Group(),unlit=new T.Group();
  const ivory=0xfff6da,gold=0xffbc43,coral=0xff705e,mint=0x47c7ac,teal=0x137c80,
    wood=0xb16640,brown=0x713e39,ink=0x462940,peach=0xff999d;
  const block=new T.BoxGeometry(),bean=new T.SphereGeometry(1,10,6),
    bud=new T.SphereGeometry(1,7,5),sphere=new T.SphereGeometry(1,16,9),
    pillar=new T.CylinderGeometry(1,1,1,12),cone=new T.ConeGeometry(1,1,10),
    disk=new T.CircleGeometry(1,16).rotateX(-pi/2);
  function part(parent,x=0,y=0,z=0,rx=0,ry=0,rz=0){
    const g=new T.Group();g.position.set(x,y,z);g.rotation.set(rx,ry,rz,'YXZ');parent.add(g);return g;
  }
  function stamp(g,geo,c,x=0,y=0,z=0,sx=1,sy=1,sz=1,rx=0,ry=0,rz=0){
    const m=new T.Mesh(geo,shade);m.userData.tint=c;
    m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.rotation.set(rx,ry,rz,'YXZ');g.add(m);
    return m;
  }
  const dot=(g,c,x,y,z,a,b=a,d=a,rz=0)=>stamp(g,bud,c,x,y,z,a,b,d,0,0,rz);
  const oval=(g,c,x,y,z,a,b=a,d=a,rz=0)=>stamp(g,bean,c,x,y,z,a,b,d,0,0,rz);
  const box=(g,c,x,y,z,w,h,d,ry=0)=>stamp(g,block,c,x,y,z,w,h,d,0,ry);
  const post=(g,c,x,y,z,r,h)=>stamp(g,pillar,c,x,y,z,r,h,r);
  const spot=(g,c,x,y,z,w,d,a=0)=>stamp(g,disk,c,x,y,z,w,1,d,0,a);
  const tint=new T.Color(),v=new T.Vector3(),nrm=new T.Matrix3();
  // 瓶和角色只在制作时合并一次，所有同款模型共享最终顶点与索引。
  function merge(items){
    let vertices=0,indices=0;
    for(const m of items){
      const geo=m.geometry;vertices+=geo.attributes.position.count;
      indices+=geo.index?.count??geo.attributes.position.count;
    }
    const pos=new Float32Array(vertices*3),nor=new Float32Array(vertices*3),rgb=new Float32Array(vertices*3);
    const tri=vertices>65535?new Uint32Array(indices):new Uint16Array(indices);
    let start=0,offset=0;
    for(const m of items){
      const geo=m.geometry,{position,normal,color}=geo.attributes,ids=geo.index?.array;
      nrm.getNormalMatrix(m.matrixWorld);tint.set(m.userData.tint);
      for(let j=0;j<position.count;j++){
        const k=(start+j)*3;
        v.fromBufferAttribute(position,j).applyMatrix4(m.matrixWorld).toArray(pos,k);
        v.fromBufferAttribute(normal,j).applyNormalMatrix(nrm).toArray(nor,k);
        if(color)v.fromBufferAttribute(color,j).toArray(rgb,k);else tint.toArray(rgb,k);
      }
      for(let j=0;j<(ids?.length??position.count);j++)tri[offset++]=start+(ids?ids[j]:j);
      start+=position.count;
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.BufferAttribute(pos,3));geo.setAttribute('normal',new T.BufferAttribute(nor,3));
    geo.setAttribute('color',new T.BufferAttribute(rgb,3));geo.setIndex(new T.BufferAttribute(tri,1));
    return geo;
  }
  function bake(g){
    const parts=[];g.updateMatrixWorld(true);g.traverse(m=>{if(m.isMesh)parts.push(m)});
    return merge(parts);
  }
  function batch(group,material){
    const shapes=new Map(),rest=[];
    group.updateMatrixWorld(true);
    group.traverse(m=>{
      if(!m.isMesh)return;
      if(!shapes.has(m.geometry))shapes.set(m.geometry,[]);
      shapes.get(m.geometry).push(m);
    });
    let instances;
    for(const [geo,items] of shapes){
      if(items.length<12){rest.push(...items);continue}
      if(!instances){instances=material.clone();instances.vertexColors=false}
      const mesh=new T.InstancedMesh(geo,instances,items.length);
      items.forEach((m,i)=>{
        mesh.setMatrixAt(i,m.matrixWorld);mesh.setColorAt(i,tint.set(m.userData.tint));
      });
      scene.add(mesh);
    }
    if(rest.length)scene.add(new T.Mesh(merge(rest),material));
  }
  function pipe(g,c,r,pts,seg=12){
    const path=new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p)));
    stamp(g,new T.TubeGeometry(path,seg,r,5,false),c);
  }
  function plaque(w,d,h,r,b){
    const x=w/2-b,y=d/2-b,p=new T.Shape();
    p.moveTo(-x+r,-y);p.lineTo(x-r,-y);p.quadraticCurveTo(x,-y,x,-y+r);
    p.lineTo(x,y-r);p.quadraticCurveTo(x,y,x-r,y);p.lineTo(-x+r,y);
    p.quadraticCurveTo(-x,y,-x,y-r);p.lineTo(-x,-y+r);p.quadraticCurveTo(-x,-y,-x+r,-y);
    return new T.ExtrudeGeometry(p,{depth:h-b*2,bevelSegments:2,bevelSize:b,bevelThickness:b,curveSegments:4})
      .rotateX(-pi/2).translate(0,b-h,0);
  }
  function paw(g,c,x,z,r){
    spot(g,c,x,.003,z+r*.20,r*.51,r*.40);
    for(const k of [-1.5,-.5,.5,1.5]){
      spot(g,c,x+r*k*.37,.004,z-r*(Math.abs(k)===.5?.44:.24),r*.148,r*.214,-k*.32);
    }
  }
  // 球道的唯一接触面在 y=0。浅色拼板一直铺到两侧缓冲带，中心不画瞄准线。
  stamp(staticArt,plaque(10.98,13.62,.51,.75,.06),0x985034,0,-.14,0);
  stamp(staticArt,plaque(10.95,13.6,.24,.74,.05),0xf7aa60,0,-.075,0);
  stamp(staticArt,plaque(10.67,13.32,.16,.65,.035),0xc98150,0,-.012,0);
  const plankColors=[0xffdfaa,0xffdfa9,0xffe2b5,0xffd89e,0xffe6ba,0xffdca1,0xffe2ae];
  const w=9.8/17;
  for(let i=0;i<17;i++){
    const x=(i-8)*w;
    let z=-6.28;
    for(let j=0;z<6.27;j++){
      const end=Math.min(6.28,z+(j?3.66+(i+j)%3*.52:1.6+(i*3%7)*.49));
      box(staticArt,plankColors[(i*3+j*2)%7],x,-.03,(z+end)/2,w-.012,.06,end-z-.012);
      if(end-z>2.1&&((i*7+j)%4===0)){
        spot(unlit,0xf4ca90,x-.14,.001,(z+end)/2,.018,.52);
        spot(unlit,0xffefc4,x+.10,.001,(z+end)/2-.12,.014,.28);
      }
      z=end;
    }
  }
  // 软垫护栏和彩色爪章，所有支撑件都在球道外侧。
  const bumper=plaque(.54,12.86,.41,.21,.055),trim=plaque(.62,12.94,.15,.17,.034);
  const endcap=plaque(10.39,.47,.29,.18,.045);
  for(const sign of [-1,1]){
    const x=sign*5.25;
    stamp(staticArt,trim,0x884637,x,.035,0);
    stamp(staticArt,bumper,teal,x,.32,0);
    stamp(staticArt,trim,mint,x,.40,0);
    stamp(staticArt,endcap,sign<0?0x2e9d93:0xe39957,0,sign<0?.23:.10,sign*6.52);
    for(const z of [-5.97,-3.11,0,3.11,5.97]){
      post(staticArt,brown,x,.359,z,.39,.115);
      post(staticArt,gold,x,.432,z,.36,.119);
      post(staticArt,ivory,x,.498,z,.296,.036);
      paw(part(unlit,x,.516,z,0,sign*.29),z===0?coral:0xd9843f,0,0,.297);
    }
    for(let j=0;j<4;j++){
      const z=-4.5+j*3;
      for(const u of [-.42,.0,.42])oval(unlit,0xffffb0,x,.409,z+u,.067,.034,.069);
    }
  }
  // 小码头。球馆悬在湖面上，两旁留出一条见水的窄缝。
  const dock=plaque(3.71,7.63,.37,.5,.048),rim=plaque(3.8,7.72,.155,.54,.035);
  const seat=plaque(1.66,1.64,.26,.43,.049);
  const raftX=6.32,raftZ=-6.55;
  const roost=[];
  for(const side of [-1,1]){
    const x=side*7.84;
    stamp(staticArt,rim,wood,x,-.275,.20);stamp(staticArt,dock,0xf7b879,x,.026,.20);
    for(let j=0;j<12;j++){
      const z=-3.13+j*.606;
      box(staticArt,0xe1985a,x,.026,z,3.50,.012,.026);
    }
    for(const z of [-3.25,3.61]){
      for(const sx of [-1.39,1.39]){
        post(staticArt,wood,x+sx,.10,z,.167,.61);post(staticArt,ivory,x+sx,.34,z,.184,.075);
      }
    }
    // 侧边记分牌下面并排坐两只，另一只坐在远处的游泳圈里。
    roost.push({x:side*raftX,y:-.106,z:raftZ,side,i:0});
    for(let i=1;i<3;i++){
      const xx=x+side*(i===1?.89:-.89),zz=i===1?2.22:2.46;
      stamp(staticArt,seat,brown,xx,.158,zz);
      stamp(staticArt,seat,[0x73d3b4,0xfb9399,0x67bde1][(i+(side===1?1:0))%3],xx,.302,zz);
      roost.push({x:xx,y:.318,z:zz,side,i});
    }
  }

  // 两端的低垂彩旗、奶糖小灯和弯曲绳索不跨过球道。
  const flag=new T.Shape();flag.moveTo(-.28,0);flag.lineTo(.28,0);flag.lineTo(.045,-.5);
  flag.quadraticCurveTo(0,-.57,-.045,-.5);flag.closePath();
  const pennant=new T.ExtrudeGeometry(flag,{depth:.025,bevelSize:.016,bevelThickness:.012,bevelSegments:1,curveSegments:3});
  const bulbs=[];
  for(const side of [-1,1])for(const back of [-1,1]){
    const near=back<0?7.36:5.97,far=back<0?10.67:9.89;
    function cordPos(t){
      return [side*(near+(far-near)*t),1.16+.14*t-.44*sin(pi*t),back<0?-6.86+.14*t:4.74-.44*t];
    }
    pipe(staticArt,brown,.027,Array.from({length:9},(_,i)=>cordPos(i/8)),16);
    for(const u of [0,1]){
      const [x,y,z]=cordPos(u);
      post(staticArt,wood,x,y*.5-.26,z,.098,y+.67);
      post(staticArt,ivory,x,y-.13,z,.133,.088);post(staticArt,teal,x,y+.003,z,.211,.142);
      stamp(unlit,bean,0xffdc72,x,y+.242,z,.258,.27,.258);
      dot(unlit,0xfffce1,x-.093,y+.374,z+.15,.079);
      stamp(staticArt,cone,coral,x,y+.51,z,.284,.214,.284);
      dot(staticArt,gold,x,y+.645,z,.070);
    }
    for(let j=1;j<10;j++){
      const t=j/10,[x,y,z]=cordPos(t);
      if(j%2){
        const g=part(staticArt,x,y,z,-.58,side*back*.10,side*(-.32*cos(pi*t)));
        stamp(g,pennant,[coral,gold,0x43c4bd,0xff9f9e,0x65b6ed][(j-1)>>1]);
        dot(g,ivory,0,-.16,.043,.053,.053,.018);
      }else bulbs.push([x,y-.092,z]);
    }
    // 手工编织的救生圈，四块珊瑚色布片沿环面贴合。
    const ring=part(staticArt,side*(back<0?raftX:7.75),-.22,back<0?raftZ:5.8,-1.28,.28);
    stamp(ring,new T.TorusGeometry(.539,.147,8,24),ivory);
    const patch=new T.TorusGeometry(.539,.157,8,6,.66);
    for(let j=0;j<4;j++)stamp(ring,patch,coral,0,0,0,1,1,1,0,0,.34+j*pi/2);
  }
  // 湖水和莲叶只用于球馆四周的留白。没有透明叠层，水波不需要深度排序。
  stamp(unlit,new T.PlaneGeometry(32,30).rotateX(-pi/2),0x7ad9d1,0,-.742,0);
  const leaf=new T.CircleGeometry(1,20,.15,tau-.30).rotateX(-pi/2);
  function lotus(x,z,r,a,flower){
    stamp(staticArt,leaf,0x2a9c81,x,-.65,z,r,1,.84*r,0,a);
    stamp(staticArt,leaf,0x77cf96,x,-.625,z,r*.91,1,.77*r,0,a);
    if(!flower)return;
    for(let j=0;j<7;j++){
      const t=j*tau/7;
      stamp(staticArt,bud,j%2?0xff9bb7:0xffc2d0,x+r*.28*sin(t),-.52,z+r*.28*cos(t),
        r*.136,r*.14,r*.32,-.42,t);
    }
    oval(staticArt,0xffcb43,x,-.41,z,r*.22,r*.14,r*.22);
  }
  for(const side of [-1,1]){
    for(let j=0;j<7;j++){
      lotus(side*(10.52+.29*cos(j*2)),-6.71+2.1*j,.57+j%3*.09,.9*j,j%2===1);
    }
    for(const dir of [-1,1]){
      lotus(side*(dir<0?7.95:6.27),dir*6.83,.86,dir*1.54,true);
      lotus(side*6.98,dir*7.46,.47,.72,false);
      lotus(side*8.9,dir*5.27,.64,.34,false);
      for(let j=0;j<5;j++){
        const x=side*(9.2+.56*sin(j*3)),z=dir*(6.33+.5*cos(j*5));
        oval(staticArt,j%2?0x4dac75:0x74bf77,x,-.36,z,.126,.58,.12,(j-2)*.32);
        if(j%2){
          post(staticArt,0x497650,x,-.12,z,.027,1.34);
          oval(staticArt,0xbc6a36,x,.544,z,.089,.296,.09);
        }
      }
    }
  }
  for(let j=0;j<58;j++){
    const x=(j%2?1:-1)*(5.65+(j*73%53)/9),z=(j*51%113)/7-8;
    spot(unlit,j%3?0xbdf4da:0x56bdbc,x,-.731,z,.16+.07*(j%5),.034);
  }
  // 围巾观众，各有自己的脸和耳朵。身体各款只烘焙一次，举爪动作单独实例化。
  function fan(fur,accent,bib,style){
    const g=new T.Group();
    pipe(g,fur,.089,[[.13,.23,-.12],[.54,.23,-.16],[.60,.40,-.22],[.53,.53,-.19]]);
    oval(g,fur,0,.37,0,.43,.39,.36);oval(g,bib,0,.34,.16,.31,.30,.24);
    for(const side of [-1,1])oval(g,bib,.241*side,.118,.184,.183,.128,.185);
    oval(g,accent,0,.551,.045,.468,.145,.391);
    oval(g,accent,-.258,.345,.32,.095,.203,.037,-.45);
    oval(g,gold,0,.493,.406,.104,.098,.091);
    const head=part(g,0,.941,0,-.57);
    for(const side of [-1,1]){
      stamp(head,cone,fur,side*.405,.382,-.036,.242,.523,.182,0,0,-side*.364);
      stamp(head,cone,0xffafa6,side*.416,.436,.028,.149,.34,.144,0,0,-side*.364);
    }
    stamp(head,sphere,fur,0,0,0,.607,.505,.475);
    oval(head,bib,0,-.146,.300,.401,.254,.202);
    for(const side of [-1,1]){
      if(style===1)oval(head,0x824e45,.238*side,.058,.366,.177,.166,.115,side*.24);
      if(style===2)oval(head,0xf79750,.44*side,.11,.245,.126,.202,.078,side*.43);
      if(style===0){
        oval(head,ink,side*.209,.008,.463,.061,.079,.043);
        dot(head,0xfffdf5,side*.209-.018,.037,.505,.018);
      }else{
        const x=side*.216;
        pipe(head,ink,.026,[[x-.078,-.006,.456],[x,.046,.481],[x+.078,-.006,.451]],7);
      }
      oval(head,peach,side*.332,-.086,.402,.093,.043,.042);
      pipe(head,ink,.017,[[0,-.109,.511],[side*.065,-.154,.5],[side*.115,-.115,.494]],6);
    }
    oval(head,ink,0,-.082,.515,.046,.032,.026);
    if(style===0){
      for(let k=-1;k<=1;k++)oval(head,0xc3713e,k*.127,.31,.348,.042,k?.092:.14,.033,-k*.16);
    }
    if(style===2){
      oval(head,accent,-.45,.323,.261,.118,.082,.053,-.38);
      oval(head,accent,-.265,.316,.283,.116,.083,.052,.37);
      dot(head,gold,-.36,.318,.311,.057);
    }
    return bake(g);
  }
  const fans=[fan(0xf8ab56,0x239997,ivory,0),fan(0xf6d5ad,0xf16671,ivory,1),fan(0xfff5df,0x9385de,0xfff5df,2)];
  const pawModel=new T.Group();
  oval(pawModel,ivory,0,0,0,.163,.185,.159);dot(pawModel,peach,0,-.047,.139,.078,.062,.021);
  for(let k=-1;k<=1;k++)dot(pawModel,peach,.072*k,.047,.145,.024,.034,.019);
  const cheers=new T.InstancedMesh(bake(pawModel),shade,roost.length*2);
  cheers.instanceMatrix.setUsage(T.DynamicDrawUsage);cheers.frustumCulled=false;scene.add(cheers);
  roost.forEach((p,i)=>{
    p.mesh=new T.Mesh(fans[p.side<0?p.i:2-p.i],shade);p.phase=i*1.47;
    scene.add(p.mesh);
  });
  const smallLights=new T.InstancedMesh(bud,new T.MeshBasicMaterial(),bulbs.length);
  bulbs.forEach((_,i)=>smallLights.setColorAt(i,tint.set([0xfffdc4,0xffc095,0xfffae5][i%3])));
  smallLights.instanceMatrix.setUsage(T.DynamicDrawUsage);smallLights.frustumCulled=false;scene.add(smallLights);
  const starShape=new T.Shape();
  for(let i=0;i<10;i++){
    const r=i%2?.52:1,a=i*pi/5;
    if(!i)starShape.moveTo(0,1);else starShape.lineTo(r*sin(a),r*cos(a));
  }
  starShape.closePath();
  const stars=new T.InstancedMesh(new T.ExtrudeGeometry(starShape,{depth:.2,bevelSize:.035,bevelThickness:.04,bevelSegments:1}),
    new T.MeshBasicMaterial(),roost.length*2);
  stars.instanceMatrix.setUsage(T.DynamicDrawUsage);stars.frustumCulled=false;scene.add(stars);
  for(let i=0;i<stars.count;i++)stars.setColorAt(i,tint.set(i%2?0xfffdba:0xffab3a));
  batch(staticArt,shade);batch(unlit,print);

  // 外层纱线在半径 .52 内收口。几束不同走向的粗线让球的滚动方向清晰可见。
  const wool=new T.Group();
  stamp(wool,new T.SphereGeometry(.475,26,18),0xc32353);
  for(const [axis,count,r,pitch,strand,colors] of [
    [[.12,1,.44],13,.476,.062,.029,[0xf24964,0xe92c51,0xf44969]],
    [[.91,.23,-.72],6,.484,.065,.031,[0xff805d,0xff5e61,0xfb5366]],
    [[-.92,.82,.35],5,.49,.061,.03,[0xfd4664,0xff7780,0xff9c7c,0xff5466,0xed3457]]
  ]){
    const dir=new T.Vector3(...axis).normalize();
    const rotate=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,0,1),dir);
    for(let j=0;j<count;j++){
      const height=(j-(count-1)/2)*pitch;
      const thread=new T.TorusGeometry(sqrt(r*r-height*height),strand,5,28).applyQuaternion(rotate);
      stamp(wool,thread,colors[j%colors.length],height*dir.x,height*dir.y,height*dir.z);
    }
  }
  const ball=new T.Group();ball.name='珊瑚绒毛线球';world.add(ball);
  ball.add(new T.Mesh(bake(wool),shade));

  // 宽腹、细颈、圆头，底面原点就是翻倒轴。共用一个带条纹和爪印的车削网格。
  const blue=0x1970c5,navy=0x104383,sky=0x49b8ec,cream=0xfff9e9;
  const profile=[
    [0,0,navy],[.285,0,navy],[.324,.015,navy],[.374,.067,blue],[.412,.143,blue],
    [.432,.229,blue],[.435,.305,blue],[.43,.375,blue],[.412,.455,blue],[.382,.534,blue],
    [.33,.62,blue],[.273,.70,sky],[.266,.709,cream],[.22,.76,cream],[.182,.827,cream],
    [.176,.845,0xff6254],[.168,.884,0xff6254],[.167,.889,cream],[.164,.928,cream],
    [.165,.934,coral],[.174,.964,coral],[.177,.97,cream],[.209,1.013,cream],
    [.232,1.069,cream],[.235,1.11,cream],[.23,1.157,cream],[.211,1.207,cream],
    [.186,1.245,cream],[.143,1.281,cream],[.085,1.308,cream],[.036,1.318,cream],[0,1.32,cream]
  ];
  const pottery=new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),20);
  const stripes=new Float32Array(pottery.attributes.position.count*3);
  for(let i=0;i<stripes.length;i+=3)tint.set(profile[(i/3)%profile.length][2]).toArray(stripes,i);
  pottery.setAttribute('color',new T.BufferAttribute(stripes,3));
  const bottle=new T.Group();
  stamp(bottle,pottery,cream);
  // 爪印沿曲面贴合，避免从斜上方看时飘在瓶身前面。
  function enamel(x,y,w,h){
    const glyph=new T.CircleGeometry(1,12),p=glyph.getAttribute('position');
    for(let j=0;j<p.count;j++){
      const xx=x+w*p.getX(j),yy=y+h*p.getY(j);
      const k=profile.findIndex(([,level])=>level>yy);
      const [r0,y0]=profile[k-1],[r1,y1]=profile[k];
      const r=r0+(r1-r0)*(yy-y0)/(y1-y0)+.0085;
      p.setXYZ(j,xx,yy,sqrt(r*r-xx*xx));
    }
    glyph.computeVertexNormals();stamp(bottle,glyph,cream);
  }
  enamel(0,.495,.097,.061);
  for(const k of [-1.5,-.5,.5,1.5])enamel(k*.07,Math.abs(k)>.5?.566:.606,.028,.033);
  const pinShape=bake(bottle);
  function spawnPin(i){
    const pin=new T.Group();pin.name='蓝瓷球瓶-'+i;
    pin.add(new T.Mesh(pinShape,shell));world.add(pin);return pin;
  }

  const pose=new T.Object3D(),matrix=new T.Matrix4();
  let response=0;
  function update(t,dt,mood){
    const wave=calm?0:t,energy=Math.min(1,Math.max(0,mood||0));
    response=Math.max(energy,response*Math.exp(-4.4*Math.max(0,dt)));
    const cheer=calm?0:response;
    stars.visible=cheer>.035;
    for(let i=0;i<roost.length;i++){
      const p=roost[i],a=wave*2.18+p.phase,lift=cheer*Math.abs(sin(a*3.2));
      const fan=p.mesh;
      fan.position.set(p.x,p.y+.02*(1+sin(a))+.31*lift,p.z);
      fan.rotation.set(-.068,-p.side*.54,.065*sin(a)+.11*cheer*cos(2*a),'YXZ');
      fan.updateMatrix();
      for(const sign of [-1,1]){
        const j=i*2+(sign>0?1:0);
        pose.position.set(.508*sign,.49+.071*sin(a+sign)+lift*.34+cheer*.19,.347);
        pose.rotation.set(-.61,0,sign*(.23+.19*sin(a*2)));pose.scale.setScalar(1);pose.updateMatrix();
        cheers.setMatrixAt(j,matrix.multiplyMatrices(fan.matrix,pose.matrix));
        if(stars.visible){
          pose.position.set(p.x+sign*(.74+.071*sin(a)),1.81+lift*.45+.23*cos(a*2+sign),p.z+.10);
          pose.rotation.set(-.79,0,.49*sin(a*2));pose.scale.setScalar(.182*cheer);pose.updateMatrix();
          stars.setMatrixAt(j,pose.matrix);
        }
      }
    }
    cheers.instanceMatrix.needsUpdate=true;
    if(stars.visible)stars.instanceMatrix.needsUpdate=true;
    for(let i=0;i<bulbs.length;i++){
      pose.position.set(...bulbs[i]);pose.rotation.set(0,0,0);
      const r=.09+.012*sin(wave*2.36+i*.85)+.04*response;
      pose.scale.set(r,r*1.23,r);pose.updateMatrix();smallLights.setMatrixAt(i,pose.matrix);
    }
    smallLights.instanceMatrix.needsUpdate=true;
  }
  update(0,0,0);
  return {ball,spawnPin,update};
}
