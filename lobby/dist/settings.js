'use strict';
(() => {
  const KEY='desert-voice.settings.v1', root=document.documentElement;
  const gear=document.querySelector('#open-settings'), config=document.querySelector('#settings-dialog');
  const actions=document.querySelector('#actions'), editor=document.querySelector('#settings-editor');
  const zoomField=document.querySelector('#settings-zoom'), motionField=document.querySelector('#settings-motion');
  const volumeField=document.querySelector('#settings-volume'), volumeValue=document.querySelector('#settings-volume-value');
  const announcement=document.querySelector('#settings-announcement');
  const hotkeys=['Q','E','1','2','3','4','B'];
  const clamp=(x,min,max)=>Math.max(min,Math.min(x,max));
  const safeNumber=(n,fallback)=>typeof n==='number'&&Number.isFinite(n)?n:fallback;
  const motionDefault=typeof matchMedia!=='function'||!matchMedia('(prefers-reduced-motion: reduce)').matches;
  const read=()=>{try{return JSON.parse(localStorage.getItem(KEY))||{};}catch{return {};}};
  const saved=read(), layout={};
  for(const key of hotkeys){
    const pos=saved.layout?.[key];
    if(Array.isArray(pos)&&pos.length===2&&pos.every(n=>typeof n==='number'&&Number.isFinite(n))){
      layout[key]=pos.map(n=>clamp(n,0,1));
    }
  }
  const prefs={
    zoom:[.9,1,1.16].includes(saved.zoom)?saved.zoom:1,
    volume:clamp(safeNumber(saved.volume,.55),0,1),
    cameraMotion:typeof saved.cameraMotion==='boolean'?saved.cameraMotion:motionDefault,
    layout
  };
  let draft=null,slots=[],drag=null,selected=null,swallowClick=false,swallowTimer=0,frame=0;
  const persist=()=>{try{localStorage.setItem(KEY,JSON.stringify(prefs));}catch{/* usable this session */}};
  const notify=()=>window.dispatchEvent(new Event('dv-settings-mode'));
  const positionStore=()=>draft||prefs.layout;
  function geometry(slot){
    const r=slot.getBoundingClientRect(), canvas=document.querySelector('canvas');
    const width=root.clientWidth||innerWidth,height=canvas?.clientHeight||root.clientHeight||innerHeight;
    const inset=6;
    return {r,inset,maxX:Math.max(0,width-r.width-inset*2),maxY:Math.max(0,height-r.height-inset*2)};
  }
  function render(){
    actions.classList.toggle('dv-independent',Boolean(Object.keys(positionStore()).length));
    for(const slot of slots){
      const pos=positionStore()[slot.dataset.layoutKey];
      // Slots remain in their original flex cells; remove only the last applied offsets for measurement.
      slot.style.removeProperty('--dv-x');
      slot.style.removeProperty('--dv-y');
      if(!pos)continue;
      const {r,inset,maxX,maxY}=geometry(slot);
      slot.style.setProperty('--dv-x',`${inset+pos[0]*maxX-r.left}px`);
      slot.style.setProperty('--dv-y',`${inset+pos[1]*maxY-r.top}px`);
    }
  }
  function schedule(){
    if(frame)return;
    frame=requestAnimationFrame(()=>{frame=0;render();});
  }
  function select(slot){
    if(selected!==slot){
      selected?.classList.remove('dv-selected');
      selected=slot;
      selected?.classList.add('dv-selected');
    }
    if(slot)announcement.textContent=`${slot.getAttribute('aria-label')||slot.dataset.layoutKey} selecionado.`;
  }
  function mount(){
    slots=[...actions.querySelectorAll('.slot')].slice(0,7);
    slots.forEach((slot,i)=>{slot.dataset.layoutKey=hotkeys[i];if(draft)slot.setAttribute('aria-describedby','settings-layout-help');});
    render();
  }
  function toLayout(slot,x,y){
    const {inset,maxX,maxY}=geometry(slot);
    draft[slot.dataset.layoutKey]=[
      maxX?clamp((x-inset)/maxX,0,1):0,
      maxY?clamp((y-inset)/maxY,0,1):0
    ];
    render();
  }
  function present(){
    zoomField.value=String(prefs.zoom);
    motionField.checked=prefs.cameraMotion;
    volumeField.value=String(Math.round(prefs.volume*100));
    volumeValue.value=volumeField.value+'%';
  }
  function open(){
    if(config.open||draft)return;
    present();
    config.showModal();gear.setAttribute('aria-expanded','true');
    notify();
  }
  function begin(){
    if(slots.length!==7)mount();
    if(slots.length!==7){announcement.textContent='A barra de ações ainda está carregando.';return;}
    draft={...prefs.layout};
    editor.hidden=false;
    gear.disabled=true;
    root.classList.add('dv-layout-edit');
    slots.forEach(slot=>slot.setAttribute('aria-describedby','settings-layout-help'));
    config.close();gear.setAttribute('aria-expanded','false');
    render();
    slots[0]?.focus({preventScroll:true});select(slots[0]);
    notify();
  }
  function end(save){
    if(!draft)return;
    if(save){prefs.layout=draft;persist();}
    draft=null;drag=null;select(null);
    root.classList.remove('dv-layout-edit');
    slots.forEach(slot=>slot.removeAttribute('aria-describedby'));
    gear.disabled=false;editor.hidden=true;
    render();open();
    announcement.textContent=save?'Posições salvas neste navegador.':'Alterações de posição descartadas.';
  }
  function suppress(event){event.preventDefault();event.stopImmediatePropagation();}
  function getSlot(event){return event.target.closest?.('.slot[data-layout-key]');}
  actions.addEventListener('pointerdown',event=>{
    const slot=getSlot(event);
    if(!draft||!slot)return;
    suppress(event);
    if(drag||event.button!==0)return;
    slot.focus({preventScroll:true});select(slot);
    const rect=slot.getBoundingClientRect(), key=slot.dataset.layoutKey;
    drag={slot,key,id:event.pointerId,dx:event.clientX-rect.left,dy:event.clientY-rect.top,
      sx:event.clientX,sy:event.clientY,old:draft[key],moved:false};
    try{slot.setPointerCapture(event.pointerId);}catch{/* window still sees a release */}
  },true);
  window.addEventListener('pointermove',event=>{
    if(!draft||drag?.id!==event.pointerId)return;
    if(Math.hypot(event.clientX-drag.sx,event.clientY-drag.sy)<3&&!drag.moved)return;
    drag.moved=true;
    toLayout(drag.slot,event.clientX-drag.dx,event.clientY-drag.dy);
    suppress(event);
  },true);
  function release(event){
    if(!draft||drag?.id!==event.pointerId)return;
    const {slot,key,old}=drag;drag=null;
    if(event.type==='pointercancel'){
      if(old)draft[key]=old;else delete draft[key];
      render();
    }
    swallowClick=true;window.clearTimeout(swallowTimer);
    swallowTimer=window.setTimeout(()=>{swallowClick=false;},360);
    try{if(slot.hasPointerCapture(event.pointerId))slot.releasePointerCapture(event.pointerId);}catch{/* already released */}
    suppress(event);
  }
  window.addEventListener('pointerup',release,true);
  window.addEventListener('pointercancel',release,true);
  actions.addEventListener('click',event=>{
    if(!(draft||swallowClick)||!getSlot(event))return;
    if(draft)select(getSlot(event));
    swallowClick=false;suppress(event);
  },true);
  actions.addEventListener('dblclick',event=>{
    if(draft&&getSlot(event))suppress(event);
  },true);
  actions.addEventListener('focusin',event=>{if(draft&&getSlot(event))select(getSlot(event));});
  window.addEventListener('keydown',event=>{
    if(!draft)return;
    if(event.key==='Escape'){suppress(event);end(false);return;}
    const slot=getSlot(event);
    if(!slot)return;
    if(event.key==='Enter'||event.key===' '){suppress(event);select(slot);return;}
    const direction={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[event.key];
    if(!direction)return;
    suppress(event);select(slot);
    const rect=slot.getBoundingClientRect(),amount=event.shiftKey?18:5;
    toLayout(slot,rect.left+direction[0]*amount,rect.top+direction[1]*amount);
  },true);
  gear.addEventListener('click',open);
  config.addEventListener('close',()=>{
    if(config.open)return;
    gear.setAttribute('aria-expanded','false');
    if(!draft){gear.focus({preventScroll:true});notify();}
  });
  config.addEventListener('click',event=>{if(event.target===config)config.close();});
  document.querySelector('#close-settings').addEventListener('click',()=>config.close());
  document.querySelector('#start-layout').addEventListener('click',begin);
  document.querySelector('#save-layout').addEventListener('click',()=>end(true));
  document.querySelector('#cancel-layout').addEventListener('click',()=>end(false));
  document.querySelector('#reset-layout').addEventListener('click',()=>{
    if(!draft)return;
    draft={};render();announcement.textContent='Posições originais restauradas. Salve para aplicar.';
  });
  zoomField.addEventListener('change',()=>{
    const value=Number(zoomField.value);
    if([.9,1,1.16].includes(value))prefs.zoom=value;
    persist();window.dispatchEvent(new Event('dv-settings-change'));
  });
  motionField.addEventListener('change',()=>{
    prefs.cameraMotion=motionField.checked;persist();window.dispatchEvent(new Event('dv-settings-change'));
  });
  volumeField.addEventListener('input',()=>{
    prefs.volume=clamp(Number(volumeField.value)/100,0,1);
    volumeValue.value=volumeField.value+'%';persist();window.dispatchEvent(new Event('dv-settings-change'));
  });
  addEventListener('resize',schedule);window.visualViewport?.addEventListener('resize',schedule);
  document.addEventListener('DOMContentLoaded',mount,{once:true});
  window.dvSettings={
    get isOpen(){return config.open||Boolean(draft);},
    get zoom(){return prefs.zoom;},
    get volume(){return prefs.volume;},
    get cameraMotion(){return prefs.cameraMotion;},
    mount
  };
})();
