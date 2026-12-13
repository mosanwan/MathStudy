// 手账和岛上按键共用图案，让还不熟悉汉字的孩子也能认出本领。
function moveIcon(id){
 const star='<path d="M32 6 L40 22 58 25 45 38 48 56 32 47 16 56 19 38 6 25 24 22 Z" fill="#ffdf53"/>';
 const face='<path d="M24 30v3m16-3v3m-12 5q4 5 8 0" fill="none"/>';
 const shapes={
   ginger:'<circle cx="35" cy="32" r="21" fill="#ffdb55"/><circle cx="35" cy="32" r="12" fill="#ff8651"/><path d="M5 21h20l-7 8H5M7 37h21l-6 8H7" fill="white"/>',
   milk:'<path d="M17 27L4 15v34l13-12C26 53 51 49 60 32 50 14 26 11 17 27Z" fill="#86ecff"/><path d="M33 19q-3-18 12 1" fill="#fff"/><circle cx="45" cy="30" r="3" fill="#704231"/><path d="M28 27q-5 6 0 10" fill="none"/>',
   silver:'<path d="M21 13Q33-2 43 13L32 25Z" fill="#ffe777"/><path d="M14 36V25C14 5 50 5 50 25v11q14 9 3 11H11Q0 45 14 36Z" fill="#ffd742"/><path d="M25 48c0 16 14 16 14 0ZM20 36h24" fill="#fa9762"/><path d="M22 26q1-7 7-7" stroke="white"/>',
   snow:'<path d="M16 53C-3 53 1 30 14 30 15 8 46 6 48 28 66 26 66 53 49 53Z" fill="white"/><g transform="translate(15 1) scale(.69)">'+star+'</g>',
   mocha:'<circle cx="26" cy="36" r="21" fill="#70eafd"/><circle cx="48" cy="16" r="10" fill="#e7faff"/><path d="M13 35q1-9 10-11M46 14l2-1" stroke="white" stroke-width="6"/>',
   peach:'<path d="M31 17Q48 16 52 48M32 18Q18 19 16 48" fill="none"/><path d="M31 17Q30 1 50 5Q49 22 31 17Z" fill="#9fe06a"/><circle cx="18" cy="43" r="14" fill="#ff6387"/><circle cx="46" cy="41" r="14" fill="#ff5474"/><path d="M11 40l4-4M39 38l4-4" stroke="white" stroke-width="5"/>',
   night:star+face,
   sand:'<path d="M23 15h18v9q30 32-9 34Q-7 56 23 24Z" fill="#b7f4f1"/><rect x="19" y="8" width="26" height="10" rx="4" fill="#ffb54e"/><g transform="translate(15 23) scale(.52)">'+star+'</g>'
 };
 return svg('0 0 64 64','<g stroke="#744337" stroke-linejoin="round" stroke-linecap="round" stroke-width="3.4">'+shapes[id]+'</g>');
}
function moveCard(p,id){
 const m=catMoves[id],r=powerBook.rank(p,id),ready=p.pals.cats[id].love>=r.love;
 const next=r.cost?'升级 · '+r.cost+' 星砂':'绝招已满级';
 const active=powerBook.combo(p,id);
 const pairs=tandemMoves.filter(([a,b])=>a===id||b===id).map(pair=>{
   const [a,b,name,tip]=pair,friend=a===id?b:a,cat=p.pals.cats[friend],known=p.pals.known.includes(friend);
   const invited=known&&cat.love>=19;
   const tag=!known?'未相识':!invited?'亲密 '+cat.love+'/19':active===pair?'已搭档':'选搭档';
   return button('cast-team-'+friend,catArt(cat.hat,friend)+'<span><b>'+styles[friend]+' · '+name+'</b><small>'+tip+'</small></span><em>'+tag+'</em>',
     'mv-pair','aria-pressed="'+(pair===active)+'" '+(!invited?'disabled':''));
 }).join('');
 return '<div class="mv-book" style="--mv:'+m.color+';--deep:'+m.dark+'">'+
   '<div class="mv-title"><i>'+moveIcon(id)+'</i><b>'+m.name+' <small>Lv.'+r.level+'</small></b><span>'+moveIcon('sand')+'星砂 '+p.moves.sand+'</span></div>'+
   '<p>'+m.tip+' · '+r.seconds+' 秒</p>'+
   '<div class="mv-rank"><span>冷却 '+r.cool+' 秒'+(r.cost?'　升级后多 3 秒，范围更大':'　范围增大 30%')+'</span>'+
   (r.cost?'<b class="'+(ready?'earned':'')+'">'+(ready?'亲密达标 ✓':'亲密 '+p.pals.cats[id].love+' / '+r.love)+'</b>':'')+'</div>'+
   '<div class="mv-duo">双猫合招 <small>选一位亲密达到 19 的搭档</small></div>'+pairs+
   '<div class="cast-actions">'+button('cast-info','返回')+button('cast-raise',next,'white',!ready||!r.cost||p.moves.sand<r.cost?'disabled':'')+
   button('cast-try','去试试','go')+'</div></div>';
}
