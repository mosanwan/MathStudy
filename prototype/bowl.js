// 食物先落到碗里，跟着小猫低头的节奏一点点减少。
function catBowl(world){
 const T=THREE,root=new T.Group(),treat=new T.Group();
 world.add(root);root.add(treat);root.visible=false;
 const mesh=(geo,tint,x,y,z,parent=root)=>{
   const m=new T.Mesh(geo,new T.MeshLambertMaterial({color:tint}));
   m.position.set(x,y,z);parent.add(m);return m;
 };
 mesh(new T.CylinderGeometry(.58,.47,.25,32),0xf36d78,0,.16,0);
 mesh(new T.TorusGeometry(.56,.055,8,32),0xfff0be,0,.31,0).rotation.x=-Math.PI*.5;
 mesh(new T.TorusGeometry(.45,.028,6,32),0xffe498,0,.038,0).rotation.x=-Math.PI*.5;
 const liquid=mesh(new T.CylinderGeometry(.51,.45,.036,24),0x81effa,0,.3,0);
 const glint=mesh(new T.SphereGeometry(.1,10,8),0xfffdf2,.23,.31,.08);
 glint.scale.set(1.5,.23,.72);
 treat.position.y=.33;
 const chunky=new T.SphereGeometry(1,12,9);
 for(let i=0;i<9;i++){
  const a=i*Math.PI*.25,r=i===8?0:.325;
  mesh(chunky,0xffa362,Math.sin(a)*r,i===8?.135:.053,Math.cos(a)*r,treat).scale.set(.14,.12,.14);
 }
 const heart=new T.Shape();
 heart.moveTo(0,-.8);heart.bezierCurveTo(-2,.12,-.6,1.28,0,.54);heart.bezierCurveTo(.6,1.28,2,.12,0,-.8);
 mesh(new T.ShapeGeometry(heart),0xfff3d8,0,.165,.554).scale.setScalar(.117);
 let drinking=false;
 return {
   serve(i,p){
     drinking=i<0;
     root.visible=true;root.position.set(p.x,.03,p.z+1.5);
     liquid.material.color.set(drinking?0x71dbf5:0xffe8b5);
     glint.visible=drinking;treat.visible=!drinking;
     const tones=[[0xf6b246,0xffda87,0xde7742],[0xf16870,0xeb3266,0xffbebb],[0xfa8c45,0xf36b6c,0xffdf7d]];
     if(!drinking)treat.children.forEach((m,n)=>m.material.color.set(tones[i][n%3]));
   },
   update(age,active){
     if(!root.visible)return;
     if(!active){root.visible=false;return}
     const span=drinking?3.6:3.2;
     const amount=THREE.MathUtils.clamp(1-Math.floor(Math.max(0,age-.52)*2.04)*.25,0,1);
     const enter=Math.min(1,.08+age*4.5),exit=Math.min(1,Math.max(.001,(span-age)*4.6));
     root.scale.setScalar((enter+.17*Math.sin(enter*Math.PI))*exit);
     liquid.position.y=.28+.025*amount;glint.position.y=liquid.position.y+.017;
     treat.scale.setScalar(.001+amount);
     for(let i=0;i<treat.children.length;i++)treat.children[i].visible=i<9*amount;
   }
 };
}
