// 每个可动部件把不动的几何烘成一个带顶点色的网格，保留铰链和摆动轴。
function makeToy3D(id) {
  const T=THREE, pi=Math.PI, tau=2*pi, {sin,cos}=Math;
  const root=new T.Group(), surface=new T.MeshLambertMaterial({vertexColors:true});
  const batches=new Map(), pose=new T.Object3D(), normal=new T.Matrix3();
  const v=new T.Vector3(), tint=new T.Color(), bean=new T.SphereGeometry(1,14,9);
  const cream=0xfff5d4, ink=0x522e43, gold=0xffbd30, rose=0xff7884, leaf=0x36b982;
  root.name='toy-'+id;
  let animate=()=>{};
  function part(parent,x=0,y=0,z=0,material=surface) {
    const g=new T.Group();
    parent.add(g);g.position.set(x,y,z);
    batches.set(g,{p:[],n:[],c:[],i:[],material});
    return g;
  }
  function stamp(group,geo,color,x=0,y=0,z=0,a=1,b=1,c=1,rx=0,ry=0,rz=0) {
    const batch=batches.get(group), offset=batch.p.length/3;
    const {position,normal:ns}=geo.attributes;
    pose.position.set(x,y,z);pose.scale.set(a,b,c);pose.rotation.set(rx,ry,rz);
    pose.updateMatrix();normal.getNormalMatrix(pose.matrix);tint.set(color);
    for(let i=0;i<position.count;i++){
      v.fromBufferAttribute(position,i).applyMatrix4(pose.matrix).toArray(batch.p,batch.p.length);
      v.fromBufferAttribute(ns,i).applyNormalMatrix(normal).toArray(batch.n,batch.n.length);
      tint.toArray(batch.c,batch.c.length);
    }
    const indices=geo.index?.array;
    for(let i=0;i<(indices?.length??position.count);i++)batch.i.push(offset+(indices?indices[i]:i));
  }
  const ball=(g,c,x,y,z,a,b=a,d=a,angle=0)=>stamp(g,bean,c,x,y,z,a,b,d,0,0,angle);
  const block=new T.BoxGeometry();
  const box=(g,c,x,y,z,w,h,d,rx=0,ry=0,rz=0)=>stamp(g,block,c,x,y,z,w,h,d,rx,ry,rz);
  function cord(g,color,r,points,segments=12,loop=false) {
    const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)),loop);
    stamp(g,new T.TubeGeometry(path,segments,r,6,loop),color);
  }
  function panel(g,shape,color,z,depth,bevel=.025,rz=0) {
    const geo=new T.ExtrudeGeometry(shape,{depth,curveSegments:8,bevelSize:bevel,bevelThickness:bevel,bevelSegments:2});
    stamp(g,geo,color,0,0,z,1,1,1,0,0,rz);
  }
  function shadow(x,z,a,b) {
    const m=new T.Mesh(new T.CircleGeometry(1,30),new T.MeshBasicMaterial({
      color:0x375243,transparent:true,opacity:.22,depthWrite:false
    }));
    m.rotation.x=-pi/2;m.scale.set(a,b,1);m.position.set(x,.012,z);root.add(m);
    return m;
  }
  function smile(g,y,z) {
    for(const s of [-1,1]){
      ball(g,ink,s*.288,y,z,.055,.078,.034);
      ball(g,0xffffff,s*.288-.014,y+.027,z+.029,.018);
      ball(g,rose,s*.448,y-.066,z,.099,.047,.018);
    }
    cord(g,ink,.018,[[-.081,y-.046,z],[0,y-.10,z],[.081,y-.046,z]],8);
  }
  const body=part(root);
  if(id==='yarn') {
    const shade=shadow(-.08,.02,.54,.43);
    body.position.set(-.08,.532,0);
    stamp(body,new T.SphereGeometry(.486,28,20),0xd93469);
    // 两束沿不同轴缠绕的线。外层跨过底层，两头在球背收拢。
    for(const [angle,count,r] of [[.72,15,.493],[-.82,6,.51]]){
      const axis=new T.Vector3(sin(angle),cos(angle),.23).normalize();
      const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,0,1),axis);
      for(let i=0;i<count;i++){
        const h=(i-(count-1)/2)*.061;
        const strand=new T.TorusGeometry(Math.sqrt(r*r-h*h),.034,6,32).applyQuaternion(q);
        stamp(body,strand,[0xff7792,0xff4f79,0xff90a0,0xf3567a][i%4],axis.x*h,axis.y*h,axis.z*h);
      }
    }
    const tail=part(root);
    cord(tail,0xea4c78,.036,[[-.24,.26,.33],[-.29,.069,.6],[.18,.048,.78],[.69,.039,.52],
      [.92,.039,.57],[.86,.039,.32],[.58,.039,.18],[.68,.039,-.12],[1.08,.039,-.07]],38);
    ball(tail,rose,1.08,.053,-.07,.05);
    animate=(t,a)=>{
      const dx=.25*a*sin(6*t);
      body.position.x=shade.position.x=dx-.08;
      body.position.y=.543+.17*a*Math.abs(sin(6*t));
      body.rotation.z=-dx/.52;body.rotation.x=.27*a*cos(6*t);
      tail.scale.z=1-.12*a*sin(6*t);
    };
  } else if(id==='flowers') {
    shadow(0,0,1.03,.54);
    const box=new T.Shape();
    box.moveTo(-.85,.58);box.lineTo(-.73,.115);box.quadraticCurveTo(-.71,.056,-.6,.056);
    box.lineTo(.6,.056);box.quadraticCurveTo(.71,.056,.73,.115);box.lineTo(.85,.58);
    panel(body,box,0xffb361,-.36,.72,.055);
    stamp(body,new T.BoxGeometry(1.76,.095,.82),0xff8762,0,.527,0);
    ball(body,0x875242,0,.615,0,.85,.065,.39);
    for(let i=0;i<8;i++)ball(body,i%2?0x7ccf59:leaf,(i-3.5)*.175,.66,.179,.145,.076,.108,.45*sin(i*3));
    smile(body,.329,.418);
    const blooms=[];
    for(const [i,x] of [-.56,0,.56].entries()){
      const g=part(root,x,.59,i===1?-.13:.035), h=[.55,.82,.62][i];
      const color=[0xff7594,0xffcb32,0xfff8e2][i];
      cord(g,0x278859,.034,[[0,0,0],[.043,.21,-.03],[0,h,0]],8);
      for(const s of [-1,1])ball(g,s<0?leaf:0x85d254,s*.119,.207+s*.06,.02,.173,.073,.091,s*.67);
      const head=part(g,0,h,.035);head.rotation.x=-.51;
      for(let j=0;j<6;j++){
        const u=j*pi/3;
        ball(head,color,.175*cos(u),.175*sin(u),0,.154,.11,.082,u);
      }
      ball(head,i===1?0xff8037:gold,0,0,.073,.152,.15,.108);
      ball(head,cream,-.044,.055,.165,.035);
      blooms.push(g);
    }
    animate=(t,a)=>blooms.forEach((g,i)=>{
      g.rotation.z=(1-i)*.105+.064*sin(t*1.65+i)+.235*a*sin(6*t-i*1.6);
      g.scale.y=1+.27*a*Math.max(0,sin(7*t-i*1.43));
    });
  } else if(id==='tent') {
    shadow(0,0,1.04,.79);
    const arch=new T.Shape();
    arch.moveTo(-.94,.061);arch.bezierCurveTo(-.96,1.74,-.79,1.91,0,1.92);
    arch.bezierCurveTo(.79,1.91,.96,1.74,.94,.061);
    arch.lineTo(.785,.061);arch.lineTo(.785,.85);
    arch.bezierCurveTo(.785,1.74,-.785,1.74,-.785,.85);arch.lineTo(-.785,.061);
    panel(body,arch,0xffaf68,-.591,1.19,.041);
    const back=new T.Shape();
    back.moveTo(-.846,.06);back.lineTo(-.846,.98);
    back.bezierCurveTo(-.846,1.98,.846,1.98,.846,.98);back.lineTo(.846,.06);
    panel(body,back,0x835372,-.618,.049,.012);
    ball(body,0xff92a1,0,.112,.01,.846,.11,.682);
    cord(body,cream,.043,[[-.8,.055,.637],[-.8,.87,.637],[-.695,1.21,.637],[-.42,1.46,.637],
      [0,1.54,.637],[.42,1.46,.637],[.695,1.21,.637],[.8,.87,.637],[.8,.055,.637]],36);
    const ears=[];
    for(const s of [-1,1]){
      const ear=part(root,s*.58,1.71,.275);
      const triangle=new T.Shape();
      triangle.moveTo(-.285,-.065);triangle.quadraticCurveTo(-.1,.705,.054,.54);
      triangle.quadraticCurveTo(.22,.261,.259,-.065);
      panel(ear,triangle,0xfc8a56,-.2,.4,.04);
      ball(ear,0xffc1ae,0,.251,.24,.11,.191,.027);
      ears.push(ear);
      for(let i=0;i<3;i++)ball(body,cream,s*.87,.36+i*.25,.642,.037,.041,.022);
      ball(body,rose,s*.375,1.675,.637,.087,.043,.023);
    }
    for(const s of [-1,1])ball(body,ink,s*.242,1.756,.64,.045,.062,.027);
    ball(body,0xa9504f,0,1.694,.641,.065,.046,.044);
    animate=(t,a)=>ears.forEach((g,i)=>{g.rotation.z=(i?-1:1)*(.35+a*.29*sin(t*8+i));});
  } else if(id==='mill') {
    shadow(0,0,.62,.47);
    ball(body,0x4eb289,0,.125,0,.55,.123,.37);
    cord(body,0xae673e,.078,[[0,.03,0],[0,.86,0],[0,1.36,0]],3);
    for(const s of [-1,1])ball(body,s>0?leaf:0x89d865,.173*s,.33+.055*s,.04,.245,.086,.105,.68*s);
    const axle=part(root,0,1.355,.138);axle.rotation.x=-.43;
    const rotor=part(axle);
    const blade=new T.Shape();
    blade.moveTo(-.012,.105);blade.quadraticCurveTo(-.39,.52,-.285,.891);
    blade.lineTo(.315,.722);blade.quadraticCurveTo(.25,.4,.012,.105);
    const flap=new T.Shape();
    flap.moveTo(-.265,.862);flap.lineTo(.292,.71);flap.quadraticCurveTo(-.013,.554,-.265,.862);
    for(let i=0;i<5;i++){
      panel(rotor,blade,[0xff6386,0xffb02b,0x77d66f,0x33cace,0xac8deb][i],0,.066,.019,tau*i/5);
      panel(rotor,flap,cream,.09,.012,.009,tau*i/5);
    }
    ball(axle,0xff8940,0,0,.08,.198,.198,.16);
    ball(axle,0xffeb73,0,0,.196,.142,.142,.088);
    ball(axle,cream,-.044,.05,.267,.037);
    let last=0;
    animate=(t,a)=>{
      rotor.rotation.z-=Math.min(.1,Math.max(0,t-last))*(.73+8.8*a);
      last=t;
    };
  } else if(id==='fishlamp') {
    shadow(-.18,0,.78,.45);
    ball(body,0x9b5145,-.676,.107,0,.349,.105,.29);
    ball(body,0xfbb348,-.676,.212,0,.154,.086,.147);
    cord(body,0x9c5543,.074,[[-.676,.12,0],[-.676,1.75,0],[-.593,2.18,0],[-.19,2.26,0],[.427,2.26,0]],19);
    ball(body,gold,.443,2.26,0,.109);
    const swing=part(root,.115,2.217,0);
    swing.rotation.x=-.26;
    cord(swing,ink,.025,[[0,0,0],[0,-.18,0],[0,-.428,0]],3);
    const lampMat=surface.clone(), lamp=part(swing,0,-.879,0,lampMat);
    ball(lamp,0xff7557,0,.44,0,.18,.068,.129);
    for(const s of [-1,1])ball(lamp,0xff6857,.536,s*.134,0,.244,.115,.09,.76*s);
    ball(lamp,0xff9c32,0,0,0,.537,.448,.405);
    for(const x of [.116,.303]){
      const k=Math.sqrt(1-(x/.537)**2);
      const rib=new T.TorusGeometry(1,.053,6,30);
      stamp(lamp,rib,0xffec88,x,0,0,.405*k,.45*k,.46,0,pi/2);
    }
    ball(lamp,0xff6546,.132,-.11,.387,.18,.078,.053,-.34);
    ball(lamp,cream,-.292,.187,.275,.075,.115,.048,-.42);
    ball(swing,ink,-.236,-.87,.375,.076,.092,.039);
    ball(swing,0xffffff,-.257,-.843,.41,.023);
    ball(swing,rose,-.207,-1.004,.356,.072,.04,.018);
    cord(swing,ink,.018,[[-.432,-.95,.25],[-.406,-.995,.26],[-.341,-.97,.31]],7);
    cord(swing,0xfdac40,.019,[[0,-1.25,0],[0,-1.41,0],[0,-1.54,0]],3);
    ball(swing,0xffc748,0,-1.425,0,.078);
    stamp(swing,new T.CylinderGeometry(.046,.112,.25,12),0xed5254,0,-1.61,0);
    // 顶点透明度做柔光，不给整座小岛增加动态光源。
    const glow=new T.CircleGeometry(1,28), rgba=new Float32Array(glow.attributes.position.count*4);
    for(let i=0;i<rgba.length;i+=4)rgba.set([1,.58,.1,i?0:1],i);
    glow.setAttribute('color',new T.BufferAttribute(rgba,4));
    const halo=new T.Mesh(glow,new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
    halo.position.set(0,-.879,0);halo.rotation.x=-.58;swing.add(halo);
    animate=(t,a)=>{
      swing.rotation.z=.07*sin(t*1.8)+.13*a*sin(t*4);
      const shine=.12+.04*sin(t*2)+a*(.43+.1*cos(t*7));
      lampMat.emissive.setRGB(shine,shine*.56,shine*.09);
      halo.material.opacity=.41+shine*.82;
      halo.scale.setScalar(.802+.17*a);
    };
  } else if(id==='cushion') {
    shadow(0,0,1.121,.938);
    const puff=new T.SphereGeometry(1,48,18), xyz=puff.attributes.position;
    for(let i=0;i<xyz.count;i++){
      const x=xyz.getX(i), y=xyz.getY(i), z=xyz.getZ(i), r=Math.hypot(x,z);
      const seam=1-.029*r*r*cos(12*Math.atan2(z,x));
      xyz.setXYZ(i,1.105*x*seam,.268+.258*y*(1-.29*Math.exp(-8*r*r)),.931*z*seam);
    }
    puff.computeVertexNormals();stamp(body,puff,0x9781df);
    const line=[],stitch=new T.SphereGeometry(1,7,5);
    for(let i=0;i<72;i++){
      const a=tau*i/72, r=1-.029*cos(12*a);
      line.push([1.105*r*cos(a),.266,.931*r*sin(a)]);
      if(i%2===0)stamp(body,stitch,cream,.964*cos(a),.399,.807*sin(a),.019,.019,.062,0,-a);
    }
    cord(body,0x694eb8,.045,line,96,true);
    ball(body,0xbecbff,0,.412,0,.738,.081,.592);
    ball(body,cream,0,.493,.115,.235,.033,.154);
    for(let i=0;i<4;i++){
      const a=i*.68-.995;
      ball(body,cream,.343*sin(a),.493,.079-.34*cos(a),.079,.035,.098);
    }
    animate=(t,a)=>{
      body.scale.y=1-a*(.32+.048*cos(7*t));
      body.scale.x=body.scale.z=1+.013*a;
    };
  } else if(id==='parcel') {
    // 留出真正的箱内空间。左右两片箱盖绕各自的顶边转动。
    shadow(0,0,1.05,.83);
    const hinge=[];
    box(body,0xba7348,0,.07,0,1.46,.11,1.46);
    for(const s of [-1,1]){
      box(body,0xf4ac64,s*.711,.475,0,.072,.88,1.465);
      box(body,s===1?0xffca87:0xcc8045,0,.475,s*.708,1.46,.88,.08);
      box(body,0xed904e,0,.79,s*.753,1.45,.104,.021);
      box(body,0xda944c,s*.744,.79,0,.02,.104,1.48);
      box(body,0xffe5a9,0,.466,s*.759,.228,.86,.02);
      const lid=part(root,s*.719,.913,0);
      lid.name='flap';
      box(lid,0xefaa59,-s*.356,0,0,.71,.064,1.472);
      box(lid,0xffd582,-s*.659,0,0,.111,.07,1.475);
      box(lid,0xfff3c4,-s*.664,.004,.172,.111,.074,.35);
      hinge.push(lid);
    }
    box(body,cream,.371,.409,.782,.46,.4,.03,0,0,-.15);
    ball(body,0xf88e85,.37,.409,.81,.143,.121,.035);
    ball(body,leaf,.417,.54,.81,.083,.038,.033,.55);
    cord(body,ink,.014,[[.36,.53,.842],[.387,.581,.843],[.398,.592,.843]],4);
    for(let i=0;i<3;i++)box(body,0xa05230,-.41,.47-i*.097,.757,.373-i*.043,.039,.027);
    animate=(t,a,p)=>{
      const closed=p?.closed??a;
      hinge.forEach((g,i)=>{g.rotation.z=(i?1:-1)*(-1.97*(1-closed)-closed*.036+.038*sin(3*t+i))});
      body.rotation.z=.025*closed*sin(17*t);
    };
  } else if(id==='piano') {
    shadow(0,0,1.409,.67);
    box(body,0x974752,0,.094,0,2.61,.168,1.09);
    box(body,0xfca552,0,.167,0,2.658,.158,1.106);
    const keys=[];
    for(const s of [-1,1]){
      ball(body,gold,s*1.25,.14,0,.15,.14,.545);
      ball(body,cream,s*1.234,.304,-.362,.087,.083,.081);
    }
    box(body,0xa95353,0,.222,-.361,2.47,.121,.29);
    for(let i=0;i<6;i++){
      const x=(i-2.5)*.402,key=part(root,x,.284,.059);
      key.name='key-'+(i+1);
      const color=[0xf86871,0xff9838,0xffd332,0x57cd8f,0x4bc4f7,0xaa84eb][i];
      box(key,color,0,0,0,.368,.133,.872);
      ball(key,color,0,0,.409,.184,.064,.082);
      ball(key,cream,0,.065,-.184,.077,.017,.078);
      ball(key,0xf9c051,0,.079,-.184,.04,.011,.04);
      box(key,cream,0,.069,.295,.184,.009,.035);
      keys.push(key);
    }
    animate=(t,a,p)=>keys.forEach((key,i)=>{
      const pressed=p?(p.key===i+1?p.press:0):a*Math.max(0,sin(t*7-i));
      key.position.y=.284-.065*pressed;
      key.rotation.x=.085*pressed;
    });
  } else if(id==='spring') {
    shadow(0,0,1.025,1.025);
    const pad=part(root);pad.name='trampoline';
    for(let i=0;i<6;i++){
      const h=i*pi/3,x=.78*cos(h),z=.78*sin(h);
      ball(body,0x774359,x,.051,z,.102,.067,.102);
      const coil=[];
      for(let j=0;j<17;j++)coil.push([x+.05*cos(j*pi/4),.058+j*.017,z+.05*sin(j*pi/4)]);
      cord(pad,0xf4ca74,.027,coil,20);
    }
    stamp(pad,new T.CylinderGeometry(.92,.91,.123,32),0x2e8fa3,0,.339,0);
    stamp(pad,new T.TorusGeometry(.897,.111,8,32),0xf8706d,0,.353,0,1,1,1,pi/2);
    stamp(pad,new T.CylinderGeometry(.807,.807,.029,32),0x60d6d2,0,.409,0);
    for(let i=0;i<12;i++){
      const h=i*pi/6;
      ball(pad,0xffdf7c,.888*cos(h),.449,.888*sin(h),.057,.022,.061);
    }
    for(const [x,z,r] of [[-.26,0,.194],[0,-.057,.261],[.23,.036,.171]]){
      ball(pad,cream,x,.425,z,r,.019,r);
    }
    for(const s of [-1,1])ball(pad,ink,.116*s,.442,.013,.027,.008,.043);
    cord(pad,ink,.011,[[-.05,.445,.065],[0,.445,.098],[.05,.445,.065]],5);
    animate=(t,a,p)=>{
      const compression=p?.compression??a*(.16+.83*Math.abs(cos(8*t)));
      pad.scale.y=1-.31*compression;
      pad.scale.x=pad.scale.z=1+.046*compression;
    };
  } else if(id==='tower') {
    shadow(0,0,1.008,.96);
    stamp(body,new T.CylinderGeometry(.764,.841,.158,24),0xcb7048,0,.106,0);
    stamp(body,new T.CylinderGeometry(.746,.776,.075,24),0xffc583,0,.221,0);
    stamp(body,new T.CylinderGeometry(.241,.241,1.077,16),0xda8d52,0,.716,0);
    const rope=[];
    for(let i=0;i<=99;i++){
      const h=tau*i/9;
      rope.push([.238*sin(h),.289+i*.0093,.238*cos(h)]);
    }
    cord(body,0xffd28d,.048,rope,104);
    const platform=part(root,0,1.233,0);platform.name='carousel';
    stamp(platform,new T.CylinderGeometry(.884,.837,.172,32),0x269394);
    ball(platform,0x65d8b9,0,.097,0,.892,.11,.892);
    ball(platform,0xffdfa1,0,.175,0,.699,.046,.699);
    for(let i=0;i<12;i++)ball(platform,i%2?rose:cream,.857*cos(i*pi/6),.049,.857*sin(i*pi/6),.068);
    const string=part(platform,.689,-.053,0);
    cord(string,0x9e4f4d,.022,[[0,0,0],[0,-.24,0],[0,-.45,0]],3);
    ball(string,0xef5364,0,-.536,0,.175);
    stamp(string,new T.TorusGeometry(.162,.018,5,12),cream,0,-.535,0,1,1,1,pi/2);
    animate=(t,a,p)=>{
      platform.rotation.y=p?.angle??(a*t*2.9);
      string.rotation.z=.065*sin(t*2.3)+a*(.45+.186*cos(t*8));
    };
  } else if(id==='moth') {
    shadow(0,0,.586,.47);
    ball(body,0x6ac088,0,.064,0,.57,.118,.432);
    for(let i=0;i<7;i++){
      const h=i*tau/7;
      stamp(body,bean,i%2?0x9fdc69:leaf,.31*cos(h),.136,.271*sin(h),.279,.098,.103,0,-h,.388);
    }
    for(let i=0;i<6;i++)ball(body,0xffa3ba,.175*cos(i*pi/3),.276,.19*sin(i*pi/3),.144,.073,.15);
    ball(body,gold,0,.283,0,.162,.128,.16);
    const bug=part(root);bug.name='butterfly';
    ball(bug,0x652c56,0,0,0,.063,.199,.058);
    ball(bug,ink,0,.178,0,.091);
    const wings=[];
    const luminous=surface.clone();luminous.emissive.setRGB(.21,.059,.165);
    for(const s of [-1,1]){
      cord(bug,ink,.014,[[0,.206,0],[.057*s,.294,0],[.115*s,.33,0]],4);
      ball(bug,gold,.113*s,.335,0,.031);
      const wing=part(bug,0,0,0,luminous);
      ball(wing,0xa260ea,s*.239,.108,0,.283,.168,.046,s*.638);
      ball(wing,0xe061c6,s*.181,-.126,0,.163,.124,.046,s*-.85);
      ball(wing,0xffbf9c,s*.249,.123,.035,.151,.085,.021,s*.65);
      ball(wing,cream,s*.354,.262,.036,.044);
      ball(wing,0x99f6e7,s*.217,-.153,.043,.065,.073,.018);
      wings.push(wing);
    }
    const dust=part(bug,0,0,0,luminous);
    for(let i=0;i<6;i++){
      const x=.57*cos(i*1.047),y=.48*sin(i*1.047),r=.047+.015*(i%2);
      ball(dust,0xffe779,x,y,0,r,r*.34,.017);
      ball(dust,0xffffbd,x,y,0,r*.35,r*1.31,.017);
    }
    animate=(t,a,p)=>{
      const h=p?.phase??t*3.86;
      bug.position.set(.14*sin(1.9*t)+a*.93*sin(h),1.08+.126*cos(2.5*t)+a*(.884+.58*cos(h*2)),.25*a*cos(h));
      bug.rotation.set(-.46,.236*sin(2.1*t),-.22*cos(h));
      for(let i=0;i<2;i++)wings[i].rotation.y=(i?1:-1)*(.445+.599*sin(t*14));
      dust.rotation.z=t;dust.scale.setScalar(.839+.19*cos(h)+.38*a);
      luminous.emissive.setRGB(.18+.38*a,.074+.19*a,.19+.252*a);
    };
  } else if(id==='whale') {
    shadow(0,0,.83,.513);
    const whale=part(root,0,.493,0);whale.name='splash';
    ball(whale,0x359cd9,-.135,.042,0,.66,.516,.513);
    ball(whale,cream,-.15,-.165,.128,.589,.266,.416);
    for(const s of [-1,1]){
      ball(whale,0x2072b9,.198,-.102,s*.411,.259,.107,.144,-.461);
      ball(whale,ink,-.454,.079,s*.448,.071,.083,.039);
      ball(whale,0xffffff,-.471,.103,s*.482,.022);
      ball(whale,rose,-.334,-.009,s*.456,.077,.036,.031);
    }
    cord(whale,ink,.014,[[-.716,-.077,.209],[-.667,-.106,.285],[-.608,-.078,.348]],7);
    const tail=part(whale,.398,.035,0);
    ball(tail,0x2689d2,.152,.08,0,.25,.135,.161,.516);
    for(const s of [-1,1])ball(tail,0x3faeec,.32,.26,s*.118,.187,.087,.104,.98);
    stamp(whale,new T.TorusGeometry(.122,.044,7,16),0x1e6a9c,-.158,.545,0,1,1,1,pi/2);
    const foam=[];
    for(let i=0;i<3;i++){
      const orb=part(whale);
      ball(orb,[0x70dedb,0xf99dc5,0x85b8ff][i],0,0,0,.088);
      ball(orb,0xfffcf0,-.026,.036,.063,.03);
      foam.push(orb);
    }
    animate=(t,a)=>{
      whale.rotation.z=(.06+.118*a)*sin(3.7*t);
      tail.rotation.z=.29*sin(t*5)+.315*a*sin(13*t);
      foam.forEach((orb,i)=>{
        const h=(.71*t+i/3)%1;
        orb.position.set(-.162+(i-1)*h*.31,.58+h*(.62+a*.574),.062*cos(4*t+i));
        orb.scale.setScalar((.91+.61*a)*sin(h*pi));
      });
    };
  }
  for(const [g,b] of batches) {
    if(!b.p.length)continue;
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(b.p,3));
    geo.setAttribute('normal',new T.Float32BufferAttribute(b.n,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(b.c,3));
    geo.setIndex(b.i);g.add(new T.Mesh(geo,b.material));
  }
  batches.clear();
  function update(t,active=0,pose){animate(t,Math.max(0,Math.min(1,active)),pose);}
  update(0,0);
  return {root,update};
}
