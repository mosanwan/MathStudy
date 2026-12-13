import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Script,createContext} from 'node:vm';

const source=['art','cat','garden','survey'].map(name=>new Script(
  readFileSync(new URL('../prototype/'+name+'.js',import.meta.url),'utf8'),{filename:name+'.js'}));
function setup(seed){
  const nodes={},events=[],rewards=[],voices=[];
  let state,dropTarget;
  const el=id=>nodes[id]??={
    dataset:{},hidden:false,style:{},innerHTML:'',textContent:'',classList:{toggle(){},add(){}},
    querySelector:()=>el('child'),setAttribute(){},focus(){},setPointerCapture(){},
    addEventListener:(type,fn,opt)=>events.push({type,fn,opt}),
    getBoundingClientRect:()=>({left:30,top:70,width:id==='sv-ribbon'?500:600,height:375})
  };
  const ctx=createContext({
    AbortController,systemActive:true,sheet:{hidden:true},
    progress:{style:'peach',hat:'bow'},addEventListener:el('root').addEventListener,
    document:{getElementById:el,elementFromPoint:()=>dropTarget,hidden:false,addEventListener:el('doc').addEventListener},
    sound:{play(){}},guide:key=>voices.push(key),talk(){},burst(){},
    button:(k,caption,css,attrs='')=>'<button data-act="'+k+'" class="'+css+'" '+attrs+'>'+caption+'</button>',
    back:key=>'<button data-act="'+key+'"></button>',
    swap(name,html){ctx.finishIsland?.();ctx.mode=name;ctx.html=html},
    finishQuest:(...args)=>rewards.push(args),openBook:id=>ctx.swap('book',id)
  });
  for(const src of source)src.runInContext(ctx);
  const {L,A}=new Script('({L:surveyLab,A:surveyArt})').runInContext(ctx);
  const create=L.create;
  L.create=id=>state=create(id,seed);
  function open(id){
    assert.equal(ctx.openSurvey(id),true);
    assert.equal(ctx.mode,'survey');
    assert.match(ctx.html,/data-act="bk-return"/);
    assert.equal(voices.at(-1),'sv'+id[0].toUpperCase()+id.slice(1));
    return state;
  }
  function fire(type,e={}){
    for(const event of events)if(event.type===type&&!event.opt.signal.aborted)
      event.fn({type,preventDefault(){},stopPropagation(){},...e});
  }
  const key=key=>fire('keydown',{key});
  const run=(...cmds)=>{
    for(const cmd of cmds)assert.equal(ctx.surveyAction('survey-'+cmd),true);
  };
  function drag(dataset,target,x=100,to=200,cancel=false){
    const node=data=>({dataset:data,closest:()=>node(data),setPointerCapture(){}});
    const finger={button:0,pointerId:9,isPrimary:true,clientY:174,target:node(dataset)};
    dropTarget=node(target);
    fire('pointerdown',{...finger,clientX:x});
    fire('pointermove',{...finger,clientX:to});
    fire(cancel?'pointercancel':'pointerup',{...finger,clientX:to});
  }
  return {ctx,el,key,open,run,L,A,rewards,voices,fire,drag,events};
}
const {L,A}=setup();
const ids=['sort','tour','length','body','autumn'];
const sum=a=>a.reduce((x,y)=>x+y,0);
function pick(s,answer){
  assert.equal(new Set(s.options).size,s.options.length);
  assert.equal(s.answer,answer,s.phase);
  return 'pick-'+s.options.indexOf(answer);
}
const direction=(s,from,to)=>([-4,1,4,-1].indexOf(to-from)-s.north+4)%4;
function solve(s){
  if(s.ready)return 'next';
  switch(s.phase){
    case 'kind':return 'put-'+Math.floor(s.items[s.selected]/2);
    case 'size':return 'put-'+s.items[s.selected];
    case 'chart':{
      const row=s.bars.findIndex((n,i)=>n<s.items.filter(g=>g===i).length);
      return row<0?'check':'stamp-'+row;
    }
    case 'count':return pick(s,s.items.length);
    case 'compass':return s.north===s.dial?'check':'cw';
    case 'plan':{
      if(s.path.length===6)return 'check';
      const goal=s.path.includes(s.book)?s.end:s.book,from=s.path.at(-1);
      return 'cell-'+(from+(goal%4!==from%4?Math.sign(goal%4-from%4):4*Math.sign(goal-from)));
    }
    case 'return':{
      const i=s.path.length-1-s.back;
      return 'dir-'+direction(s,s.path[i],s.path[i-1]);
    }
    case 'tool':return pick(s,Math.min(...s.options.filter(a=>a>=Math.max(...s.roads.flat()))));
    case 'guess':return 'guess-'+Number(sum(s.roads[0])>sum(s.roads[1]));
    case 'red':case 'blue':{
      const missing=s.measured[s.road].indexOf(false);
      return missing===-1?pick(s,sum(s.roads[s.road])):'measure-'+missing;
    }
    case 'compare':{
      const [a,b]=s.roads.map(sum);
      assert.notEqual(a,b);
      return pick(s,(a>b?'红':'蓝')+'路长 '+Math.abs(a-b)+' 厘米');
    }
    case 'choose':return pick(s,['一拃','一步','一庹','一脚'][s.k%4]);
    case 'span':return 'lay-'+Number(s.spans[0]*s.widths[0]===s.length);
    case 'more':return pick(s,s.spans[0]>s.spans[1]?'小禾':'阿青');
    case 'reason':return pick(s,'一拃更短');
    case 'total':return pick(s,s.cats*s.each);
    case 'stock':return pick(s,s.stock===s.total?'正好':s.stock>s.total?'有剩余':'不够用');
    case 'cut':return s.mark<s.each?'plus':'check';
    case 'extra':return pick(s,s.left>=s.each?'还够一条':'不够一条');
    default:assert.fail(s.phase);
  }
}
test('五条支线各 240 组变式，题意求解和实际闯关一致，估计不扣星',()=>{
  let stages=0;
  for(const id of ids){
    const replay=Array.from({length:4},()=>L.create(id));
    assert.notEqual(replay[0].k,replay[1].k);
    stages+=replay[0].plan.length;
    for(let seed=0;seed<240;seed++){
      const s=L.create(id,seed);
      for(let n=0;n<65&&!s.done;n++){
        if(seed<24){
          const html=A.view(s);
          assert.doesNotMatch(html,/NaN|undefined|null|Infinity/);
          assert.equal(A.prompt(s).length,2);
          assert.ok(A.prompt(s)[0].length<=31);
        }
        const cmd=solve(s);
        const result=L.step(s,cmd);
        assert.ok(['next','move','right','done'].includes(result),JSON.stringify([s.phase,result,cmd]));
      }
      assert.equal(s.done,true,id+' '+seed);
      assert.equal(L.stars(s),3);
      assert.equal(L.step(s,'next'),undefined);
    }
  }
  assert.equal(stages,20);
  assert.equal(L.create('toString'),null);
});
test('果摊按种类再按大小分，拖动可取消；错行只提示相关水果，可以改印',()=>{
  const m=setup(5),s=m.open('sort');
  const g=s.items[2],bucket=Math.floor(g/2);
  const from={fruit:'2'},to={bin:String(bucket)};
  m.drag(from,to,100,200,true);
  assert.equal(s.placed.length,0);
  m.drag(from,to);
  assert.deepEqual([...s.placed],[2]);
  m.run('fruit-2','put-'+(1-Math.floor(s.items[s.selected]/2)));
  assert.equal(s.placed.length,1);
  assert.equal(s.mistakes,1);
  for(let n=0;n<15&&s.phase!=='size';n++)m.run(solve(s));
  assert.equal(s.phase,'size');
  m.run('put-'+(s.items[0]^1));
  assert.equal(s.placed.length,0);
  assert.equal(s.mistakes,2);
  for(let n=0;n<15&&s.phase!=='chart';n++)m.run(solve(s));
  assert.equal(s.phase,'chart');
  for(let g=0;g<4;g++)for(let j=0;j<s.counts[g];j++)m.key(String(g+1));
  m.run('stamp-1','check');
  assert.equal(s.flash,'row-1');
  assert.equal(s.ready,false);
  m.run('erase-1','check','next');
  m.run(solve(s));
  assert.deepEqual(m.rewards,[['sort',1]]);
});
test('日出方位随地图旋转，任何经过图书馆的五步路线都能原路往返',()=>{
  const suns=new Set();
  for(let seed=0;seed<8;seed++){
    const s=L.create('tour',seed);
    const east=Number(A.view(s).match(/sv-pos(\d)/)[1]);
    suns.add(east);
    L.step(s,'check');
    assert.equal(s.ready,false);
    for(let i=0;i<4&&(s.dial+1)%4!==east;i++)L.step(s,'cw');
    L.step(s,'check');L.step(s,'next');
    const dx=s.start%4===0?1:-1,dy=s.start<4?4:-4;
    let valid=0;
    for(let bits=0;bits<32;bits++){
      if(bits.toString(2).split('1').length!==3)continue;
      const trial=structuredClone(s);
      let from=trial.start;
      for(let i=0;i<5;i++){
        from+=bits&(1<<i)?dy:dx;
        L.step(trial,'cell-'+from);
      }
      assert.equal(trial.path.at(-1),trial.end);
      L.step(trial,'check');
      assert.equal(trial.ready,trial.path.includes(trial.book));
      if(!trial.ready)continue;
      valid++;
      L.step(trial,'next');
      const wrong=direction(trial,trial.path[4],trial.path[5]);
      assert.equal(L.step(trial,'dir-'+wrong),'miss');
      assert.equal(trial.back,0);
      for(let i=0;i<5;i++)L.step(trial,solve(trial));
      assert.ok(trial.done);
    }
    assert.ok(valid>1);
  }
  assert.equal(suns.size,4);
});
test('折线要逐段实测，不能隔过一段直接选总长。直尺支持拖动、点按及键盘',()=>{
  const m=setup(8),s=m.open('length');
  m.run(solve(s),'next','guess-0','next');
  m.drag({grab:'rule'},{edge:'2'});
  m.drag({grab:'rule'},{edge:'2'});
  m.run('measure-1',pick(s,sum(s.roads[0])));
  assert.equal(s.ready,false);
  assert.deepEqual([...s.measured[0]],[false,true,true]);
  m.key('1');m.key(String(s.options.indexOf(sum(s.roads[0]))+1));
  assert.ok(s.ready);
  for(let n=0;n<15&&!s.done;n++)m.run(solve(s));
  assert.deepEqual(m.rewards,[['length',3]]);
});
test('身体尺首尾相接，同布等长，较短的手掌留下更多印记',()=>{
  for(let i=0;i<4;i++){
    const s=L.create('body',i);
    L.step(s,solve(s));L.step(s,'next');
    for(let j=0;j<9;j++)L.step(s,'lay-0');
    assert.equal(s.spans[0]*s.widths[0],s.length);
    assert.equal(s.ready,false);
    for(let j=0;j<9;j++)L.step(s,'lay-1');
    assert.equal(s.spans[1]*s.widths[1],s.length);
    assert.equal(s.ready,true);
    assert.ok(s.spans[s.small]>s.spans[1-s.small]);
  }
});
test('不足换整卷，剪错不损失材料，最后一条能从零刻度剪到整卷末尾',()=>{
  const stock=new Set();
  for(let seed=0;seed<24;seed++){
    const m=setup(seed),s=m.open('autumn');
    m.run(solve(s),'next');
    stock.add(s.answer);
    m.run(solve(s),'next');
    assert.equal(s.left,Math.max(s.cats*s.each,s.stock));
    m.run('mark-1','check');
    assert.equal(s.given,0);assert.equal(s.left,s.roll);
    for(let n=0;n<s.cats&&!s.ready;n++){
      m.drag({grab:'ribbon'},{},40,40+s.each*m.A.unit(s)/2);
      assert.equal(s.mark,s.each);
      m.key('Enter');
      assert.equal(s.left+s.given*s.each,s.roll);
    }
    assert.ok(s.ready);
    assert.equal(s.left,Math.max(0,s.stock-s.total));
    m.key('Enter');m.run(solve(s));
    assert.deepEqual(m.rewards,[['autumn',2]]);
  }
  assert.equal(stock.size,3);
});
test('触摸界面暴露每一步必要的按钮，数字键、左右键和回车可完成非地图四关',()=>{
  for(const id of ids.filter(v=>v!=='tour')){
    const m=setup(9),s=m.open(id);
    for(let n=0;n<65&&!s.done;n++){
      const cmd=solve(s);
      assert.ok(m.el('sv-work').innerHTML.includes('data-act="survey-'+cmd+'"'),id+' '+cmd);
      const key=['next','check'].includes(cmd)?'Enter':cmd==='plus'?'ArrowRight':String(Number(cmd.split('-')[1])+1);
      m.key(key);
    }
    assert.deepEqual(m.rewards,[[id,3]]);
  }
});
test('纯键盘绘制去程和返程，三类后台阻断操作，退出及通关均释放监听',()=>{
  const m=setup(6),s=m.open('tour'),{ctx}=m;
  for(const [obj,key,pause] of [[ctx.document,'hidden',true],[ctx,'systemActive',false],[ctx.sheet,'hidden',false]]){
    const json=JSON.stringify(s);
    obj[key]=pause;m.key('ArrowLeft');m.run('cw','check');obj[key]=!pause;
    assert.equal(JSON.stringify(s),json);
  }
  const old=ctx.surveyAction;
  m.run('help');
  assert.deepEqual(m.voices,['svTour','svTour']);
  for(let i=0;i<24&&!s.done;i++){
    const cmd=solve(s);
    if(['next','check'].includes(cmd))m.key('Enter');
    else if(cmd==='cw')m.key('ArrowRight');
    else{
      const n=Number(cmd.split('-')[1]);
      const d=cmd.startsWith('cell-')?direction(s,s.path.at(-1),n):n;
      m.key(['ArrowUp','ArrowRight','ArrowDown','ArrowLeft'][(d+s.north)%4]);
    }
  }
  assert.equal(old('survey-check'),false);
  assert.equal(ctx.finishIsland,null);
  assert.equal(ctx.surveyAction,null);
  assert.ok(m.events.every(e=>e.opt.signal.aborted));
  assert.deepEqual(m.rewards,[['tour',3]]);
  m.open('sort');
  ctx.surveyAction('escape');
  assert.equal(ctx.mode,'book');
  assert.equal(ctx.html,'sort');
  assert.ok(m.events.every(e=>e.opt.signal.aborted));
});
