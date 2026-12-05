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
  // Authored grip frame followed by the baked shoulder/elbow/wrist displacement.
  const armPhase=[
    [[0,1,0,-1,1],[0,2,-4,-2,6],[1,2,-6,-2,7],[1,1,-4,-1,5],[2,-1,0,1,-1],[2,-2,4,2,-6],[3,-2,6,2,-8],[3,-1,4,1,-5]],
    [[0,-1,-1,2,1],[0,-8,-8,10,4],[1,-10,-10,12,4],[1,-6,-6,7,2],[2,1,1,-2,-1],[2,8,7,-10,-5],[3,10,9,-13,-6],[3,6,6,-8,-3]],
    [[0,-2,-2,2,-2],[0,-11,-9,12,-2],[1,-13,-11,14,-1],[1,-8,-6,9,1],[2,2,2,-2,2],[2,12,7,-13,0],[3,15,9,-16,-1],[3,9,5,-10,-1]],
    [[0,-1,0,2,1],[0,-8,-3,9,6],[1,-10,-4,11,8],[1,-6,-3,6,5],[2,1,0,-2,-1],[2,8,2,-9,-7],[3,9,3,-10,-9],[3,6,2,-6,-6]],
    [[0,-1,0,1,1],[0,-2,-4,2,6],[1,-2,-6,2,7],[1,-1,-4,1,5],[2,1,0,-1,-1],[2,2,4,-2,-6],[3,2,5,-2,-8],[3,1,4,-1,-5]],
    [[0,1,-1,-2,0],[0,8,-7,-8,2],[1,10,-9,-10,3],[1,6,-5,-6,3],[2,-1,1,2,0],[2,-8,7,9,-3],[3,-10,8,11,-4],[3,-6,5,6,-3]],
    [[1,2,-5,-2,-1],[1,13,-16,-12,0],[1,16,-17,-14,1],[1,10,-8,-9,2],[2,-3,5,2,1],[2,-15,14,12,-2],[3,-19,14,15,-3],[3,-11,7,9,-2]],
    [[0,2,0,-1,1],[0,9,-3,-8,7],[1,12,-4,-10,9],[1,7,-3,-6,6],[2,-2,0,1,-1],[2,-9,2,7,-8],[3,-11,3,9,-10],[3,-7,3,6,-6]]
  ];
  const capCenter=[98,94,81,82,96,97,100,104];
  const capTop=[14,18,17,17,16,17,19,17];
  const capBias=[0,-6,-9,-4,0,4,9,6];
  const bodyOrder=['helmet','chest','pants','gloves','boots','necklace','ring','earrings','cape','sword','shield'];
  const bits=Object.fromEntries(bodyOrder.map((id,i)=>[id,1<<i]));
  const has=(mask,id)=>Boolean(mask&bits[id]);
  const size=192,H=208,pad=28,cacheLimit=96;
  const loaded=image=>image.complete&&image.naturalWidth>0;
  const names={helmet:'guardian-helm-layers-v42.webp',cape:'first-cape.webp',sword:'first-sword.webp',shield:'guardian-shield-layer-v42.webp'};
  const art=Object.fromEntries(Object.entries(names).map(([id,src])=>{const image=new Image();image.src='gear/'+src;return [id,image]}));
  const sheets=new WeakMap(), unhelmed=new WeakMap();
  const assetsReady=()=>Object.values(art).every(loaded);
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
      gauntlet:[[37,29,34],[191,181,178],1.08],
      boot:[[35,18,13],[211,144,93],.89]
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
  function traceLegs(d,tx,waist,row){
    const boots=new Uint8Array(size*H),knees=new Uint8Array(size*H);
    const spans=Array.from({length:H},()=>[]);
    const brown=i=>d[i+3]>80&&d[i]>34&&d[i]<166&&d[i]>d[i+2]*1.23&&d[i]>d[i+1]*1.13;
    for(let y=Math.round(waist);y<H;y++){
      let begin=-1;
      for(let x=3;x<=size-3;x++){
        if(x<size-3&&brown((y*size+x)*4)){
          if(begin<0)begin=x;
        }else if(begin>=0){
          if(x-begin>=5)spans[y].push([begin,x-1]);
          begin=-1;
        }
      }
    }
    for(let y=Math.round(waist);y<H;y++)for(const [a,b] of spans[y]){
      const x=(a+b)/2,rel=y-waist;
      if(Math.abs(x-tx)>51||rel<9&&Math.abs(x-tx)>30)continue;
      let bottom=y,endX=x,endW=b-a+1,near=x;
      for(let yy=y+1;yy<Math.min(H,y+52);yy++){
        let lower=null,gap=Infinity;
        for(const span of spans[yy]){
          const [l,r]=span,dist=Math.abs((l+r)*.5-near);
          if(near>=l-4&&near<=r+4&&dist<gap){lower=span;gap=dist;}
        }
        if(!lower){if(yy-bottom>3)break;continue;}
        const c=(lower[0]+lower[1])/2;
        if(Math.abs(c-near)>12)break;
        bottom=yy;near=c;if(yy>y+2){endW=lower[1]-lower[0]+1;endX=c;}
      }
      if(bottom<waist+23)continue;
      const fromSole=bottom-y,ankle=rel>18&&fromSole<26;
      for(let k=a;k<=b;k++){
        const i=y*size+k;
        if(!ankle&&rel<32){
          knees[i]=1;
          const side=[0,-1,-1,-.4,0,.4,1,1][row];
          const seam=Math.abs(k-x-side*(b-a)*.26);
          const yK=fromSole-(row===0||row===4?34:31);
          if(rel>=7&&row!==4&&Math.abs(yK)+.73*seam<6.5)knees[i]=Math.abs(yK)+.73*seam<4?3:2;
        }
        if(ankle){
          const toe=fromSole<9&&Math.abs(k-endX)<Math.max(8,endW*.7)&&(row===0||row===4||row<=3&&k<x+2||row>=5&&k>x-2);
          boots[i]=toe?3:fromSole>=19&&fromSole<=22?2:1;
        }
      }
    }
    return {boots,knees};
  }
  function handCenter(d,x,y){
    // Resolve the grip to the coloured fist in each authored frame. The
    // geometric estimate alone frequently lands on the cuff in rear views.
    let sx=0,sy=0,weight=0;
    for(let yy=Math.max(88,Math.round(y-19));yy<Math.min(177,y+19);yy++)
    for(let xx=Math.max(1,Math.round(x-21));xx<Math.min(size-1,x+21);xx++){
      const i=(yy*size+xx)*4,r=d[i],g=d[i+1],b=d[i+2];
      if(d[i+3]<145||r<112||r<g*1.12||r-b<32||g<b*1.13)continue;
      const dist=Math.hypot((xx-x)/1.15,yy-y);
      const w=Math.max(0,1-dist/20)**2;
      sx+=xx*w;sy+=yy*w;weight+=w;
    }
    return weight>3?[sx/weight,sy/weight]:[x,y];
  }
  function handItem(c,id,row,x,y,run,front,frame){
    if(!loaded(art[id]))return;
    c.save();c.translate(x,y);
    if(id==='sword'){
      // The hilt stays in the right fist, not at the sprite's centre.
      const swing=[.02,.20,.37,.27,0,-.27,-.37,-.20][row]+(run?.10*Math.sin(frame*Math.PI/4):0);
      c.rotate(swing);
      if(row<4)c.scale(-1,1);
      // Isolated item artwork has no baked gauntlet. Registration is
      // measured on the leather hilt, above the crossguard.
      const ratio=.34;
      c.drawImage(art.sword,-108*ratio,-44*ratio,172*ratio,200*ratio);
    }else{
      if(front&&[1,2,3,4].includes(row))c.scale(-1,1);
      c.rotate([-.10,-.17,-.12,-.14,.07,.12,.22,.12][row]);
      const width=[49,52,54,45,35,40,34,45][row];
      const height=[79,80,80,76,74,76,76,80][row];
      c.drawImage(art.shield,-width*.50,-height*(run?.57:.50),width,height);
    }
    c.restore();
  }
  function paintPlate(g,row,tx,ty,waist){
    const profile=row===2||row===6, back=row>=3&&row<=5;
    const off=[0,-6,-9,-5,0,5,9,6][row];
    const y0=ty-16,y1=Math.max(y0+23,Math.min(ty+15,waist-10));
    const w=profile?12:row===0||row===4?24:19;
    const x=tx+off;
    g.save();
    const plate=g.createLinearGradient(x-w,y0,x+w,y1);
    plate.addColorStop(0,'#424555');plate.addColorStop(.27,'#b1aead');
    plate.addColorStop(.47,'#e2ded4');plate.addColorStop(.66,'#83818a');plate.addColorStop(1,'#343745');
    g.beginPath();g.moveTo(x-w*.94,y0);
    g.quadraticCurveTo(x-w*.70,y0-4,x-w*.38,y0+2);
    g.quadraticCurveTo(x,y0+13,x+w*.48,y0+2);
    g.quadraticCurveTo(x+w*.79,y0-2,x+w,y0+4);
    g.quadraticCurveTo(x+w*1.05,y1-5,x+w*.72,y1+2);
    g.quadraticCurveTo(x+w*.30,y1+4,x,y1+6);
    g.quadraticCurveTo(x-w*.51,y1+5,x-w*.86,y1+2);
    g.quadraticCurveTo(x-w*.94,y1-2,x-w*.94,y0);
    g.closePath();g.fillStyle=plate;g.fill();
    g.strokeStyle='#493523';g.lineWidth=3.15;g.stroke();
    g.strokeStyle='#e0ab5b';g.lineWidth=1.5;g.stroke();
    if(!back)cross(g,x+off*.20,y0+(y1-y0)*.65,profile?3.2:4.8,'#f3cc79');
    else{g.strokeStyle='#585968';g.lineWidth=1.3;g.beginPath();g.moveTo(x,y0+10);g.lineTo(x,y1+4);g.stroke();}
    for(const k of [-.77,.77]){
      g.beginPath();g.arc(x+w*k,y0+6,1.65,0,2*Math.PI);
      g.fillStyle='#ecd29c';g.fill();
    }
    g.restore();
  }
  function removeGold(data,x,y,rx,ry){
    // Sub-pixel accessory items must disappear without affecting the
    // visible plate/body. Only amber threads inside this socket are touched.
    for(let yy=Math.max(1,Math.floor(y-ry));yy<Math.min(H-1,y+ry);yy++)
    for(let xx=Math.max(1,Math.floor(x-rx));xx<Math.min(size-1,x+rx);xx++){
      if(((xx-x)/rx)**2+((yy-y)/ry)**2>1)continue;
      const i=(yy*size+xx)*4,r=data[i],v=data[i+1],b=data[i+2];
      if(!data[i+3]||r<136||v<81||v<r*.53||b>v*.67||r<1.12*v)continue;
      const shade=.29*r+.57*v+.14*b;
      data[i]=shade*1.02;data[i+1]=shade*.91;data[i+2]=shade*.85;
    }
  }
  function drawArmorVariant(g,armor,cloth,armorRow,clothRow,frame,mask,x,y,w,h,running){
    let cells=unhelmed.get(armor);
    if(!cells){cells=new Map();unhelmed.set(armor,cells);}
    const k=mask*128+armorRow*16+frame,keepHelmet=has(mask,'helmet');
    if(!cells.has(k)){
      const dst=make(),d=dst.getContext('2d',{willReadFrequently:true});
      const src=make(),s=src.getContext('2d',{willReadFrequently:true});
      d.drawImage(armor,frame*size,armorRow*H,size,H,0,0,size,H);
      const base=d.getImageData(0,0,size,H),bp=base.data;
      const [ax,ay]=headAnchor(bp), back=clothRow>=3&&clothRow<=5,side=clothRow===2||clothRow===6;
      if(!has(mask,'necklace')&&!back)removeGold(bp,ax+(clothRow<3?-9:12),ay+92,side?8:15,13);
      if(!has(mask,'ring'))removeGold(bp,ax+(back?-44:42),ay+116,7,8);
      if(!has(mask,'earrings')&&!back)removeGold(bp,ax+(clothRow<3?16:-17),ay+51,5,9);
      if(!keepHelmet){
        s.drawImage(cloth,frame*size,clothRow*H,size,H,0,0,size,H);
        const hair=s.getImageData(0,0,size,H),hp=hair.data;
        const [hx,hy]=headAnchor(hp);
        if(!has(mask,'earrings')&&clothRow!==0&&!back)removeGold(hp,hx+(clothRow<3?17:-16),hy+52,8,11);
        const turn=[0,-5,-11,-7,0,7,11,5][clothRow];
        const headW=side?47:44,headH=back?68:79;
        const candidate=new Uint8Array(size*H),connected=new Uint8Array(size*H);
        const coords=[];
        for(let yy=hy;yy<Math.min(H,hy+headH);yy++)for(let xx=2;xx<size-2;xx++){
          const j=yy*size+xx,i=j*4,dep=yy-hy;
          const cx=hx+turn*dep/headH,r=hp[i],v=hp[i+1],b=hp[i+2];
          const width=headW*(dep>headH-16?.82:1);
          const warm=r>v*1.085&&r>b*1.24&&v>b*1.095;
          if(hp[i+3]<30||Math.abs(xx-cx)>width||(!warm&&dep>14))continue;
          candidate[j]=1;
          if(dep<14&&Math.abs(xx-hx)<19){coords.push(j);connected[j]=1;}
        }
        for(let k=0;k<coords.length;k++){
          const j=coords[k];
          for(const n of [j-1,j+1,j-size,j+size])if(candidate[n]&&!connected[n]){connected[n]=1;coords.push(n);}
        }
        // Keep eyes and highlights inside the hair/face silhouette. This is
        // one authored head, never the new hair pasted over a second face.
        for(let yy=0;yy<H;yy++){
          let left=size,right=-1;
          for(let xx=0;xx<size;xx++)if(connected[yy*size+xx]){left=Math.min(left,xx);right=Math.max(right,xx);}
          for(let xx=0;xx<size;xx++){
            const j=yy*size+xx,i=j*4;
            if(xx<left||xx>right)hp[i+3]=0;
            else if(yy>hy+headH-5)hp[i+3]*=(hy+headH-yy)/5;
          }
        }
        for(let yy=Math.max(0,ay-2);yy<Math.min(H,ay+headH+7);yy++)
        for(let xx=Math.max(0,Math.floor(ax-49));xx<Math.min(size,ax+50);xx++){
          const i=(yy*size+xx)*4,r=bp[i],v=bp[i+1],b=bp[i+2],dep=yy-ay;
          const dx=Math.abs(xx-(ax+turn*dep/headH));
          if(bp[i+3]<8||dx>(dep>53?33:36))continue;
          const grey=Math.abs(r-v)<29&&Math.abs(v-b)<29;
          const gold=r>v*1.09&&v>b*1.14&&v>70;
          const warm=r>v*1.075&&r>b*1.26&&v>b*1.15;
          if((grey&&dep<46)||(gold&&dep<(back?63:56))||(warm&&dep>26&&dep<headH+6)){
            bp[i+3]=0;
          }
        }
        d.putImageData(base,0,0);
        s.putImageData(hair,0,0);
        const sy=back?.92:side?.98:.94;
        d.drawImage(src,0,0,size,H,Math.round(ax-hx),Math.round(ay+2-hy*sy),size,H*sy);
      }else d.putImageData(base,0,0);
      cells.set(k,dst);
      if(cells.size>96)cells.delete(cells.keys().next().value);
    }
    const pose=cells.get(k);
    if(running)drawPaddedRun(g,pose,clothRow,frame,x,y,w,h);
    else g.drawImage(pose,x,y,w,h);
  }

  function renderCell(image,row,frame,run,mask,sourceRow){
    let variants=sheets.get(image);
    if(!variants){variants=new Map();sheets.set(image,variants);}
    const key=mask*128+row*16+frame;
    const ready=assetsReady();
    if(ready&&variants.has(key))return variants.get(key);
    const c=make();c.width+=2*pad;c.height+=2*pad;
    const g=c.getContext('2d');g.translate(pad,pad);
    const body=make(),b=body.getContext('2d',{willReadFrequently:true});
    b.drawImage(image,frame*size,sourceRow*H,size,H,0,0,size,H);
    const pixels=b.getImageData(0,0,size,H),d=pixels.data,[hx,hy]=headAnchor(d);
    const [tx,ty,waist]=anatomy(d,hx,hy);
    const [p,dxR,dyR,dxL,dyL]=run?armPhase[row][frame]:[-1,0,0,0,0];
    const grip=grips[row][p+1];
    const [rightX,rightY]=handCenter(d,grip[0]+dxR,grip[1]+dyR);
    const [leftX,leftY]=handCenter(d,grip[2]+dxL,grip[3]+dyL);
    const facingBack=row>=3&&row<=5;
    const upperChest=ty-18;
    // Separate fabric and boot masks follow the original pose, including
    // ankles lifted high in the two airborne frames. Neither changes alpha.
    const legs=(has(mask,'pants')||has(mask,'boots'))?traceLegs(d,tx,waist,row):null;
    const wearingCap=has(mask,'helmet')&&loaded(art.helmet);
    const targetX=hx+capBias[row];
    if(!has(mask,'earrings')&&!facingBack&&row!==0)removeGold(d,hx+(row<3?16:-17),hy+52,8,11);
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
      if(legs&&warm&&!navy&&!trim&&y>=waist-1&&r<166){
        const k=y*size+x;
        const knee=legs.knees[k],boot=legs.boots[k];
        if(has(mask,'pants')&&knee){
          shade(d,i,'mail');
          if(knee===2){d[i]+=55;d[i+1]+=36;d[i+2]+=15;}
          if(knee===3){d[i]+=75;d[i+1]+=69;d[i+2]+=59;}
        }
        if(has(mask,'boots')&&boot){
          if(boot===3)shade(d,i,'steel');
          else{
            const oldR=d[i],oldG=d[i+1];shade(d,i,'boot');
            if(boot===2){d[i]=Math.min(231,d[i]+48+oldR*.18);d[i+1]=Math.min(174,d[i+1]+18+oldG*.15);}
          }
        }
      }
      if(has(mask,'gloves')&&y>ty-27&&(!navy||warm)){
        const distance=(xx,yy)=>((x-xx)/18)**2+((y-yy+5)/18)**2;
        const r0=distance(rightX,rightY),l0=distance(leftX,leftY),isRight=r0<l0;
        const handY=isRight?rightY:leftY,handX=isRight?rightX:leftX;
        const delta=y-handY;
        // Leather wraps the whole hand; only the fitted cuff and the
        // knuckles catch metal highlights. Both follow their own arm.
        if(Math.min(r0,l0)<1&&warm&&r>65){
          if(delta>-12&&delta<-9){shade(d,i,'gauntlet');d[i]*=1.12;d[i+1]*=1.04;d[i+2]*=.88;}
          else if(delta<-10||delta>-5&&delta<1&&Math.abs(x-handX)<10)shade(d,i,'gauntlet');
          else shade(d,i,'leather');
        }
      }
    }
    b.putImageData(pixels,0,0);
    if(has(mask,'cape')&&loaded(art.cape)&&!facingBack){
      g.save();g.translate(tx,ty-22);g.rotate(([0,.20,.45,.22,0,-.22,-.45,-.20][row])*(run?1:.66));
      g.drawImage(art.cape,-45,0,91,98);g.restore();
    }
    if(has(mask,'sword')&&[2,3,4].includes(row))handItem(g,'sword',row,rightX,rightY,run,false,frame);
    if(has(mask,'shield')&&[5,6,7,4].includes(row))handItem(g,'shield',row,leftX,leftY,run,false,frame);
    if(has(mask,'chest')){
      b.save();b.globalCompositeOperation='source-atop';
      paintPlate(b,row,tx,ty,waist);b.restore();
    }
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
    if(has(mask,'necklace')&&!facingBack&&row!==2&&row!==6){
      g.strokeStyle='#cc9446';g.lineWidth=1.5;g.beginPath();g.moveTo(tx-15,ty-16);g.quadraticCurveTo(tx-6,ty+5,tx,ty+8);g.quadraticCurveTo(tx+8,ty+4,tx+14,ty-16);g.stroke();
      cross(g,tx,ty+9,4.6,'#ffd379');
    }
    if(has(mask,'earrings')&&!facingBack&&row!==0){
      const flip=row>4?1:-1;
      g.strokeStyle='#ffca66';g.lineWidth=1.45;g.beginPath();g.ellipse(targetX-17*flip,hy+52,2.2,3.1,0,0,2*Math.PI);g.stroke();
    }
    if(has(mask,'sword')&&![2,3,4].includes(row))handItem(g,'sword',row,rightX,rightY,run,true,frame);
    if(has(mask,'shield')&&![5,6,7,4].includes(row))handItem(g,'shield',row,leftX,leftY,run,true,frame);
    if(has(mask,'ring')&&(!has(mask,'shield')||![0,1,2].includes(row))){
      g.strokeStyle='#e3a94d';g.lineWidth=1.55;g.beginPath();g.ellipse(leftX+3,leftY+2,3,2.6,.3,0,2*Math.PI);g.stroke();
    }
    if(ready){variants.set(key,c);if(variants.size>cacheLimit)variants.delete(variants.keys().next().value);}
    return c;
  }
  // Small row-specific counter-lean for the side and diagonal run. Below
  // the belt every pixel stays in its authored spot, so contacts alternate
  // without sliding. Warp the assembled pose, not individual gear layers.
  const gaitLean=[0,12,17,11,0,-11,-17,-12];
  const runCache=new WeakMap();
  function uprightRun(source,row,frame){
    const lean=gaitLean[row];
    if(!lean&&row!==4)return source;
    let cells=runCache.get(source);
    if(!cells){cells=new Map();runCache.set(source,cells);}
    const key=row*8+frame;
    if(cells.has(key))return cells.get(key);
    const dst=document.createElement('canvas');
    dst.width=source.width;dst.height=source.height;
    const c=dst.getContext('2d');
    const padded=source.width!==size;
    const baseline=(padded?pad:0),center=source.width*.5;
    const phase=frame*Math.PI/4,swing=Math.sin(phase);
    const width=source.width,height=source.height;
    for(let y=0;y<height;y++){
      const bodyY=y-baseline;
      const u=limit((167-bodyY)/127,0,1);
      const amount=u*u*(3-2*u);
      const x=lean*amount*(.92+.08*Math.cos(phase*2));
      const tuck=(Math.abs(lean)?(.06+.045*Math.abs(swing)):row===4?.042*Math.abs(swing):0)*amount*limit((bodyY-45)/32,0,1);
      c.drawImage(source,0,y,width,1,center*tuck+x,y,width*(1-tuck),1);
    }
    cells.set(key,dst);
    return dst;
  }
  const paddedRun=new WeakMap(),rawRun=new WeakMap();
  function drawPaddedRun(g,pose,row,frame,x,y,w,h){
    if(!gaitLean[row]&&row!==4){g.drawImage(pose,x,y,w,h);return;}
    if(!paddedRun.has(pose)){
      const cell=make();cell.width+=2*pad;cell.height+=2*pad;
      cell.getContext('2d').drawImage(pose,pad,pad);
      paddedRun.set(pose,uprightRun(cell,row,frame));
    }
    const sx=w/size,sy=h/H;
    g.drawImage(paddedRun.get(pose),x-pad*sx,y-pad*sy,(size+2*pad)*sx,(H+2*pad)*sy);
  }
  function drawArmorRun(g,image,armorRow,clothRow,frame,x,y,w,h){
    let frames=rawRun.get(image);
    if(!frames){frames=new Map();rawRun.set(image,frames);}
    const key=armorRow*8+frame;
    if(!gaitLean[clothRow]&&clothRow!==4){
      g.drawImage(image,frame*size,armorRow*H,size,H,x,y,w,h);
      return;
    }
    if(!frames.has(key)){
      const cell=make();
      cell.getContext('2d').drawImage(image,frame*size,armorRow*H,size,H,0,0,size,H);
      frames.set(key,cell);
    }
    drawPaddedRun(g,frames.get(key),clothRow,frame,x,y,w,h);
  }
  window.dvWorldLoadout={assetsReady,drawArmorVariant,drawArmorRun,draw(g,image,row,frame,running,mask,sourceRow,dx,dy,width,height){
    const pose=renderCell(image,row,frame,running,mask,sourceRow);
    const c=running?uprightRun(pose,row,frame):pose;
    const sx=width/size,sy=height/H;
    g.drawImage(c,dx-pad*sx,dy-pad*sy,(size+2*pad)*sx,(H+2*pad)*sy);
  }};
})();
