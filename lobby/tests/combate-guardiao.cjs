'use strict';
// Run: node lobby/tests/combate-guardiao.cjs
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const assert=require('node:assert/strict');
const elements=new Map(), makeNode=()=>({
  hidden:true,dataset:{},style:{},classList:{add(){},remove(){},toggle(){}},children:[],
  setAttribute(){},append(...els){this.children.push(...els);},appendChild(el){this.children.push(el);},
  addEventListener(){},getContext(){return {}},querySelector(){return makeNode();},querySelectorAll(){return []},
});
const document={
  querySelector(s){if(!elements.has(s))elements.set(s,makeNode());return elements.get(s);},
  querySelectorAll(){return [];},createElement(){return makeNode();},addEventListener(){},
};
const context=vm.createContext({document,Image:function(){},CustomEvent:function(){},Audio:function(){this.addEventListener=()=>{};},addEventListener(){},dispatchEvent(){},requestAnimationFrame(){},setTimeout(){},clearTimeout(){},localStorage:{getItem(){return null},setItem(){}},console,assert});
context.window=context;
function src(file){return fs.readFileSync(path.join(__dirname,'../dist',file),'utf8')}
vm.runInContext(src('game.js')+`
(()=>{
  const near=(offsetX,offsetY)=>({x:p.x+offsetX,y:p.y+offsetY,hp:65,homeX:p.x+offsetX,homeY:p.y+offsetY,at:100,respawn:0,stunnedUntil:0});
  const update=(sum)=>{for(let f=0;f<Math.round(sum*100);f++)step(.01);};
  reset(); let a=near(1.30,0);
  enemies=[a]; p.dx=1;p.dy=0;
  assert.equal(cast(0),true);assert.equal(p.action.side,1);assert.equal(a.hp,65);
  t+=.06;assert.equal(cast(0),false);assert.ok(p.queuedBasic);
  update(.12);assert.equal(a.hp,48.5);
  update(.29);assert.equal(p.action.side,-1);assert.equal(a.hp,48.5);
  update(.18);assert.equal(a.hp,32);
  reset();a=near(2.80,.3);let b=near(-1.4,0);let c=near(1.8,1.55);
  enemies=[a,b,c];assert.ok(cast(1,{x:1,y:0}));
  update(.25);assert.equal(a.hp,38.6);assert.equal(b.hp,65);assert.equal(c.hp,38.6);
  reset();a=near(2,.83);enemies=[a];
  assert.ok(cast(2,{x:1,y:0}));assert.equal(shots.length,0);
  update(.25);assert.equal(shots.length,1);assert.ok(shots[0].y>p.y+.3);
  update(.45);assert.equal(shots[0].back,true);assert.equal(a.hp,51);
  update(.85);assert.equal(shots.length,0);
  reset();a=near(1.25,0);enemies=[a];const old=a.x;
  assert.ok(cast(3,{x:1,y:0}));assert.equal(a.stunnedUntil,0);
  update(.18);assert.ok(a.stunnedUntil>t);assert.ok(a.stunnedUntil-t<=3);
  assert.ok(a.x>old);assert.equal(a.hp,43.55);
  const stun=a.stunnedUntil;a.at=0;
  update(.48);assert.equal(a.stunnedUntil,stun);assert.equal(p.hp,120);
  reset();assert.ok(cast(4));assert.equal(guard-t,3);
  a=near(1,0);a.at=0;enemies=[a];update(.01);assert.equal(p.hp,120);assert.equal(a.hp,58);
  update(4.05);assert.ok(guard<=t);assert.ok(p.hp<120);
  console.log('OK: ordem dos cortes, fila do combo, fogo frontal, escudo que volta, investida com empurrão e stun ≤ 3 s, proteção com duração.');
})();`,context);
