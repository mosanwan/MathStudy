// 照片是一组可重绘的场景参数，既不采集图像也不存储画布。
const photoPlaces={sakura:'樱花坡',moon:'星灯湖',room:'暖暖屋'};
// 动作名、动画的中心时刻及摆动范围。选择动作时立即切到最有辨识度的片段。
const photoPoses={
 wave:['招招手',1.19,.61],surprised:['好奇',.44,.21],sit:['乖乖坐',1.35,.22],
 beg:['求抱抱',1.59,.76],rub:['蹭一蹭',1.54,.86],nap:['打盹',1.64,.45]
};
const photoLimit=12;
const photoBound=(v,low,high,base=0)=>Number.isFinite(v)?Math.min(high,Math.max(low,v)):base;
function photoCat(id,hat,wear,pose='wave'){
 return {id,hat:['bow','flower','gold'].includes(hat)?hat:'',
   wear:['bag','tie','scarf','cape'].includes(wear)?wear:'',pose:typeof pose==='string'&&Object.hasOwn(photoPoses,pose)?pose:'wave'};
}
function photoCopy(item,known){
 if(!Array.isArray(item?.cats)||item.cats.length<1||item.cats.length>2)return null;
 if(item.cats.some(c=>!known.includes(c?.id))||item.cats[0].id===item.cats[1]?.id)return null;
 return {
   place:typeof item.place==='string'&&Object.hasOwn(photoPlaces,item.place)?item.place:'sakura',
   yaw:photoBound(item.yaw,-.68,.68),tilt:photoBound(item.tilt,.19,.55,.34),
   wide:item.wide===true,time:photoBound(item.time,0,1e7),
   cats:item.cats.map(c=>photoCat(c.id,c.hat,c.wear,c.pose))
 };
}
function readPhotos(data,known){
 const raw=Array.isArray(data.photos)?data.photos:[];
 return raw.slice(0,photoLimit).map(v=>photoCopy(v,known)).filter(Boolean);
}

// 樱花桥和星灯湖共用同一座小岛。背景的颜色与花瓣位置仅由地点和时间决定。
function photoGarden(group,place){
 if(place==='room'){
   group.scale.setScalar(.72);group.position.z=.82;
   return makeRoom3D(group);
 }
 const T=THREE,night=place==='moon',pi=Math.PI,sin=Math.sin,cos=Math.cos;
 const sphere=new T.SphereGeometry(1,13,9),tiny=new T.SphereGeometry(1,8,5);
 const plank=new T.BoxGeometry(),pole=new T.CylinderGeometry(1,1,1,14);
 const tier=new T.CylinderGeometry(1,1,1,64),disk=new T.CircleGeometry(1,24).rotateX(-pi/2);
 const lit=new T.MeshLambertMaterial(),flat=new T.MeshBasicMaterial();
 const batch=new Map(),pose=new T.Object3D(),color=new T.Color();
 function put(shape,c,x,y,z,w,h,d,rx=0,ry=0,rz=0){
   pose.position.set(x,y,z);pose.scale.set(w,h,d);pose.rotation.set(rx,ry,rz,'YXZ');pose.updateMatrix();
   if(!batch.has(shape))batch.set(shape,[]);
   batch.get(shape).push([pose.matrix.clone(),c]);
 }
 const ball=(...v)=>put(sphere,...v),petal=(...v)=>put(tiny,...v);
 const beam=(...v)=>put(plank,...v);
 const post=(c,x,y,z,r,h)=>put(pole,c,x,y,z,r,h,r);
 const water=night?0x45539b:0x7cded8,wood=night?0x774266:0xa15755;
 const gold=0xffc85a,cream=0xfff3cc,pink=0xff92ac;
 let seed=17463;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 function blossom(x,y,z,r,c){
   for(let k=0;k<5;k++){
     const a=k*2*pi/5;
     petal(c,x+.64*r*sin(a),y+.58*r*cos(a),z-.28*r*cos(a),.39*r,.53*r,.33*r,-.36,0,-a);
   }
   petal(gold,x,y,z+.24*r,.377*r,.377*r,.34*r);
 }
 const lake=new T.PlaneGeometry(34,32,1,28).rotateX(-pi/2),tints=[];
 const horizon=new T.Color(night?0x221c56:0xffdfcf);
 for(let i=0;i<lake.attributes.position.count;i++){
   const z=lake.attributes.position.getZ(i);
   color.set(water).lerp(horizon,Math.max(0,Math.min(1,(-z-3.52)*.21)));
   tints.push(color.r,color.g,color.b);
 }
 lake.setAttribute('color',new T.Float32BufferAttribute(tints,3));
 const surface=new T.Mesh(lake,new T.MeshBasicMaterial({vertexColors:true}));
 surface.position.y=-.297;group.add(surface);
 for(let i=0;i<164;i++){
   const x=rand()*18-9,z=rand()*8-7;
   put(disk,night?(i%4?0x7d83d3:gold):0xbff9f3,x,-.281,z,rand()*.22+.039,1,.017);
 }
 for(const [r,y,c] of [[2.97,-.21,wood],[3,-.137,night?gold:0x8cb975],[2.97,-.066,night?0xa36988:0xb6e189]])
   put(tier,c,0,y,.36,r,.132,r);
 for(let i=0;i<58;i++){
   const a=2*pi*i/58,x=2.71*sin(a),z=.36+2.66*cos(a);
   put(disk,night?0xfec483:0x93ce78,x,.009,z,.138,1,.054,0,a);
   if(i%4===0&&z<1.57){
     for(const d of [-1,1])petal(night?0x55c7bd:0x63b670,x+.138*d,.118,z,.099,.209,.094,0,0,-.88*d);
     blossom(x,.24,z,.154,i%3?cream:pink);
   }
 }
 for(let i=0;i<29;i++){
   const a=i*2*pi/29,r=2.3+.114*cos(4*a),x=r*sin(a),z=.34+r*cos(a);
   if(night){
     put(disk,0xffdc8c,x,.009,z,.03,1,.096,0,a);
     put(disk,0xffdc8c,x,.01,z,.084,1,.032,0,a);
   }else{
     put(disk,i%2?0xffebed:0xffbad1,x,.012,z,.039,1,.075,0,4*a);
     put(disk,0xfff2db,x+.088,.012,z+.071,.029,1,.06,0,5*a);
   }
 }
 for(let i=-6;i<=6;i++){
   const x=i*1.22,z=-5.44+.34*cos(i);
   ball(night?0x383473:0x86c8be,x,.004,z,1.27,.73+.36*sin(i*2),1.18);
   ball(night?0x484787:0x81d7a8,x+.43,.07,z+.79,.774,.45,.62);
 }
 if(night){
   // 一弯月亮和点点星光。
   const moon=new T.Shape();
   moon.moveTo(.21,.495);moon.bezierCurveTo(-.186,.221,-.061,-.359,.506,-.19);
   moon.bezierCurveTo(.018,-.997,-.87,-.141,-.417,.344);moon.bezierCurveTo(-.254,.512,-.053,.592,.21,.495);
   const crescent=new T.Mesh(new T.ExtrudeGeometry(moon,{depth:.088,bevelSize:.019,bevelThickness:.025,bevelSegments:2}),
     new T.MeshBasicMaterial({color:0xffe998}));
   crescent.scale.setScalar(.791);crescent.position.set(1.817,1.328,-2.59);group.add(crescent);
   for(let i=0;i<92;i++){
     const x=rand()*16-8,y=rand()*2.11+.577,z=-3.76-.341*sin(i),s=.018+.066*rand();
     petal(i%3?cream:gold,x,y,z,s*.29,s,s*.32);petal(cream,x,y,z,.87*s,.278*s,.28*s);
   }
   for(let i=-3;i<=3;i++){
     const x=i*1.87,z=-2.19+.32*cos(i*2),y=.75+.31*cos(i*3.54);
     if(i===0)continue;
     post(wood,x,y*.5-.127,z,.048,y+.45);post(gold,x,y,z,.107,.137);
     ball(i%2?0xff877b:gold,x,y+.28,z,.179,.257,.182);
     post(gold,x,y+.53,z,.109,.085);
     petal(cream,x-.033,y+.349,z+.159,.044,.112,.025);
     for(let k=0;k<5;k++)put(disk,k%2?gold:0xff959b,x+.03*cos(k),-.274,z+.236+k*.104,.12+.061*cos(k),1,.018);
   }
 }else{
   // 小桥的扶手跟着拱顶上扬，林子在镜头左右两端继续延伸。
   for(let i=-6;i<=6;i++){
     const x=i*.252,y=.266-.0069*i*i;
     beam(0xd76567,x,y,-3.34,.27,.164,.66,0,0,-.054*i);
     beam(0xeb5964,x,y+.448,-3.05,.266,.074,.076,0,0,-.054*i);
     if(i%2===0){post(wood,x,y+.24,-3.05,.033,.52);ball(gold,x,y+.53,-3.05,.066,.068,.067)}
   }
   for(const d of [-1,1])for(let k=0;k<4;k++){
     const x=d*(2.24+k*1.24),z=-2.25-.56*(k%2),y=1.99+.26*sin(k*2.51);
     put(pole,0xa56757,x,.89,z,.12,2.2,.123,0,0,.128*d);
     for(const side of [-1,1])put(pole,wood,x+.256*side,1.35,z,.082,1.17,.082,0,0,-.76*side);
     for(let j=0;j<7;j++){
       const a=2.41*j;
       ball([0xff9ab5,0xffbaca,0xffccd2][j%3],x+sin(a)*.618,y+.356*cos(a),z+.221*sin(j),.65,.548,.611);
     }
     for(let j=0;j<6;j++)blossom(x+.352*(j-2.5),y-.16+.197*sin(j*5),z+.704,.118,j%2?0xffe6dc:0xff729d);
   }
 }
 for(const [shape,each] of batch){
   const o=new T.InstancedMesh(shape,shape===disk?flat:lit,each.length);
   each.forEach(([matrix,c],i)=>{o.setMatrixAt(i,matrix);o.setColorAt(i,color.set(c))});group.add(o);
 }
 batch.clear();
 const drift=new T.InstancedMesh(tiny,flat,night?52:38);
 drift.frustumCulled=false;drift.instanceMatrix.setUsage(T.DynamicDrawUsage);group.add(drift);
 for(let i=0;i<drift.count;i++)drift.setColorAt(i,color.set(night?i%2?gold:cream:i%2?0xff98be:0xffdfdf));
 return t=>{
   for(let i=0;i<drift.count;i++){
     const a=i*2.39+t*.84,x=4.47*sin(i*8.5)+.36*cos(a),z=-1.53+.716*sin(i*6.15);
     const y=night ? .78+.74*cos(a) : 3.41-(i*1.623+t*.41)%3.47;
     const r=night ? .018+.012*sin(a*4) : .044;
     pose.position.set(x,y,z);pose.scale.set(r,r*.49,r*.83);pose.rotation.set(i+t,t,a);pose.updateMatrix();
     drift.setMatrixAt(i,pose.matrix);
   }
   drift.instanceMatrix.needsUpdate=true;
 };
}

function photoStudio(world,renderer){
 const T=THREE,camera=new T.OrthographicCamera(-3,3,1.875,-1.875,.1,60);
 const key=new T.DirectionalLight(0xfff6e6,2.04),sky=new T.HemisphereLight(0xfff6ef,0xffdfd4,2.1);
 // 场景和两位伙伴分别保留固定图层，换装与换景不改变绘制顺序。
 const decor=new T.Group();
 key.position.set(-4,6,6);world.add(key,sky,decor);
 const actors=[],shade=new T.CircleGeometry(1,40).rotateX(-Math.PI/2);
 const shadow=new T.MeshBasicMaterial({color:0x793957,transparent:true,opacity:.245,depthWrite:false});
 for(const side of [-1,1]){
   const mark=new T.Mesh(shade,shadow),holder=new T.Group();mark.visible=false;world.add(mark,holder);
   actors.push({side,mark,holder,cat:null,signature:''});
 }
 let scenery,where,animate,prev=-1;
 function discard(node){
   node.removeFromParent();clearStage(node,renderer);
 }
 function background(place){
   if(place===where)return;
   if(scenery)discard(scenery);
   scenery=new T.Group();decor.add(scenery);
   world.background=new T.Color(place==='moon'?0x29265a:0xa1e7ef);
   sky.color.set(place==='moon'?0xffefff:0xfff8e8);
   sky.groundColor.set(place==='moon'?0xb0bcff:0xffe2d2);
   key.color.set(place==='moon'?0xffe5ce:0xfff8ed);
   animate=photoGarden(scenery,place);where=place;
 }
 function subject(slot,item,time){
   const signature=item?[item.id,item.hat,item.wear,item.pose].join('/'):'';
   if(slot.signature===signature&&(!item||time>=prev&&time-prev<=.1))return;
   if(slot.cat)discard(slot.cat.root);
   slot.signature=signature;slot.cat=null;slot.mark.visible=!!item;
   if(!item)return;
   const actor=makeKitten3D(item.id,item.hat,item.wear);
   slot.holder.add(actor.root);slot.cat=actor;
   // 还原小猫尾巴的摆动相位。静止时每秒 8 弧度，动画器单次最多推进 0.1 秒。
   // 跳过完整周期，回看多年以前的相片也只需补算不到十步。
   const lead=Math.max(0,time-.1)%(Math.PI/4);
   for(let t=.09;t<lead;t+=.09)actor.update(t);
   if(lead)actor.update(lead);
 }
 return data=>{
   background(data.place);
   const {cats,time,yaw,tilt}=data,paired=cats.length===2;
   const width=(paired?6.04:5.35)*(data.wide?1.21:1),target=1.115;
   camera.left=-width/2;camera.right=width/2;camera.top=width*.3125;camera.bottom=-camera.top;
   const distance=10*Math.cos(tilt);
   camera.position.set(distance*Math.sin(yaw),target+10*Math.sin(tilt),distance*Math.cos(yaw));
   camera.lookAt(0,target,0);camera.updateProjectionMatrix();camera.updateMatrixWorld();
   animate(time);
   actors.forEach((slot,i)=>{
     const item=cats[i];
     subject(slot,item,time);
     if(!item)return;
     const side=paired?slot.side:0,x=side*1.016,scale=paired?1.095:1.135;
     const actor=slot.cat;
     const h=data.place==='room' ? .042 : .012;
     actor.root.position.set(x,h,0);actor.root.scale.setScalar(scale);
     actor.root.rotation.y=-side*.094+yaw*.19;
     slot.mark.position.set(x,h+.004,.063);slot.mark.scale.set(.83,1,.656);
     const [,mid,range]=photoPoses[item.pose];
     const age=mid+range*Math.sin(time*1.62+i*1.31);
     actor.update(time,0,0,false,0,{action:item.pose,age,lookX:0,lookY:0});
   });
   prev=time;
   renderer.render(world,camera);
 };
}

const photoCameraIcon=()=>svg('0 0 64 54',
 '<path d="M10 12H19L24 5H41L46 12H54Q61 12 61 20V42Q61 50 53 50H11Q3 50 3 42V20Q3 12 10 12Z" fill="#fff4dc" stroke="#943b4c" stroke-width="4"/>'+
 oval(32,30,13,13,'#74435d')+oval(32,30,8,8,'#69d8dc')+oval(29,27,3,3,'white')+oval(52,20,3,3,'#ff796d'));
function photoTemplate(){
 return `<div id="postcard">
  ${back('photo-back','返回上一步')}
  <h1 id="pc-title"></h1>
  <div id="pc-mode"></div>
  <div class="pc-frame">
   <div id="pc-view" role="group" tabindex="0" aria-label="拖动画面或用方向键调整镜头">
    <div class="pc-corners"></div>
   </div>
  </div>
  <section id="pc-controls"></section>
  <div id="pc-bottom"></div>
 </div>`;
}
const photoChip=(action,caption,type,on,extra='')=>button('photo-'+action,caption,'pc-chip '+type,'aria-pressed="'+on+'" '+extra);
function photoControls(known,data,focus,profiles){
 const roster=known.map(id=>{
   const k=data.cats.findIndex(c=>c.id===id);
   return photoChip('cat-'+id,catArt(profiles[id].hat,id)+'<span>'+styles[id]+'</span>'+
     (k>=0?'<b>'+(k+1)+'</b>':''),'pc-friend',k>=0);
 }).join('')+(known.length===1?'<span class="pc-invite">认识新伙伴后，<br>可以一起拍照哦！</span>':'');
 const picks=data.cats.map(({id})=>photoChip('pick-'+id,styles[id],'pc-who',focus===id)).join('');
 const pose=data.cats.find(c=>c.id===focus).pose;
 const choices=Object.entries(photoPoses).map(([name,[label]])=>photoChip('pose-'+name,label,'pc-pose',pose===name)).join('');
 const places=Object.entries(photoPlaces).map(([key,title])=>photoChip('place-'+key,'<i></i>'+title,'pc-place pc-'+key,key===data.place)).join('');
 return `<h2>出镜伙伴 <small>${data.cats.length} / 2</small></h2>
  <div class="pc-roster">${roster}</div>
  <h2>摆动作 ${picks}</h2>
  <div class="pc-grid">${choices}</div>
  <h2>拍摄地</h2>
  <div class="pc-grid">${places}</div>`;
}
const photoNames=shot=>shot.cats.map(c=>styles[c.id]).join('和');
function photoBook(shots,index){
 const thumbs=shots.map((s,i)=>photoChip('page-'+i,
   s.cats.map(c=>catArt(c.hat,c.id,c.pose==='nap')).join('')+'<small>'+(i+1)+'</small>',
   'pc-thumbnail pc-'+s.place,i===index,'aria-label="第 '+(i+1)+' 张，'+photoNames(s)+'在'+photoPlaces[s.place]+'"')).join('');
 return '<h2>纪念相册<small>'+shots.length+' / '+photoLimit+'</small></h2>'+
   '<div class="pc-grid pc-book">'+thumbs+'</div>'+
   '<div class="pc-book-tools">'+button('photo-delete','移除这张','white pc-remove')+button('photo-back','返回','white')+'</div>';
}
function photoSummary(data,prompt){
 return '<h2>'+prompt+'</h2><div class="pc-stamp pc-'+data.place+'"><i></i>'+
   '<b>'+photoPlaces[data.place]+'</b></div>'+
   data.cats.map(c=>'<div class="pc-row">'+catArt(c.hat,c.id,c.pose==='nap')+'<b>'+styles[c.id]+'</b> '+photoPoses[c.pose][0]+'</div>').join('');
}

let activePostcard=null;
function postcardAction(action){
 if(action!=='escape'&&!action.startsWith('photo-'))return false;
 if(!activePostcard||mode!=='postcard')return false;
 activePostcard(action==='escape'?'back':action.slice(6));
 return true;
}
function openPostcard(id){
 const book=progress.pals;
 if(!book||typeof THREE==='undefined'||typeof gameRenderer!=='function')return false;
 const known=palIds.filter(k=>book.known.includes(k));
 if(!known.includes(id))return false;
 const shots=readPhotos(progress,known);
 const currentCat=k=>photoCat(k,book.cats[k].hat,book.cats[k].wear);
 const draft=photoCopy({cats:[currentCat(id)],time:.72},known);
 const events=new AbortController();
 let alive=true,renderer,world,render,frame,last=0,gesture=null,focus=id,view='live',index=0,proof=null;
 function dispose(){
   if(!alive)return;
   alive=false;events.abort();gesture=null;
   if(frame!==undefined)cancelAnimationFrame(frame);
   if(globalThis.finishIsland===dispose){globalThis.finishIsland=null;activePostcard=null}
   if(world&&renderer)clearStage(world,renderer);
 }
 function exit(){
   dispose();closePostcard(id);
 }
 function unavailable(){
   if(!alive)return;
   exit();note('摄影棚暂时休息，已存的合影还在。');
 }
 function awake(){
   return alive&&!document.hidden&&(typeof systemActive==='undefined'||systemActive)&&
     (typeof sheet==='undefined'||sheet.hidden);
 }
 const selected=()=>view==='live'?draft:view==='proof'?proof:shots[index];
 function draw(){
   try{render(selected())}
   catch(e){console.warn('合影画面无法绘制',e.message);unavailable()}
 }
 function loop(ms){
   frame=undefined;
   if(!alive||view!=='live')return;
   if(awake()){
     draft.time+=last?Math.min(.06,Math.max(0,(ms-last)/1000)):.016;
     draw();
   }
   last=ms;
   if(alive)frame=requestAnimationFrame(loop);
 }
 function change(next){
   if(frame!==undefined)cancelAnimationFrame(frame);
   frame=undefined;last=0;gesture=null;view=next;
   const restore=document.activeElement?.dataset?.act;
   const s=selected(),full=shots.length>=photoLimit;
   $('postcard').dataset.view=view;
   $('pc-title').textContent={live:'伙伴照相馆',proof:'刚刚拍好',book:'我的合影',remove:'移除照片'}[view];
   const modeButton=$('pc-mode'),controls=$('pc-controls'),bottom=$('pc-bottom');
   modeButton.innerHTML=view==='live'?button('photo-book','相册 '+shots.length+' / '+photoLimit,'white'):
     '<span>只存本机</span>';
   if(view==='live'){
     controls.innerHTML=photoControls(known,draft,focus,book.cats);
     bottom.innerHTML=button('photo-center','回正')+button('photo-zoom',draft.wide?'拉近':'拉远')+
       '<span>拖动画面换角度</span>'+button('photo-snap',photoCameraIcon()+'拍一张','go pc-shutter');
   }else if(view==='proof'){
     controls.innerHTML=photoSummary(s,'留住这一刻')+
       '<p class="pc-message">'+(full?'相册满啦。先移除一张，刚拍好的会留在这里。':'合影只留在这台设备上。')+'</p>';
     bottom.innerHTML=button('photo-back','重拍')+
       (full?button('photo-book','整理相册','go'):button('photo-save','存进相册','go'));
   }else if(view==='book'){
     controls.innerHTML=photoBook(shots,index);
     const name='<span>'+photoNames(s)+'　·　'+photoPlaces[s.place]+'</span>';
     bottom.innerHTML=shots.length===1?name:button('photo-prev','‹','round','aria-label="上一张"')+
       name+button('photo-next','›','round','aria-label="下一张"');
   }else{
     controls.innerHTML=photoSummary(s,'移除这张合影？')+'<p class="pc-message">移除后无法找回。</p>';
     bottom.innerHTML=button('photo-back','取消')+button('photo-confirm','确定移除','white pc-remove');
   }
   if(restore&&/^photo-[a-z0-9-]+$/.test(restore)){
     const target=view==='remove'?bottom.querySelector('button'):$('postcard').querySelector('[data-act="'+restore+'"]');
     target?.focus({preventScroll:true});
   }
   draw();
   if(alive&&view==='live'&&!reduce)frame=requestAnimationFrame(loop);
 }
 function persist(){
   progress.photos=shots;
   save();
   if(typeof noSave!=='undefined'&&noSave)note('设备保存失败，这次更改可能不会保留。');
 }
 function turn(yaw,tilt){
   draft.yaw=photoBound(yaw,-.68,.68);draft.tilt=photoBound(tilt,.19,.55,.34);
   if(reduce)draw();
 }
 function action(op){
   if(!alive)return;
   if(op==='back'){
     if(view==='remove')change('book');
     else if(view==='book')change(proof?'proof':'live');
     else if(view==='proof'){proof=null;change('live')}
     else exit();
     return;
   }
   if(!awake())return;
   if(op==='book'&&(view==='live'||view==='proof')){
     if(!shots.length){note('拍一张，放进相册吧！');return}
     index=0;change('book');return;
   }
   if(view==='remove'){
     if(op==='confirm'){
       shots.splice(index,1);persist();sound.play('back');
       index=Math.max(0,Math.min(index,shots.length-1));
       change(shots.length?'book':proof?'proof':'live');
     }
     return;
   }
   if(view==='book'){
     if(op==='delete'){change('remove');return}
     if(op==='prev'||op==='next')index=(index+shots.length+(op==='next'?1:-1))%shots.length;
     else if(/^page-\d+$/.test(op)&&Number(op.slice(5))<shots.length)index=Number(op.slice(5));
     else return;
     change('book');sound.play('tap');return;
   }
   if(view==='proof'){
     if(op!=='save')return;
     if(shots.length>=photoLimit){note('相册满了，先移除一张吧。');return}
     const kept=proof;proof=null;shots.unshift(kept);index=0;
     persist();
     for(const c of kept.cats)if(!book.photographed?.includes(c.id))globalThis.petEvent?.('photo',{id:c.id});
     sound.play('bloom');change('book');return;
   }
   if(op==='snap'){
     proof=photoCopy(draft,known);
     sound.play('drop',5);change('proof');return;
   }
   const [part,value]=op.split('-');
   if(part==='cat'&&known.includes(value)){
     const i=draft.cats.findIndex(c=>c.id===value);
     if(i>=0){
       if(draft.cats.length===1){note('至少留一位伙伴哦。');return}
       draft.cats.splice(i,1);focus=draft.cats[0].id;
     }else{
       if(draft.cats.length>=2){note('最多两位，点选中的伙伴可以换人。');return}
       draft.cats.push(currentCat(value));focus=value;
     }
   }else if(part==='pick'&&draft.cats.some(c=>c.id===value))focus=value;
   else if(part==='pose'&&Object.hasOwn(photoPoses,value))draft.cats.find(c=>c.id===focus).pose=value;
   else if(part==='place'&&Object.hasOwn(photoPlaces,value))draft.place=value;
   else if(op==='center')turn(0,.34);
   else if(op==='zoom')draft.wide=!draft.wide;
   else return;
   change('live');sound.play(part==='pose'?'meow':'tap');
 }
 try{
   renderer=gameRenderer();world=new THREE.Scene();render=photoStudio(world,renderer);
   swap('postcard',photoTemplate());
   globalThis.finishIsland=dispose;activePostcard=action;
   const glass=$('pc-view'),options={signal:events.signal};
   glass.prepend(renderer.domElement);
   renderer.domElement.addEventListener('webglcontextlost',unavailable,options);
   glass.onpointerdown=e=>{
     if(!awake()||view!=='live'||gesture)return;
     gesture={id:e.pointerId,x:e.clientX,y:e.clientY,yaw:draft.yaw,tilt:draft.tilt};
     glass.setPointerCapture(e.pointerId);
   };
   glass.onpointermove=e=>{
     if(gesture?.id!==e.pointerId||!awake())return;
     const b=glass.getBoundingClientRect();
     turn(gesture.yaw+(gesture.x-e.clientX)*2.04/b.width,gesture.tilt+(e.clientY-gesture.y)*.83/b.height);
   };
   glass.onpointerup=glass.onpointercancel=glass.onlostpointercapture=e=>{
     if(gesture?.id===e.pointerId)gesture=null;
   };
   document.addEventListener('visibilitychange',()=>{
     last=0;gesture=null;
     if(!document.hidden&&(view!=='live'||reduce))draw();
   },options);
   glass.onkeydown=e=>{
     if(!awake())return;
     const keys={ArrowLeft:[-.09,0],ArrowRight:[.09,0],ArrowUp:[0,.05],ArrowDown:[0,-.05]};
     const d=keys[e.code];
     if(view==='book'&&d?.[0])action(d[0]<0?'prev':'next');
     else if(view!=='live')return;
     else if(d)turn(draft.yaw+d[0],draft.tilt+d[1]);
     else if(e.code==='Space'&&!e.repeat)action('snap');
     else return;
     e.preventDefault();
   };
   change('live');
   if(alive)guide('postcard');
   return alive;
 }catch(e){
   console.warn('无法打开合影',e.message);
   if(globalThis.finishIsland===dispose)exit();else dispose();
   return false;
 }
}
