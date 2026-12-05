'use strict';
(() => {
  const view=document.querySelector('#lobby-minimap');
  if(!view)return;
  const ctx=view.getContext('2d');
  if(!ctx)return;
  const N=320,PAD=19,land=document.createElement('canvas');
  view.width=view.height=land.width=land.height=N;
  const picture=land.getContext('2d');
  const world={
    left:-240,right:1200,top:-90,bottom:1260
  };
  const sites=[
    {x:117,y:161,kind:'quest',label:'Quadro de Missões'},
    {x:791,y:172,kind:'bank',label:'Banco'},
    {x:759,y:846,kind:'arena',label:'Arena'},
    {x:-48,y:920,kind:'shop',label:'Loja de Poções'},
    {x:250,y:163,kind:'gate',label:'Portão'},
    {x:494,y:306,kind:'cross',label:'Monumento da praça'}
  ];
  const colors={quest:'#ebca71',bank:'#abddff',arena:'#f9a075',shop:'#ec9ad7',gate:'#f7e7b2',cross:'#faf0a4'};
  const shapes={
    quest:[[-4,-6],[4,-6],[4,6],[-4,6]], bank:[[-5,-4],[5,-4],[5,4],[-5,4]],
    arena:[[0,-6],[6,5],[-6,5]],shop:[[0,-6],[6,0],[0,6],[-6,0]],gate:[[-4,-5],[4,-5],[4,5],[-4,5]]
  };
  const tiles=[
    [0,-90,960,90,'plaza-extension-top.webp'],
    [-240,0,240,1260,'lobby-west-perimeter-v24.webp'],
    [960,0,240,1260,'lobby-east-perimeter-v24.webp'],
    [0,540,960,720,'lobby-south-perimeter-v24.webp'],
    [0,0,960,540,'plaza-bank-v29.webp'],
    [-240,0,1440,1260,'courtyard-paving-v28.webp'],
    [-240,0,1440,1260,'lobby-wall-joins-v29.webp'],
    [-240,0,1440,1260,'lobby-perimeter-greens-v30.webp'],
    [-240,925,1440,335,'lobby-south-wall-front-v30.webp'],
    [232,485,546,282,'monument-inlay-v28.webp'],
    [328,532,354,166,'monument-planter-v28.webp']
  ].map(value=>({
    rect:value.slice(0,4),source:value[4],image:new Image()
  }));
  let bounds={...world},rim=[],routes=[],landmarks=sites,lastHero=null,backDirty=true,lastXY=null;
  const factor=()=> (N-PAD*2)/Math.max(bounds.right-bounds.left,bounds.bottom-bounds.top);
  const getX=x=>N/2+(x-(bounds.left+bounds.right)/2)*factor();
  const getY=y=>N/2+(y-(bounds.top+bounds.bottom)/2)*factor();
  function patchCanvas(){
    if(!picture)return;
    picture.clearRect(0,0,N,N);
    const background=picture.createRadialGradient(160,160,60,160,160,178);
    background.addColorStop(0,'#574b2a');background.addColorStop(1,'#223221');
    picture.fillStyle=background;picture.fillRect(0,0,N,N);
    for(const {rect:[x,y,w,h],image} of tiles){
      if(image.naturalWidth)picture.drawImage(image,getX(x),getY(y),w*factor(),h*factor());
    }
    for(const route of routes){
      picture.beginPath();
      route.points.forEach(([x,y],i)=>i?picture.lineTo(getX(x),getY(y)):picture.moveTo(getX(x),getY(y)));
      picture.lineCap=picture.lineJoin='round';picture.lineWidth=Math.max(1,route.width*factor()*.68);
      picture.strokeStyle='#d0b087b9';picture.stroke();
    }
    if(rim.length>=2){
      const before=([y,x])=>[getX(x),getY(y)];
      const after=([y,_x,x])=>[getX(x),getY(y)];
      const outline=[...rim.map(before),...rim.slice().reverse().map(after)];
      picture.beginPath();outline.forEach(([x,y],i)=>i?picture.lineTo(x,y):picture.moveTo(x,y));
      picture.closePath();picture.strokeStyle='#473117af';picture.lineWidth=3;picture.stroke();
      picture.strokeStyle='#e0bb717f';picture.lineWidth=1;picture.stroke();
    }
    const vignette=picture.createRadialGradient(160,160,85,160,160,165);
    vignette.addColorStop(0,'#0a0c0500');vignette.addColorStop(1,'#0a0c058e');
    picture.fillStyle=vignette;picture.fillRect(0,0,N,N);
    for(const landmark of landmarks){
      if(!Number.isFinite(landmark.x)||!Number.isFinite(landmark.y))continue;
      const x=getX(landmark.x),y=getY(landmark.y),kind=landmark.kind;
      picture.save();picture.translate(x,y);picture.beginPath();
      if(kind==='cross'){
        picture.moveTo(-5,0);picture.lineTo(5,0);picture.moveTo(0,-6);picture.lineTo(0,6);
        picture.lineWidth=5;picture.strokeStyle='#24160e';picture.stroke();
        picture.lineWidth=2.5;picture.strokeStyle=colors.cross;picture.stroke();
      }else{
        (shapes[kind]||shapes.shop).forEach(([a,b],i)=>i?picture.lineTo(a,b):picture.moveTo(a,b));
        picture.closePath();picture.fillStyle=colors[kind]||'#f5d191';picture.fill();
        picture.strokeStyle='#2f2615';picture.lineWidth=2;picture.stroke();
      }
      picture.restore();
    }
    backDirty=false;
  }
  function redraw(){
    if(backDirty)patchCanvas();
    ctx.clearRect(0,0,N,N);
    if(picture)ctx.drawImage(land,0,0);
    if(!lastHero)return;
    const x=getX(lastHero.x),y=getY(lastHero.y);
    ctx.save();ctx.translate(x,y);
    if(Number.isFinite(lastHero.angle))ctx.rotate(lastHero.angle);
    const star=ctx.createLinearGradient(0,-12,0,11);
    star.addColorStop(0,'#fff8ac');star.addColorStop(.55,'#ffd065');star.addColorStop(1,'#ec8b21');
    ctx.beginPath();
    [[0,-12],[5,-3],[12,1],[5,4],[1,11],[-3,5],[-10,2],[-4,-3]].forEach(([a,b],i)=>i?ctx.lineTo(a,b):ctx.moveTo(a,b));
    ctx.closePath();ctx.strokeStyle='#4d2c19';ctx.lineWidth=3;ctx.stroke();ctx.fillStyle=star;ctx.fill();
    ctx.strokeStyle='#ffdc80';ctx.lineWidth=.8;ctx.stroke();ctx.restore();
  }
  window.dvHudMap={
    configure(options={}){
      const b=options.bounds;
      if(b&&[b.left,b.right,b.top,b.bottom].every(Number.isFinite)&&b.right>b.left&&b.bottom>b.top)bounds={...b};
      if(Array.isArray(options.edge))rim=options.edge.filter(p=>p?.length>=3&&p.slice(0,3).every(Number.isFinite));
      if(Array.isArray(options.routes))routes=options.routes;
      if(Array.isArray(options.landmarks))landmarks=options.landmarks;
      backDirty=true;lastXY=null;redraw();
    },
    update(hero){
      if(!hero||!Number.isFinite(hero.x)||!Number.isFinite(hero.y))return;
      const [x,y,a]=[Math.round(getX(hero.x)),Math.round(getY(hero.y)),hero.angle??0];
      if(!backDirty&&lastXY&&x===lastXY[0]&&y===lastXY[1]&&a===lastXY[2])return;
      lastHero=hero;lastXY=[x,y,a];redraw();
    }
  };
  for(const tile of tiles){
    tile.image.addEventListener('load',()=>{backDirty=true;redraw();},{once:true});
    tile.image.src=tile.source;
  }
  redraw();
})();
