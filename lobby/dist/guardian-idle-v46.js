'use strict';
(()=>{
  const W=192,H=208,PAD=24;
  const TAU=2*Math.PI;
  const rows=new WeakMap();
  // Original full-armor atlas: front, SE, E, NE, back, NW, W, SW.
  // Each blade contour starts below its guard; its pivot stays at the fist.
  const blades=[
    [38,149, -1, [[32,146],[52,153],[46,173],[38,186],[27,198],[24,190],[25,176]]],
    [56,151, 1, [[48,153],[65,151],[80,169],[87,183],[88,203],[74,198],[57,173]]],
    [84,152, 1, [[81,150],[94,151],[107,159],[124,175],[138,190],[138,204],[121,200],[97,176],[82,163]]],
    [124,151, 1, [[123,147],[137,155],[149,164],[161,176],[166,187],[153,187],[131,170],[120,161]]],
    [160,153, 1, [[155,152],[169,151],[175,166],[178,185],[174,195],[166,186],[158,172]]],
    null, // The right hand and sword are hidden behind the cloak in NW.
    [39,137, -1, [[35,133],[47,145],[30,157],[17,166],[2,172],[2,161],[13,149]]],
    [42,139, -1, [[36,137],[47,140],[47,150],[36,170],[26,181],[18,184],[17,178],[27,152]]]
  ];
  const footRestoration=[
    null,[53,88,171,200],[63,112,169,198],[93,124,174,187],null,null,null,null
  ];
  // [fixed seam, free edge, pinned Y, hem Y, floor-side pin].
  const wind=[
    [37,5,90,149,176],[48,8,89,144,170],[54,9,91,155,180],[78,6,89,170,194],
    [84,26,100,174,195],[68,166,88,163,190],[122,172,93,162,183],[145,183,84,142,159]
  ];
  const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
  const layer=()=>{const c=document.createElement('canvas');c.width=W+PAD*2;c.height=H+PAD*2;return c;};
  const png=(canvas,ctx)=>ctx.getImageData(0,0,canvas.width,canvas.height);
  function getLayers(image,row){
    let cache=rows.get(image);
    if(!cache)rows.set(image,cache=[]);
    if(cache[row])return cache[row];
    const raw=layer(),r=raw.getContext('2d',{willReadFrequently:true});
    r.drawImage(image,0,row*H,W,H,PAD,PAD,W,H);
    const spec=blades[row];
    if(!spec)return cache[row]={raw};
    const [px,py,sign,outline]=spec;
    const mask=layer(),m=mask.getContext('2d',{willReadFrequently:true});
    m.beginPath();for(const [x,y] of outline)m.lineTo(x+PAD,y+PAD);m.closePath();
    m.lineJoin='round';m.lineWidth=11;m.fill();m.stroke();
    const covered=png(mask,m).data;
    const body=layer(),c=body.getContext('2d',{willReadFrequently:true});
    c.drawImage(raw,0,0);
    const base=png(body,c),original=new Uint8ClampedArray(base.data);
    const isolated=layer(),ind=isolated.getContext('2d'),edges=ind.createImageData(body.width,body.height).data;
    const stride=body.width*4,foot=footRestoration[row];
    const isMetal=i=>{
      const R=original[i],G=original[i+1],B=original[i+2];
      return covered[i+3]>0&&original[i+3]>0&&R-B<43&&B-R<17&&Math.abs(G-B)<30;
    };
    const moving=new Uint8Array(body.width*body.height);
    for(let y=PAD;y<H+PAD;y++)for(let x=PAD;x<W+PAD;x++){
      const i=y*stride+x*4;
      if(covered[i+3]<10||original[i+3]<4)continue;
      const dx=x-PAD-px,dy=y-PAD-py;
      // Near the wrist, preserve the leather grip and gold crossguard.
      // Beyond it even the dark beveled rim belongs to the moving blade.
      if(isMetal(i)||Math.hypot(dx,dy)>19)moving[i/4]=covered[i+3];
    }
    for(let y=PAD;y<H+PAD;y++)for(let x=PAD;x<W+PAD;x++){
      const i=y*stride+x*4,opacity=moving[i/4];
      if(!opacity)continue;
      const a=opacity/255;
      if(isMetal(i)){
        for(let k=0;k<3;k++)edges[i+k]=original[i+k];
        edges[i+3]=original[i+3]*a;
      }
      const bx=x-PAD,by=y-PAD;
      const aboveBoot=foot&&bx>=foot[0]&&bx<=foot[1]&&by>=foot[2]&&by<=foot[3];
      let fillPixel=-1;
      if(aboveBoot){
        for(let d=1;d<=18&&fillPixel<0;d++)for(const [ux,uy] of [[-1,0],[1,0],[-1,1],[1,1],[0,1]]){
          const j=i+d*(ux*4+uy*stride);
          if(original[j+3]>185&&!moving[j/4]&&original[j]>original[j+2]+30&&original[j+1]>original[j+2]+6){fillPixel=j;break;}
        }
      }
      if(fillPixel>=0){
        for(let k=0;k<3;k++)base.data[i+k]=original[i+k]*(1-a)+original[fillPixel+k]*a*.9;
        base.data[i+3]=Math.max(base.data[i+3],220*a);
      }else base.data[i+3]=original[i+3]*(1-a);
    }
    ind.putImageData(new ImageData(edges,body.width,body.height),0,0);c.putImageData(base,0,0);
    return cache[row]={raw,body,isolated,px:px+PAD,py:py+PAD,sign};
  }
  function cape(out,source,row,time){
    const [seam,edge,top,hem,bottom]=wind[row];
    out.drawImage(source,0,0);
    const rear=row===4;
    const left=rear?22:Math.min(seam,edge)-8,right=rear?143:Math.max(seam,edge)+8;
    // A pinned hem warp. Moving narrow vertical strips, with the neckline
    // and soles fixed, avoids translating the armor, shield, or stance.
    const wave=time*TAU/3300,topY=top+PAD,bottomY=bottom+PAD;
    for(let x=left;x<right;x+=2){
      const width=Math.min(2,right-x),cx=x+PAD,leftPin=smooth((x-left)/8),rightPin=smooth((right-x)/8);
      const blend=rear?leftPin*rightPin:Math.min(1,Math.abs(x-seam)/Math.abs(edge-seam))*leftPin*rightPin;
      const side=rear?blend:(edge<seam?x<seam:x>seam)?blend:0;
      const lift=side*(4.3*Math.sin(wave-x*.047)+1.35*Math.sin(wave*2+x*.013));
      if(Math.abs(lift)<.13)continue;
      out.clearRect(cx,topY,width,bottomY-topY);
      const center=hem+PAD;
      out.drawImage(source,cx,topY,width,center-topY,cx,topY,width,center-topY+lift);
      out.drawImage(source,cx,center,width,bottomY-center,cx,center+lift,width,bottomY-center-lift);
    }
  }
  function gesture(age){
    if(age<5200)return 0;
    const t=(age-5200)%14400;
    if(t<510)return .62*smooth(t/510);
    if(t<790)return .62-.80*smooth((t-510)/280);
    if(t<1360)return -.18*(1-smooth((t-790)/570));
    return 0;
  }
  let work;
  window.dvGuardianIdle={
    paint(g,image,row,x,y,w,h,age){
      const rig=getLayers(image,row),turn=rig.isolated?gesture(age):0;
      const canvas=work??=layer(),out=canvas.getContext('2d');
      out.clearRect(0,0,canvas.width,canvas.height);
      cape(out,Math.abs(turn)<.01?rig.raw:rig.body,row,age);
      if(Math.abs(turn)>=.01){
        out.save();out.translate(rig.px,rig.py);out.rotate(-rig.sign*turn);
        out.drawImage(rig.isolated,-rig.px,-rig.py);out.restore();
      }
      const sx=w/W,sy=h/H;
      g.drawImage(canvas,x-PAD*sx,y-PAD*sy,canvas.width*sx,canvas.height*sy);
    }
  };
})();
