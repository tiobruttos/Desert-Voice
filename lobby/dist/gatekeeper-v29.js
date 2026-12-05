'use strict';
(() => {
  const paths=['base','arm','key'];
  const loaded=Object.fromEntries(paths.map(part=>{
    const image=new Image();
    image.src='gatekeeper-'+part+'-v29.webp';
    return [part,image];
  }));
  // Measured against the static-approved sprite canvas, normalized for any size.
  const elbow=[0.384181,0.442623], grip=[0.183616,0.370902];
  const ease=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
  const api={
    draw(g,x,y,w,h,time=performance.now()){
      if(!g||!(w>0&&h>0)||!paths.every(k=>loaded[k].complete&&loaded[k].naturalWidth>0))return false;
      const t=Number.isFinite(time)?time*.001:0;
      // His boots and body stay planted. A small checking gesture raises the
      // forearm from its own elbow; the key has a separate pendulum at the grip.
      const loop=((t+.65)%4.35+4.35)%4.35;
      const armBeat=ease((loop-.75)/.52)*ease((2.57-loop)/.70);
      const forearm=1*(.026*Math.sin(t*2.1)+.29*armBeat);
      const after=loop-1.49;
      const jiggle=(after>0&&after<1.9)?Math.sin(after*11)*Math.exp(-after*2.65)*ease(after/.14):0;
      const keyLag=-.36*forearm+.09*Math.sin(t*2.15+.7)+.21*jiggle;
      const ex=w*elbow[0],ey=h*elbow[1],gx=w*grip[0],gy=h*grip[1];
      g.save();g.translate(x,y);g.drawImage(loaded.base,0,0,w,h);
      g.translate(ex,ey);g.rotate(forearm);
      g.save();g.translate(gx-ex,gy-ey);g.rotate(keyLag);
      g.drawImage(loaded.key,-gx,-gy,w,h);g.restore();
      g.drawImage(loaded.arm,-ex,-ey,w,h);
      g.restore();
      return true;
    }
  };
  window.dvGatekeeper=Object.freeze(api);
})();
