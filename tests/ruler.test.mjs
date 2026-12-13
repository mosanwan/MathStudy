import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Script,createContext} from 'node:vm';

const source=['art','cat','garden','ruler'].map(name=>new Script(
  readFileSync(new URL('../prototype/'+name+'.js',import.meta.url),'utf8'),{filename:name+'.js'}));

function setup(scheduledSeed=0,old={}){
  const els={},calls=[],listeners=[];
  function element(id){
    if(!els[id])els[id]={
      id,hidden:false,innerHTML:'',style:{},dataset:{},classList:{toggle(){}},
      addEventListener:(name,fn,opt)=>listeners.push({name,fn,opt}),setPointerCapture(){},setAttribute(){},
      querySelector:()=>null,getBoundingClientRect:()=>({left:37,top:141,width:540,height:171})
    };
    return els[id];
  }
  const document={getElementById:element,hidden:false,addEventListener:element('root').addEventListener};
  const progress={style:'mocha',hat:'flower',ruler:structuredClone(old)};
  let html='',state;
  const ctx=createContext({
    document,progress,sheet:{hidden:true},systemActive:true,AbortController,addEventListener:document.addEventListener,
    guide:n=>calls.push(n),talk:n=>calls.push(n),sound:{play(){}},burst(){},
    button:(k,content,css,attrs='')=>'<button data-act="'+k+'" class="'+css+'" '+attrs+'>'+content+'</button>',
    back:id=>'<button data-act="'+id+'"></button>',
    swap(mode,markup){ctx.finishIsland?.();ctx.mode=mode;html=markup},
    save(){calls.push('save')},finishLesson(...args){calls.push(args)},
    openBook(unit){calls.push('back-'+unit)}
  });
  for(const script of source)script.runInContext(ctx);
  const {R,A}=new Script('({R:rulerLab,A:rulerArt})').runInContext(ctx);
  const create=R.create;
  R.create=(unit,stage,old)=>state=create(unit,stage,old,scheduledSeed);
  function open(unit,n){
    assert.equal(ctx.openRuler(unit,n),true);
    assert.ok(html.includes('data-act="ruler-back"'));
    assert.equal(calls.at(-1),'ruler'+(n+(unit==='body'?3:0)));
    return state;
  }
  function run(...keys){
    for(const key of keys){
      const name='ruler-'+key;
      assert.equal(ctx.rulerAction(name),true,name);
      assert.doesNotMatch(element('ru-work').innerHTML,/NaN|undefined|Infinity/);
    }
  }
  const emit=(name,extra)=>{
    for(const e of listeners)if(e.name===name&&!e.opt?.signal?.aborted)
      e.fn({key:'',preventDefault(){},stopPropagation(){},...extra});
  };
  const type=key=>emit('keydown',{key});
  const drag=(x,u,item='')=>{
    const target={dataset:{piece:item},closest(){return this},setPointerCapture(){}};
    const ptr=v=>({target,clientX:37+v/2,clientY:228,pointerId:91,isPrimary:true,button:0});
    emit('pointerdown',ptr(x));emit('pointermove',ptr(u));emit('pointerup',{...ptr(u),type:'pointerup'});
  };
  const num=n=>{run('clear');for(const d of String(n))type(d);type('Enter')};
  return {R,A,ctx,progress,element,open,calls,run,drag,num,type,emit};
}

const pure=setup().R;
const indexOf=(s,val=s.p.correct)=>s.p.choices.indexOf(val);
function solve(s){
  if(s.ready)return ['next'];
  const p=s.p;
  if(p.kind==='points')return [...pure.body[p.part].pair.map(i=>'point-'+i),'check'];
  if(p.kind==='edge')return [0,1,2,3].filter(i=>i!==p.curve).map(i=>'point-'+i).concat('check');
  if(p.kind==='mode')return ['demo'];
  if(p.kind==='compare')return ['pick-'+indexOf(s,s.cm.indexOf(Math.max(...s.cm)))];
  if(p.kind==='bridge')return ['piece-10'];
  if(p.kind==='zero'&&!p.locked)return [p.zero<p.at?'plus':'minus'];
  if(['read','draw','zero'].includes(p.kind)&&p.flag<(p.start??0)+p.len)return ['plus'];
  if(p.kind==='read')return ['pick-'+indexOf(s,p.len)];
  if(p.choices)return ['pick-'+indexOf(s)];
  if(['zero','draw'].includes(p.kind))return ['check'];
  const n=p.kind==='estimateCm'?s.cm[0]*s.count:p.sample;
  return [...String(n)].map(i=>'digit-'+i).concat('check');
}

test('六关的重玩题都能仅靠允许的操作完成，答案唯一，调查覆盖四种身体尺',()=>{
  assert.deepEqual(Array.from(pure.body,b=>b.name),['一拃','一步','一庹','一脚']);
  for(const unit of ['length','body'])for(let stage=0;stage<3;stage++)for(let seed=0;seed<120;seed++){
    const s=pure.create(unit,stage,{},seed);
    for(let step=0;!s.done&&step<100;step++){
      if(s.p.choices)assert.equal(new Set(s.p.choices).size,s.p.choices.length);
      for(const key of solve(s))pure.step(s,key);
    }
    assert.equal(s.done,true,JSON.stringify(s));assert.equal(pure.stars(s),3);
    assert.equal(pure.step(s,'check'),undefined);
  }
  assert.equal(pure.create('else',0),null);assert.equal(pure.create('length',3),null);
});

test('零刻度对齐要用刻度线而非尺边，真实缩放拖动、点刻度和键盘都可用',()=>{
  const m=setup(2),s=m.open('length',0);
  m.drag(430,430+s.p.at-s.p.zero+34);
  assert.equal(s.p.locked,false);
  m.drag(430,430+s.p.at-s.p.zero+8);
  assert.equal(s.p.zero,s.p.at);assert.ok(s.p.locked);
  m.drag(s.p.at,s.p.at+68);assert.equal(s.p.flag,1);
  m.type('Enter');assert.ok(s.ready);m.type('Enter');
  while(!s.p.locked)m.type('ArrowLeft');
  for(let i=0;i<s.p.len;i++)m.type('ArrowRight');
  m.run('check','next');
  m.drag(341,341+s.p.at-s.p.zero);
  const end=s.p.at+70*s.p.len;
  m.drag(end,end);m.run('check');
  assert.deepEqual(m.calls.at(-1),['length',0,3]);
});

test('直线段、门框三条直边、断尺差值和从非零刻度画线',()=>{
  const m=setup(4),s=m.open('length',1);
  m.run('pick-'+indexOf(s,'curve'));assert.equal(s.ready,false);
  m.run(...solve(s),'next');
  m.run(...solve(s),'next');
  const at=n=>112+(n-2)*70;
  m.drag(at(s.p.start),at(s.p.start+s.p.len));
  assert.equal(s.p.flag,s.p.start+s.p.len);
  m.run('pick-'+indexOf(s,s.p.flag));assert.equal(s.ready,false);
  m.run(...solve(s),'next');assert.equal(s.p.kind,'draw');
  m.drag(at(s.p.start),at(s.p.start+s.p.len));
  m.run('check');
  assert.deepEqual(m.calls.at(-1),['length',1,1]);
});

test('可把短尺拖入桥面，撤回或改选不会重复计数，能比较 1 米和不足 100 厘米的长度',()=>{
  const m=setup(0),s=m.open('length',2);
  m.drag(340,881,'50');
  assert.equal(m.R.sum(s.p),50);
  m.run('piece-20','piece-50');assert.equal(m.R.sum(s.p),70);
  m.run('undo','piece-50');assert.equal(m.R.sum(s.p),100);
  m.run('next');
  m.run(...solve(s),'next');
  assert.equal(s.p.correct,'1 米');assert.ok(s.p.short<100);
  m.run(...solve(s),'next');
  m.run(...solve(s));
  assert.deepEqual(m.calls.at(-1),['length',2,3]);
});

test('真实调查成功后才保存四个整厘米数，示范练习和中途返回不修改个人记录',()=>{
  const m=setup(1),s=m.open('body',1);
  m.run('real');m.num(0);assert.equal(s.p.part,0);
  for(const n of [12,43,129,19])m.num(n);
  assert.deepEqual(m.progress.ruler,{});
  m.run('pick-'+indexOf(s,2));
  assert.deepEqual([...m.progress.ruler.cm],[12,43,129,19]);
  assert.deepEqual(m.calls.slice(-2),['save',['body',1,3]]);
  const demo=m.open('body',1);
  while(!demo.done)m.run(...solve(demo));
  assert.equal(m.calls.filter(x=>x==='save').length,1);
  assert.deepEqual([...m.progress.ruler.cm],[12,43,129,19]);
  m.open('body',1);m.run('real');m.num(15);
  assert.ok(m.ctx.rulerAction('escape'));
  assert.equal(m.calls.at(-1),'back-body');assert.equal(m.progress.ruler.cm[0],12);
  assert.equal(m.ctx.rulerAction,null);
});

test('复用一拃的实测值，估测、验证、算相差数。切到后台和旧操作均不重复结算',()=>{
  for(const actual of [70,75,84]){
    const m=setup(0,{cm:[15,40,126,18]}),s=m.open('body',2);
    m.run('real');assert.equal(s.value,'15');
    m.run('check');m.num(5);m.num(75);m.run('next');m.num(actual);
    assert.equal(s.p.correct,Math.abs(actual-75));
    const key=solve(s)[0],handler=m.ctx.rulerAction;
    m.ctx.systemActive=false;m.run(key);assert.ok(!s.done);
    m.ctx.systemActive=true;m.ctx.document.hidden=true;m.run(key);assert.ok(!s.done);
    m.ctx.document.hidden=false;m.run(key);assert.ok(s.done);
    assert.equal(handler('ruler-'+key),false);
    assert.equal(m.calls.filter(Array.isArray).length,1);
    assert.deepEqual(m.calls.at(-1),['body',2,3]);
    assert.deepEqual([...m.progress.ruler.cm],[15,40,126,18]);
  }
});

test('六关真实页面全部绘制、选择题及数字输入可用，返回会清理键盘监听',()=>{
  for(let seed=0;seed<5;seed++)for(const unit of ['length','body'])for(let stage=0;stage<3;stage++){
    const m=setup(seed),s=m.open(unit,stage);
    assert.equal(m.ctx.rulerAction('narrate'),false);
    for(let n=0;n<100&&!s.done;n++)m.run(...solve(s));
    assert.ok(s.done);
    m.type('Enter');m.type('3');
    assert.deepEqual(m.calls.at(-1),[unit,stage,3]);
  }
});

test('改量一拃可直接覆盖旧值，换物品只清除拃数，退出实验不会提前保存',()=>{
  const m=setup(2,{cm:[13,42,122,19]}),s=m.open('body',2);
  m.run('real');
  m.type('1');m.type('6');assert.equal(s.value,'16');
  m.type('Enter');m.type('4');
  m.run('target-1');
  assert.equal(s.value,'');assert.equal(s.cm[0],16);
  assert.equal(s.object,1);
  m.run('back');
  assert.equal(m.calls.at(-1),'back-body');
  assert.equal(m.progress.ruler.cm[0],13);
});
