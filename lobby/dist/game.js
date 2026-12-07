'use strict';
const canvas=document.querySelector('canvas'), g=canvas.getContext('2d');
const cover=document.querySelector('#cover'), actions=document.querySelector('#actions');
const inventory=document.querySelector('#inventory');
const invTabs=['#tab-bag','#tab-stats'].map(id=>document.querySelector(id));
const invPanes=['#pane-bag','#pane-stats'].map(id=>document.querySelector(id));
const itemSlots=['#red-slot','#blue-slot'].map(id=>document.querySelector(id));
const itemDetail=document.querySelector('#item-detail');
const potionNames=['Poção de vida','Poção de mana'];
const potionHeal=[45,55];
const WALK_SPEED=4.95, NPC_WALK_SPEED=.66;
// One crown-to-sole height, independent of direction, costume, and map location.
const ADULT_HEIGHT=3.13, ACTOR_SCALE=.93;
// Roughly 0.47 s per full stride at cruise, observed in the supplied run
// reference. Tied to distance so the boots don't animate in place at walls.
const CYCLE_DISTANCE=2.49, TURN_CUTOFF=.07;
let inventoryReturnFocus=null, inventoryView=0, selectedItem=-1;
const npcDialog=document.querySelector('#npc-dialog'), talkButton=document.querySelector('#talk-npc');
const npcName=document.querySelector('#npc-name'), npcLine=document.querySelector('#npc-line');
const npcEyebrow=document.querySelector('#npc-eyebrow'), npcConversation=document.querySelector('#npc-conversation');
const exitNpc=document.querySelector('#close-npc');
const questPanel=document.querySelector('#quest-panel'),npcPortrait=document.querySelector('#npc-portrait');
const npcOpening=document.querySelector('#npc-opening'),npcOpeningLabel=document.querySelector('#npc-opening-label');
const npcOpeningBar=document.querySelector('.npc-timer i');
const invTitle=document.querySelector('#inv-title');
const npcActions={
  quest:{title:'Quadro de Missões',label:'O quadro abre após a fala.',readingMs:4500},
  merchant:{title:'Banco',label:'O baú abre em seguida.',readingMs:3750},
  shop:{title:'Loja de Poções',label:'A loja abre após a fala.',readingMs:3800}
};
const names=['Ataque','Espada do Espírito','Escudo da Fé','Arremetida','Armadura de Deus','Dash'];
const delays=[.43,5,7,6,12,2], manaCosts=[0,15,18,22,25,0];
const ATTACK_DURATION=[.40,.55,.45,.43,.48,.24], ATTACK_CONTACT=[.17,.24,.15,.09,0,0];
const BASIC_REACH=2.15, FIRE_REACH=3.25, STUN_SECONDS=3, GUARD_SECONDS=3, TRAINING_XP=25, LEVEL_STORAGE='desert-voice-progression-v1';
const combatModes=['off','basic','skills'], nextLevel=level=>100+40*(level-1);
let combatMode='off', progression=readProgression(), nextAutoAt=0, lastAutoAction=-1, guardFromAuto=false;
function readProgression(){
  try{
    const s=JSON.parse(localStorage.getItem(LEVEL_STORAGE));
    if(Number.isSafeInteger(s?.level)&&s.level>=1&&s.level<=999&&
       Number.isSafeInteger(s.xp)&&s.xp>=0&&s.xp<nextLevel(s.level))return {level:s.level,xp:s.xp};
  }catch{}
  return {level:1,xp:0};
}
function combatState(){return {...progression,next:nextLevel(progression.level),mode:combatMode};}
function signalCombat(){window.dispatchEvent(new CustomEvent('dv-combat-state',{detail:combatState()}));}
function addTrainingXp(amount){
  if(!Number.isSafeInteger(amount)||amount<=0)return;
  let {level,xp}=progression;xp+=amount;
  while(level<999&&xp>=nextLevel(level)){xp-=nextLevel(level);level++;}
  progression={level,xp:Math.min(xp,nextLevel(level)-1)};
  try{localStorage.setItem(LEVEL_STORAGE,JSON.stringify(progression));}catch{}
  signalCombat();
}
function setCombatMode(mode){
  if(!combatModes.includes(mode)||!active||settingsOpen()||!inventory.hidden||!npcDialog.hidden)return combatState();
  combatMode=mode;nextAutoAt=t;lastAutoAction=-1;
  if(p.action?.auto&&!p.action.hit&&(mode==='off'||mode!=='skills'&&p.action.slot!==0))p.action=null;
  if(mode!=='skills'){
    // Pause in-flight automation, not skills the player cast manually.
    if(bubble?.auto)bubble=null;
    if(guardFromAuto){guard=0;guardFromAuto=false;}
    shots=shots.filter(shot=>!shot.auto);
  }
  if(mode==='off'){wander=null;move={x:0,y:0};p.vx=p.vy=0;}
  signalCombat();return combatState();
}
window.dvCombat=Object.freeze({getState:combatState,setMode:setCombatMode});
const keys=new Set(), controls=[], clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
let p,enemies,shots,bursts,footDust,cool,guard,bubble,move,aim,active=false,last=0,t=0,sceneryTime=0,w,h,scale;
let ox,oy,scaleX,scaleY,stageX,stageY,stageW,stageH;
const WORLD_W=960, PLAZA_H=540, NORTH_EDGE=-90, LOBBY_BOTTOM=1260;
const WORLD_LEFT=-240, WORLD_RIGHT=1200, MAP_WIDTH=WORLD_RIGHT-WORLD_LEFT;
const walletDefault={gold:1000000,crystals:1000};
let wallet={...walletDefault};
let cameraX=null,cameraY=null,cameraScale=null,wander=null;
const settings=()=>typeof window==='undefined'?null:window.dvSettings;
const economy=()=>typeof window==='undefined'?null:window.dvEconomy;
const gearVisual=()=>typeof window==='undefined'?null:window.dvGearArt;
const settingsOpen=()=>Boolean(settings()?.isOpen||economy()?.isOpen);
const lowerLobby=new Image();lowerLobby.src='lobby-south-perimeter-v24.webp';
const sideLobby=['west','east'].map(side=>{const img=new Image();img.src='lobby-'+side+'-perimeter-v24.webp';return img;});
const stallArt=new Image();stallArt.src='shop-wictor-v24.webp';
const perimeterGreens=new Image();perimeterGreens.src='lobby-perimeter-greens-v30.webp';
const southWallFront=new Image();southWallFront.src='lobby-south-wall-front-v30.webp';
const paving=new Image();paving.src='courtyard-paving-v28.webp';
const dummyArt=new Image();dummyArt.src='training-dummy-v28.svg';
const outerMasonry=new Image();outerMasonry.src='lobby-wall-joins-v29.webp';

const plantArt={west:new Image(),east:new Image(),flowers:new Image()};
for(const [side,img] of Object.entries(plantArt))img.src=side==='flowers'?'perimeter-flowers-v28.webp':'perimeter-bed-'+side+'-v25.webp';
// Garden edges overlap the house foundations from the front and share the
// world's depth order. Low greenery never occupies a walkable plot.
const plantedEdges=[
  ['west',-231,660,78,42],['east',6,674,65,36],['west',993,622,68,36],['east',1180,626,72,39],
  ['east',337,248,58,31],['west',710,248,52,28],['east',47,1180,69,37],['west',294,1201,71,39],
  ['east',991,1200,68,38],['west',1175,1181,76,43],['west',-234,946,87,48],['east',-5,947,60,33],
  ['flowers',118,274,151,30],['flowers',896,252,104,22],
  ['flowers',-168,1001,113,24],['flowers',1120,1063,142,30],
  ['flowers',416,1171,128,26],['flowers',861,1170,152,30]
];
// Coordinates in the lower courtyard painting, then converted to plaza map units.
const southArt=(x,y)=>[x*.75,PLAZA_H+y*.75];
const worldAt=(x,y)=>[(x-480)*23.7/960,(y-291.6)*23.7/(960*.64)];
const patio={
  sign:[760,1101],
  instructor:[[655,1068],[676,1051],[647,1034],[627,1056]].map(([x,y])=>worldAt(x,y)),
  targets:[[794,957],[850,1034]].map(([x,y])=>worldAt(x,y)),
  fence:[
    [[601,1078],[617,1095],[644,1108],[681,1119],[725,1125],[775,1126],[820,1125],[863,1117],[899,1101],[922,1077]]
  ]
};
// The canopy reaches the outer edge; the public counter faces the unobstructed avenue.
const shopStand={x:-115,y:971,width:274*683/794,height:274};
const shopCounter=[-29,979];
const shopPatrol=[shopCounter,[-71,1002],[-118,1012],[22,1015],[29,986]].map(([x,y])=>worldAt(x,y));
const shopFootprint=[[-224,910],[-174,917],[-95,897],[-10,897],[-5,942],[-75,953],[-177,971],[-228,947]];
const sceneProps=[
  {art:'district-orchard-v18.webp',x:497,y:182,width:281,height:204,base:[395,161,597,182]},
  {art:'north-market-v27.webp',x:510,y:240,width:270,height:120,base:[378,205,644,240],polygon:[[378,209],[640,205],[644,231],[635,240],[381,240]],bakedContact:true},
  {art:'v24-home-2.webp',x:-145,y:670,width:306,height:237,base:[-270,590,4,669],polygon:[[-270,601],[-49,590],[4,625],[-3,650],[-28,669],[-270,669]],bakedContact:true},
  {art:'blue-inn-v27.webp',x:1121,y:630,width:293,height:300,base:[990,557,1253,630],polygon:[[991,585],[1215,557],[1252,583],[1240,612],[1168,630],[1024,630],[990,614]],bakedContact:false},
  {art:'v26-home-4-back.webp',x:144,y:1226,width:320,height:222,base:[-15,1151,292,1222],polygon:[[-1,1165],[267,1151],[292,1183],[276,1220],[15,1222],[-15,1195]],bakedContact:true},
  {art:'v26-home-5-back.webp',x:1115,y:1229,width:241,height:248,base:[1002,1154,1225,1229],polygon:[[1009,1161],[1199,1154],[1225,1187],[1219,1224],[1025,1229],[1002,1198]],bakedContact:true},
  {art:'district-market-v18.webp',x:1141,y:906,width:167,height:95,base:[1083,876,1198,906]}
];
// Keep building footprint, artwork, and depth tied to the same foundation.
// House scale is adjusted now; the adult actors and their speed are untouched.
const civicScale={
  'v24-home-2.webp':[1.23,1.25,-15,0], 'blue-inn-v27.webp':[1.22,1.27,18,14],
  'v26-home-4-back.webp':[1.19,1.27,-13,9], 'v26-home-5-back.webp':[1.23,1.24,12,5]
};
for(const prop of sceneProps){
  const spec=civicScale[prop.art];if(!spec)continue;
  const [sx,sy,dx,dy]=spec,[ox,oy]=[prop.x,prop.y];
  const mapX=x=>ox+(x-ox)*sx+dx,mapY=y=>oy+(y-oy)*Math.min(1.13,sy)+dy;
  const [a,b,c,d]=prop.base;
  prop.width*=sx;prop.height*=sy;prop.x+=dx;prop.y+=dy;
  prop.base=[mapX(a),mapY(b),mapX(c),mapY(d)];
  if(prop.polygon)prop.polygon=prop.polygon.map(([x,y])=>[mapX(x),mapY(y)]);
}

const propImages=new Map();
for(const {art} of sceneProps)if(!propImages.has(art)){
  const img=new Image();img.src=art;propImages.set(art,img);
}
const hint=document.querySelector('#hint');
const plaza=new Image();
plaza.src='plaza-stations-v35.webp';
const trainingWallArt=new Image();trainingWallArt.src='training-wall-v35.webp';
const monumentArt=new Image();monumentArt.src='plaza-reworked.webp';
const monumentInlay=new Image();monumentInlay.src='monument-inlay-v28.webp';
const monumentPlanter=new Image();monumentPlanter.src='monument-planter-v28.webp';
// Extra scenery is painted beyond the original playable 1280×720 map.
const extensions=['top','bottom'].map(name=>{
  const image=new Image();image.src='plaza-extension-'+name+'.webp';return image;
});
const assetPaths={
  hero:'hero.webp', walk0:'walk0.webp', walk1:'walk1.webp', walk2:'walk2.webp', walk3:'walk3.webp', instructor:'instructor.webp', merchant:'merchant.webp', quest:'quest.webp', shopkeeper:'shopkeeper.webp',gate:'gatekeeper-v30.webp',
  heroLeft:'hero-left.webp', walkLeft0:'walk-left0.webp', walkLeft1:'walk-left1.webp', walkLeft2:'walk-left2.webp', walkLeft3:'walk-left3.webp',
  q:'q.webp', e:'e.webp', 1:'1.webp', 2:'2.webp', 3:'3.webp', 4:'4.webp', b:'b.webp'
};
function sprite(name){
  const img=new Image();
  img.src=assetPaths[name];
  return img;
}
const signs={
  quest:{x:108,y:181,width:108,height:34,label:'Missões',paint:false},
  merchant:{x:771,y:168,width:175,height:36,label:'Banco',paint:false},
  instructor:{x:patio.sign[0],y:patio.sign[1],width:148,height:42,label:'Habilidades',paint:false},
  shop:{x:shopStand.x+67,y:shopStand.y-129,width:73,height:37,label:'Loja',paint:false}
};
for(const [kind,sign] of Object.entries(signs)){
  if(sign.paint===false||sign.mount)continue;
  sign.image=new Image();sign.image.src='sign-'+kind+'.svg';
}
const npcWalk={};
for(const kind of ['quest','merchant','instructor'])npcWalk[kind]=Array.from({length:4},(_,frame)=>{
  const image=new Image();image.src=kind+'-walk'+frame+'.webp';return image;
});
const actors={hero:sprite('hero'), instructor:sprite('instructor'), merchant:sprite('merchant'), quest:sprite('quest'),shop:sprite('shopkeeper'),gate:sprite('gate')};
const heroByFacing={
  right:{idle:actors.hero,walk:Array.from({length:4},(_,i)=>sprite('walk'+i))},
  left:{idle:sprite('heroLeft'),walk:Array.from({length:4},(_,i)=>sprite('walkLeft'+i))}
};
const npcs=[
  {kind:'quest',flip:true,name:'Escrivã',info:'Quadro de missões • diárias, semanais e mensais',line:'Até que enfim, viajante. Há recompensa esperando por você aqui.',route:[[219,310],[237,324],[221,344],[207,327]].map(([x,y])=>worldAt(x,y)),wait:.97},
  {kind:'merchant',name:'Bancário',info:'Banco • F para abrir o baú',line:'Deixe suas poções e equipamentos comigo. Você pode buscar tudo depois.',route:[[671,293],[646,312],[677,330],[698,309]].map(([x,y])=>worldAt(x,y)),wait:.90},
  {kind:'instructor',baseFacing:-1,name:'Mestre de Habilidades',info:'Arena • 1–4 para praticar',line:'Entre por qualquer lado aberto e pratique nos dois alvos. Use Espaço para atacar e 1 a 4 para testar as habilidades.',route:patio.instructor,wait:.79},
  {kind:'shop',name:'Lojista de Poções',info:'Loja • F para comprar e vender poções',line:'Oi, viajante! Vai querer um pote de vida ou de mana?',route:shopPatrol,wait:.87},
  {kind:'gate',stationary:true,name:'Porteiro',info:'Saída da praça • F para conversar com o porteiro',line:'Alto lá, viajante! Este portão leva às missões. Por enquanto a passagem está fechada.',route:[worldAt(361,242)],wait:0}
];
// Keep each service attendant within a short walk of their interaction point.
for(const npc of npcs){
  if(npc.stationary)continue;
  const [x,y]=npc.route[0],factor=npc.kind==='shop'?.55:.59;
  npc.route=npc.route.map(([a,b])=>[x+(a-x)*factor,y+(b-y)*factor]);
}
let stash=[0,0],activeNpc=null,npcStage='conversation',bankOpen=false,npcReturnFocus=null;
const bankInterface={
  count:(i,side)=>(side==='bag'?p?.potions:stash)?.[i]??0,
  transfer(i,side){
    if(!bankOpen||!Number.isInteger(i)||i<0||i>1||!['bag','vault'].includes(side))return 0;
    const [from,to]=side==='bag'?[p.potions,stash]:[stash,p.potions];
    const quantity=Math.min(from[i],9999-to[i]);
    if(quantity<=0)return 0;
    from[i]-=quantity;to[i]+=quantity;
    saveSupplies();syncInventory();playGameSound('move');return quantity;
  }
};
const storageKey='desert-voice-supplies-v1';
function getSupplies(){
  try{
    const saved=JSON.parse(localStorage.getItem(storageKey));
    const valid=a=>Array.isArray(a)&&a.length===2&&a.every(n=>Number.isSafeInteger(n)&&n>=0&&n<=9999);
    if(valid(saved?.bag)&&valid(saved?.stash)){
      const safe=n=>Number.isSafeInteger(n)&&n>=0&&n<=999999999;
      const old=saved.wallet;
      return {...saved,wallet:{
        gold:safe(old?.gold)?old.gold:walletDefault.gold,
        crystals:safe(old?.crystals)?old.crystals:walletDefault.crystals
      }};
    }
  }catch{}
  return {bag:[32,18],stash:[0,0],wallet:{...walletDefault}};
}
function saveSupplies(){
  try{localStorage.setItem(storageKey,JSON.stringify({bag:p.potions,stash,wallet}));}catch{}
}
function reset(){
  const supplies=getSupplies();
  endNpcTimeline();stash=supplies.stash;wallet=supplies.wallet;activeNpc=null;bankOpen=false;questPanel.hidden=true;window.dvLoadout?.setBank();economy()?.closeShop();
  npcs.forEach((npc,i)=>{[npc.x,npc.y]=npc.route[0];npc.next=npc.stationary?0:1;npc.resume=.55+i*.24;npc.stride=0;npc.walking=false;npc.flip=npc.kind==='quest';});
  p={x:-4.6,y:4.2,hp:120,mana:100,potions:supplies.bag,dx:0.64,dy:1,facing:'right',renderDirection:{x:Math.SQRT1_2,y:Math.SQRT1_2},walking:false,stride:0,runCycle:0,vx:0,vy:0,motion:0,action:null,cutSide:1,queuedBasic:null}; enemies=patio.targets.map(([x,y],i)=>({x,y,homeX:x,homeY:y,hp:65,at:1.8+i*.65,respawn:0,stunnedUntil:0,magic:i===1}));
  economy()?.init(wallet,()=>p.potions,()=>{saveSupplies();playGameSound('move');});
  shots=[];bursts=[];footDust=[];cool=names.map(()=>0);guard=0;bubble=null;move={x:0,y:0};aim=null;t=0;sceneryTime=0;wander=null;cameraX=cameraY=cameraScale=null;active=true;cover.hidden=true;inventory.hidden=true;npcDialog.hidden=true;talkButton.hidden=true;
  combatMode='off';nextAutoAt=0;lastAutoAction=-1;guardFromAuto=false;signalCombat();
}
document.querySelector('#start').onclick=reset;
function direction(x,y){const d=Math.hypot(x,y)||1;return {x:x/d,y:y/d};}
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function between(e,a,b){
  const x=b.x-a.x,y=b.y-a.y, f=clamp(((e.x-a.x)*x+(e.y-a.y)*y)/(x*x+y*y||1),0,1);
  return Math.hypot(e.x-a.x-x*f,e.y-a.y-y*f);
}
function ring(x,y,r,color){bursts.push({x,y,r,color,end:t+.26});}
function inArc(origin,e,d,range,cosine){
  const x=e.x-origin.x,y=e.y-origin.y,delta=Math.hypot(x,y);
  return delta<=range&&(delta<.01||(x*d.x+y*d.y)/delta>=cosine);
}
function closestTraining(range){
  return enemies.reduce((best,e)=>e.hp>0&&dist(e,p)<=range&&(!best||dist(e,p)<dist(best,p))?e:best,null);
}
function impact(action){
  const {slot,d,auto}=action;
  action.hit=true;
  if(slot===0){
    let near=null;
    for(const e of enemies)if(e.hp>0&&inArc(p,e,d,BASIC_REACH,.24)&&(!near||dist(e,p)<dist(near,p)))near=e;
    if(near){near.hp-=16.5;ring(near.x,near.y,.47,'#ffdfab');playGameSound('hit');}
  }
  if(slot===1){
    for(const e of enemies)if(e.hp>0&&inArc(p,e,d,FIRE_REACH,.43)){
      e.hp-=26.4;ring(e.x,e.y,.78,'#ff7433');
    }
  }
  if(slot===2){
    const x=p.x+d.x*.43-d.y*.19,y=p.y+d.y*.43+d.x*.19;
    shots.push({x,y,origin:{x,y},d,dir:d,progress:0,started:t,back:false,hit:new Set(),auto:Boolean(auto)});
  }
  if(slot===3){
    const length=auto?clamp(auto.gap-.38,.48,1.90):4.5;
    bubble={d,left:length,total:length,charge:true,hit:new Set(),auto:Boolean(auto)};
  }
  if(slot===4){guard=t+GUARD_SECONDS;guardFromAuto=Boolean(auto);}
}
function cast(i,d={x:p.dx,y:p.dy},auto=null){
  if(!active||settingsOpen()||!inventory.hidden||!npcDialog.hidden||bubble)return false;
  const unfinished=p.action&&t<p.action.start+p.action.duration;
  if(cool[i]>t||unfinished&&i!==5||i===2&&shots.length){
    if(i===0&&!auto&&t>=cool[0]-.43&&(!unfinished||p.action.slot===0))p.queuedBasic={ends:t+.45};
    return false;
  }
  if(p.mana<manaCosts[i]){if(!auto)hint.textContent="Mana insuficiente. Pressione E para usar uma poção.";return false;}
  if(i===0){
    const nearby=closestTraining(BASIC_REACH);
    if(nearby)d=direction(nearby.x-p.x,nearby.y-p.y);
  }
  if(i===5&&Math.hypot(move.x,move.y)>.1)d=move;
  d=direction(d.x,d.y);
  p.dx=d.x;p.dy=d.y;
  p.renderDirection=direction(d.x,d.y*.64);
  p.mana-=manaCosts[i];
  if(i!==0)playGameSound(i===5?'dash':'skill');
  else playGameSound('swing');
  cool[i]=t+delays[i];
  const side=i===0?p.cutSide:1;
  if(i===0)p.cutSide*=-1;
  p.queuedBasic=null;
  p.action={slot:i,start:t,duration:ATTACK_DURATION[i],d,auto,side,hit:false};
  if(i===5){
    p.queuedBasic=null;
    bubble={d,left:3.5,total:3.5,charge:false,hit:new Set(),auto:Boolean(auto)};
  }
  if(ATTACK_CONTACT[i]===0)impact(p.action);
  return true;
}
function stepAttack(){
  const a=p.action;
  if(a&&!a.hit&&t-a.start>=ATTACK_CONTACT[a.slot])impact(a);
  if(p.queuedBasic){
    if(t>p.queuedBasic.ends)p.queuedBasic=null;
    else if(!bubble&&t>=cool[0]&&(!a||t>=a.start+a.duration))cast(0);
  }
}
function stunAndPush(e,d){
  e.hp-=21.45;e.stunnedUntil=t+STUN_SECONDS;
  // Mark impact once for this charge; subsequent movement merely plays
  // out its knockback. Stay inside the arena and respect scenery.
  e.knockback={x:d.x,y:d.y,left:1.34};
  ring(e.x,e.y,.67,'#b9ecff');
}
function stepAutoCombat(traveling){
  if(combatMode==='off'||traveling||aim||bubble||t<nextAutoAt)return;
  if(p.action&&t-p.action.start<.30)return;
  let target=null,gap=BASIC_REACH;
  for(const e of enemies){
    const d=dist(p,e);
    if(e.hp>0&&d<=gap){target=e;gap=d;}
  }
  if(!target){lastAutoAction=-1;return;}
  const heading=direction(target.x-p.x,target.y-p.y);
  const ready=i=>cool[i]<=t&&p.mana>=manaCosts[i];
  let action=-1;
  // Open with a basic hit and interleave basics with ready skills.
  // Nothing chases a target or consumes potions without the player's input.
  if(lastAutoAction!==0&&ready(0))action=0;
  else if(combatMode==='skills'){
    action=[1,2,3,4].find(i=>ready(i)&&(i!==4||guard<=t))??-1;
  }
  if(action<0&&ready(0))action=0;
  if(action>=0&&cast(action,heading,{gap})){
    lastAutoAction=action;nextAutoAt=t+(action===0?.31:.36);
  }
}
function aimVector(a){return direction((a.x-a.cx)/scaleX,(a.y-a.cy)/scaleY);}
const slots=[
  {key:'Q',asset:'q',label:'Poção de vida',potion:0},
  {key:'E',asset:'e',label:'Poção de mana',potion:1},
  ...names.slice(1,5).map((label,index)=>({key:String(index+1),asset:String(index+1),label,i:index+1})),
  {key:'B',asset:'b',label:'Inventário'}
];
function potion(index){
  const stat=index===0?'hp':'mana', max=index===0?120:100;
  if(!active||settingsOpen()||!inventory.hidden||!npcDialog.hidden||!p.potions[index]||p[stat]>=max)return;
  p.potions[index]--;saveSupplies();playGameSound('potion');
  p[stat]=Math.min(max,p[stat]+potionHeal[index]);
  ring(p.x,p.y,.85,index===0?'#fb6658':'#57bfff');
}
function setInventoryView(view,focus=false){
  inventoryView=view;
  invTabs.forEach((tab,i)=>{
    tab.setAttribute('aria-selected',String(i===view));
    tab.tabIndex=i===view?0:-1;
    invPanes[i].hidden=i!==view;
  });
  if(focus)invTabs[view].focus?.({preventScroll:true});
}
function chooseItem(index){
  selectedItem=index;
  itemSlots.forEach((button,i)=>button.setAttribute('aria-pressed',String(i===index)));
  const detail=index<0?'Selecione um item para ver os detalhes.':
    potionNames[index]+' · '+p.potions[index]+' na bolsa · Restaura até '+potionHeal[index]+(index===0?' de vida.':' de mana.');
  if(itemDetail.textContent!==detail)itemDetail.textContent=detail;
}
function showInventory(asBank=false){
  inventoryReturnFocus=document.activeElement;
  bankOpen=asBank;
  window.dvLoadout?.setBank(asBank?bankInterface:null);
  invTitle.textContent=asBank?'Inventário e Baú':'Equipamento';
  inventory.hidden=false;aim=null;bubble=null;keys.clear();p.walking=false;p.vx=p.vy=0;move={x:0,y:0};wander=null;
  chooseItem(-1);setInventoryView(0,!asBank);syncInventory();
  if(asBank)document.querySelector('#close').focus({preventScroll:true});
}
function toggleInventory(){
  if(!active||settingsOpen()||!npcDialog.hidden)return;
  if(inventory.hidden){showInventory();return;}
  inventory.hidden=true;bankOpen=false;window.dvLoadout?.setBank();chooseItem(-1);
  keys.clear();
  const target=controls.find(c=>c.slot.key==='B')?.button;
  if(inventoryReturnFocus&&inventoryReturnFocus!==document.body&&!inventoryReturnFocus.closest('[hidden]'))inventoryReturnFocus.focus?.({preventScroll:true});
  else target?.focus?.({preventScroll:true});
  inventoryReturnFocus=null;
}
invTabs.forEach((tab,i)=>{
  tab.onclick=()=>setInventoryView(i,true);
  tab.onkeydown=e=>{
    const target={ArrowLeft:(i+1)%2,ArrowRight:(i+1)%2,Home:0,End:1}[e.code];
    if(target===undefined)return;
    e.preventDefault();setInventoryView(target,true);
  };
});
itemSlots.forEach((button,i)=>button.onclick=()=>{if(!bankOpen)chooseItem(i);});
function nearbyNpc(){
  let nearest=null, range=1.6;
  for(const npc of npcs){
    const distance=dist(npc,p);
    if(distance<range){nearest=npc;range=distance;}
  }
  return nearest;
}
// Trigger recordings only from the same user gesture that opens the conversation.
const npcGreetings={
  shop:document.querySelector('#shop-greeting'),
  quest:document.querySelector('#quest-greeting')
};
let npcTimeline=null;
function stopNpcClip(clip){
  if(!clip)return;
  clip.pause();
  if(clip.readyState>0)clip.currentTime=0;
}
function endNpcTimeline(){
  const prev=npcTimeline;npcTimeline=null;
  stopNpcClip(prev?.clip);
  npcOpening.hidden=true;
}
function silentNpcTimeline(state){
  if(npcTimeline!==state||state.mode==='done')return;
  state.mode='silent';
  state.readyAt=state.start+state.readingMs;
  stopNpcClip(state.clip);
}
function startNpcTimeline(npc){
  endNpcTimeline();
  const action=npcActions[npc.kind];
  if(!action)return;
  const now=performance.now(),clip=npcGreetings[npc.kind];
  const level=clamp(settings()?.volume??.55,0,1);
  const state={clip,readingMs:action.readingMs,start:now,readyAt:now+action.readingMs,
    deadline:now+action.readingMs+1900,mode:clip&&level>0?'pending':'silent'};
  npcTimeline=state;npcOpening.hidden=false;npcOpeningLabel.textContent=action.label;
  npcOpeningBar.style.transform='scaleX(0)';
  if(state.mode!=='pending')return;
  clip.volume=level;
  try{
    const started=clip.play();
    started?.then(()=>{
      if(npcTimeline!==state||state.mode!=='pending')return;
      state.mode='playing';
      const ms=Number.isFinite(clip.duration)?1000*clip.duration:action.readingMs;
      state.deadline=Math.min(now+8500,performance.now()+ms+1550);
    }).catch(()=>silentNpcTimeline(state));
    if(!started)state.mode='playing';
  }catch{silentNpcTimeline(state);}
}
for(const clip of Object.values(npcGreetings)){
  clip.addEventListener('ended',()=>{
    const state=npcTimeline;
    if(!state||clip!==state.clip||(state.mode!=='pending'&&state.mode!=='playing'))return;
    state.mode='done';state.readyAt=Math.max(state.start+2000,performance.now()+220);
  });
  clip.addEventListener('error',()=>{
    const state=npcTimeline;if(state?.clip===clip)silentNpcTimeline(state);
  });
}
function tickNpcTimeline(){
  const state=npcTimeline;
  if(!state||npcDialog.hidden||npcStage!=='conversation'||settingsOpen())return;
  const now=performance.now(),elapsed=now-state.start;
  if(state.mode==='pending'&&elapsed>1150)silentNpcTimeline(state);
  if(state.mode==='playing'&&now>state.deadline)silentNpcTimeline(state);
  const waiting=state.mode==='playing'||state.mode==='pending';
  const estimate=waiting?Math.min(.97,elapsed/state.readingMs):Math.min(1,elapsed/state.readingMs);
  npcOpeningBar.style.transform='scaleX('+estimate+')';
  if(!waiting&&now>=state.readyAt)advanceNpc();
}
addEventListener('dv-settings-change',()=>{
  const state=npcTimeline;
  if(!state?.clip||state.mode==='done'||state.mode==='silent')return;
  const level=clamp(settings()?.volume??.55,0,1);
  if(!level)silentNpcTimeline(state);
  else state.clip.volume=level;
});
function openNpc(target=null){
  if(!active||settingsOpen()||!inventory.hidden||!npcDialog.hidden)return;
  const npc=npcs.includes(target)?target:nearbyNpc();
  if(!npc)return;
  npcReturnFocus=document.activeElement;activeNpc=npc;npcStage='conversation';
  npcName.textContent=npc.name;npcLine.textContent=npc.line;npcEyebrow.textContent='CONVERSA';
  npcConversation.hidden=false;questPanel.hidden=true;economy()?.closeShop();
  npcPortrait.src=npc.kind==='gate'?'gatekeeper-portrait-v30.webp':actors[npc.kind].src;npcPortrait.dataset.kind=npc.kind;
  npcDialog.hidden=false;
  talkButton.hidden=true;aim=null;bubble=null;keys.clear();p.walking=false;p.vx=p.vy=0;wander=null;
  exitNpc.focus({preventScroll:true});
  startNpcTimeline(npc);
}
function closeNpc(restore=true){
  endNpcTimeline();npcDialog.hidden=true;questPanel.hidden=true;economy()?.closeShop();activeNpc=null;keys.clear();
  if(restore){
    const returned=npcReturnFocus;
    if(returned===talkButton&&nearbyNpc())talkButton.hidden=false;
    if(returned&&!returned.closest('[hidden]'))returned.focus?.({preventScroll:true});
    else if(nearbyNpc()){talkButton.hidden=false;talkButton.focus({preventScroll:true});}
  }
}
function advanceNpc(){
  const kind=activeNpc?.kind;
  if(npcStage!=='conversation'||!npcActions[kind])return;
  if(kind==='merchant'){const origin=npcReturnFocus;closeNpc(false);showInventory(true);inventoryReturnFocus=origin;return;}
  endNpcTimeline();npcStage=kind;npcConversation.hidden=true;
  npcName.textContent=npcActions[kind].title;npcEyebrow.textContent=kind==='quest'?'QUADRO DA PRAÇA':'MERCADO DA PRAÇA';
  if(kind==='quest'){questPanel.hidden=false;exitNpc.focus({preventScroll:true});}
  if(kind==='shop'){economy()?.openShop();(document.querySelector('#shop-buy-0:not(:disabled)')??exitNpc).focus({preventScroll:true});}
}
document.querySelector('#close').onclick=toggleInventory;
exitNpc.onclick=()=>closeNpc();
talkButton.onclick=()=>openNpc();
function pointing(a){return Math.hypot(a.x-a.cx,a.y-a.cy)>22&&Math.hypot(a.x-a.sx,a.y-a.sy)>10;}
for(const slot of slots){
  const {i}=slot;
  const button=document.createElement('button');
  button.type='button';button.className='slot';button.dataset.hudKey=slot.key;button.title=slot.label+' · '+slot.key;
  button.setAttribute('aria-label',button.title);
  const icon=sprite(slot.asset), key=document.createElement('kbd'), badge=document.createElement('span');
  icon.alt='';key.textContent=slot.key;
  button.append(icon,key,badge);actions.append(button);
  controls.push({slot,button,badge});
  if(i!==2&&i!==3){
    button.onclick=()=>i ? cast(i) : slot.key==='B' ? toggleInventory() : potion(slot.potion);
    continue;
  }
  button.onpointerdown=e=>{
    if(!active||settingsOpen()||!inventory.hidden||!npcDialog.hidden||aim||cool[i]>t)return;
    const r=button.getBoundingClientRect();
    aim={i,id:e.pointerId,cx:r.x+r.width/2,cy:r.y+r.height/2,sx:e.clientX,sy:e.clientY,x:e.clientX,y:e.clientY};
    button.setPointerCapture(e.pointerId);
  };
  button.onpointermove=e=>{if(aim?.id===e.pointerId){aim.x=e.clientX;aim.y=e.clientY;}};
  button.onpointerup=e=>{
    if(aim?.id!==e.pointerId)return;
    aim.x=e.clientX;aim.y=e.clientY;
    if(pointing(aim))cast(i,aimVector(aim));else cast(i);
    aim=null;
  };
  button.onpointercancel=button.onlostpointercapture=e=>{if(aim?.id===e.pointerId)aim=null;};
  button.onkeydown=e=>{if(e.code==='Enter'){e.preventDefault();if(!e.repeat)cast(i);}};
}
settings()?.mount?.();
addEventListener('dv-settings-mode',()=>{
  if(settingsOpen()&&npcTimeline&&npcTimeline.mode!=='done')silentNpcTimeline(npcTimeline);
  keys.clear();aim=null;bubble=null;wander=null;
  if(p){p.walking=false;p.vx=p.vy=0;move={x:0,y:0};}
});
let gameAudio=null;
function playGameSound(kind){
  const volume=settings()?.volume??0;
  if(volume<=0||settingsOpen())return;
  const Audio=typeof window==='undefined'?null:(window.AudioContext||window.webkitAudioContext);
  if(!Audio)return;
  try{
    gameAudio??=new Audio();
    if(gameAudio.state==='suspended')gameAudio.resume().catch(()=>{});
    const t0=gameAudio.currentTime, o=gameAudio.createOscillator(), gain=gameAudio.createGain();
    const [first,last,note]={
      potion:[475,720,.14],skill:[312,556,.15],hit:[138,78,.095],
      dash:[250,110,.105],move:[515,735,.09],swing:[375,147,.115]
    }[kind];
    o.type=kind==='hit'?'triangle':'sine';
    o.frequency.setValueAtTime(first,t0);o.frequency.exponentialRampToValueAtTime(last,t0+note);
    gain.gain.setValueAtTime(.0001,t0);gain.gain.exponentialRampToValueAtTime(.075*volume+.0001,t0+.015);
    gain.gain.exponentialRampToValueAtTime(.0001,t0+note);
    o.connect(gain);gain.connect(gameAudio.destination);o.start(t0);o.stop(t0+note+.01);
  }catch{}
}
canvas.onclick=e=>{
  if(!active||settingsOpen()||!inventory.hidden||!npcDialog.hidden||!scaleX)return;
  const bounds=canvas.getBoundingClientRect();
  const goal={x:(e.clientX-bounds.left-ox)/scaleX,y:(e.clientY-bounds.top-oy)/scaleY};
  const art=artPoint(goal);
  const hit=[...npcs].sort((a,b)=>b.y-a.y).find(npc=>{
    const feet=artPoint(npc);
    return Math.abs(art.x-feet.x)<32&&art.y>feet.y-ADULT_HEIGHT*ACTOR_SCALE*960/23.7&&art.y<=feet.y+12;
  });
  if(hit){openNpc(hit);return;}
  for(const [kind,sign] of Object.entries(signs)){
    if(Math.abs(art.x-sign.x)<sign.width*.52&&Math.abs(art.y-sign.y)<sign.height*.65){
      openNpc(npcs.find(npc=>npc.kind===kind));return;
    }
  }
  if(art.x>=62&&art.x<=164&&art.y>=156&&art.y<=243){
    openNpc(npcs.find(n=>n.kind==='quest'));return;
  }
  if(art.x>=681&&art.x<=912&&art.y>=84&&art.y<=262){
    openNpc(npcs.find(n=>n.kind==='merchant'));return;
  }
  const tx=(art.x-shopStand.x)/shopStand.width+.5,ty=(art.y-shopStand.y)/shopStand.height+1;
  const insideTent=tx>.015&&tx<.985&&ty>.07&&ty<.98&&(ty>.33||Math.abs(tx-.46)<2.15*ty);
  if(insideTent){openNpc(npcs.find(n=>n.kind==='shop'));return;}
  if(dist(p,goal)<.56){cast(0);return;}
  if(walkable(goal.x,goal.y))wander=makeRoute(p,goal);
};
const keyboard=['Space','Digit1','Digit2','Digit3','Digit4','ShiftLeft'];
addEventListener('keydown',e=>{
  if(!active||settingsOpen())return;
  if(!npcDialog.hidden){
    if(e.code==='Escape'||e.code==='KeyF'){
      e.preventDefault();
      if(e.code==='Escape'&&!e.repeat)closeNpc();
    }
    if(e.code==='Tab'){
      const stops=[...npcDialog.querySelectorAll('button:not(:disabled)')].filter(node=>!node.closest('[hidden]'));
      const current=stops.indexOf(document.activeElement);
      if(stops.length&&(current<0||(e.shiftKey?current===0:current===stops.length-1))){
        e.preventDefault();stops[e.shiftKey?stops.length-1:0].focus({preventScroll:true});
      }
    }
    return;
  }
  if(e.code==='KeyF'){if(!inventory.hidden)return;e.preventDefault();if(!e.repeat)openNpc();return;}
  if(e.code==='KeyB'||(e.code==='Escape'&&!inventory.hidden)){
    e.preventDefault();if(!e.repeat)toggleInventory();return;
  }
  if(!inventory.hidden){
    if(e.code==='Tab'){
      const stops=inventory.querySelectorAll?
        [...inventory.querySelectorAll('button:not([disabled]):not([tabindex="-1"]),[role="tabpanel"][tabindex="0"]')]
          .filter(node=>!node.closest('[hidden]')):
        [document.querySelector('#close'),invTabs[inventoryView],...itemSlots];
      const current=stops.indexOf(document.activeElement);
      if(current===-1||(e.shiftKey?current===0:current===stops.length-1)){
        e.preventDefault();stops[e.shiftKey?stops.length-1:0].focus?.({preventScroll:true});
      }
    }
    return;
  }
  if(e.code==='Space'&&e.target?.closest?.('#combat-controls'))return;
  if(e.code.startsWith('Arrow')||['KeyW','KeyA','KeyS','KeyD'].includes(e.code))wander=null;
  keys.add(e.code);
  const index=e.code==='ShiftRight'?5:keyboard.indexOf(e.code);
  if(index>=0){e.preventDefault();if(!e.repeat)cast(index);}
  else if(e.code==='KeyQ'||e.code==='KeyE'){if(!e.repeat)potion(e.code==='KeyQ'?0:1);}
  else if(e.code.startsWith('Arrow'))e.preventDefault();
});
addEventListener('keyup',e=>keys.delete(e.code));
addEventListener('blur',()=>{keys.clear();aim=null;wander=null;if(p){p.vx=p.vy=0;move={x:0,y:0};}});
// Footprints traced on the 960×540 plaza reference. Roofs are taller
// than the footprints: only the furniture and poles block the player's feet.
const footprints=[
  {id:'banco',polygon:[[676,179],[722,162],[859,174],[905,205],[915,255],[874,270],[824,266],[677,234]]},
  {id:'quadro',polygon:[[15,232],[163,205],[187,229],[184,269],[111,283],[40,294],[0,282],[0,255]]},
  {id:'muro-esquerdo',polygon:[[0,0],[154,0],[150,218],[128,246],[0,274]]},
  {id:'muro-superior',polygon:[[327,0],[688,0],[684,181],[647,199],[600,203],[582,177],[391,188],[369,194],[358,183],[339,170]]},
  {id:'muro-direito',polygon:[[877,0],[960,0],[960,253],[932,257],[881,204]]},
];
const monument={x:477,y:692.4,magnify:1.62};
// Only the raised flowerbed is solid: the decorative paving is walkable.
const planter={x:505,y:624,rx:173,ry:69};
const footRadius=7;
function artPoint(a){return {x:480+a.x*960/23.7,y:291.6+a.y*540*.64/(23.7*9/16)};}
function edgeDistance(x,y,a,b){
  const dx=b[0]-a[0],dy=b[1]-a[1];
  const along=clamp(((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy||1),0,1);
  return Math.hypot(x-a[0]-along*dx,y-a[1]-along*dy);
}
function polygonBlocks(x,y,points){
  let inside=false;
  for(let i=0,j=points.length-1;i<points.length;j=i++){
    const a=points[j],b=points[i];
    if(edgeDistance(x,y,a,b)<footRadius)return true;
    if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])inside=!inside;
  }
  return inside;
}
// A single outline follows the stone walls rather than the boundaries of the
// map images. Open floor now connects across every art seam.
const plazaEdge=[
  [126,192,300],[154,185,318],[178,168,347],[210,156,364],[248,99,938],
  [267,34,979],[287,-30,1017],[310,-88,1048],[345,-134,1088],[381,-170,1124],
  [420,-184,1131],[460,-184,1153],[505,-188,1174],[552,-179,1178],[608,-177,1182],
  [660,-210,1182],[708,-225,1184],[767,-222,1176],[824,-218,1158],[880,-219,1145],
  [933,-221,1166],[973,-220,1173],[1011,-215,1170],[1046,-205,1155],[1077,-181,1137],
  [1101,-153,1111],[1124,-122,1087],[1148,-93,1053],[1170,-51,1019],[1189,1,981]
];
window.dvHudMap?.configure({
  bounds:{left:WORLD_LEFT,right:WORLD_RIGHT,top:NORTH_EDGE,bottom:LOBBY_BOTTOM},
  edge:plazaEdge,
  routes:window.dvPlazaRoute?.overview,
  landmarks:[
    {x:246,y:139,kind:'gate',label:'Portão'},
    {x:109,y:248,kind:'quest',label:'Missões'},
    {x:802,y:245,kind:'bank',label:'Banco'},
    {x:498,y:618,kind:'cross',label:'Cruz'},
    {x:-115,y:941,kind:'shop',label:'Loja de Poções'},
    {x:793,y:960,kind:'arena',label:'Área de treino'}
  ]
});
function insidePlaza(x,y){
  if(y<plazaEdge[0][0]||y>plazaEdge.at(-1)[0])return false;
  for(let i=1;i<plazaEdge.length;i++){
    const [end,l2,r2]=plazaEdge[i];if(y>end)continue;
    const [start,l1,r1]=plazaEdge[i-1],m=(y-start)/(end-start);
    return x>l1+(l2-l1)*m+footRadius&&x<r1+(r2-r1)*m-footRadius;
  }
  return false;
}
function walkable(x,y,walker=null){
  const {x:mx,y:my}=artPoint({x,y});
  if(!insidePlaza(mx,my))return false;
  if(((mx-planter.x)/(planter.rx+footRadius))**2+((my-planter.y)/(planter.ry+footRadius))**2<1)return false;
  if(sceneProps.some(prop=>{
    if(prop.polygon)return polygonBlocks(mx,my,prop.polygon);
    const [l,top,r,b]=prop.base;
    return mx>l-footRadius&&mx<r+footRadius&&my>top-footRadius&&my<b+footRadius;
  }))return false;
  if(polygonBlocks(mx,my,shopFootprint))return false;
  if(my<=PLAZA_H&&mx>=0&&mx<=WORLD_W&&footprints.some(({polygon})=>polygonBlocks(mx,my,polygon)))return false;
  if(my>=1060&&patio.fence.some(points=>points.some((a,i)=>i&&edgeDistance(mx,my,points[i-1],a)<footRadius+4)))return false;
  if(!walker&&my>=880&&enemies.some(e=>e.hp>0&&Math.hypot((x-e.x)/.28,(y-e.y)/.32)<1))return false;
  if(walker&&Math.hypot((x-p.x)/.53,(y-p.y)/.56)<1)return false;
  return !npcs.some(npc=>npc!==walker&&Math.hypot((x-npc.x)/.37,(y-npc.y)/.43)<1);
}
function clearSegment(a,b){
  const n=Math.max(1,Math.ceil(dist(a,b)/.155));
  for(let i=1;i<=n;i++){
    const f=i/n;
    if(!walkable(a.x+(b.x-a.x)*f,a.y+(b.y-a.y)*f))return false;
  }
  return true;
}
function makeRoute(start,goal){
  if(clearSegment(start,goal))return {...goal,final:goal,rest:[]};
  const step=24, sx=Math.round(artPoint(start).x/step),sy=Math.round(artPoint(start).y/step);
  const dest=artPoint(goal), gx=Math.round(dest.x/step),gy=Math.round(dest.y/step);
  const world=(i,j)=>{const [x,y]=worldAt(i*step,j*step);return {x,y};};
  const key=(i,j)=>i+','+j;
  const cost=(a,b)=>Math.hypot(a,b);
  const todo=[], records=new Map();
  const add=(i,j,point,g,prev)=>{
    const id=key(i,j);if((records.get(id)?.g??Infinity)<=g)return;
    const node={i,j,point,g,f:g+cost(i-gx,j-gy),prev};
    records.set(id,node);todo.push(node);
  };
  for(let j=sy-1;j<=sy+1;j++)for(let i=sx-1;i<=sx+1;i++){
    const at=world(i,j);if(clearSegment(start,at))add(i,j,at,cost(sx-i,sy-j),null);
  }
  const offsets=[[1,0],[0,1],[-1,0],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]];
  for(let expanded=0;todo.length&&expanded<2300;expanded++){
    let best=0;
    for(let i=1;i<todo.length;i++)if(todo[i].f<todo[best].f)best=i;
    const node=todo.splice(best,1)[0];if(records.get(key(node.i,node.j))!==node)continue;
    if(Math.abs(node.i-gx)<=2&&Math.abs(node.j-gy)<=2&&clearSegment(node.point,goal)){
      const raw=[goal];for(let n=node;n;n=n.prev)raw.unshift(n.point);
      const smooth=[];let anchor=start;
      for(let first=0;first<raw.length;){
        let end=first;
        for(let i=raw.length-1;i>first;i--)if(clearSegment(anchor,raw[i])){end=i;break;}
        smooth.push(raw[end]);anchor=raw[end];first=end+1;
      }
      const [point,...rest]=smooth;
      return {...point,final:goal,rest};
    }
    for(const [dx,dy] of offsets){
      const i=node.i+dx,j=node.j+dy,at=world(i,j);
      if(clearSegment(node.point,at))add(i,j,at,node.g+cost(dx,dy),node);
    }
  }
  return null;
}
function travel(a,dx,dy,slide=true,walker=null){
  // Never advance by more than a fraction of the narrowest obstacle.
  const n=Math.max(1,Math.ceil(Math.hypot(dx,dy)/.12));
  const startX=a.x,startY=a.y;
  for(let i=0;i<n;i++){
    const nx=a.x+dx/n,ny=a.y+dy/n;
    if(walkable(nx,ny,walker)){a.x=nx;a.y=ny;continue;}
    if(!slide)break;
    if(walkable(nx,a.y,walker))a.x=nx;
    if(walkable(a.x,ny,walker))a.y=ny;
  }
  return Math.hypot(a.x-startX,a.y-startY);
}
function stepNpcs(dt){
  for(const npc of npcs){
    npc.walking=false;
    if(npc.stationary||t<npc.resume||dist(npc,p)<.96)continue;
    const [x,y]=npc.route[npc.next];
    const remaining=Math.hypot(x-npc.x,y-npc.y);
    if(remaining<.04){
      const arrived=npc.next;
      if(npc.kind==='shop'){
        // Repeated short, clear aisle around the counter; pause and face the stall.
        npc.next=(arrived+1)%npc.route.length;
        npc.resume=t+(arrived===0?4.2:1.65);
        if(arrived===0)npc.flip=true;
      }else{
        const options=npc.route.map((_,i)=>i).filter(i=>i!==arrived);
        npc.next=options[Math.floor(Math.random()*options.length)];
        npc.resume=t+npc.wait*(1.6+Math.random()*1.3);
      }
      continue;
    }
    const amount=Math.min(remaining,NPC_WALK_SPEED*dt);
    const dx=(x-npc.x)/remaining,dy=(y-npc.y)/remaining;
    const advanced=travel(npc,dx*amount,dy*amount,false,npc);
    if(advanced<.001)continue;
    npc.walking=true;
    npc.stride=(npc.stride+advanced*1.46)%1;
    if(Math.abs(dx)>.16)npc.flip=dx*(npc.baseFacing??1)<0;
    npc.stepUp=dy<-.24;
  }
}
function step(dt){
  t+=dt;stepNpcs(dt);stepAttack();const from={x:p.x,y:p.y};
  const down=(key,arrow)=>Number(keys.has(key)||keys.has(arrow));
  move=direction(down('KeyD','ArrowRight')-down('KeyA','ArrowLeft'),down('KeyS','ArrowDown')-down('KeyW','ArrowUp'));
  const wasFollowing=Boolean(wander);
  if(wander&&Math.hypot(move.x,move.y)<.05){
    if(dist(p,wander)<TURN_CUTOFF){
      const next=wander.rest[0];
      wander=next?{...next,rest:wander.rest.slice(1),final:wander.final,replanned:wander.replanned}:null;
    }
    if(wander)move=direction(wander.x-p.x,wander.y-p.y);
  }
  const rushing=Boolean(bubble),dodging=rushing&&!bubble.charge;
  const running=Math.hypot(move.x,move.y)>.05;
  if(bubble){
    p.vx=p.vy=0;
    const amount=Math.min(bubble.left,15*dt);
    const advanced=travel(p,bubble.d.x*amount,bubble.d.y*amount,false);
    if(bubble.charge){
      const front={x:p.x+bubble.d.x*.91,y:p.y+bubble.d.y*.91};
      for(const e of enemies)if(e.hp>0&&!bubble.hit.has(e)&&between(e,from,front)<1.07&&inArc(from,e,bubble.d,amount+1.44,-.08)){
        bubble.hit.add(e);stunAndPush(e,bubble.d);
      }
    }
    bubble.left-=amount;if(bubble.left<.001||advanced<amount-.001)bubble=null;
  }else{
    const desiredX=move.x*WALK_SPEED,desiredY=move.y*WALK_SPEED;
    const oldSpeed=Math.hypot(p.vx,p.vy);
    // Short acceleration and braking give the stride time to settle.
    // Tap routes steer exactly toward the next point, so no corner overshoot.
    const gain=1-Math.exp(-dt*(running?22:36));
    let dx=0,dy=0;
    if(wander){
      const nextSpeed=oldSpeed+(WALK_SPEED-oldSpeed)*gain;
      const step=Math.min(nextSpeed*dt,dist(p,wander));
      dx=move.x*step;dy=move.y*step;
      p.vx=move.x*nextSpeed;p.vy=move.y*nextSpeed;
    }else if(wasFollowing&&!running){
      p.vx=p.vy=0;
    }else{
      p.vx+=(desiredX-p.vx)*gain;p.vy+=(desiredY-p.vy)*gain;
      if(!running&&Math.hypot(p.vx,p.vy)<.12)p.vx=p.vy=0;
      const inv=Math.min(1,WALK_SPEED/(Math.hypot(p.vx,p.vy)||1));
      dx=p.vx*dt*inv;dy=p.vy*dt*inv;
    }
    const attempted=Math.hypot(dx,dy);
    const locked=p.action&&p.action.slot===3&&t-p.action.start<ATTACK_CONTACT[3];
    const advanced=!locked&&attempted>.00025?travel(p,dx,dy):0;
    if(wander&&advanced<.0005&&attempted>.002){
      const final=wander.final;
      const alternate=!wander.replanned&&walkable(final.x,final.y)?makeRoute(p,final):null;
      wander=alternate?{...alternate,replanned:true}:null;
      if(!wander)p.vx=p.vy=0;
    }
    if(advanced>.002){
      const actual=direction(p.x-from.x,p.y-from.y);
      p.dx=actual.x;p.dy=actual.y;
    }else if(running){
      p.dx=move.x;p.dy=move.y;
    }
  }
  for(const s of shots){
    const start={x:s.x,y:s.y};
    if(s.back){
      const d=direction(p.x-s.x,p.y-s.y),amount=Math.min(18*dt,dist(s,p));
      s.x+=d.x*amount;s.y+=d.y*amount; s.done=dist(s,p)<.035||t-s.started>1.6;
    }else{
      s.progress=Math.min(1,s.progress+dt/.49);
      const f=s.progress,bend=.92*Math.sin(Math.PI*f);
      s.x=s.origin.x+s.d.x*7*f-s.d.y*bend;
      s.y=s.origin.y+s.d.y*7*f+s.d.x*bend;
    }
    s.dir=direction(s.x-start.x,s.y-start.y);
    for(const e of enemies)if(e.hp>0&&!s.hit.has(e)&&between(e,start,s)<.78){s.hit.add(e);e.hp-=14;ring(e.x,e.y,.46,'#e0c67b');}
    if(!s.back&&s.progress===1){s.back=true;s.hit.clear();}
  }
  const traveled=dist(p,from);
  stepAutoCombat(running||traveled>.006);
  p.renderDirection=direction(p.dx,p.dy*.64);
  p.walking=traveled>.001&&!rushing;
  p.motion=dt>0?clamp(traveled/(dt*WALK_SPEED),0,1):0;
  if(p.walking){
    // Feet, dust and the visible gait use actual distance moved. Sliding
    // into geometry or easing from a stop cannot drive an independent cycle.
    const lastStep=Math.floor(p.runCycle/Math.PI);
    p.runCycle+=traveled*(2*Math.PI/CYCLE_DISTANCE);
    p.stride=(p.runCycle/Math.PI*2)%4;
    if(Math.floor(p.runCycle/Math.PI)!==lastStep){
      const side=lastStep%2?.13:-.13;
      footDust.push({x:from.x-p.dx*.13-p.dy*side,y:from.y-p.dy*.13+p.dx*side+.045,end:t+.21});
    }
  }
  footDust=footDust.filter(d=>d.end>t);
  if(p.dx<-.12)p.facing='left';
  else if(p.dx>.12)p.facing='right';
  shots=shots.filter(s=>!s.done);bursts=bursts.filter(b=>b.end>t);
  for(const e of enemies){
    if(e.hp<=0){
      if(!e.respawn){e.respawn=t+1.5;ring(e.x,e.y,1.1,'#ffdc78');addTrainingXp(TRAINING_XP);}
      if(t>=e.respawn){e.hp=65;e.respawn=0;e.x=e.homeX;e.y=e.homeY;e.stunnedUntil=0;e.knockback=null;}
      continue;
    }
    if(e.knockback){
      const k=e.knockback,amount=Math.min(k.left,(5+k.left*2.1)*dt);
      const nx=e.x+k.x*amount,ny=e.y+k.y*amount;
      const advanced=Math.hypot(nx-e.homeX,ny-e.homeY)<3.25?travel(e,k.x*amount,k.y*amount,false,e):0;
      k.left-=amount;if(advanced<amount*.70||k.left<.01)e.knockback=null;
    }
    if(dist(e,p)>2.4||t<e.at||t<e.stunnedUntil)continue;
    e.at=t+2;
    const magical=Boolean(e.magic); e.magic=!e.magic;
    ring(p.x,p.y,.75,magical?'#d896ff':'#fb7d62');
    const hit=magical?9:7;
    if(guard>t)e.hp-=hit;else if(!dodging)p.hp=Math.max(0,p.hp-hit);
  }
  if(p.hp<=0){p.hp=120;p.x=-4.6;p.y=4.2;p.action=p.queuedBasic=bubble=null;shots=[];cameraX=cameraY=null;setCombatMode('off');}
  const station=nearbyNpc();
  const south=artPoint(p).y>PLAZA_H;
  const message=station?.info||(enemies.some(e=>dist(e,p)<2.8)?'Treino • dois alvos para praticar habilidades':
    south?'Praça do Guardião • Loja à esquerda, arena à direita.':'Missões à esquerda, Banco à direita, Loja e arena no pátio de baixo.');
  if(hint.textContent!==message&&(p.mana>=15||!hint.textContent.startsWith('Mana insuficiente')))hint.textContent=message;
}

function project(x,y){return [ox+x*scaleX,oy+y*scaleY];}
const combatFx=()=>window.dvGuardianFx;
const headingAngle=d=>Math.atan2(d.y*scaleY,d.x*scaleX);
function ellipse(x,y,rx,ry,color){
  g.fillStyle=color;g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);g.fill();
}
function draw(){
  const u=scale;
  g.clearRect(0,0,w,h);
  drawOutskirts();
  if(plaza.complete&&plaza.naturalWidth)drawWiderEntrance();
  else {
    g.fillStyle='#302d20';g.fillRect(stageX,stageY,stageW,stageH);
    g.save();g.beginPath();g.rect(stageX,stageY,stageW,stageH);g.clip();
    for(let y=-10;y<10;y++)for(let x=-12;x<12;x++){
      const [a,b]=project(x,y);g.fillStyle=(x+y)%2?'#a68960':'#b49a72';
      g.fillRect(a+1,b+1,scaleX-1,scaleY-1);
    }
    g.restore();
  }
  if(paving.naturalWidth)drawMapArt(paving,WORLD_LEFT,0,MAP_WIDTH,LOBBY_BOTTOM);
  const route=window.dvPlazaRoute;
  if(route){
    const k=stageW/WORLD_W;
    g.drawImage(route.build(),stageX+route.left*k,stageY+route.top*k,route.w*k,route.h*k);
  }
  for(const layer of [outerMasonry,perimeterGreens])if(layer.naturalWidth){
    const k=stageW/WORLD_W;g.drawImage(layer,stageX+WORLD_LEFT*k,stageY,MAP_WIDTH*k,LOBBY_BOTTOM*k);
  }
  drawMapArt(monumentInlay,232,485,546,282);
  drawShopGround();
  for(const d of footDust){
    const age=1-(d.end-t)/.21,[x,y]=project(d.x,d.y);
    g.globalAlpha=(1-age)*.26;
    ellipse(x,y-age*u*.06,u*(.07+age*.12),u*(.035+age*.035),'#edc79a');
    ellipse(x+u*.09,y-u*.025-age*u*.06,u*(.04+age*.07),u*.033,'#e8ba84');
    g.globalAlpha=1;
  }
  for(const b of bursts){const [x,y]=project(b.x,b.y);g.globalAlpha=(b.end-t)/.26;g.strokeStyle=b.color;g.lineWidth=3;g.beginPath();g.ellipse(x,y,b.r*scaleX,b.r*scaleY,0,0,Math.PI*2);g.stroke();g.globalAlpha=1;}

  if(aim&&pointing(aim)){
    const d=aimVector(aim),range=aim.i===2?7:4.5;
    const [x,y]=project(p.x,p.y),[a,b]=project(p.x+d.x*range,p.y+d.y*range);
    const angle=Math.atan2(b-y,a-x);
    g.strokeStyle='#fff3ad';g.lineWidth=3;g.beginPath();g.moveTo(x,y);g.lineTo(a,b);
    g.lineTo(a-13*Math.cos(angle-.5),b-13*Math.sin(angle-.5));g.moveTo(a,b);g.lineTo(a-13*Math.cos(angle+.5),b-13*Math.sin(angle+.5));g.stroke();
  }
  const ordered=[...enemies.filter(e=>e.hp>0),...npcs,p,...foreground,...patioForeground].sort((a,b)=>a.y-b.y);
  for(const item of ordered){if(item.overlay)item.overlay();else drawActor(item);}
  drawMapArt(southWallFront,WORLD_LEFT,925,MAP_WIDTH,335);
  for(const sign of Object.values(signs))drawStationMarker(sign);
  for(const shot of shots){
    const [x,y]=project(shot.x,shot.y),phase=clamp((t-shot.started)/1.12,0,1);
    combatFx()?.shield(g,{x,y,u:ADULT_HEIGHT*u*ACTOR_SCALE,angle:headingAngle(shot.dir),phase});
  }
}
function drawActor(actor){
  const [x,y]=project(actor.x,actor.y),u=scale,height=ADULT_HEIGHT*u*ACTOR_SCALE;
  if(actor===p){
    const action=p.action,age=action?t-action.start:Infinity;
    const busy=action&&age<action.duration&&action.slot<=4;
    const pose=heroByFacing[p.facing],frame=pose.walk[Math.floor(p.stride)];
    const image=p.walking&&frame.naturalWidth?frame:pose.idle.naturalWidth?pose.idle:actors.hero;
    const lean=bubble&&!bubble.charge?(p.facing==='left'?-1:1)*.12:0;
    // Equipment never changes the lobby model. Animated combat poses are
    // independent of the regular, untouched eight-direction run.
    const combat=busy?{...action,age,shieldAway:shots.length>0}:
      shots.length?{slot:-1,age:0,duration:1,side:1,shieldAway:true}:null;
    contactShadow(x,y,height,p.walking);
    g.save();g.translate(x,y+height*.002);g.rotate(lean);
    const shown=gearVisual()?.drawWorld(g,0,0,height,{facing:p.facing,walking:p.walking,stride:p.stride,animateIdle:!gentleMotion(),direction:busy?direction(action.d.x,action.d.y*.64):p.renderDirection,turnKey:p,time:last,motion:p.motion,stridePhase:p.runCycle,walkSheet:!busy&&!bubble,combat,stepSpan:CYCLE_DISTANCE/(ADULT_HEIGHT*ACTOR_SCALE)*(1158-26)/1222});
    g.restore();
    if(!shown)drawSprite(image,x,y,height,false,lean,p.walking,heroRig[image.src.split('/').pop()],null,p.facing);
    const fx=combatFx();
    if(busy&&(action.slot===0||action.slot===1))
      fx?.slash(g,{x,y,u:height,angle:headingAngle(action.d),age,duration:action.duration,side:action.side,fire:action.slot===1});
    if(busy&&action.slot===3)
      fx?.dash(g,{x,y,u:height,angle:headingAngle(action.d),phase:clamp(age/action.duration,0,1)});
    if(guard>t)fx?.buff(g,{x,y,u:height,age:GUARD_SECONDS-(guard-t),remaining:guard-t});
    return;
  }
  if(actor.kind==='gate'){
    const img=actors.gate;
    if(!img.naturalWidth)return;
    const ratio=height/448,width=330*ratio,full=455*ratio,left=x-190*ratio,top=y-452*ratio;
    contactShadow(x,y,height,false);
    const relTime=gentleMotion()?0:sceneryTime*1000;
    if(!window.dvGatekeeper?.draw(g,left,top,width,full,relTime))g.drawImage(img,left,top,width,full);
    return;
  }
  if(actor.kind){
    const stride=actor.walking?actor.stride:null;
    const frame=stride===null?-1:Math.floor(stride*4);
    const pose=npcWalk[actor.kind]?.[frame];
    const loaded=Boolean(pose?.naturalWidth);
    const lean=actor.walking?Math.sin(actor.stride*2*Math.PI)*.012:0;
    const rig=stanceRig(actor.kind,loaded?frame:-1);
    drawSprite(loaded?pose:actors[actor.kind],x,y,height,actor.flip,lean,actor.walking,rig,actor.kind==='shop'?stride:null);
    return;
  }
  const dummy=u*1.63*ACTOR_SCALE;
  contactShadow(x,y,dummy,false);
  if(dummyArt.naturalWidth)g.drawImage(dummyArt,x-dummy*.52,y-dummy,dummy*1.04,dummy);
  else {
    g.fillStyle='#694626';g.fillRect(x-dummy*.05,y-dummy*.58,dummy*.1,dummy*.58);
    ellipse(x,y-dummy*.53,dummy*.24,dummy*.31,'#cf9c50');
    ellipse(x,y-dummy*.53,dummy*.13,dummy*.13,'#a34429');
    ellipse(x,y-dummy*.85,dummy*.15,dummy*.14,'#ecc47a');
  }
  if(t<actor.stunnedUntil)combatFx()?.stun(g,{x,y,u:dummy,age:STUN_SECONDS-(actor.stunnedUntil-t)});
  if(actor.hp<65){
    const width=dummy*.65,start=x-width/2,top=y-dummy-9;
    g.fillStyle='#281e20';g.fillRect(start,top,width,4);
    g.fillStyle='#dc6757';g.fillRect(start,top,width*actor.hp/65,4);
  }
}
function drawStationMarker(sign){
  if(sign.paint===false)return;
  if(sign.mount){drawMountedSign(sign);return;}
  const s=stageW/WORLD_W,x=stageX+sign.x*s,y=stageY+sign.y*s;
  const sw=sign.width*s,sh=sign.height*s;
  if(sign.image.naturalWidth)g.drawImage(sign.image,x-sw/2,y-sh/2,sw,sh);
  else drawRouteLabel(sign.label,sign.x,sign.y);
}
// The board and awning are fixed in the painting. Their sign hardware
// uses those same art coordinates, not the NPC's moving screen position.
function drawMountedSign(sign){
  const k=stageW/WORLD_W,[x,y]=fencePixel(sign.x,sign.y);
  if(x<-140||x>w+140||y<-100||y>h+100)return;
  const isBank=sign.mount==='chain',ww=sign.width,hh=sign.height,R=ww/2,T=hh/2;
  const rotation=isBank?.018:-.167;
  g.save();g.translate(x,y);g.scale(k,k);g.lineCap='round';
  if(isBank){
    for(const [i,dx] of [-34,34].entries()){
      const start=i===0?-37:-30,end=-T+2;
      // Anchor screws sit on the painted fascia. Individual links extend
      // from the cloth's hem to the heavy sign even as the camera moves.
      g.fillStyle='#4a2517';g.beginPath();g.arc(dx,start,3.7,0,Math.PI*2);g.fill();
      g.fillStyle='#f2c97a';g.beginPath();g.arc(dx-.6,start-.5,1.9,0,Math.PI*2);g.fill();
      for(let v=start+4,j=0;v<end;v+=4.0,j++){
        g.beginPath();g.ellipse(dx+j*.06,v,1.65,2.68,j%2===0?.28:-.17,0,Math.PI*2);
        g.strokeStyle='#36221b';g.lineWidth=2.45;g.stroke();
        g.strokeStyle='#d8a566';g.lineWidth=.84;g.stroke();
      }
    }
  }
  g.rotate(rotation);
  const bracket=isBank?0:5;
  if(bracket){
    for(const dx of [-40,40]){
      g.fillStyle='#553425';g.fillRect(dx-2,-T-2,4,T+T+5);
      g.fillStyle='#b2865a';g.fillRect(dx-1.2,-T-2,1.4,T+T+5);
    }
  }
  const frame=(off,bevel)=>{
    g.beginPath();
    [[-R+5,-T], [R-6,-T],[R,-T+5],[R,T-5],[R-7,T],[-R+6,T],[-R,T-5],[-R,-T+6]].forEach(([px,py],i)=>{
      const v=px*.98+off,m=py*bevel+off;
      if(i)g.lineTo(v,m);else g.moveTo(v,m);
    });
    g.closePath();
  };
  frame(1.3,1);g.fillStyle='#21140fe0';g.fill();
  frame(0,1);
  const timber=g.createLinearGradient(0,-T,0,T);
  timber.addColorStop(0,'#8b522d');timber.addColorStop(.21,'#57311e');timber.addColorStop(.70,'#47291b');timber.addColorStop(1,'#6f4223');
  g.fillStyle=timber;g.fill();g.lineWidth=1.3;g.strokeStyle='#be8a51';g.stroke();
  g.beginPath();g.moveTo(-R+6,-T+3);g.lineTo(R-6,-T+3);g.strokeStyle='#e3b178ba';g.lineWidth=.9;g.stroke();
  g.beginPath();g.moveTo(-R+6,T-3);g.lineTo(R-6,T-3);g.strokeStyle='#301b14';g.stroke();
  for(const a of [-1,1]){
    const dx=a*(isBank?34:40),dy=isBank?-T+3:-.5;
    g.fillStyle='#321d15';g.beginPath();g.arc(dx,dy,2.75,0,Math.PI*2);g.fill();
    g.fillStyle='#ddaa64';g.beginPath();g.arc(dx-.40,dy-.40,1.75,0,Math.PI*2);g.fill();
    g.fillStyle='#583821';g.fillRect(dx-.85,dy-.26,1.7,.52);
  }
  g.textAlign='center';g.textBaseline='middle';g.font='bold '+(isBank?17:16)+'px Georgia, serif';
  g.lineWidth=2.1;g.strokeStyle='#28160eee';g.strokeText(sign.label,0,2);
  g.fillStyle='#ffe4aa';g.fillText(sign.label,0,1.1);
  g.restore();
}
function drawRouteLabel(label,mapX,mapY){
  const k=stageW/WORLD_W,x=stageX+mapX*k,y=stageY+mapY*k;
  if(x<-100||x>w+100||y<-35||y>h+35)return;
  g.save();g.font='700 '+clamp(Math.round(k*10),10,16)+'px Georgia, serif';
  const width=g.measureText(label).width+20;
  g.beginPath();g.roundRect(x-width/2,y-11,width,22,4);
  g.fillStyle='#341e14ed';g.fill();g.strokeStyle='#c79c5d';g.stroke();
  g.textAlign='center';g.textBaseline='middle';g.fillStyle='#ffe5ac';g.fillText(label,x,y+.5);g.restore();
}
// Visible human height excludes the instructor's raised staff and
// transparent padding under animated boots. Keep the source scale constant
// for every frame; only the planted-sole anchor changes during the stride.
const npcRig={
  quest:[94,0,350,[350,340,337,333]],
  merchant:[90,0,350,[350,339,349,350]],
  instructor:[169,29,352,[352,352,354,354]],
  shop:[105,0,350,[]]
};
function stanceRig(kind,frame){
  const [x,crown,sole,steps]=npcRig[kind];
  return [x,crown,steps[frame]??sole,sole-crown];
}
// Authored sprite-sheet landmarks: horizontal torso anchor, crown, planted sole.
const heroRig={
  'hero.webp':[197,0,341],'hero-left.webp':[198,8,309],
  'walk0.webp':[202,11,349],'walk1.webp':[199,11,348],
  'walk2.webp':[197,11,349],'walk3.webp':[195,11,348],
  'walk-left0.webp':[189,24,320],'walk-left1.webp':[188,24,320],
  'walk-left2.webp':[198,24,317],'walk-left3.webp':[204,29,327]
};
function contactShadow(x,y,height,walking){
  const shadow=g.createRadialGradient(x,y,height*.025,x,y,height*.29);
  shadow.addColorStop(0,'#24130da3');shadow.addColorStop(.46,'#29180872');shadow.addColorStop(1,'#26170c00');
  ellipse(x+height*.014,y+height*.009,height*.286,height*.084,shadow);
  ellipse(x,y+height*.004,height*(walking?.16:.175),height*.026,'#25130955');
}
function drawSprite(image,x,y,height,flip,sway,walking,rig=null,limbPhase=null,heroFacing=null){
  if(!image.naturalWidth)return;
  const iw=image.naturalWidth,ih=image.naturalHeight;
  const [ax,crown,sole,visible]=rig??[iw/2,0,ih];
  const factor=height/Math.max(1,visible??(sole-crown));
  const width=iw*factor,left=-ax*factor,top=-sole*factor;
  contactShadow(x,y,height,walking);
  g.save();g.translate(x,y+height*.002);g.rotate(sway);g.scale(flip?-1:1,1);
  if(limbPhase===null){
    const used=heroFacing&&gearVisual()?.draw(g,image,left,top,width,ih*factor,{facing:heroFacing});
    if(!used)g.drawImage(image,left,top,width,ih*factor);
  }
  else{
    const knee=Math.round(ih*.77),phase=Math.sin(limbPhase*2*Math.PI);
    g.drawImage(image,0,0,iw,knee+1,left,top,width,(knee+1)*factor);
    for(let j=0;j<7;j++){
      const y0=Math.floor(knee+(ih-knee)*j/7),y1=Math.floor(knee+(ih-knee)*(j+1)/7);
      const weight=(j/6)**1.9;
      const half=Math.floor(iw*.50);
      for(const [cx,cw,dir] of [[0,half+1,-1],[half,iw-half,1]]){
        const dx=phase*dir*height*.035*weight;
        const dy=-Math.max(0,phase*dir)*height*.022*weight;
        g.drawImage(image,cx,y0,cw,y1-y0,left+cx*factor+dx,top+y0*factor+dy,cw*factor,(y1-y0)*factor+.55);
      }
    }
  }
  g.restore();
}
let wideEntrance;
function drawWiderEntrance(){
  if(!wideEntrance){
    const cv=document.createElement('canvas');cv.width=1920;cv.height=1080;
    const ctx=cv.getContext('2d'),sx=plaza.naturalWidth/960,sy=plaza.naturalHeight/540;
    // Stretch only the original arch and stair span across its masonry joints.
    // The wider approach eases into the unchanged foreground below the steps.
    const bands=[0,93,194,250,312,434,960],expanded=[0,93,171,250,339,434,960];
    for(let y=0;y<540;y+=2){
      const t=clamp((y-208)/56,0,1),strength=1-t*t*(3-2*t);
      for(let i=1;i<bands.length;i++){
        const a=bands[i-1],b=bands[i];
        const left=a+(expanded[i-1]-a)*strength,right=b+(expanded[i]-b)*strength;
        ctx.drawImage(plaza,a*sx,y*sy,(b-a)*sx,2*sy,left*2,y*2,(right-left)*2+.42,4);
      }
    }
    wideEntrance=cv;
  }
  g.drawImage(wideEntrance,stageX,stageY,stageW,stageH);
}
function drawOutskirts(){
  g.fillStyle='#2d2b1d';g.fillRect(0,0,w,h);
  const k=stageW/WORLD_W, north=extensions[0],seam=extensions[1];
  for(const [i,image] of sideLobby.entries()){
    if(!image.naturalWidth)continue;
    const sx=i===0?stageX+WORLD_LEFT*k:stageX+WORLD_W*k;
    const sw=(i===0?-WORLD_LEFT:WORLD_RIGHT-WORLD_W)*k;
    const top=image.naturalHeight<1100?PLAZA_H:0;
    if(stageY+(top*k)>0&&top===0){
      // Reflect the canopy at the seam rather than stretching a single row.
      const crop=-NORTH_EDGE*image.naturalHeight/LOBBY_BOTTOM;
      g.save();g.translate(sx,stageY);g.scale(1,-1);
      g.drawImage(image,0,0,image.naturalWidth,crop,0,0,sw,-NORTH_EDGE*k+.5);
      g.restore();
    }
    g.drawImage(image,sx,stageY+top*k,sw,(LOBBY_BOTTOM-top)*k);
  }
  if(north.naturalWidth&&stageY>0)g.drawImage(north,stageX,stageY+NORTH_EDGE*k,stageW,-NORTH_EDGE*k);
  const south=stageY+PLAZA_H*k;
  if(south<h){
    if(lowerLobby.naturalWidth)g.drawImage(lowerLobby,stageX,south,stageW,(LOBBY_BOTTOM-PLAZA_H)*k);
    else if(seam.naturalWidth)g.drawImage(seam,stageX,south,stageW,90*k);
  }
}
function drawShopGround(){
  if(!stallArt.naturalWidth)return;
  // Soft cast shadow on the SAME paving layer as the character shadows.
  // Narrow, darker contact right beneath the four posts anchors the tent.
  const k=stageW/WORLD_W,[x,y]=fencePixel(shopStand.x,shopStand.y);
  if(x+164*k<0||x-164*k>w||y+38*k<0||y-125*k>h)return;
  drawGroundContact(-103,941,144,50,.21);
  drawGroundContact(-118,951,115,24,.29);
  for(const [a,b] of [[-222,946],[-173,970],[-11,944]])drawGroundContact(a+3,b+2,21,8,.51);
  const [lx,ly]=fencePixel(-141,970);
  g.save();g.translate(lx,ly);g.scale(66*k,33*k);
  const glow=g.createRadialGradient(0,0,0,0,0,1);
  glow.addColorStop(0,'#ffca7748');glow.addColorStop(.52,'#ffa35222');glow.addColorStop(1,'#ffa35200');
  g.fillStyle=glow;g.fillRect(-1,-1,2,2);g.restore();
}
function drawShopStand(){
  const k=stageW/WORLD_W,x=stageX+shopStand.x*k,y=stageY+shopStand.y*k;
  if(x+shopStand.width*k/2<0||x-shopStand.width*k/2>w||y<0||y-shopStand.height*k>h)return;
  if(stallArt.naturalWidth){
    g.drawImage(stallArt,x-shopStand.width*k/2,y-shopStand.height*k,shopStand.width*k,shopStand.height*k);
  }
}
function fencePixel(x,y){const k=stageW/WORLD_W;return [stageX+x*k,stageY+y*k];}
function drawTrainingWallSection(left,right){
  const image=trainingWallArt;
  if(!image.naturalWidth)return;
  const {x,y,width,height}=trainingWallBounds;
  const k=stageW/WORLD_W,[px,py]=fencePixel(left,y),dw=(right-left)*k,dh=height*k;
  if(px+dw<0||px>w||py+dh<0||py>h)return;
  const start=(left-x)/width*image.naturalWidth,sw=(right-left)/width*image.naturalWidth;
  g.drawImage(image,start,0,sw,image.naturalHeight,px,py,dw,dh);
}
function drawMapArt(art,left,top,width,height){
  if(!art.naturalWidth)return;
  const k=stageW/WORLD_W,[x,y]=fencePixel(left,top);
  if(x+width*k<0||x>w||y+height*k<0||y>h)return;
  g.drawImage(art,x,y,width*k,height*k);
}
const gardenBreeze=(()=>{
  let seed=10745;const r=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const blades=[];
  for(let i=0;i<109;i++){
    const theta=r()*Math.PI*2,radius=.60+.32*Math.sqrt(r()),x=planter.x+(planter.rx-15)*Math.cos(theta)*radius,y=planter.y+(planter.ry-9)*Math.sin(theta)*radius;
    if(x>429&&x<572&&y>575&&y<644)continue;

    blades.push({x,y,h:4+r()*6.7,phase:r()*3,color:['#a1ad56','#778a40','#c2c566','#91a044'][i%4],flower:i%7<2});
  }
  return blades.sort((a,b)=>a.y-b.y);
})();
function drawMonumentBreeze(){
  if(!monumentPlanter.naturalWidth)return;
  const k=stageW/WORLD_W;
  const clock=gentleMotion()?0:sceneryTime;
  g.save();g.translate(stageX,stageY);g.scale(k,k);g.lineCap='round';
  for(const a of gardenBreeze){
    const sway=Math.sin(clock*1.5-a.x*.024+a.phase)*1.94+Math.sin(clock*.87-a.y*.03)*1.10;
    g.lineWidth=.78;g.strokeStyle=a.color;g.beginPath();
    for(const side of [-1,.16,1]){
      g.moveTo(a.x+side*.85,a.y);
      g.quadraticCurveTo(a.x+sway*.44+side*1.8,a.y-a.h*.56,a.x+sway+side*3,a.y-a.h*(side===.16?1:.73));
    }
    g.stroke();
    if(a.flower){
      const px=a.x+sway+.48,py=a.y-a.h;
      g.fillStyle=a.color==='#a1ad56'?'#d3a1c5':'#f3d78c';g.beginPath();g.arc(px,py,1.34,0,Math.PI*2);g.fill();
      g.fillStyle='#fff3bd';g.fillRect(px-.36,py-.42,.66,.62);
    }
  }
  g.restore();
}
function drawClosedGate(){
  const k=stageW/WORLD_W,[x,y]=fencePixel(202,127),[r]=fencePixel(290,127);
  if(y<0||y>h+35||r<0||x>w)return;
  g.save();g.lineCap='round';
  for(const m of [x,r]){
    ellipse(m+2*k,y+1*k,5*k,2*k,'#2b170a92');
    g.beginPath();g.strokeStyle='#422a1b';g.lineWidth=4.4*k;
    g.moveTo(m,y);g.lineTo(m,y-19*k);g.stroke();
    ellipse(m,y-19*k,3.2*k,2.2*k,'#d59e5b');
  }
  g.beginPath();g.moveTo(x+2*k,y-13*k);g.quadraticCurveTo((x+r)/2,y-3.5*k,r-2*k,y-13*k);
  g.strokeStyle='#3a2119';g.lineWidth=3.7*k;g.stroke();
  g.strokeStyle='#c9834e';g.lineWidth=1.8*k;g.stroke();
  g.restore();
}
function drawGroundContact(mapX,mapY,rx,ry,opacity){
  const [x,y]=fencePixel(mapX,mapY),k=stageW/WORLD_W;
  g.save();g.translate(x,y);g.scale(rx*k,ry*k);
  const shadow=g.createRadialGradient(0,0,0,0,0,1);
  shadow.addColorStop(0,'rgba(46,24,19,'+opacity+')');
  shadow.addColorStop(.56,'rgba(56,26,20,'+(opacity*.64)+')');
  shadow.addColorStop(1,'rgba(59,25,18,0)');
  g.fillStyle=shadow;g.fillRect(-1,-1,2,2);g.restore();
}
function drawSceneProp(prop){
  const img=propImages.get(prop.art);
  if(!img?.naturalWidth)return;
  const k=stageW/WORLD_W,[x,y]=fencePixel(prop.x,prop.y);
  const pw=prop.width*k,ph=prop.height*k;
  if(x+pw/2<0||x-pw/2>w||y<0||y-ph>h)return;
  const [l,top,r]=prop.base;
  if(!prop.bakedContact)drawGroundContact((l+r)/2,(prop.y+top)/2,(r-l)*.63,28,.15);
  g.save();g.translate(x,y);
  if(prop.flip)g.scale(-1,1);
  g.drawImage(img,-pw/2,-ph,pw,ph);
  g.restore();
}
function drawPlantedEdge(spec){
  const [side,mx,my,width,height]=spec,art=plantArt[side],k=stageW/WORLD_W;
  if(!art.naturalWidth)return;
  const [x,y]=fencePixel(mx,my);
  if(x+width*k/2<0||x-width*k/2>w||y<0||y-height*k>h)return;
  g.drawImage(art,x-width*k/2,y-height*k,width*k,height*k);
}
const patioForeground=[
  {y:artSort(shopStand.y),overlay:drawShopStand},
  ...sceneProps.map(prop=>({y:artSort(prop.y),overlay:()=>drawSceneProp(prop)})),
  ...plantedEdges.map(bed=>({y:artSort(bed[2]+1),overlay:()=>drawPlantedEdge(bed)}))
];
function artSort(y){return worldAt(0,y)[1];}
// Each slice is painted exactly once at its own depth. The open side
// remains navigable; the arena only collides along the visible stone run.
const trainingWallBounds={x:571,y:1004,width:380,height:143};
for(const slice of [[571,625,1086],[625,689,1115],[689,833,1126],[833,899,1111],[899,951,1088]]){
  const [left,right,depth]=slice;
  patioForeground.push({y:artSort(depth),overlay:()=>drawTrainingWallSection(left,right)});
}

// Redraw canopies over sprites whose feet are behind them, not in front.
const canopyMasks=[
  [[655,101],[720,52],[753,65],[798,86],[907,94],[914,127],[894,156],[853,157],[825,175],[785,156],[749,145],[704,134],[657,120]]
].map(points=>points.map(([x,y])=>[x*2/3,y*2/3]));
function drawCanopy(i){drawArtPatch(canopyMasks[i]);}
const patchBounds=new WeakMap();
function drawArtPatch(points){
  if(!plaza.naturalWidth)return;
  let box=patchBounds.get(points);
  if(!box){
    // All foreground cutouts use the same 640×360 reference as the cross.
    const xs=points.map(([x])=>x),ys=points.map(([,y])=>y);
    const left=Math.max(0,Math.floor(Math.min(...xs))-1), top=Math.max(0,Math.floor(Math.min(...ys))-1);
    box=[left,top,Math.min(640,Math.ceil(Math.max(...xs))+1)-left,Math.min(360,Math.ceil(Math.max(...ys))+1)-top];
    patchBounds.set(points,box);
  }
  const [x,y,bw,bh]=box, sx=plaza.naturalWidth/640,sy=plaza.naturalHeight/360,dx=stageW/640,dy=stageH/360;
  g.save();artClip(points);
  g.drawImage(plaza,x*sx,y*sy,bw*sx,bh*sy,stageX+x*dx,stageY+y*dy,bw*dx,bh*dy);
  g.restore();
}
const foreground=[
  {y:artSort(128),overlay:drawClosedGate},
  {y:artSort(213),overlay:()=>drawCanopy(0)},
  {y:artSort(planter.y+planter.ry),overlay:drawCross}
];
// Mask coordinates use the 640 × 360 artwork as reference.
const crossMask=[
  [319,25],[340,25],[341,35],[355,35],[356,51],[351,53],[351,75],
  [383,75],[388,70],[397,72],[401,77],[402,83],[408,86],[407,95],[402,99],[401,106],
  [385,107],[382,103],[374,104],[375,119],[378,142],[374,146],[371,153],[367,158],
  [356,167],[354,159],[354,151],[352,154],[351,168],[350,173],[350,188],[356,192],[361,193],[360,202],
  [333,204],[300,203],[299,198],[301,192],[308,191],[312,177],[312,166],[310,154],
  [306,148],[305,159],[303,168],[289,158],[286,153],[284,146],[277,143],
  [279,134],[283,119],[286,104],[275,105],[272,108],[261,107],[258,104],
  [257,99],[252,97],[252,85],[257,82],[258,74],[266,70],[274,71],[279,75],
  [309,75],[309,53],[304,49],[304,37],[309,35],[319,35]
];
const cloth=[
  [291,76],[304,77],[316,96],[329,105],[343,98],[352,83],[368,76],
  [374,104],[374,151],[369,160],[351,155],[349,169],[345,160],
  [346,124],[330,132],[310,122],[310,155],[301,167],[295,159],[287,164],[290,120]
];
function artClip(points){
  g.beginPath();
  for(const [index,[x,y]] of points.entries()){
    const left=stageX+x*stageW/640, top=stageY+y*stageH/360;
    if(index===0)g.moveTo(left,top);else g.lineTo(left,top);
  }
  g.closePath();g.clip();
}
const gentleMotion=()=>window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
function monumentPosition(x,y){
  const k=stageW/WORLD_W,{magnify:m}=monument;
  return [stageX+k*(monument.x+(x-320)*1.5*m), stageY+k*(monument.y+(y-244)*1.5*m)];
}
function monumentClip(points){
  g.beginPath();
  points.forEach(([x,y],i)=>{const [a,b]=monumentPosition(x,y);if(i)g.lineTo(a,b);else g.moveTo(a,b);});
  g.closePath();g.clip();
}
function ambientHalo(x,y,rx,ry,strength){
  const [a,b]=monumentPosition(x,y), k=stageW/WORLD_W;
  g.save();g.translate(a,b);g.scale(rx*k,ry*k);
  const light=g.createRadialGradient(0,0,0,0,0,1);
  light.addColorStop(0,'rgba(255,189,85,'+strength+')');
  light.addColorStop(.52,'rgba(255,169,58,'+(strength*.57)+')');
  light.addColorStop(1,'rgba(255,156,44,0)');
  g.fillStyle=light;g.fillRect(-1,-1,2,2);g.restore();
}
const birdRoutes=[
  {x:272,y:71,direction:1,offset:4.2,size:1},
  {x:387,y:72,direction:-1,offset:3,size:.88},
  {x:398,y:73,direction:-1,offset:1.5,size:.77}
];
function birdPose(b,clock){
  const u=(clock+b.offset)%26;
  if(u>=20)return null;
  const d=b.direction;
  if(u<4.8){
    const f=u/4.8;
    return [b.x-d*360*(1-f),b.y-72*(1-f)-Math.sin(f*Math.PI)*39+Math.sin(f*11)*5*(1-f),true,d];
  }
  if(u<13.8)return [b.x,b.y,false,d];
  const f=(u-13.8)/6.2;
  return [b.x+d*386*f,b.y-112*f-Math.sin(f*Math.PI)*49+Math.sin(f*13)*4,true,d];
}
function drawBird(b){
  const flight=!gentleMotion();
  const pose=birdPose(b,flight?sceneryTime:5);
  if(!pose)return;
  const [x,y,flying,d]=pose,[a,feet]=monumentPosition(x,y);
  const k=stageW/WORLD_W*b.size;if(a<-22||a>w+22||feet<-22||feet>h+22)return;
  const flap=flying?Math.sin(sceneryTime*21+b.offset*7):0;
  g.save();g.translate(a,feet-(flying?0:2*k));g.scale(d*k,k);
  if(!flying){
    ellipse(0,1,5,1.4,'#391e16a0');
    g.fillStyle='#c38343';g.fillRect(0,-3,1,4);g.fillRect(2,-3,1,4);
  }
  g.fillStyle='#684735';g.beginPath();g.moveTo(-12,-3);g.lineTo(-3,-8);g.lineTo(-4,-3);g.closePath();g.fill();
  ellipse(-1,-5,6.3,3.6,'#9d704c');ellipse(3,-5,3.4,3.1,'#edc389');
  if(flying){
    g.beginPath();g.moveTo(0,-5);g.quadraticCurveTo(-5,-10-flap*9,-15,-8-flap*10);
    g.quadraticCurveTo(-9,-1-flap*7,-2,-3);g.closePath();g.fillStyle='#af825c';g.fill();
  }else ellipse(-2,-6,4.1,1.8,'#765642');
  const nod=!flying&&Math.sin(sceneryTime*1.15+b.offset)>0.98?1.6:0;
  ellipse(4.5,-8+nod,3,3,'#b48962');ellipse(5.6,-8.6+nod,.7,.74,'#242020');
  g.fillStyle='#d89c54';g.beginPath();g.moveTo(7,-8+nod);g.lineTo(10,-7.1+nod);g.lineTo(7,-6.4+nod);g.closePath();g.fill();
  g.restore();
}
function drawCross(){
  if(!monumentArt.naturalWidth)return;
  // Only the upright and cloth are sorted as an object. The stone plinth and
  // the transition into the paving are part of the surrounding terrain.
  const sx=monumentArt.naturalWidth/640,sy=monumentArt.naturalHeight/360;
  const [x,y]=monumentPosition(238,21),[r,b]=monumentPosition(409,256);
  const quiet=gentleMotion(), clock=quiet?0:sceneryTime;
  const pulse=.13+.055*Math.sin(clock*1.22);
  drawMapArt(monumentPlanter,328,532,354,166);
  drawMonumentBreeze();
  ambientHalo(325,104,173,146,pulse);
  g.save();monumentClip(crossMask);
  g.drawImage(monumentArt,238*sx,21*sy,171*sx,235*sy,x,y,r-x,b-y);
  g.restore();
  g.save();monumentClip(cloth);
  for(let row=75;row<170;row+=3){
    const sway=Math.sin(clock*2.25-row*.075)*1.8*(row-75)/95;
    const [left,top]=monumentPosition(281+sway,row),[end,bottom]=monumentPosition(381+sway,row+3);
    g.drawImage(monumentArt,281*sx,row*sy,100*sx,3*sy,left,top,end-left,bottom-top+.4);
  }
  g.restore();
  ambientHalo(324,95,91,52,pulse*.40);
  for(const bird of birdRoutes)drawBird(bird);
}
const hp=document.querySelector('#health'), mana=document.querySelector('#mana');
const hpCount=document.querySelector('#health-count'), manaCount=document.querySelector('#mana-count');
const statHp=document.querySelector('#stat-hp'), statMana=document.querySelector('#stat-mana');
const statSpeed=document.querySelector('#stat-speed');
const stock=['#red-stock','#blue-stock'].map(id=>document.querySelector(id));
function syncText(node,value){if(node.textContent!==value)node.textContent=value;}
function meterText(value,max){return Math.ceil(value)+' / '+max;}
const waterline=[
  {bar:hp,level:document.querySelector('#health-liquid'),edge:document.querySelector('#health-surface'),up:true},
  {bar:mana,level:document.querySelector('#mana-liquid'),edge:document.querySelector('#mana-surface'),up:false},
];
function syncMeter(bar,label,value,max){
  if(bar.value!==value)bar.value=value;
  syncText(label,meterText(value,max));
  const vial=waterline[bar===hp?0:1];
  if(vial.last===value)return;
  vial.last=value;
  const fullness=clamp(value/max,0,1),height=111*fullness;
  const position=vial.up?130-height:19,edge=vial.up?position:19+height;
  vial.level.setAttribute('height',height.toFixed(2));
  vial.level.setAttribute('y',position.toFixed(2));
  vial.edge.setAttribute('y1',edge.toFixed(2));
  vial.edge.setAttribute('y2',edge.toFixed(2));
  vial.edge.setAttribute('opacity',fullness>0&&fullness<1?'.85':'0');
  bar.setAttribute('aria-valuetext',meterText(value,max));
}
function syncInventory(){
  stock.forEach((node,i)=>{
    const count=String(p.potions[i]);
    if(node.textContent!==count){
      syncText(node,count);
      itemSlots[i].setAttribute('aria-label',potionNames[i]+': '+count+' na bolsa');
      if(i===selectedItem)chooseItem(i);
    }
  });
  syncText(statHp,meterText(p.hp,120));
  syncText(statMana,meterText(p.mana,100));
  syncText(statSpeed,WALK_SPEED.toLocaleString('pt-BR')+' u/s');
}
function frameCamera(dt){
  const zoom=clamp(settings()?.zoom??1,.85,1.2);
  const targetScale=Math.max(w/MAP_WIDTH,h/(LOBBY_BOTTOM-NORTH_EDGE),Math.max(w/950,h/725)*zoom);
  const soft=settings()?.cameraMotion!==false;
  const blend=soft?1-Math.exp(-dt*13):1;
  cameraScale=cameraScale===null?targetScale:cameraScale+(targetScale-cameraScale)*blend;
  // Keep the viewport inside the painted map even during resize or zoom.
  const k=Math.max(w/MAP_WIDTH,h/(LOBBY_BOTTOM-NORTH_EDGE),cameraScale);
  const focus=artPoint(p),viewW=w/k,viewH=h/k;
  const compareEquipment=!inventory.hidden&&!bankOpen&&w>=1120&&h>=540;
  const aimX=clamp(focus.x-viewW*(compareEquipment ? .31 : .5),WORLD_LEFT,WORLD_RIGHT-viewW);
  const aimY=clamp(focus.y-viewH*.53,NORTH_EDGE,LOBBY_BOTTOM-viewH);
  cameraX=clamp(cameraX===null?aimX:cameraX+(aimX-cameraX)*blend,WORLD_LEFT,WORLD_RIGHT-viewW);
  cameraY=clamp(cameraY===null?aimY:cameraY+(aimY-cameraY)*blend,NORTH_EDGE,LOBBY_BOTTOM-viewH);
  stageW=WORLD_W*k;stageH=PLAZA_H*k;
  stageX=-cameraX*k;stageY=-cameraY*k;
  ox=stageX+stageW/2;oy=stageY+stageH*.54;scale=stageW/23.7;scaleX=scale;scaleY=scale*.64;
}
function frame(now){
  const dt=Math.min(.05,(now-last)/1000||0);last=now;sceneryTime=(sceneryTime+dt)%7800;
  const r=canvas.getBoundingClientRect(), dpr=Math.min(devicePixelRatio||1,2);
  w=r.width;h=r.height;
  if(!w||!h){requestAnimationFrame(frame);return;}
  if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);}
  g.setTransform(dpr,0,0,dpr,0,0);
  if(active&&!settingsOpen()&&npcDialog.hidden&&inventory.hidden)step(dt);
  else{p.walking=false;p.motion=0;p.vx=p.vy=0;if(!active)t+=dt;}
  tickNpcTimeline();
  frameCamera(dt);
  const talkHidden=!active||settingsOpen()||!npcDialog.hidden||!inventory.hidden||!nearbyNpc();
  if(talkButton.hidden!==talkHidden)talkButton.hidden=talkHidden;
  draw();window.dvHudMap?.update(artPoint(p));syncMeter(hp,hpCount,p.hp,120);syncMeter(mana,manaCount,p.mana,100);
  if(!inventory.hidden)syncInventory();
  for(const {slot,button,badge} of controls){
    const left=slot.i?Math.max(0,cool[slot.i]-t):0;
    button.dataset.cool=left>0||Boolean(slot.i&&p.mana<manaCosts[slot.i]);
    const text=slot.potion!==undefined?String(p.potions[slot.potion]):left>0?Math.ceil(left)+'s':'';
    if(badge.textContent!==text)badge.textContent=text;
  }
  requestAnimationFrame(frame);
}
reset();active=false;cover.hidden=false;requestAnimationFrame(frame);
