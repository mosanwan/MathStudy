import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Script,createContext} from 'node:vm';

const scripts=['art','questions','fishing','angler','chants','facts','trailschool','coursewalk'].map(name=>
  new Script(readFileSync(new URL('../prototype/'+name+'.js',import.meta.url),'utf8'),{filename:name+'.js'}));
const pairs=Array.from({length:9},(_,i)=>Array.from({length:i+1},(_,j)=>String(j+1)+(i+1))).flat();
const keys=['mul','div'].flatMap(type=>pairs.map(id=>type+id));
function setup(saved={}){
  let n=871,keyTimer;
  const p={grade:2,topic:[0,0,1],limit:5,difficulty:0,spent:0,trips:Array(7).fill(0),review:[],...structuredClone(saved)};
  const node=()=>({classList:new Set(),setAttribute(){}}),empty=()=>'';
  const voices=[],launches=[];
  const ctx=createContext({
    Math:Object.assign(Object.create(Math),{random:()=>((n=Math.imul(n,1664525)+1013904223>>>0)/2**32)}),
    Date:class extends Date{constructor(){super(2028,1,29,23,59)}},
    progress:p,mode:'family',yearNames:['','一年级','二年级'],scene:{querySelector:node},document:{getElementById:node},
    turnTimer:null,setTimeout(fn){keyTimer=fn;return 1},save(){ctx.saved=structuredClone(p)},
    online:{publish:empty},sound:{play:empty},burst:empty,guide:id=>voices.push(id),
    back:empty,companion:empty,button:(k,body)=>'<button data-act="'+k+'">'+body+'</button>',
    swap(mode,html){ctx.html=html;ctx.mode=mode},playClaw:(...a)=>launches.push(a),
    family(){ctx.mode='family'}
  });
  for(const src of scripts)src.runInContext(ctx);
  const {F,C}=new Script('({F:factLog,C:courseWalk})').runInContext(ctx);
  F.init(p);p.day=ctx.localDay();
  return {F,C,ctx,p,voices,launches,next:()=>keyTimer()};
}
const {F}=setup();
const idOf=(a,b)=>String(Math.min(a,b))+Math.max(a,b);

test('每句口诀对应一条乘法和一条除法记录，互不覆盖，读档过滤非法内容',()=>{
  assert.deepEqual([...F.ids],pairs);
  const p={facts:{mul11:{tries:2,right:3,run:9,last:12},div99:{tries:1,right:-7,run:12,last:'bad'},
    mul98:{tries:5},mul29:{tries:Infinity},div27:{tries:2.5},mul13:{tries:0},other:{tries:1}}};
  F.init(p);
  assert.deepEqual(structuredClone(p.facts),{mul11:{tries:2,right:2,run:2,last:12},div99:{tries:1,right:0,run:0,last:0}});
  for(const args of [['10','div',true],['92','mul',false],['11','mixed',true],['12','mul',1]]){
    assert.equal(F.record(p,...args),false);
  }
  const clean={};F.init(clean);
  for(const id of pairs){
    const {a,b,n,id:voice}=F.entry(id);
    assert.deepEqual([a,b,n,voice],[+id[0],+id[1],a*b,'chant'+id]);
    assert.equal(F.record(clean,id,'mul',true,303),true);
    assert.equal(F.info(clean,id,'div').status,'new');
    assert.equal(F.record(clean,id,'div',false,304),true);
  }
  const restored=JSON.parse(JSON.stringify(clean));F.init(restored);
  assert.deepEqual(Object.keys(restored.facts).sort(),[...keys].sort());
  for(const id of pairs){
    assert.deepEqual({...restored.facts['mul'+id]},{tries:1,right:1,run:1,last:303});
    assert.deepEqual({...restored.facts['div'+id]},{tries:1,right:0,run:0,last:304});
  }
});

test('按本地自然日复习，连对间隔为 1、1、3、7 天，错答立即排回复习并重置连对',()=>{
  const d=F.day(new Date(2028,1,29,0,0));
  assert.equal(F.day(new Date(2028,1,29,23,59,59)),d);
  assert.equal(F.day(new Date(2028,2,1,0,0)),d+1);
  const p={};F.init(p);
  for(const type of ['mul','div']){
    let now=d;
    const check=day=>F.info(p,'67',type,day);
    assert.equal(check(now).next,null);
    for(const [i,delay] of [1,1,3,7,7].entries()){
      F.record(p,'67',type,true,now);
      assert.equal(check(now).run,i+1);
      assert.equal(check(now).next,now+delay);
      assert.equal(check(now+delay-1).status,i<2?'growing':'known');
      now+=delay;
      assert.equal(check(now).status,'due');
    }
    F.record(p,'67',type,false,now);
    assert.deepEqual({...check(now)},{id:'67',type,tries:6,right:5,run:0,status:'due',last:now,next:now});
    F.record(p,'67',type,true,now);
    assert.equal(check(now).run,1);assert.equal(check(now).next,now+1);
  }
});

test('计划先练指定句、首错、到期、未练，最后才是成长和熟练，同轮不重复',()=>{
  const {F,p}=setup(),now=300;
  for(const [id,day,count] of [['22',299,1],['23',293,3],['24',300,1],['25',300,4]]){
    for(let i=0;i<count;i++)F.record(p,id,'mul',true,day);
  }
  F.record(p,'89','mul',false,299);F.record(p,'99','mul',false,300);
  const before=JSON.stringify(p);
  assert.deepEqual([...F.plan(p,'mul','',now)],['89','99','23','22']);
  assert.deepEqual([...F.plan(p,'mul','25',now)],['25','89','99','23']);
  const all=Array.from(F.plan(p,'mul','bogus',now,()=>.5,45));
  assert.equal(new Set(all).size,45);
  assert.deepEqual(all.slice(-2),['24','25']);
  assert.ok(all.slice(4,-2).every(id=>F.info(p,id,'mul',now).status==='new'));
  assert.deepEqual([...F.plan(p,'div','',now,()=>.5)],pairs.slice(0,4));
  assert.equal(JSON.stringify(p),before);
});

test('钓鱼把交换因数、逆向除法、缺数题归到同一句，排除多步题和表外题',()=>{
  for(const id of pairs){
    const a=+id[0],b=+id[1],n=a*b;
    for(const [x,y] of [[a,b],[b,a]])for(const [text,answer,type] of [
      [x+' × '+y+' ＝ ？',n,'mul'],['□×'+y+'='+n,x,'mul'],[x+'×□='+n,y,'mul'],
      [n+' ÷ '+x+' = ？',y,'div'],['□÷'+y+'＝'+x,n,'div'],[n+'÷□='+x,y,'div']
    ])assert.deepEqual({...F.fish({text,answer:String(answer)})},{id,type},text);
  }
  for(const text of ['7 × 6 + 1 ＝ ？','42 ÷ 6 − 1 ＝ ？','4 × 0 ＝ 0','10 × 1 ＝ 10','42 ÷ 5 ＝ 8','3.5 × 2 ＝ 7','4 ＋ 3 ＝ 7']){
    assert.equal(F.fish({text,answer:'7'}),undefined);
  }
  const {ctx}=setup();
  for(const difficulty of [0,1,2])for(const topic of [0,1]){
    const seen=new Set();
    for(let i=0;i<1200;i++){
      const q=ctx.questQuestion(2,topic,difficulty),link=F.fish(q);
      if(difficulty===2){assert.equal(link,undefined);continue}
      const [x,y,z]=q.text.replace(/[？□]/,q.answer).match(/\d+/g).map(Number);
      const type=q.text.includes('×')?'mul':'div';
      assert.deepEqual({...link},{type,id:idOf(type==='mul'?x:z,y)});
      seen.add(type+link.id);
    }
    if(difficulty!==2)assert.deepEqual([...seen].sort(),keys.filter(k=>(+k[4]>6)===!!topic).sort());
  }
});

test('真实钓鱼首错立即存档，重开后的连错、补答、重复点按和错题重练都不重复计数',()=>{
  const m=setup(),{ctx,p}=m;
  const fish=(text,answer)=>({text,answer,options:['0',answer,'100'],hint:'再试试'});
  p.run={grade:2,topic:1,difficulty:0,lives:3,index:0,wrong:[],combo:0,started:false,
    qs:[fish('7 × 8 ＝ ？','56'),fish('56 ÷ 8 ＝ ？','7'),fish('7 × 8 + 1 ＝ ？','57')]};
  ctx.fishGame();
  ctx.answerFish(-1);ctx.answerFish(3);
  assert.equal(Object.keys(p.facts).length,0);
  ctx.answerFish(0);ctx.answerFish(1);
  assert.equal(ctx.saved.facts.mul78.tries,1);
  assert.equal(ctx.saved.facts.mul78.right,0);
  const resumed=setup(ctx.saved),g=resumed.ctx;
  g.fishGame();g.answerFish(0);
  assert.equal(g.mode,'fish');
  g.answerFish(2);resumed.next();
  g.answerFish(1);resumed.next();
  assert.equal(g.progress.facts.mul78.tries,1);
  assert.equal(g.progress.facts.mul78.right,0);
  g.answerFish(1);resumed.next();
  assert.equal(g.progress.facts.div78.run,1);
  g.answerFish(1);
  assert.equal(g.saved.run,null);
  assert.equal(g.saved.review.length,1);
  const before=JSON.stringify(g.saved.facts);
  g.fishFact({grade:3,wrong:[]},fish('7 × 8 ＝ ？','56'),true);
  g.beginRetry(g.progress.review[0]);
  g.answerRetry(null);
  g.answerRetry(new Script('retry.options.indexOf(retry.q.answer)').runInContext(g));
  assert.equal(JSON.stringify(g.saved.facts),before);
});

test('浮漂帮助过的当前题无论对错都不进花圃，留在本局的浮漂标记不影响下一题',()=>{
  for(const first of [1,2]){
    const {p,ctx,next}=setup();
    const q={text:'8 × 9 ＝ ？',answer:'72',options:['64','72','81'],hint:'再想想'};
    p.run={grade:2,topic:1,difficulty:0,lives:3,index:0,wrong:[],combo:0,started:false,
      qs:[q,{...q,text:'9 × 8 ＝ ？'}]};
    assert.equal(ctx.anglerFloat(p.run,()=>0),true);
    assert.equal(p.run.floatHint.skip,0);
    ctx.fishGame();ctx.answerFish(first);next();
    if(first===2){ctx.answerFish(1);next()}
    assert.equal(p.facts.mul89,undefined);
    assert.equal(p.run.index,1);
    assert.equal(ctx.anglerFloat(p.run),false);
    ctx.answerFish(1);
    assert.equal(ctx.saved.facts.mul89.tries,1);
    assert.equal(ctx.saved.facts.mul89.right,1);
  }
});

function walk(C,s,k){
  for(let i=0;i<35&&!s.armed;i++)C.step(s,{x:0,z:0},.04);
  assert.ok(s.armed);
  const [x,z]=s.stops[k];
  for(let n=0;n<40;n++){
    const d=Math.hypot(x-s.x,z-s.z);
    const e=C.step(s,{x:(x-s.x)/d,z:(z-s.z)/d},.04);
    if(e)return e.type;
  }
  assert.fail('没有到达花环');
}

test('十八场口诀接力走完全部 90 个题位，记录首答，连续碰错及改对只计一次',()=>{
  const {C,p,ctx}=setup();
  for(const type of ['mul','div'])for(let row=1;row<=9;row++){
    const s=C.create(type,0,row);
    assert.equal(s.cards.length,row);
    const seen=new Set();
    for(let i=0;i<row;i++){
      const q=C.prompt(s),answer=q.choices[q.correct],link=F.fish({text:q.text,answer});
      assert.equal(link.type,type);
      assert.equal(link.id[1],String(row));
      assert.equal(q.voice,'chant'+link.id);
      assert.equal(q.factType,type);
      seen.add(link.id);
      const key=type+link.id;
      assert.equal(p.facts[key],undefined);
      if(i%2===0){
        assert.equal(walk(C,s,(q.correct+1)%3),'miss');
        assert.equal(ctx.saved.facts[key].run,0);
        assert.equal(walk(C,s,(q.correct+2)%3),'miss');
      }
      assert.equal(walk(C,s,q.correct),i+1===row?'done':'yes');
      assert.equal(p.facts[key].tries,1);
      assert.equal(p.facts[key].right,i%2);
    }
    assert.equal(seen.size,row);
  }
  assert.deepEqual(Object.keys(ctx.saved.facts).sort(),[...keys].sort());
});

test('常规跑道中花灯、平均挂灯映射到乘法、除法，乘加和乘减不计入',()=>{
  const {C,p}=setup();
  const s=C.create('mul',3);
  for(const q of s.cards){
    const old=JSON.stringify(p.facts);
    walk(C,s,q.correct);
    if(!q.voice)assert.equal(JSON.stringify(p.facts),old);
    else assert.ok(p.facts['mul'+q.voice.slice(5)]);
  }
  assert.equal(Object.values(p.facts).reduce((a,v)=>a+v.tries,0),2);
  for(const [id,i] of [['mul',1],['div',0],['table',2],['autumn',0],['autumn',2]]){
    const r=C.create(id,i);
    for(const q of r.cards){
      if(q.text.includes('每排')||q.text.includes('平均挂在')){
        const [a,b]=q.text.match(/\d+/g).map(Number),mul=q.text.includes('每排');
        assert.equal(q.factType,mul?'mul':'div');
        assert.equal(q.voice,'chant'+idOf(mul?a:a/b,b));
      }
      walk(C,r,q.correct);
      if(q.voice)assert.ok(p.facts[q.factType+q.voice.slice(5)]);
    }
  }
});

test('花圃切换乘除、听口诀、选中优先练习和返回不污染进度',()=>{
  const {ctx,voices,p,launches}=setup();
  ctx.factAction('facts');
  assert.equal(ctx.mode,'facts');
  assert.equal(ctx.html.match(/data-act="fl-pick-/g).length,45);
  ctx.factAction('fl-tab-div');ctx.factAction('fl-pick-67');ctx.factAction('fl-say');
  assert.equal(voices.at(-1),'chant67');
  assert.match(ctx.html,/42 ÷ 7 = 6/);
  ctx.factAction('fl-focus');ctx.factAction('fl-play');
  assert.deepEqual(launches,[['div','67'],['div','']]);
  assert.equal(Object.keys(p.facts).length,0);
  ctx.factAction('escape');
  assert.equal(ctx.mode,'family');
});
