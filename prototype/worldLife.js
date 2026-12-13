// 三座岛的野餐食材。切换界面不刷新，也不会站在原地无限捡取。
const picnicSpots=[
 [1,-4.3,1.2],[2,4.9,-.35],[0,-1.32,3.8],
 [2,-20.4,2.8],[1,-27.7,1.2],[2,-24.25,-2.25],[0,-16.1,.82],
 [0,23.5,3.35],[2,27.72,-1.46],[1,17,2.7],[1,25.4,-.65]
];
const growingUntil=new Map();
function makeWorldLife(world,pos,sparks,mesh,sphere,cylinder,label){
 const T=THREE;
 const ball=(parent,c,x,y,z,a,b=a,d=a)=>mesh(sphere,c,x,y,z,a,b,d,false,parent);
 const produceObjs=picnicSpots.map(([kind,x,z])=>{
   const shape=new T.Group();world.add(shape);shape.position.set(x,.5,z);
   const shadow=mesh(cylinder,0x86bc78,x,.024,z,.31,.012,.23,true);
   if(kind===0){
     ball(shape,0x4db5d7,-.05,0,0,.37,.26,.18);
     ball(shape,0xffffef,-.074,-.075,.022,.308,.195,.17);
     ball(shape,0x432929,-.196,.075,.15,.056,.066,.05);
     for(const s of [-1,1])ball(shape,0x55b5d9,.32,.082*s,0,.157,.086,.073).rotation.z=.67*s;
   }else if(kind===1){
     shape.rotation.z=-.57;
     mesh(cylinder,0xc47e2e,0,-.12,0,.036,.68,.036,false,shape);
     for(let j=0;j<3;j++)for(const s of [-1,1])
       ball(shape,j%2?0xffc639:0xffd856,s*.127,j*.155-.1,0,.093,.176,.117).rotation.z=-.77*s;
     ball(shape,0xfcc439,0,.34,0,.107,.16,.11);
     ball(shape,0x8ac043,.103,-.26,0,.069,.24,.08).rotation.z=-.76;
   }else{
     for(const s of [-1,1]){
       ball(shape,0x7fa53a,s*.095,.16,0,.027,.24,.04).rotation.z=.5*s;
       ball(shape,s<0?0xf53e58:0xff5751,.174*s,-.093,s*.085,.216,.238,.21);
       ball(shape,0xfff2c7,.174*s-.06,-.025,s*.085+.182,.039,.059,.039);
     }
     ball(shape,0x75b344,.14,.36,0,.213,.101,.102).rotation.z=.48;
   }
   return {kind,x,z,shape,shadow};
 });
 // 热气球登船点
 const flight=new T.Group();world.add(flight);flight.position.set(-17.49,0,-4.21);
 const basket=mesh(cylinder,0xc57043,0,.34,0,.43,.45,.43,false,flight);
 mesh(cylinder,0xfbbd62,0,.51,0,.48,.1,.48,false,flight);
 for(let i=0;i<8;i++){
   const a=i*.7854,c=Math.cos(a),s=Math.sin(a);
   if(i%2===1)mesh(cylinder,0xa35b43,.4*c,.94,.4*s,.024,.85,.024,false,flight);
   ball(flight,[0xff7195,0xffc251,0xfff3dc,0x56c9be][i%4],.42*c,1.95,.42*s,.52,.94,.52);
 }
 ball(flight,0xffac33,0,2.81,0,.19,.18,.19);
 // 湖岸的地标，门边留出空间给跑跳和捡取。
 const raft=new T.Group();world.add(raft);raft.position.set(26.24,.3,-4.02);
 for(let i=0;i<4;i++){
   mesh(new T.TorusGeometry(1.18-i*.137,.079,8,24,Math.PI),[0xff7597,0xffbb55,0xfff299,0x5bdeb2][i],0,.06,0,1,1,1,true,raft);
 }
 ball(raft,0x72cd73,0,0,.13,1.16,.13,.72);
 const jetty=new T.Group();world.add(jetty);jetty.position.set(21.91,.18,4.96);
 for(let i=0;i<4;i++)mesh(new T.BoxGeometry(2.92,.14,.31),i%2?0xf1af5a:0xe79e52,0,0,i*.32,1,1,1,false,jetty);
 for(const side of [-1,1])mesh(cylinder,0x9f5e3c,side*1.34,.11,.8,.09,.56,.09,false,jetty);
 const shell=new T.Group();world.add(shell);shell.position.set(-22,.24,4.81);
 for(let i=-2;i<=2;i++){
    ball(shell,i%2?0xff9aa2:0xffc7b0,Math.sin(i*.4)*.43,Math.cos(i*.4)*.46,0,.187,.47,.21).rotation.z=-i*.42;
 }
 ball(shell,0xfffcec,0,.095,.21,.25);
 const nose=catPower('nose'),range=nose?2.28:1.05;
 const escort=trailFriend(progress);
 const first=escort?'':availableGuests(progress)[0];
 const greet=escort||first||progress.pals.known.find(id=>id!==progress.style);
 let kitten,spot,trail=[],lastX=pos.x,lastZ=pos.z;
 if(greet){
   const c=progress.pals.cats[greet];
   kitten=makeKitten3D(greet,c.hat,c.wear==='none'?'':c.wear);
   kitten.root.scale.setScalar(.8);world.add(kitten.root);
   spot=mesh(cylinder,0x88bd71,0,.026,0,.68,.013,.48,true);
   if(escort){
     const x=pos.x+(pos.x< -27.4?1.86:-1.86);
     kitten.root.position.set(x,.04,clamp3(pos.z+.37,-trailLimit(x),trailLimit(x)));
   }
   if(first)label(-2.78,1.9,2.27,styles[greet]+'来啦！','greeter');
 }
 return (t,dt,pull,move)=>{
    raft.position.y=.19+.087*Math.cos(t*2.83);shell.rotation.y=.47*Math.sin(t*2.14);
    flight.position.y=.22+.146*Math.sin(2.36*t);
    basket.rotation.y=t*.5;
    if(kitten&&escort){
      const root=kitten.root,p=root.position;
      if(Math.hypot(pos.x-lastX,pos.z-lastZ)>.16){
        lastX=pos.x;lastZ=pos.z;
        trail.push({x:pos.x,z:pos.z,y:pos.y});
      }
      if(trail.length>10)trail.shift();
      let to=trail[0]||p;
      if(bellRange(to,pos)<1.5){
        const dir=pos.x< -27.4?1:pos.x>27.4?-1:p.x<pos.x?-1:1;
        const x=pos.x+dir*1.86;
        to={x,z:clamp3(pos.z+.37,-trailLimit(x),trailLimit(x)),y:pos.y};
      }
      const dist=bellRange(p,to);
      const v=dist>.05?Math.min(1,dt*10):0;
      p.x+=(to.x-p.x)*v;p.z+=(to.z-p.z)*v;
      p.y+=(.037+(dist>.18?(to.y||0)*.89:pos.y*.56)-p.y)*Math.min(1,dt*14);
      spot.position.x=p.x;spot.position.z=p.z;
      const turn=(dist>.14?Math.atan2(to.x-p.x,to.z-p.z):.24*Math.sin(t))-root.rotation.y;
      root.rotation.y+=Math.atan2(Math.sin(turn),Math.cos(turn))*Math.min(1,dt*13);
      const greeting=move?.duo&&move.age<1.8;
      kitten.update(t+.3,Math.min(1,dist*2),p.y*.8,false,(pull||greeting) ? .85 : 0,
        {action:greeting?'cheer':dist>.14?'idle':'sit',age:greeting?move.age*1.43:t%7,lookX:0,lookY:.15});
    }else if(kitten){
      const time=t%12,walk=!first&&time<6;
      const x=first?-2.78:-3.55+Math.cos(Math.min(time,6)*Math.PI/3)*.87;
      const z=first?2.27:2.9+.8*Math.sin(Math.min(time,6)*Math.PI/3);
      const p=kitten.root.position;
      p.set(x,.037,z);spot.position.x=x;spot.position.z=z;
      const turn=(walk?-time*Math.PI/3:clamp3(Math.atan2(pos.x-x,pos.z-z),-1.04,1.04))-kitten.root.rotation.y;
      kitten.root.rotation.y+=Math.atan2(Math.sin(turn),Math.cos(turn))*Math.min(1,dt*8);
      kitten.update(t+.33,walk?.33:0,0,false,0,{action:walk?'idle':first?'hello':'sit',age:first?t%4:time-6,lookX:.2,lookY:0});
    }
    const now=Date.now();
    produceObjs.forEach(({kind,x,z,shape,shadow},k)=>{
      const d=Math.hypot(x-pos.x,z-pos.z);
      if(growingUntil.has(k)){
        if(growingUntil.get(k)>now||d<range+.7){shape.visible=shadow.visible=false;return}
        growingUntil.delete(k);
      }
      shape.visible=shadow.visible=true;shape.position.y=.58+.105*Math.sin(3*t+k);
      shape.rotation.y=.64*Math.sin(t*2.2+k);
      if(pull&&d<6.5){
        shape.position.x+=(pos.x-shape.position.x)*Math.min(1,dt*6);
        shape.position.z+=(pos.z-shape.position.z)*Math.min(1,dt*6);
      }else{shape.position.x=x;shape.position.z=z}
      if(bellRange(shape.position,pos)<range&&pos.y<1.55&&progress.pals.bag[kind]<99){
        growingUntil.set(k,now+28000);shape.visible=shadow.visible=false;
        sparks(x,z);sound.play('drop',kind+1);
        if(!progress.pals.intro){progress.pals.intro=true;talk('picnic')}
        petEvent('gather',{id:kind});
      }
    });
   return escort?kitten.root.position:null;
 };
}
