// 讲解按钮永远重听当前任务，临时鼓励不会覆盖玩法。
let taskClip='',lastLine='',lastTime=-Infinity;
function attachGuide(state){
 taskClip='';lastLine='';lastTime=-Infinity;
 if(!['play','festPlay','island','fish','dock','review','garden','clouds','kitchen','album','river','nightWalk','park','bells','bowling','postcard','atlas','beach','ferry','book','chants','trail','fair','survey','harbor','carnival','facts','claw','clawLobby','ruler','stock','clockbay','comic','puzzle'].includes(state))return;
 scene.insertAdjacentHTML('beforeend',button('narrate',
   '<span class="voice-bars"><i></i><i></i><i></i><i></i></span>重听','round narrate','aria-label="重听玩法"'));
}
globalThis.onNarration=active=>scene.querySelector('.narrate')?.classList.toggle('telling',active);
function guide(id,auto=true){
 taskClip=id;
 if(auto)sound.say(id);
}
function talk(id,force=false){
 if(!force&&taskClip.startsWith('move')&&mode==='island'&&!id.startsWith('move'))return;
 const t=performance.now();
 if(!force&&lastLine===id&&t-lastTime<3500)return;
 lastLine=id;lastTime=t;sound.say(id);
}
function replay(){
 if(progress.mute||!progress.voice){note('在设置里打开语音讲解吧');return}
 if(taskClip)sound.say(taskClip);
}
function explain(q){
 const t=q.text;
 if(t.includes('□')){
   if(/^□ ÷/.test(t))return 'blankDiv';
   if(t.includes('×')&&!t.includes('+'))return 'blankMul';
   return 'box';
 }
 if(/[×÷]/.test(t)&&/[+−]/.test(t)&&!/[()]/.test(t))return 'twostep';
 if(q.grade===2)return t.includes('÷')?'div':'mul';
 if(q.grade===1&&!t.includes('−'))return 'add';
 if(q.grade===1&&!t.includes('+'))return 'minus';
 return 'general';
}
globalThis.fishVoice=(event,r,q)=>{
 if(event==='start')guide(r.index||r.wrong.length?'fishAgain':'fish'+r.difficulty);
 if(event==='right')talk(r.combo===2?'combo':'nice');
 if(event==='wrong')talk(['gone','warn','picked'][r.lives],true);
};
