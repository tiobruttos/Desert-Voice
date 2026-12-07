'use strict';
(()=>{
  const ids=Object.freeze(['helmet','chest','pants','gloves','boots','necklace','ring','earrings','cape','sword','shield']);
  const original=new Image();
  const cache=new Map(), MAX=22;
  const W=1287,H=1222, CROWN=26, SOLE=1158;
  const SW=644,SH=611, F=SW/W;
  const full=(1<<ids.length)-1;
  const maskOf=eq=>typeof eq==='function'?ids.reduce((n,id,i)=>n|(eq(id)?1<<i:0),0):full;
  const contains=(mask,id)=>Boolean(mask&(1<<ids.indexOf(id)));
  // Tiny jewelry does not change which complete world sprite set to use.
  // The doll still paints each jewelry slot individually.
  const worldKit=full&~((1<<ids.indexOf('necklace'))|(1<<ids.indexOf('ring'))|(1<<ids.indexOf('earrings')));
  const path=d=>new Path2D(d);
  function cut(c,p){
    const stencil=actualCanvas(),a=stencil.getContext('2d',{willReadFrequently:true});
    a.scale(F,F);a.fill(p);
    const src=c.getImageData(0,0,SW,SH),dst=src.data,m=a.getImageData(0,0,SW,SH).data;
    for(let i=3;i<dst.length;i+=4)dst[i]=Math.round(dst[i]*(255-m[i])/255);
    c.save();c.resetTransform();c.putImageData(src,0,0);c.restore();
  }
  function fill(c,p,f){c.fillStyle=f;c.fill(p);}
  function line(c,d,col,width){
    c.strokeStyle=col;c.lineJoin='round';c.lineCap='round';c.lineWidth=width;c.stroke(path(d));
  }
  function grad(c,x,y,x2,y2,colors){
    const g=c.createLinearGradient(x,y,x2,y2);colors.forEach(([p,col])=>g.addColorStop(p,col));return g;
  }
  const parts={
    sword:'M113 1180L109 1108L133 1051L190 957L252 854L275 808L240 797L239 753L264 739L296 749L320 765L346 780L378 794L413 806L440 822L456 848L438 877L405 876L383 855L361 896L334 942L302 989L274 1036L245 1088L223 1118Z',
    shield:'M858 478L1017 435L1054 447L1128 481L1141 508L1147 631L1140 723L1121 817L1106 897L1072 954L1048 960L1006 927L963 879L925 809L904 756L889 706L874 641L861 576Z',
    cape:'M0 0H1287V1220H0Z M535 57L857 49L851 307L909 339L960 367L983 462L934 530L912 606L911 733L901 780L886 827L886 918L915 946L939 990L977 1052L974 1136L747 1151L720 1077L721 1000L699 925L697 844L688 789L664 836L645 919L614 945L625 986L615 1077L583 1146L431 1164L402 1120L414 1050L432 966L460 913L450 867L464 818L490 762L470 750L436 766L334 794L290 774L293 704L301 662L316 605L331 563L347 506L363 464L387 407L426 366L486 342L530 334Z',
    helmet:'M508 0H835V166L798 169L777 174L767 173L764 217L752 247L730 235L717 185L702 171L672 166L627 172L591 186L561 196L546 226L556 256L526 273L501 258Z',
    chest:'M358 451Q369 390 424 379L506 380L556 404L603 399L637 416L706 445L766 448L826 429L856 398L911 368L968 382L1004 468L960 516L900 533L903 602L893 659L845 664L823 704L843 734L873 734L881 771L838 788L787 826L759 843L713 824L684 810L681 758L647 813L541 790L487 763L519 717L525 674L533 605L520 566L493 546L464 523L414 506L369 498Z',
    pants:'M466 747L643 777L699 818L716 781L862 768L897 834L904 897L876 934L748 957L718 919L708 876L683 904L651 943L607 964L472 919L454 865Z',
    gloves:'M291 570L356 555L413 577L452 616L442 660L430 682L452 710L432 770L394 793L338 773L314 758L292 730L291 688L310 653L292 645Z M845 646L879 635L919 683L934 729L912 763L888 770L841 744L821 710L823 673Z',
    boots:'M443 897L500 909L568 930L638 921L646 970L621 1001L620 1066L605 1111L583 1145L430 1166L399 1138L403 1081L422 1028L417 974Z M718 912L761 922L854 916L887 904L897 953L884 996L894 1025L931 1049L952 1091L951 1127L911 1147L752 1148L722 1118L715 1047L723 997Z',
    necklace:'M611 407Q695 455 748 506Q785 469 817 432L822 441Q787 485 755 513L755 533L776 534L776 550L756 550L757 578L741 593L734 579L733 550L719 551L719 535L735 532L741 511Q686 462 603 422Z',
    ring:'M868 699L881 694L903 707L908 730L896 743L876 729Z',
    earrings:'M570 271L581 273L585 284L581 298L570 297L565 290Z'
  };
  const outlines={};
  function part(id){return outlines[id]||(outlines[id]=path(parts[id]));}
  function actualCanvas(){const c=document.createElement('canvas');c.width=SW;c.height=SH;return c;}
  function colorPatch(g,p,kind){
    const bitmap=g.getImageData(0,0,SW,SH),d=bitmap.data, stencil=actualCanvas(),a=stencil.getContext('2d',{willReadFrequently:true});
    a.scale(F,F);a.fill(p);
    const s=a.getImageData(0,0,SW,SH).data;
    const tint={
      chest:[[35,41,50],[108,115,127]],pants:[[51,35,26],[123,95,69]],
      gloves:[[67,37,28],[206,141,107]],boots:[[41,33,30],[110,86,69]],
      necklace:[[64,60,63],[169,169,169]],ring:[[55,29,25],[120,76,53]],
      earrings:[[97,44,31],[219,144,103]]
    }[kind];
    for(let i=0;i<d.length;i+=4){
      if(d[i+3]===0||s[i+3]===0)continue;
      const r=d[i],gg=d[i+1],b=d[i+2], gold=r>gg*1.16&&gg>b*1.3;
      // These small accessories are removed by matching adjoining materials,
      // not by cutting a transparent hole through the hand or face.
      if(['necklace','ring','earrings'].includes(kind)&&!gold&&kind!=='necklace')continue;
      const lum=(r*.213+gg*.715+b*.072)/255, low=tint[0],hi=tint[1],k=s[i+3]/255;
      for(let c=0;c<3;c++)d[i+c]+=((low[c]+(hi[c]-low[c])*Math.pow(lum,.83))-d[i+c])*k;
    }
    g.save();g.resetTransform();g.putImageData(bitmap,0,0);g.restore();
  }
  function hair(g){
    const hair=grad(g,577,53,727,241,[[0,'#ac5a2b'],[.45,'#723715'],[1,'#482611']]);
    const head=path('M528 239 Q518 162 557 135 L539 137 L565 111 L549 102 Q587 67 637 61 Q681 32 740 62 L721 70 Q778 67 802 100 L780 102 Q812 130 816 172 L799 194 L780 164 L750 147 Q734 160 701 154 Q674 159 653 166 Q618 164 591 184 L563 201 L552 238Z');
    g.save();g.globalCompositeOperation='destination-over';
    fill(g,head,hair);g.restore();
    line(g,'M559 153Q591 103 643 96 M593 133Q651 75 708 81 M662 130Q730 80 765 106','#97502b',4);
  }
  function shoulderAndHand(g,mask){
    g.save();g.globalCompositeOperation='destination-over';
    const padded=contains(mask,'chest');
    const arm=grad(g,834,414,987,717,padded?[[0,'#aaa6a2'],[.38,'#575b64'],[1,'#353845']]:[[0,'#697386'],[.4,'#444d61'],[1,'#2a3040']]);
    const shape=path('M858 390Q925 381 968 429Q974 495 948 540L963 593Q965 641 925 687L877 696L853 661L880 607L867 563L839 496Z');
    fill(g,shape,arm);
    line(g,'M946 453Q955 494 930 541L950 595Q947 645 925 658','#42414b',12);
    if(padded)line(g,'M854 459Q890 493 950 457','#cc9c46',8);
    g.restore();
  }
  function relaxedHand(g,mask){
    const glove=contains(mask,'gloves');
    const skin=grad(g,300,728,405,798,glove?[[0,'#a17a5d'],[1,'#503127']]:[[0,'#dca282'],[1,'#925a46']]);
    g.save();g.globalCompositeOperation='destination-over';
    fill(g,path('M315 728Q365 714 404 745L410 770Q403 794 379 794L349 788L317 775Q295 752 315 728Z'),skin);
    g.restore();
  }
  function capeBehind(g,p,mask){
    if(!contains(mask,'cape'))return;
    g.save();g.clip(p);g.globalCompositeOperation='destination-over';
    const cloth=grad(g,210,560,879,972,[[0,'#1c3976'],[.42,'#101b42'],[.81,'#1a326c'],[1,'#101833']]);
    fill(g,path('M167 726L330 487L479 314L876 381L1037 616L1083 858L961 925Q765 1003 524 959Q465 971 394 948L284 933L157 891L87 816Z'),cloth);
    g.restore();
  }
  function renderBase(mask){
    if(mask===full)return original;
    if(cache.has(mask))return cache.get(mask);
    const canvas=actualCanvas(),g=canvas.getContext('2d',{willReadFrequently:true});
    g.scale(F,F);g.drawImage(original,0,0,W,H);
    if(!contains(mask,'cape')){
      // The extra subpath protects the armor/body. Weapon silhouettes are
      // protected too while removing the cloak pixels around those pieces.
      const cp=part('cape');
      const stencil=actualCanvas(),m=stencil.getContext('2d',{willReadFrequently:true});
      m.scale(F,F);m.fill(cp,'evenodd');
      const bits=m.getImageData(0,0,SW,SH).data,src=g.getImageData(0,0,SW,SH),p=src.data;
      const protect=actualCanvas().getContext('2d',{willReadFrequently:true});
      protect.scale(F,F);protect.fill(part('sword'));protect.fill(part('shield'));
      const guard=protect.getImageData(0,0,SW,SH).data;
      for(let i=0;i<p.length;i+=4){if(!bits[i+3]||!p[i+3]||guard[i+3]>128)continue;
        const r=p[i],gg=p[i+1],b=p[i+2],blue=b>r*1.28&&b>gg*1.16;
        const y=Math.floor(i/(4*SW))/F;
        const x=(i/4%SW)/F;
        const trim=y>790&&y<980&&(x<438||x>619&&x<736||x>893)&&r>gg*1.12&&gg>b*1.6;
        if(blue||trim)p[i+3]=0;
      }
      g.save();g.resetTransform();g.putImageData(src,0,0);g.restore();
    }
    if(!contains(mask,'sword')){cut(g,part('sword'));relaxedHand(g,mask);capeBehind(g,part('sword'),mask);}
    if(!contains(mask,'shield')){cut(g,part('shield'));shoulderAndHand(g,mask);capeBehind(g,part('shield'),mask);}
    if(!contains(mask,'helmet')){
      cut(g,part('helmet'));hair(g);
      // Restore part of the nose bridge that was covered by metal.
      const tint=grad(g,729,189,771,245,[[0,'#e18c53'],[.6,'#e8a677'],[1,'#ac592f']]);
      fill(g,path('M725 183L751 171L770 179L766 218L752 244L741 241L730 220Z'),tint);
    }
    for(const id of ['chest','pants','gloves','boots','necklace','ring','earrings'])if(!contains(mask,id))colorPatch(g,part(id),id);
    if(!contains(mask,'chest')){
      line(g,'M465 489Q498 532 529 584 M549 520Q617 563 684 533 M557 731Q656 770 744 735','#8d8990',4);
      line(g,'M551 570Q527 622 555 667','#484b58',5);
    }
    cache.set(mask,canvas);if(cache.size>MAX)cache.delete(cache.keys().next().value);
    return canvas;
  }
  function poseOf(image){
    const match=/walk(?:-left)?(\d)/.exec(String(image?.src||''));
    if(!match)return -1;
    return +match[1];
  }
  const sourceReady=()=>original.complete&&original.naturalWidth===W;
  function upright(g,b,x,y,w,h){g.drawImage(b,x,y,w,h);}
  function walking(g,b,x,y,w,h,pose,facing){
    const iw=b.naturalWidth||b.width,ih=b.naturalHeight||b.height;
    const kx=w/iw,ky=h/ih, knee=Math.round(ih*.658);
    g.drawImage(b,0,0,iw,knee+1,x,y,w,(knee+1)*ky);
    const amp=[-1,.48,1,-.48][pose]||0,d=facing==='left'?-1:1;
    // Keep the long blade on the far left and the shield on the far right
    // rigid. Only regions that contain the boots/knees get a step shear.
    const legs=[Math.round(iw*.325),Math.round(iw*.53),Math.round(iw*.745)];
    const band=ih-knee;
    g.drawImage(b,0,knee,legs[0],band,x,y+knee*ky,legs[0]*kx,band*ky);
    g.drawImage(b,legs[2],knee,iw-legs[2],band,x+legs[2]*kx,y+knee*ky,(iw-legs[2])*kx,band*ky);
    for(let j=0;j<8;j++){
      const a=Math.floor(knee+(ih-knee)*j/8), btm=Math.floor(knee+(ih-knee)*(j+1)/8);
      const weight=(j/7)**1.35;
      for(let i=0;i<2;i++){
        const sx=legs[i],bw=legs[i+1]-sx;
        const dx=amp*(i===0?1:-1)*w*.042*weight*d;
        const dy=-Math.max(0,amp*(i===0?1:-1))*h*.027*weight;
        g.drawImage(b,sx,a,bw,btm-a,x+sx*kx+dx,y+a*ky+dy,bw*kx,(btm-a)*ky+.4);
      }
    }
  }
  // Angle order under an overhead camera: SE, S, SW, W, NW, N, NE, E.
  // A WeakMap keeps each actor's turn state independent of inventory renders.
  const TAU=Math.PI*2, STEP=Math.PI/4, turns=new WeakMap();
  const angleDelta=(to,from)=>((to-from+Math.PI+TAU)%TAU)-Math.PI;
  const directions=[
    [null,1,0], [null,1.03,-.04], ['cross',.91,.024], ['profile',.9,-.018],
    ['back',.88,-.072],['back',1,0],['back',.88,.072],['profileR',.9,.018]
  ];
  const extra={};
  for(const name of ['profile','profileR','back','cross','sword','shield']){
    const img=new Image();extra[name]=img;img.src='gear/guardian-'+name+'-v21.webp';
  }
  function extraReady(name){const b=extra[name];return !!(b?.complete&&b.naturalWidth);}
  const sword=(g,x,y,w,h,signed)=>{
    if(!extraReady('sword'))return;
    const a=extra.sword;
    g.save();
    g.translate(x,y);g.scale(signed,1);
    g.drawImage(a,-w*.27,-h*.125,w,h);
    g.restore();
  };
  const shield=(g,x,y,w,h)=>{
    if(extraReady('shield'))g.drawImage(extra.shield,x-w*.5,y-h*.38,w,h);
  };
  // All poses attach the two items to named anatomical hands. Opposite sides
  // use different z-order and attach points; we do not mirror equipped art.
  const attach={
    cross:{swordX:.33,swordY:.60,swordW:.25,swordH:.365,swordDir:-1,swordBehind:true,shieldX:.69,shieldY:.605,shieldW:.22,shieldH:.42,shieldBehind:false},
    profile:{swordX:.39,swordY:.61,swordW:.24,swordH:.34,swordDir:-1,swordBehind:true,shieldX:.55,shieldY:.62,shieldW:.15,shieldH:.40,shieldBehind:false},
    profileR:{swordX:.438,swordY:.63,swordW:.25,swordH:.34,swordDir:1,swordBehind:false,shieldX:.66,shieldY:.54,shieldW:.14,shieldH:.35,shieldBehind:false},
    back:{swordX:.783,swordY:.625,swordW:.199,swordH:.28,swordDir:1,swordBehind:false,shieldX:.23,shieldY:.59,shieldW:.16,shieldH:.36,shieldBehind:true}
  };
  // Direction sheets have garment surfaces but no permanently baked weapons.
  // Keeping this separate from renderBase() preserves the exact approved inventory artwork.
  const rendered=new Map();
  const armorMasks={
    profile:{
      helmet:'M540 20Q695 20 738 151L681 279L563 262L540 207L490 210Z',
      chest:'M481 369L665 352L784 409L786 510L698 560L680 723L621 792L523 784L480 673Z',
      pants:'M474 742L702 746L728 901L619 942L553 933L492 854Z',
      gloves:'M599 569L751 557L745 759L686 833L612 818L590 730Z',
      boots:'M464 874L733 884L749 1135L578 1185L457 1128Z',
      necklace:'M483 380L529 460L517 587L476 581Z',ring:'M625 739L706 760L688 816L619 814Z',earrings:'M613 254L644 270L651 320L605 335Z'},
    back:{
      helmet:'M469 12L852 12L838 293L494 294Z',
      chest:'M429 332L842 322L908 539L869 746L473 739L404 605Z',
      pants:'M455 752L854 752L894 1012L749 1091L579 1091L424 1012Z',
      gloves:'M305 564L461 548L463 823L356 830L302 775Z M847 548L999 555L1056 776L930 815L864 747Z',
      boots:'M371 969L912 964L927 1190L373 1190Z',
      necklace:'M432 322L816 320L821 348L432 362Z',
      ring:'M941 724L1004 718L1021 763L930 772Z',earrings:'M499 282L554 282L550 321L503 322Z'}
  };
  function removeDirectionalCape(g,name){
    const exposed=name==='back';
    const img=g.getImageData(0,0,SW,SH),d=img.data;
    for(let i=0;i<d.length;i+=4){
      if(!d[i+3])continue;
      const r=d[i],v=d[i+1],b=d[i+2],y=Math.floor(i/(4*SW));
      if(y<152||y>523)continue;
      const px=(i/4%SW)/SW,profileX=name==='profileR'?1-px:px;
      // The original colour-only removal left the side cloak's hem visibly
      // hovering below the wearer. This outer curve is cloth, not armour.
      const profileHem=(name==='profile'||name==='profileR')&&
        y/SH>.699&&y/SH<.824&&profileX>.583;
      const backTrim=exposed&&y/SH>.729&&y/SH<.818&&
        ((r>v*1.07&&v>b*1.29)||((px<.36||px>.64)&&b>v*1.025));
      if(profileHem||backTrim||b>r*1.28&&b>v*1.16)d[i+3]=0;
    }
    g.save();g.resetTransform();g.putImageData(img,0,0);g.restore();
    if(exposed){
      g.save();g.globalCompositeOperation='destination-over';
      const body=path('M497 343Q552 306 638 335Q729 312 809 352L847 488L823 613L808 690L837 794L821 920L751 960L702 949L663 853L611 943L530 960L458 914L474 795L502 681L477 611L459 480Z');
      g.save();g.clip(body);
      line(g,'M484 536Q647 601 820 523 M479 576Q647 642 821 565 M498 665Q657 729 811 662 M672 357L658 708','#ad8650',13);
      line(g,'M503 391Q654 451 810 386 M467 502Q648 561 837 479 M473 728Q639 780 827 722 M456 819Q625 870 843 802','#37323a',15);
      line(g,'M480 715Q643 769 820 708','#835b33',23);
      g.restore();
      fill(g,body,grad(g,430,400,860,840,[[0,'#514a44'],[.24,'#898681'],[.51,'#51535a'],[.70,'#303542'],[1,'#242539']]));
      g.restore();
    }
  }
  function directionalBase(name,mask){
    if(!extraReady(name))return null;
    const bitmap=extra[name],items=mask|(1<<ids.indexOf('sword'))|(1<<ids.indexOf('shield'));
    if(items===full)return bitmap;
    if(name==='cross'&&(!contains(mask,'chest')||!contains(mask,'cape')||!contains(mask,'helmet')||!contains(mask,'gloves')||!contains(mask,'boots')||!contains(mask,'pants')||!contains(mask,'necklace')||!contains(mask,'ring')||!contains(mask,'earrings'))){
      const key=name+':'+items;if(rendered.has(key))return rendered.get(key);
      const turned=actualCanvas(),g=turned.getContext('2d');g.translate(SW,0);g.scale(-1,1);
      g.drawImage(renderBase(mask&~((1<<ids.indexOf('sword'))|(1<<ids.indexOf('shield')))),0,0,SW,SH);
      rendered.set(key,turned);if(rendered.size>24)rendered.delete(rendered.keys().next().value);return turned;
    }
    const key=name+':'+items;if(rendered.has(key))return rendered.get(key);
    const cv=actualCanvas(),g=cv.getContext('2d',{willReadFrequently:true});g.scale(F,F);
    g.drawImage(bitmap,0,0,W,H);
    if(!contains(mask,'cape'))removeDirectionalCape(g,name);
    const source=name==='back'?armorMasks.back:armorMasks.profile;
    for(const id of ['helmet','chest','pants','gloves','boots','necklace','ring','earrings']){
      if(contains(mask,id))continue;
      let p=path(source[id]);
      if(name==='profile'){
        const mirrored=new Path2D();mirrored.addPath(p,new DOMMatrix([-1,0,0,1,W,0]));p=mirrored;
      }
      if(id==='helmet'){
        const pixels=g.getImageData(0,0,SW,SH),d=pixels.data;
        const m=actualCanvas().getContext('2d',{willReadFrequently:true});m.scale(F,F);m.fill(p);
        const sm=m.getImageData(0,0,SW,SH).data;
        for(let i=0;i<d.length;i+=4){
          if(!d[i+3]||!sm[i+3])continue;const r=d[i],v=d[i+1],b=d[i+2];
          if(r>v*1.11&&b<r*.59)continue;
          const l=Math.max(0,Math.min(1,(r*.2+v*.7+b*.1)/255));
          d[i]=46+98*l;d[i+1]=20+46*l;d[i+2]=11+21*l;
        }
        g.save();g.resetTransform();g.putImageData(pixels,0,0);g.restore();
      }else colorPatch(g,p,id);
    }
    rendered.set(key,cv);if(rendered.size>24)rendered.delete(rendered.keys().next().value);
    return cv;
  }
  const bound=(v,a,b)=>Math.max(a,Math.min(b,v));
  const nudge=(from,to,dt,ms)=>from+(to-from)*(1-Math.exp(-dt/ms));
  const withoutWeapons=mask=>mask&~((1<<ids.indexOf('sword'))|(1<<ids.indexOf('shield')));
  const profiles=[
    {center:.516,split:.546,rightX:.269,rightY:.659,leftX:.714,leftY:.565,capeX:.42},
    {center:.516,split:.546,rightX:.269,rightY:.659,leftX:.714,leftY:.565,capeX:.42},
    {center:.484,split:.453,rightX:.326,rightY:.60,leftX:.689,leftY:.60,capeX:.58},
    {center:.492,split:.504,rightX:.391,rightY:.61,leftX:.55,leftY:.62,capeX:.64},
    {center:.508,split:.513,rightX:.783,rightY:.624,leftX:.23,leftY:.59,capeX:.51},
    {center:.508,split:.513,rightX:.783,rightY:.624,leftX:.23,leftY:.59,capeX:.51},
    {center:.508,split:.513,rightX:.783,rightY:.624,leftX:.23,leftY:.59,capeX:.51},
    {center:.508,split:.494,rightX:.438,rightY:.63,leftX:.66,leftY:.54,capeX:.36}
  ];
  const rigCache=new WeakMap();
  let frontGear;
  const shard=(source,p)=>{
    const a=actualCanvas(),g=a.getContext('2d');g.scale(F,F);g.clip(p);g.drawImage(source,0,0,W,H);return a;
  };
  const repairedProfiles=new WeakMap();
  function isProfile(type){return type==='profile'||type==='profileR';}
  function profileCoordinates(g,type){
    g.scale(SW,SH);
    if(type==='profileR'){g.translate(1,0);g.scale(-1,1);}
  }
  function repairProfileBody(source,type,mask){
    if(!isProfile(type))return source;
    if(repairedProfiles.has(source))return repairedProfiles.get(source);
    const c=actualCanvas(),g=c.getContext('2d'),pieces=actualCanvas(),q=pieces.getContext('2d');
    profileCoordinates(q,type);
    // These panels are normally hidden by the planted forearm and the hem.
    // They have their own layer so neither arm nor cloth owns their alpha.
    const thigh=path('M.371 .600Q.412 .585 .465 .605Q.515 .610 .572 .635Q.594 .660 .575 .710Q.563 .755 .537 .795Q.502 .820 .459 .807Q.432 .791 .422 .762Q.405 .736 .381 .707Q.356 .662 .371 .600Z');
    const padded=contains(mask,'pants');
    const slate=padded?[[0,'#464453'],[.34,'#51576a'],[.64,'#303443'],[1,'#211f2d']]:[[0,'#5c5451'],[.34,'#665e5c'],[.64,'#41404a'],[1,'#292631']];
    fill(q,thigh,grad(q,.371,.624,.570,.766,slate));
    q.save();q.clip(thigh);
    for(let i=0;i<4;i++){
      const x=.413+i*.038;
      line(q,'M'+[x,.597]+'Q'+[x-.009,.654]+' '+[x+.011,.697]+'T'+[x+.033,.802],padded?'#262634':'#393641',.009);
      line(q,'M'+[x+.007,.603]+'Q'+[x-.002,.658]+' '+[x+.018,.703]+'T'+[x+.036,.790],padded?'#545468':'#605a5a',.004);
    }
    line(q,'M.361 .706Q.447 .754 .556 .739',padded?'#292a3a':'#48414a',.008);
    q.restore();
    const shank=path('M.458 .767Q.505 .776 .544 .777Q.568 .806 .560 .851L.546 .882Q.508 .900 .463 .871Q.450 .846 .448 .817Z');
    const boot=contains(mask,'boots');
    fill(q,shank,grad(q,.456,.772,.558,.879,boot?[[0,'#8b5735'],[.44,'#593723'],[1,'#352019']]:[[0,'#65574c'],[.4,'#4d4037'],[1,'#30292a']]));
    q.save();q.clip(shank);
    line(q,'M.454 .800Q.502 .815 .557 .804 M.451 .831Q.502 .848 .555 .829 M.451 .858Q.501 .874 .555 .852',boot?'#8c5737':'#665447',.007);
    line(q,'M.468 .813Q.509 .835 .556 .816 M.462 .847Q.503 .862 .556 .839','#3a2824',.006);
    q.restore();
    const waist=path('M.374 .545Q.426 .515 .493 .543L.535 .579L.531 .653Q.487 .675 .441 .651Q.394 .650 .367 .624Z');
    fill(q,waist,grad(q,.382,.544,.533,.647,contains(mask,'chest')?[[0,'#726661'],[.39,'#5b5859'],[.55,'#553b29'],[.76,'#625757'],[1,'#40353b']]:[[0,'#68636a'],[.46,'#524d54'],[1,'#3b3643']]));
    line(q,'M.379 .597Q.450 .621 .529 .603',contains(mask,'chest')?'#947447':'#746b6e',.006);
    g.drawImage(pieces,0,0);g.drawImage(source,0,0,SW,SH);
    repairedProfiles.set(source,c);return c;
  }
  function continueProfileCape(k,type){
    k.save();profileCoordinates(k,type);k.globalCompositeOperation='destination-over';
    // Continue the inward fold underneath the animated hand and upper leg.
    // The sampled outer blue and gold contours stay in front of this pass.
    const drape=path('M.549 .273Q.614 .285 .638 .354Q.669 .458 .698 .543Q.728 .627 .787 .720Q.770 .745 .735 .760Q.733 .792 .676 .802Q.638 .812 .597 .797Q.548 .785 .509 .758Q.521 .736 .499 .713Q.474 .680 .475 .642Q.474 .604 .496 .566Q.520 .493 .520 .413Q.504 .343 .549 .273Z');
    k.save();k.clip(drape);
    line(k,'M.495 .752Q.535 .770 .575 .787Q.634 .815 .678 .793Q.749 .790 .790 .727','#bc862a',.025);
    line(k,'M.505 .747Q.550 .778 .603 .788Q.666 .805 .707 .784Q.745 .778 .779 .727','#e4ae44',.011);
    fill(k,drape,grad(k,.466,.576,.783,.661,[[0,'#18264c'],[.24,'#172e66'],[.40,'#254687'],[.58,'#192d63'],[.73,'#28509f'],[1,'#0e2257']]));
    // Folds go down the cape rather than following the cut line in the atlas.
    k.globalCompositeOperation='source-atop';
    line(k,'M.547 .366Q.527 .491 .535 .594Q.548 .689 .584 .759','#203973',.015);
    line(k,'M.578 .367Q.562 .532 .585 .622Q.606 .701 .631 .775','#294e95',.009);
    k.restore();k.restore();
  }
  function continueFrontCape(k,type){
    k.save();k.scale(SW,SH);
    if(type==='front'){k.translate(1,0);k.scale(-1,1);}
    k.globalCompositeOperation='destination-over';
    // Underlay for the authored leading and trailing folds. The source
    // diagonal had an arm/weapon-shaped hole all the way through the cloth.
    const panel=path('M.369 .312Q.386 .279 .466 .285Q.511 .281 .544 .270Q.597 .265 .659 .310Q.703 .354 .731 .424Q.769 .521 .836 .598Q.868 .651 .916 .692Q.892 .716 .847 .739Q.809 .765 .759 .758L.698 .748Q.611 .787 .535 .778Q.445 .804 .360 .773Q.285 .784 .231 .746Q.260 .703 .282 .643L.310 .549Q.334 .420 .369 .312Z');
    k.save();k.clip(panel);
    line(k,'M.232 .744Q.297 .781 .355 .768Q.425 .797 .535 .775Q.616 .780 .698 .745Q.807 .789 .916 .688','#b47c28',.019);
    line(k,'M.232 .739Q.303 .774 .355 .765Q.444 .792 .537 .770Q.629 .772 .697 .738Q.802 .785 .918 .681','#db9e3b',.010);
    fill(k,panel,grad(k,.315,.570,.901,.622,[[0,'#172d61'],[.26,'#0f204e'],[.57,'#182954'],[.78,'#264886'],[1,'#173569']]));
    k.restore();k.restore();
  }
  function tidyFringe(g,top,bottom,limit){
    const frame=g.getImageData(0,0,SW,SH),d=frame.data;
    const seen=new Uint8Array(SW*SH),queue=new Int32Array(SW*SH);
    for(let i=top*SW;i<bottom*SW;i++){
      if(seen[i]||d[i*4+3]<38)continue;
      let n=1,j=0,edge=false;queue[0]=i;seen[i]=1;
      while(j<n){
        const at=queue[j++],x=at%SW,y=(at-x)/SW;
        if(y===top||y===bottom-1){edge=true;}
        const nodes=[at-1,at+1,at-SW,at+SW];
        for(let r=0;r<4;r++){
          const b=nodes[r];
          if((r===0&&x===0)||(r===1&&x===SW-1)||b<top*SW||b>=bottom*SW||seen[b]||d[4*b+3]<38)continue;
          seen[b]=1;queue[n++]=b;
        }
      }
      if(!edge&&n<limit)for(let k=0;k<n;k++)d[queue[k]*4+3]=0;
    }
    g.putImageData(frame,0,0);
  }
  const bareBodyCache=new WeakMap();
  function restoreCrossArm(source,mask){
    const ca=actualCanvas(),g=ca.getContext('2d');g.scale(SW,SH);
    const sleeve=path('M.289 .350Q.320 .334 .347 .349Q.369 .374 .365 .418Q.348 .459 .326 .481L.319 .525Q.317 .566 .308 .608Q.282 .623 .256 .598Q.251 .561 .271 .521L.273 .466Q.269 .404 .289 .350Z');
    const metal=contains(mask,'chest')?[[0,'#696064'],[.38,'#55545a'],[.73,'#403a40'],[1,'#603a26']]:[[0,'#5e5864'],[.4,'#555162'],[1,'#503327']];
    fill(g,sleeve,grad(g,.297,.373,.313,.601,metal));
    g.save();g.clip(sleeve);
    line(g,'M.279 .415Q.310 .442 .351 .413 M.273 .458Q.308 .473 .334 .453','#8f754c',.011);
    line(g,'M.270 .533Q.291 .551 .321 .533 M.264 .569Q.287 .582 .316 .564','#77605a',.008);
    g.restore();
    g.resetTransform();g.drawImage(source,0,0,SW,SH);return ca;
  }
  function dressBody(source,type,mask){
    if(type==='cross')return restoreCrossArm(source,mask);
    return repairProfileBody(source,type,mask);
  }
  function artRig(source,cape,type,mask){
    if(!cape){
      if(bareBodyCache.has(source))return bareBodyCache.get(source);
      const cv=actualCanvas(),clean=cv.getContext('2d',{willReadFrequently:true});
      clean.drawImage(source,0,0,SW,SH);tidyFringe(clean,200,522,68);
      const bare={body:dressBody(cv,type,mask)};bareBodyCache.set(source,bare);return bare;
    }
    if(rigCache.has(source))return rigCache.get(source);
    const body=actualCanvas(),capeOnly=actualCanvas();
    const c=body.getContext('2d',{willReadFrequently:true}),k=capeOnly.getContext('2d');
    c.drawImage(source,0,0,SW,SH);
    const rgba=c.getImageData(0,0,SW,SH),d=rgba.data,cloth=k.createImageData(SW,SH),out=cloth.data;
    const isCloth=new Uint8Array(SW*SH);
    for(let row=143;row<512;row++)for(let col=10;col<SW-10;col++){
      const px=row*SW+col,j=px*4,r=d[j],g=d[j+1],b=d[j+2];
      if(d[j+3]&&b>r*1.27&&b>g*1.17&&b-r>14)isCloth[px]=1;
    }
    for(let row=143;row<523;row++)for(let col=10;col<SW-10;col++){
      const px=row*SW+col,j=px*4;
      if(!d[j+3])continue;
      let yes=isCloth[px];
      if(!yes){
        const r=d[j],v=d[j+1],b=d[j+2];
        const gold=r>v*1.09&&v>b*1.43, fringe=b>r*1.05&&b>v*1.08;
        if((gold||fringe)&&(row>360||col<190||col>454)){
          const a=Math.max(2,row-11),z=Math.min(521,row+10);
          for(let h=a;h<=z&&!yes;h+=2)for(let n=-6;n<=6&&!yes;n+=2)yes=isCloth[h*SW+col+n];
        }
      }
      // Some hem gold was recorded with the source pant pixels. Move
      // that border into the cloak so it can't trail from a moving knee.
      if(type==='back'&&row/SH>.728&&row/SH<.809&&col/SW>.23&&col/SW<.78){
        const r=d[j],g=d[j+1],b=d[j+2];
        if(r>g*1.075&&g>b*1.38)yes=1;
      }
      if(yes){out[j]=d[j];out[j+1]=d[j+1];out[j+2]=d[j+2];out[j+3]=d[j+3];d[j+3]=0;}
    }
    c.putImageData(rgba,0,0);k.putImageData(cloth,0,0);
    if(isProfile(type))continueProfileCape(k,type);
    if(type==='front'||type==='cross')continueFrontCape(k,type);
    if(type==='back'){
      // The cloak is one continuous panel that spans both shoulders and the
      // centre back. Bridge any tiny alpha gaps left from isolating its trim;
      // no arm pixels become part of this independently moving cloth.
      k.save();k.scale(SW,SH);k.globalCompositeOperation='destination-over';
      const panel=path('M.365 .310Q.416 .259 .499 .281Q.582 .261 .642 .312Q.674 .386 .680 .526Q.691 .650 .738 .743Q.692 .770 .617 .774Q.552 .803 .492 .786Q.418 .804 .355 .772Q.299 .774 .261 .748Q.309 .642 .315 .542Q.335 .407 .365 .310Z');
      fill(k,panel,grad(k,.29,.48,.72,.64,[[0,'#152857'],[.35,'#1e3979'],[.66,'#1b326b'],[1,'#101e47']]));
      k.restore();
    }
    tidyFringe(c,204,522,70);tidyFringe(k,143,525,74);
    const rig={body:dressBody(body,type,mask),cape:capeOnly};rigCache.set(source,rig);return rig;
  }
  const blend=(a,b,t)=>a+(b-a)*t;
  const ease=v=>{const t=bound(v,0,1);return t*t*(3-2*t);};
  function combatPose(entry){
    if(!entry||!Number.isInteger(entry.slot)||entry.slot>4||entry.slot<-1)return null;
    if(entry.slot===-1)return entry.shieldAway?{slot:-1,shieldAway:true}:null;
    const t=bound((+entry.age||0)/Math.max(.12,+entry.duration||.48),0,1);
    const side=entry.side<0?-1:1;
    const up=ease(t/.29),chop=ease((t-.29)/.35),release=ease((t-.74)/.26);
    const hold=1-release,active=up*hold;
    const strike=ease((t-.31)/.25)*hold;
    const rush=ease(t/.19)*hold,throwRelease=ease((t-.20)/.35);
    // R/L are anatomical hand targets in a single directional pose; the
    // two basic hits cross the top of an opaque figure-eight in turns.
    const poses=[
      {rx:side*(.106*up-.173*chop)*hold,ry:(-.387*up+.341*chop)*hold,lx:side*.025*strike,ly:-.040*active,lean:side*(.063*up-.083*chop)*hold},
      {rx:side*(.056*up-.128*chop)*hold,ry:(-.100*up+.061*chop)*hold,lx:0,ly:-.055*active,lean:-side*.087*strike},
      {rx:side*.035*strike,ry:-.028*active,lx:side*(-.087*up+.176*throwRelease)*hold,ly:(-.157*up+.069*throwRelease)*hold,lean:side*.072*strike},
      {rx:0,ry:-.055*rush,lx:side*.143*rush,ly:-.144*rush,lean:side*.119*rush},
      {rx:side*.084*active,ry:-.192*active,lx:-side*.043*active,ly:-.093*active,lean:side*.027*active}
    ];
    return {...poses[entry.slot],slot:entry.slot,side,t,active,up,chop,hold,shieldAway:Boolean(entry.shieldAway)};
  }
  // The tip is measured relative to the hilt, rather than rotating a sprite
  // around its own center. All angles are in projected screen coordinates.
  function swordTurn(m,held,tipX,tipY,outward){
    const from=Math.atan2(tipY,tipX);
    const aimX=m.travelX+outward*.13*(1-Math.abs(m.travelX));
    const aimY=m.travelY*.59-.31;
    const ready=Math.atan2(aimY,aimX);
    const c=m.combat;
    if(c&&c.slot>=0){
      let target=from;
      if(c.slot===0){
        const high=-Math.PI/2+c.side*.42;
        const finish=Math.PI/2-c.side*.72;
        target=from+angleDelta(high,from)*c.up+angleDelta(finish,high)*c.chop;
      }else if(c.slot===1){
        const horizontal=c.side>0?0:Math.PI;
        target=from+angleDelta(horizontal+c.side*.37,from)*c.up-c.side*.80*c.chop;
      }else if(c.slot===3)target=from+angleDelta(ready,from)*c.active*.62;
      else if(c.slot===4)target=from+angleDelta(-Math.PI/2+c.side*.23,from)*c.active;
      return angleDelta(target,from)*c.hold+held*.075;
    }
    if(m.exercise){
      const e=m.exercise,raised=-Math.PI/2+outward*.14;
      const finish=Math.atan2(.44+Math.max(0,m.travelY)*.19,m.travelX*.87+outward*.46);
      const prepared=from+angleDelta(raised,from)*e.load;
      const sliced=prepared+angleDelta(finish,raised)*e.sweep;
      return angleDelta(sliced,from)*(1-e.returning)+held*.045;
    }
    // The relaxed hand rests near the hip; motion projects the blade
    // visibly ahead, driven from the same sword grip, not the image centre.
    return angleDelta(ready,from)*m.guard+held*blend(.25,.17,m.guard);
  }
  function frontProps(g,w,h,mask,f,m){
    if(!frontGear)frontGear={sword:shard(original,part('sword')),shield:shard(original,part('shield'))};
    for(const slot of ['sword','shield']){
      if(!contains(mask,slot))continue;
      const blade=slot==='sword';
      const a=blade?m.right:m.left,px=blade?f.rightX:f.leftX,py=blade?f.rightY:f.leftY;
      const turn=blade?swordTurn(m,a.rotate,w*(.088-px),h*(.958-py),-1):bound(a.rotate*.27,-.25,.25)-.075*m.guard;
      g.save();g.translate(w*px+a.x,h*py+a.y);g.rotate(turn);
      const size=blade?1-Math.max(0,m.travelY)**2*m.guard*.19:1.23;
      g.drawImage(frontGear[slot],-w*px*size,-h*py*size,w*size,h*size);g.restore();
    }
  }
  function movingProps(g,w,h,mask,f,behind,m){
    for(const slot of ['sword','shield']){
      const blade=slot==='sword';
      if(!contains(mask,slot)||f[slot+'Behind']!==behind)continue;
      const a=blade?m.right:m.left;
      const turn=blade?swordTurn(m,a.rotate,w*f.swordW*.71*f.swordDir,h*f.swordH*.875,f.swordDir):bound(a.rotate*.23,-.245,.245);
      g.save();g.translate(w*f[slot+'X']+a.x,h*f[slot+'Y']+a.y);g.rotate(turn);
      if(blade)sword(g,0,0,w*f.swordW,h*f.swordH,f.swordDir);
      else shield(g,0,0,w*f.shieldW*1.23,h*f.shieldH*1.23);
      g.restore();
    }
  }
  function paintCape(g,cloth,w,h,f,m){
    const bh=h/SH,start=142,band=12;
    const pivotX=w*.51,pivotY=h*.63,angle=m.lean*.89;
    const cs=Math.cos(angle),sn=Math.sin(angle),trail=m.clothDrive;
    const shape=(row,edge)=>{
      const down=bound((row-173)/332,0,1),tail=down*down*(1.5-.5*down);
      const side=edge-f.capeX;
      // Fixed at the upper back; a delayed wave rolls from the shoulders
      // into the free hem. After braking, the sail settles instead of snapping.
      const stepWave=Math.sin(2*m.phase-down*5.7+side*.92);
      const airWave=Math.sin(m.air*3.18-down*7.3+side*1.7);
      const turnWave=Math.sin(m.air*4.6-down*4.1-side);
      const pull=-m.clothX*.181-m.capeLag*.094;
      const rise=-trail*(.079+.032*Math.abs(m.clothY))+
        m.clothY*.036+(.012*airWave+.020*stepWave*trail);
      const taper=1+tail*(trail*.092+.033*turnWave);
      const x=(f.capeX+side*taper+tail*(pull+airWave*.018+stepWave*.023*trail))*w;
      // The back-facing cape rolls off the shin plane. Follow the higher
      // of the two solved feet, so a folded recovery leg cannot vanish
      // behind a panel drawn later. The rest pose retains the full hem.
      const solvedHem=Number.isFinite(m.rearHem)?m.rearHem/h:1;
      const freeHem=.817+.93*(rise+Math.abs(.031*m.clothX)+.018);
      const scallop=m.bodyType==='back'?Math.max(0,freeHem-solvedHem)/.91:0;
      const y=row*bh+tail*h*(rise-scallop+side*(.044*m.clothX+.026*turnWave));
      const localX=x-pivotX,localY=y-pivotY;
      return [pivotX+m.pelvis+cs*localX-sn*localY,pivotY+m.bob*.61+sn*localX+cs*localY];
    };
    // Each flexible strip reads the same boundary controls as its
    // neighbors, with a shear across the width. Painting whole strips
    // avoids the internal antialias seams of separate clipped triangles.
    for(let y=start;y<525;y+=band){
      const n=Math.min(band,525-y),p=shape(y,0),q=shape(y,1),r=shape(y+n,0),s=shape(y+n,1),dy=n*bh;
      const width=((q[0]-p[0])+(s[0]-r[0]))/2;
      const skew=((q[1]-p[1])+(s[1]-r[1]))/2;
      const drift=((r[0]-p[0])+(s[0]-q[0]))/2;
      const rise=((r[1]-p[1])+(s[1]-q[1]))/2;
      g.save();g.transform(width/w,skew/w,drift/dy,rise/dy,p[0],p[1]);
      g.drawImage(cloth,0,y,SW,n,0,0,w,dy+.28);g.restore();
    }
  }
  // Original gait based on the clear side run at 00:29.5–00:31.8.
  // At speed: 52% stance, then ankle push, folded-knee recovery and reach.
  // The opposite foot is half a cycle away, leaving no floating pose.
  const STANCE=.52;
  const cyclePart=(phase)=>(phase/TAU%1+1)%1;
  function gaitPose(phase){
    const t=cyclePart(phase),swing=bound((t-STANCE)/(1-STANCE),0,1);
    const planted=t<=STANCE;
    // Linear reverse travel while planted cancels character displacement.
    // The swing reverses smoothly and returns to its exact contact point.
    const smooth=swing*swing*(3-2*swing);
    const counter=(1-STANCE)*swing*(1-swing)*(2*swing-1);
    const reach=planted?.5*STANCE-t:-.5*STANCE+STANCE*smooth+counter;
    const arc=Math.sin(Math.PI*swing);
    const lift=arc**1.30*(1.14-.29*swing);
    const push=ease((t-.38)/.14)*(1-ease(swing/.57));
    const brake=planted?1-ease(t/.10):ease((swing-.72)/.28);
    const load=planted?Math.sin(Math.PI*t/STANCE):0;
    return {reach,lift,push,brake,load,
      arm:Math.cos(TAU*(t-.49))*.94,
      knee:arc*(1.06-.48*swing)};
  }
  function bodyMotion(w,h,m){
    const right=gaitPose(m.phase),left=gaitPose(m.phase+Math.PI),breath=Math.sin(m.air*2.1);
    const transfer=(right.load-left.load)*.5;
    const compression=Math.max(right.load,left.load);
    const bob=h*(m.run*(.017*compression+.007)+breath*.003*(1-m.run));
    const lean=m.headingX*.148*m.run+m.turn*.043+transfer*.017*m.run+(m.combat?.lean||0);
    return {...m,bob,lean,pelvis:w*(m.headingX*.015+transfer*.013)*m.run,transfer};
  }
  // Four actual joints per side, measured in approved sprite space, not
  // translated rows. Values are shoulder/elbow/grip and hip/knee/sole.
  const skeletons={
    front:{
      armR:[[.363,.395],[.312,.485],[.275,.625],.100,.091],
      armL:[[.692,.384],[.722,.475],[.747,.596],.101,.088],
      legR:[[.456,.695],[.421,.784],[.389,.908],.140,.142],
      legL:[[.567,.695],[.593,.784],[.648,.900],.141,.153],
      far :'L'
    },
    cross:{
      armR:[[.314,.384],[.286,.470],[.254,.593],.102,.089],
      armL:[[.640,.391],[.694,.483],[.733,.609],.126,.095],
      legR:[[.431,.693],[.399,.783],[.356,.905],.151,.150],
      legL:[[.545,.693],[.580,.785],[.611,.909],.140,.148],
      far:'R'
    },
    profile:{
      armR:[[.402,.378],[.383,.471],[.385,.582],.072,.066],
      armL:[[.551,.392],[.549,.478],[.553,.617],.128,.102],
      legR:[[.403,.703],[.389,.795],[.359,.873],.107,.112],
      legL:[[.521,.703],[.529,.803],[.500,.917],.146,.164],
      far:'R'
    },
    profileR:{
      armR:[[.453,.392],[.446,.478],[.443,.617],.128,.102],
      armL:[[.598,.378],[.617,.471],[.615,.579],.072,.066],
      legR:[[.479,.703],[.471,.803],[.500,.917],.146,.164],
      legL:[[.597,.703],[.611,.795],[.641,.873],.107,.112],
      far:'L'
    },
    back:{
      armR:[[.679,.375],[.737,.458],[.776,.581],.107,.106],
      armL:[[.322,.376],[.282,.458],[.259,.580],.103,.101],
      legR:[[.580,.678],[.610,.810],[.620,.908],.141,.154],
      legL:[[.440,.678],[.406,.810],[.379,.908],.141,.154],
      far:'L'
    }
  };
  const limbsCache=new WeakMap();
  function strokeShape(a,b,width,back,after){
    const vx=b[0]-a[0],vy=b[1]-a[1],l=Math.hypot(vx,vy);
    const dx=vx/l,dy=vy/l,h=width/2;
    const x0=a[0]-back*dx,y0=a[1]-back*dy,x1=b[0]+after*dx,y1=b[1]+after*dy;
    return new Path2D('M'+[x0-dy*h,y0+dx*h]+'L'+[x1-dy*h,y1+dx*h]+'L'+[x1+dy*h,y1-dx*h]+'L'+[x0+dy*h,y0-dx*h]+'Z');
  }
  function layer(source,path){
    const c=actualCanvas(),g=c.getContext('2d');
    g.scale(SW,SH);g.clip(path);g.drawImage(source,0,0,1,1);
    return c;
  }
  function rearLegTexture(source){
    const clean=actualCanvas(),g=clean.getContext('2d',{willReadFrequently:true});
    g.drawImage(source,0,0,SW,SH);
    const from=Math.floor(SH*.720),to=Math.round(SH*.857);
    const pixels=g.getImageData(0,from,SW,to-from),d=pixels.data;
    for(let i=0;i<d.length;i+=4){
      const r=d[i],v=d[i+1],b=d[i+2];
      // Preserve leather and shadows; detached bright gold belongs to
      // the cape trim, never to these articulated leg panels.
      if(v>113&&r>v*1.08&&v>b*1.60)d[i+3]=0;
    }
    g.putImageData(pixels,0,from);return clean;
  }
  function splitJoints(source,name){
    let known=limbsCache.get(source);if(known?.name===name)return known;
    const joints=skeletons[name],torso=actualCanvas(),g=torso.getContext('2d');
    g.drawImage(source,0,0,SW,SH);g.scale(SW,SH);g.globalCompositeOperation='destination-out';
    const bones={},legArt=name==='back'?rearLegTexture(source):source;
    for(const id of ['armR','armL','legR','legL']){
      const [a,b,c,w1,w2]=joints[id],leg=id.startsWith('leg');
      const profile=name==='profile'||name==='profileR';
      // Keep hips, pauldron roots and rib outline under the limbs. Narrow
      // deletion masks remove the old feet/forearms, not the body behind them.
      const innerTop=strokeShape(a,b,w1*(profile?.70:.80),leg?-.033:-.062,.019);
      const innerBottom=strokeShape(b,c,w2*(profile?.76:.86),.009,leg?.047:.037);
      const upper=strokeShape(a,b,w1+.025,leg?.055:.052,.027);
      const ankle=leg?[blend(b[0],c[0],.64),blend(b[1],c[1],.64)]:null;
      const lower=strokeShape(b,ankle||c,w2+.019,.035,leg?.035:.049);
      const boot=leg?layer(legArt,strokeShape(ankle,c,w2+.024,.029,.055)):null;
      const texture=leg?legArt:source;
      bones[id]={upper:layer(texture,upper),lower:layer(texture,lower),boot,ankle};
      g.fill(innerTop);g.fill(innerBottom);
    }
    // Leave no duplicate strip of the planted boot at the old sole.
    g.fillRect(0,.806,1,.194);
    if(name==='back')g.fillRect(.808,.630,.17,.155);
    if(name==='profile'||name==='profileR'){
      if(name==='profileR'){g.translate(1,0);g.scale(-1,1);}
      const core=path('M.370 .422Q.419 .406 .482 .443L.507 .517Q.505 .571 .482 .611L.515 .686Q.502 .730 .452 .766Q.417 .780 .378 .718L.355 .647L.369 .572L.344 .524Z');
      g.globalCompositeOperation='destination-over';
      const metal=grad(g,.337,.489,.514,.703,[[0,'#8b8276'],[.32,'#625c55'],[.52,'#4b4647'],[.57,'#52311c'],[.68,'#342922'],[.72,'#484957'],[1,'#2a2630']]);
      fill(g,core,metal);
      g.globalCompositeOperation='source-atop';
      line(g,'M.373 .578Q.402 .601 .480 .602 M.368 .633Q.423 .657 .494 .641','#70492d',.005);
    }
    known={name,torso,bones};limbsCache.set(source,known);return known;
  }
  const pts=(p,w,h)=>[p[0]*w,p[1]*h];
  const headingArm=m=>m.headingX*.72+(m.headingY<0?-1:1)*.22*(1-Math.abs(m.headingX));
  function solveLeg(original,target,heading,kick,hip,reach=1){
    const [rest,b,c]=original,a=hip,L1=Math.hypot(b[0]-rest[0],b[1]-rest[1]),L2=Math.hypot(c[0]-b[0],c[1]-b[1]);
    const dx=target[0]-a[0],dy=target[1]-a[1],d0=Math.hypot(dx,dy)||.001;
    const d=bound(d0,Math.abs(L1-L2)+.01,(L1+L2)*reach-.01);
    const ux=dx/d0,uy=dy/d0,along=(L1*L1-L2*L2+d*d)/(2*d);
    const outward=Math.sqrt(Math.max(0,L1*L1-along*along));
    const elbow=[a[0]+ux*along+uy*outward*heading*kick,a[1]+uy*along-ux*outward*heading*kick];
    return [a,elbow,[a[0]+ux*d,a[1]+uy*d]];
  }
  const rotateVector=(v,r)=>[v[0]*Math.cos(r)-v[1]*Math.sin(r),v[0]*Math.sin(r)+v[1]*Math.cos(r)];
  function moveBones(original,m,w,h,id){
    const [a,b,c]=original,side=id.endsWith('R')?1:-1,p=m.phase+(side>0?0:Math.PI);
    const run=m.run,key=gaitPose(p);
    if(id.startsWith('leg')){
      const front=Math.max(0,m.travelY);
      const frontMix=m.bodyType==='front'||m.bodyType==='cross'?front**2.55:0;
      const ground=m.stepSpan/Math.hypot(m.travelX,m.travelY/.64);
      const depthSign=(m.bodyType==='back'?1:-1);
      // The loaded foot travels opposite the player on the world plane.
      // Coming towards camera, knees flex mainly in depth instead of both
      // shooting sideways as in a profile cutout.
      const groundY=h*.927+depthSign*side*m.headingX*h*.014;
      const plantBlend=ease(run/.63);
      const recoveryWidth=m.bodyType==='back'?side*w*.051*key.lift*run:0;
      const lane=blend(c[0],a[0]+(c[0]-a[0])*.77,frontMix);
      const placed=[lane+h*ground*m.travelX*key.reach*run+recoveryWidth+
        side*w*.014*key.lift*run*frontMix,
        blend(c[1],groundY,plantBlend)+h*(ground*m.travelY*key.reach-.101*key.lift)*run];
      const hip=[a[0]+m.pelvis,a[1]+m.bob*.65];
      const bend=bound(m.headingX*1.35+side*.62*(1-Math.abs(m.headingX)),-1,1);
      const aimed=solveLeg(original,placed,bend,.82+key.knee*.18,hip,1.24);
      if(frontMix>.001){
        const ankle=aimed[2],span=ankle[1]-hip[1];
        const floorKnee=hip[1]+Math.max(h*.035,span*.58-h*.021*key.lift);
        const fy=Math.min(ankle[1]-h*.033,Math.max(hip[1]+h*.035,floorKnee));
        const fx=blend(hip[0],ankle[0],.49)+w*(side*.012+m.travelX*.026)*key.knee;
        aimed[1]=[blend(aimed[1][0],fx,frontMix),blend(aimed[1][1],fy,frontMix)];
      }
      const amount=ease(run/.44);
      const pose=[hip,[blend(b[0],aimed[1][0],amount),blend(b[1],aimed[1][1],amount)],
        [blend(c[0],aimed[2][0],amount),blend(c[1],aimed[2][1],amount)]];
      const facingX=bound(m.headingX*1.22+side*.33*(1-Math.abs(m.headingX)),-1,1);
      pose.pitch=(key.push*.60-key.brake*.19)*facingX*run*(1-.66*frontMix);
      pose.sole=front*key.lift*run*(1-.43*frontMix);
      return pose;
    }
    const carrier=side===1?1.08:.74;
    const swing=(key.arm*headingArm(m)+(side===1?1:-1)*m.transfer*.072)*run*carrier;
    const small=.017*Math.sin(m.air*2+side);
    const shoulder=[a[0]+m.pelvis*.76+w*(m.lean*.26+swing*.024),a[1]+m.bob*.81+h*swing*.050];
    // Real forearm lag as the elbow changes direction. No sign() jump at
    // the crossover: each rigid grip moves on its connected wrist arc.
    const up=rotateVector([b[0]-a[0],b[1]-a[1]],swing*.94+small);
    const elbow=[shoulder[0]+up[0],shoulder[1]+up[1]];
    const follow=gaitPose(p-(side===1?.27:.38)).arm*headingArm(m)*run*carrier;
    const fore=rotateVector([c[0]-b[0],c[1]-b[1]],follow*.62+swing*.17+small*.7);
    const relaxed=[elbow[0]+fore[0],elbow[1]+fore[1]];
    const outside=Math.sign(c[0]-w*.505)||1;
    if(m.combat&&m.combat.slot>=0){
      const q=m.combat,right=side===1;
      const fx=(right?q.rx:q.lx)*w,fy=(right?q.ry:q.ly)*h;
      const thrust=(q.slot===2&&!right||q.slot===3&&!right)?.067*q.active:0;
      const root=[shoulder[0]+fx*.24+w*m.travelX*thrust,
        shoulder[1]+fy*.19];
      const hand=[relaxed[0]+fx+w*m.travelX*thrust,relaxed[1]+fy+h*m.travelY*thrust*.6];
      const anim=solveLeg(original,hand,outside,1,root,1.08);
      const amount=bound(q.active*1.3+Math.hypot(fx/w,fy/h)*1.2,0,1);
      return [root,[blend(elbow[0],anim[1][0],amount),blend(elbow[1],anim[1][1],amount)],
        [blend(relaxed[0],anim[2][0],amount),blend(relaxed[1],anim[2][1],amount)]];
    }
    const e=m.exercise,bladeMove=side===1&&e;
    const prep=bladeMove?e.load*(1-e.sweep)*(1-e.returning):0;
    const sweep=bladeMove?e.sweep*(1-e.returning):0;
    const intent=side===1?Math.max(m.guard,prep,sweep):(.27+.73*m.guard);
    const raise=side===1?h*(.057*m.guard+.385*prep+.061*sweep):
      h*(.046+.107*m.guard+(e?.load||0)*.022*(1-(e?.returning||0)));
    const across=side===1?outside*w*(.015*m.guard+.041*prep+.065*sweep):
      (m.bodyType==='back'?outside*w*(.019+.016*m.guard):-outside*w*(.019+.094*m.guard));
    const press=side===1?.093:.041;
    const forward=m.travelX*w*(m.guard*press+prep*.031+sweep*.092);
    const desired=[relaxed[0]+across+forward,
      relaxed[1]-raise+h*m.travelY*m.guard*(side===1?.049:.009)];
    // Shoulder and upper arm lead both the preparation and the follow-through;
    // the elbow then solves to the forward, raised, and lowered hand targets.
    const root=[shoulder[0]+outside*w*.014*prep+w*m.travelX*.022*sweep,
      shoulder[1]-h*(.047*prep+.019*sweep)];
    const ready=solveLeg(original,desired,outside,1,root);
    const t=side===1?intent*.99:.85;
    return [root,[blend(elbow[0],ready[1][0],t),blend(elbow[1],ready[1][1],t)],
      [blend(relaxed[0],ready[2][0],t),blend(relaxed[1],ready[2][1],t)]];

  }
  function boneDraw(g,canvas,srcA,srcB,dstA,dstB,w,h){
    const ux=srcB[0]-srcA[0],uy=srcB[1]-srcA[1],vx=dstB[0]-dstA[0],vy=dstB[1]-dstA[1];
    const ra=Math.atan2(uy,ux),rb=Math.atan2(vy,vx);
    g.save();g.translate(dstA[0],dstA[1]);g.rotate(rb);
    g.scale(bound(Math.hypot(vx,vy)/Math.hypot(ux,uy),.72,1.35),1);
    g.rotate(-ra);g.drawImage(canvas,-srcA[0],-srcA[1],w,h);g.restore();
    return rb-ra;
  }
  function rigMotion(w,h,name,m){
    const p={...bodyMotion(w,h,m),bodyType:name},joints=skeletons[name],rig={};
    for(const id of ['armR','armL','legR','legL']){
      const rest=joints[id].slice(0,3).map(v=>pts(v,w,h));
      rig[id]={rest,pose:moveBones(rest,p,w,h,id)};
    }
    for(const side of ['R','L']){
      const {rest:r,pose:q}=rig['arm'+side],dx=q[2][0]-r[2][0],dy=q[2][1]-r[2][1];
      p[side==='R'?'right':'left']={x:dx,y:dy,rotate:angleDelta(Math.atan2(q[2][1]-q[1][1],q[2][0]-q[1][0]),Math.atan2(r[2][1]-r[1][1],r[2][0]-r[1][0]))};
    }
    let rearHem;
    if(name==='back'){
      const r=rig.legR.pose[2],l=rig.legL.pose[2];
      const exposed=Math.min(r[1],l[1])-h*.104;
      rearHem=blend(h*.827,exposed,ease(m.run/.56));
    }
    return {...p,rig,rearHem,far:joints.far};
  }
  function rearPelvis(g,w,h,m){
    const l=m.rig.legL.pose[0],r=m.rig.legR.pose[0],c=(l[0]+r[0])/2;
    const y=(l[1]+r[1])/2;
    g.save();
    const cloth=grad(g,c-w*.1,y-h*.04,c+w*.11,y+h*.11,m.armoredLeg?
      [[0,'#3d4357'],[.38,'#434659'],[.69,'#282c3c'],[1,'#202433']]:
      [[0,'#605552'],[.38,'#55505a'],[.69,'#3c3741'],[1,'#2f2935']]);
    fill(g,path('M'+[l[0]-w*.040,y-h*.047]+'Q'+[c,y-h*.071]+' '+[r[0]+w*.044,y-h*.046]+
      'L'+[r[0]+w*.057,y+h*.047]+'Q'+[c,y+h*.092]+' '+[l[0]-w*.059,y+h*.044]+'Z'),cloth);
    line(g,'M'+[l[0]-w*.034,y+h*.021]+'Q'+[c,y+h*.048]+' '+[r[0]+w*.037,y+h*.020],m.armoredLeg?'#262934':'#413740',Math.min(w,h)*.009);
    g.restore();
  }
  function rearLegCloth(g,w,h,pose,m){
    const [hip,knee,sole]=pose,d=Math.min(w,h),a=[blend(knee[0],sole[0],.73),blend(knee[1],sole[1],.73)];
    const dx=a[0]-hip[0],dy=a[1]-hip[1],l=Math.hypot(dx,dy)||1,ox=dy/l*d*.014,oy=-dx/l*d*.014;
    const stitch=grad(g,hip[0]-ox,hip[1]-oy,a[0]+ox,a[1]+oy,m.armoredLeg?
      [[0,'#424755'],[.3,'#565768'],[.65,'#363949'],[1,'#232733']]:
      [[0,'#655851'],[.3,'#665d60'],[.65,'#4b4550'],[1,'#332b35']]);
    g.save();g.lineJoin='round';g.lineCap='round';
    g.strokeStyle=m.armoredLeg?'#242735':'#2d2631';
    g.lineWidth=d*.087;g.beginPath();g.moveTo(hip[0],hip[1]);g.lineTo(knee[0],knee[1]);g.lineTo(a[0],a[1]);g.stroke();
    g.strokeStyle=stitch;g.lineWidth=d*.073;g.beginPath();g.moveTo(hip[0],hip[1]);g.lineTo(knee[0],knee[1]);g.lineTo(a[0],a[1]);g.stroke();
    g.strokeStyle=m.armoredLeg?'#5b6070':'#71666a';g.lineWidth=d*.006;
    g.beginPath();g.moveTo(hip[0]+ox,hip[1]+oy);g.lineTo(knee[0]+ox,knee[1]+oy);g.lineTo(a[0]+ox,a[1]+oy);g.stroke();
    g.restore();
  }
  function paintArticulated(g,split,w,h,m,rearCape){
    const draw=id=>{
      const {rest:r,pose:p}=m.rig[id],{upper,lower,boot}=split.bones[id];
      // Fabric/armor inside the hinge is behind the overlapping textures.
      // It covers the unseen inside of the knee/elbow without stretching the
      // original artwork or creating a see-through break as the joint bends.
      const leg=id.startsWith('leg'),joint=p[1],radius=Math.min(w,h)*(leg?.039:.032);
      if(leg&&m.bodyType==='back')rearLegCloth(g,w,h,p,m);
      const tone=g.createRadialGradient(joint[0]-radius*.19,joint[1]-radius*.38,radius*.09,joint[0],joint[1],radius);
      tone.addColorStop(0,leg?'#56515a':'#645c5c');tone.addColorStop(.65,leg?'#38353f':'#45414a');tone.addColorStop(1,'#29262d');
      if((leg&&m.bodyType!=='back')||(!leg&&!id.endsWith(m.far))){
        g.fillStyle=tone;g.beginPath();g.ellipse(joint[0],joint[1],radius,radius*1.10,0,0,TAU);g.fill();
      }
      g.lineCap='round';g.lineJoin='round';
      if(leg&&m.bodyType!=='back'){
        g.lineWidth=radius*1.60;g.strokeStyle='#393640';
        g.beginPath();g.moveTo(p[0][0],p[0][1]);g.lineTo(joint[0],joint[1]);g.stroke();
      }else if(!leg){
        const metal=grad(g,p[0][0],p[0][1],p[2][0],p[2][1],[[0,'#645e56'],[.31,'#47434a'],[.64,'#514a4b'],[1,'#68442a']]);
        g.lineWidth=radius*1.46;g.strokeStyle=metal;
        g.beginPath();g.moveTo(p[0][0],p[0][1]);g.lineTo(joint[0],joint[1]);g.lineTo(p[2][0],p[2][1]);g.stroke();
      }
      boneDraw(g,upper,r[0],r[1],p[0],p[1],w,h);
      if(!boot)boneDraw(g,lower,r[1],r[2],p[1],p[2],w,h);
      else{
        const a=[blend(r[1][0],r[2][0],.64),blend(r[1][1],r[2][1],.64)];
        const angle=p.pitch||0,foreshorten=1+(p.sole||0)*.085;
        const ankle=rotateVector([(a[0]-r[2][0])*foreshorten,(a[1]-r[2][1])*foreshorten],angle);
        const b=[p[2][0]+ankle[0],p[2][1]+ankle[1]];
        boneDraw(g,lower,r[1],a,p[1],b,w,h);
        // Rotate the boot about the sole: pitching the toe doesn't lift
        // the planted boot or open a gap at the ankle.
        g.save();g.translate(p[2][0],p[2][1]);g.rotate(angle);g.scale(foreshorten,foreshorten);
        g.drawImage(boot,-r[2][0],-r[2][1],w,h);g.restore();
      }
    };
    const near=m.far==='R'?'L':'R';
    if(m.bodyType==='back')rearPelvis(g,w,h,m);
    const depthFacing=(m.bodyType==='front'||m.bodyType==='cross')&&m.travelY>.62;
    const farLeg=depthFacing?(m.rig.legR.pose[2][1]<m.rig.legL.pose[2][1]?'R':'L'):m.far;
    draw('leg'+farLeg);draw('arm'+m.far);draw('leg'+(farLeg==='R'?'L':'R'));
    // Stable head and eyes. The torso participates in weight transfer but
    // does not pivot like a uniform cardboard cutout.
    g.save();
    g.translate(w*.51+m.pelvis,h*.63+m.bob*.61);g.rotate(m.lean*.89);
    g.drawImage(split.torso,-w*.51,-h*.63,w,h);
    g.restore();
    draw('arm'+near);
    // From the rear the cape is in front of mantle and sleeve pixels.
    // Arms remain visible outside its silhouette instead of slicing it.
    if(rearCape)rearCape();
  }
  function paintOctant(g,x,y,w,h,index,mask,m){
    const [name,compress,lean]=directions[index],f=profiles[index],type=name||'front';
    const b=name?directionalBase(name,mask):renderBase(withoutWeapons(mask));
    const still=m.run<.019&&m.guard<.032&&!m.exercise&&!(m.combat?.slot>=0);
    const p=still?bodyMotion(w,h,m):rigMotion(w,h,type,m);
    if(still){
      const quiet={x:p.pelvis,y:p.bob*.61,rotate:.009*Math.sin(p.air*2.08)};
      p.right=quiet;p.left={...quiet,rotate:-quiet.rotate*.64};
    }
    p.armoredLeg=contains(mask,'pants');
    g.save();g.translate(w*.51+x,y+h*.945);
    g.transform(compress*(1-Math.abs(m.yaw)*.067),0,lean+m.yaw*.091+m.turn*.031,1,0,0);g.translate(-w*.51,-h*.945);
    if(b){
      const layers=artRig(b,contains(mask,'cape'),type,mask);
      const cape=layers.cape?()=>paintCape(g,layers.cape,w,h,f,p):null;
      if(cape&&type!=='back')cape();
      if(name)movingProps(g,w,h,mask,attach[name],true,p);
      if(still){
        g.drawImage(layers.body,p.pelvis,p.bob*.61,w,h);
        if(type==='back'&&cape)cape();
      }else paintArticulated(g,splitJoints(layers.body,type),w,h,p,type==='back'?cape:null);
      if(name)movingProps(g,w,h,mask,attach[name],false,p);
      else frontProps(g,w,h,mask,f,p);
    }else upright(g,renderBase(mask),0,0,w,h);
    g.restore();
  }
  // The approved walking atlas in its original S, SW, W, NW, N, NE,
  // E, SE row order. Our rendering octants begin at SE instead of S.
  const walkAtlas=new Image();
  walkAtlas.src='gear/guardian-walksheet-v37.png';
  const clothAtlas={run:new Image(),idle:new Image()};
  clothAtlas.idle.addEventListener('load',()=>window.dispatchEvent(new Event('dv-gear-art-ready')));
  clothAtlas.run.src='gear/guardian-cloth-run-v38.png';
  clothAtlas.idle.src='gear/guardian-cloth-idle-v38.png';
  const atlasReady=image=>image.complete&&image.naturalWidth===768&&image.naturalHeight===1664;
  const movementAtlas={armor:{run:new Image(),idle:new Image()},cloth:{run:new Image()}};
  movementAtlas.armor.run.src='gear/guardian-armor-run-v43.webp';
  movementAtlas.armor.idle.src='gear/guardian-armor-idle-v40.png';
  movementAtlas.cloth.run.src='gear/guardian-cloth-run-v43.webp';
  const movementReady=image=>image.complete&&image.naturalWidth===1536&&image.naturalHeight===1664;
  const armorRows=[1,0,7,6,5,4,3,2];
  const clothRunAnchorX=[96,91,94,97,97,98,96,96];
  const armorRunAnchorX=[96,110,104,105,96,84,85,87];
  const armorIdleAnchorX=[99,97,95,105,92,86,93,100];
  const groundedRun={"cloth":[[198,198,195,192,199,196,192,188],[201,200,197,195,199,196,193,191],[196,195,195,195,195,191,191,191],[200,190,193,196,199,194,197,200],[197,186,190,194,197,190,194,197],[200,190,193,196,199,194,197,200],[196,195,195,195,195,191,191,191],[201,200,197,195,199,196,193,191]],"armor":[[199,199,196,192,198,195,191,188],[201,200,197,195,199,196,201,191],[196,195,195,195,195,191,191,191],[200,190,193,196,199,194,197,200],[200,187,191,194,198,193,197,200],[200,189,192,194,198,193,196,199],[195,194,193,193,195,190,189,190],[200,199,196,193,199,195,192,190]]};
  const groundedClothIdle=[199,199,199,200,199,199,198,199];
  function paintMovementAtlas(g,x,y,w,h,index,kind,mode,phase,idleAge,mask=0,animateIdle=false){
    const running=mode==='run',armor=kind==='armor';
    const row=armor?armorRows[index]:(index+7)%8;
    const image=running?movementAtlas[kind].run:(armor?movementAtlas.armor.idle:clothAtlas.idle);
    // A full eight-frame distance cycle has two opposite contacts. Phase
    // is fed by actor travel, not an independent wall-clock loop.
    const frame=running?Math.floor(((phase/TAU%1+1)%1)*8):0;
    const breath=running?0:Math.sin(idleAge*TAU/4800)*.0035*Math.min(1,idleAge/900);
    const size=h*(SOLE-CROWN)/(H*193),sizeY=size*(1+breath);
    const feetX=x+659*w/W,feetY=y+SOLE*h/H;
    const ax=running?(armor?armorRunAnchorX[row]:clothRunAnchorX[row]):armor?armorIdleAnchorX[row]:96;
    const ay=running?groundedRun[kind][row][frame]:armor?207:groundedClothIdle[row];
    const drawX=feetX-ax*size,drawY=feetY-ay*sizeY;
    const variant=armor&&mask!==full;
    const clothForHead=running?movementAtlas.cloth.run:clothAtlas.idle;
    if(variant&&window.dvWorldLoadout&&
      (contains(mask,'helmet')||(running?movementReady(clothForHead):atlasReady(clothForHead)))){
      window.dvWorldLoadout.drawArmorVariant(g,image,clothForHead,row,(index+7)%8,frame,mask,drawX,drawY,192*size,208*sizeY,running);
    }else if(!armor&&window.dvWorldLoadout){
      window.dvWorldLoadout.draw(g,image,row,frame,running,mask,row,drawX,drawY,192*size,208*sizeY);
    }else if(armor&&running&&window.dvWorldLoadout){
      window.dvWorldLoadout.drawArmorRun(g,image,row,(index+7)%8,frame,drawX,drawY,192*size,208*sizeY);
    }else if(armor&&!running&&animateIdle&&window.dvGuardianIdle){
      window.dvGuardianIdle.paint(g,image,row,drawX,drawY,192*size,208*sizeY,idleAge);
    }else g.drawImage(image,frame*192,row*208,192,208,drawX,drawY,192*size,208*sizeY);
  }
  function paintClothFallback(g,x,y,w,h,index,mode,phase,mask=0){
    const row=(index+7)%8,running=mode==='run';
    const frame=running?Math.floor(((phase/TAU%1+1)%1)*4):0;
    const size=h*(SOLE-CROWN)/(H*193),feetX=x+659*w/W,feetY=y+SOLE*h/H;
    const drawX=feetX-96*size,drawY=feetY-201*size;
    if(mask&&window.dvWorldLoadout){
      // While the expanded run sheet loads, keep the same identity and
      // show an equipped idle pose instead of jumping to the retired rig.
      if(atlasReady(clothAtlas.idle)){
        window.dvWorldLoadout.draw(g,clothAtlas.idle,row,0,false,mask,row,drawX,drawY,192*size,208*size);
      }
    }else g.drawImage(clothAtlas[mode],frame*192,row*208,192,208,drawX,drawY,192*size,208*size);
  }
  // The paper doll has its own fixed camera. The clean body is registered
  // against the exposed eyes, hands, belt and soles of the original portrait.
  const portraitBody=new Image(),portraitCache=new Map();
  portraitBody.addEventListener('load',()=>window.dispatchEvent(new Event('dv-gear-art-ready')));
  portraitBody.src='gear/guardian-inventory-cloth-v41.webp';
  const portraitShape={
    beard:'M578 295Q596 313 615 321L627 311Q650 297 671 307Q692 312 711 322Q722 323 735 313Q747 305 769 301Q791 298 808 285L826 294Q841 311 849 341Q861 374 832 407Q801 435 758 443L739 433Q688 428 640 403Q594 389 569 351Q563 338 568 319Z',
    helmet:'M516 265L524 219Q519 202 527 189Q531 109 573 70Q617 25 668 24Q725 24 781 86Q814 119 824 165L817 182L809 187Q805 218 827 239L818 253L804 252L797 213L789 184L771 189L771 223L755 250L734 235L725 216L718 160Q663 154 631 177L611 201L605 226L586 218L565 217L546 229L542 260L535 272Z',
    chest:'M365 454Q377 404 428 387Q475 371 515 389L555 400L584 411L614 433L643 441L683 454L758 463L813 440L831 423L862 391Q892 361 924 357Q966 376 989 429L996 455L976 483L921 499L897 488L871 516L864 555L880 602L866 629L842 642L818 654L807 649L795 641L721 646Q672 652 551 628L525 614L516 576L482 541L440 513L410 503L370 491Z M519 688L571 700L634 697L684 721L676 766L657 810L641 819L591 794L548 781L487 759L492 736Z M701 710L712 709L733 717L796 701L818 708L838 706L837 747L837 804L776 842L691 806Z M841 743L857 741L880 732L895 757L885 781L850 804L841 775Z',
    pants:'M485 772Q550 772 640 808L664 795L687 774L712 801L748 821L774 837L838 801L853 787L885 796Q906 859 883 902Q845 939 770 925L733 917L714 905L695 878L682 849L649 897Q629 928 599 939L520 935Q475 926 464 902Q451 866 485 772Z',
    gloves:'M326 597Q334 562 365 559Q392 561 427 584L452 599Q460 625 449 648L438 678L451 705L444 745L434 768L408 790L366 788L327 784L303 764L298 745L310 709L311 692L322 674L321 647Z',
    leftGlove:'M883 563Q925 537 992 555Q997 583 984 623L974 651Q965 693 929 725Q907 755 880 755Q848 749 832 730Q807 705 817 678Q827 643 865 629Z',
    capeHair:'M420 374Q461 335 497 328Q531 321 550 331L565 350Q594 387 621 399L611 408Q575 398 554 379Q529 360 498 365L447 384Z',
    boots:'M474 890Q498 903 528 909Q583 930 623 911L641 920L631 970L621 991L604 999L592 1043L594 1095L570 1131Q538 1162 464 1160L429 1149L418 1133L421 1096L434 1067L451 1037L452 1003L456 975L449 950Z M718 910L742 906Q778 927 821 918L870 901L890 917L900 955L887 986L868 1000L873 1032L916 1059L941 1101L950 1114L943 1131Q907 1146 849 1130L804 1118L771 1105L729 1088L723 1057L734 1024L728 997L714 979L712 951Z',
    capeFront:'M360 435Q357 370 414 340L505 298L542 301L564 324L580 349L602 377L625 397L637 422L618 446L600 450L581 422Q525 413 459 398Q418 400 389 449Z M834 293Q882 296 929 340Q937 349 942 368L924 376L889 406L873 432L840 431L830 408L842 382L847 350Z',
    belt:'M537 622Q637 650 710 653L719 645L779 641L800 652L808 671L841 660L852 685L808 695L801 712L776 722L718 715L708 703Q628 705 540 675Z',
    necklace:'M621 422Q660 452 713 487L742 501L759 497L774 487L815 438L830 423L833 432Q798 477 769 514L762 505L757 535L777 535L777 551L757 552L757 579L749 595L736 581L733 551L718 552L718 537L735 534L741 512Q671 480 616 432Z',
    ring:'M856 690L873 687L891 700L897 721L885 735L869 729L856 713Z',
    earrings:'M570 275Q575 269 582 275L586 284L582 301L570 303L563 295L563 283Z'
  };
  const muralPaths=Object.fromEntries(Object.entries(portraitShape).map(([id,d])=>[id,path(d)]));
  const ink=(g,id)=>g.fill(muralPaths[id]||part(id));
  // The original shield hides most of the left bracer. Fit a companion
  // bracer to the exposed cloth arm before painting the original shield.
  function portraitLeftGlove(g){
    g.save();g.scale(F,F);g.clip(muralPaths.leftGlove);
    fill(g,muralPaths.leftGlove,grad(g,834,631,976,686,[[0,'#301910'],[.39,'#835439'],[.63,'#5d3827'],[1,'#291a15']]));
    const steel=grad(g,858,596,988,635,[[0,'#32313a'],[.26,'#9b918a'],[.43,'#dfd9ca'],[.62,'#aaa19a'],[1,'#443e3d']]);
    const cuff=path('M876 562Q922 540 994 555L985 603Q930 589 867 619Z');
    const wrist=path('M866 631Q916 610 982 616L965 660Q906 657 855 682Z');
    fill(g,cuff,steel);fill(g,wrist,steel);
    line(g,'M877 566Q927 544 989 557M870 614Q931 590 982 602M867 635Q924 615 979 619M857 677Q909 654 964 657','#ba9064',6);
    line(g,'M835 683Q856 665 881 674M842 702Q866 682 898 687M855 722Q883 702 910 705M876 739Q901 723 926 723','#a27151',6);
    g.restore();
  }
  let portraitCape;
  function capeForPortrait(){
    if(portraitCape)return portraitCape;
    const canvas=actualCanvas(),g=canvas.getContext('2d',{willReadFrequently:true});
    g.drawImage(original,0,0,SW,SH);
    const img=g.getImageData(0,0,SW,SH),arr=img.data,cp=part('cape'),shield=part('shield'),sword=part('sword');
    for(let i=0;i<arr.length;i+=4){
      if(!arr[i+3])continue;
      const x=(i/4%SW)/F,y=Math.floor(i/(4*SW))/F,r=arr[i],v=arr[i+1],b=arr[i+2];
      // The mantle drapes behind the arms. Keep only the dyed cloth and
      // gold hem from the original illustrated silhouette, not the plates.
      const blue=b>r*1.16&&b>v*1.10&&b-r>16;
      const hem=y>794&&y<974&&r>v*1.14&&v>b*1.2&&g.isPointInPath(cp,x,y,'evenodd');
      if(!(blue&&x<1015&&y>295&&y<978||hem)||g.isPointInPath(shield,x,y)||g.isPointInPath(sword,x,y))arr[i+3]=0;
    }
    g.putImageData(img,0,0);
    portraitCape=canvas;
    return canvas;
  }
  function inventoryPortrait(mask){
    const ready=portraitBody.complete&&portraitBody.naturalWidth===W&&portraitBody.naturalHeight===H;
    if(!ready||mask===full)return renderBase(mask);
    if(portraitCache.has(mask))return portraitCache.get(mask);
    // Front is one union mask, so overlapping slots cannot double-darken
    // antialiasing. Every state uses the same hairline, face and ground.
    const result=actualCanvas(),g=result.getContext('2d');
    if(contains(mask,'cape'))g.drawImage(capeForPortrait(),0,0);
    const base=actualCanvas(),b=base.getContext('2d');
    b.drawImage(portraitBody,0,0,SW,SH);
    if(contains(mask,'helmet')){
      b.scale(F,F);b.globalCompositeOperation='destination-out';
      b.fill(path('M301 0H943V269L862 312L836 302L819 239L792 222L785 183L711 163L634 181L610 210L608 247L589 255L557 313L487 352L301 347Z'));
    }
    if(contains(mask,'cape')){
      // The collar sits over the trailing tips, not through the hair/face.
      b.save();b.resetTransform();b.scale(F,F);
      b.globalCompositeOperation='destination-out';b.fill(muralPaths.capeHair);b.restore();
    }
    g.drawImage(base,0,0);
    if(contains(mask,'gloves'))portraitLeftGlove(g);
    const overlay=actualCanvas(),f=overlay.getContext('2d');
    f.scale(F,F);ink(f,'beard');
    for(const id of ids){
      if(!contains(mask,id))continue;
      ink(f,id==='cape'?'capeFront':id);
    }
    // Belt is common to both costumes, so it never jumps when the chest
    // piece is removed.
    ink(f,'belt');
    if(contains(mask,'cape')){
      f.beginPath();f.arc(608,417,25,0,TAU);f.arc(859,410,24,0,TAU);f.fill();
    }
    // Original items occlude surfaces underneath. If their slots are empty,
    // recover that part of the base instead of accidentally restoring weapon
    // pixels in the chest, glove or cape stencils.
    f.globalCompositeOperation='destination-out';
    if(!contains(mask,'cape')){
      f.fill(path('M341 322H571Q584 354 610 377L625 404L619 428L603 434L583 410Q511 399 454 383L397 394L345 426Z M839 297H949L947 361L912 367L877 395L857 419L836 411L841 383L849 356Z'));
      f.beginPath();f.arc(608,417,23,0,TAU);f.arc(859,410,22,0,TAU);f.fill();
    }
    for(const id of ['sword','shield','earrings','ring','necklace']){
      if(!contains(mask,id))ink(f,id);
    }
    if(!contains(mask,'sword'))f.fill(path('M270 750Q300 742 322 762L344 771L365 782L397 789Q423 793 453 811L454 844L406 849L376 823L328 799L273 782Z'));
    if(!contains(mask,'necklace'))f.fill(path('M734 502L750 500L767 505L765 530L776 531L777 550L758 556L753 579L736 588L729 567L731 554L716 554L715 532L733 530Z'));
    // The shield must still occlude the new bracer when it is equipped.
    if(contains(mask,'shield')){f.globalCompositeOperation='source-over';ink(f,'shield');}
    f.resetTransform();f.globalCompositeOperation='source-in';f.drawImage(original,0,0,SW,SH);
    g.drawImage(overlay,0,0);
    portraitCache.set(mask,result);
    if(portraitCache.size>24)portraitCache.delete(portraitCache.keys().next().value);
    return result;
  }
  const atlasFeet=[
    [101,202],[94,202],[96,201],[84,203],[89,205],[103,202],[108,200],[107,201]
  ];
  function paintWalkAtlas(g,x,y,w,h,index,phase){
    const row=(index+7)%8;
    const frame=Math.floor((((phase/TAU)%1+1)%1)*4);
    const [ax,ay]=atlasFeet[row],size=h*(SOLE-CROWN)/(H*193);
    // Anchor the original artwork to the same feet and height as the
    // articulated idle, using one fixed scale for every frame.
    const feetX=x+659*w/W,feetY=y+SOLE*h/H;
    g.drawImage(walkAtlas,frame*192,row*208,192,208,
      feetX-ax*size,feetY-ay*size,192*size,208*size);
  }
  function directional(g,x,y,w,h,mask,walk,direction,key,opts){
    const dx=+direction.x,dy=+direction.y,active=Number.isFinite(dx)&&Number.isFinite(dy)&&Math.hypot(dx,dy)>.05;
    let state=key&&typeof key==='object'?turns.get(key):null;
    let angle=active?(Math.atan2(dy,dx)-Math.PI/4+TAU)%TAU:state?.angle??0;
    const travelAngle=angle+Math.PI/4;
    const now=Number.isFinite(opts.time)?opts.time:performance.now();
    const speed=Number.isFinite(opts.motion)?bound(opts.motion,0,1):opts.velocity?bound(Math.hypot(+opts.velocity.x||0,+opts.velocity.y||0),0,1):1;
    const goal=walk?speed:0;
    if(!state&&key&&typeof key==='object'){state={angle,last:now-17,run:0,phase:0,capeLag:0,clothX:0,clothY:0,clothDrive:0,guard:0,idleAge:0};turns.set(key,state);}
    const explicit=Number.isFinite(opts.stridePhase);
    let amount=0,run=goal,phase=explicit?opts.stridePhase:now*.0093,capeLag=0,guard=walk?1:0,idleAge=0;
    let clothX=Math.cos(angle+Math.PI/4)*goal,clothY=Math.sin(angle+Math.PI/4)*goal,clothDrive=goal;
    if(state){
      const dt=bound(now-state.last,0,48),takeoff=state.run<.045&&goal>.1;
      amount=angleDelta(angle,state.angle);
      state.angle=(nudge(state.angle,state.angle+amount,dt,66)+TAU)%TAU;
      state.run=nudge(state.run,goal,dt,goal>state.run?67:96);
      state.guard=nudge(state.guard,walk?1:0,dt,walk?84:180);
      state.idleAge=walk||!opts.animateIdle||opts.walkSheet===false?0:state.idleAge+dt;
      guard=state.guard;idleAge=state.idleAge;
      state.capeLag=nudge(state.capeLag,Math.sin(amount),dt,128);
      state.clothX=nudge(state.clothX,clothX,dt,137);
      state.clothY=nudge(state.clothY,clothY,dt,137);
      state.clothDrive=nudge(state.clothDrive,clothDrive,dt,goal>state.clothDrive?151:325);
      clothX=state.clothX;clothY=state.clothY;clothDrive=state.clothDrive;
      if(takeoff&&!explicit)state.phase=.10;
      if(explicit)state.phase=opts.stridePhase%TAU;
      else if(goal>0||state.run>.002)state.phase=(state.phase+dt*(.0067+.0026*state.run))%TAU;
      state.last=now;angle=state.angle;run=state.run;phase=state.phase;capeLag=state.capeLag;
    }
    const slot=(angle/STEP+8)%8,nearest=Math.round(slot)%8;
    // Turn anticipation and weight shift are continuous, but paint only one
    // opaque pose. Fading two directions made an arbitrary diagonal look
    // permanently translucent and could briefly duplicate the equipment.
    let octant=nearest;
    if(state){
      const previous=state.octant;
      if(Number.isInteger(previous)&&Math.abs(angleDelta(slot*STEP,previous*STEP))<STEP*.58)octant=previous;
      state.octant=octant;
    }
    const combat=combatPose(opts.combat);
    if(combat){
      const m={phase,run,capeLag,clothX,clothY,clothDrive,guard,combat,air:now/1000,
        headingX:Math.cos(angle+Math.PI/4),headingY:Math.sin(angle+Math.PI/4),
        turn:bound(amount,-.65,.65),yaw:bound(angleDelta(slot*STEP,octant*STEP)/STEP,-.64,.64),
        travelX:Math.cos(travelAngle),travelY:Math.sin(travelAngle),
        stepSpan:Number.isFinite(opts.stepSpan)?opts.stepSpan:.77};
      const shownMask=combat.shieldAway?mask&~(1<<ids.indexOf('shield')):mask;
      paintOctant(g,x,y,w,h,octant,shownMask,m);
      return;
    }
    // Partial loadouts use the same bounding box, bones and eight-frame
    // cycle as the approved cloth hero. Equipped pieces are added over
    // that exact pose rather than switching to an older character asset.
    const mode=walk?'run':'idle',kit=mask&worldKit;
    const useArmor=(kit|1)===worldKit;
    if(!useArmor){

      if(state)state.atlasMoving=walk;
      const canDraw=walk?movementReady(movementAtlas.cloth.run):atlasReady(clothAtlas.idle);
      if(canDraw){paintMovementAtlas(g,x,y,w,h,octant,'cloth',mode,phase,idleAge,mask);return;}
      if(atlasReady(clothAtlas[mode])){paintClothFallback(g,x,y,w,h,octant,mode,phase,mask);return;}
    }
    if(useArmor&&(opts.walkSheet!==false||!contains(mask,'helmet'))){
      const canDraw=walk?movementReady(movementAtlas.armor.run):atlasReady(movementAtlas.armor.idle);
      if(canDraw){
        if(state)state.atlasMoving=walk;
        paintMovementAtlas(g,x,y,w,h,octant,'armor',mode,phase,idleAge,mask,opts.animateIdle);
        return;
      }
    }
    const sheet=walk&&kit===worldKit&&opts.walkSheet!==false&&
      atlasReady(walkAtlas);
    if(sheet){
      if(state)state.atlasMoving=true;
      paintWalkAtlas(g,x,y,w,h,octant,phase);
      return;
    }
    if(state?.atlasMoving){
      state.atlasMoving=false;
      // On release the feet settle straight into the existing idle pose.
      // Retain the independent cloth inertia and long-idle sword exercise.
      if(!walk){state.run=run=Math.min(run,.018);state.guard=guard=Math.min(guard,.030);}
    }
    // Arm exercises are rare: start only after twelve idle seconds,
    // then once per half-minute while remaining still.
    const gestureAge=idleAge-12000;
    const beat=gestureAge<0?-1:gestureAge%29800;
    const exercise=!walk&&run<=.018&&contains(mask,'sword')&&beat>0&&beat<1770?{
      load:ease(beat/650),sweep:ease((beat-725)/290),returning:ease((beat-1070)/700)
    }:null;
    const m={phase,run,capeLag,clothX,clothY,clothDrive,guard,exercise,air:now/1000,headingX:Math.cos(angle+Math.PI/4),
      headingY:Math.sin(angle+Math.PI/4),turn:bound(amount,-.65,.65),
      yaw:bound(angleDelta(slot*STEP,octant*STEP)/STEP,-.64,.64),
      travelX:Math.cos(travelAngle),travelY:Math.sin(travelAngle),
      stepSpan:Number.isFinite(opts.stepSpan)?opts.stepSpan:.77};
    paintOctant(g,x,y,w,h,octant,mask,m);
  }
  const api={
    ids,
    singleSpriteReady:()=>sourceReady()&&atlasReady(clothAtlas.idle)&&movementReady(movementAtlas.cloth.run)&&Boolean(window.dvWorldLoadout?.assetsReady()),
    // World pose: anchor at the same crown-to-sole height as old character.
    drawWorld(g,x,y,height,{equipped,facing='right',walking:walk=false,direction,turnKey,time,motion,velocity,stridePhase,stepSpan,walkSheet=true,animateIdle=false,combat=null}={}){
      if(!sourceReady()||!g||!height)return false;
      try{
        const mask=maskOf(equipped),r=height/(SOLE-CROWN),w=W*r,h=H*r;
        const left=x-659*r,top=y-SOLE*r;
        directional(g,left,top,w,h,mask,walk,direction||{x:facing==='left'?-1:1,y:1},turnKey,{time,motion,velocity,stridePhase,stepSpan,walkSheet,animateIdle,combat});
        return true;
      }catch{return false;}
    },
    drawPortrait(g,{equipped,width,height}={}){
      if(!sourceReady()||!g||!width||!height)return false;
      try{
        const mask=maskOf(equipped);
        // Scale only with the viewport, never with the equipped pieces.
        // The 8 px safety margin is shared by the sword tip and hair.
        const r=Math.min((width-16)/1076,(height-16)/1160);
        const x=width*.5-611*r,y=height*.5-595*r;
        g.imageSmoothingQuality='high';
        upright(g,inventoryPortrait(mask),x,y,W*r,H*r);
        return true;
      }catch{return false;}
    },
    draw(g,image,x,y,w,h,{equipped,facing='right'}={}){
      if(!sourceReady()||!g||!w||!h)return false;
      try{
        const b=renderBase(maskOf(equipped)),r=Math.min(w/W,h/H),sw=W*r,sh=H*r;
        const left=x+(w-sw)/2,top=y+h-sh;
        const pose=poseOf(image);
        if(pose>=0)walking(g,b,left,top,sw,sh,pose,facing);
        else upright(g,b,left,top,sw,sh);
        return true;
      }catch{return false;}
    }
  };
  window.dvGearArt=api;
  original.addEventListener('load',()=>window.dispatchEvent(new Event('dv-gear-art-ready')));
  original.src='gear/guardian-original-v19.webp';
})();
