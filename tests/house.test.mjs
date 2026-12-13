import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createContext, Script} from 'node:vm';

const load = name => new Script(readFileSync(new URL('../prototype/' + name + '.js', import.meta.url), 'utf8'),
  {filename: name + '.js'});
const ctx = createContext({});
for (const name of ['vendor/three.min','art','garden','festival','adventure','toys','cat3d','room','bowl','house']) {
  load(name).runInContext(ctx);
}
const {safePose, fitsHouse, placeToy, THREE} = ctx;
const {gifts, paws, toyRadii, roomActions, lengths3} = new Script(
  '({gifts, paws, toyRadii, roomActions, lengths3})').runInContext(ctx);
const ids = Array.from(gifts, ([id]) => id);
function setup(done = 3, old = {}) {
  const p = ctx.progress = {done, festival: 0, trips: [0,0,0], owned: [], placed: [], ...old};
  const layout = Object.fromEntries(ids.map(id => [id, safePose(id, p.houseLayout)]));
  return {p, layout, put: (id, pose = layout[id]) => placeToy(p, id, pose, layout, paws())};
}

test('旧档缺少布局时保留六件旧家具的位置，另六件玩具不会挤占原位', () => {
  const {p, layout, put} = setup(1, {owned: ['yarn'], placed: ['yarn']});
  assert.equal(ids.length, 12);
  assert.deepEqual(ids.slice(0,6),['yarn','flowers','tent','mill','fishlamp','cushion']);
  assert.deepEqual(ids.slice(0,6).map(id=>[...layout[id]]),[
    [3.6,1.55,0],[-6.1,-2.6,0],[-2.4,-2.75,0],[6.1,-2.5,0],[2.35,-2.8,0],[-3.8,1.7,0]
  ]);
  for (const id of ids) assert.ok(fitsHouse(id, layout[id], layout, ids), id);
  assert.equal(paws(), 0);
  assert.equal(put('yarn', [1,1,4]), true);
  assert.deepEqual([...p.houseLayout.yarn], [1,1,4]);
  assert.deepEqual(p.owned, ['yarn']);
  assert.deepEqual(p.placed, ['yarn']);
  assert.equal(paws(), 0);
});

test('损坏的坐标回退且不污染默认值，合法位置保留，越界坐标夹紧，角度按八档取整', () => {
  const original = [...safePose('tent')];
  for (const tent of [null, 'bad', [1], [0,0,NaN], [Infinity,0,0], [1,'2',3]]) {
    const result = safePose('tent', {tent});
    assert.deepEqual([...result], original);
    result[0] = 50;
  }
  assert.deepEqual([...safePose('tent')], original);
  assert.deepEqual([...safePose('tent', {tent: [1.25,-2,6]})], [1.25,-2,6]);
  assert.deepEqual([...safePose('tent', {tent: [9,-9,9.7]})], [6.8,-3.72,2]);
  assert.deepEqual([...safePose('tent', {tent: [-9,9,8]})], [-6.8,3.72,0]);
});

test('房间边界可放，超界拒绝，碰撞包含间距但忽略自身与已收起家具', () => {
  const layout = {tent: [0,0,0], yarn: [2,0,0]};
  const gap = toyRadii.tent + toyRadii.yarn + .17;
  assert.ok(fitsHouse('tent', [6.8,3.72], layout, []));
  for (const xy of [[6.81,0],[-6.81,0],[0,3.73],[0,-3.73]]) {
    assert.equal(fitsHouse('tent', xy, layout, []), false);
  }
  assert.equal(fitsHouse('yarn', [gap-.01,0], layout, ['tent']), false);
  assert.ok(fitsHouse('yarn', [gap,0], layout, ['tent']));
  assert.ok(fitsHouse('yarn', [2,0], layout, ['yarn']));
  assert.ok(fitsHouse('yarn', [0,0], layout, []));
});

test('余额不足、未知物品、越界和重叠一律不改变所有权、余额或布局', () => {
  const {p, layout, put} = setup(2);
  const snapshot = () => structuredClone({p, layout, balance: paws()});
  const before = snapshot();
  assert.equal(put('tent'), false);
  assert.equal(put('unknown', [0,0,0]), false);
  assert.equal(put('mill', [0,5,0]), false);
  assert.deepEqual(snapshot(), before);
  assert.ok(put('flowers', [0,0,0]));
  const after = snapshot();
  assert.equal(put('yarn', [.25,.25,0]), false);
  assert.deepEqual(snapshot(), after);
});

test('首次购买恰好用完余额，移动、旋转、收起重放和读取存档均不重复收费', () => {
  const {p, put} = setup();
  assert.equal(paws(), 3);
  const preview = [2,1,3];
  assert.ok(put('tent', preview));
  preview[0] = 6;
  assert.deepEqual([...p.houseLayout.tent], [2,1,3]);
  assert.equal(paws(), 0);
  assert.ok(put('tent', [1,0,7]));
  p.placed = [];
  assert.equal(paws(), 0);
  const restored = setup(3, JSON.parse(JSON.stringify(p)));
  assert.deepEqual([...restored.layout.tent], [1,0,7]);
  assert.ok(restored.put('tent'));
  assert.deepEqual(restored.p.owned, ['tent']);
  assert.deepEqual(restored.p.placed, ['tent']);
  assert.equal(paws(), 0);
});

// 使用项目自带 Three.js 更新真实网格的世界矩阵，无需 WebGL 或 DOM。
function pose(root) {
  root.updateMatrixWorld(true);
  const values = [];
  root.traverse(node => {
    if (node.isMesh) values.push(...node.matrixWorld.elements);
  });
  assert.ok(values.length > 0 && values.every(Number.isFinite));
  return values;
}

test('十二件家具分别能响应互动，动画不接管家具布置的位置和朝向', () => {
  for (const id of ids) {
    const toy = ctx.makeToy3D(id), idle = ctx.makeToy3D(id);
    assert.ok(toy.root.isGroup && lengths3[roomActions[id]] > 0, id);
    for (const item of [toy, idle]) {
      item.root.position.set(1,0,-2);
      item.root.rotation.y = Math.PI/4;
      item.update(.3,0);
    }
    idle.update(.38,0);
    const calm = pose(idle.root);
    toy.update(.38,1);
    const active = pose(toy.root);
    assert.ok(active.some((v,i) => Math.abs(v-calm[i]) > 1e-5), id);
    toy.update(1,0);
    pose(toy.root);
    assert.deepEqual([...toy.root.position.toArray()], [1,0,-2]);
    assert.equal(toy.root.rotation.y, Math.PI/4);
  }
});

test('三种毛色和头饰支持小屋动作，打盹时头部降低，回到行走和跳跃状态仍可更新', () => {
  for (const [style, hat] of [['ginger','bow'],['milk','flower'],['silver','crown']]) {
    const cat = ctx.makeKitten3D(style, hat);
    const point = new THREE.Vector3();
    const awake = cat.mouth.getWorldPosition(point).y;
    let time = 0;
    for (const [action, duration] of Object.entries(lengths3)) {
      for (const age of [0, duration/2, duration]) {
        cat.update(time+age,0,0,false,0,{action,age,lookX:.4,lookY:-.25});
        pose(cat.root);
        if (action === 'nap' && age === duration/2) assert.ok(cat.mouth.getWorldPosition(point).y < awake);
      }
      time += duration;
    }
    cat.update(time+.1,1,.5,true,.2);
    pose(cat.root);
  }
});

test('购买新玩具会自动预览空位，收起重放和读档不挪走旧物也不重新收费',()=>{
  const old={owned:['yarn'],placed:['yarn'],houseLayout:{yarn:[0,3.53,5]}};
  const {layout,p,put}=setup(3,{...old,trips:[50]});
  const before=[...layout.yarn];
  assert.ok(!fitsHouse('piano',layout.piano,layout,p.placed));
  for(const id of ids.slice(6)){
    const preview=ctx.toyPreview(id,layout,p.placed);
    assert.ok(put(id,preview),id);
    assert.deepEqual([...layout.yarn],before);
  }
  assert.equal(paws(),34);
  p.placed=['yarn'];
  const restored=setup(3,JSON.parse(JSON.stringify(p)));
  for(const id of ids.slice(6))assert.ok(restored.put(id));
  assert.equal(paws(),34);
  assert.deepEqual([...restored.layout.yarn],before);
  for(const bad of [[],null,[2,1],[2,1,Infinity],[NaN,1,2]])assert.equal(restored.put('whale',bad),false);
});

test('琴键随八个旋转朝向变换，猫在琴外不会误触',()=>{
  for(let r=0;r<8;r++){
    const pose=[-1.52,2.2,r],a=r*Math.PI/4;
    for(let n=1;n<=6;n++){
      const d=(n-3.5)*.402;
      assert.equal(ctx.pianoKey(pose,pose[0]+d*Math.cos(a),pose[1]-d*Math.sin(a)),n);
    }
    assert.equal(ctx.pianoKey(pose,pose[0]+.72*Math.sin(a),pose[1]+.72*Math.cos(a)),0);
  }
});

test('三段起跳高度递增，转台转满一圈，箱盖避开探头时机，新家具网格有预算',t=>{
  const peaks=[0,0,0];
  let draws=0,triangles=0;
  for(const id of ids.slice(6)){
    const toy=ctx.makeToy3D(id);
    toy.root.traverse(node=>{
      if(!node.isMesh)return;
      draws++;
      triangles+=(node.geometry.index?.count||node.geometry.attributes.position.count)/3;
    });
    for(let n=0;n<269;n++){
      const age=n/60;
      const p=ctx.toyMotion(id,age);
      toy.update(age,1,p);pose(toy.root);
      assert.ok(p.h>=0&&p.scale>.3&&p.jump>=0&&p.jump<=1);
      if(id==='spring'&&age<3){
        const j=Math.floor(age);
        peaks[j]=Math.max(peaks[j],p.h);
        if(p.compression>.9)assert.ok(toy.root.getObjectByName('trampoline').scale.y<.73);
      }
      if(id==='parcel'&&p.closed>.6)assert.ok(p.scale<.37);
    }
  }
  assert.ok(peaks[0]<peaks[1]&&peaks[1]<peaks[2]&&peaks[2]>2.5);
  assert.equal(ctx.toyMotion('tower',3.89).angle,Math.PI*2);
  assert.equal(ctx.toyMotion('tower',3.89,true).angle,0);
  assert.ok(draws<40&&triangles<40000);
  t.diagnostic('新增六件玩具合计 '+draws+' 个网格，'+triangles+' 个三角形');
});

// 不启动 WebGL。让真实房间对象、射线、移动控制和场景帧循环运行在内存里。
function room(placed=[]){
  const {p}=setup(3,{style:'ginger',owned:[...placed],placed:[...placed],trips:[70]});
  const events=[],nodes={},keys={};
  let view,world,camera,frame,clock=1;
  const noop=()=>{};
  const el=id=>nodes[id]??={style:{},classList:{add:noop,remove:noop,toggle:noop},addEventListener:noop};
  view={getBoundingClientRect:()=>({left:0,top:0,width:1200,height:750}),setPointerCapture:noop};
  const renderer={domElement:view,render(w,c){world=w;camera=c;w.updateMatrixWorld(true)}};
  Object.assign(ctx,{
    console,reduce:false,document:{hidden:false,getElementById:el,createElement:()=>el('new')},
    gameRenderer:()=>renderer,scene:{classList:el('scene').classList,append:noop,prepend:noop},
    sheet:{hidden:true},button:(id,text)=>'<button data-act="'+id+'">'+text+'</button>',
    catKinds:{ginger:{rest:['sit','stretch'],favorite:0}},goHome:()=>'',swap:noop,
    sound:{play:(name,n)=>events.push(name+(n??''))},guide:name=>events.push(name),
    talk:name=>events.push(name),note:noop,burst:noop,save:()=>events.push('save'),
    petEvent:(name,info)=>events.push(name+'-'+(info?.id||'')),
    bindIslandControls:(input,hop,dash)=>{Object.assign(keys,{input,hop,dash});return noop},
    performance:{now:()=>clock},requestAnimationFrame:f=>{frame=f;return 1},
    cancelAnimationFrame:noop,clearStage:noop
  });
  assert.ok(ctx.openHouse(false));
  const tick=(seconds=.04)=>{for(let n=0;n<Math.ceil(seconds/.04);n++){clock+=40;frame(clock)}};
  const tap=(id,height)=>{
    const target=world.getObjectByName('toy-'+id);
    const pt=target.position.clone();pt.y+=height;pt.project(camera);
    view.onpointerdown({button:0,isPrimary:true,pointerId:4,clientX:600+600*pt.x,clientY:375-375*pt.y});
    tick();
  };
  const act=(...ids)=>ids.forEach(id=>{assert.equal(ctx.houseAction(id),true,id);tick()});
  return {p,el,events,world,keys,act,tap,tick,cat:world.getObjectByName('room-kitten')};
}

test('两页货架、两位数编号、购买写入、旋转收起、换页取消和返回小屋',()=>{
  const r=room();
  assert.equal(r.world.getObjectByName('toy-whale'),undefined);
  r.act('house-edit');
  assert.match(r.el('toy-shelf').innerHTML,/toy-5"/);
  assert.doesNotMatch(r.el('toy-shelf').innerHTML,/toy-6"/);
  r.act('toy-page-1','toy-11','toy-turn','toy-page-0');
  assert.equal(r.p.owned.length,0);
  assert.equal(r.world.getObjectByName('toy-whale').visible,false);
  r.act('toy-page-1','toy-10','toy-turn','toy-save');
  assert.deepEqual([...r.p.owned],['tower']);
  assert.equal(r.p.houseLayout.tower[2],1);
  const balance=paws();
  r.act('toy-10','toy-store','toy-10','toy-save','toy-finish');
  assert.equal(paws(),balance);
  assert.equal(r.events.filter(x=>x==='save').length,3);
  assert.deepEqual([...r.p.placed],['tower']);
  assert.equal(r.el('room-play').hidden,false);
  ctx.finishIsland();
});

test('琴谱容错，泡泡不能重复计数，喝水、进食与移动均能安全退出小游戏',()=>{
  const r=room(['piano','whale']);
  r.tap('piano',.22);r.tick(.8);
  assert.ok(r.events.includes('toyPiano'));
  r.act('jam-6','jam-1','jam-2','jam-3');
  assert.ok(!r.el('toy-game').hidden);
  r.act('jam-4');
  assert.ok(r.el('toy-game').hidden);
  r.tap('whale',.51);r.tick(1.25);
  assert.ok(r.events.includes('toyBubble'));
  r.act('jam-pop1','jam-pop1','jam-pop2');
  assert.equal(r.el('jam-goal').textContent,'戳泡泡　2 / 3');
  r.act('jam-pop0');
  assert.equal(r.events.filter(x=>x==='win').length,2);
  r.tap('piano',.21);r.tick(1.44);
  r.act('water');
  assert.ok(r.el('toy-game').hidden);assert.ok(r.events.includes('water-'));
  ctx.houseServe(0);r.tick(.5);
  assert.ok(r.events.includes('favoriteBite'));
  r.tap('piano',.22);
  r.keys.input.left=true;r.tick(.2);
  assert.ok(r.el('toy-game').hidden);
  ctx.finishIsland();
});

test('实际触摸射线启动躲猫猫、三连跳、追蝶和旋转猫架，互动结束小猫落地',()=>{
  const r=room(ids);
  for(const [id,h] of [['parcel',.62],['spring',.4],['moth',.25],['tower',1.344]]){
    r.tap(id,h);
    assert.ok(r.events.includes('toy-'+id),id);
    let top=0;
    for(let n=0;n<168;n++){
      r.tick();top=Math.max(top,r.cat.position.y);
      assert.ok(r.cat.position.toArray().every(Number.isFinite));
    }
    if(id==='spring')assert.ok(top>2.57);
    if(id==='tower')assert.ok(top>1.5);
    assert.ok(r.cat.position.y<.6,id);
  }
  ctx.finishIsland();
});

test('走过彩虹琴逐键发声，跑向蹦床自动弹跳，离开后仍能正常控制',()=>{
  const r=room(['piano','spring']);
  r.cat.position.set(-1.43,0,3.53);
  r.keys.input.right=true;r.tick(.55);
  assert.deepEqual(r.events.filter(x=>x.startsWith('drop')),['drop1','drop2','drop3','drop4','drop5','drop6']);
  r.cat.position.set(5,0,1.4);
  r.tick(.32);
  assert.ok(r.cat.position.y>2);
  assert.ok(r.events.includes('toy-spring'));
  r.keys.input.right=false;r.keys.input.left=true;r.tick(1.12);
  assert.ok(r.cat.position.x<2&&r.cat.position.y<.1);
  ctx.finishIsland();
});

test('六个新图标不会覆盖旧场景图案，WebGL 失效时只显示原来六件',()=>{
  const fallback=createContext({});
  for(const file of ['art','cat','garden','festival'])load(file).runInContext(fallback);
  const svg=new Script('defs + catDefs + gardenDefs').runInContext(fallback);
  const names=Array.from(svg.matchAll(/\bid="([^"]+)"/g),match=>match[1]);
  for(const id of ids.slice(6))assert.equal(names.filter(key=>key==='toy-'+id).length,1);
  assert.equal(names.filter(key=>key==='tower').length,1);
  let screen;
  Object.assign(fallback,{
    mode:'home',openHouse:()=>false,goHome:()=>'',button:(act)=>'button-'+act+' ',
    progress:{style:'ginger',owned:ids,placed:ids,done:3,festival:0,trips:[80]},
    swap:(state,html)=>{screen=html},guide:()=>{},petLevel:()=>1,stages:[0,1]
  });
  fallback.garden();
  assert.equal(screen.match(/button-dec-/g).length,6);
  assert.match(screen,/收藏 6 \/ 6/);
  assert.doesNotMatch(screen,/undefined|NaN|toy-whale/);
});
