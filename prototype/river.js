// 滑叶水道。d 为沿河前进的距离，x 为相对河心的横向位置。
const riverCourse=(()=>{
  const names=['荷香浅湾','星光芦苇荡','彩虹飞瀑'];
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  const center=d=>2.13*Math.sin(d*.051)+.86*Math.sin(d*.091);
  const slope=d=>(center(d+1)-center(d-1))/2;
  const targets=[[],['star','star','star'],['2','4','6']];
  const flyY=t=>1.63+11.4*t-9.6*t*t;
  const flySpeed=15;
  // 每段一处主要动作。带图案的双门前后都从中线起步，不用星星泄露答案。
  const charts=[
    ['g0','g-','l-','b+','g+','g0','l0','g-','b-','l+','g+','g0'],
    ['g-','b0','l0','s-','g+','l+','b-','s+','l-','g-','g+','s-','b0','l0','g+'],
    ['g+','l+','b-','n+','l0','g-','b0','l-','n-','g+','l0','b+','g-','n+','l+','g0','b-','l-']
  ];
  function route(level){
    const items=[],gates=[],stars=[],choices=[];
    const segment=24, chart=charts[level],base=9+level;
    const put=(type,d,x,opts={})=>{
      const p={type,d,x,...opts};items.push(p);
      if(type==='star')stars.push(p);
      if(type==='gate')gates.push(p);
      return p;
    };
    let prev=0;
    chart.forEach(([kind,side],i)=>{
      const d=segment*(i+1),x=side==='0'?0:side==='+'?3.04:-3.04;
      const pair=kind==='s'||kind==='n';
      const lane=pair?0:x;
      for(let j=1;j<=3;j++){
        const k=j/3;
        const exit=['s','n'].includes(chart[i-1]?.[0]);
        put('star',d-segment+j*5.1+(exit?(3-j)*.9:0),exit?lane*(j-1)/2:(1-k)*prev+k*lane);
      }
      if(pair){
        const index=choices.length,mark=targets[level][index],other=level===1?'heart':['4','6','8'][index];
        const pair=put('gate',d,x,{index,mark,other});
        choices.push(pair);
      }else if(kind==='g')put('gate',d,x);
      else if(kind==='l')put('log',d,x,{width:level===0?4.3:level===1?5.05:5.76});
      else put('boost',d,x);
      prev=lane;
    });
    const lip=segment*(chart.length+1);
    for(let i=1;i<=3;i++)put('star',lip-segment+i*5,prev*(1-i/3));
    put('lift',lip,0);
    for(const step of [3,7,11,15,18])put('star',lip+step,0,{arc:true,y:flyY(step/flySpeed)+.92});
    // 每条路线单独定目标，直线滑行即使有寻宝技能也需转向才能拿到第二颗星。
    return {level,base,lip,end:lip+29,items,gates,stars,choices,
      needStars:[30,42,48][level],needGates:Math.ceil(gates.length*.7)};
  }
  function progressData(p){
    const old=p.river||{};
    const values=(key,max)=>names.map((_,i)=>{
      const n=old[key]?.[i];
      return Number.isSafeInteger(n)&&n>0&&n<=max?n:0;
    });
    return p.river={best:values('best',3),records:values('records',99999),times:values('times',999999)};
  }
  function create(level,skills={}){
    return {road:route(level),skills,d:0,t:0,x:0,vx:0,y:0,vy:0,speed:0,ready:2.4,armed:false,started:false,
      cool:0,boost:0,rush:0,stun:0,flash:0,buffer:0,double:false,flight:false,
      next:0,stars:0,gates:0,matched:0,choice:0,bumps:0,streak:0,longest:0,score:0,
      done:false,saved:false,events:[]};
  }
  const gateStar=s=>s.gates>=s.road.needGates&&s.matched===s.road.choices.length;
  const rank=s=>s.started&&s.done?1+Number(s.stars>=s.road.needStars)+Number(gateStar(s)):0;
  function nextStar(s){
    const r=s.road,stars=r.needStars-s.stars,gates=r.needGates-s.gates;
    if(stars>0)return '多捡 '+stars+' 颗金星';
    if(gateStar(s))return '';
    const pattern=r.level===1?'双门都选星星':'按 2、4、6 穿门';
    if(s.matched<r.choices.length){
      return gates>r.choices.length-s.matched?'穿 '+r.needGates+' 个环，'+pattern:pattern;
    }
    return '多穿 '+gates+' 个圆环';
  }
  function record(s,data){
    if(!s.started||!s.done||s.saved)return;
    s.saved=true;
    const level=s.road.level,stars=rank(s),old=data.best[level],score=data.records[level];
    const ms=Math.round(s.t*1000),fast=data.times[level];
    data.best[level]=Math.max(old,stars);
    data.records[level]=Math.max(score,s.score);
    data.times[level]=fast?Math.min(ms,fast):ms;
    return {level,stars,first:!old,paws:Math.max(0,stars-old),record:s.score>score,fast:!fast||ms<fast};
  }
  function effect(s,type,item){s.events.push({type,item});}
  function award(s,n){
    s.longest=Math.max(s.longest,++s.streak);
    s.score+=n+Math.min(5,Math.floor(s.streak/3));
  }
  function cross(s,p){
    const delta=Math.abs(p.x-s.x);
    if(p.type==='star'){
      if(delta<(s.skills.nose?2.15:1.58)){
        p.taken=true;s.stars++;award(s,10);effect(s,'star',p);
      }else s.streak=0;
    }else if(p.type==='gate'){
      if(p.mark)s.choice++;
      if(delta<=2.02){
        if(p.mark)s.matched++;
        p.taken=true;s.gates++;award(s,p.mark?75:45);effect(s,'gate',p);
      }else{
        s.streak=0;effect(s,p.mark?'other':'miss',p);
      }
    }else if(p.type==='boost'){
      if(delta<2.07){
        p.taken=true;s.boost=1.44;s.stun=0;award(s,30);effect(s,'rainbow',p);
      }
    }else if(p.type==='log'){
      if(delta>p.width*.5+.36)return;
      if(s.y>.48){award(s,25);effect(s,'clear',p);}
      else if(s.rush>0||s.boost>0){
        p.broken=s.t;award(s,30);effect(s,'break',p);
      }else{
        s.stun=.86;s.flash=.64;s.speed*=.38;s.streak=0;s.bumps++;effect(s,'bump',p);
      }
    }else if(p.type==='lift'){
      s.flight=true;s.speed=flySpeed;s.boost=s.rush=s.buffer=0;s.y=1.63;s.vy=11.4;
      effect(s,'launch',p);
    }
  }
  function advance(s,input,dt){
    if(s.done)return;
    const r=s.road;
    if(!s.started){
      // 倒数时只记住一次操作。没碰过摇杆和按键时，计时、滑行和领奖都不启动。
      if(input.hop||input.dash||Math.hypot(input.x||0,input.z||0)>.08)s.armed=true;
      s.ready=Math.max(0,s.ready-dt);
      if(s.ready>0||!s.armed)return;
      s.started=true;s.speed=r.base;effect(s,'go');
    }
    s.t+=dt;
    for(const key of ['cool','rush','boost','stun','flash','buffer'])s[key]=Math.max(0,s[key]-dt);
    const ramp=s.d>=r.lip-6.5;
    if(!ramp&&input.dash&&!s.cool){
      s.cool=s.skills.dash?1.95:2.85;s.rush=.98;s.stun=0;effect(s,'rush');
    }
    if(input.hop&&!ramp)s.buffer=.15;
    if(s.buffer&&!ramp&&(s.y===0||s.double)){
      const ground=!s.y;
      s.vy=ground?8.2:7.5;s.double=!!s.skills.glide&&ground;s.buffer=0;effect(s,'jump');
    }
    const target=s.stun?r.base*.5:s.boost||s.rush?r.base+5.45:r.base;
    if(!s.flight)s.speed+=clamp(target-s.speed,-14*dt,22*dt);
    // 速度变化不削弱转向，允许小幅拨动摇杆，松手后迅速刹住横向漂移。
    const x=clamp(input.x||0,-1,1), steer=Math.abs(x)<.08?0:x;
    const turn=ramp?-s.x*3.8:steer*8.56;
    const force=steer?43:58;
    s.vx+=clamp(turn-s.vx,-force*dt,force*dt);
    s.x=clamp(s.x+s.vx*dt,-4.92,4.92);
    if(Math.abs(s.x)>=4.92&&s.x*s.vx>0)s.vx=0;
    s.d+=s.speed*dt;
    if(s.flight){
      const t=(s.d-r.lip)/flySpeed;
      s.y=flyY(t);s.vy=11.4-19.2*t;
      if(s.y<=0){s.flight=false;s.y=s.vy=0;effect(s,'splash');}
    }else if(s.y>0||s.vy>0||s.d>=r.lip-6.5&&s.d<r.lip){
      const deck=s.d>=r.lip-6.5&&s.d<r.lip?1.63*(s.d-r.lip+6.5)/6.5:0;
      s.y+=s.vy*dt-10*dt*dt;s.vy-=20*dt;
      if(s.y<=deck){
        if(s.vy< -1.8)effect(s,'land');
        s.y=deck;s.vy=0;
      }
    }
    while(s.next<r.items.length&&r.items[s.next].d<=s.d)cross(s,r.items[s.next++]);
    if(s.d>=r.end){
      s.d=r.end;s.done=true;s.speed=0;
      s.score+=Math.max(0,Math.round((r.end/r.base-s.t)*20));
      effect(s,'finish');
    }
  }
  function step(s,input,dt){
    s.events.length=0;
    const slice=clamp(dt,0,.1),n=Math.ceil(slice*120),held={x:input.x};
    for(let i=0;i<n;i++)advance(s,i?held:input,slice/n);
    return s.events;
  }
  function task(s){
    if(s.ready>0)return s.armed?'准备好啦，倒数结束就出发！':'左右推摇杆，准备出发！';
    if(!s.started)return '推一下摇杆，出发！';
    const r=s.road;
    if(s.d>=r.lip&&!s.flight)return '冲过终点线！';
    if(s.d>r.lip-15)return s.flight?'飞起来啦！':'对准跳台，准备起飞！';
    const p=r.items.find((p,i)=>i>=s.next&&p.type!=='star');
    if(p&&p.d-s.d<19.5){
      if(p.type==='log')return '有浮木！跳过去，或冲刺撞开';
      if(p.type==='boost')return '滑上彩虹，加速冲浪！';
      if(p.mark==='star')return '找有星星的圆环　★';
      if(p.mark)return '按 2、4、6 穿门　·　第 '+(p.index+1)+' 道';
      if(p.type==='gate')return '从彩虹圆环中间穿过去';
    }
    if(s.d<10)return '左右转弯，跟着金星滑';
    return '收集 '+r.needStars+' 颗星　·　穿过 '+r.needGates+' 道环';
  }
  return {names,route,create,step,record,rank,nextStar,progressData,center,slope,task};
})();

function riverArt(world,s,lobby=false){
  const T=THREE,R=riverCourse,r=s.road,level=r.level;
  const {sin,cos,PI}=Math,tau=2*PI;
  const [sky,lake,grass,leaf,distant]=[
    [0x9ce4ff,0x38c6db,0x9de569,0x50b376,0x65bbaa],
    [0xffd5bc,0x649cd9,0xffbf68,0xdf825e,0xa796b0],
    [0xb8beff,0x526ed2,0x91dcac,0x2b968a,0x7181c9]
  ][level];
  const cream=0xfffbe1,pink=0xff82a5,sun=0xffcc42,mint=0x50d8bc,blue=0x41adf7,purple=0x9853d6;
  const rainbow=[0xff5973,0xff9930,0xffe25b,0x4ad7a5,0x4eb3ff,0xb785fc];
  const fog=new T.Fog(sky,24,63);
  world.background=new T.Color(sky);world.fog=fog;
  const key=new T.DirectionalLight(0xfff2df,2.21);key.position.set(-6,11,5);
  world.add(key,new T.HemisphereLight(0xfffafa,0xc1e1fc,2.11));
  const material=new T.MeshLambertMaterial(),flat=new T.MeshBasicMaterial();
  const sphere=new T.SphereGeometry(1,10,7),bead=new T.SphereGeometry(1,7,5);
  const hoop=new T.TorusGeometry(1,.076,8,42),arc=new T.TorusGeometry(1,.078,7,25,PI);
  const stripe=new T.TorusGeometry(1,.084,8,7,PI/6);
  const tube=new T.CylinderGeometry(1,1,1,15),twig=new T.CylinderGeometry(1,1,1,7),box=new T.BoxGeometry();
  const scratch=new T.Object3D(),tint=new T.Color(),models=new Map();
  function group(parent,x=0,y=0,z=0){
    const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g;
  }
  // 一小段河岸合成一组实例，只提交相机前方可见的几组。
  function part(parent,geo,c,x,y,z,w,h=w,l=w,rx=0,ry=0,rz=0,lit=true){
    if(!models.has(parent))models.set(parent,new Map());
    const bucket=models.get(parent),id=geo.id*2+Number(lit);
    if(!bucket.has(id))bucket.set(id,{geo,mat:lit?material:flat,items:[]});
    scratch.position.set(x,y,z);scratch.rotation.set(rx,ry,rz,'YXZ');
    scratch.scale.set(w,h,l);scratch.updateMatrix();
    bucket.get(id).items.push([scratch.matrix.clone(),c]);
  }
  function bake(){
    for(const [parent,bucket] of models)for(const {geo,mat,items} of bucket.values()){
      const mesh=new T.InstancedMesh(geo,mat,items.length);
      items.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,tint.set(c));});
      parent.add(mesh);
    }
    models.clear();
  }
  function badge(heart){
    const path=new T.Shape();
    if(heart){
      path.moveTo(0,-.96);path.bezierCurveTo(-2,.55,-.55,1.47,0,.52);
      path.bezierCurveTo(.55,1.47,2,.55,0,-.96);
    }else for(let i=0;i<10;i++){
      const a=PI*i/5,k=i%2?.53:1;
      path[i?'lineTo':'moveTo'](sin(a)*k,cos(a)*k);
    }
    path.closePath();
    return new T.ExtrudeGeometry(path,{depth:.12,bevelThickness:.06,bevelSize:.055,bevelSegments:2,curveSegments:7});
  }
  const star=badge(false),heart=badge(true);
  function bloom(g,x,y,z,k){
    for(let i=0;i<8;i++){
      const a=i*PI/4;
      part(g,bead,i%2?0xff9abb:0xffc2d9,x+.41*k*sin(a),y+.22*k,z+.41*k*cos(a),.24*k,.55*k,.19*k,.83,a);
    }
    part(g,bead,sun,x,y+.42*k,z,.33*k,.27*k,.33*k);
  }
  function lotus(g,x,z,k,flower){
    part(g,tube,0x62be66,x,.026,z,.83*k,.089*k,k);
    if(flower)bloom(g,x,.09,z,.75*k);
  }
  function arch(g,x,y,z,size){
    rainbow.forEach((c,i)=>{
      const a=size*(1-i*.091);
      part(g,arc,c,x,y,z,a,a,size*.88);
    });
  }
  function cloud(g,x,y,z,w){
    for(const [u,v,a] of [[-.69,0,.59],[-.24,.21,.79],[.36,.15,.73],[.81,-.03,.46]])
      part(g,sphere,0xfffaff,x+w*u,y+w*v,z,a*w,a*w*.74,a*w*.87);
  }
  function tree(g,x,y,z,w,i){
    part(g,twig,0x9a6144,x,y+1.03*w,z,.24*w,2.1*w,.24*w);
    for(const [u,v,a] of [[-.46,2.05,.92],[.5,2.2,.86],[.08,2.77,1.04]])
      part(g,sphere,i%5===0?(u>0?0xffb2bf:0xff90a7):u>0?grass:leaf,x+u*w,y+v*w,z,a*w,(a+.22)*w,a*w);
  }
  function reeds(g,x,z,n){
    for(let i=0;i<6;i++){
      const a=1.9*i,h=.39+((n+i*17)%7)*.075;
      part(g,bead,i%2?0x6cbd52:0xa8d657,x+.38*sin(a),.34,z+.66*cos(a),.101,h,.125,.46,a);
      if(i%2)continue;
      part(g,twig,0x75a858,x+.33*sin(a),h,z+.31*cos(a),.042,h*2,.042);
      part(g,bead,level===1?sun:0xc16d3d,x+.33*sin(a),h*2,z+.31*cos(a),.113,.32,.113);
    }
  }
  const water=new T.Mesh(new T.PlaneGeometry(90,r.end+175),new T.MeshBasicMaterial({color:lake}));
  water.rotation.x=-PI/2;water.position.z=-r.end/2;world.add(water);
  const banks=[];
  for(let start=-16;start<(lobby?46:r.end+59);start+=32){
    const g=group(world);
    banks.push({g,start});
    for(let i=0;i<8;i++){
      const d=start+i*4,j=4+d/4,x=R.center(d);
      for(const sign of [-1,1]){
        const width=6.71+.34*sin(.7*j+sign);
        part(g,sphere,0xffdf9d,x+sign*(width+3.62),-.21,-d,3.91,.81,4.1);
        part(g,sphere,grass,x+sign*(width+3.94),.14,-d,3.96,.91,4.2);
        part(g,sphere,leaf,x+sign*(width+5),.47,-d,2.92,1.62+.55*cos(j),3.1);
        if((j+sign)%2===0){
          tree(g,x+sign*(width+2.4),.8,-d,.87+.49*(j%3),j+(sign===1?3:1));
          part(g,sphere,distant,x+sign*20,0,-d,8.12,6+(j%4)*1.34,8.18);
        }
        if((j+sign)%3===0)reeds(g,x+sign*(width-.43),-d,j);
        if((j+sign)%3===1)lotus(g,x+sign*5.97,-d,.75,j%4!==0);
        if((j+sign)%4===1){
          for(let k=0;k<3;k++)part(g,sphere,k===1?0xa4acaa:0xc4cbc3,
            x+sign*(width+.33),.19,-d+k*.65,.73,.5+k*.15,.64);
        }
      }
      for(let k=0;k<6;k++){
        const u=((j*47+k*53)%137)/11-6.2;
        part(g,bead,k%2?0xa8eff7:0x86d7f1,x+u,.014,-d-(k*.81)%4,.19+.09*(j%3),.014,.047,0,0,0,false);
      }
      if(i===4||i===0)cloud(g,x+(j%8?11:-12),8.42+.66*(j%3),-d,3.56);
      if(i===4){
        part(g,sphere,distant,x+24,0,-d,11,10,12);
        part(g,sphere,distant,x-25,0,-d,11,11,12);
      }
    }
  }
  const symbols={a:[0,.79],b:[.43,.41,1],c:[.43,-.41,1],d:[0,-.79],e:[-.43,-.41,1],f:[-.43,.41,1],g:[0,0]};
  function ring(g,x,mark){
    const y=1.83,size=2.21;
    if(!mark){
      for(let i=0;i<6;i++){
        const a=PI*i/6;
        part(g,stripe,rainbow[i],x,y,0,size,size,size,0,0,a);
      }
    }
    part(g,hoop,mark?0xff953a:0xfad555,x,y,0,size,size,size);
    part(g,hoop,cream,x,y,0,size-.158,size-.158,.45);
    for(let j=0;j<16;j++){
      const a=tau*j/16;
      part(g,bead,rainbow[(j+2)%6],x+size*cos(a),y+size*sin(a),.011,.186);
    }
    for(const side of [-1,1]){
      const u=x+side*1.75;
      part(g,sphere,pink,u,.16,0,.54,.28,.46);
      part(g,tube,cream,u,.23,0,.48,.098,.46);
    }
    if(!mark)return;
    if(mark==='star'||mark==='heart'){
      const shape=mark==='star'?star:heart;
      part(g,shape,0x854673,x,y+.53,0,1.15);
      part(g,shape,mark==='star'?sun:0xff6174,x,y+.53,.16,1.01);
    }else{
      part(g,sphere,0xfff6cf,x,y+.54,0,1.17,1.21,.18);
      const segments={'2':'abdeg','4':'fgbc','6':'afgedc','8':'abcdefg'}[mark];
      for(const k of segments){
        const [u,v,tall]=symbols[k];
        part(g,box,0x773771,x+u,y+.53+v,.18,tall?.22:1,.12+(tall?.73:.1),.126);
      }
    }
  }
  const details=[];
  if(lobby){
    const g=group(world,0,0,-5.2);
    arch(g,0,.22,0,5.84);
    for(const side of [-1,1]){
      lotus(g,side*2.57,6.46,.9,true);
      lotus(g,side*4,4,.57,false);
      part(g,star,sun,side*2.42,1.28,4.62,.52);
      cloud(g,side*5,.68,0,.98);
    }
  }else for(const p of r.items){
    const g=group(world,R.center(p.d)+p.x,0,-p.d);
    details.push({g,p});
    if(p.type==='star'){
      g.position.y=p.y||.93;
      part(g,star,0xee791c,0,0,0,.55);
      part(g,star,0xffd631,0,.026,.072,.476);
      part(g,bead,cream,-.124,.181,.165,.048,.093,.04);
    }else if(p.type==='gate'){
      g.position.x=R.center(p.d);
      ring(g,p.x,p.mark);
      if(p.other)ring(g,-p.x,p.other);
    }else if(p.type==='log'){
      const w=p.width;
      part(g,tube,0x995332,0,.315,0,.45,w,.45,0,0,PI/2);
      for(const sign of [-1,1]){
        part(g,tube,0xffc47a,sign*w*.5,.315,0,.395,.045,.395,0,0,PI/2);
        for(let i=0;i<2;i++)part(g,tube,i?cream:0xf16458,sign*(w*.5-.39-i*.25),.315,0,.462,.254,.462,0,0,PI/2);
        part(g,twig,0x814530,sign*.87,.73,0,.143,.64,.143,0,0,.48*sign);
        part(g,bead,0x7cc142,sign*.62,1.04,.04,.259,.134,.145,0,0,.57*sign);
      }
      for(let j=0;j<4;j++)part(g,bead,0xc78648,.32*(j-1.5),.33+.09*j,.411,.61,.045,.052);
    }else if(p.type==='boost'){
      for(let j=0;j<6;j++)part(g,box,rainbow[j],(j-2.5)*.632,.058,0,.652,.088,3.26);
      for(const side of [-1,1])for(let j=0;j<2;j++)
        part(g,box,cream,side*.476,.151,j*1.22-.655,1.34,.094,.31,0,-side*.63);
    }else if(p.type==='lift'){
      const slope=.246;
      part(g,box,0xc37e4a,0,-.11,3.2,12.7,1.64,6.66,slope);
      for(let j=0;j<12;j++)part(g,box,rainbow[j%6],(j-5.5)*1.05,.787,3.23,1.08,.143,6.68,slope);
      for(const side of [-1,1])for(let j=0;j<3;j++)
        part(g,box,cream,side*.785,1.54-.48*j,.96+1.91*j,2.14,.1,.48,slope,-side*.6);
      for(const side of [-1,1]){
        part(g,tube,cream,side*5.95,1.62,0,.138,3.3,.138);
        part(g,star,sun,side*5.95,3.62,0,.64);
      }
    }
  }
  const goal=group(world,R.center(r.end),0,-r.end-2.96);
  if(!lobby){
    arch(goal,0,.08,0,5.83);
    for(let j=0;j<20;j++)for(let k=0;k<2;k++)
      part(goal,box,(j+k)%2?cream:0x59447d,(j-9.5)*.55,.041,3.43+k*.55,.55,.045,.55);
    for(const side of [-1,1]){
      cloud(goal,side*5.2,.46,0,.92);
      part(goal,star,sun,side*3.2,1.88,.21,.58);
    }
  }
  // 大荷叶有浅碗状叶面、波浪叶缘、开口、叶脉和几颗滚圆的露珠。
  const raft=group(world),positions=[],colors=[],faces=[];
  const edge=(a,k)=>.052+k*k*(.231+.042*cos(7*a)+.144*Math.max(0,-cos(a)));
  for(let j=0;j<4;j++){
    const k=[.01,.56,.94,1][j];
    for(let i=0;i<=48;i++){
      const a=.116+i*(tau-.232)/48,w=k*(1+.037*cos(a*7));
      positions.push(w*sin(a)*1.31,edge(a,k),w*cos(a)*1.51);
      tint.set([0xbbec5a,0x87d84f,0x37b96a,0xb0eb68][j]);
      colors.push(tint.r,tint.g,tint.b);
      const n=j*49+i;
      if(i<48&&j<3)faces.push(n,n+49,n+1,n+1,n+49,n+50);
    }
  }
  const leafGeo=new T.BufferGeometry();
  leafGeo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  leafGeo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  leafGeo.setIndex(faces);leafGeo.computeVertexNormals();
  raft.add(new T.Mesh(leafGeo,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})));
  function line(a,b){
    const diff=b.clone().sub(a),mid=b.clone().add(a).multiplyScalar(.5);
    const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),diff.clone().normalize());
    const e=new T.Euler().setFromQuaternion(q,'YXZ');
    part(raft,twig,0xc6ef63,mid.x,mid.y,mid.z,.021,diff.length(),.021,e.x,e.y,e.z);
  }
  for(let i=0;i<9;i++){
    const a=(i+.5)*tau/9;
    const pt=k=>new T.Vector3(sin(a)*1.31*k,edge(a,k)+.014,cos(a)*1.51*k);
    line(pt(.16),pt(.55));line(pt(.55),pt(.932));
  }
  bloom(raft,-.919,.216,.433,.455);
  for(const [x,z,k] of [[.79,.54,.118],[.69,.69,.07],[-.82,-.42,.086]]){
    part(raft,sphere,0xa4f6ff,x,.253,z,k,k*.87,k);
    part(raft,bead,cream,x-.024,.253+k*.71,z+.02,k*.32);
  }
  part(raft,sphere,0x5aaa48,0,.065,.05,.56,.031,.63);
  const shadow=group(world);
  part(shadow,sphere,0x297ea5,0,0,0,1.14,.01,1.22,0,0,0,false);
  const ripples=[];
  for(let i=0;i<4;i++){
    const g=group(world);
    part(g,hoop,0xbffaff,0,0,0,1,1,.085,PI/2,0,0,false);
    ripples.push(g);
  }
  const spray=new T.InstancedMesh(bead,flat,60);
  spray.instanceMatrix.setUsage(T.DynamicDrawUsage);
  spray.frustumCulled=false;world.add(spray);
  const shine=[cream,0xbef9ff,0x87e9ff];
  for(let i=0;i<60;i++)spray.setColorAt(i,tint.set(shine[i%3]));
  function beadAt(i,x,y,z,size){
    scratch.position.set(x,y,z);scratch.rotation.set(0,0,0);
    scratch.scale.set(size,size*1.16,size);scratch.updateMatrix();
    spray.setMatrixAt(i,scratch.matrix);
  }
  const kitten=makeKitten3D(progress.style,progress.hat,globalThis.equippedOutfit?.()||'');
  kitten.root.position.set(.03,.116,0);raft.add(kitten.root);
  bake();
  let splashAt=-2,splashX=0,splashZ=0,joy=0,turn=0;
  function feedback(e,t){
    if(['jump','rainbow','rush','bump','land','splash','break','launch'].includes(e.type)){
      splashAt=t;splashX=R.center(s.d)+s.x;splashZ=-s.d;
    }
    if(['clear','break','gate','launch','finish'].includes(e.type))joy=.61;
  }
  function update(now,dt,camera,reduced,finish){
    const time=reduced?0:now,moving=!lobby&&s.started&&!s.done;
    const fast=!!(s.boost||s.rush),d=s.d,z=-d,x=R.center(d)+s.x;
    joy=Math.max(0,joy-dt);
    for(const {g,start} of banks)g.visible=start<d+62&&start+32>d-11;
    for(const {g,p} of details){
      const ahead=p.d-d;
      g.visible=!p.taken&&ahead>(p.type==='gate'||p.type==='star'?-.12:-6)&&ahead<52;
      if(!g.visible)continue;
      if(p.type==='star'){
        g.rotation.y=.57*sin(time*3.8+p.d);
        g.position.y=(p.y||.93)+.131*sin(time*4+p.d);
      }else if(p.type==='log'){
        const gone=p.broken?Math.min(1,(s.t-p.broken)*3.7):0;
        g.rotation.x=.065*sin(time*2.3+p.x)+gone*2;
        g.position.y=.06*sin(time*3.2+p.d)-gone*1.26;
      }
    }
    const sway=(reduced?0:.045*sin(time*4.12))+(s.flash&&!reduced?.17*sin(s.flash*27):0);
    raft.position.set(x,s.y+.043+sway*.39,z);
    turn+=(s.vx*.034-turn)*(1-Math.exp(-dt*11));
    const angle=lobby?.09:Math.atan(R.slope(d));
    const onRamp=d>=r.lip-6.5&&d<r.lip;
    raft.rotation.set((s.flight?s.vy*.024:onRamp?.246:s.y>0?s.vy*.016:fast?.086:0)+sway*.4,
      -angle-turn*.79,sway-turn*(reduced?.19:.64),'YXZ');
    kitten.root.rotation.y=lobby?.12:PI*(1-finish);
    kitten.update(time,0,0,false,Math.min(1,joy*2),s.done?{action:'wave',age:finish*1.3}:{action:'sit',age:1.2});
    shadow.position.set(x,.023,z);shadow.scale.setScalar(1-.064*s.y);
    shadow.visible=s.d<r.lip-6.5||s.d>r.lip+3;
    for(let i=0;i<ripples.length;i++){
      const g=ripples[i],a=(time*(moving?1.32:.42)+i*.25)%1;
      g.visible=s.y<.3&&!reduced;
      g.position.set(x-turn*a*1.65,.034,z+a*(moving?4.12:0));
      g.scale.set(1+a*1.28,1,(moving?.48:1)+a*.53);
    }
    let count=0;
    if(!reduced&&moving&&s.y<.31)for(let i=0;i<32;i++){
      const a=(time*2.26+(i*13%32)/32)%1,side=i%2?1:-1;
      const u=side*(.84+a*(1.26+.41*sin(i*7.38)))-a*turn*1.1;
      const h=(1-a)*a*(fast?3.78:1.96)*(.82+.35*cos(i));
      beadAt(count++,x+u,.061+h,z+.37+a*s.speed*.31,(1-a)*(.069+.049*(i%3)));
    }
    const phase=(now-splashAt)*1.65;
    if(!reduced&&phase<1)for(let i=0;i<28;i++){
      const a=tau*i/28,rad=1.16+phase*(2.42+sin(i*7)*.36);
      beadAt(count++,splashX+rad*cos(a),phase*(1-phase)*(5.3+cos(i*3)*2.5),
        splashZ+rad*sin(a)-phase*3.5,.156*(1-phase)+.037);
    }
    spray.count=count;spray.instanceMatrix.needsUpdate=true;
    if(lobby){
      camera.position.set(0,3.03,7.2);camera.lookAt(0,.72,0);
      kitten.root.scale.setScalar(1.19);
    }else{
      const cx=R.center(d)+s.x*.64,k=R.slope(d);
      const rise=s.y*(s.flight?.74:.45),launch=Math.max(0,Math.min(1,(d-r.lip+9)/8))*Math.max(0,Math.min(1,(r.lip+18-d)/8));
      camera.position.set(cx-k*6.5,4.84+rise-finish*1.52,z+7.05);
      camera.lookAt(cx+k*3,1.17+rise+.75*launch-.96*finish,z-2.83+finish*2.56);
    }
    camera.updateMatrixWorld();
  }
  return {update,feedback};
}

function openRiver(level=-1){
  if(typeof THREE==='undefined')return false;
  const T=THREE,R=riverCourse,book=R.progressData(progress);
  if(!Number.isInteger(level)||level<0||level>2||level>0&&!book.best[level-1])level=-1;
  const lobby=level<0,skills={};
  for(const key of ['dash','glide','nose'])skills[key]=!!globalThis.catPower?.(key);
  const s=R.create(lobby?0:level,skills),world=new T.Scene();
  let renderer,release,frame,closed=false,mounted=false;
  function close(){
    if(closed)return;
    closed=true;cancelAnimationFrame(frame);release?.();
    if(renderer)clearStage(world,renderer);
    if(globalThis.finishIsland===close){globalThis.finishIsland=null;globalThis.riverAction=null;}
  }
  try{
    renderer=gameRenderer();
    const camera=new T.PerspectiveCamera(lobby?42:46,1.6,.1,92);
    const art=riverArt(world,s,lobby);
    const medal=n=>'<span class="river-medals" aria-label="'+n+' 星">'+[1,2,3].map(i=>
      '<i class="'+(i<=n?'lit':'')+'">★</i>').join('')+'</span>';
    const seconds=ms=>(ms/1000).toFixed(1)+' 秒';
    function map(){
      return back('home','返回小岛')+`
        <header class="river-sign"><h1>滑叶水道</h1><p>坐上大荷叶，乘风破浪</p></header>
        <div class="river-routes">${R.names.map((title,i)=>{
          const lock=i>0&&!book.best[i-1],high=book.records[i];
          const hint=lock?'上一关通过后开启':high?'最高 '+high+' 分 · '+seconds(book.times[i]):['彩虹圆环','星星双门','数字连跳'][i];
          return button('river-level-'+i,`<em>${lock?icon('lock'):i+1}</em>
            <b>${title}</b><small>${hint}</small>${medal(book.best[i])}`,
            'river-route',lock?'disabled':'');
        }).join('')}</div>`;
    }
    function hud(){
      return back('river-pick','返回选路')+button('river-pause','暂停','white river-pause')+`
        <div class="river-hud">
          <b>${R.names[level]}</b>
          <span id="river-count"></span><span id="river-gates"></span>
          <strong id="river-score">0 分</strong>
          <div class="river-line"><i></i></div>
        </div>
        <div class="river-controls">
          <div id="stick" role="group" aria-label="左右转弯"><i></i></div>
          <button id="hop" aria-label="跳跃，键盘空格键">跳跃</button>
          <button id="dash" aria-label="水花冲刺，键盘 Shift">冲刺</button>
          <div id="river-text" role="status"></div>
          <div id="river-ready"></div>
          <div id="river-feedback"></div>
        </div>
        <div class="river-stop" hidden>
          <h2>歇一会儿</h2><p>收集 ${s.road.needStars} 颗金星，穿过 ${s.road.needGates} 道圆环</p>
          <p>${['左右转弯，跳跃或冲刺越过浮木','双门要选带星星的圆环','双门要按 2、4、6 的顺序穿过'][level]}</p>
          <div>${button('river-replay','重新出发')}${button('river-resume','继续滑行','go')}</div>
        </div>
        <div class="river-result" hidden></div>`;
    }
    swap('river',lobby?map():hud());mounted=true;
    globalThis.finishIsland=close;
    scene.dataset.riverView=lobby?'lobby':'run';
    scene.prepend(renderer.domElement);
    let last=0,now=0,paused=false,arrived=-1,message='',until=0;
    const input={x:0,z:0},$line=scene.querySelector('.river-line i');
    const score=$('river-score'),stars=$('river-count'),gates=$('river-gates'),status=$('river-text');
    const feedback=$('river-feedback'),ready=$('river-ready'),hop=$('hop'),dash=$('dash');
    function controls(){
      Object.assign(input,{left:false,right:false,x:0,z:0,hop:false,dash:false});
      release=bindIslandControls(input,()=>{input.hop=true;},()=>{input.dash=true;});
    }
    function pause(value){
      if(lobby||s.done||paused===value)return;
      paused=value;scene.dataset.riverView=value?'paused':'run';
      scene.querySelector('.river-stop').hidden=!value;
      if(value){release?.();release=null;}
      else controls();
    }
    globalThis.riverAction=action=>{
      if(action==='escape'&&lobby)return false;
      if(action==='escape'||action==='river-pick'){openRiver();return true;}
      if(action==='river-replay'&&!lobby){openRiver(level);return true;}
      if(action==='river-pause'||action==='river-resume'){pause(action==='river-pause');return true;}
      if(/^river-level-[012]$/.test(action)){
        const i=Number(action.slice(-1));
        if(!i||book.best[i-1])openRiver(i);
        return true;
      }
      return false;
    };
    if(!lobby)controls();
    guide(lobby?'riverPick':'river'+level);
    function finish(){
      const record=R.record(s,book);
      if(!record)return;
      release?.();release=null;arrived=now;
      const {stars,first,paws}=record;
      globalThis.petEvent?.('river',{level,stars,first});
      save();sound.play('win');talk('riverWin');
      scene.dataset.riverView='finish';
      const result=scene.querySelector('.river-result');
      const next=level<2?button('river-level-'+(level+1),'下一关','go'):button('river-pick','选水道','go');
      const title=stars===3?'乘风破浪':stars===2?'水花高手':'顺利抵达';
      const prize=paws?'爪印 +'+paws:'最佳 '+book.best[level]+' 星',goal=R.nextStar(s);
      result.innerHTML=`<h2>${title} ${medal(stars)}</h2>
        <p><b>${s.score} 分</b> · ${seconds(Math.round(s.t*1000))} · ${prize}</p>
        <small>金星 ${s.stars}/${s.road.stars.length}　圆环 ${s.gates}/${s.road.gates.length}　${record.record?'新纪录！':'最高 '+book.records[level]+' 分'}</small>
        ${goal?'<aside>下一颗星 · '+goal+'</aside>':''}
        <div>${button('river-replay','再滑一次')}${next}</div>`;
      result.hidden=false;burst(600,269,36,188);
    }
    function say(text,seconds=.83){message=text;until=now+seconds;}
    function react(e){
      art.feedback(e,now);
      switch(e.type){
        case 'go':sound.play('travel');say('出发！');break;
        case 'star':
          sound.play('drop',1+s.streak%6);
          if(s.streak%10===0)say('连续收集 '+s.streak+' 次！');
          break;
        case 'gate':
          sound.play('bloom');say(e.item.mark?'选对啦！':'漂亮穿环！');
          burst(600+s.x*35,431,13,76);break;
        case 'other':sound.play('hint');say(e.item.mark==='star'?'记住星星门':'刚才要穿 '+e.item.mark+' 号门',1.33);break;
        case 'jump':sound.play('hop');break;
        case 'rainbow':sound.play('rush');say('彩虹加速！');break;
        case 'rush':sound.play('rush');say('水花冲刺！');break;
        case 'bump':sound.play('hint');talk('riverBump');say('浮木减速，很快恢复！',1.2);break;
        case 'clear':case 'break':sound.play('drop',5);say(e.type==='clear'?'跳过去啦！':'撞开浮木！');break;
        case 'launch':sound.play('wake');say('大跳台，起飞！',1.24);break;
        case 'splash':sound.play('bloom');break;
        case 'finish':finish();break;
      }
    }
    function write(node,value){if(node.textContent!==value)node.textContent=value;}
    function run(dt){
      const x=input.x+Number(!!input.right)-Number(!!input.left);
      const z=input.z+Number(!!input.down)-Number(!!input.up);
      for(const e of R.step(s,{x,z,hop:input.hop,dash:input.dash},dt))react(e);
      input.hop=input.dash=false;
      write(score,s.score+' 分');
      write(stars,'★ '+s.stars+'/'+s.road.stars.length);
      write(gates,'◎ '+s.gates+'/'+s.road.gates.length);
      write(ready,s.ready?'准备 '+Math.ceil(s.ready):'');
      write(hop,s.double&&s.y>0?'再跳':'跳跃');
      write(status,R.task(s));
      status.classList.toggle('waiting',!s.started&&!s.ready);
      write(feedback,now<until?message:'');
      $line.style.transform='scaleX('+s.d/s.road.end+')';
      dash.classList.toggle('tired',s.cool>0);
      write(dash,s.cool?Math.ceil(s.cool*10)/10+'s':'冲刺');
    }
    function draw(stamp){
      if(closed)return;
      const dt=last?Math.min(.1,(stamp-last)*.001):.016;last=stamp;
      if(!paused&&!document.hidden&&sheet.hidden&&(typeof systemActive==='undefined'||systemActive)){
        now+=dt;
        if(!lobby&&!s.done)run(dt);
        art.update(now,dt,camera,reduce,s.done?Math.min(1,(now-arrived)*1.5):0);
        renderer.render(world,camera);
      }
      frame=requestAnimationFrame(draw);
    }
    draw(performance.now());return true;
  }catch(error){
    close();console.warn('River unavailable',error.message);
    if(mounted)act('home');
    return false;
  }
}
