// 芦苇滩。一篮七枚，按两个特征都能分成两组，而且每种组合至少出现一次。
const beachCourse=(()=>{
  const names=['看形状','找花纹','比多少'];
  const labels=[['螺壳','扇贝'],['条纹','斑点']];
  const places=[[-6.69,-.68],[-2.33,-1.16],[2.23,-1.16],[6.69,-.68],[4.56,3.07],[0,3.28],[-4.56,3.07]];
  const jets=[{x:-4.57,z:.61},{x:4.57,z:.61}];
  const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
  const range=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
  function progressData(p){
    const b=p.beach||{},num=n=>Number.isSafeInteger(n)&&n>=0?n:0;
    return p.beach={best:names.map((_,i)=>Math.min(3,num(b.best?.[i]))),set:num(b.set)%12,
      rounds:names.map((_,i)=>num(b.rounds?.[i])%14)};
  }
  function basket(set){
    const extra=[[0,1,2],[3,3,1],[1,1,0]][Math.floor(set/4)%3];
    return [0,1,2,3,...extra].map((raw,id)=>{
      const code=raw^(set%4);
      return {id,form:code>>1,print:code&1,color:(id*2+set)%3};
    });
  }
  const feature=(item,rule)=>rule?item.print:item.form;
  function create(level,set=0,round=0,skills={}){
    const shells=basket(set).map(item=>{
      const i=(item.id*3+set+2*round)%7;
      const [x,z]=places[i];
      return {...item,x,z,box:null};
    });
    const groups=[0,1].map(rule=>[0,1].map(k=>shells.filter(item=>feature(item,rule)===k)));
    return {level,set,round,skills,shells,groups,rule:level===2?0:level,
      boxes:[-1,1].map(sign=>({x:sign*4.48,z:level===2?1.32:-3.89})),
      t:0,x:0,z:level===2?3.79:1.04,y:0,yaw:0,speed:0,air:0,vy:0,double:false,
      rush:0,cool:0,jet:-1,stun:0,safe:0,bumps:0,inside:-1,hold:null,delivered:0,
      errors:0,firsts:0,tried:false,change:0,done:false,saved:false,events:[]};
  }
  const category=(s,side)=>side^((s.round+s.set+s.rule)%2);
  const contents=(s,side)=>s.groups[s.rule][category(s,side)];
  const preferred=s=>contents(s,0).length>contents(s,1).length?0:1;
  const rank=s=>s.done?1+(s.level===2?s.firsts:Number(s.errors<=2)+Number(s.errors===0)):0;
  const crab=t=>({x:3.04*Math.cos(t*1.42),z:.24-.51*Math.cos(t*2.84)});
  function record(s,b){
    if(!s.done||s.saved)return;
    const stars=rank(s),level=s.level,old=b.best[level];
    s.saved=true;b.best[level]=Math.max(stars,old);
    b.rounds[level]=(b.rounds[level]+1)%14;
    if(level===2)b.set=(b.set+1)%12;
    return {stars,level,first:!old,paws:Math.max(0,stars-old)};
  }
  function event(s,type,side,item){s.events.push({type,side,item});}
  function finish(s){
    s.done=true;s.y=s.vy=s.air=s.speed=s.rush=0;
    event(s,'finish');
  }
  function visit(s,side){
    if(s.level===2){
      if(side!==preferred(s)){
        s.tried=true;s.errors++;event(s,'less',side);return;
      }
      if(!s.tried)s.firsts++;
      s.delivered++;event(s,'more',side);
      if(s.rule===0){
        s.change=.97;s.rush=s.speed=0;s.y=s.vy=s.air=0;
      }else finish(s);
      return;
    }
    const shell=s.hold;
    if(!shell)return;
    if(feature(shell,s.rule)!==category(s,side)){
      s.errors++;event(s,'wrong',side,shell);return;
    }
    shell.box=side;s.hold=null;s.delivered++;
    event(s,'drop',side,shell);
    if(s.delivered===s.shells.length)finish(s);
  }
  function jump(s,height){
    s.vy=Math.sqrt(2*28*height);s.air=1;
  }
  function advance(s,input,dt){
    if(s.done)return;
    s.t+=dt;
    if(s.change>0){
      s.change=Math.max(0,s.change-dt);
      if(!s.change){
        // 每次比较从中央出发，避免站在上一次的箱子上自动作答。
        s.rule=1;s.tried=false;s.inside=-1;s.x=0;s.z=3.79;s.yaw=0;
        event(s,'again');
      }
      return;
    }
    for(const key of ['rush','cool','stun','safe'])s[key]=Math.max(0,s[key]-dt);
    const x=input.x||0,z=input.z||0,mag=Math.hypot(x,z);
    if(mag>.09)s.yaw=Math.atan2(x,z);
    if(input.dash&&!s.stun&&!s.cool){
      s.rush=.225;s.cool=s.skills.dash?.59:.96;event(s,'rush');
    }
    if(input.hop&&!s.stun&&(!s.air||s.double)){
      s.double=!!s.skills.glide&&!s.air;
      jump(s,1.32);event(s,'jump');
    }
    s.speed=s.stun?0:s.rush?11.38:mag>.09?Math.min(1,mag)*6.61:0;
    s.x=clamp(s.x+Math.sin(s.yaw)*s.speed*dt,-7.57,7.57);
    s.z=clamp(s.z+Math.cos(s.yaw)*s.speed*dt,-4.35,4.46);
    if(s.air){
      s.y+=s.vy*dt-14*dt*dt;s.vy-=28*dt;
      if(s.y<=0){
        s.y=s.vy=s.air=0;s.double=false;event(s,'land');
      }
    }
    if(s.level!==2){
      const jet=jets.findIndex(j=>range(s,j)<.79);
      if(jet!==s.jet&&jet>=0&&!s.air){
        jump(s,1.88);s.double=!!s.skills.glide;event(s,'splash',jet);
      }
      s.jet=jet;
      if(s.speed&&s.y<.32&&!s.safe&&!s.rush&&range(s,crab(s.t))<.73){
        s.safe=1.73;s.stun=.21;s.bumps++;event(s,'crab');
      }
      if(!s.hold){
        let closest=s.skills.nose?1.59:1.29;
        for(const item of s.shells)if(item.box===null&&range(s,item)<closest){
          s.hold=item;closest=range(s,item);
        }
        if(s.hold)event(s,'take',null,s.hold);
      }
    }
    // 触发区稍小于退出区，停在边缘或摇杆抖动不会反复判错。
    const side=s.boxes.findIndex((box,i)=>range(s,box)<(i===s.inside?1.83:1.52));
    if(side>=0&&side!==s.inside)visit(s,side);
    s.inside=side;
  }
  function step(s,input,dt){
    s.events.length=0;
    const span=clamp(dt,0,.1),n=Math.ceil(span*120),held={x:input.x,z:input.z};
    for(let i=0;i<n;i++)advance(s,i?held:input,span/n);
    return s.events;
  }
  return {names,labels,jets,range,progressData,basket,feature,create,category,contents,preferred,rank,crab,record,step};
})();

// 图例与实物使用相同轮廓、色彩和纹样。箱子上只显示本轮需要观察的特征。
const beachColors=[0xff936e,0x70ddce,0xf4a0cd];
function beachIcon({form,print,color}){
  const fill=color==null?'#ffda8b':'#'+beachColors[color].toString(16);
  const body=form==null?'<circle cx="36" cy="30" r="26" fill="#fff1c8"/>':form===0?
    '<path d="M43 51Q24 61 10 44A23 23 0 1 1 48 18L67 30Q71 34 64 38Z"/><path d="M52 31Q50 10 30 12Q14 14 16 27" fill="none" stroke="#fff5cb" stroke-width="5"/>'+
    '<path d="M50 20Q57 26 53 40M57 25L61 38" fill="none"/>':
    '<path d="M28 55L5 27Q1 17 12 16Q11 6 24 9Q35 -3 46 9Q59 5 60 17Q71 17 66 27L44 55Z"/>'+
    '<path d="M12 17L32 49M24 9L34 49M46 9L38 49M60 17L41 49" stroke-width="3" stroke="#fff6cb"/>';
  const mark=print===0?'<path d="M22 24L22 39M33 24L33 39M44 24L44 39" stroke="#573053" stroke-width="6" stroke-linecap="round"/>':
    print===1?'<g fill="#573053"><circle cx="21" cy="32" r="5"/><circle cx="33" cy="32" r="5"/><circle cx="45" cy="32" r="5"/></g>':'';
  return '<svg viewBox="0 0 72 60" aria-hidden="true"><g stroke="#944c39" stroke-width="3.5" stroke-linejoin="round" fill="'+fill+'">'+body+'</g>'+mark+'</svg>';
}
function beachArt(world,s,lobby){
  const T=THREE,C=beachCourse,{sin,cos,PI}=Math,tau=2*PI;
  const cream=0xfff3ca,pearl=0xfff9ee,sea=0x52cece,gold=0xffcc38,berry=0xb54a53;
  const light=new T.DirectionalLight(0xfff7db,2.06);
  light.position.set(-5,9,6);
  world.background=new T.Color(0x9ee9ff);world.fog=new T.Fog(0xb4f4fc,30,52);
  world.add(light,new T.HemisphereLight(0xfff6ef,0xfbd7d1,2.21));
  const sphere=new T.SphereGeometry(1,13,9),bean=new T.SphereGeometry(1,8,6);
  const box=new T.BoxGeometry(),disc=new T.CylinderGeometry(1,1,1,30),reed=new T.CylinderGeometry(1,1,1,8);
  const ring=new T.TorusGeometry(1,.063,6,32),wheel=new T.TorusGeometry(1,.052,7,30,PI);
  const cone=new T.CylinderGeometry(.82,1,1,18);
  const milk=new T.MeshLambertMaterial(),flat=new T.MeshBasicMaterial(),batches=new Map();
  const m=new T.Object3D(),tint=new T.Color();
  function group(parent,x=0,y=0,z=0){
    const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g;
  }
  function part(parent,geo,color,x,y,z,a,b=a,c=a,rx=0,ry=0,rz=0,basic=false){
    if(!batches.has(parent))batches.set(parent,new Map());
    const bucket=batches.get(parent),id=geo.id*2+Number(basic);
    if(!bucket.has(id))bucket.set(id,{geo,mat:basic?flat:milk,items:[]});
    m.position.set(x,y,z);m.rotation.set(rx,ry,rz,'YXZ');m.scale.set(a,b,c);m.updateMatrix();
    bucket.get(id).items.push([m.matrix.clone(),color]);
  }
  function bake(){
    for(const [g,bucket] of batches)for(const {geo,mat,items} of bucket.values()){
      const mesh=new T.InstancedMesh(geo,mat,items.length);
      items.forEach(([a,c],i)=>{mesh.setMatrixAt(i,a);mesh.setColorAt(i,tint.set(c));});
      g.add(mesh);
    }
    batches.clear();
  }
  function ribbon(parent,color,z,width,amp,y=0){
    const pts=[],triangles=[];
    for(let i=0;i<=90;i++){
      const x=i*.41-18.45,w=z+amp*(sin(x*1.48)*.57+cos(x*.81)*.31+sin(x*3)*.26);
      pts.push(x,y,w,x,y,w+width);
      const k=i*2;if(i)triangles.push(k-2,k-1,k,k,k-1,k+1);
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));geo.setIndex(triangles);
    parent.add(new T.Mesh(geo,new T.MeshBasicMaterial({color,side:T.DoubleSide})));
  }
  const surface=group(world);
  part(world,box,0x33b8d0,0,-.15,-4,94,.17,83,0,0,0,true);
  part(world,box,0xffdc94,0,-.089,-.87,29,.178,10.71,0,0,0,true);
  for(const [i,c] of [0xffedbb,0xfffcee,0xb5f0da,0x68dfd5,0x42cede].entries()){
    ribbon(surface,c,3.23+[0,.25,.46,.99,1.85][i],i===4?2.68:1.38,.55,.009+.006*i);
  }
  ribbon(surface,0xfafff0,5.61,.094,.32,.044);
  ribbon(surface,0xa5f7ed,-7.75,1.75,.46,.018);
  ribbon(surface,0xfffee5,-6.42,.28,.27,.022);
  for(let i=0;i<128;i++){
    const x=(i*271%180)/10-9,z=(i*47%86)/10-5.3;
    part(world,bean,i%3?0xf9c986:cream,x,.005,z,.046+.023*(i%3),.009,.044,0,0,0,true);
  }
  const glints=[];
  for(let i=0;i<39;i++){
    const x=(59*i%192)/10-9.6,z=4.03+(i*23%27)/10;
    part(surface,bean,0xefffe7,x,.05,z,.065+.055*(i%4),.018,.039,0,0,0,true);
    if(i%4===0){
      const g=group(surface,x,.09,z);
      for(const a of [0,PI/2])part(g,bean,pearl,0,0,0,.042,.21,.041,-.76,0,a,true);
      glints.push(g);
    }
  }
  function plants(x,z,k){
    for(let i=0;i<13;i++){
      const a=i*1.76,h=k*(.46+.13*(i%4));
      part(world,bean,i%2?0x79b644:0xb4df54,x+.57*sin(a)*k,h*.55,z+.51*cos(a)*k,.126*k,h,.09*k,.43+.11*(i%3),a);
    }
    for(let i=0;i<4;i++){
      const u=x+k*(i-1.5)*.32,h=k*(1.45+.74*sin(1+i*2.1)*.54),v=z+.11*cos(4*i);
      part(world,reed,0x96ba53,u,h*.5,v,.035*k,h,.036*k);
      part(world,bean,0xbe673a,u,h,v,.105*k,k*.39,.105*k);
      part(world,bean,cream,u-.025,h+.17*k,v+.076*k,.045*k,.073*k,.047*k);
    }
  }
  function bush(x,z,k){
    for(let i=0;i<6;i++){
      const a=tau*i/6;
      part(world,sphere,i%2?0x58b881:0x6dca77,x+.56*k*cos(a),.31*k,z+.42*k*sin(a),.71*k,(.68+.18*sin(a*4))*k,.65*k);
      for(const side of [-1,1])part(world,bean,i%3?pearl:gold,x+.7*k*cos(a)+side*.083,.91*k,z+.53*k*sin(a),.112*k);
    }
  }
  function castle(x,z,k){
    const g=group(world,x,.03,z);g.scale.setScalar(k);g.rotation.y=.29;
    part(g,box,0xd99145,0,.45,.08,2.18,.89,.94);
    for(let i=0;i<3;i++){
      const u=i-1,h=i===1?1.9:1.14;
      part(g,cone,0xf3ad57,u,h*.5,-.19,.598,h,.598);
      part(g,disc,0xffc76c,u,h,-.19,.615,.213,.615);
      for(let j=0;j<7;j++){
        const a=j*tau/7;
        part(g,box,0xffd684,u+.5*sin(a),h+.174,-.19+.5*cos(a),.23,.27,.22,0,a);
      }
      part(g,bean,0x904b32,u,h-.385,.329,.119,.219,.082);
    }
    part(g,reed,0x945237,0,2.48,-.19,.037,1.22,.037);
    part(g,box,0xf95b79,.295,2.812,-.19,.59,.376,.071);
    part(g,bean,cream,.27,2.804,-.128,.112,.112,.062);
    part(g,bean,gold,0,3.111,-.19,.096);
    part(g,bean,0x925138,0,.03,.558,.38,.671,.074);
    part(g,wheel,cream,0,.039,.593,.427,.764,1);
  }
  if(lobby){
    castle(-3.89,-1.91,1.17);plants(3.51,-1.27,1.42);bush(4.31,-1.98,1.21);
    for(let i=0;i<6;i++)part(world,sphere,0x79c0b0,(i-2.5)*5,0,-17,4.55,2.45+.97*cos(i),3);
  }else{
    castle(-7.49,-3.64,.92);
    for(const d of [-1,1]){
      plants(d*8.58,1.63,.93);bush(d*9.4,-2.09,.99);plants(d*8.89,-3,1.19);
      for(let i=0;i<3;i++)part(world,sphere,i%2?0xb48568:0xdba36c,d*(8.06+.39*i),.14,.33-.24*i,.41,.29+.13*i,.56);
    }
    bush(7.6,-4.83,1.38);plants(6.96,-3.69,1.27);
    for(let i=-2;i<=2;i++){
      bush(i*2.22,-6.64,1.04+.31*cos(i));
      if(i%2===0)plants(i*2.36,-6.26,.83);
    }
  }
  const dark=0x542a52;
  function shell(item,pos,size){
    const g=group(world,...pos);g.rotation.x=-.77;g.scale.setScalar(size);
    const c=beachColors[item.color];
    if(item.form===0){
      for(let i=3;i>=0;i--){
        const a=1-i*.208;
        part(g,sphere,i%2?0xffdfae:c,-.204+i*.286,.016,0,.706*a,.724*a,.42*a);
      }
      for(let i=0;i<21;i++){
        const a=.37*i+.54,w=.545-i*.0187;
        part(g,bean,cream,-.19+w*cos(a),.03+w*sin(a),.242+i*.009,.068,.105,.061,0,0,a);
      }
    }else{
      for(let i=-2;i<=2;i++){
        const a=-i*.36;
        part(g,sphere,c,-sin(a)*.53,-.39+.53*cos(a),0,.258,.724,.28,0,0,a);
        part(g,bean,cream,-sin(a)*.98,-.39+.98*cos(a),.184,.072,.146,.046,0,0,a);
      }
      part(g,bean,c,0,-.43,.02,.39,.23,.231);
    }
    for(const i of [-1,0,1]){
      const u=i*.303-(item.form?0:.077),z=item.form?.27:.481;
      if(item.print===0)part(g,bean,dark,u,.041,z,.088,.319,.095,0,0,0,true);
      else part(g,sphere,dark,u,.038,z,.123,.132,.078,0,0,0,true);
    }
    return g;
  }
  const shells=s.shells.map(item=>{
    const model=shell(item,lobby?[(item.id%2?1:-1)*1.79,.8,.04]:[item.x,.41,item.z],lobby?.89:.92);
    const foot=group(world,item.x,.067,item.z);
    part(foot,disc,0xe8aa67,0,0,0,.74,.016,.47);
    part(foot,ring,pearl,0,.021,0,.89,.77,.55,PI/2,0,0,true);
    return {item,model,foot};
  });
  const chests=s.boxes.map(({x,z})=>{
    const g=group(world,x,0,z),lid=group(g,0,.78,-.53);
    part(g,disc,0xf6ab57,0,.064,0,1.35,.04,1.13);
    part(g,ring,pearl,0,.097,0,1.36,1.17,.85,PI/2,0,0,true);
    part(g,box,0x784132,0,.41,0,1.93,.69,1.13);
    for(let i=0;i<2;i++)part(g,box,i?0xbc5b36:0xd47b39,0,.28+i*.28,.562,1.88,.237,.077);
    part(g,box,gold,0,.761,0,2.01,.117,1.18);
    part(g,box,0x6c382f,0,.805,0,1.72,.054,.909);
    for(let i=0;i<5;i++)part(g,sphere,i%2?pearl:gold,(i-2)*.302,.873+.07*sin(i),.12*cos(2*i),.235);
    part(lid,disc,0xba5634,0,.016,.518,.509,1.98,.509,0,0,PI/2);
    part(lid,box,gold,0,.041,.536,2.08,.146,1.14);
    for(const d of [-1,1]){
      part(g,box,gold,d*.713,.414,.583,.136,.713,.163);
      part(lid,disc,gold,d*.71,.019,.521,.536,.136,.538,0,0,PI/2);
      part(g,bean,cream,d*.712,.497,.66,.056);
    }
    part(g,box,gold,0,.562,.614,.41,.373,.139);
    part(g,bean,0x78332c,0,.58,.701,.074,.114,.033);
    return {g,lid,open:0};
  });
  const crab=group(world),arms=[],feet=[];
  part(crab,sphere,0xe95033,0,.346,0,.579,.362,.379);
  part(crab,sphere,0xff8864,0,.333,.148,.5,.265,.319);
  part(crab,wheel,0x733238,0,.318,.473,.092,.051,.48,0,0,PI);
  for(const d of [-1,1]){
    part(crab,reed,0xf04e36,d*.228,.676,.096,.072,.326,.063);
    part(crab,sphere,pearl,d*.237,.812,.123,.159);
    part(crab,bean,0x53313a,d*.237,.855,.239,.094);
    const claw=group(crab,d*.465,.357,0);
    arms.push(claw);
    part(claw,reed,0xe84c2c,d*.127,.095,0,.082,.384,.082,0,0,-d*1.12);
    part(claw,sphere,0xf3472c,d*.37,.22,.047,.216,.212,.202);
    for(const a of [-1,1])part(claw,bean,0xff7144,d*(.37+a*.126),.39,.071,.108,.18,.123,0,0,-a*d*.39);
    for(let i=0;i<3;i++){
      const leg=group(crab,d*.336,.19,(i-1)*.167);
      part(leg,bean,0xc33931,d*.193,-.062,0,.257,.064,.071,0,(1-i)*d*.46,-d*.33);
      feet.push(leg);
    }
  }
  const sprays=C.jets.map(({x,z})=>{
    const g=group(world,x,.055,z);
    part(g,disc,sea,0,0,0,.84,.029,.84);
    part(g,ring,pearl,0,.023,0,.81,.81,.65,PI/2,0,0,true);
    for(const d of [-1,1])part(g,box,cream,d*.142,.092,0,.432,.1,.124,0,-d*.65);
    const drops=[];
    for(let j=0;j<6;j++){
      const a=j*tau/6,drop=group(g,.596*sin(a),.276,.596*cos(a));
      part(drop,bean,j%2?0x95f7ff:pearl,0,0,0,.091,.165,.091);
      drops.push(drop);
    }
    return {g,drops};
  });
  const kitten=makeKitten3D(progress.style,progress.hat,globalThis.equippedOutfit?.()||'');
  world.add(kitten.root);
  const shade=new T.Mesh(new T.CircleGeometry(1,26),
    new T.MeshBasicMaterial({color:0x85422d,transparent:true,opacity:.29,depthWrite:false}));
  shade.rotation.x=-PI/2;world.add(shade);
  bake();
  const trail=new T.InstancedMesh(bean,flat,16);trail.frustumCulled=false;
  for(let i=0;i<16;i++)trail.setColorAt(i,tint.set(i%2?pearl:0x83f6fd));
  world.add(trail);
  let joy=0,face=0,splash=-2,px=0,pz=0;
  function feedback(e,now){
    const shell=shells[e.item?.id];
    if(e.type==='take'){
      kitten.mouth.add(shell.model);
      shell.model.position.set(0,-.053,.097);
      shell.model.scale.setScalar(.428);shell.model.rotation.set(-.22,.062,.13);
    }
    if(e.type==='drop'){
      world.attach(shell.model);
      shell.start=shell.model.position.clone();shell.sent=now;
      joy=.53;chests[e.side].open=.85;
    }
    if(e.type==='more'){joy=.68;chests[e.side].open=.92;}
    if(['land','splash','crab'].includes(e.type)){splash=now;px=s.x;pz=s.z;}
  }
  function update(now,dt,reduced,finishAge){
    const clock=reduced?0:now,menu=lobby,win=finishAge>=0;
    const x=lobby?0:s.x,z=lobby?0:s.z,look=menu?.133:win?0:s.yaw;
    face+=Math.atan2(sin(look-face),cos(look-face))*Math.min(1,dt*18);
    joy=Math.max(0,joy-dt);
    kitten.root.position.set(x,s.y+.07,z);kitten.root.rotation.y=face;
    kitten.root.scale.setScalar(menu?1.26:1.03);
    kitten.update(clock,win?0:Math.min(1,s.speed/6.5),Math.min(1,s.y),!!s.hold,
      Math.min(1,joy*2),win?{action:'cheer',age:finishAge}:menu?{action:'wave',age:clock%6}:
      s.stun?{action:'surprised',age:.32}:undefined);
    shade.position.set(x,.089,z);
    const scale=(menu?1.25:1)-s.y*.117;shade.scale.set(.808*scale,.6*scale,1);
    surface.position.z=.17*sin(clock*1.6);
    glints.forEach((g,i)=>g.scale.setScalar(.7+.43*sin(clock*3.66+i*2)));
    for(const shell of shells){
      const {item,model,foot}=shell;
      if(menu){
        foot.visible=false;model.visible=item.id===0||item.id===3;
        model.rotation.x=-.39;model.position.y=.87+.163*sin(clock*2+item.id*2);
        model.rotation.z=.12*sin(clock*1.3+item.id*2);
        continue;
      }
      foot.visible=s.level!==2&&item.box===null&&s.hold!==item;
      model.visible=s.level!==2;
      if(!model.visible)continue;
      if(item.box!==null){
        const a=Math.min(1,(now-shell.sent)/.37),b=s.boxes[item.box];
        if(!shell.start||!(a<1)){model.visible=false;continue;}
        model.position.set(shell.start.x*(1-a)+b.x*a,shell.start.y*(1-a)+1.02*a+sin(a*PI)*1.12,
          shell.start.z*(1-a)+b.z*a);
        model.rotation.set(-.75,0,a*PI*2);model.scale.setScalar(.42*(1-a*.4));
      }else if(foot.visible){
        model.position.y=.462+.054*sin(clock*2.23+item.id);
        model.rotation.z=.064*sin(clock*1.7+item.id);
      }
    }
    for(const b of chests){
      b.g.visible=!menu;
      b.open=Math.max(0,b.open-dt);
      const goal=win||b.open||s.hold?1.24:.0;
      b.lid.rotation.x+=(goal-b.lid.rotation.x)*Math.min(1,dt*13);
    }
    const c=C.crab(s.t);
    crab.position.set(menu?2.76:s.level===2?-7.1:c.x,.054,menu?1.03:s.level===2?-.94:c.z);
    crab.rotation.z=.051*sin(clock*9);
    arms.forEach((a,i)=>a.rotation.z=.264*sin(clock*5+i*3));
    feet.forEach((f,i)=>f.rotation.x=.43*sin(clock*12+i*3));
    for(const {g,drops} of sprays){
      g.visible=!menu&&s.level!==2;
      drops.forEach((a,i)=>a.position.y=.228+.165*sin(clock*5+i));
    }
    const k=(now-splash)*1.69;
    trail.visible=!reduced&&k<1;
    if(trail.visible){
      for(let i=0;i<16;i++){
        const a=tau*i/16,d=.45+1.23*k;
        m.position.set(px+d*sin(a),.09+k*(1-k)*(3.2+sin(i*2)),pz+d*cos(a));
        m.scale.setScalar(.123*(1-k));m.updateMatrix();trail.setMatrixAt(i,m.matrix);
      }
      trail.instanceMatrix.needsUpdate=true;
    }
  }
  return {feedback,update};
}

function openBeach(level=-1){
  if(typeof THREE==='undefined')return false;
  const C=beachCourse,T=THREE,book=C.progressData(progress);
  if(![0,1,2].includes(level)||level>0&&!book.best[level-1]&&!globalThis.bookVisit?.('sort'))level=-1;
  const lobby=level===-1,skills={};
  for(const key of ['glide','dash','nose'])skills[key]=!!globalThis.catPower?.(key);
  const s=C.create(lobby?0:level,book.set,book.rounds[level]||0,skills);
  const world=new T.Scene();
  let renderer,frame,release,closed=false,mounted=false;
  function close(){
    if(closed)return;
    closed=true;cancelAnimationFrame(frame);release?.();
    if(renderer)clearStage(world,renderer);
    if(globalThis.finishIsland===close){globalThis.finishIsland=null;globalThis.beachAction=null;}
  }
  try{
    renderer=gameRenderer();
    const art=beachArt(world,s,lobby);
    const camera=lobby?new T.PerspectiveCamera(42,1.6,.1,92):new T.OrthographicCamera(-9.5,9.5,5.9375,-5.9375,.1,90);
    if(lobby){camera.position.set(0,3.78,8.2);camera.lookAt(0,.78,-.5);}
    else{camera.position.set(0,17.7,19);camera.lookAt(0,0,0);}
    camera.updateMatrixWorld();
    const medal=n=>'<span class="beach-medal" aria-label="'+n+' 星">'+[1,2,3].map(i=>
      '<i class="'+(i<=n?'on':'')+'">★</i>').join('')+'</span>';
    function select(){
      const rows=C.names.map((name,i)=>{
        const available=!i||book.best[i-1];
        const sub=available?['螺壳和扇贝','条纹和斑点','哪边更多'][i]:'过上一关开启';
        return button('beach-play-'+i,`<em>${available?i+1:icon('lock')}</em>
          <b>${name}</b><small>${sub}</small>${medal(book.best[i])}`,'beach-route',available?'':'disabled');
      }).join('');
      return back('home','返回小岛')+`<header class="beach-sign"><h1>芦苇滩</h1>
       <p>同一篮贝壳，两种分法</p></header><div class="beach-steps">${rows}</div>`;
    }
    function hud(){
      return back('beach-pick',globalThis.bookVisit?.('sort')?'回手册':'返回芦苇滩')+`
       <div class="beach-title"><b>${level+1} · ${C.names[level]}</b>
         <span id="beach-hold"></span><strong id="beach-total"></strong></div>
       <div id="beach-board"></div>
       <div class="beach-controls">
         <div id="stick" role="group" aria-label="移动摇杆"><i></i></div>
         <button id="hop" aria-label="跳跃，键盘空格键">跳跃</button>
         <button id="dash" aria-label="冲刺，键盘 Shift">冲刺</button>
         <div id="beach-tip" role="status"></div>
       </div>
       <div class="beach-finish" hidden></div>`;
    }
    swap('beach',lobby?select():hud());mounted=true;
    globalThis.finishIsland=close;
    scene.dataset.beachView=lobby?'select':level===2?'chart':'sort';
    scene.prepend(renderer.domElement);
    const input={x:0,z:0},tip=$('beach-tip'),board=$('beach-board');
    const hop=$('hop'),dash=$('dash');
    let last=0,now=0,until=0,message='',finished=-1,shown=false;
    function updateBoard(){
      const graph=level===2;
      $('beach-total').textContent=s.delivered+' / '+(graph?2:s.shells.length);
      $('beach-hold').innerHTML=graph?['按形状','按花纹'][s.rule]:
        s.hold?beachIcon(s.hold):'捡贝壳';
      let html='';
      for(let side=0;side<2;side++){
        const k=C.category(s,side),name=C.labels[s.rule][k],items=C.contents(s,side);
        const mark=beachIcon(s.rule?{print:k}:{form:k});
        const number=items.filter(item=>item.box===side).length;
        const example=graph?'<div class="beach-column">'+items.map(item=>
          '<i data-shell="'+item.id+'">'+beachIcon(item)+'</i>').join('')+'</div>':'';
        const bonus=graph?'':'<strong>'+number+'</strong>';
        html+=`<div class="beach-label" style="left:${600+s.boxes[side].x*1200/19}px">
           ${example}<div class="beach-key">${mark}${name}${bonus}</div></div>`;
      }
      if(graph)html+='<p class="beach-question">哪边更多？</p>';
      board.innerHTML=html;
    }
    function flash(text,duration=1.55){message=text;until=now+duration;}
    function reminder(){
      if(level===2)return '一个图案是一枚贝壳，跑到多的那边';
      if(s.hold)return s.rule?'看看花纹，跑到对应的宝箱':'看看形状，跑到对应的宝箱';
      if(!s.delivered)return '推摇杆，走近一枚贝壳就能叼起';
      return '继续捡贝壳，碰到螃蟹可以跳过去';
    }
    function win(){
      const award=C.record(s,book);
      if(!award)return;
      const {stars,first,paws}=award;
      release?.();release=null;finished=now;
      globalThis.petEvent?.('beach',{level,stars,first});save();
      sound.play('win');talk('beachWin');
      const next=level<2?button('beach-play-'+(level+1),'下一关','go'):globalThis.bookVisit?.('sort')?button('bk-continue','去赶集','go'):button('beach-pick','回芦苇滩','go');
      const text=level===2?'两张图都比对了！':(level===0?'按形状':'按花纹')+'分好了 7 枚贝壳！';
      const hint=stars===3?'全都一次选对！':level===2?'再试试两次都选对':'下次试试一次放对';
      const result=scene.querySelector('.beach-finish');
      result.innerHTML=`<h2>${text}</h2>${medal(stars)}
        <p>${hint}　·　${paws?'爪印 +'+paws:'最佳 '+book.best[level]+' 星'}</p>
        <div>${button('beach-play-'+level,level===2?'换一篮':'再试一次')}${next}</div>`;
      burst(600+s.x*58,285,35,161);
    }
    function react(e){
      art.feedback(e,now);
      const x=600+s.x*1200/19,y=375+s.z*43;
      switch(e.type){
        case 'jump':sound.play('hop');break;
        case 'rush':sound.play('rush');break;
        case 'splash':sound.play('hop');break;
        case 'take':
          until=0;updateBoard();sound.play('drop',3);burst(x,y-23,7,42);break;
        case 'wrong':
          flash('贝壳还在，试试另一只宝箱！',2.3);sound.play('hint');talk('beachWrong');break;
        case 'less':
          flash('从下面一排排比，哪边多出来了？',2.52);sound.play('hint');talk('beachCount');break;
        case 'drop':
          updateBoard();flash('放好啦！还有 '+(s.shells.length-s.delivered)+' 枚',.87);
          sound.play('drop',s.delivered%5+1);burst(x,y-38,13,71);break;
        case 'more':
          updateBoard();flash('这边多，找对啦！');burst(x,y-56,18,85);sound.play('bloom');break;
        case 'again':updateBoard();flash('再按花纹比一比',1.8);break;
        case 'crab':flash('小螃蟹来啦！按跳跃躲一躲');sound.play('back');break;
        case 'finish':flash('全都完成啦！');win();break;
      }
    }
    globalThis.beachAction=action=>{
      if(action==='escape'&&lobby)return false;
      if(action==='escape'||action==='beach-pick'){openBeach();return true;}
      if(/^beach-play-[012]$/.test(action)){
        const i=Number(action.slice(-1));
        if(!i||book.best[i-1])openBeach(i);
        return true;
      }
      return false;
    };
    if(!lobby){
      updateBoard();
      release=bindIslandControls(input,()=>{input.hop=true;},()=>{input.dash=true;});
    }
    guide(lobby?'beachPick':'beach'+level);
    function play(dt){
      if(!s.done){
        const x=input.x+Number(!!input.right)-Number(!!input.left);
        const z=input.z+Number(!!input.down)-Number(!!input.up);
        for(const e of C.step(s,{x,z,hop:input.hop,dash:input.dash},dt))react(e);
        input.hop=input.dash=false;
      }
      if(s.done&&!shown&&now-finished>.72){
        shown=true;scene.dataset.beachView='finish';
        scene.querySelector('.beach-finish').hidden=false;
      }
      const text=now<until?message:reminder(),label=s.double?'再跳':'跳跃';
      if(tip.textContent!==text)tip.textContent=text;
      if(hop.textContent!==label)hop.textContent=label;
      dash.classList.toggle('tired',s.cool>0);
    }
    function draw(stamp){
      if(closed)return;
      const dt=last?Math.min(.1,(stamp-last)*.001):.016;last=stamp;
      if(!document.hidden&&sheet.hidden&&(typeof systemActive==='undefined'||systemActive)){
        now+=dt;
        if(!lobby)play(dt);
        art.update(now,dt,reduce,s.done?now-finished:-1);
        renderer.render(world,camera);
      }
      frame=requestAnimationFrame(draw);
    }
    draw(performance.now());return true;
  }catch(error){
    close();console.warn('Beach unavailable',error.message);
    if(mounted)act('home');
    return false;
  }
}
