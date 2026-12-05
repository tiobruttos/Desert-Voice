'use strict';
(() => {
  const LEFT=-240,TOP=205,W=1440,H=1000, T=2*Math.PI;
  // Surveyed against the same map coordinates as building feet and collisions.
  const ring=[[276,318],[445,330],[630,329],[827,343],[928,455],[927,641],
    [945,794],[876,936],[740,1014],[530,1050],[340,1049],[152,1035],
    [53,964],[25,808],[61,629],[131,480],[173,369]];
  const lanes=[
    {p:ring,closed:true,w:59,s:35},
    {p:[[279,230],[281,274],[276,318]],w:66,s:39},
    {p:[[122,294],[135,325],[173,369]],w:36,s:23},
    {p:[[827,343],[812,316],[804,278]],w:40,s:23},
    {p:[[61,629],[50,667],[15,696],[-63,702],[-128,687]],w:37,s:26},
    {p:[[927,641],[971,649],[1039,672],[1127,659]],w:45,s:27},
    {p:[[53,964],[16,977],[-49,994]],w:47,s:26},
    {p:[[340,1049],[333,1080],[302,1120]],w:33,s:24},
    {p:[[876,936],[945,966],[1016,1058],[1035,1103]],w:39,s:25},
    {p:[[876,936],[810,895],[751,869]],w:36,s:27}
  ];
  let roadCanvas;
  const prng=initial=>()=>((initial=Math.imul(initial,1664525)+1013904223>>>0)/4294967296);
  const mix=(a,b,t)=>a+(b-a)*t;
  const mod=(x,y)=>((x%y)+y)%y;
  function spline({p,closed}){
    const a=[],n=p.length,get=i=>p[closed?mod(i,n):Math.max(0,Math.min(n-1,i))];
    for(let i=0;i<n-(closed?0:1);i++){
      const A=get(i-1),B=get(i),C=get(i+1),D=get(i+2);
      const steps=Math.max(2,Math.ceil(Math.hypot(C[0]-B[0],C[1]-B[1])/6));
      for(let j=0;j<steps;j++){
        const t=j/steps,z=t*t,u=t*z;
        a.push(B.map((v,k)=>.5*(2*v+(-A[k]+C[k])*t+(2*A[k]-5*v+4*C[k]-D[k])*z+(-A[k]+3*v-3*C[k]+D[k])*u)));
      }
    }
    a.push(closed?a[0]:p.at(-1));
    return a;
  }
  const points=lanes.map(spline);
  function stroke(g,p,w,style){
    g.strokeStyle=style;g.lineWidth=w;g.lineJoin=g.lineCap='round';g.beginPath();
    p.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));
    g.stroke();
  }
  function layShoulder(g,p,width,tint,closed,dither){
    g.fillStyle=tint;
    g.beginPath();
    for(const sign of [1,-1]){
      for(let j=0;j<p.length;j++){
        const i=sign===1?j:p.length-1-j;
        const [x,y]=p[i],a=p[Math.max(0,i-1)],b=p[Math.min(p.length-1,i+1)];
        const t=Math.atan2(b[1]-a[1],b[0]-a[0])+Math.PI*.5;
        const edge=Math.min(i,p.length-1-i);
        const end=closed?1:Math.min(1,.22+edge*.36);
        const bump=end*(width*.5+Math.sin(i*1.64)*dither+Math.sin(i*.47)*2);
        const X=x+Math.cos(t)*bump*sign,Y=y+Math.sin(t)*bump*sign;
        if(sign===1&&j===0)g.moveTo(X,Y);else g.lineTo(X,Y);
      }
    }
    g.closePath();g.fill(closed?'evenodd':'nonzero');
  }
  function dust(g,x,y,rx,ry,tone){
    g.save();g.translate(x,y);g.scale(rx,ry);
    const grd=g.createRadialGradient(0,0,.13,0,0,1);
    grd.addColorStop(0,tone);grd.addColorStop(.58,tone.slice(0,7)+'86');grd.addColorStop(1,tone.slice(0,7)+'00');
    g.fillStyle=grd;g.fillRect(-1,-1,2,2);g.restore();
  }
  const aprons=[
    [452,455,280,127,'#b38f63bd'],[398,780,305,99,'#b99569c1'],
    [584,904,232,119,'#b08d61dd'],[258,899,205,102,'#b79063d9'],
    [760,573,132,149,'#b4956dbb'],[195,627,138,201,'#a98757ca'],
    [647,411,224,100,'#bb987294'],[295,374,159,80,'#bb9773b8'],
    [355,1100,175,79,'#ac8e59c4'],[652,1132,198,62,'#b49a61c4'],
    [97,825,89,169,'#ab8e56cb'],[1065,804,108,161,'#b2975bc6'],
    [980,571,49,94,'#ad854cbb'],[56,1046,158,63,'#b99661c6']
  ];
  function tile(g,r,x,y,sw,sh,col,opacity){
    const ls=x+r()*2.3,rs=x+sw-r()*2.2;
    const top=y+(r()-.5)*2,bottom=y+sh+(r()-.5)*2;
    const bevel=1.3+r()*1.2;
    g.beginPath();g.moveTo(ls+bevel,top);g.lineTo(rs-bevel,top);
    g.quadraticCurveTo(rs+1,top,rs+1,top+2);g.lineTo(rs,bottom-bevel);
    g.quadraticCurveTo(rs-1,bottom+1,rs-3,bottom);
    g.lineTo(ls+bevel,bottom);g.quadraticCurveTo(ls-1,bottom,ls,bottom-bevel);
    g.lineTo(ls-1,top+bevel);g.quadraticCurveTo(ls-1,top+.1,ls+bevel,top);g.closePath();
    g.globalAlpha=opacity;g.fillStyle=col;g.fill();
    g.lineWidth=.65;g.strokeStyle='#79533c';g.stroke();
    for(let i=0;i<4;i++){g.fillStyle=i%2?'#f3d4ad58':'#7c68404d';g.fillRect(ls+1+r()*Math.max(1,rs-ls-3),top+1+r()*Math.max(1,bottom-top-3),.75+r(),.47+r()*.35);}
    g.beginPath();g.moveTo(ls+1,top+bevel);g.lineTo(ls+bevel+.8,top+.85);
    g.lineTo(rs-2,top+.85);g.strokeStyle='#ffe6b1';g.globalAlpha=opacity*.65;g.stroke();g.globalAlpha=1;
  }
  function build(){
    if(roadCanvas)return roadCanvas;
    const canvas=document.createElement('canvas');canvas.width=W*2;canvas.height=H*2;
    const r=prng(934271),g=canvas.getContext('2d');
    g.scale(2,2);g.translate(-LEFT,-TOP);
    for(const a of aprons)dust(g,...a);
    for(let i=0;i<15500;i++){
      const a=aprons[i%aprons.length],theta=r()*T,d=Math.sqrt(r())*.95;
      const x=a[0]+a[2]*Math.cos(theta)*d,y=a[1]+a[3]*Math.sin(theta)*d;
      const s=.35+r()*2.45;g.fillStyle=(i%3===0?'#644c2a25':i%3===1?'#f1c69738':'#8a613129');
      g.fillRect(x,y,s,s*(.4+r()*.34));
    }
    // Eroded curb and ochre bedding keep the track set into the soil.
    points.forEach((p,i)=>{
      const {w,closed}=lanes[i];
      stroke(g,p,w+23,'#9b794021');
      layShoulder(g,p,w+13,'#805b362b',closed,2.8);
      layShoulder(g,p,w+5,'#aa85545c',closed,2.3);
      layShoulder(g,p,w-1,'#b9936f75',closed,1.6);
      layShoulder(g,p,w-14,'#ceaf8b66',closed,2.3);
    });
    const stone=['#c6a381','#c1a385','#b79873','#d2b395','#c1a487','#b09b80','#d2b89b','#a5856b','#bda88e','#c3a27c'];
    // Hand-laid irregular setts are laid transversely. Stagger their joints at
    // each bend; colors and tiny chipped edges break the regularity.
    points.forEach((p,i)=>{
      const {w}=lanes[i],cols=i===0?4:i===1?4:3;let carried=0,row=0;
      for(let j=1;j<p.length-1;j++){
        const [x,y]=p[j],last=p[j-1],next=p[j+1];
        carried+=Math.hypot(x-last[0],y-last[1]);
        const theta=Math.atan2(next[1]-last[1],next[0]-last[0]);
        const slope=Math.abs(Math.sin(theta)),step=mix(8.2,12.4,slope);
        if(carried<step)continue;
        carried-=step;row++;
        g.save();g.translate(x,y);g.rotate(theta+Math.PI*.5+(r()-.5)*.08);
        const visualWidth=mix(w*.79,w*.91,slope)*(i?Math.min(1,.49+Math.min(j,p.length-1-j)*.16):1);
        const blockW=visualWidth/cols,odd=row%2!==0;
        for(let k=0;k<cols+(odd?1:0);k++){
          const a=k*blockW-visualWidth/2-(odd?blockW/2:0);
          const start=Math.max(a,-visualWidth/2)+(r()-.5)*2.7;
          const end=Math.min(a+blockW,visualWidth/2)+(r()-.5)*2.7;
          if(end-start<3||r()<.075)continue;
          tile(g,r,start,-step*.49,end-start,step*.76,stone[Math.floor(r()*stone.length)],.46+r()*.34);
        }
        g.restore();
        if(j%3===0){
          for(const side of [-1,1]){
            const loose=w*.51+r()*12;
            const xx=x+Math.cos(theta+Math.PI*.5)*loose*side,yy=y+Math.sin(theta+Math.PI*.5)*loose*side;
            if(r()<.27){
              g.globalAlpha=.36;g.fillStyle='#534625';g.beginPath();g.ellipse(xx,yy,3.2,1.1,theta,0,T);g.fill();
              g.strokeStyle=r()<.5?'#756e3c':'#a49458';g.lineWidth=.83;g.beginPath();
              for(let b=-1;b<2;b++){g.moveTo(xx+b,yy);g.quadraticCurveTo(xx+b*1.2,yy-3,xx+b*3+1,yy-3-r()*3.5);}
              g.stroke();g.globalAlpha=1;
            }else if(r()<.61){g.fillStyle='#ecce9f8c';g.fillRect(xx,yy,1+r()*2,.7+r());}
          }
        }
      }
    });
    roadCanvas=canvas;return canvas;
  }
  window.dvPlazaRoute={left:LEFT,top:TOP,w:W,h:H,build,
    overview:points.map((p,i)=>({width:lanes[i].w,points:p.filter((_,j)=>j%4===0||j===p.length-1)}))};
})();
