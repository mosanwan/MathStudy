// 道具只在这次三岛场景首次按绝招时创建，之后复用；离场由 clearStage 一起释放。
function moveProps(T,world,mesh,sphere,id,color){
 const group=new T.Group();world.add(group);
 const bead=(g,c,x,y,z,r,h=r,w=r,unlit=false)=>mesh(sphere,c,x,y,z,r,h,w,unlit,g);
 const loop=new T.TorusGeometry(1,.067,7,40),star=makePetalTrail(T,3);
 const hoop=(parent,c,k)=>mesh(loop,c,0,0,0,k,k,k,true,parent);
 function build(){
   const floor=hoop(group,color,id==='peach'?1.38:1.02);
   floor.rotation.x=-Math.PI/2;
   const g=new T.Group();group.add(g);
   const spark=(x,y,z,r,c=0xffd340)=>{const m=mesh(star,c,x,y,z,r,r,r,true,g);m.rotation.x=-.78;return m};
   if(id==='ginger'){
     hoop(g,0xff9b15,1.15);hoop(g,0xfff2a9,1.02);
     spark(0,1.09,0,.29,0xffed5e);spark(-1.11,0,0,.17,0xffffff);spark(1.11,0,0,.17,0xffffff);
   }else if(id==='milk'){
     bead(g,0x27bffd,0,0,0,.61,.45,.39);
     bead(g,0xfffbd5,.04,-.14,.05,.53,.34,.36);
     for(const k of [-1,1])bead(g,0xffbc28,-.59,k*.122,0,.31,.15,.12).rotation.z=k*-.47;
     bead(g,0x472939,.29,.075,.31,.083);bead(g,0xffffff,.32,.104,.37,.026);
     bead(g,0x36a8ef,-.17,-.02,.36,.19,.109,.09);spark(-.03,.74,0,.21);
   }else if(id==='silver'){
     const box=new T.BoxGeometry();
     mesh(box,0xb95426,0,-.08,0,1.6,.83,1,false,g);
     mesh(box,0xffb425,0,.48,0,1.68,.35,1.08,false,g);
     for(const s of [-1,1])mesh(box,0xffda43,s*.57,.05,0,.17,1.09,1.07,false,g);
     mesh(box,0xffe776,0,.17,.55,.36,.41,.13,true,g);
     bead(g,0x805132,0,.22,.64,.072,.125,.062);spark(0,1.16,0,.42);
   }else if(id==='snow'){
     for(let j=-1;j<=1;j++)bead(g,j?0xe4f6ff:0xffffff,j*.39,-.55,0,.44,j?.26:.39,.33,true);
     spark(0,.06,.12,.55,0xc88a2a);spark(0,.1,.18,.46,0xffe147);
   }else if(id==='mocha'){
     const shell=bead(g,0x5cd9ff,0,0,0,.85,.85,.85,true);
     shell.material=new T.MeshBasicMaterial({color:0x49ceff,transparent:true,opacity:.56,depthWrite:false});
     hoop(g,0xd1fcff,.83).rotation.x=-.73;
     bead(g,0xffffff,-.35,.63,.27,.18,.085,.15,true);
     spark(.16,.03,.16,.31,0xffee85);
   }else if(id==='peach'){
     for(const k of [-1,1]){
       bead(g,0xff4467,k*.31,0,0,.36,.39,.37);bead(g,0xffedde,k*.31-.09,.21,.25,.084);
       bead(g,0x4b8b47,k*.16,.5,0,.044,.39,.041).rotation.z=k*.4;
     }
     bead(g,0x72bf43,.24,.81,0,.33,.109,.15).rotation.z=.28;
   }else{
     hoop(g,0xf5e2ff,.93).rotation.x=-.73;
     spark(0,0,0,.83,0x7241c1);spark(0,.04,.04,.69,0xc494ff);spark(0,.075,.08,.35,0xfff080);
   }
   return {floor,g};
 }
 const props=Array.from({length:id==='silver'?1:3},build);
 const orbit=Array.from({length:14},(_,i)=>{
   const m=mesh(star,i%3===0?0xfff8c1:i%3===1?color:0xffbb4e,0,0,0,.18,.18,.18,true,group);
   m.rotation.x=-.82;return m;
 });
 const wave=hoop(group,id==='mocha'?0x68ecff:color,1);
 wave.rotation.x=-Math.PI/2;
 let pulse=-5;
 return (s,pos,land,friend)=>{
   group.visible=!s.ended;
   if(s.ended)return;
   const time=s.age;
   for(const o of s.targets){
     const {floor,g}=props[o.i];
     floor.visible=g.visible=!o.hit;
     if(o.hit)continue;
     floor.position.set(o.x,.085,o.z);
     floor.scale.setScalar((id==='peach'?1.38:1.02)*s.reach);
     g.position.set(o.x,o.h,o.z);
     if(id==='milk')g.rotation.z=.23*Math.sin(time*5);
     if(id==='ginger')g.rotation.y=.38*Math.sin(time*1.2+o.i);
     if(id==='silver')g.rotation.y=.24*Math.sin(time*2);
     if(!reduce&&id!=='peach')g.scale.setScalar(1+.055*Math.sin(time*4+o.i));
   }
   if(time<.06||land&&id==='mocha'){pulse=time;wave.position.set(pos.x,.15,pos.z)}
   wave.visible=!reduce&&time-pulse<.55;
   if(wave.visible)wave.scale.setScalar((.3+(time-pulse)*4.7)*s.reach);
   for(let i=0;i<orbit.length;i++){
     const m=orbit[i],a=time*2.43+i*2.4;
     m.visible=!reduce;
     if(reduce)continue;
     const other=s.duo&&friend&&i%2===0;
     const p=other?friend:pos;
     const r=1.15+Math.max(0,1-time)*1.8;
     m.position.set(p.x+Math.sin(a)*r,p.y+.26+(i%4)*.23+.14*Math.sin(a*3),p.z+Math.cos(a)*r);
     m.scale.setScalar(.105+.06*Math.sin(time*5+i)+(other?.06:0));
     m.rotation.z=a;
   }
 };
}
// 每只猫单独冷却，打开手账、进出小屋不会刷新计时。
const moveRest=new Map();
function moveHud(){
 const m=catMoves[progress.style];
 const skin='style="--mv:'+m.color+';--deep:'+m.dark+'"';
 return '<button id="move-btn" '+skin+' aria-label="释放绝招 '+m.name+'"><i>'+moveIcon(progress.style)+'</i><b>'+m.name+'</b>'+
   '<small>Lv.'+powerBook.rank(progress,progress.style).level+'</small></button>'+
   '<div id="mv-panel" '+skin+' hidden><b></b><span></span><em></em></div><div id="mv-way" hidden '+skin+'>➤</div>'+
   '<div id="mv-done" hidden role="status"></div>';
}
function islandMoves({world,mesh,sphere,pos,project,sparks,night}){
 const id=progress.style,m=catMoves[id],color=Number('0x'+m.color.slice(1));
 const button=$('move-btn'),caption=button.querySelector('b'),panel=$('mv-panel'),way=$('mv-way'),done=$('mv-done');
 const title=panel.querySelector('b'),tip=panel.querySelector('span'),score=panel.querySelector('em');
 const rank=powerBook.rank(progress,id);
 let s=null,draw=null,hold=0,pose='',poseAge=0,last='';
 function tickButton(){
   const rest=Math.max(0,((moveRest.get(id)||0)-performance.now())/1000);
   const time=s?s.seconds-s.age:rest;
   const label=time>0?Math.ceil(time)+' 秒':m.name;
   const state=(s?'play':'rest')+label;
   if(last!==state){
     last=state;caption.textContent=label;button.disabled=!!s||rest>0;
     button.setAttribute('aria-label',m.name+(s?'，挑战剩余 '+label:rest?'，冷却 '+label:'，释放绝招'));
     button.classList.toggle('waiting',!s&&rest>0);
     button.style.setProperty('--time',100*(s?time/rank.seconds:1-rest/rank.cool)+'%');
   }
   return rest;
 }
 function start(){
   if(s||tickButton()||document.hidden||!systemActive||mode!=='island'||!sheet.hidden)return;
   s=powerBook.start(progress,pos);
   hold=0;done.textContent='';
   panel.hidden=false;done.hidden=true;
   scene.classList.add('mv-playing');
   title.textContent=s.duo?s.duo[2]:m.name;
   tip.textContent=m.tip;
   score.textContent='0 / '+s.targets.length;
   pose=m.pose;poseAge=0;tickButton();
   sound.play('move',palIds.indexOf(id));
   if(s.duo)sound.play('tandem');
   guide('move'+id[0].toUpperCase()+id.slice(1));
   sparks(pos.x,pos.z);
   if(!draw)draw=moveProps(THREE,world,mesh,sphere,id,color);
   draw(s,pos,false,null);
 }
 function finish(){
   const won=s.count===s.targets.length;
   for(const o of s.targets)o.hit=true;
   draw(s,pos,false,null);
   moveRest.set(id,performance.now()+rank.cool*1000);
   pose=won?'cheer':'wave';poseAge=0;
   const name=s.duo?s.duo[2]:m.name;
   done.textContent=won?name+' · 成功啦！':'再试一次吧！';
   const line=document.createElement('small');
   if(won){
      const prize=powerBook.prize(progress,localDay());
      line.textContent=save()?(prize.loot.join('　')||'背包满了，去厨房做点心吧'):'暂时无法保存进度';
      sound.play('win');sparks(pos.x,pos.z);
      if(prize.sand)talk('moveDone');
   }else{
     line.textContent='已完成 '+s.count+' / '+s.targets.length+'　'+rank.cool+' 秒后可以再玩';
     sound.play('hint');talk('moveRetry');
   }
   done.append(line);done.hidden=false;hold=2.6;
   way.hidden=panel.hidden=true;scene.classList.remove('mv-playing');
   guide(night?'moonlit':'world',false);
   s=null;
 }
 function step(dt,land,rush,friend){
   if(hold>0){hold-=dt;if(hold<=0)done.hidden=true}
   poseAge+=dt;
   if(s){
     const hits=powerBook.step(s,dt,pos,{land,rush},friend);
     draw(s,pos,land,friend);
     if(hits.length){
        hits.forEach(o=>sparks(o.x,o.z));
        score.textContent=s.count+' / '+s.targets.length;
        sound.play('drop',2+s.count);
     }
     if(s.ended)finish();
     else{
       let nearest=null,dist=Infinity;
       for(const o of s.targets)if(!o.hit){
         const d=Math.hypot(pos.x-o.x,pos.z-o.z);
         if(d<dist){dist=d;nearest=o}
       }
       const [x,y]=project(nearest.x,.4,nearest.z);
       way.hidden=x>72&&x<1128&&y>176&&y<617;
       if(!way.hidden)way.style.transform='translate('+clamp3(x-25,32,1104)+'px,'+clamp3(y-25,191,554)+'px) rotate('+Math.atan2(y-375,x-600)+'rad)';
     }
   }
   tickButton();
 }
 button.onpointerdown=e=>{e.preventDefault();start()};
 button.onclick=e=>{if(!e.detail)start()};
 tickButton();
 return {start,step,get active(){return s},get pose(){
    if(!pose||poseAge>(pose==='cheer'?2.55:1.25))return null;
    const duration={sniff:2.8,hunt:4.2,wave:2.4,beg:3.2,hello:2.4,pounce:1.4,surprised:1.6};
    return {action:pose,age:poseAge*(duration[pose]||1.25)/1.25};
 }};
}
