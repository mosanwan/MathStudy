// 口诀按较大乘数逐行收录。专练成绩和手册关卡分开记，不越过剧情或替代单元任务。
const chantGarden=(()=>{
 let row=5,fold=false;
 const digit='零一二三四五六七八九';
 function entry(a,b){
   const n=a*b;
   const answer=n<10?'得'+digit[n]:n===10?'一十':(n<20?'':digit[Math.floor(n/10)])+'十'+(n%10?digit[n%10]:'');
   return {id:'chant'+a+b,a,b,n,front:digit[a]+digit[b],answer};
 }
 function view(first=false){
   bookAttempt=null;
   const saved=progress.book.chants;
   const options=many(9,j=>{
      const ready=saved[j]&&saved[j+9];
      return button('chant-row-'+(j+1),(j+1)+(ready?'<i>★</i>':''),'ch-row','aria-pressed="'+(row===j+1)+'"');
   });
   const petals=many(row,j=>{
     const c=entry(j+1,row);
     return button('chant-card-'+c.a,`<b>${c.front}<span>${c.answer}</span></b><small>${c.a} × ${c.b} = <span>${c.n}</span></small>`,'ch-card'+(fold?' folded':''),'aria-label="听 '+c.a+' 乘 '+c.b+' 的口诀"');
   });
   const run=(index,name)=>button('chant-run-'+index,name+' <small>★ '+(saved[row-1+index*9]||0)+'</small>',index?'white':'go');
   swap('chants',back('bk-return','回手册')+`<h1 class="bk-head">口诀花园</h1>
    ${button('facts','口诀花圃','go fl-open')}<div class="ch-actions">${button('chant-hide',fold?'显示答案':'遮住答案','white')}</div>
    <div class="ch-tabs">${options}</div>
    <div class="ch-garden"><section class="ch-bed">${petals}</section>
      <aside><b>${row} 的口诀</b><p>摸花牌听口诀</p>
      <div class="ch-cat">${companion()}</div><div class="ch-sum">已跑完 ${saved.filter(Boolean).length} / 18 场</div></aside>
    </div>
    <footer>${run(0,'乘法接力')}${run(1,'除法接力')}${button('claw','抓抓机','white claw-go')}</footer>`);
   guide('bookChants',first);
 }
 function play(index){
   const id=index?'div':'mul';
   bookAttempt={id,i:0,table:row,index};
   openCourseTrail(id,0,row);
 }
 function finish({index,table},stars,bells){
   if(![1,2,3].includes(stars))return;
   const k=table-1+index*9;
   bookAttempt=null;
   progress.book.chants[k]=Math.max(progress.book.chants[k],stars);save();
   swap('chantWin',back('chant-open','回口诀花园')+`<section class="bk-won"><h2>${table} 的${index?'除':'乘'}法接力完成！</h2>
    <div class="bk-result-stars">${many(3,j=>'<i class="'+(stars>j?'got':'')+'">★</i>')}</div>
    <div class="bk-prize">${bookPicture(courseBook.unit('mul'))}</div>
    <p>跑过 ${row} 道花环　·　金铃 ${bells} 个</p>
    <footer>${button('chant-open','回花园')}${button('chant-run-'+index,'再跑一次')}${button('chant-run-'+(1-index),'练'+(index?'乘':'除')+'法','go')}</footer></section>`);
   sound.play('win');talk('bookAgain');burst(600,282,35,212);
   globalThis.petEvent?.('lesson',{id:'chants',level:k,item:k%3,bells});
 }
 function actChant(a){
   if(mode==='trail'&&bookAttempt?.table&&(a==='escape'||a==='bk-return')){view();return true}
   if(a==='chant-open'||mode==='chantWin'&&a==='escape'){
     const first=mode==='book';
     if(first)row=courseBook.current(progress).id==='table'?7:5;
     view(first);return true;
   }
   if(!['chants','chantWin'].includes(mode))return false;
   if(a==='escape'||a==='bk-return'){openBook();return true}
   const [,cmd,v]=a.split('-'),n=Number(v);
   if(cmd==='row'&&n>=1&&n<=9){row=n;view();sound.play('drop',n%6+1)}
   if(cmd==='hide'){fold=!fold;view();sound.play('tap')}
   if(cmd==='run'&&[0,1].includes(n))play(n);
   if(cmd==='card'&&n>0&&n<=row){
     const card=entry(n,row),el=scene.querySelector('[data-act="'+a+'"]');
     for(const earlier of scene.querySelectorAll('.ch-card.heard')){
       earlier.classList.remove('heard');earlier.classList.toggle('folded',fold);
     }
     el.classList.remove('folded');el.classList.add('heard');
     guide(card.id);
   }
   return true;
 }
 return {entry,actChant,finish,view};
})();
function chantAction(a){return chantGarden.actChant(a)}
function finishChant(round,stars,bells){chantGarden.finish(round,stars,bells)}
