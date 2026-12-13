import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {Script} from 'node:vm';

// 不依赖 DOM 或 WebGL。几何、材质和变换都来自试玩版使用的那份 Three.js。
const T=createRequire(import.meta.url)('../prototype/vendor/three.min.js');
const read=name=>readFileSync(new URL('../prototype/'+name+'.js',import.meta.url),'utf8');
const create=new Script('(THREE=>{'+read('cat3d')+';return makeKitten3D})').runInThisContext()(T);
const avatars=new Script('(()=>{'+read('art')+'\n'+read('cat')+
  ';return {catArt,catDefs,defs}})()').runInThisContext();
const coats=['ginger','milk','silver','snow','mocha','peach','night'];
const hats=['','gold','flower','bow'];
const outfits=['','scarf','bag','tie','cape'];
const durations={
  idle:2,groom:3.6,stretch:2.6,nap:4,wave:2.4,pounce:1.4,sniff:2.8,spin:2,rub:3,surprised:1.6,
  eat:3.2,sit:5,roll:3.4,beg:3.2,hunt:4.2,knead:3.8,drink:3.6,hurt:1.8,cheer:2.6,hello:2.4
};
const point=(cat,name)=>cat.root.getObjectByName(name).getWorldPosition(new T.Vector3());

function pose(cat,action,age,t=age,lookX=0,lookY=0){
  cat.update(t,0,0,false,0,{action,age,lookX,lookY});
  cat.root.updateMatrixWorld(true);
}

// 逐网格求世界空间最低顶点，包含尾尖的形变，忽略不可见的肉垫和表情。
function floor(cat){
  cat.root.updateMatrixWorld(true);
  let min=Infinity;
  const p=new T.Vector3();
  cat.root.traverseVisible(obj=>{
    if(!obj.isMesh)return;
    const e=obj.matrixWorld.elements,position=obj.geometry.attributes.position;
    if(obj.morphTargetInfluences){
      for(let i=0;i<position.count;i++){
        obj.getVertexPosition(i,p);
        min=Math.min(min,p.applyMatrix4(obj.matrixWorld).y);
      }
    }else{
      const v=position.array;
      for(let i=0;i<v.length;i+=3){
        const y=e[1]*v[i]+e[5]*v[i+1]+e[9]*v[i+2]+e[13];
        if(y<min)min=y;
      }
    }
  });
  return min;
}

function budget(cat){
  let calls=0,triangles=0;
  cat.root.traverseVisible(obj=>{
    if(!obj.isMesh)return;
    calls++;
    triangles+=(obj.geometry.index||obj.geometry.attributes.position).count/3;
  });
  return {calls,triangles};
}

test('七只猫的头像、睡姿和头饰都能引用独立的 SVG 图层',()=>{
  const {catArt,catDefs,defs}=avatars;
  const ids=Array.from((defs+catDefs).matchAll(/id="([^"]+)"/g),m=>m[1]);
  assert.equal(new Set(ids).size,ids.length);
  assert.equal(new Set(coats.map(c=>catArt('',c))).size,coats.length);
  const all=[catDefs];
  for(const coat of coats)for(const hat of hats)for(const sleep of [false,true]){
    const img=catArt(hat,coat,sleep);
    assert.ok(img.includes('#cat-head-'+coat));
    assert.ok(img.includes(sleep?'kitty-asleep':'kitty-awake'));
    all.push(img);
  }
  for(const s of all){
    for(const m of s.matchAll(/href="#([^"]+)"|url\(#([^)]+)\)/g))assert.ok(ids.includes(m[1]||m[2]),m[0]);
    assert.doesNotMatch(s,/undefined|NaN/);
  }
  assert.match(catArt('','snow'),/cat-eye-blue.*cat-eye-mint/s);
  assert.match(catArt('','night'),/cat-star/);
});

test('七种毛色的三维造型不同，异瞳、面罩和星星可识别',()=>{
  const models=coats.map(c=>create(c));
  const signature=cat=>{
    const head=cat.root.getObjectByName('head');
    const mesh=head.children.find(o=>o.isMesh&&o.geometry.attributes.color);
    return Buffer.from(mesh.geometry.attributes.color.array.buffer).toString('base64');
  };
  assert.equal(new Set(models.map(signature)).size,coats.length);
  const eyes=cat=>['irisLeft','irisRight'].map(name=>
    cat.root.getObjectByName(name).children[0].material.color.getHex());
  assert.notEqual(...eyes(models[3]));
  assert.deepEqual(eyes(models[4]),[0x4bb7ff,0x4bb7ff]);
  assert.deepEqual(eyes(models[6]),[0xffbf2e,0xffbf2e]);
  assert.ok(models[6].root.getObjectByName('bell').children.some(m=>m.geometry.type==='ExtrudeGeometry'));
});

test('四件服饰和四种头饰可叠戴，逐帧检查网格预算与外层坐标',t=>{
  let calls=0,triangles=0;
  for(const outfit of outfits)for(const hat of hats){
    const cat=create('snow',hat,outfit),root=cat.root;
    root.position.set(7,.3,-2);
    root.rotation.set(.3,-.9,.21);
    root.scale.set(.9,.87,.92);
    root.updateMatrix();
    const saved=root.matrix.clone(),gear=root.getObjectByName('outfit');
    assert.equal(gear.children.length>0,!!outfit);
    const meshes=new Set();
    root.traverse(o=>{if(o.isMesh)meshes.add(o)});
    let elapsed=0;
    for(const [action,duration] of Object.entries(durations)){
      for(let j=0;j<=5;j++){
        pose(cat,action,j*duration/5,elapsed+j*duration/5,Math.sin(j),Math.cos(j));
        assert.ok(root.matrix.equals(saved),action+' 改写了外层变换');
        root.traverse(obj=>{
          assert.ok(obj.matrixWorld.elements.every(Number.isFinite),action+'/'+obj.name);
          if(obj.isMesh)assert.ok(meshes.has(obj),'动作过程中重建了网格');
        });
        const cost=budget(cat);
        calls=Math.max(calls,cost.calls);
        triangles=Math.max(triangles,cost.triangles);
      }
      elapsed+=duration;
    }
  }
  t.diagnostic('可见网格峰值 '+calls+'，三角形峰值 '+triangles);
  assert.ok(calls<=84 && triangles<34000);
});

test('地面动作不会悬空，打滚时耳朵、头饰和尾巴都随接触面抬起',t=>{
  const jumps=new Set(['surprised','pounce','cheer','hunt']);
  let lowest=0,highest=0,frames=0;
  for(const [style,hat,outfit] of [['snow','gold','scarf'],['night','bow','tie'],['mocha','flower','bag'],['peach','','cape']]){
    for(const [action,duration] of Object.entries(durations)){
      const cat=create(style,hat,outfit);
      for(let j=0;j<=Math.ceil(duration*15);j++){
        const age=Math.min(j/15,duration);
        pose(cat,action,age,age,Math.sin(age*5),Math.cos(age*7));
        const ground=floor(cat);
        lowest=Math.min(lowest,ground);
        if(!jumps.has(action))highest=Math.max(highest,ground);
        const msg=[style,hat,outfit,action,age,ground].join(' / ');
        assert.ok(ground>=-.025,msg);
        if(!jumps.has(action))assert.ok(ground<.026,msg);
        if(action==='roll')assert.ok(Math.abs(ground)<.002,msg);
        frames++;
      }
    }
  }
  t.diagnostic('采样 '+frames+' 帧，地面误差 '+lowest.toFixed(4)+' 至 '+highest.toFixed(4));
});

test('低头吃喝、坐下、凑鼻尖、轮流踩奶、打滚和跳起有独立轨迹',()=>{
  const cat=create('ginger'),mouth=()=>cat.mouth.getWorldPosition(new T.Vector3());
  const high=mouth().y;
  for(const action of ['eat','drink']){
    pose(cat,action,1.36);
    assert.ok(mouth().y<.4 && mouth().z>.98);
  }
  pose(cat,'hello',1.22);
  assert.ok(mouth().z>1.32);
  pose(cat,'knead',1.03);
  const delta=()=>point(cat,'frontRight').y-point(cat,'frontLeft').y;
  const first=delta();
  pose(cat,'knead',1.38);
  assert.ok(first>.1&&delta()<-.1);
  pose(cat,'cheer',.65);
  assert.ok(floor(cat)>.5);
  pose(cat,'roll',1.7);
  assert.ok(point(cat,'frontRight').y>point(cat,'head').y);
  pose(cat,'sit',5);
  assert.ok(point(cat,'rearRight').z>-.31);
  pose(cat,'nap',2);
  assert.ok(mouth().y<high-.34);
  for(let i=0;i<60;i++)cat.update(6+i/60,1,0,true,0);
  assert.ok(mouth().y>high-.23);
  assert.ok(Math.abs(floor(cat))<.03);
});
