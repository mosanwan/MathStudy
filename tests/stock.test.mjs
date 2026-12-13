import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createContext,Script} from 'node:vm';

const source=readFileSync(new URL('../prototype/stock.js',import.meta.url),'utf8');
const script=new Script(source,{filename:'stock.js'});
const components=new Script('({L:stockLab,V:stockView})');
const button=(key,text,cls,extra='')=>`<button data-act="${key}" class="${cls}" ${extra}>${text}</button>`;
const sandbox=createContext({button});
script.runInContext(sandbox);
const {L,V}=components.runInContext(sandbox);
const courses=['numbers','sums'];
function rng(seed){
  let n=seed;
  return ()=>{n=(Math.imul(1664525,n)+1013904223)>>>0;return n/4294967296;};
}
function next(s){
  if(s.checked)return 'next';
  const q=s.q;
  if(q.kind==='pack'){
    if(!s.packed)return 'catch';
    if(s.stacks.includes(10))return 'pack-'+s.stacks.indexOf(10);
  }
  if(q.kind==='rod'){
    for(let i=0;i<4;i++){
      const n=Math.floor(q.answer/10**i)%10;
      if(n!==s.stacks[i])return 'bead-'+i+'-'+n;
    }
    return 'check';
  }
  if(q.kind==='read'||q.kind==='near')return 'pick-'+q.options.indexOf(q.answer);
  if(q.kind==='compare')return 'pick-'+(1+Math.sign(q.a-q.b));
  if(q.kind==='route')return 'buoy-'+q.options.indexOf(q.seq[s.chosen.length]);
  if(q.kind==='estimate')return 'pick-'+(s.part<2?Number(q.up):Number(q.a+q.b<=q.cap));
  if(q.kind==='column'){
    const i=s.part,a=s.top[i],b=s.bottom[i];
    if(!s.shift&&(q.op==='+'?a+b>=10:a<b))return 'exchange';
    return 'digit-'+(Math.floor(q.answer/10**i)%10);
  }
  if(q.kind==='story'&&!s.sign)return q.op==='+'?'plus':'minus';
  return s.word===String(q.answer)?'check':'digit-'+String(q.answer)[s.word.length];
}
function checkPage(s,key){
  const html=V.panelHtml(s);
  assert.doesNotMatch(html,/undefined|NaN|Infinity/);
  const acts=[...html.matchAll(/<button data-act="([^"]+)"[^>]*>/g)];
  assert.ok(acts.every(m=>m[1].startsWith('stock-')));
  assert.ok(acts.some(m=>m[1]==='stock-'+key&&!m[0].includes('disabled')),[s.title,s.index,key].join(' '));
}
for(const unit of courses)for(const stage of [0,1,2]){
  const title=L.create(unit,stage).title;
  test(title+' 的随机任务可用画面上的按钮完成，换题后状态互不干扰',()=>{
    const versions=new Set();
    for(let i=0;i<48;i++){
      const s=L.create(unit,stage,rng(i*8971+1));
      versions.add(JSON.stringify(s.list));
      let passes=0;
      for(let j=0;j<145&&!s.done;j++){
        const key=next(s);
        if(i<6&&!s.checked)checkPage(s,key);
        assert.ok(L.hint(s).length);
        const result=L.action(s,key);
        assert.ok(['move','pass','finish','next'].includes(result),[title,s.index,key,s.tip].join(' '));
        if(result==='pass'||result==='finish')passes++;
        if(result==='next')assert.ok(!s.word&&!s.sign&&!s.part&&!s.miss);
      }
      assert.ok(s.done);
      assert.equal(passes,s.list.length);
      assert.equal(s.missed,0);
      assert.equal(L.rank(s),3);
      assert.equal(L.action(s,'next'),'');
    }
    assert.ok(versions.size>3);
  });
}

test('逐位从十个一合成一万，每次换灯前后总数不变，未满十不能换',()=>{
  const s=L.create('numbers',0,rng(45));
  const exchanges=new Set();
  while(!s.done){
    if(s.q.kind==='pack'&&s.packed&&s.stacks.includes(10)){
      const i=s.stacks.indexOf(10);
      assert.equal(L.number(s.stacks),s.q.answer);
      const before=JSON.stringify(s.stacks);
      assert.equal(L.action(s,'pack-'+((i+1)%4)),'wrong');
      assert.equal(JSON.stringify(s.stacks),before);
      exchanges.add(i);
      assert.equal(L.action(s,next(s)),'move');
      assert.equal(L.number(s.stacks),s.q.answer);
    }else L.action(s,next(s));
  }
  assert.deepEqual([...exchanges].sort(),[0,1,2,3]);
  assert.equal(s.q.answer,10000);
  assert.equal(L.rank(s),1);
});

test('数位与读写正确处理中间、连续和末尾的零，千位最高能读到一万',()=>{
  for(const [v,text] of [[0,'零'],[10,'十'],[101,'一百零一'],[510,'五百一十'],[1000,'一千'],
    [1005,'一千零五'],[1010,'一千零一十'],[2048,'二千零四十八'],[7100,'七千一百'],[10000,'一万']]){
    assert.equal(L.spoken(v),text);
  }
  for(let i=0;i<=10000;i++)assert.equal(L.number(L.digits(i)),i);
  const s=L.create('numbers',1,rng(4));
  assert.equal(L.action(s,'check'),'wrong');
  assert.equal(L.action(s,'check'),'wrong');
  assert.equal(s.missed,1);
  while(!s.done)L.action(s,next(s));
  assert.equal(L.rank(s),2);
});

test('近似数没有等距歧义，估算装船在安全边界内与精确结果一致',()=>{
  for(let i=0;i<150;i++){
    const numbers=L.missions('numbers',2,rng(i*541));
    for(const q of numbers.filter(q=>q.kind==='near')){
      const [lo,hi]=q.options;
      assert.ok(lo<q.v&&q.v<hi);
      assert.notEqual(q.v-lo,hi-q.v);
      assert.equal(q.answer,q.v-lo<hi-q.v?lo:hi);
    }
    for(const q of L.missions('sums',0,rng(i*77)).filter(q=>q.kind==='estimate')){
      const rough=q.rough[0]+q.rough[1];
      assert.ok(q.up?rough>q.a+q.b:rough<q.a+q.b);
      assert.equal(q.a+q.b<=q.cap,rough<=q.cap);
      assert.equal(q.answer,Number(rough<=q.cap));
    }
  }
});

test('笔算需要逐列操作，验算连续进位、退位和隔零退位',()=>{
  const s=L.create('sums',1,rng(48));
  let throughZero=false,chain=0;
  while(!s.done){
    const key=next(s);
    if(key==='exchange'){
      if(s.q.op==='−'&&s.part===0&&s.top[1]===0){
        throughZero=true;
        const h=s.top[2];
        const digit=Math.abs(s.q.answer)%10;
        assert.equal(L.action(s,'digit-'+digit),'hint');
        assert.equal(s.written.length,0);
        L.action(s,key);
        assert.deepEqual([...s.top],[10,9,h-1]);
        continue;
      }
      if(s.q.op==='+'&&s.part>0)chain++;
    }
    L.action(s,key);
    if(s.checked)assert.equal(L.number(s.written),s.q.answer);
  }
  assert.ok(throughZero&&chain>=2);
});

test('实际情境题须选对运算再写答案，交换运算可恢复原数',()=>{
  const s=L.create('sums',2,rng(5));
  L.action(s,'minus');
  for(const digit of String(s.q.answer))L.action(s,'digit-'+digit);
  assert.equal(L.action(s,'check'),'wrong');
  assert.equal(s.index,0);
  L.action(s,'plus');
  assert.equal(L.action(s,'check'),'pass');
  for(const i of [0,2]){
    assert.equal(s.list[i].answer,s.list[i+1].a);
    assert.equal(s.list[i].a,s.list[i+1].answer);
    assert.notEqual(s.list[i].op,s.list[i+1].op);
  }
});

test('六关真实入口均同步结算一次，离开后旧按钮和键盘不触发奖励',()=>{
  const calls=[],guides=[],backTo=[],nodes=new Map();
  let state,keyboard;
  const node=id=>{
    if(!nodes.has(id))nodes.set(id,{querySelectorAll:()=>[],querySelector:()=>null});
    return nodes.get(id);
  };
  const ctx=createContext({button,$:node,document:{hidden:false},sheet:{hidden:true},companion:()=>'',back:()=>'',burst(){},
    scene:{classList:{toggle(){},remove(){}}},sound:{play(){}},guide:key=>guides.push(key),swap(name){assert.equal(name,'stock');ctx.finishIsland?.()},
    openBook:key=>backTo.push(key),finishLesson:(...args)=>calls.push(args),
    addEventListener(n,fn){if(n==='keydown')keyboard=fn},removeEventListener(n,fn){if(keyboard===fn)keyboard=null}
  });
  script.runInContext(ctx);
  const {L:rules}=components.runInContext(ctx),create=rules.create;
  rules.create=(...args)=>state=create(...args);
  assert.equal(ctx.openStock('numbers',5),false);
  ctx.openStock('numbers',0);
  const abandoned=ctx.stockAction;
  abandoned('stock-back');abandoned('stock-catch');
  assert.deepEqual(backTo,['numbers']);
  assert.equal(calls.length,0);
  for(const unit of courses)for(let stage=0;stage<3;stage++){
    assert.equal(ctx.openStock(unit,stage),true);
    const act=ctx.stockAction;
    const before=calls.length;
    for(let k=0;k<150&&!state.done;k++){
      const key=next(state);
      if(key.startsWith('digit-'))keyboard({key:key.at(-1),preventDefault(){}});
      else act('stock-'+key);
    }
    assert.equal(keyboard,null);
    act('stock-check');act('stock-next');
    assert.equal(calls.length,before+1);
    assert.deepEqual(calls.at(-1),[unit,stage,3]);
  }
  assert.deepEqual(guides.slice(1),['stock0','stock1','stock2','stock3','stock4','stock5']);
});
