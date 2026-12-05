'use strict';
(()=>{
  // Canvas cell coordinates in the approved cloth atlas. Each entry is the
  // sword-hand and shield-hand grip for idle and the four authored upper
  // poses. Run frames 2n and 2n+1 share that upper pose but not the legs.
  const grips=[
    [[43,144,149,144],[51,153,146,135],[47,126,132,141],[49,136,146,120],[58,151,145,125]],
    [[43,143,133,145],[45,129,116,160],[41,126,126,155],[43,122,91,146],[41,124,97,154]],
    [[66,145,96,151],[29,139,102,135],[29,136,99,134],[28,139,113,131],[31,132,130,124]],
    [[134,139,52,153],[150,121,47,112],[153,114,52,114],[148,116,57,120],[146,127,55,130]],
    [[147,145,44,146],[150,111,50,105],[146,110,51,110],[150,127,48,95],[146,118,51,112]],
    [[143,144,51,131],[151,136,47,123],[151,154,41,129],[149,144,48,119],[151,145,47,126]],
    [[101,147,127,140],[156,137,118,140],[156,136,119,142],[153,129,115,138],[135,116,61,101]],
    [[66,151,140,136],[43,142,158,111],[58,144,147,107],[91,140,148,112],[63,152,150,118]]
  ];
  const capCenter=[98,94,81,82,96,97,100,104];
  const capTop=[14,18,17,17,16,17,19,17];
  const capBias=[0,-6,-9,-4,0,4,9,6];
  const bodyOrder=['helmet','chest','pants','gloves','boots','necklace','ring','earrings','cape','sword','shield'];
  const bits=Object.fromEntries(bodyOrder.map((id,i)=>[id,1<<i]));
  const has=(mask,id)=>Boolean(mask&bits[id]);
  const size=192,H=208,pad=28,cacheLimit=112;
  const loaded=image=>image.complete&&image.naturalWidth>0;
  const names={helmet:'guardian-helm-layers-v42.webp',cape:'first-cape.webp',sword:'guardian-sword-v21.webp',shield:'guardian-shield-layer-v42.webp'};
  const art=Object.fromEntries(Object.entries(names).map(([id,src])=>{const image=new Image();image.src='gear/'+src;return [id,image]}));
  const sheets=new WeakMap();
  const make=()=>{const c=document.createElement('canvas');c.width=size;c.height=H;return c;};
  const limit=(n,a,b)=>Math.min(b,Math.max(a,n));
  const cross=(c,x,y,s,color)=>{
    c.strokeStyle='#4e3120';c.lineWidth=s*.42;c.beginPath();c.moveTo(x,y-s*.65);c.lineTo(x,y+s);c.moveTo(x-s*.62,y);c.lineTo(x+s*.62,y);c.stroke();
    c.strokeStyle=color;c.lineWidth=s*.25;c.stroke();
  };
  function shade(d,i,kind){
    const r=d[i],g=d[i+1],b=d[i+2];
    const l=(.25*r+.54*g+.21*b)/255;
    const map={
      steel:[[20,23,31],[242,240,230],.71],
      mail:[[24,28,44],[147,149,168],.84],
      leather:[[25,13,11],[157,110,78],1.0],
      gauntlet:[[37,29,34],[191,181,178],1.08]
    }[kind];
    const k=Math.pow(l,map[2]);
    for(let j=0;j<3;j++)d[i+j]=map[0][j]+(map[1][j]-map[0][j])*k;
  }
  function headAnchor(d){
    let highest=H, x=0,n=0;
    for(let y=0;y<88;y++){
      let count=0;
      for(let k=16;k<176;k++)if(d[(y*size+k)*4+3]>135)count++;
      if(count>9){highest=y;break;}
    }
    if(highest===H)return [96,25];
    for(let y=highest+4;y<Math.min(88,highest+19);y++){
      for(let k=16;k<176;k++)if(d[(y*size+k)*4+3]>132){x+=k;n++;}
    }
    return [n?x/n:96,highest];
  }
  function anatomy(d,headX,headY){
    let nx=0,ny=0,n=0,low=0;
    for(let y=65;y<203;y++)for(let x=10;x<182;x++){
      const i=(y*size+x)*4,r=d[i],g=d[i+1],b=d[i+2];
      if(d[i+3]>115&&b>r*1.23&&b>g*1.14&&b-r>10){
        if(y>headY+45&&y<headY+119){nx+=x;ny+=y;n++;low=Math.max(low,y);}
      }
    }
    return n?[nx/n,ny/n,limit(low-2,129,169)]:[headX,headY+77,158];
  }
  function handItem(c,id,row,x,y,run,front){
    if(!loaded(art[id]))return;
    c.save();c.translate(x,y);
    if(id==='sword'){
      // The hilt stays in the right fist, not at the sprite's centre.
      const swing=[.31,.57,.53,-.09,.22,-.43,-.54,-.05][row]+(run?[.27,.14,-.18,-.12,.16,.30,-.13,-.29][row]:.31);
      c.rotate(swing);
      if(row<=3)c.scale(-1,1);
      c.drawImage(art.sword,-10,-10,43,56);
    }else{
      if(front&&[1,2,3,4].includes(row))c.scale(-1,1);
      c.rotate([-.10,-.17,-.12,-.14,.07,.12,.22,.12][row]);
      const width=[41,43,46,38,30,33,25,34][row];
      c.drawImage(art.shield,-width*.48,-33,width,65);
    }
    c.restore();
  }
  function renderCell(image,row,frame,run,mask,sourceRow){
    let variants=sheets.get(image);
    if(!variants){variants=new Map();sheets.set(image,variants);}
    const key=mask*128+row*16+frame;
    const ready=Object.values(art).every(loaded);
    if(ready&&variants.has(key))return variants.get(key);
    const c=make();c.width+=2*pad;c.height+=2*pad;
    const g=c.getContext('2d');g.translate(pad,pad);
    const body=make(),b=body.getContext('2d',{willReadFrequently:true});
    b.drawImage(image,frame*size,sourceRow*H,size,H,0,0,size,H);
    const pixels=b.getImageData(0,0,size,H),d=pixels.data,[hx,hy]=headAnchor(d);
    const [tx,ty,waist]=anatomy(d,hx,hy);
    const recovered=grips[row][!run?0:row===6&&frame<2?2:1+(frame>>1)];
    const [rightX,rightY,leftX,leftY]=recovered;
    const facingBack=row>=3&&row<=5;
    const upperChest=ty-18;
    const wearingCap=has(mask,'helmet')&&loaded(art.helmet);
    const targetX=hx+capBias[row];
    for(let y=0;y<H;y++)for(let x=0;x<size;x++){
      const i=(y*size+x)*4,r=d[i],v=d[i+1],blue=d[i+2];
      if(d[i+3]<8)continue;
      const warm=r>v*1.13&&r>blue*1.26;
      const navy=blue>r*1.17&&blue>v*1.12&&blue-r>10;
      const trim=warm&&v>blue*1.33&&r>120&&v>69;
      if(wearingCap&&warm&&y<hy+(facingBack?39:row===0?23:32)&&y>hy-1){
        // Trim the crown of the hair, but never paint over eyes, cheek,
        // beard, or the hair that extends behind the neck.
        const side=Math.abs(x-targetX),low=hy+19+.30*side;
        if(y<low||facingBack&&side>24&&y<hy+35){
          d[i+3]=Math.round(d[i+3]*limit((y-low+5)/5,0,1));
          if(!d[i+3])continue;
        }
      }
      if(has(mask,'chest')&&navy&&y>=upperChest-19&&y<=waist+5){
        shade(d,i,'steel');
        // Keep the authored padded-fabric shadows; add the soft metallic
        // highlight in the direction the plate actually faces.
        const center=1-Math.min(1,Math.abs(x-(tx-7))/47);
        const hot=Math.max(0,1-Math.abs(y-(ty-10))/54)*center*18;
        d[i]=Math.min(255,d[i]+hot);d[i+1]=Math.min(255,d[i+1]+hot);d[i+2]=Math.min(255,d[i+2]+hot);
      }
      if(has(mask,'chest')&&y>hy+39&&y<ty-5&&!navy&&r>128&&r<242&&v>102&&v<224&&blue>58&&r-blue>15&&r-blue<89&&(Math.abs(x-tx)>21||row===2||row===6)){
        shade(d,i,'steel');
      }
      if(has(mask,'pants')&&y>waist-2&&y<waist+23&&!navy&&!trim&&r<157&&warm)shade(d,i,'mail');
      if(has(mask,'boots')&&y>waist+12&&warm&&r<187){
        const k=limit((y-waist-14)/33,0,1);
        if(k>.38&&r>46&&v>23&&y>waist+24)shade(d,i,'steel');
      }
      if(has(mask,'gloves')&&y>ty-22&&warm){
        const r0=((x-rightX)/17)**2+((y-rightY+5)/17)**2;
        const l0=((x-leftX)/17)**2+((y-leftY+5)/17)**2;
        if(Math.min(r0,l0)<1){
          shade(d,i,y<Math.min(rightY,leftY)+3?'gauntlet':'leather');
        }
      }
    }
    b.putImageData(pixels,0,0);
    if(has(mask,'cape')&&loaded(art.cape)&&!facingBack){
      g.save();g.translate(tx,ty-22);g.rotate(([0,.20,.45,.22,0,-.22,-.45,-.20][row])*(run?1:.66));
      g.drawImage(art.cape,-45,0,91,98);g.restore();
    }
    if(has(mask,'sword')&&[2,3,4].includes(row))handItem(g,'sword',row,rightX,rightY,run,false);
    if(has(mask,'shield')&&[5,6,7,4].includes(row))handItem(g,'shield',row,leftX,leftY,run,false);
    g.drawImage(body,0,0);
    if(has(mask,'cape')&&loaded(art.cape)&&facingBack){
      g.save();g.translate(tx,ty-24);g.rotate(row===3?.11:row===5?-.11:0);
      // Back view is the same blue and gold texture turned from the
      // shoulders, with the visible fur/torso above the collar retained.
      g.beginPath();g.moveTo(-24,4);g.quadraticCurveTo(0,16,24,4);g.lineTo(48,90);g.lineTo(-48,90);g.closePath();g.clip();
      g.drawImage(art.cape,-45,0,90,91);g.restore();
    }
    if(wearingCap){
      const wScale=facingBack?1.12:1.04;
      g.drawImage(art.helmet,row*size,0,size,80,targetX-capCenter[row]*wScale,hy-capTop[row]-4,size*wScale,80);
    }
    if(has(mask,'chest')&&!facingBack){
      const a=row===2?-12:row===6?12:row===1?-9:row===7?9:0;
      cross(g,tx+a,ty+1,4.4,'#e1a74d');
    }
    if(has(mask,'necklace')&&!facingBack&&row!==2&&row!==6){
      g.strokeStyle='#cc9446';g.lineWidth=1.5;g.beginPath();g.moveTo(tx-15,ty-16);g.quadraticCurveTo(tx-6,ty+5,tx,ty+8);g.quadraticCurveTo(tx+8,ty+4,tx+14,ty-16);g.stroke();
      cross(g,tx,ty+9,4.6,'#ffd379');
    }
    if(has(mask,'earrings')&&!facingBack&&row!==0){
      const flip=row>4?1:-1;
      g.strokeStyle='#ffca66';g.lineWidth=1.45;g.beginPath();g.ellipse(targetX-17*flip,hy+52,2.2,3.1,0,0,2*Math.PI);g.stroke();
    }
    if(has(mask,'sword')&&![2,3,4].includes(row))handItem(g,'sword',row,rightX,rightY,run,true);
    if(has(mask,'shield')&&![5,6,7,4].includes(row))handItem(g,'shield',row,leftX,leftY,run,true);
    if(has(mask,'ring')&&(!has(mask,'shield')||![0,1,2].includes(row))){
      g.strokeStyle='#e3a94d';g.lineWidth=1.55;g.beginPath();g.ellipse(leftX+3,leftY+2,3,2.6,.3,0,2*Math.PI);g.stroke();
    }
    if(ready){variants.set(key,c);if(variants.size>cacheLimit)variants.delete(variants.keys().next().value);}
    return c;
  }
  window.dvWorldLoadout={draw(g,image,row,frame,running,mask,sourceRow,dx,dy,width,height){
    const c=renderCell(image,row,frame,running,mask,sourceRow);
    const sx=width/size,sy=height/H;
    g.drawImage(c,dx-pad*sx,dy-pad*sy,(size+2*pad)*sx,(H+2*pad)*sy);
  }};
})();
