import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Script,createContext} from 'node:vm';
const script=new Script(readFileSync(new URL('../prototype/puzzle.js',import.meta.url),'utf8')+'\n;flowerPuzzle;');
const P=script.runInContext(createContext({}));
function random(seed){
  return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
}
// 独立按数独三条规则计数，不调用游戏的候选格或答案判定。
function solutions(input){
  const board=Array.from(input),solved=[];
  function scan(){
    const i=board.indexOf(0);
    if(i===-1){solved.push(board.join(''));return}
    const x=i%4,y=Math.floor(i/4);
    const used=new Set();
    for(let j=0;j<4;j++){
      used.add(board[4*y+j]);used.add(board[4*j+x]);
      used.add(board[8*Math.floor(y/2)+2*Math.floor(x/2)+4*Math.floor(j/2)+j%2]);
    }
    for(let n=1;n<=4;n++)if(!used.has(n)){
      board[i]=n;scan();board[i]=0;
    }
  }
  scan();return solved;
}
test('三轮依次空 4、8、11 格，变式均唯一解，逐步排除就能填完',()=>{
  const puzzles=[new Set(),new Set(),new Set()];
  for(let seed=0;seed<120;seed++){
    const s=P.create(random(seed+70));
    for(let round=0;round<3;round++){
      const holes=[4,8,11][round];
      assert.equal(s.round,round);
      assert.equal(s.board.filter(n=>!n).length,holes);
      puzzles[round].add(s.board.join(''));
      assert.deepEqual(solutions(s.board),[s.answer.join('')]);
      for(let count=0;count<holes;count++){
        const options=P.options(s.board,s.at);
        assert.equal(options.length,1);
        const result=P.action(s,'num-'+options[0]);
        assert.equal(result,count+1===holes?(round===2?'finish':'pass'):'light');
      }
      assert.equal(s.board.join(''),s.answer.join(''));
      if(round<2)assert.equal(P.action(s,'next'),'new');
    }
    assert.equal(P.rank(s),3);
    assert.equal(s.done,true);
  }
  for(const seen of puzzles)assert.ok(seen.size>55);
});
test('错填高亮同组数字，给定格锁定，提示先讲理由再给答案，不替孩子落子',()=>{
  const s=P.create(random(127));
  const initial=s.board.join(''),at=s.at,given=s.board.findIndex(Boolean);
  for(const key of ['cell-'+given,'num-0','cell-20','num-11','next'])assert.equal(P.action(s,key),'');
  assert.equal(at,s.at);
  const n=s.answer[at]%4+1;
  assert.equal(P.action(s,'num-'+n),'wrong');
  assert.equal(s.bad.length,1);
  assert.equal(s.board[s.bad[0]],n);
  assert.equal(P.action(s,'hint'),'hint');
  assert.ok(s.text.includes('缺谁'));
  assert.equal(P.rank(s),3);
  P.action(s,'hint');P.action(s,'hint');
  assert.ok(s.text.includes(String(s.answer[s.at])));
  assert.equal(P.rank(s),2);
  assert.equal(s.board.join(''),initial);
  P.action(s,'num-'+s.answer[at]);
  assert.equal(s.board[at],s.answer[at]);
  assert.equal(P.action(s,'cell-'+at),'');
});
test('换题只重开当前扇，已点亮部分需再次确认，固定随机数仍能换题',()=>{
  const s=P.create(()=>0);
  for(let i=0;i<4;i++)P.action(s,'num-'+s.answer[s.at]);
  P.action(s,'next');
  const original=s.board.join('');
  assert.equal(P.action(s,'change'),'new');
  assert.notEqual(s.board.join(''),original);
  P.action(s,'num-'+s.answer[s.at]);
  const progress=s.board.join('');
  assert.equal(P.action(s,'change'),'select');
  assert.equal(s.board.join(''),progress);
  assert.equal(P.action(s,'change'),'new');
  assert.equal(s.round,1);
  assert.equal(s.board.filter(n=>!n).length,8);
});
test('多个答案可选时提示改指能确定的空格，三个关卡均看答案也保留一星',()=>{
  const s=P.create(random(6));
  for(let round=0;round<3;round++){
    const j=s.board.findIndex((_,i)=>P.options(s.board,i).length>1);
    if(j!==-1){
      P.action(s,'cell-'+j);
      const other=P.options(s.board,j).find(v=>v!==s.answer[j]);
      assert.equal(P.action(s,'num-'+other),'wrong');
      assert.equal(s.board[j],0);
    }
    P.action(s,'hint');
    assert.equal(P.options(s.board,s.at).length,1);
    P.action(s,'hint');
    for(let i=0;i<16&&!s.complete;i++)P.action(s,'num-'+s.answer[s.at]);
    if(round<2)P.action(s,'next');
  }
  assert.equal(P.rank(s),1);
});
test('真实按钮、键盘和场景退出处理，最后一格同步单次结算',()=>{
  const nodes={},calls=[],guides=[];
  let keyboard,s,screen;
  const ctx=createContext({
    button:(key,label,cls,attrs)=>'<button data-act="'+key+'" class="'+cls+'" '+attrs+'>'+label+'</button>',
    back:key=>'back:'+key,companion:()=>'',sound:{play(){}},burst(){},
    swap(mode,html){assert.equal(mode,'puzzle');ctx.finishIsland?.();screen=html},
    $:id=>nodes[id]??={},scene:{querySelector:()=>null},sheet:{hidden:true},document:{hidden:false},
    guide:id=>guides.push(id),finishLesson:(...a)=>calls.push(a),
    addEventListener(event,fn){if(event==='keydown')keyboard=fn},
    removeEventListener(event,fn){if(fn===keyboard)keyboard=null}
  });
  const rules=script.runInContext(ctx),create=rules.create;
  rules.create=()=>s=create(random(76));
  ctx.openPuzzle();assert.ok(screen.includes('back:bk-return'));
  const old=ctx.puzzleAction;ctx.finishIsland();
  assert.equal(old('puzzle-num-1'),false);assert.equal(keyboard,null);
  ctx.openPuzzle();assert.deepEqual(guides,['bookMaze','bookMaze']);
  const act=ctx.puzzleAction,press=key=>keyboard({key,preventDefault(){}});
  const orig=s.at;
  press('ArrowRight');assert.notEqual(s.at,orig);
  assert.ok(nodes['puz-board'].innerHTML.includes('puzzle-cell-'+orig));act('puzzle-cell-'+orig);
  ctx.document.hidden=true;press(String(s.answer[s.at]));ctx.document.hidden=false;
  assert.equal(s.board[s.at],0);
  for(let i=0;i<30&&!s.done;i++){
    const key=s.complete?'next':'num-'+s.answer[s.at];
    assert.ok(nodes['puz-picks'].innerHTML.includes('puzzle-'+key));
    if(i%2)press(s.complete?'Enter':key.at(-1));
    else act('puzzle-'+key);
  }
  assert.equal(keyboard,null);
  act('puzzle-next');act('puzzle-num-1');
  assert.deepEqual(calls,[['sums',3,3]]);
});
