'use strict';
(() => {
  const PI = Math.PI, TAU = PI * 2;
  const clamp = t => Math.min(1, Math.max(0, t));
  const ease = t => { t = clamp(t); return t*t*(3-2*t); };
  const shieldArt = new Image();
  shieldArt.src = 'gear/first-shield.webp';
  const ready = () => shieldArt.complete && shieldArt.naturalWidth > 0;
  function line(g, path, color, width) {
    g.beginPath();
    path(g);
    g.strokeStyle = color; g.lineWidth = width;
    g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke();
  }
  function dot(g,x,y,r,color) {
    g.fillStyle=color; g.beginPath();g.arc(x,y,r,0,TAU);g.fill();
  }
  function star(g,x,y,r,t,color) {
    g.save();g.translate(x,y);g.rotate(t);g.beginPath();
    g.moveTo(-r,0);g.lineTo(-r*.23,-r*.22);g.lineTo(0,-r);
    g.lineTo(r*.23,-r*.22);g.lineTo(r,0);g.lineTo(r*.23,r*.22);
    g.lineTo(0,r);g.lineTo(-r*.23,r*.22);g.closePath();g.fillStyle=color;g.fill();g.restore();
  }
  function trace(g, a, b, f) {
    const count=18;
    for(let i=0;i<=count;i++){
      const [x,y]=f(a+(b-a)*i/count);
      if(i===0)g.moveTo(x,y);else g.lineTo(x,y);
    }
  }
  function slash(g,{x,y,u,angle,age,duration,side=1,fire=false}) {
    if(age<0||age>=duration||!u)return;
    const p=age/duration,s=Math.sign(side)||1;
    const sweep=ease((p-.17)/.53);
    const tail=Math.max(0,sweep-(fire?.60:.40));
    const fx=Math.cos(angle),fy=Math.sin(angle),rx=-fy,ry=fx;
    const path = fire
      ? q => {
        const k=(q-.5)*2.52*s;
        return [fx*Math.cos(k)*.90+rx*Math.sin(k)*.98,
          fy*Math.cos(k)*.90+ry*Math.sin(k)*.98-.53+.045*Math.sin(q*PI)];
      }
      : q => {
        const lateral=s*(.96*(.5-q)+.20*Math.sin(PI*q));
        const forward=.24+.45*Math.sin(q*PI*.88);
        return [fx*forward+rx*lateral,fy*forward+ry*lateral-1.12+.88*q];
      };
    if(sweep>tail+.005){
      g.save();g.translate(x,y);g.scale(u,u);
      g.globalAlpha*=ease((p-.12)/.14)*(1-ease((p-.67)/.33));
      const draw = c => trace(c,tail,sweep,path);
      const hot=fire?'#ffdf9c':'#fff6d3';
      line(g,draw,fire?'#b02b2048':'#f5b35f24',fire?.32:.16);
      line(g,draw,fire?'#eb572147':'#feac3970',fire?.23:.105);
      line(g,draw,fire?'#ff903ad8':'#fad481b0',fire?.11:.070);
      line(g,draw,hot,fire?.035:.026);
      const [ax,ay]=path(sweep);
      star(g,ax,ay,fire?.067:.039,PI*.25,hot);
      g.restore();
    }
    if(fire&&p>.29){
      g.save();g.translate(x,y);g.scale(u,u);
      const progress=clamp((p-.29)/.71);
      for(let i=0;i<19;i++){
        const seed=((i*73+13)%101)/101,k=((i*47+50)%103)/103;
        const q=seed*Math.min(1,sweep+.08),[px,py]=path(q);
        const drift=.12+(i%4)*.031;
        const a=clamp(1-progress*(1.05+k*.34)-seed*.20);
        if(!a)continue;
        g.globalAlpha=a*.86;
        const tx=px*(1+drift*progress),ty=py-.22*progress-.18*k*progress;
        if(i%6===0)star(g,tx,ty,.020+.012*k,k+progress*2,'#ffcf77');
        else dot(g,tx,ty,.007+.012*k,i%2?'#ffa54a':'#fa612b');
      }
      g.restore();
    }
  }
  function shieldFace(g,w,h){
    if(ready()){
      g.drawImage(shieldArt,-w*.50,-h*.50,w,h);
      return;
    }
    g.beginPath();g.moveTo(-w*.50,-h*.32);g.quadraticCurveTo(0,-h*.32,0,-h*.50);
    g.quadraticCurveTo(w*.26,-h*.30,w*.50,-h*.32);g.lineTo(w*.43,h*.08);
    g.quadraticCurveTo(w*.37,h*.35,0,h*.50);g.quadraticCurveTo(-w*.37,h*.35,-w*.43,h*.08);g.closePath();
    g.fillStyle='#274068';g.fill();g.lineWidth=h*.035;g.strokeStyle='#e6ad53';g.stroke();
    line(g,c=>{c.moveTo(0,-h*.22);c.lineTo(0,h*.26);c.moveTo(-w*.24,-h*.06);c.lineTo(w*.24,-h*.06);},'#f4c570',h*.048);
  }
  function shield(g,{x,y,u,angle,phase}){
    if(!u||phase<0||phase>1)return;
    const p=clamp(phase),fx=Math.cos(angle),fy=Math.sin(angle),rx=-fy,ry=fx;
    g.save();g.translate(x,y);g.scale(u,u);
    const going=p<.5?1:-1;
    const height=-.52-.19*Math.sin(p*PI),spin=p*TAU*1.55;
    g.globalAlpha*=.87+.13*Math.sin(p*PI);
    g.save();g.translate(0,height);g.rotate((fy*.12+Math.sin(spin)*.20)*going);
    for(let i=3;i>=1;i--){
      g.save();g.translate(-fx*i*.095*going,-fy*i*.095*going);
      g.globalAlpha*=.12*(4-i)/3;g.rotate(-.13*i);
      shieldFace(g,.40,.57);g.restore();
    }
    g.scale(.60+.40*Math.abs(Math.cos(spin)),1);
    g.shadowColor='#82defba0';g.shadowBlur=9;
    shieldFace(g,.45,.63);g.restore();
    for(let i=0;i<5;i++){
      const k=i/5,q=(i%2?1:-1)*(.05+k*.14);
      star(g,-fx*k*.31*going+rx*q,height-fy*k*.31*going+ry*q,.026-k*.010,spin,'#b7eaff');
    }
    g.restore();
  }
  function dash(g,{x,y,u,angle,phase}){
    if(!u||phase<0||phase>1)return;
    const p=clamp(phase),grow=ease(p/.32),alpha=(.5+.5*grow)*(1-ease((p-.78)/.22));
    const fx=Math.cos(angle),fy=Math.sin(angle),rx=-fy,ry=fx,front=.52+.42*grow;
    g.save();g.translate(x,y);g.scale(u,u);g.globalAlpha*=alpha;
    const h=.74+grow*.59,w=h*.70;
    g.save();g.translate(fx*front,fy*front-.54);g.rotate(.18*fx);
    const shine=g.createRadialGradient(0,0,.08,0,0,h*.67);
    shine.addColorStop(0,'#6ef6f846');shine.addColorStop(.73,'#79d9ff2b');shine.addColorStop(1,'#79d9ff00');
    g.fillStyle=shine;g.beginPath();g.arc(0,0,h*.67,0,TAU);g.fill();
    const glow=c=>{c.moveTo(-w*.58,-h*.36);c.quadraticCurveTo(0,-h*.39,0,-h*.58);c.quadraticCurveTo(w*.29,-h*.35,w*.58,-h*.36);c.quadraticCurveTo(w*.56,h*.35,0,h*.57);c.quadraticCurveTo(-w*.56,h*.35,-w*.58,-h*.36);};
    line(g,glow,'#77ddff77',.07);line(g,glow,'#d5f7ffbf',.017);
    shieldFace(g,w,h);g.restore();
    for(let i=0;i<9;i++){
      const k=(i-4)*.155,t=.3+(i%3)*.13;
      const sx=fx*front+rx*k,sy=fy*front+ry*k-.47-(i%3)*.16;
      const a=.07+.18*(1-Math.abs(i-4)/5);
      line(g,c=>{c.moveTo(sx,sy);c.lineTo(sx-fx*t,sy-fy*t);},'rgba(169,238,255,'+a+')',.026);
    }
    g.restore();
  }
  function buff(g,{x,y,u,age,remaining}){
    if(!u||remaining<=0)return;
    const a=ease(age/.25)*(Number.isFinite(remaining)?ease(remaining/.45):1);
    if(a<=0)return;
    g.save();g.translate(x,y-u*.49);g.scale(u,u);g.globalAlpha*=a;
    const shine=g.createRadialGradient(-.12,-.18,.15,0,0,.62);
    shine.addColorStop(0,'#e3dc7c08');shine.addColorStop(.72,'#96e3ff19');shine.addColorStop(.91,'#d8ed974d');shine.addColorStop(1,'#ffeab33f');
    g.fillStyle=shine;g.beginPath();g.ellipse(0,0,.58,.64,0,0,TAU);g.fill();
    line(g,c=>c.ellipse(0,0,.58,.64,0,0,TAU),'#edeb9eb0',.021);
    line(g,c=>c.ellipse(0,.46,.56,.14,0,0,TAU),'#e4cc6e77',.014);
    line(g,c=>c.ellipse(0,0,.58,.64,0,3.70,5.24),'#fbf8cadc',.024);
    for(let i=0;i<8;i++){
      const t=age*(.75+i*.014)+i*TAU/8;
      const px=Math.cos(t)*(.44+(i%3)*.065),py=Math.sin(t)*(.47+(i%2)*.105);
      const k=.65+.35*Math.sin(t*2+i);
      star(g,px,py,.030+.012*k,t*.55,i%3===0?'#ecfcff':'#fff1a8');
      dot(g,px-.035*Math.cos(t),py-.042*Math.sin(t),.008,'#ffeca080');
    }
    g.restore();
  }
  function stun(g,{x,y,u,age}){
    if(!u)return;
    g.save();g.translate(x,y-u*1.06);g.scale(u,u);g.globalAlpha*=.9;
    line(g,c=>c.ellipse(0,0,.26,.075,0,0,TAU),'#ffe278a0',.015);
    for(let i=0;i<3;i++){
      const t=age*4+i*TAU/3;
      star(g,Math.cos(t)*.28,Math.sin(t)*.07,.044,t*.5,i===1?'#fff8c3':'#ffd26d');
    }
    g.restore();
  }
  window.dvGuardianFx=Object.freeze({slash,shield,dash,buff,stun});
})();
