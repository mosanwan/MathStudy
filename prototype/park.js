// 游乐场只选玩法，不消耗钓鱼次数。由岛上或菜单进入后，返回原入口。
let playViaPark=false;
function openPark(){
 if(mode==='island')returnToIsland=true;
 playViaPark=true;
 const cloud=(x,y,r)=>'<g transform="translate('+x+' '+y+') scale('+r+')">'+
       oval(-39,3,37,28,'#fffcef')+oval(39,5,42,25,'#fffbf0')+oval(4,-9,45,38,'#fff')+oval(0,15,60,19,'#fff8ff')+'</g>';
 const star=(x,y,r)=>'<g transform="translate('+x+' '+y+') scale('+r+')">'+path('M0 -26L9 -10L29 -8L15 5L19 24L0 15L-18 24L-15 5L-29 -8L-9 -10Z','#ffb628')+path('M0 -24L8 -11L26 -9L12 4L16 19L0 12L-16 19L-12 4L-26 -9L-8 -11Z','#ffe65a')+oval(-4,-8,3,4,'white')+'</g>';
 const art=[
    many(6,i=>line('M'+(-20+13*i)+' 192 A'+(183-i*13)+' '+(175-i*13)+' 0 0 1 '+(346-i*13)+' 192',['#ff7193','#ffad60','#ffe75c','#6cdb8c','#49bef6','#a38cff'][i],13))+
    cloud(12,97,.63)+cloud(298,40,.59)+cloud(152,221,1.4)+star(65,134,.76)+star(249,71,.53),
    oval(238,55,35,35,'#fff5a1')+cloud(27,71,.5)+cloud(314,64,.5)+path('M0 157Q28 100 91 85Q106 108 152 93Q272 34 340 144V192H0Z','#50beb9')+
    path('M0 137Q97 107 205 130L330 132V290H0Z','#66dce2')+
    many(19,i=>oval((i*87)%332,139+i*167%121,i%3+9,2,'#cbffff'))+
    oval(167,211,112,33,'#1b9d96')+oval(167,202,111,33,'#99d75d')+line('M169 200L223 222M159 201L121 224M136 201L64 201','#d8f38f',5)+
    many(7,i=>oval(37+i*15,189+.006*(i-4)**2*100,5,7,'white')),
    cloud(279,72,.42)+cloud(38,113,.65)+oval(122,246,296,109,'#9cd58a')+oval(286,242,163,128,'#bfe577')+
    line('M-27 175Q190 206 338 287','#ffe286',66)+many(17,i=>oval(i*87%333,172+i*73%113,8,4,i%3?'#ff9cad':'#fff8f1'))+
    '<g transform="translate(187 62) rotate(12)">'+line('M-9 -15V-27Q0 -42 10 -27V-15','#9e592b',5)+path('M-31 16Q-25 10 -23 -5C-21 -35 20 -32 23 -5Q24 6 32 16Z','#ffb129')+oval(0,17,35,6,'#ffda41')+oval(0,22,9,6,'#9c5221')+oval(-10,-9,4,7,'white')+'</g>'
 ];
 const games=[
   ['clouds','云朵乐园','跳上云，收集星铃',progress.clouds,9],
   ['river','滑叶水道','坐荷叶，穿过彩虹',progress.river,9],
   ['bells','铃铛追追跑','碰到伙伴，换它追你',progress.bells,3]
 ];
 const menu=games.map(([id,title,tip,data,max],i)=>{
   const n=(Array.isArray(data?.best)?data.best.reduce((a,b)=>a+b,0):data?.best)||0;
   const friend=progress.pals.known.find(key=>key!==progress.style)||'milk';
   return button(id,'<div class="park-art">'+svg('0 0 330 280',art[i])+'<span class="park-cat">'+companion()+'</span>'+
       (i===2?'<span class="park-friend">'+catArt('',friend)+'</span>':'')+
       '<b>★ '+n+' / '+max+'</b></div><strong>'+title+'</strong><span>'+tip+'</span><em>出发 '+icon('arrow')+'</em>','park-tile');
 }).join('');
 swap('park',back('park-exit','返回')+'<header><h1>喵喵游乐场</h1></header><div class="park-tickets">'+menu+'</div><div class="park-extra">'+
   button('carnival','猫咪游园会 <small>15 个摊位</small>','go')+button('bowling','毛球保龄赛 <small>★ '+gameStars(progress.bowling)+'</small>','white')+
   button('claw','玩偶抓抓机 <small>3D</small>','white')+'</div>');
 guide('park');
}
