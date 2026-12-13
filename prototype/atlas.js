let flatAtlas=false;
function atlas(flat=mode==='book'&&flatAtlas){
 flatAtlas=!!flat;
 resetDay();
 const night=progress.night&&progress.festival===3;
 const launch=(id,name,x,y,hint='',gold=false)=>button('visit-'+id,
    '<b>'+name+'</b>'+(hint?'<small>'+hint+'</small>':'')+icon('arrow'),
    'atlas-node '+(gold?'gold':''),'style="left:'+x+'px;top:'+y+'px"');
 const stars=key=>'★ '+gameStars(progress[key])+' / 9';
 const bridges=many(2,i=>'<g transform="translate('+(345+i*384)+' 357)">'+
   line('M0 2L132 2','#a66544',32)+many(8,j=>line('M'+(j*17)+' -15v27','#ffd383',13))+'</g>');
 const isles=many(3,i=>'<g transform="translate('+(215+385*i)+' 355)">'+put('islet',0,0,.96)+
   put('tree',-109,7,.76,-9)+put('tree',108,7,.63,9)+
   (i===0?put('lotus',-35,3,1.34)+put('lotus',41,15,1)+put('lotus',26,-22,.91):
    i===1?put('house',0,3,.63):put('tower',14,-5,1)+put('twig',-46,3,1.28))+
    '<path d="M0 37Q26 55 0 106" fill="none" stroke="#fafffc" stroke-width="6" stroke-dasharray="3 15" stroke-linecap="round"/></g>');
 const day=progress.festival===3?button('visit-sky',night?'☀ 白天':'☾ 夜游','white atlas-sky'):'';
 const bg=many(89,i=>oval(i*289%1200,72+i*211%685,6+13*(i%3),2+i%2,night?'#9cefff55':'#faffff80'))+
    many(13,i=>put('pad',(i*437+15)%1200,413+(i*295%311),.19+i%4*.057,i*227))+
    bridges+isles+put('cloud',205,101,.56)+put('cloud',1039,109,.51);
 swap('atlas',svg('0 0 1200 750',bg)+back(flat?'menu':'roam',flat?'回首页':'回小岛')+
  '<h1>小岛地图</h1>'+day+(progress.grade===2?button('book','探险手册','go bk-atlas'):'')+
  launch('map','荷花湾',215,179,progress.done+' / 3')+
  launch('festival','星灯夜市',600,179,progress.festival+' / 3')+
  launch('fish','钓鱼副本',985,179,'还剩 '+leftToday()+' 次')+
  launch('beach','芦苇滩',215,492,stars('beach'))+
  launch('garden','猫咪小屋',600,492,'爪印 '+paws())+
  launch('ferry','莲蓬渡船',985,492,stars('ferry'))+
  launch('park','喵喵游乐场',600,647,'玩偶机 · 保龄赛 · 游园会',true)+
  '<div class="atlas-me" style="left:'+(roaming.x< -10?215:roaming.x>10?985:600)+'px">'+companion()+'</div>');
 scene.classList.toggle('atlas-night',night);guide('atlas');
}
function visitAtlas(id){
 if(id==='sky'&&progress.festival===3){progress.night=!progress.night;save();if(flatAtlas)atlas(true);else act('roam');return}
 if(['map','festival'].includes(id)&&progress.grade!==2){note('切换到二年级，就能去这里探险啦');return}
 if(!['garden','park','map','festival','beach','fish','ferry'].includes(id))return;
 returnToIsland=!flatAtlas;act(id);
}
