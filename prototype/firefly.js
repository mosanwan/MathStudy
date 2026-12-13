// 夜市通关后的自由支线。追光不计时，折返或跑远了，萤火虫会等小猫。
const lightStops=[[-5.62,2.38],[-26.47,.54],[27.17,1.86]];
function lightTrail(point,stage){
 if(stage>=lightStops.length)return null;
 const [x,z]=lightStops[stage],goal={x,z};
 if(bellRange(goal,point)<1.48)return {lit:true,x,z};
 const waypoint=bellGuide(point,goal);
 return {lit:false,...waypoint};
}
function makeGlowIsland(world,pos,cameraPoint){
 const T=THREE,sphere=new T.SphereGeometry(1,12,9);
 const lightMaterial=new T.MeshBasicMaterial({color:0xfff9a1});
 const twinkles=new T.InstancedMesh(new T.SphereGeometry(1,6,4),lightMaterial,90);
 world.add(twinkles);
 const pose=new T.Object3D();
 const node=new T.Group();world.add(node);
 function dot(parent,color,x,y,z,w,h=w,d=w){
   const o=new T.Mesh(sphere,new T.MeshBasicMaterial({color}));
   o.scale.set(w,h,d);o.position.set(x,y,z);parent.add(o);return o;
 }
 const haze=document.createElement('canvas');
 haze.width=haze.height=64;
 const pen=haze.getContext('2d'),g=pen.createRadialGradient(32,32,0,32,32,32);
 g.addColorStop(0,'#fffbd9');g.addColorStop(.24,'#ffc648ac');g.addColorStop(1,'#ff9c5400');
 pen.fillStyle=g;pen.fillRect(0,0,64,64);
 const texture=new T.CanvasTexture(haze);
 const m=new T.SpriteMaterial({map:texture,depthWrite:false,blending:T.AdditiveBlending,opacity:.76});
 function lamp(parent,x,y,z,r){
    const halo=new T.Sprite(m);parent.add(halo);halo.position.set(x,y,z);halo.scale.set(r,r,1);return halo;
 }
 const fire=dot(node,0xffee64,0,0,0,.247,.27,.25);lamp(node,0,0,0,1.9);
 const wings=[];
 for(const side of [-1,1]){
   const wing=new T.Group();node.add(wing);wing.position.y=.07;wings.push(wing);
   dot(wing,0xfff8e7,.35*side,.11,0,.249,.148,.087);
   dot(node,0x562d37,.083*side,.1,.202,.031,.039,.029);
 }
 const flowers=lightStops.map(([x,z])=>{
    const lot=new T.Group();world.add(lot);lot.position.set(x,.12,z);
    dot(lot,0x20968c,0,0,0,.79,.085,.73);
    const petals=[];
    for(let k=0;k<7;k++){
      const a=k*2*Math.PI/7;
      const o=dot(lot,0x876ebc,.39*Math.cos(a),.18,.39*Math.sin(a),.24,.225,.34);
      o.rotation.set(-.4,Math.PI/2-a,0,'YXZ');petals.push(o);
    }
    const bud=dot(lot,0xffce57,0,.37,0,.26,.45,.26);
    const light=lamp(lot,0,.49,0,2.43);
    return {petals,bud,light};
 });
 for(const mid of [-22,0,22])for(const side of [-1,1]){
    for(let j=0;j<5;j++){
      const x=mid-6+j*3.06,z=(6.04+.62*Math.sin(j*3.74))*side;
      const beacon=dot(world,0xf9ae43,x,-.48,z,.29,.34,.29);
      dot(beacon,0xffef91,0,.71,0,.94,.51,.94);
      lamp(world,x,-.41,z,1.88);
    }
 }
 for(const [x,z] of [[-4,-3.6],[4,-3.6],[-22,-3],[22,-3]]){
   for(const s of [-1,1]){
     const l=dot(world,0xfb9867,x+s*1.5,1.25,z,.185,.28,.185);
     dot(l,0xffed9d,0,.14,0,1.1,.34,1.1);lamp(world,x+s*1.5,1.25,z,1.7);
   }
 }
 let stage=0,ended=-1,shot=0,cue=false;
 const ready=()=>flowers.forEach(({petals,bud,light},i)=>{
   bud.visible=light.visible=i<stage;
   petals.forEach(p=>p.material.color.set(i<stage?0xff93ad:i===stage?0xffc9ea:0x876ebc));
 });
 node.position.set(pos.x,1.4,pos.z);ready();
 return (t,dt)=>{
   const a=reduce?0:t;
   for(let k=0;k<90;k++){
      const x=(k*137%587)*.1-29.3,z=(k*19%141)*.1-7.05;
      const r=.026+.022*Math.cos(a*3+k*2.288);
      pose.position.set(x+.41*Math.sin(a*1.78+k),.54+.41*Math.cos(a+k),z+.51*Math.cos(a*1.31+k));
      pose.scale.setScalar(r);pose.updateMatrix();twinkles.setMatrixAt(k,pose.matrix);
   }
   twinkles.instanceMatrix.needsUpdate=true;
   if(ended>=0){
     if(shot<7&&t-ended>.43*shot){
       const x=172+((shot*507+275)%835);
       burst(x,187+shot*77%183,36,163);sound.play('drop',shot+1);shot++;
     }
     return t-ended<5?'三盏花灯都亮啦！':'';
   }
   if(t>4&&!cue){cue=true;talk('firefly')}
   const next=lightTrail(pos,stage);
   const angle=Math.atan2(next.x-pos.x,next.z-pos.z),dist=Math.min(3,bellRange(pos,next));
   const follow=1-Math.exp(-5*dt);
   node.position.x+=(pos.x+dist*Math.sin(angle)-node.position.x)*follow;
   node.position.z+=(pos.z+dist*Math.cos(angle)-node.position.z)*follow;
   node.position.y=1.24+.22*Math.cos(a*4.23);
   wings.forEach((wing,k)=>wing.rotation.z=(k?1:-1)*(.27+.57*Math.sin(a*26)));
   fire.scale.y=.27+.04*Math.cos(a*11);
   if(next.lit){
      const [x,y]=cameraPoint(next.x,.48,next.z);
      burst(x,y,24,116);sound.play('bloom');stage++;ready();
      if(stage===3){
        ended=t;node.visible=false;const first=!progress.lit;
        progress.lit=true;petEvent('lamps',{first});talk('glowWin');
        return first?'点亮莲花灯 · 爪印 +2':'点亮莲花灯';
      }
   }
   return '跟着萤火虫点花灯　'+stage+' / 3';
 };
}
