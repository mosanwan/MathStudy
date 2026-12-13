// 伙伴手账。所有外观都能试穿，只有已获得的物品会保存。
let albumFrom='home';
function returnAlbum(){
 if(albumFrom==='island'&&openIsland(-1))return;
 if(albumFrom==='garden'){garden();return}
 home();
}
function closePostcard(id){
 mode='album';openAlbum(false,id);
}
function openAlbum(wardrobe=false,focus=progress.style){
 if(mode!=='album')albumFrom=mode;
 let id=palIds.includes(focus)?focus:progress.style,tab=wardrobe?'dress':'friend';
 let live=true,frame,last=0,t=0,lookAt=0,preview,previewHat,activeModel;
 let doing='hello',started=0,yaw=0,dragging=null,control,ready=false,order=0;
 const world=typeof THREE!=='undefined'?new THREE.Scene():null;
 let renderer,camera,frills;
 const a=progress.pals;
 const dressIcon=(key)=>{
    if(key==='none')return svg('0 0 70 58',line('M17 30H53','#905747',6));
    const swatch={
      tie:line('M10 22Q35 45 61 22','#7dabc9',8)+path('M34 25L14 11Q5 13 10 39L33 32L56 42Q66 36 57 11Z','#dd667f')+oval(34,28,8,9,'#ffce59'),
      scarf:path('M38 24L59 48L44 55L26 33Z','#cf5263')+line('M13 18Q35 36 57 18','#df4849',19)+line('M14 16Q35 34 56 16','#fff3d8',4),
      bag:line('M24 21V13Q35 -1 46 13V21','#88483a',6)+'<rect x="13" y="14" width="44" height="40" rx="12" fill="#ffa84e" stroke="#9d583c" stroke-width="4"/>'+line('M17 30Q35 40 53 30','#9d583c',3)+oval(35,34,6,6,'#ffed95'),
      cape:path('M20 8Q35 17 50 8L66 47Q38 61 4 47Z','#7052ad')+line('M8 46Q35 55 62 46','#ffc868',4)+path('M35 14L40 23L50 24L42 31L44 41L35 36L26 41L28 31L20 24L30 23Z','#ffe57e')
    };
    return svg('0 0 70 58',swatch[key]||'');
 };
 function spotlight(){
   if(!world)return;
   try{
    const T=THREE;
    renderer=gameRenderer();
    camera=new T.OrthographicCamera(-3.12,8.88,3.75,-3.75,.1,60);
    camera.position.set(0,5.35,13);camera.lookAt(0,1.18,0);
    world.background=new T.Color(0xa0e5ee);
    world.add(new T.HemisphereLight(0xfffdf3,0xffdfcf,2.15));
    const key=new T.DirectionalLight(0xfffbef,2.1);key.position.set(-3,6,4);world.add(key);
    const unit=new T.SphereGeometry(1,24,14),mats=new Map();
    function draw(geo,c,x,y,z,sx=1,sy=1,sz=1){
      if(!mats.has(c))mats.set(c,new T.MeshLambertMaterial({color:c}));
      const o=new T.Mesh(geo,mats.get(c));o.position.set(x,y,z);o.scale.set(sx,sy,sz);world.add(o);return o;
    }
    const plate=(r,h,c,y)=>draw(new T.CylinderGeometry(r,r,h,60),c,0,y,0);
    plate(18,.15,0x99daaa,-.82);
    plate(2.45,.5,0xd17370,-.45);plate(2.49,.15,0xffb771,-.177);
    plate(2.4,.17,0xffe4a4,-.038);
    draw(unit,0xeab181,0,.05,0,1.27,.017,.85);
    for(let n=0;n<24;n++){
      const b=n*Math.PI/12;draw(unit,n%2?0xffc778:0xfff2d3,Math.sin(b)*2.43,-.38,Math.cos(b)*2.43,.15,.12,.15);
    }
    for(let n=0;n<14;n++){
      draw(unit,n%2?0x78c4af:0x8ad5b3,-6+n,0,-5.5-(n%2),1.8,1.2+(n*7%5)*.35,1.8);
      draw(unit,n%2?0xffadc2:0xffc9bf,-5+n,.73,-3.5-(n%3)*.34,.87,.77,.78);
    }
    for(const s of [-1,1]){
      draw(new T.CylinderGeometry(.21,.27,4,10),0xb57958,s*2.87,1.1,-2.4);
      for(let n=0;n<6;n++)draw(unit,n%2?0xfca9bd:0xffc7bf,s*(2.85+n%2*.6),3.65+(n%3)*.45,-2.4+n*.11,.95,.79,.82);
    }
    frills=Array.from({length:20},(_,i)=>draw(unit,i%2?0xfff8ea:0xffcbdb,0,0,0,.067,.03,.05));
    ready=true;
   }catch{ready=false}
 }
 function setPose(action='hello'){
   doing=action;started=t;
 }
 function mannequin(){
   const look=a.cats[id],hat=previewHat??look.hat,wear=preview??look.wear;
   if(!ready){$('cast-fallback').innerHTML=catArt(hat,id);return}
   if(activeModel){world.remove(activeModel.root);clearStage(activeModel.root,renderer)}
   activeModel=makeKitten3D(id,hat,wear==='none'?'':wear);
   activeModel.root.scale.setScalar(1.55);activeModel.root.position.y=.075;
   world.add(activeModel.root);yaw=0;setPose('hello');
 }
 function strip(){
   $('cast-strip').innerHTML=palIds.map(key=>{
     const g=inviteGoal(progress,key);
     const extra=g.known?'<small>'+(a.helper===key?'同行':'♥ '+bondLevel(a.cats[key].love))+'</small>':g.ready?'<small class="waiting">来啦</small>':icon('lock');
     return button('cast-'+key,catArt(g.known?a.cats[key].hat:'',key)+'<span>'+styles[key]+'</span>'+extra,
        'cast-tile '+(g.known?'':g.ready?'arrival':'mystery'),'aria-pressed="'+(id===key)+'" aria-label="查看'+styles[key]+'"');
   }).join('');
 }
 function card(){
   const p=catKinds[id],state=inviteGoal(progress,id),cur=progress.style===id,cat=a.cats[id],lv=bondLevel(cat.love);
   const marks=totalBond(a);
   const moves=state.known&&typeof powerBook!=='undefined';
   const rank=moves&&powerBook.rank(progress,id);
   const canRaise=rank&&rank.cost&&cat.love>=rank.love&&progress.moves.sand>=rank.cost;
   const head='<div class="cast-name"><b>'+styles[id]+'</b><span>'+p.kind+' · '+p.temper+'</span>'+
    (moves&&tab!=='dress'?button('cast-move',moveIcon(id)+(canRaise?'绝招 ↑':'绝招'),'mv-tab'):'')+'</div>';
   const bar='<div class="cast-love">'+many(5,i=>'<i class="'+(i<lv?'full':'')+'">♥</i>')+'<b>'+bondTitles[lv-1]+'</b>'+
    '<span class="meter"><em style="width:'+(lv===5?100:100*(cat.love-bondStages[lv-1])/(bondStages[lv]-bondStages[lv-1]))+'%"></em></span>'+
    '<small>'+(lv===5?'满心':cat.love+' / '+bondStages[lv])+'</small></div>';
   let content='';
   const play=button('cast-pick',cur?'一起出发':('带上'+styles[id]),'go');
   if(state.known&&tab==='dress'){
     const hatsHtml=Object.entries(hats).map(([key,name])=>{
       const on=(previewHat??cat.hat)===(key==='none'?'':key);
       const text=totals()<needed[key]?'需 '+needed[key]+' 爪印':name;
       return button('fit-hat-'+key,catArt(key,id)+'<small>'+text+'</small>','fit-choice','aria-pressed="'+on+'"');
     }).join('');
     const wearHtml=Object.entries(clothes).map(([key,[name,level]])=>
       button('fit-wear-'+key,dressIcon(key)+'<small>'+(marks<level?'♥ '+level:name)+'</small>','fit-choice','aria-pressed="'+((preview??cat.wear)===key)+'"')
     ).join('');
     const hatKey=(previewHat??cat.hat)||'none',cloth=clothes[preview??cat.wear];
     let text='全家亲密度 '+marks+'　累计爪印 '+totals();
     if(needed[hatKey]>totals())text='再收集 '+(needed[hatKey]-totals())+' 枚爪印就能戴啦';
     else if(cloth[1]>marks)text='全家亲密度还差 '+(cloth[1]-marks)+'，可以先试穿';
     content='<h3>头饰</h3><div class="hat-grid">'+hatsHtml+'</div><h3>衣服</h3><div class="outfit-grid">'+wearHtml+
       '</div><p class="cast-explain">'+text+'</p><div class="cast-actions">'+button('cast-info','看档案')+button('cast-apply','穿好啦','go')+'</div>';
   }else if(state.known&&tab==='grow'){
     const items=[
       [4,p.skill,'学会自己的本领'],
       [10,'喵喵召集','在小岛上呼唤星星和食材'],
       [19,'随行搭档','陪别的小猫出门，共享本领'],
       [30,'星花足迹','跑跳时撒下彩色星花']
     ];
     const rows=items.map(([v,name,effect])=>'<div class="cast-stage '+(cat.love>=v?'earned':'')+'"><b>'+
        (cat.love>=v?'✓':'♥ '+v)+'</b><strong>'+name+'</strong><small>'+effect+'</small></div>').join('');
     content=bar+rows+'<div class="cast-actions">'+button('cast-info','看档案')+
       button('cast-help',a.helper===id?'取消随行':'设为搭档','go',cat.love<19?'disabled':'')+'</div>';
   }else if(state.known){
     const skill=lv>1?p.effect:'亲密到 4 就能学会。'+p.effect;
     const food=dishes[p.favorite].name;
     content=bar+
       '<div class="cast-text"><h3>'+icon(lv>1?'paw':'lock')+p.skill+'</h3><p>'+skill+'</p></div>'+
       '<div class="cast-taste"><b>最爱 · '+food+'</b>'+button('cast-food','去做点心','white')+'</div>'+
       '<div class="cast-actions">'+button('cast-dress','换装')+button('cast-grow','成长')+play+'</div>';
   }else{
     const rows=state.steps.map(([line,n,goal])=>'<div class="cast-step"><span>'+line+'</span><b>'+(n>=goal?'完成':n+' / '+goal)+'</b></div>').join('');
     const focus=state.steps.find(([,n,limit])=>n<limit);
     content='<div class="cast-text"><h3>'+icon('paw')+p.skill+'</h3><p>'+p.effect+'</p></div><h3>'+(state.ready?'新朋友在等你':'怎么遇见它？')+'</h3><div>'+rows+
       '</div><div class="cast-actions">'+(state.ready?button('cast-invite','迎接'+styles[id],'go'):button('seek-'+focus[3],'去找线索'+icon('arrow'),'go'))+'</div>';
   }
   $('cast-card').innerHTML=tab==='move'&&moves?moveCard(progress,id):head+content;
   $('cast-camera').hidden=!state.known||typeof openPostcard!=='function';
   $('cast-speech').textContent=tab==='grow'?(a.helper===id?'带别的小猫出发，我会跟在后面！':'一起玩、摸摸头、吃点心，都会长心心！'):state.ready&&!state.known?'一起去冒险好吗？':p.tag;
   $('cast-counter').textContent='伙伴  '+a.known.length+' / '+palIds.length;
   if(tab==='move')$('cast-speech').textContent=progress.moves.day===localDay()&&progress.moves.cleared[id]?
     '今天拿过星砂啦，再玩还能收食材！':'每天首次过关、钓鱼成功都送星砂！';
 }
 function refresh(){
   preview=undefined;previewHat=undefined;
   strip();card();mannequin();
 }
 function introduce(){
   const part=id[0].toUpperCase()+id.slice(1);
   guide((id==='ginger'||!a.known.includes(id)?'p':'skill')+part);
 }
 function action(name){
    if(name==='escape'||name==='cast-exit'){
      if(tab==='dress'||tab==='grow'||tab==='move'){tab='friend';refresh();guide('album',false)}else returnAlbum();
      return true;
    }
    if(name.startsWith('fit-')){
      const [,which,key]=name.split('-');
      if(which==='hat')previewHat=key==='none'?'':key;
      else preview=key;
      mannequin();if(which==='wear')yaw=-1.8;
      card();sound.play('tap');return true;
    }
    if(name.startsWith('seek-')){
      const dest=name.slice(5);
      if(dest==='roam'){returnToIsland=false;act('roam')}
      else if(dest==='kitchen')openKitchen('album');
      else{if(albumFrom==='island')returnToIsland=true;act(dest)}
      return true;
    }
    if(!name.startsWith('cast-'))return false;
    const op=name.slice(5);
    if(op==='move'&&a.known.includes(id)){
      tab='move';card();setPose(catMoves[id].pose);guide('moveBook');sound.play('move',palIds.indexOf(id));return true;
    }
    if(tab==='move'&&op==='raise'){
      if(!powerBook.upgrade(progress,id,save)){note('还没升级，请检查星砂、亲密度和存储');return true}
      card();setPose('cheer');sound.play('win');burst(310,294,35,175);
      tellPal(catMoves[id].name+' 升到 Lv.'+powerBook.rank(progress,id).level+' 啦！',true);return true;
    }
    if(tab==='move'&&op.startsWith('team-')){
      const key=op.slice(5);
      if(tandemMoves.some(([a,b])=>a===id&&b===key||b===id&&a===key)&&chooseHelper(progress,key)){
         save();strip();card();setPose('wave');sound.play('tandem');
         tellPal(a.helper===key?'带上'+styles[id]+'上岛，绝招会自动变成合招！':'取消随行啦');
      }
      return true;
    }
    if(tab==='move'&&op==='try'&&changePal(progress,id)){
      save();returnToIsland=false;
      if(!openIsland(-1,true))note('暂时不能打开小岛');
      return true;
    }
    if(palIds.includes(op)){id=op;tab='friend';refresh();introduce();sound.play('tap');return true}
    if(['info','dress','grow'].includes(op)){tab=op;refresh();guide(op==='dress'?'dress':op==='grow'?'grow':'album',op!=='info');sound.play('tap');return true}
    if(op==='help'&&chooseHelper(progress,id)){
      save();strip();card();setPose('wave');sound.play('meow');
      if(a.helper===id)talk('sidekick');
      tellPal(a.helper===id?styles[id]+'会陪其他小猫出发啦':'取消随行啦');return true;
    }
    if(op==='photo'&&a.known.includes(id)){if(!openPostcard(id))note('暂时无法打开摄影棚');return true}
    if(op==='food'){changePal(progress,id);save();openKitchen('album');return true}
    if(op==='invite'&&adoptPal(progress,id)){
      changePal(progress,id);save();refresh();setPose('cheer');
      burst(307,285,39,236);sound.play('win');talk('helloKitten');
      tellPal(styles[id]+'加入小岛啦！',true);return true;
    }
    if(op==='pick'&&changePal(progress,id)){
      save();sound.play('meow');
      if(albumFrom==='garden')garden();
      else if(!openIsland(-1))home();
      return true;
    }
    if(op==='apply'){
      const cur=a.cats[id],key=preview??cur.wear,newHat=previewHat??cur.hat;
      if(needed[newHat||'none']>totals()||clothes[key][1]>totalBond(a)){
        note('再一起冒险，就能带回家啦');sound.play('hint');return true;
      }
      cur.hat=newHat;cur.wear=key;
      if(id===progress.style)progress.hat=newHat;
      save();strip();card();setPose('wave');yaw=0;
      sound.play('bloom');burst(304,229,14,121);tellPal('已为'+styles[id]+'换好装啦');
    }
    return true;
 }
 const template=back('cast-exit','返回')+
   button('cast-photo','合影','white mini','id="cast-camera" hidden')+
   '<span id="cast-counter"></span><div id="cast-fallback"></div><p id="cast-speech"></p>'+
   '<div id="mannequin" aria-label="转动小猫，看看新装扮"></div>'+
   '<section id="cast-card"></section><nav id="cast-strip"></nav>';
 swap('album',template);spotlight();
 if(ready)scene.prepend(renderer.domElement);
 globalThis.castAction=action;control=$('mannequin');
 control.onpointerdown=e=>{
    if(dragging)return;
    dragging={finger:e.pointerId,x:e.clientX,start:e.clientX};
    control.setPointerCapture(e.pointerId);
 };
 control.onpointermove=e=>{
    if(dragging?.finger!==e.pointerId)return;
    yaw+=(e.clientX-dragging.x)*8/scene.getBoundingClientRect().width;
    lookAt=Math.sign(e.clientX-dragging.x);dragging.x=e.clientX;
 };
 control.onpointerup=e=>{
    if(dragging?.finger!==e.pointerId)return;
    if(Math.abs(dragging.start-e.clientX)<8){
      const actions=['rub','cheer','roll','knead','groom','beg','stretch'];
      setPose(actions[order++%actions.length]);sound.play('meow');burst(307,266,9,105);
    }
    dragging=null;lookAt=0;
 };
 control.onpointercancel=control.onlostpointercapture=()=>{dragging=null;lookAt=0};
 globalThis.finishIsland=()=>{
   live=false;globalThis.castAction=null;cancelAnimationFrame(frame);globalThis.finishIsland=null;
   if(ready)clearStage(world,renderer);
 };
 refresh();
 if(wardrobe)guide('dress');
 else if(!a.known.includes(id)&&inviteGoal(progress,id).ready)guide('helloKitten');
 else guide('album');
 function render(now){
   if(!live||!ready)return;
   const dt=last?Math.min(.06,(now-last)/1000):.016;last=now;
   if(!document.hidden&&systemActive){
     t+=dt;
     if(!dragging&&Math.abs(yaw)>.01&&t-started>2.5)yaw*=Math.exp(-dt*2);
     if(t-started>5.6)setPose(catKinds[id].rest[Math.floor(t/5.6)%6]);
     activeModel.root.rotation.y=yaw+.098*Math.sin(t);
     activeModel.update(t,0,0,false,0,{action:doing,age:t-started,lookX:lookAt||Math.sin(t*1.72)*.4,lookY:0});
     if(!reduce)frills.forEach((o,i)=>{
       o.position.set(-3+i*.48+Math.cos(t+i)*.57,5.5-(t*.59+i*4.4)%6,Math.sin(i*2.91)*1.72+.4);
       o.rotation.set(i+t,i,.7*t);
     });
     renderer.render(world,camera);
   }
   frame=requestAnimationFrame(render);
 }
 render(performance.now());
}
