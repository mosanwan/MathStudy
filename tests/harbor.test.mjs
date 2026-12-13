import test from 'node:test';
import assert from 'node:assert/strict';
import {Script,createContext} from 'node:vm';
import {readFileSync} from 'node:fs';
const source=name=>readFileSync(new URL('../prototype/'+name+'.js',import.meta.url),'utf8');
const script=new Script(source('harbor')+'\n;harborLab;');
const art=new Script(source('art'));
const H=script.runInContext(createContext({}));
const rng=seed=>()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
function order(s){
  const desired=s.id==='time'?s.times:[...String(s.goals[s.stage])].map(Number);
  return Array.from(desired,d=>'card-'+s.cards.indexOf(d));
}
function visit(s,keys){
  for(const key of keys)assert.ok(H.act(s,key),key);
}
function paths(s){
  let best=Infinity,route;
  function walk(path,cost){
    if(cost>=best||path.length>9)return;
    const last=path.at(-1);
    if(last===0&&path.includes(1)&&path.includes(2)){best=cost;route=path;return}
    H.links.forEach(([i,j],k)=>{
      if(i===last||j===last)walk(path.concat(i===last?j:i),cost+s.fares[k]);
    });
  }
  walk([0],0);return {best,route};
}
test('时刻小站用四张票跨整点，5 分钟一格可达每一站，排错可以交换',()=>{
  for(let seed=0;seed<160;seed++){
    const s=H.create('time',rng(seed*101));
    assert.equal(new Set(s.cards).size,4);
    assert.ok(Math.floor(s.times[0]/60)<Math.floor(s.times[3]/60));
    const seq=order(s);
    visit(s,[seq[1],seq[0],seq[2],seq[3]]);
    assert.equal(H.act(s,'check'),'retry');
    assert.equal(H.act(s,'put-'+seq[0].at(-1)+'-0'),'move');
    assert.equal(H.act(s,'check'),'pass');
    for(const stage of [1,2]){
      H.act(s,'next');
      const leg=s.times[stage+1]-s.times[0];
      assert.equal(leg%5,0);
      assert.ok(leg>=20&&leg<=55);
      for(let i=0;i<leg;i+=5)assert.equal(H.act(s,'plus'),'move');
      assert.equal(H.act(s,'check'),stage===2?'finish':'pass');
    }
    assert.equal(H.rank(s),2);
  }
});
test('宝箱拼锁穷举所有排列核对最大、最小和最近，零不能坐千位，交换不复制',()=>{
  for(let seed=0;seed<100;seed++){
    const s=H.create('numbers',rng(seed*41));
    const all=[];
    for(const a of s.cards)for(const b of s.cards)for(const c of s.cards)for(const d of s.cards){
      if(a&&new Set([a,b,c,d]).size===4)all.push(1000*a+100*b+10*c+d);
    }
    assert.equal(all.length,18);
    assert.equal(s.goals[0],Math.max(...all));assert.equal(s.goals[1],Math.min(...all));
    assert.equal(Math.abs(s.goals[2]-s.targetNum),Math.min(...all.map(n=>Math.abs(n-s.targetNum))));
    visit(s,Array.from(s.cards).sort().map(d=>'card-'+s.cards.indexOf(d)));
    assert.equal(H.act(s,'check'),'retry');
    H.act(s,'put-1-2');
    assert.equal(new Set(s.slots).size,4);
    visit(s,['slot-2','reset']);
    for(let i=0;i<3;i++){
      visit(s,order(s));
      assert.equal(H.act(s,'check'),i===2?'finish':'pass');
      if(i<2)H.act(s,'next');
    }
  }
});
test('账本医生的进位、退位、连续隔零退位都恰好错在一位，原单据不被误改',()=>{
  const positions=new Set();
  for(let seed=0;seed<300;seed++){
    const s=H.create('sums',rng(seed*73));
    for(const [j,q] of s.ledgers.entries()){
      const correct=String(j?q.a-q.b:q.a+q.b);
      assert.equal([...correct].filter((c,i)=>q.wrong[i]!==c).length,1);
      assert.equal(correct.length,q.wrong.length);
      assert.equal(q.value,+correct);
      assert.equal(q.place,correct.length-(j===2?3:2));positions.add(q.place);
      const original=q.wrong;
      visit(s,['col-0','digit-0']);assert.equal(H.act(s,'check'),'retry');
      assert.equal(q.wrong,original);
      H.act(s,'roll-'+q.place+'-'+correct[q.place]);
      assert.equal(H.act(s,'check'),j===2?'finish':'pass');
      if(j<2)H.act(s,'next');
    }
    assert.equal(H.rank(s),1);
  }
  assert.equal(positions.size,3);
});
test('小鱼、青蛙都能创作来与走的故事，可重编，支持一只不剩与最多八只',()=>{
  const endings=new Set();
  for(let seed=0;seed<20;seed++)for(const t of [0,1])for(const dir of [-1,1]){
    const s=H.create('comic',rng(seed*43));
    H.act(s,'kind-'+t);
    const other=s.animals.indexOf(1-t);
    assert.equal(H.act(s,'mark-'+other),'hint');assert.equal(s.marked.length,0);
    s.animals.forEach((v,i)=>{if(v===t)H.act(s,'mark-'+i)});
    const n=s.marked.length;
    assert.ok(n>=3&&n<=5);
    visit(s,['check','next',dir===1?'add':'take']);
    const start=dir===1?n:0;
    visit(s,['stamp-'+start,'stamp-'+(start+1),'stamp-'+(start+2),'check','next','rewrite']);
    assert.equal(s.stamps.length,3);
    visit(s,['check','next']);
    const v=n+dir*3;
    endings.add(v);
    H.act(s,'digit-'+v);
    assert.equal(H.act(s,'check'),'finish');
  }
  assert.ok(endings.has(0)&&endings.has(8));
});
test('独立枚举验证双向地图最短路；绕路、提前归家均可撤销重画，完成后不再结算',()=>{
  for(let seed=0;seed<150;seed++){
    const s=H.create('spring',rng(seed*51));
    const {best,route}=paths(s);
    assert.equal(s.best,best);
    assert.equal(H.act(s,'node-3'),'hint');
    visit(s,['node-1','node-0','undo','node-3','node-2','node-0']);
    assert.equal(H.home(s),true);
    visit(s,['digit-1','check','erase']);
    const slow=H.total(s);
    if(slow>best){
      visit(s,[...String(slow)].map(d=>'digit-'+d));
      assert.equal(H.act(s,'check'),'pass');
      assert.ok(H.rank(s)<3);
    }
    H.act(s,'reset');
    visit(s,route.slice(1).map(v=>'node-'+v));
    visit(s,[...String(best)].map(d=>'digit-'+d));
    assert.equal(H.act(s,'check'),'finish');assert.equal(H.rank(s),3);
    assert.equal(H.act(s,'next'),'');
  }
});
function game(){
  const calls=[],guides=[],els={},events=new Map();
  let state,hover=null;
  const handlers=id=>({
    addEventListener(k,fn){events.set(id+k,fn)},
    removeEventListener(k,fn){if(events.get(id+k)===fn)events.delete(id+k)}
  });
  const el=id=>els[id]??={...handlers(id),style:{},classList:{add(){},remove(){}},
    querySelector(){return null},querySelectorAll(){return []},getBoundingClientRect(){return {left:0,top:0,width:1128*.75,height:444*.75}}};
  const ctx=createContext({
    ...handlers(''),document:{...handlers('doc'),getElementById:el,elementFromPoint:()=>hover,hidden:false},scene:el('scene'),
    button:(a,b,c,d)=>'<button class="'+c+'" data-act="'+a+'" '+d+'>'+b+'</button>',back:a=>'back:'+a,companion:()=>'',
    swap(mode,html){assert.equal(mode,'harbor');assert.ok(html.includes('back:bk-return'));ctx.finishIsland?.()},
    sheet:{hidden:true},sound:{play(){}},burst(){},guide:k=>guides.push(k),finishQuest:(...args)=>calls.push(args)
  });
  art.runInContext(ctx);
  const rules=script.runInContext(ctx),create=rules.create;
  rules.create=(id)=>state=create(id,rng(371));
  const key=k=>events.get('keydown')({key:k,preventDefault(){}});
  function swipe(source,from,to,drop,steps=[]){
    const node={...el(source),dataset:{drag:source},closest:()=>node};
    hover=drop?{...el(drop),dataset:{drop},closest:()=>hover}:null;
    function fire(type,[x,y]){events.get(type)({target:node,pointerId:5,button:0,clientX:x*.75,clientY:y*.75})}
    fire('hb-workpointerdown',from);
    for(const v of steps.concat([to]))fire('pointermove',v);
    fire('pointerup',to);
  }
  function click(a){
    const markup=els['hb-work'].innerHTML+els['hb-actions'].innerHTML;
    assert.ok(markup.includes('data-act="harbor-'+a+'"'),a);
    assert.equal(ctx.harborAction('harbor-'+a),true);
  }
  return {ctx,els,calls,events,guides,click,swipe,key,get s(){return state}};
}
test('五个真实入口能靠可见按钮、键盘走通，离开清理监听，后台与旧回调均不重复提交',()=>{
  const g=game();
  assert.equal(g.ctx.openHarbor('bad-id'),false);
  for(const id of ['time','numbers','sums','comic','spring']){
    assert.equal(g.ctx.openHarbor(id),true);
    const s=g.s,act=g.ctx.harborAction,count=g.calls.length;
    g.ctx.document.hidden=true;
    assert.equal(act('harbor-check'),false);
    g.ctx.document.hidden=false;
    if(id==='spring'){
      const {route,best}=paths(s);
      route.slice(1).forEach(i=>g.click('node-'+i));
      [...String(best)].forEach(g.key);g.click('check');
    }else for(let j=0;j<3;j++){
      if(id==='numbers'||id==='time'&&j===0)order(s).forEach(g.click);
      if(id==='time'&&j>0)for(let i=0;i<H.duration(s);i+=5)g.key('ArrowRight');
      if(id==='sums'){
        const q=s.ledgers[j];g.click('col-'+q.place);g.key(String(q.value)[q.place]);
      }
      if(id==='comic'){
        if(!j)s.animals.forEach((v,i)=>{if(v===s.kind)g.click('mark-'+i)});
        if(j===1)g.click('stamp-7');
        if(j===2)g.key(String(H.amount(s)+1));
      }
      g.click('check');if(j<2)g.click('next');
    }
    assert.equal(s.done,true);
    assert.equal(g.events.size,0);assert.equal(act('harbor-check'),false);
    assert.equal(g.calls.length,count+1);assert.deepEqual(g.calls.at(-1),[id,3]);
  }
  assert.deepEqual(g.guides,['hbTime','hbNumbers','hbSums','hbComic','hbSpring']);
});
test('缩放手势模拟覆盖换票、拨针、滚数、贴纸和连续划路线，场景切换撤销手势',()=>{
  const g=game();
  g.ctx.openHarbor('time');
  const i=Number(order(g.s)[0].at(-1));
  g.swipe('tile-'+i,[21,45],[245,89],'slot-0');
  assert.equal(g.s.slots[0],i);
  order(g.s).slice(1).forEach(g.click);g.click('check');g.click('next');
  g.swipe('dial',[564,40],[704,222]);assert.equal(g.s.elapsed,15);
  g.ctx.openHarbor('sums');
  const n=Number(g.s.ledgers[0].wrong[1]);
  g.swipe('roll-1',[101,235],[101,206]);assert.equal(g.s.ink,n+1);
  g.ctx.openHarbor('comic');
  g.s.animals.forEach((v,j)=>{if(v===g.s.kind)g.click('mark-'+j)});
  g.click('check');g.click('next');
  g.swipe('sticker',[44,222],[701,323],'stamp-7');
  assert.deepEqual(Array.from(g.s.stamps),[7]);
  g.ctx.openHarbor('spring');
  g.swipe('node-0',[76,222],[76,222],null,[[380,61],[380,383]]);
  assert.deepEqual(Array.from(g.s.path),[0,1,4,2,0]);
  g.ctx.finishIsland();
  assert.equal(g.events.size,0);assert.equal(g.calls.length,0);
});
