// 莲蓬渡船。小船长有单独的驾驶位，客座每趟固定。空船返回不列入载客趟数。
const ferryTrip=(()=>{
  const names=['荷花湾渡口','小兔桃花汀','月光灯市'];
  const variants=[[5,7],[8,7,11],[14,13,15]];
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  const shore=4.07;
  function book(p){
    const old=p.ferry;
    const read=(key,max)=>names.map((_,k)=>{
      const n=old?.[key]?.[k];
      return Number.isSafeInteger(n)&&n>0&&n<=max?n:0;
    });
    return p.ferry={best:read('best',3),rounds:read('rounds',99999)};
  }
  function create(level,round=0){
    const total=variants[level][round%variants[level].length],seats=2+level;
    const full=Math.floor(total/seats),left=total%seats,trips=full+Number(left>0);
    return {level,total,seats,full,left,trips,round,
      a:[0,1.49,-1.7][level],b:[0,-1.26,1.74][level],
      x:-.24,z:[0,1.1,-.76][level],vx:0,vz:0,t:0,age:0,phase:'back',
      done:0,aboard:0,load:0,history:[],lights:[],caught:0,need:[3,4,7][level],
      errors:0,attempts:0,boost:0,cool:0,guide:0,saved:false};
  }
  function goal(s){return s.phase==='sail'?{x:shore,z:s.b}:{x:-shore,z:s.a}}
  const sailing=s=>s.phase==='sail'||s.phase==='back';
  const asking=s=>s.phase==='count'||s.phase==='trips';
  function change(s,phase){
    s.phase=phase;s.age=0;s.vx=s.vz=s.boost=0;s.attempts=0;
  }
  function departure(s){
    change(s,'sail');s.cool=0;
    const n=s.level===2?3:2;
    s.lights=Array.from({length:n},(_,i)=>{
      const f=(i+1)/(n+1),arc=s.level===2?1.88*Math.sin(Math.PI*f)*(s.history.length%2?-1:1):0;
      return {x:(2*f-1)*shore,z:(1-f)*s.a+f*s.b+arc,got:false};
    });
  }
  // 卸完最后一整船后先数商和余数。余下的伙伴上船，才问要载客多少趟。
  function options(s){
    const q=s.full,r=s.left,c=s.seats;
    const choices=s.phase==='count'?[[q,r],[q-1,r+c],[q,r===1?0:r-1]]:[[q+1],[q],[q+2]];
    const turn=(s.round+s.level+(s.phase==='count'?1:2))%3;
    return choices.slice(turn).concat(choices.slice(0,turn));
  }
  function answer(s,index){
    if(!asking(s)||!Number.isInteger(index)||index<0||index>2)return;
    const [n,r]=options(s)[index];
    const correct=s.phase==='count'?n===s.full&&r===s.left:n===s.trips;
    if(!correct){s.errors++;s.attempts++;return false}
    if(s.phase==='count')change(s,'back');else departure(s);
    return true;
  }
  function step(s,control,dt){
    const events=[];
    if(asking(s)||s.phase==='done')return events;
    dt=clamp(dt,0,.1);
    s.t+=dt;s.age+=dt;
    for(const k of ['boost','cool','guide'])s[k]=Math.max(0,s[k]-dt);
    if(sailing(s)){
      const x=control.x||0,z=control.z||0,mag=Math.hypot(x,z);
      const aim=goal(s);
      if(control.guide){s.guide=5;events.push('whistle')}
      if(control.boost&&!s.cool&&mag>.1){s.boost=.69;s.cool=2.3;events.push('boost')}
      const k=mag>.1?(s.boost?6.83:4.14)/Math.max(1,mag):0;
      const drift=k&&s.level===2?.43*Math.sin(s.t*2.81):0;
      const smooth=1-Math.exp(-dt*10);
      s.vx+=(x*k-s.vx)*smooth;s.vz+=(z*k+drift-s.vz)*smooth;
      s.x=clamp(s.x+s.vx*dt,-shore,shore);s.z=clamp(s.z+s.vz*dt,-4.13,4.13);
      if(s.phase==='sail')for(const lamp of s.lights){
        if(!lamp.got&&Math.hypot(s.x-lamp.x,s.z-lamp.z)<1.08){
          lamp.got=true;s.caught++;events.push('lamp');
        }
      }
      if(Math.abs(aim.x-s.x)<.62&&Math.abs(aim.z-s.z)<1.25){
        const arrived=s.phase==='sail';
        s.x=aim.x;s.z=aim.z;s.guide=0;
        if(!arrived)s.load=Math.min(s.seats,s.total-s.done);
        change(s,arrived?'unload':'load');events.push('dock');
      }
      return events;
    }
    const loading=s.phase==='load';
    const landed=clamp(1+Math.floor((s.age-.96)/.23),0,s.load);
    const aboard=loading?landed:s.load-landed;
    if(s.aboard!==aboard){s.aboard=aboard;events.push('seat')}
    if(s.age>=1.22+(s.load-1)*.23){
      if(loading){
        if(s.load<s.seats)change(s,'trips');else departure(s);
      }else{
        s.history.push(s.load);s.done+=s.load;s.load=0;s.lights=[];
        change(s,s.done===s.total?'done':s.total-s.done<s.seats?'count':'back');
      }
      events.push(s.phase);
    }
    return events;
  }
  const stars=s=>s.phase==='done'?1+Number(!s.errors)+Number(s.caught>=s.need):0;
  function record(s,data){
    if(s.phase!=='done'||s.saved)return;
    s.saved=true;
    const n=stars(s),i=s.level,old=data.best[i];
    data.best[i]=Math.max(old,n);
    data.rounds[i]=(data.rounds[i]+1)%100000;
    return {level:i,first:!old,stars:n,extra:Math.max(0,n-old)};
  }
  return {names,book,create,step,goal,sailing,asking,options,answer,stars,record,shore,clamp};
})();

// 小动物共用四种几何和一套会眨眼的面部图形。只有船长使用完整的小猫模型。
function ferryScene(world,s,lobby){
  const T=THREE,pi=Math.PI,tau=pi*2,{sin,cos}=Math,R=ferryTrip;
  const sceneLevel=lobby?1:s.level,night=sceneLevel===2,cream=0xfff2cf,wood=0xa2553a,gold=0xffbe32,ink=0x472444;
  world.background=new T.Color(night?0x235486:0x68ced0);
  world.add(new T.HemisphereLight(night?0xfff2ff:0xfffae8,night?0xa7bbdc:0xffebd6,night?1.91:2.11));
  const sun=new T.DirectionalLight(night?0xffefca:0xfff7ea,1.97);
  sun.position.set(-5,10,6);world.add(sun);
  const camera=new T.OrthographicCamera(-11,11,6.875,-6.875,.1,90);
  camera.position.set(0,20,22);camera.lookAt(0,.27,0);camera.updateMatrixWorld();
  const lit=new T.MeshLambertMaterial({vertexColors:true}),flat=new T.MeshBasicMaterial({vertexColors:true});
  const orb=new T.SphereGeometry(1,10,6),tiny=new T.SphereGeometry(1,6,4),cube=new T.BoxGeometry();
  const disc=new T.CylinderGeometry(1,1,1,18),cone=new T.ConeGeometry(1,1,9);
  const ring=new T.TorusGeometry(1,.045,5,36).rotateX(-pi/2);
  const bean=new T.CylinderGeometry(1,.784,1,36);
  const v=new T.Vector3(),color=new T.Color(),m3=new T.Matrix3(),matrix=new T.Object3D();
  // 每个整体部件合并成一个网格，桨、船身、灯和乘客仍可各自动。
  function batch(){
    const xyz=[],nc=[],rgb=[],ix=[];
    function put(geo,c,x,y,z,w,h=w,d=w,rx=0,ry=0,rz=0){
      const base=xyz.length/3,{position,normal}=geo.attributes;
      matrix.position.set(x,y,z);matrix.scale.set(w,h,d);matrix.rotation.set(rx,ry,rz,'YXZ');
      matrix.updateMatrix();m3.getNormalMatrix(matrix.matrix);color.set(c);
      for(let i=0;i<position.count;i++){
        v.fromBufferAttribute(position,i).applyMatrix4(matrix.matrix).toArray(xyz,xyz.length);
        v.fromBufferAttribute(normal,i).applyNormalMatrix(m3).toArray(nc,nc.length);
        color.toArray(rgb,rgb.length);
      }
      for(const i of geo.index.array)ix.push(base+i);
    }
    function geometry(){
      const g=new T.BufferGeometry();
      for(const [key,data] of [['position',xyz],['normal',nc],['color',rgb]])g.setAttribute(key,new T.Float32BufferAttribute(data,3));
      g.setIndex(ix);return g;
    }
    function add(parent=world,material=lit){
      const mesh=new T.Mesh(geometry(),material);parent.add(mesh);return mesh;
    }
    return {put,geometry,add,ball:(...a)=>put(orb,...a),bead:(...a)=>put(tiny,...a),
      box:(...a)=>put(cube,...a),wheel:(...a)=>put(disc,...a)};
  }
  function flower(g,x,y,z,size,petal){
    for(let k=0;k<6;k++){
      const u=k*tau/6;
      g.bead(petal,x+cos(u)*size*.54,y,z+sin(u)*size*.54,.49*size,.275*size,.31*size,0,-u,.34);
    }
    g.bead(gold,x,y+.17*size,z,.38*size,.32*size,.38*size);
  }
  let seed=7917;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const bank=batch(),water=batch();
  const grass=[0x9bd95b,0xc4df7b,0x68b68b][sceneLevel],leaf=[0x68be54,0x7dbb4b,0x308878][sceneLevel];
  const surface=new T.PlaneGeometry(30,30,24,20).rotateX(-pi/2);
  const points=surface.attributes.position,tints=[];
  const deep=new T.Color([0x278bb7,0x3185af,0x263d7d][sceneLevel]);
  const shallow=new T.Color([0x8beed2,0x82e7d4,0x567eae][sceneLevel]);
  for(let i=0;i<points.count;i++){
    const x=points.getX(i),z=points.getZ(i);
    const t=.205+.48*(Math.abs(x)/6.45)**1.7+.082*cos(x*1.86+sin(z))+.091*sin(z*1.93+x*.41);
    color.copy(deep).lerp(shallow,R.clamp(t,0,1)).toArray(tints,tints.length);
  }
  surface.setAttribute('color',new T.Float32BufferAttribute(tints,3));
  const pond=new T.Mesh(surface,flat);pond.position.y=-.028;world.add(pond);
  for(let i=0;i<124;i++){
    const x=12.8*random()-6.4,z=23*random()-11.5;
    water.bead(night?(i%2?0x4b71a6:0x344981):(i%2?0x72d5d6:0x34b3be),x,-.029,z,.08+.46*random(),.009,.017+.05*random());
  }
  for(const d of [-1,1]){
    const z=d<0?s.a:s.b;
    water.box(night?0x296a97:0x82dfcf,d*6.85,-.037,0,2.44,.031,29);
    water.box(night?0x81a3c8:0xcaffdb,d*6.9,-.013,0,1.28,.027,29);
    bank.box(0xc48957,d*10.73,.132,0,8.18,.39,30);
    bank.box(night?0xffbf7c:0xffd694,d*10.73,.273,0,8.41,.187,30);
    bank.box(grass,d*10.86,.363,0,8.174,.182,30);
    for(let i=0;i<20;i++){
      const t=i*1.1-10.45;
      bank.bead(grass,d*(6.95+.17*random()),.371,t,.469,.105,.814);
      if(Math.abs(t-z)>1.79){
        bank.bead(i%2?0xadbfa8:0x849e9b,d*6.622,.095,t,.297,.23+.086*random(),.526);
        if(i%2)flower(bank,d*6.92,.497,t,.26,cream);
      }
    }
    // 两岸宽木栈桥、系船桩、金绳与纸灯。
    for(let i=0;i<5;i++){
      bank.box(wood,d*(5.96+i*.277),.298,z,.266,.181,2.9);
      bank.box(i%2?0xffc578:0xe8a366,d*(5.96+i*.277),.409,z,.266,.11,2.91);
    }
    for(const side of [-1,1]){
      for(const p of [6.1,7.0]){
        bank.wheel(wood,d*p,.388,z+side*1.36,.118,.894,.118);
        bank.wheel(0xebaa58,d*p,.751,z+side*1.36,.145,.119,.145);
      }
      bank.box(0xffe09c,d*6.567,.723,z+side*1.36,.88,.066,.068);
      bank.ball(d<0?0xff697f:0xffd658,d*6.1,.984,z+side*1.36,.17,.229,.17);
      bank.wheel(cream,d*6.1,1.181,z+side*1.36,.111,.066,.111);
    }
    // 桃树、芦苇、花丛与渡口小亭只放在排队区域的外围。
    for(let i=0;i<9;i++){
      const x=d*(i<4?7.69+(i%2)*2.47:8.06+random()*2.46);
      const t=i<4?-(5.52+2.74*(i%3)):7.87+1.79*(i%3);
      if(i===0||i===5)continue;
      const h=1.55+.83*random();
      bank.wheel(wood,x,h*.48+.41,t,.156,h,.163);
      const shades=sceneLevel===1?[0xffabc1,0xffcccc,0xff869e]:night?[0x599189,0x64999d,0x397883]:[0x70bd57,0x96d955,0x58b864];
      for(let j=0;j<6;j++){
        const a=j*1.256;
        bank.ball(shades[j%3],x+.732*cos(a),h+.52+.195*(j%4),t+.532*sin(a),.946,1.053,.887);
      }
      for(let j=0;j<7;j++)bank.bead(i%2?cream:0xffb441,x+.69*cos(j),h+1.06+sin(4*j)*.53,t+.892+.134*(j%3),.128);
    }
    for(let i=0;i<24;i++){
      const x=d*(7.12+random()*4.17),t=random()*13-6.5;
      bank.bead(leaf,x,.462,t,.18,.012,.083);
      if(Math.abs(t)>3.27)flower(bank,x,.514,t,.139+.091*random(),i%2?0xffab90:cream);
    }
    const x=d*8.38,t=-5.43;
    for(const side of [-1,1]){
      bank.wheel(wood,x+side*.81,1.34,t,.116,1.79,.116);
      bank.ball(0xff6f6c,x+side*.582,1.92,t,.197,.264,.197);
      bank.wheel(gold,x+side*.582,1.706,t,.128,.084,.128);
    }
    bank.box(wood,x,.757,t,2.21,.159,.893);
    for(let i=0;i<4;i++)bank.box(i%2?0x277484:0x418795,x,2.289+.14*i,t,2.955-.482*i,.19,1.63-.292*i);
    bank.box(0xffb961,x,2.205,t+.826,2.957,.053,.057);
    for(let k=-4;k<=4;k++){
      bank.bead(0x518c91,x+k*.34,2.318,t+.793,.148,.106,.117);
      bank.bead(0xffdf88,x+k*.34,2.298,t+.88,.071,.066,.057);
    }
    bank.ball(gold,x,2.934,t,.172);
    for(let i=0;i<18;i++){
      const t=(i<9?-1:1)*(5.51+random()*4.92),x=d*(1.089+random()*4.99);
      bank.wheel(i%2?leaf:0x3aaf8b,x,.019,t,.35+random()*.39,.052,.411);
      if(i%3===0)flower(bank,x,.169,t,.415,0xff9dba);
    }
    for(let i=0;i<7;i++){
      const x=d*(6.1+.479*random()),t=4.811+random();
      const h=.834+random()*.66;
      bank.wheel(leaf,x,h*.5,t,.044,h,.05);
      bank.ball(0xcb8545,x,h,t,.077,.223,.077);
    }
  }
  water.add(world,flat);bank.add();
  const shade=new T.MeshBasicMaterial({color:night?0x212650:0x14545a,opacity:.22,transparent:true,depthWrite:false});
  const patch=new T.CircleGeometry(1,16).rotateX(-pi/2);
  const shadows=new T.InstancedMesh(patch,shade,s.total+1);
  shadows.instanceMatrix.setUsage(T.DynamicDrawUsage);shadows.frustumCulled=false;world.add(shadows);
  const shimmer=batch();
  for(let i=0;i<42;i++)shimmer.bead(night?0x9bb9db:0xe1fff4,random()*11.65-5.82,.011,random()*19.22-9.66,.121+random()*.254,.012,.027);
  const glitter=shimmer.add(world,flat);
  // 浅水里的锦鲤分两群游动。
  const school=batch();
  for(let i=0;i<4;i++){
    const x=.62*(i%2),z=i*.358;
    school.ball(night?0xffbe66:0xf9895e,x,.046,z,.292,.056,.122);
    school.bead(cream,x+.058,.049,z,.076,.06,.114);
    for(const q of [-1,1])school.bead(0xf87954,x-.264,.041,z+q*.062,.107,.026,.061,0,q*.63);
  }
  const koi=school.add();
  const shoal=koi.clone();world.add(shoal);

  const boat=new T.Group();boat.name='lotus-ferry';world.add(boat);
  const seats=s.seats===2?[[-.217,.653],[.864,.404]]:[[-1.022,.487],[0,.754],[1.062,.39],[.467,-.592]].slice(0,s.seats);
  const hull=batch();
  hull.put(bean,0x319979,0,.309,0,1.855,.679,1.36);
  hull.put(bean,0x90ca45,0,.55,0,1.913,.218,1.435);
  hull.put(ring,0xffd658,0,.634,0,1.827,1.938,1.413);
  hull.wheel(0xc6e969,0,.669,0,1.79,.066,1.338);
  for(let i=0;i<18;i++){
    const a=tau*i/18;
    hull.ball(i%2?0xffa5b9:0xffdcce,1.742*cos(a),.378,1.26*sin(a),.336,.163,.257,0,-a,.619);
  }
  for(const [x,z] of seats){
    hull.wheel(0x548549,x,.694,z,.449,.043,.408);
    hull.wheel(0xffb21f,x,.719,z,.388,.059,.345);
    hull.wheel(cream,x,.739,z,.338,.048,.3);
  }
  hull.wheel(0xee9154,-.731,.831,-.602,.547,.328,.485);
  hull.wheel(0xffe7b5,-.731,1.016,-.602,.541,.077,.494);
  hull.wheel(wood,1.374,1.427,-.614,.044,1.587,.044);
  hull.ball(gold,1.374,2.247,-.614,.116);
  hull.box(0xf7566b,1.021,1.871,-.614,.664,.481,.037);
  hull.ball(cream,1.024,1.871,-.581,.131,.128,.031);
  hull.ball(0xffad35,1.024,1.871,-.548,.064,.066,.016);
  hull.add(boat);
  const paddle=batch();
  paddle.box(wood,0,-.085,.338,.081,.099,1.088,.519);
  paddle.ball(0xffcd82,0,-.428,.868,.24,.083,.388,.518);
  paddle.ball(0xe08449,0,-.4,.818,.221,.084,.29,.524);
  const oars=[paddle.add(boat)];
  oars.push(oars[0].clone());boat.add(oars[1]);
  const cat=makeKitten3D(progress.style,progress.hat,globalThis.equippedOutfit?.()||'');
  cat.root.scale.setScalar(.894);cat.root.position.set(-.719,1.045,-.587);boat.add(cat.root);
  const foam=batch();
  for(let i=0;i<14;i++){
    const x=(i%2?1.67:-1.67)+.12*sin(i*1.26),z=.91*sin(i*3.8);
    foam.ball(0xe4fcff,x,0,z,.066+.085*random(),.051,.117);
  }
  foam.put(ring,0xc5fff9,0,-.021,0,2.17,.32,1.692);
  const wake=foam.add(world,flat);
  const goal=batch();
  goal.put(ring,0xffe54a,0,0,0,1.79,.75,1.576);
  goal.put(ring,cream,0,0,0,1.616,.57,1.419);
  for(let i=0;i<12;i++)goal.bead(cream,1.822*cos(i*pi/6),0,1.65*sin(i*pi/6),.105,.044,.11);
  const anchor=goal.add(world,flat);anchor.name='ferry-berth';
  const marker=batch();
  marker.put(cone,gold,0,0,0,.392,.45,.383,pi);
  marker.put(cone,cream,0,.127,0,.401,.451,.391,pi);
  const flag=marker.add(world,flat);
  const lamp=batch();
  for(let i=0;i<6;i++){
    const a=i*pi/3;
    lamp.ball(i%2?0xff5882:0xff93a7,.232*cos(a),.12,.232*sin(a),.243,.128,.151,0,-a,.606);
  }
  lamp.ball(0xffd14d,0,.302,0,.24,.31,.24);
  lamp.bead(0xfffba7,-.035,.501,.145,.121,.137,.105);
  lamp.put(ring,0xffeb68,0,.026,0,.496,.407,.486);
  const lanterns=[lamp.add(world,flat)];
  for(let i=1;i<3;i++){const mesh=lanterns[0].clone();lanterns.push(mesh);world.add(mesh)}
  lanterns.forEach((mesh,i)=>{mesh.name='ferry-lamp-'+i});
  const guideMesh=batch();
  guideMesh.bead(0xffffc5,0,0,0,.127,.042,.127);
  const dots=new T.InstancedMesh(guideMesh.geometry(),flat,13);dots.frustumCulled=false;world.add(dots);
  // 奶兔、熊猫、小熊和花猫。把身体和眼睛分开，候船和到岸能分别眨眼、欢呼。
  function animal(kind){
    const g=batch(),ear=kind===0,cat=kind===3,dark=kind===1;
    const fur=[0xfff4df,0xfffaf3,0xc47a4b,0xffbc62][kind];
    const edge=dark?0x43334a:kind===2?0x9c573f:fur;
    g.ball(fur,0,.327,0,.326,.324,.301);
    g.ball(cream,0,.306,.152,.262,.231,.191);
    for(const d of [-1,1]){
      g.bead(edge,d*.158,.091,.179,.127,.095,.146);
      g.bead(edge,d*.284,.365,.167,.106,.141,.145,0,0,d*.4);
    }
    g.ball([0xf67788,0x65badc,0x8cd640,0xe95971][kind],0,.502,0,.343,.09,.301);
    g.ball(gold,0,.475,.314,.071);
    for(const d of [-1,1]){
      if(cat){
        g.put(cone,d===1?edge:ink,d*.268,1.041,0,.182,.387,.16,0,0,-d*.25);
        g.put(cone,0xff967a,d*.274,1.081,.061,.085,.225,.085,0,0,-d*.21);
      }else{
        const h=ear?.395:.18,x=d*(ear?.164:.314),y=ear?1.202:1.032;
        g.ball(edge,x,y,0,.144,h,.134,0,0,-d*.22);
        g.ball(ear?0xff96a0:0xe39684,x,y+.031,.077,.089,h*.714,.067,0,0,-d*.22);
      }
    }
    g.ball(fur,0,.792,0,.466,.398,.421);
    if(cat){
      g.ball(cream,0,.74,.264,.333,.287,.158);
      g.ball(ink,-.208,.963,.246,.185,.187,.128);
    }
    for(const d of [-1,1]){
      if(dark)g.ball(0x44334c,.184*d,.834,.359,.134,.145,.059,0,0,d*.381);
      g.bead(0xff877c,d*.275,.731,.332,.086,.047,.028);
    }
    g.ball(cream,0,.729,.379,.137,.1,.061);
    g.bead(ink,0,.767,.427,.047,.035,.028);
    for(const d of [-1,1])g.bead(ink,.029*d,.718,.442,.034,.014,.012,0,0,.42*d);
    return g.geometry();
  }
  const eyes=batch();
  for(const d of [-1,1]){
    eyes.ball(0x301f33,d*.175,0,.395,.067,.097,.052);
    eyes.bead(0xffffff,d*.175-.011,.036,.443,.022,.026,.017);
  }
  const bodies=Array.from({length:4},(_,kind)=>new T.InstancedMesh(animal(kind),lit,s.total));
  const faces=new T.InstancedMesh(eyes.geometry(),lit,s.total);
  for(const [i,mesh] of [...bodies,faces].entries()){
    mesh.name=i===4?'ferry-eyes':'passengers-'+i;mesh.frustumCulled=false;
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);world.add(mesh);
  }
  const offset=new T.Matrix4(),q=new T.Vector3();
  // 每一列正好代表一船。下船时先往里走，下一船靠岸后不会穿过前一列。
  function atShore(n,side){
    const row=Math.floor(n/s.seats),k=n%s.seats;
    return [side*(7.152+(side<0?row:s.trips-1-row)*1.044),.457,
      (k-(s.seats-1)/2)*1.532+(side<0?s.a:s.b)*.42];
  }
  const landingPads=batch();
  for(let i=0;i<s.trips*s.seats;i++){
    const [x,y,z]=atShore(i,1);
    landingPads.wheel(i<s.full*s.seats?0x78bc74:0xf7b478,x,y+.013,z,.435,.023,.4);
    landingPads.wheel(i<s.full*s.seats?0xdaf1a6:0xffebae,x,y+.032,z,.347,.028,.311);
  }
  landingPads.add();
  function passenger(i,now){
    const j=i-s.done;
    const riding=lobby?i<s.seats:j>=0&&j<s.load;
    const across=j<0;
    const [homeX,homeY,homeZ]=atShore(across?i:j,across?1:-1);
    const wiggle=sin(now*2.9+i*5.2);
    let x=homeX,y=homeY,z=homeZ,angle=(across?-.32:.42)+.124*wiggle,scale=1,walk=0;
    const f=lobby?1:R.clamp((s.age-.23*j)/.96,0,1);
    if(riding){
      const n=lobby?i:j,[sx,sz]=seats[n];
      q.set(sx,.754,sz).applyMatrix4(boat.matrixWorld);
      const t=s.phase==='load'?f:s.phase==='unload'?1-f:1;
      const right=s.phase==='unload';
      const [u,h,v]=right?atShore(i,1):[homeX,homeY,homeZ];
      const approach=R.clamp(t/.51,0,1),leap=R.clamp((t-.51)/.49,0,1);
      const pathX=(right?1:-1)*(6.4+.036*n),pathZ=(right?s.b:s.a)+.164*(n-1.5);
      x=u+(pathX-u)*approach+(q.x-pathX)*leap;
      z=v+(pathZ-v)*approach+(q.z-pathZ)*leap;
      const bounce=sin(leap*pi);
      y=h+(q.y-h)*leap+bounce*1.16;
      walk=t>.001&&t<.51?1:0;
      angle=(1-leap)*.763+leap*(boat.rotation.y+.096*wiggle);
      scale=lobby?1.046:1-.155*leap;
    }else if(!across&&s.phase==='unload'){
      const advance=R.clamp((s.age-.19-j*.021)/.68,0,1);
      x+=1.044*advance;
      walk=advance>0&&advance<1?1:0;
    }else if(!across&&!lobby&&s.phase==='back'&&j<s.seats){
      // 领头的小伙伴会转头、向船靠近，靠岸时已排在栈桥前。
      const ready=R.clamp((-s.x-1)/2.18,0,1);
      const settle=1-R.clamp((s.age-.1)/.2,0,1);
      x+=.18*ready;z+=.12*ready*sin(now*3+i);
      angle=.62+wiggle*.11;
      walk=ready*.37+settle*.21;
    }
    const cheer=across||s.phase==='done';
    y+=.027+.026*wiggle+walk*.167*Math.abs(sin(now*17+i))+(cheer?.179*Math.max(0,sin(now*5+i)):0);
    const kind=(i+s.level*3)%4;
    const blink=sin(now*1.91+i*3.7)>.991;
    matrix.position.set(x,y,z);matrix.rotation.set(-.168,angle,(walk*.106+.048)*wiggle,'YXZ');
    matrix.scale.set(scale,scale*(1+.025*wiggle),scale);matrix.updateMatrix();
    const body=bodies[kind];body.setMatrixAt(body.count++,matrix.matrix);
    offset.makeTranslation(0,.836,0);
    offset.elements[5]=blink?.061:1;
    offset.premultiply(matrix.matrix);faces.setMatrixAt(i,offset);
    const floor=Math.abs(x)>6.74?.522:.03;
    offset.makeScale(.396,1,.294);offset.setPosition(x,floor,z);
    shadows.setMatrixAt(i,offset);
  }

  let gesture='wave',gestureAt=0,dockX=s.x,dockZ=s.z;
  function react(kind,now){gesture=kind;gestureAt=now}
  if(lobby){camera.zoom=1.38;camera.updateProjectionMatrix();boat.scale.setScalar(1.24)}
  function update(clock,reduced){
    const t=reduced?0:clock,age=clock-gestureAt;
    const moving=Math.min(1,Math.hypot(s.vx,s.vz)/4);
    let x=lobby?.756*sin(t*.69):s.x,z=lobby?-.17+.21*sin(t):s.z;
    if(!lobby&&(s.phase==='load'||s.phase==='unload')&&!reduced){
      const entry=1-Math.min(1,s.age/.34);
      x+=(dockX-x)*entry*entry;z+=(dockZ-z)*entry*entry;
    }else{dockX=x;dockZ=z}
    glitter.position.x=.137*sin(t);glitter.scale.z=1+.019*cos(1.6*t);
    koi.position.set(4.38*sin(.44*t),0,-4.247+.36*sin(t));
    shoal.position.set(4.38*cos(.37*t),0,3.743+.56*cos(t));
    koi.rotation.y=cos(.44*t)>0?0:pi;shoal.rotation.y=sin(.37*t)<0?0:pi;
    boat.position.set(x,.067+.048*sin(t*3.24),z);
    boat.rotation.set(.036*sin(2.72*t)-.009*s.vz,.063*sin(1.618*t)+.042*s.vx,.018*sin(2.25*t)+s.vx*.009);
    for(let i=0;i<2;i++){
      const u=t*4.43+i*pi;
      oars[i].position.set((i?1:-1)*.956,.543,.881);
      oars[i].rotation.set((.116+.115*moving)*cos(u),(.22+.21*moving)*sin(u),0);
    }
    if(age>2.4)gesture='idle';
    cat.update(clock,moving*.2,0,false,s.phase==='done'?.6:0,{
      action:gesture,age,lookX:lobby?.72*sin(t*1.15):s.phase==='back'?-.94:.75,lookY:.31
    });
    boat.updateMatrixWorld(true);
    wake.position.set(x-s.vx*.031,.123,z-s.vz*.042);
    wake.scale.set(1.05+moving*.158,.831+moving*.713,1+.04*sin(6*t)+.11*moving).multiplyScalar(boat.scale.x);
    for(const b of bodies)b.count=0;
    for(let i=0;i<s.total;i++)passenger(i,t);
    offset.makeScale(2.052*boat.scale.x,1,1.567*boat.scale.x);offset.setPosition(x,.049,z+.096);
    shadows.setMatrixAt(s.total,offset);
    for(const mesh of [...bodies,faces,shadows])mesh.instanceMatrix.needsUpdate=true;
    const target=R.goal(s);
    flag.visible=anchor.visible=!lobby&&R.sailing(s);
    anchor.position.set(target.x,.113,target.z);
    anchor.scale.setScalar(1+.064*sin(t*4));
    flag.position.set(target.x,2.236+.206*sin(t*4),target.z);
    lanterns.forEach((mesh,i)=>{
      const lamp=s.lights[i];
      mesh.visible=lobby||!!lamp&&!lamp.got;
      if(mesh.visible){
        mesh.position.set(lobby?(i===1?3.39:(i-1)*4.11):lamp.x,.152+.077*sin(4*t+i),lobby?(i%2?-2.83:1.635):lamp.z);
        mesh.scale.setScalar(1+.111*cos(3.59*t+i));
      }
    });
    dots.visible=!lobby&&R.sailing(s);
    if(dots.visible){
      const next=s.guide>0?s.lights.find(p=>!p.got)||target:target;
      for(let i=0;i<13;i++){
        const w=(i+t*2.159)%13/13;
        matrix.position.set(x+(next.x-x)*w,.129,next.z*w+z*(1-w));
        matrix.rotation.set(0,0,0);matrix.scale.setScalar(s.guide>0?1.49:.744);matrix.updateMatrix();
        dots.setMatrixAt(i,matrix.matrix);
      }
      dots.instanceMatrix.needsUpdate=true;
    }
  }
  return {camera,update,react};
}

function openFerry(level=-1){
  if(typeof THREE==='undefined')return false;
  const R=ferryTrip,data=R.book(progress),world=new THREE.Scene();
  if(!Number.isInteger(level)||level<0||level>2)level=-1;
  const lobby=level===-1;
  const s=R.create(lobby?0:level,lobby?0:data.rounds[level]);
  let renderer,art,frame,closed=false,mounted=false,release,now=0,last=0;
  const listeners=new AbortController();
  const foreground=()=>(typeof systemActive==='undefined'||systemActive)&&!document.hidden&&sheet.hidden;
  function close(){
    if(closed)return;
    closed=true;listeners.abort();release?.();cancelAnimationFrame(frame);
    if(renderer)clearStage(world,renderer);
    if(globalThis.finishIsland===close){
      globalThis.finishIsland=null;globalThis.ferryAction=null;
    }
  }
  function medals(n){
    return '<span class="fry-stars" aria-label="'+n+' 星">'+many(3,i=>'<i class="'+(i<n?'on':'')+'">★</i>')+'</span>';
  }
  // 小兔占一个客座。空座留在最后一船，帮助分清“坐满几船”和“一共几趟”。
  const passengerIcon=svg('-19 -24 38 40',oval(0,1,15,13,'#754637')+
    [-1,1].map(d=>oval(6*d,-12,6,11,'#754637')+oval(6*d,-12,4,9,'#fff4dc')+oval(6*d,-13,2,6,'#ffacac')).join('')+
    oval(0,1,13,11,'#fff7e8')+[-1,1].map(d=>oval(5*d,1,1.9,2.4,'#3d2f44')+oval(8*d,4,2.5,1.5,'#ff928c')).join('')+
    line('M-2 5Q0 8 2 5','#693740',1.7));
  function manifest(num,key=''){
    const seats=key==='waiting'?num:s.seats;
    return '<span class="fry-load '+key+'">'+many(seats,i=>'<i>'+(i<num?passengerIcon:'')+'</i>')+'</span>';
  }
  function lobbyPage(){
    return back('ferry-home','返回首页')+
      '<header class="fry-sign"><h1>莲蓬渡船</h1><p>小小船长　送伙伴过河</p></header>'+
      '<div class="fry-ports">'+R.names.map((name,i)=>{
        const next=R.create(i,data.rounds[i]);
        return button('ferry-'+i,`<b>${i+1}</b><strong>${name}</strong><small>${next.total} 只伙伴 · 每船 ${next.seats} 只</small>${medals(data.best[i])}`,'fry-port');
      }).join('')+'</div>';
  }
  function runPage(){
    return back('ferry-select',globalThis.bookVisit?.('remain')?'回手册':'回到渡口')+`
      <div class="fry-panel"><b>${R.names[level]}</b><span id="fry-all"></span><span id="fry-seats"></span>
        <span id="fry-lamps"></span></div>
      <section id="fry-wheel">
        <div id="stick" role="group" aria-label="开船摇杆"><i></i></div>
        <button id="hop">冲浪</button><button id="dash">指路</button>
        <div id="fry-status"><div id="fry-list"></div><strong id="fry-tip" role="status"></strong></div>
      </section><section id="fry-modal" hidden></section>`;
  }
  const input={x:0,z:0};
  let lane=-1,armed=false,finger=null;
  const centered=()=>finger===null&&Math.hypot(input.x,input.z)<.16&&!input.left&&!input.right&&!input.up&&!input.down;
  function chooseLane(i){
    if(lane===i)return;
    lane=i;
    for(let j=0;j<3;j++)$('fry-lane-'+j).setAttribute('aria-pressed',String(j===lane));
    $('hop').disabled=i<0;
    if(i>=0)sound.play('drop',i+2);
  }
  function pickRoute(){
    if(!R.asking(s)||!foreground())return;
    if(!armed)armed=centered();
    if(armed){
      const x=input.x+Number(!!input.right)-Number(!!input.left);
      const z=input.z+Number(!!input.down)-Number(!!input.up);
      // 轻微晃动不改变选择。松手后仍保留高亮，方便用同一只手确认。
      if(Math.hypot(x,z)>.47){
        const side=Math.abs(x)>Math.abs(z)*.71;
        chooseLane(side?(x<0?0:2):1);
      }
    }
    const title=!armed?'先松开摇杆，再选船':lane<0?'摇杆选船，按确认。也可以直接点船':'选中了'+['左边','中间','右边'][lane]+'的船，按确认';
    write('fry-tip',title);
  }
  function confirmRoute(){
    if(!foreground()||closed)return;
    if(!R.asking(s)){input.boost=true;return}
    pickRoute();
    if(armed&&lane>=0)action('ferry-answer-'+lane);
  }
  function watchControls(){
    const opts={signal:listeners.signal};
    const stick=$('stick');
    stick.addEventListener('pointerdown',e=>{if(finger===null)finger=e.pointerId},opts);
    for(const name of ['pointerup','pointercancel','lostpointercapture'])stick.addEventListener(name,e=>{
      if(finger===e.pointerId){
        finger=null;
        if(R.asking(s))armed=centered();
      }
    },opts);
    addEventListener('keydown',e=>{
      if(!R.asking(s)||e.repeat||!foreground())return;
      // 短按方向键可能在两帧之间完成，按下时就让彩旗亮起来。
      const arrow={ArrowLeft:0,KeyA:0,ArrowUp:1,KeyW:1,ArrowRight:2,KeyD:2}[e.code];
      if(armed&&arrow!==undefined){e.preventDefault();chooseLane(arrow);return}
      if(e.key==='Enter'&&e.target?.tagName!=='BUTTON'){e.preventDefault();confirmRoute()}
    },opts);
    addEventListener('blur',resetAnswer,opts);
    document.addEventListener('visibilitychange',resetAnswer,opts);
  }
  function resetAnswer(){
    finger=null;
    if(!R.asking(s))return;
    chooseLane(-1);armed=false;
  }
  function controls(){
    release?.();finger=null;chooseLane(-1);
    Object.assign(input,{left:false,right:false,up:false,down:false,x:0,z:0,boost:false,guide:false});
    $('stick').firstElementChild.style.transform='';
    release=bindIslandControls(input,confirmRoute,()=>{if(!R.asking(s))input.guide=true});
    $('fry-wheel').classList.toggle('fry-question',false);
    $('hop').disabled=false;$('hop').textContent='冲浪';
    $('stick').setAttribute('aria-label','开船摇杆');
    $('fry-wheel').hidden=false;$('fry-modal').hidden=true;
  }
  function modal(html){
    const asking=R.asking(s);
    if(!asking){release?.();release=null}
    $('fry-wheel').hidden=!asking;
    $('fry-modal').classList.toggle('fry-question',asking);
    $('fry-modal').innerHTML='<div class="fry-card">'+html+'</div>';
    $('fry-modal').hidden=false;
  }
  function question(){
    const count=s.phase==='count',hint=count?'坐满了几船？还剩几只？':'一共需要几趟把伙伴送到右岸？';
    const shapes=s.history.map(k=>manifest(k)).join('')+manifest(s.left,count?'waiting':'last');
    const answers=R.options(s).map(([num,left],i)=>button('ferry-answer-'+i,count?
      num+' 船，余 '+left+' 只':num+' 趟','white fry-lane',
      'id="fry-lane-'+i+'" aria-pressed="false" data-flag="'+['←','↑','→'][i]+'"')).join('');
    modal(`<p>${s.total} 只小伙伴，每船能坐 ${s.seats} 只</p>
      <h2>${hint}</h2><div class="fry-groups">${shapes}</div>
      <div id="fry-explain" role="status">${count?'看看满船的小伙伴和岸上等船的伙伴':'只数载客的趟数，空船回来不算'}</div>
      <div class="fry-answers">${answers}</div>`);
    lane=-1;armed=centered();input.boost=input.guide=false;
    $('fry-wheel').classList.toggle('fry-question',true);
    $('stick').setAttribute('aria-label','摇杆向左选左船，向上选中船，向右选右船');
    $('hop').disabled=true;$('hop').textContent='确认';
    $('hop').classList.toggle('tired',false);
    pickRoute();
    guide(count?'ferryCount':'ferryTrips');
  }
  function summary(){
    const result=R.record(s,data);
    if(!result)return;
    const {level,stars,first,extra}=result;
    if(globalThis.petEvent)petEvent('ferry',{level,stars,first});else save();
    art.react('cheer',now);sound.play('win');burst(600,304,36,238);
    const again=button('ferry-replay','再开一次'),next=level<2?button('ferry-next','下一站','go'):globalThis.bookVisit?.('remain')?button('bk-continue','去装箱','go'):button('ferry-home','回首页','go');
    const groups=s.history.map((n,i)=>manifest(n,i===s.full?'last':'')).join('');
    const advice=s.caught<s.need?'再玩时，收集 '+s.need+' 盏花灯可以多得一星':
      s.errors?'再玩时两题都一次答对，就能拿到三星！':'小船长，大家都到岸啦！';
    modal(`<h2>${s.total} 只小伙伴都过河啦！</h2>${medals(stars)}
      <div class="fry-groups">${groups}</div>
      <p class="fry-sum">${s.total} ÷ ${s.seats} = ${s.full}（船）…… ${s.left}（只）</p>
      <p>剩下 ${s.left} 只也要再开一趟，${s.full} + 1 = ${s.trips}（趟）</p>
      <small>${extra?'爪印 +'+extra+'　':''}${advice}</small>
      <div class="fry-answers">${button('ferry-select',globalThis.bookVisit?.('remain')?'回手册':'选渡口')}${again}${next}</div>`);
    guide('ferryWin');
  }
  function action(name){
    if(name==='escape')name=lobby?'ferry-home':'ferry-select';
    if(name==='ferry-home'){act('home');return true}
    if(name==='ferry-select'){openFerry();return true}
    if(lobby&&/^ferry-[0-2]$/.test(name)){openFerry(Number(name.slice(-1)));return true}
    if(!lobby&&s.phase==='done'){
      if(name==='ferry-replay'){openFerry(level);return true}
      if(name==='ferry-next'){openFerry(level+1);return true}
    }
    if(R.asking(s)&&/^ferry-answer-[0-2]$/.test(name)){
      if(!foreground()||closed)return true;
      if(!R.answer(s,Number(name.slice(-1)))){
        chooseLane(-1);armed=centered();
        sound.play('hint');talk('ferryHint');
        $('fry-explain').textContent=s.phase==='count'?
          '绿色是满船，黄色是剩下的。余数要比 '+s.seats+' 小。':
          '坐满了 '+s.full+' 船，最后一船也算一趟。';
      }else{
        sound.play('bloom');art.react('wave',now);controls();
        guide(s.phase==='back'?'ferryLeft':'ferrySail',s.phase==='back');
      }
      return true;
    }
    return false;
  }
  let previous=-1;
  function write(id,text){
    const node=$(id);
    if(node.textContent!==text)node.textContent=text;
  }
  function updateHud(){
    write('fry-all','到岸 '+s.done+' / '+s.total);
    write('fry-seats','客座 '+s.aboard+' / '+s.seats);
    write('fry-lamps','花灯 '+s.caught+(s.caught>=s.need?' ✓':' / '+s.need));
    if(R.asking(s))return;
    write('hop',s.cool>0?Math.ceil(s.cool)+' 秒':'冲浪');
    $('hop').classList.toggle('tired',s.cool>0);
    if(previous!==s.history.length){
      previous=s.history.length;
      $('fry-list').innerHTML=s.history.map(n=>manifest(n)).join('');
    }
    if(s.phase==='load')write('fry-tip','排好队，一个一个上船');
    if(s.phase==='unload')write('fry-tip','到岸啦！一个一个下船');
    if(R.sailing(s)){
      const outbound=s.phase==='sail',p=R.goal(s);
      const dz=p.z-s.z,near=Math.abs(p.x-s.x)<1.21;
      const dir=near&&Math.abs(dz)>=1.25?(dz>0?'↓ 往下':'↑ 往上'):outbound?'向右 →':'← 向左';
      const hint=outbound?'送 '+s.aboard+' 只到右岸':s.history.length?
        '空船回左岸，还剩 '+(s.total-s.done)+' 只':'摇动摇杆，去左岸接伙伴';
      write('fry-tip',dir+'　'+hint);
    }
  }
  function event(key){
    switch(key){
      case 'lamp':sound.play('drop',1+(s.caught-1)%6);art.react('wave',now);
        burst(600+s.x*54.54,375+s.z*36.7,11,85);break;
      case 'seat':sound.play('drop',1+s.aboard);break;
      case 'dock':art.react('hello',now);sound.play('tap');break;
      case 'whistle':art.react('wave',now);sound.play('meow');break;
      case 'boost':sound.play('rush');break;
      case 'sail':guide('ferrySail',!s.history.length);sound.play('travel');break;
      case 'back':guide('ferryBack');sound.play('bloom');break;
      case 'count':case 'trips':question();break;
      case 'done':summary();break;
    }
  }
  function draw(stamp){
    if(closed)return;
    const dt=last?Math.min(.1,(stamp-last)/1000):.016;last=stamp;
    if(foreground()){
      now+=dt;
      if(R.asking(s))pickRoute();
      if(!lobby&&!R.asking(s)&&s.phase!=='done'){
        const x=input.x+Number(!!input.right)-Number(!!input.left);
        const z=input.z+Number(!!input.down)-Number(!!input.up);
        for(const e of R.step(s,{x,z,boost:input.boost,guide:input.guide},dt))event(e);
        input.boost=input.guide=false;
        updateHud();
      }
      art.update(now,reduce);renderer.render(world,art.camera);
    }else if(R.asking(s))resetAnswer();
    frame=requestAnimationFrame(draw);
  }
  try{
    renderer=gameRenderer();art=ferryScene(world,s,lobby);
    swap('ferry',lobby?lobbyPage():runPage());mounted=true;
    globalThis.finishIsland=close;globalThis.ferryAction=action;
    scene.prepend(renderer.domElement);
    if(!lobby){controls();watchControls()}
    guide(lobby?'ferryMenu':'ferryStart');
    draw(performance.now());
    return true;
  }catch(error){
    close();console.warn('Ferry unavailable',error.message);
    if(mounted)act('home');
    return false;
  }
}
