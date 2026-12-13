// 云朵乐园。路线使用地面坐标，向前跑时 z 递减。模型、落地判定和影子共用同一组台面。
const cloudCourse = (() => {
  const names=['棉花糖坡','风车汽水湾','流星糖工厂'];
  const patterns=[['3'],['star','heart'],['2','4','6']];
  const titles={star:'星星',heart:'爱心'};
  const gravity=23, speed=6.75, jump=9.55;
  const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
  function route(level){
    const pads=[],gates=[];
    function put(x,d,y,r,type='plain',extra={}){
      const p={i:pads.length,x,z:-d,y,r,type,...extra};
      pads.push(p);
      return p;
    }
    function fork(d,y,left,right){
      const gate=gates.length, answer=patterns[level][gate];
      const pair=[left,right].map((mark,i)=>put(i?2.2:-2.2,d,y,1.76,'choice',{gate,mark}));
      gates.push({z:-d,y,answer,pair,correct:pair.find(p=>p.mark===answer)});
    }
    put(0,0,0,2.48,'start');
    if(level===0){
      put(0,5.04,.18,1.94,'plain',{bell:0});
      put(-.35,9.73,.46,1.91);
      fork(14.13,.55,'2','3');
      put(0,18.86,.66,2.24,'flag');
      put(-4.56,20.06,.83,1.63,'bonus',{bell:1});
      put(.78,23.76,.85,1.84,'spring');
      put(1.72,30.58,1.67,2.19,'spin',{bell:2});
      put(.15,35.96,1.62,2.69,'goal');
    }else if(level===1){
      put(-.24,5.09,.24,1.89,'slide',{bell:0});
      fork(9.66,.46,'star','heart');
      put(.13,14.43,.72,2.19,'flag');
      put(-1.16,19.19,.83,1.78,'spring');
      put(-.71,26.1,1.63,2.05,'tilt');
      put(4.03,26.56,1.89,1.51,'bonus',{bell:1});
      put(.23,31.01,1.67,1.84,'slide');
      fork(35.46,1.72,'star','heart');
      put(.4,40.29,1.64,2.14,'flag');
      put(-1.6,44.84,1.78,1.78,'spin',{bell:2});
      put(-.2,50.07,1.81,2.7,'goal');
    }else{
      put(-1.28,5.01,.24,1.88,'tilt');
      fork(9.48,.45,'4','2');
      put(.75,14.18,.64,1.99,'spin',{bell:0});
      put(.04,18.87,.74,1.75,'spring');
      put(1.44,25.97,1.49,2.18,'flag');
      put(-.63,30.67,1.59,1.74,'slide');
      fork(35.18,1.52,'4','8');
      put(-.74,40.01,1.48,2.2,'flag');
      put(-5.2,41.46,1.81,1.51,'bonus',{bell:1});
      put(1.22,44.68,1.58,1.74,'tilt');
      put(.32,49.2,1.71,1.7,'slide',{bell:2});
      fork(53.72,1.92,'8','6');
      put(.38,58.54,2.20,2.22,'flag');
      put(1.58,63.36,2.31,1.78,'spin');
      put(.31,68.45,2.42,2.71,'goal');
    }
    return {level,pads,gates,goal:pads[pads.length-1]};
  }

  function pose(p,t,reduced){
    const k=reduced?.64:1, phase=t*k;
    let x=p.x,roll=0,turn=0;
    if(p.type==='slide')x+=1.38*Math.sin(phase*1.35+p.i);
    if(p.type==='tilt')roll=(reduced?.045:.136)*Math.sin(phase*1.57);
    if(p.type==='spin')turn=phase*(.83+p.i%2*.22);
    return {x,z:p.z,y:p.y,roll,turn};
  }
  const height=(p,x)=>p.y+Math.tan(p.roll)*(x-p.x);
  const bellCount=s=>(s.bells&1)+((s.bells>>1)&1)+((s.bells>>2)&1);
  const rating=s=>Math.max(1,bellCount(s));
  function progressData(data){
    const saved=data.clouds||{};
    data.clouds={
      best:names.map((_,i)=>[1,2,3].includes(saved.best?.[i])?saved.best[i]:0),
      checkpoint:names.map((_,i)=>saved.checkpoint?.[i]||null)
    };
    return data.clouds;
  }
  function checkpoint(s){
    return {at:s.checkpoint,gate:s.gate,bells:s.bells,falls:s.falls};
  }
  function create(level,saved=null,glide=false,reduced=false){
    const road=route(level);
    const base=road.pads[saved?.at];
    const valid=base?.type==='flag' && Number.isInteger(saved.gate) &&
      saved.gate>=road.gates.filter(g=>g.z>base.z).length && saved.gate<=road.gates.length;
    const state={road,glide,reduced,t:0,checkpoint:valid?base.i:0,gate:valid?saved.gate:0,
      bells:valid?(saved.bells&7):0,falls:valid&&Number.isSafeInteger(saved.falls)?Math.max(0,saved.falls):0,
      done:false,rescue:0,events:[],poses:road.pads.map(p=>pose(p,0,reduced))};
    restore(state);
    return state;
  }
  function restore(s){
    const p=s.road.pads[s.checkpoint];
    Object.assign(s,{x:p.x,y:p.y,z:p.z,vx:0,vy:0,vz:0,dirX:0,dirZ:-1,
      ground:p.i,base:p.y,buffer:0,coyote:.14,double:s.glide,sprint:0,cool:0,
      launched:0,rescue:0,departed:-1,block:false});
  }
  function emit(s,type,pad){s.events.push({type,pad});}
  function land(s,p,h){
    s.ground=p.i;s.y=s.base=h;s.vy=0;s.coyote=.14;s.launched=0;s.double=s.glide;s.departed=-1;
    emit(s,'land',p);
    if(p.type==='spring'){
      const next=s.road.pads[p.i+1],v=13.65;
      const flight=(v+Math.sqrt(v*v-2*gravity*(next.y-h)))/gravity;
      s.launched=flight*.8;s.buffer=s.coyote=s.sprint=0;s.ground=-1;
      s.vx=(next.x-s.x)/flight;s.vz=(next.z-s.z)/flight;s.vy=v;
      emit(s,'spring',p);
    }
    if(p.type==='choice'&&s.gate===p.gate){
      if(p.mark===s.road.gates[s.gate].answer){s.gate++;s.block=false;emit(s,'unlock',p);}
      else emit(s,'try',p);
    }
    if(p.type==='flag'&&p.i>s.checkpoint){s.checkpoint=p.i;emit(s,'flag',p);}
    if(p.type==='goal'&&s.gate===s.road.gates.length&&!s.done){
      s.done=true;s.vx=s.vz=0;emit(s,'finish',p);
    }
  }
  function advance(s,input,dt){
    if(s.done)return;
    s.t+=dt;
    const previous=s.poses;
    s.poses=s.road.pads.map(p=>pose(p,s.t,s.reduced));
    if(s.rescue>0){
      s.rescue-=dt;
      if(s.rescue<=0){restore(s);emit(s,'return');}
      return;
    }
    if(s.ground>=0){
      // 随台面平移、旋转。玩家松开摇杆时仍然站稳。
      const p=previous[s.ground],q=s.poses[s.ground],a=q.turn-p.turn;
      const x=s.x-p.x,z=s.z-p.z;
      s.x=q.x+x*Math.cos(a)+z*Math.sin(a);
      s.z=q.z+z*Math.cos(a)-x*Math.sin(a);
      s.y=s.base=height(q,s.x);
    }
    s.cool=Math.max(0,s.cool-dt);
    s.sprint=Math.max(0,s.sprint-dt);
    s.launched=Math.max(0,s.launched-dt);
    const dx=input.x||0,dz=input.z||0,mag=Math.hypot(dx,dz);
    if(mag>.11){
      s.dirX=dx/mag;s.dirZ=dz/mag;
      if(s.dirZ>.2)s.block=false;
    }
    if(input.dash&&!s.cool&&!s.launched){
      s.sprint=.19;s.cool=.86;emit(s,'dash');
    }
    if(input.hop)s.buffer=.175;
    const normal=s.ground>=0||s.coyote>0;
    if(s.buffer>0&&!s.launched&&(normal||s.double)){
      if(!normal)s.double=false;
      s.vy=normal?jump:jump*.9;
      s.ground=-1;s.coyote=s.buffer=0;s.departed=-1;
      emit(s,normal?'jump':'double');
    }
    s.buffer=Math.max(0,s.buffer-dt);
    if(s.ground<0)s.coyote=Math.max(0,s.coyote-dt);
    if(!s.launched){
      const target=s.sprint?10.4:mag>.11?speed*Math.min(1,mag):0;
      const dvx=s.dirX*target-s.vx,dvz=s.dirZ*target-s.vz;
      const force=s.sprint?85:s.ground<0?30:52;
      const k=Math.min(1,force*dt/(Math.hypot(dvx,dvz)||1));
      s.vx+=dvx*k;s.vz+=dvz*k;
    }
    s.x+=s.vx*dt;s.z+=s.vz*dt;
    const gate=s.road.gates[s.gate];
    if(gate&&s.z<gate.z-1.35){
      s.z=gate.z-1.35;s.vz=Math.max(0,s.vz);
      if(!s.block)emit(s,'locked');
      s.block=true;
    }
    if(s.ground>=0){
      const p=s.poses[s.ground];
      if(Math.hypot(s.x-p.x,s.z-p.z)>s.road.pads[s.ground].r+.13){
        s.departed=s.ground;s.ground=-1;s.coyote=.145;
      }else s.y=s.base=height(p,s.x);
    }
    if(s.ground<0){
      const y=s.y;
      s.y+=s.vy*dt-gravity*dt*dt*.5;
      s.vy-=gravity*dt;
      if(s.vy<=0)for(const p of s.road.pads){
        if(p.i===s.departed)continue;
        const q=s.poses[p.i],dist=Math.hypot(s.x-q.x,s.z-q.z);
        if(dist>p.r+.27)continue;
        const h=height(q,s.x);
        if(y>=h-.015&&s.y<=h){
          if(dist>p.r+.045){
            s.x=q.x+(s.x-q.x)*(p.r+.045)/dist;
            s.z=q.z+(s.z-q.z)*(p.r+.045)/dist;
          }
          land(s,p,height(q,s.x));break;
        }
      }
      if(s.y<=-2.95){
        s.y=-2.95;s.falls++;s.rescue=.62;emit(s,'splash');
      }
    }
    for(const p of s.road.pads){
      if(p.bell===undefined||(s.bells&(1<<p.bell)))continue;
      const q=s.poses[p.i];
      if(Math.hypot(q.x-s.x,q.z-s.z)<1.29&&s.y>=p.y-.21&&s.y<p.y+1.68){
        s.bells|=1<<p.bell;emit(s,'bell',p);
      }
    }
  }
  function step(s,input,seconds){
    s.events.length=0;
    // 每步最多 1/120 秒，不因帧率波动穿过小平台。单次按键只在首个子步处理。
    const dt=clamp(seconds,0,.1), n=Math.ceil(dt*120);
    const held={x:input.x,z:input.z};
    for(let i=0;i<n;i++)advance(s,i?held:input,dt/n);
    return s.events;
  }
  function task(s){
    const g=s.road.gates[s.gate];
    if(g&&s.z-g.z<10){
      if(s.road.level===0)return '跳到有 3 颗糖的云朵上';
      if(s.road.level===1)return '先星星，后爱心 · 现在找'+titles[g.answer];
      return '2　4　6　·　这次踩 '+g.answer;
    }
    const next=s.road.pads.find(p=>p.z<s.z-1.3&&p.type!=='bonus');
    if(s.launched)return '弹起来啦！落地后再出发';
    if(next?.type==='spring')return '跳上粉色蹦床，自动弹到对岸';
    if(next?.type==='slide')return '看准时机，跳上移动的云';
    if(next?.type==='goal')return '跳进彩虹门，敲响大铃铛';
    if(!s.checkpoint&&s.z>-4)return '推摇杆往前跑，靠近边缘再跳';
    if(!(s.bells&2)&&s.road.pads.some(p=>p.type==='bonus'&&Math.abs(s.z-p.z)<4.1))
      return '旁边还有一枚星铃，试试跳过去';
    return '跟着箭头跳，落脚时看小猫的影子';
  }
  return {names,route,pose,height,create,step,task,checkpoint,progressData,bellCount,rating};
})();

// 重复的糖粒、云团和栏杆按材质和形状合批。每个移动平台保留自己的局部坐标系。
function cloudArt(world,road,menu=false){
  const T=THREE, {sin,cos,PI}=Math, tau=2*PI;
  const level=road.level, dusk=level===2, cream=0xfff7dc, coral=0xff6883, sun=0xffc035;
  const blue=0x48a7f3, aqua=0x34d5c3, violet=0xa573ef, plum=0x774291;
  const paint=[coral,sun,aqua,blue,violet], mint=0x72e7cb;
  const themes=[
    [0x9ee9ff,0x47cadd,0xf38794,0xffc082],
    [0x91dcff,0x54bbda,0x6286db,0x7be9d8],
    [0x878bd9,0x4464b5,0x9463d3,0xc49bff]
  ];
  const [sky,water,band,floor]=themes[level];
  world.background=new T.Color(sky);world.fog=new T.Fog(sky,18.8,37);
  world.add(new T.HemisphereLight(0xfffbf4,dusk?0xffb9e6:0xf1d7f7,2.03));
  const key=new T.DirectionalLight(0xfff6e2,2.22);key.position.set(-6,10,6);world.add(key);
  const ground=new T.Mesh(new T.PlaneGeometry(182,220),new T.MeshBasicMaterial({color:water}));
  ground.rotation.x=-PI/2;ground.position.set(0,-3,-34);world.add(ground);
  const baked=new Map(), mat=new T.MeshLambertMaterial(), flat=new T.MeshBasicMaterial();
  const pose=new T.Object3D(), color=new T.Color();
  const sphere=new T.SphereGeometry(1,12,8),bead=new T.SphereGeometry(1,8,5);
  const disc=new T.CylinderGeometry(1,1,1,40),peg=new T.CylinderGeometry(1,1,1,10);
  const box=new T.BoxGeometry(),cone=new T.ConeGeometry(1,1,20);
  const hoop=new T.TorusGeometry(1,.045,6,42), arc=new T.TorusGeometry(1,.044,7,45,PI);
  const group=(x,y,z,parent=world)=>{
    const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g;
  };
  function batch(parent,geo,c,x,y,z,sx,sy=sx,sz=sx,rx=0,ry=0,rz=0,unlit=false){
    if(!baked.has(parent))baked.set(parent,new Map());
    const id=geo.id*2+Number(unlit), store=baked.get(parent);
    if(!store.has(id))store.set(id,{geo,m:unlit?flat:mat,items:[]});
    pose.position.set(x,y,z);pose.rotation.set(rx,ry,rz,'YXZ');pose.scale.set(sx,sy,sz);pose.updateMatrix();
    store.get(id).items.push([pose.matrix.clone(),c]);
  }
  function bake(){
    for(const [g,bucket] of baked)for(const {geo,m,items} of bucket.values()){
      const set=new T.InstancedMesh(geo,m,items.length);
      items.forEach(([matrix,c],i)=>{set.setMatrixAt(i,matrix);set.setColorAt(i,color.set(c));});
      g.add(set);
    }
    baked.clear();
  }
  function badge(heart=false){
    const s=new T.Shape();
    if(heart){
      s.moveTo(0,-.91);s.bezierCurveTo(-1.96,.5,-.57,1.36,0,.51);
      s.bezierCurveTo(.57,1.36,1.96,.5,0,-.91);
    }else for(let i=0;i<10;i++){
      const a=i*PI/5,r=i%2?.56:1;s[i?'lineTo':'moveTo'](r*sin(a),r*cos(a));
    }
    s.closePath();
    return new T.ExtrudeGeometry(s,{depth:.11,bevelSegments:2,bevelThickness:.075,bevelSize:.062,curveSegments:10});
  }
  const star=badge(),heart=badge(true);
  function glow(g,x,y,z,size){
    const shape=new T.CircleGeometry(size,24), rgba=new Float32Array(4*shape.attributes.position.count);
    for(let i=0;i<rgba.length;i+=4)rgba.set([1,.73,.16,i?0:.93],i);
    shape.setAttribute('color',new T.BufferAttribute(rgba,4));
    const halo=new T.Mesh(shape,new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
    halo.rotation.x=-.57;halo.position.set(x,y,z);g.add(halo);
  }
  function bell(g,x,y,z,r){
    // 铃铛有星形外沿、短吊环和活动小铃舌。
    batch(g,hoop,0xff8c27,x,y+.87*r,z,.32*r,.32*r,1.6*r);
    batch(g,star,0xee7b21,x,y,z,r,r,r,-.42);
    batch(g,star,0xffdb37,x,y+.037*r,z+.12*r,.87*r,.87*r,r,-.42);
    batch(g,bead,0xff9b23,x,y-.84*r,z,.2*r);
    for(const sign of [-1,1]){
      batch(g,bead,0x703640,x+sign*.26*r,y+.155*r,z+.284*r,.066*r,.128*r,.07*r);
      batch(g,bead,coral,x+sign*.41*r,y-.015*r,z+.37*r,.104*r,.067*r,.076*r);
    }
    batch(g,bead,cream,x-.18*r,y+.46*r,z+.165*r,.115*r);
    glow(g,x,y,z-.09,r*1.92);
  }
  function cloud(g,x,y,z,r,c=0xfffcff){
    for(const [u,v,w,a] of [[-.62,-.12,0,.47],[-.18,.12,0,.69],[.39,.135,-.07,.56],[.78,-.09,0,.39],[.11,-.12,.37,.58]])
      batch(g,sphere,c,x+u*r,y+v*r,z+w*r,a*r,a*r*.79,a*r);
  }
  function rainbow(g,x,y,z,r){
    [coral,0xffa540,0xffec65,0x43ddb4,0x5baffb,0xd78ff3].forEach((c,i)=>{
      const a=r*(1-i*.066);
      batch(g,arc,c,x,y,z,a,a,r*1.1);
    });
    for(const d of [-1,1])cloud(g,x+d*r*.84,y,z,.275*r);
  }
  function pop(g,x,y,z,k,c){
    batch(g,peg,cream,x,y+.76*k,z,.076*k,1.59*k,.076*k);
    for(let j=0;j<4;j++)batch(g,peg,coral,x,y+k*(.19+.27*j),z,.081*k,.12*k,.081*k);
    batch(g,sphere,c,x,y+1.62*k,z,.53*k,.53*k,.18*k);
    for(let j=0;j<24;j++){
      const a=.47*j,r=k*(.022+j*.018);
      batch(g,bead,cream,x+cos(a)*r,y+1.62*k+sin(a)*r,z+(.177-j*.0026)*k,.072*k,.107*k,.05*k,0,0,a);
    }
  }
  function cake(g,x,y,z,r,tint,trim){
    batch(g,disc,trim,x,y-.39,z,r,.49,r);
    batch(g,disc,cream,x,y-.167,z,r*1.025,.19,r*1.025);
    batch(g,disc,tint,x,y-.079,z,r,.158,r);
    for(let i=0;i<10;i++){
      const a=tau*i/10,u=cos(a),w=sin(a);
      batch(g,bead,i%2?0xffedca:cream,x+r*.981*u,y-.28,z+r*.981*w,r*.073,.143,r*.073);
      batch(g,sphere,i%2?0xf1efff:0xfffaff,x+r*.717*u,y-.717,z+r*.717*w,r*.365,r*.268,r*.365);
    }
  }
  function wheel(x,y,z,r){
    const g=group(x,y,z);
    batch(world,box,cream,x-r*.24,y-r*.53,z-.21,.23,r*1.26,.27,0,0,-.42);
    batch(world,box,cream,x+r*.24,y-r*.53,z-.21,.23,r*1.26,.27,0,0,.42);
    batch(g,hoop,coral,0,0,0,r);
    batch(g,hoop,cream,0,0,0,r*.82);
    for(let i=0;i<8;i++){
      const a=i*PI/4;
      batch(g,box,cream,-sin(a)*r*.5,cos(a)*r*.5,0,r*.034,r,r*.034,0,0,a);
      batch(g,sphere,paint[i%5],-sin(a)*r,cos(a)*r,.14,r*.19,r*.19,r*.15);
      batch(g,sphere,cream,-sin(a)*r,cos(a)*r,.14+r*.117,r*.095,r*.095,r*.057);
    }
    batch(g,star,sun,0,0,.26,r*.32);
    return g;
  }
  function turret(x,y,z,r,c){
    batch(world,disc,cream,x,y+r,z,.62*r,r*2,.62*r);
    batch(world,disc,c,x,y+1.88*r,z,.7*r,r*.22,.7*r);
    batch(world,cone,c,x,y+r*2.59,z,r*.84,1.39*r,r*.84);
    batch(world,bead,sun,x,y+r*3.32,z,.144*r);
    batch(world,sphere,plum,x,y+r*1.33,z+r*.586,r*.18,r*.32,r*.073);
    batch(world,box,plum,x,y+r*1.12,z+r*.608,r*.347,r*.36,r*.056);
  }
  const wheels=[],skyDrift=group(0,0,0);
  if(menu){
    cake(world,0,0,0,3.66,0xffbc87,0xec7392);
    rainbow(world,0,-.45,-2.1,4.25);
    for(const d of [-1,1]){
      pop(world,d*2.49,.04,.29,.89,d<0?coral:aqua);
      cloud(world,d*3.29,.2,-.66,.78);
      bell(world,d*1.85,1.04,.31,.43);
    }
    wheels.push(wheel(-7.2,1.2,-4.35,2.46));
    cloud(world,-7,-1.04,-4.45,2.9);
    cloud(world,7.3,-.92,-4.65,3.07);
    for(const d of [-1,0,1])turret(7.29+d*1.47,-.48,-4.6+Math.abs(d)*.68,d?.87:1.25,d?blue:coral);
  }
  const end=menu?12:-road.goal.z;
  for(let i=0;i<Math.ceil(end/6)+4;i++){
    const sign=i%2?1:-1,z=2-i*6.3;
    if(!menu){
      const x=sign*(9.94+2.12*cos(i*6.78));
      cloud(world,x,.52,z,1.83,0xfff5ef);
      if(i%4===1)wheels.push(wheel(x,2.25,z,1.8));
      else if(i%4===2)turret(x,.45,z,1.17,paint[i%5]);
      else pop(world,x,.72,z,1.25,paint[(i+2)%5]);
      if(i%3===0)rainbow(world,-sign*15,1.55,z-5,5.32);
    }
    cloud(skyDrift,-sign*(11+i%3),2.21+i%4,z-1.34,2.46);
    cloud(skyDrift,sign*(9+(i*11)%5),4.15+(i*7)%3,z-5.86,1.54,cream);
    for(let j=0;j<18;j++){
      const u=((i*41+j*37)%118)/5-11.8,w=z-(j*2.36)%6.34;
      batch(world,bead,dusk?0x89b6ff:0xacf5ef,u,-2.998,w,.13+.1*(j%3),.013,.05,0,0,0,true);
    }
  }

  const floats=[],bells=[],locks=[],marks=[];
  let lastBell;
  function symbol(g,p,x,y,z){
    const mark=p.mark;
    if(level===0){
      for(let i=0;i<Number(mark);i++){
        const a=PI/2+i*tau/Number(mark);
        const u=x+(mark==='2'?(i?-.57:.57):.82*cos(a)), w=z+(mark==='2'?0:-.82*sin(a));
        batch(g,sphere,0xc74a70,u,y+.149,w,.403,.24,.403);
        batch(g,sphere,0xff6e8a,u,y+.224,w,.373,.218,.373);
        batch(g,bead,cream,u-.115,y+.421,w+.017,.115,.037,.085);
      }
    }else if(level===1){
      const shape=mark==='heart'?heart:star, c=mark==='heart'?coral:0xffbd13;
      batch(g,shape,plum,x,y+.066,z,1.15,1.15,.57,-PI/2);
      batch(g,shape,c,x,y+.157,z,1,1,.64,-PI/2);
    }else{
      const glyph={
        '2':'abdeg',
        '4':'fgbc','6':'afgedc','8':'abcdefg'
      }[mark];
      for(const [k,[u,w,vertical]] of Object.entries({
        a:[0,-1],b:[.55,-.5,1],c:[.55,.5,1],d:[0,1],e:[-.55,.5,1],f:[-.55,-.5,1],g:[0,0]
      }))if(glyph.includes(k)){
        batch(g,box,plum,x+u,y+.07,z+w,vertical?.28:1.26,.12,vertical?1.085:.28);
      }
    }
  }
  if(!menu)for(const p of road.pads){
    const moving=['slide','spin','tilt'].includes(p.type);
    const g=moving?group(p.x,p.y,p.z):world;
    if(moving)floats.push([p.i,g]);
    const x=moving?0:p.x, y=moving?0:p.y, z=moving?0:p.z;
    const type=p.type;
    const fill=({choice:0xffecba,start:mint,flag:0x62efca,spring:0xff7b9c,goal:0xffdb76,
      spin:0x9e90ff,slide:0x7fdfff,tilt:0xf9a8dc,bonus:0xffdf65})[type]||floor;
    cake(g,x,y,z,p.r,fill,band);
    if(type==='choice')symbol(g,p,x,y,z);
    if(type==='spring'||type==='goal'||type==='start'){
      batch(g,hoop,cream,x,y+.035,z,p.r*.793,p.r*.793,.65,PI/2);
    }
    if(type==='start'||type==='goal'){
      const goal=type==='goal';
      for(const side of [-1,1])pop(g,x+side*p.r*.787,y,z+.22,goal?1.04:.79,side>0?aqua:coral);
      if(goal){
        rainbow(g,x,y+.2,z-.72,2.89);
        lastBell=group(x,y+1.08,z,g);
        bell(lastBell,0,0,0,.66);
        for(const d of [-1,1])turret(x+3.1*d,y-1.1,z-3.86,1.08,d>0?coral:blue);
      }
    }
    if(type==='flag'){
      batch(g,peg,cream,x-1.63,y+1.16,z,.069,2.36,.069);
      batch(g,bead,sun,x-1.63,y+2.41,z,.153);
      batch(g,box,coral,x-1.13,y+1.91,z,1,.682,.081);
      batch(g,star,cream,x-1.13,y+1.91,z+.08,.239);
      batch(g,hoop,cream,x,y+.03,z,1.26,1.26,.65,PI/2);
    }
    if(type==='spin'){
      for(let i=0;i<8;i++){
        const a=tau*i/8;
        batch(g,box,i%2?0xffd87d:0xe5caff,cos(a)*p.r*.628,y+.028,z+sin(a)*p.r*.628,
          .995,.041,.28,0,-a+.31);
      }
    }
    if(type==='slide'){
      for(const d of [-1,1])for(let k=1;k<=4;k++)
        batch(world,bead,cream,p.x+d*(1.76+k*.38),p.y-.36,p.z,.092);
    }
    if(type==='spring'){
      batch(g,disc,0xcb467e,x,y+.042,z,1.32,.065,1.32);
      batch(g,disc,0xff8794,x,y+.086,z,1.19,.06,1.19);
    }
    if(!['spin','choice','bonus','goal'].includes(type)){
      for(let k=0;k<(type==='spring'?2:1);k++)for(const d of [-1,1])
        batch(g,box,type==='spring'?0xfffbc5:cream,x+.319*d,y+(type==='spring'?.157:.045),
          z+(type==='spring'?-.33+.73*k:-.51),.828,.066,.235,0,-d*.61);
    }
    if(p.bell!==undefined){
      const carrier=group(x,y+1.05,z,g);
      bell(carrier,0,0,0,.517);
      bells.push([p,carrier]);
    }
  }
  if(!menu)for(const gate of road.gates){
    const rail=group(0,gate.y,gate.z-1.71);
    for(let i=-9;i<=9;i++){
      const x=i*.476;
      batch(rail,bead,i%2?cream:coral,x,.636+.015*x*x,0,.136);
    }
    for(const d of [-1,1]){
      batch(rail,peg,coral,d*4.38,.414,0,.083,1.21,.083);
      batch(rail,bead,sun,d*4.38,1.08,0,.183);
    }
    locks.push(rail);
    const light=group(gate.correct.x,gate.y+.053,gate.z);
    batch(light,hoop,0x13bf98,0,0,0,1.56,1.56,1.57,PI/2);
    marks.push(light);
  }
  bake();
  return function update(t,s,reduced){
    const clock=reduced?0:t;
    if(lastBell)lastBell.visible=!s.done;
    for(const g of wheels)g.rotation.z=.248*clock;
    skyDrift.position.x=sin(clock*.167)*1.1;
    for(const [i,g] of floats){
      const p=s.poses[i];g.position.x=p.x;g.rotation.set(0,p.turn,p.roll,'YXZ');
    }
    for(const [p,g] of bells){
      g.visible=!(s.bells&(1<<p.bell));
      g.position.y=(g.parent===world?p.y:0)+1.02+.128*sin(3.65*clock+p.i);
      g.rotation.y=(p.type==='spin'?-s.poses[p.i].turn:0)+.4*sin(clock*2.23+p.i);
    }
    for(let i=0;i<locks.length;i++){
      locks[i].visible=i>=s.gate;marks[i].visible=!locks[i].visible;
    }
  };
}

function openClouds(level=-1,restart=false){
  if(typeof THREE==='undefined')return false;
  const T=THREE,C=cloudCourse, data=C.progressData(progress);
  if(!Number.isInteger(level)||level<0||level>2||(level>0&&!data.best[level-1]))level=-1;
  const menu=level===-1,glide=!!globalThis.catPower?.('glide');
  const run=C.create(menu?0:level,restart?null:data.checkpoint[level],glide,reduce);
  const world=new T.Scene();
  let renderer,release,frame,closed=false,mounted=false;
  function close(){
    if(closed)return;
    closed=true;cancelAnimationFrame(frame);release?.();
    if(renderer)clearStage(world,renderer);
    if(globalThis.finishIsland===close){globalThis.finishIsland=null;globalThis.cloudAction=null;}
  }
  try{
    renderer=gameRenderer();
    const camera=new T.PerspectiveCamera(menu?42:44,1.6,.1,95);
    const updateArt=cloudArt(world,run.road,menu);
    const cat=makeKitten3D(progress.style,progress.hat,globalThis.equippedOutfit?.()||'');
    cat.root.scale.setScalar(menu?1.56:1.04);
    world.add(cat.root);
    const shade=new T.Mesh(new T.CircleGeometry(1,28),
      new T.MeshBasicMaterial({color:0x3c305c,transparent:true,opacity:.33,depthWrite:false}));
    const halo=new T.Mesh(new T.TorusGeometry(.47,.035,6,32),new T.MeshBasicMaterial({color:0xfffee6}));
    const shadow=new T.Group();
    shade.scale.set(menu?1.1:.684,menu?.77:.5,1);shade.rotation.x=-Math.PI/2;halo.rotation.x=Math.PI/2;
    shadow.add(shade,halo);world.add(shadow);
    const star='<svg viewBox="0 0 48 49" aria-hidden="true"><circle cx="24" cy="42" r="4"/>'+
      '<path d="M24 3Q26 3 31 15L43 17Q47 18 43 22L35 30L37 41Q37 45 33 43L24 38L14 43Q10 45 11 40L13 30L4 22Q1 18 5 17L17 15Q21 3 24 3Z"/>'+
      '<path d="M11 21L18 20L20 17" stroke="#fff7dc" stroke-width="3.5" fill="none" stroke-linecap="round"/></svg>';
    const stars=n=>[1,2,3].map(i=>'<i class="cloud-star '+(i<=n?'found':'')+'">'+star+'</i>').join('');
    function pick(){
      const options=C.names.map((name,i)=>{
        const available=i===0||!!data.best[i-1], saved=data.checkpoint[i];
        return button('cloud-level-'+i,`<em>${available?i+1:icon('lock')}</em>
          <span><b>${name}</b><small>${available?saved?'从小旗继续':['糖果小径','弹跳机关','旋转挑战'][i]:'上一关通过后开启'}</small></span>
          <span class="cloud-record">${stars(data.best[i])}</span>`,
          'cloud-ticket',available?'':'disabled');
      }).join('');
      return back('home','返回小岛')+`<header class="cloud-sign"><h1>云朵乐园</h1><p>跳上云朵，收集星铃</p></header>
        <div class="cloud-tickets">${options}</div>`;
    }
    function hud(){
      return back('cloud-pick','返回选路')+`
        <div class="cloud-hud">
          <b>${level+1} · ${C.names[level]}</b>
          <div class="cloud-distance" aria-hidden="true"><i></i></div>
          <span id="cloud-bells" role="img"></span>
        </div>
        <div class="cloud-controls">
          <div id="stick" role="group" aria-label="移动摇杆"><i></i></div>
          <div id="cloud-message" role="status"></div>
          <button id="dash" aria-label="冲刺，键盘 Shift">冲刺</button>
          <button id="hop" aria-label="跳跃，键盘空格键">跳跃</button>
        </div>
        ${button('cloud-reset','重来','white cloud-reset')}
        <div class="cloud-result" hidden></div>`;
    }
    swap('clouds',menu?pick():hud());
    mounted=true;
    globalThis.finishIsland=close;
    scene.dataset.cloudView=menu?'lobby':'run';
    scene.prepend(renderer.domElement);
    if(restart&&!menu){data.checkpoint[level]=null;save();}

    let now=0,last=0,face=0,joy=0,landTime=-2,spotX=run.x,spotZ=run.z,spotY=run.y;
    let message='',messageEnd=0,arrived=-1,posted=false;
    const input={x:0,z:0};
    const runBtn=$('hop'),rushBtn=$('dash'),messageBox=$('cloud-message');
    const bar=scene.querySelector('.cloud-distance i'),meter=$('cloud-bells');
    function count(){
      const n=C.bellCount(run);
      meter.innerHTML=stars(n);
      meter.setAttribute('aria-label','已收集 '+n+' 枚星铃，共 3 枚');
    }
    function speak(text,seconds=1.48){
      message=text;messageEnd=now+seconds;
    }
    function shine(x,y,z,count=13,size=87){
      const p=new T.Vector3(x,y,z).project(camera);
      burst(600+600*p.x,375-375*p.y,count,size);
    }
    function remember(){
      if(!run.checkpoint||run.done)return;
      data.checkpoint[level]=C.checkpoint(run);save();
    }
    function finish(){
      if(posted)return;
      posted=true;arrived=now;joy=1.3;
      release?.();release=null;
      const rank=C.rating(run),old=data.best[level];
      data.best[level]=Math.max(old,rank);data.checkpoint[level]=null;
      globalThis.petEvent?.('cloud',{level,stars:rank,first:old===0});
      save();
      sound.play('win');talk('cloudWin');
      scene.dataset.cloudView='finish';
      const next=level<2?button('cloud-level-'+(level+1),'下一关','go'):button('cloud-pick','再选一条路','go');
      const result=scene.querySelector('.cloud-result');
      result.innerHTML=`<h2>${['','飞越云海','星铃猎手','满星飞行家'][rank]}</h2>
       <span class="cloud-prize">${stars(rank)}</span>
        <p>星铃 ${C.bellCount(run)} / 3　·　${run.falls?'救回 '+run.falls+' 次':'零落水'}　·　${rank>old?'爪印 +'+(rank-old):'最佳 '+old+' 星'}</p>
       <div>${button('cloud-reset','再玩一次')}${next}</div>`;
      result.hidden=false;
      shine(run.x,run.y+1.1,run.z,38,165);
    }
    function event({type,pad}){
      switch(type){
        case 'jump':sound.play('hop');break;
        case 'double':sound.play('rush');shine(run.x,run.y,run.z,8,48);break;
        case 'dash':sound.play('rush');break;
        case 'land':landTime=now;sound.play('drop',pad.i%5+1);break;
        case 'spring':sound.play('rush');shine(run.x,run.y,run.z);break;
        case 'bell':count();joy=.57;shine(run.x,run.y+.93,run.z);sound.play('bloom');remember();break;
        case 'unlock':
          speak('彩虹亮啦，继续往前跳！');joy=.54;
          shine(pad.x,pad.y+.7,pad.z);sound.play('bloom');remember();break;
        case 'try':case 'locked':
          speak('换一朵云！'+C.task(run),2.35);sound.play('hint');break;
        case 'flag':speak('小旗已点亮 · 进度已保存');shine(pad.x-1.23,pad.y+1.83,pad.z);sound.play('bloom');remember();break;
        case 'splash':speak('云朵来接你啦！',1.1);shine(run.x,-2.53,run.z,18,95);sound.play('escape');talk('cloudRescue');remember();break;
        case 'return':spotX=run.x;spotY=run.y;spotZ=run.z;joy=.42;break;
        case 'finish':finish();break;
      }
    }
    globalThis.cloudAction=action=>{
      if(action==='escape'&&menu)return false;
      if(action==='escape'||action==='cloud-pick'){openClouds();return true;}
      if(action==='cloud-reset'&&!menu){openClouds(level,true);return true;}
      if(/^cloud-level-[012]$/.test(action)){
        const i=Number(action.slice(-1));
        if(!i||data.best[i-1])openClouds(i);
        return true;
      }
      return false;
    };
    if(menu)guide('cloudPick');
    else{
      count();
      release=bindIslandControls(input,()=>{input.hop=true;},()=>{input.dash=true;});
      if(run.checkpoint)speak('从小旗继续，星铃都在！');
      else if(glide)speak('已学会滑翔，空中可以再跳一次！',3);
      guide('cloud'+level);
    }
    function underfoot(){
      let floor=-2.97,roll=0;
      for(const p of run.road.pads){
        const q=run.poses[p.i],h=C.height(q,run.x);
        if(h<=run.y+.06&&h>floor&&Math.hypot(run.x-q.x,run.z-q.z)<=p.r+.22){
          floor=h;roll=q.roll;
        }
      }
      shadow.position.set(run.x,floor+.099,run.z);
      shadow.rotation.z=roll;
      shadow.visible=!run.rescue;
      halo.visible=run.ground<0&&floor>-2;
      shade.material.opacity=floor< -2?.13:.36;
      shadow.scale.setScalar(1-Math.min(.22,(run.y-floor)*.055));
    }
    function play(dt){
      const controls={x:input.x+Number(!!input.right)-Number(!!input.left),
        z:input.z+Number(!!input.down)-Number(!!input.up),hop:input.hop,dash:input.dash};
      input.hop=input.dash=false;
      if(!run.done)for(const e of C.step(run,controls,dt))event(e);
      const f=1-Math.exp(-dt*9);
      if(run.done){
        run.x+=(run.road.goal.x-run.x)*f;
        run.z+=(run.road.goal.z-run.z)*f;
      }
      spotX+=(run.x*.73-spotX)*f;spotY+=(run.base-spotY)*f;spotZ+=(run.z-spotZ)*f;
      const finishZoom=run.done?Math.min(1,(now-arrived)*1.39):0;
      camera.position.set(spotX,spotY+7.88-2.8*finishZoom,spotZ+7.12);
      camera.lookAt(spotX,spotY+.26-.37*finishZoom,spotZ-2.77+finishZoom*1.82);
      camera.updateMatrixWorld();
      const v=Math.hypot(run.vx,run.vz),scale=1.04;
      if(v>.2||run.done){
        const a=(run.done?0:Math.atan2(run.vx,run.vz))-face;
        face+=Math.atan2(Math.sin(a),Math.cos(a))*Math.min(1,dt*18);
      }
      cat.root.rotation.y=face;
      cat.root.position.set(run.x,run.y+.02,run.z);
      cat.root.visible=!run.rescue;
      cat.root.scale.y=scale*(1-(reduce?0:.12*Math.max(0,1-(now-landTime)*7)));
      cat.update(now,run.ground>=0?Math.min(1,v/6):0,run.ground<0?.93:0,false,Math.min(1,joy*2),
        run.done?{action:'wave',age:now-arrived}:undefined);
      underfoot();
      const msg=now<messageEnd?message:C.task(run);
      if(messageBox.textContent!==msg)messageBox.textContent=msg;
      const buttonLabel=glide&&run.double&&run.ground<0&&!run.launched?'再跳':'跳跃';
      if(runBtn.textContent!==buttonLabel)runBtn.textContent=buttonLabel;
      rushBtn.classList.toggle('tired',run.cool>0);
      bar.style.transform='scaleX('+Math.min(1,Math.max(0,run.z/run.road.goal.z))+')';
    }
    function draw(stamp){
      if(closed)return;
      const dt=last?Math.min(.075,(stamp-last)*.001):.016;last=stamp;
      if(!document.hidden&&sheet.hidden&&(typeof systemActive==='undefined'||systemActive)){
        now+=dt;joy=Math.max(0,joy-dt);
        if(menu){
          camera.position.set(0,4.55,12.96);camera.lookAt(0,.72,0);
          cat.root.position.set(0,.025,.31);cat.root.rotation.y=.13;
          cat.update(reduce?0:now,0,0,false,0,{action:'wave',age:reduce?.8:now%7});
          shadow.position.set(0,.057,.28);halo.visible=false;
        }else play(dt);
        updateArt(now,run,reduce);
        renderer.render(world,camera);
      }
      frame=requestAnimationFrame(draw);
    }
    draw(performance.now());
    return true;
  }catch(error){
    close();
    console.warn('Cloud park unavailable',error.message);
    if(mounted)act('home');
    return false;
  }
}
