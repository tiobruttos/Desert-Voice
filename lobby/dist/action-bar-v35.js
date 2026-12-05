'use strict';
(() => {
  const actionBar=document.querySelector('#actions'), level=document.querySelector('#action-level');
  const progress=document.querySelector('#action-xp-progress'), xpText=document.querySelector('#action-xp-count');
  const toggle=document.querySelector('#combat-options-toggle'), menu=document.querySelector('#combat-options');
  const options=[...menu.querySelectorAll('[data-combat-mode]')];
  const isMode=value=>value==='basic'||value==='skills'||value==='off';
  const labels={basic:'Só ataque básico',skills:'Ataque básico e habilidades',off:'Combate automático pausado'};
  let mode='off';
  function render(state={}){
    const safeLevel=Math.max(1,Math.floor(Number(state.level)||1));
    const next=Math.max(1,Math.floor(Number(state.next)||100));
    const xp=Math.max(0,Math.min(next,Math.floor(Number(state.xp)||0)));
    if(isMode(state.mode))mode=state.mode;
    const line=`Nível ${safeLevel}`,count=`XP: ${xp.toLocaleString('pt-BR')} / ${next.toLocaleString('pt-BR')}`;
    if(level.textContent!==line)level.textContent=line;
    if(xpText.textContent!==count)xpText.textContent=count;
    progress.max=next;progress.value=xp;progress.setAttribute('aria-valuetext',`${xp} de ${next} XP`);
    toggle.dataset.mode=mode;toggle.title=`Combate automático · Alt · ${labels[mode]}`;
    for(const button of options)button.setAttribute('aria-pressed',String(button.dataset.combatMode===mode));
  }
  function current(){return window.dvCombat?.getState?.()||{level:1,xp:0,next:100,mode};}
  function setMenu(open,focus=false){
    menu.hidden=!open;toggle.setAttribute('aria-expanded',String(open));
    if(focus)(open?options.find(b=>b.dataset.combatMode===mode):toggle)?.focus({preventScroll:true});
  }
  function isBlocked(){
    return window.dvSettings?.isOpen||window.dvEconomy?.isOpen||
       ['#inventory','#npc-dialog','#cover'].some(id=>{
        const region=document.querySelector(id);return region&&!region.hidden;
       })||Boolean(document.querySelector('dialog[open]'));
  }
  toggle.addEventListener('click',()=>{if(!isBlocked())setMenu(menu.hidden,true);});
  for(const button of options)button.addEventListener('click',()=>{
    if(isBlocked()){setMenu(false);return;}
    const value=button.dataset.combatMode;
    if(!isMode(value)||typeof window.dvCombat?.setMode!=='function')return;
    window.dvCombat.setMode(value);render(current());setMenu(false,true);
  });
  window.addEventListener('dv-combat-state',event=>render(event.detail||current()));
  window.addEventListener('dv-settings-mode',()=>{if(isBlocked())setMenu(false);});
  window.addEventListener('keydown',event=>{
    if(event.key==='Escape'&&!menu.hidden&&!isBlocked()){
      event.preventDefault();event.stopImmediatePropagation();setMenu(false,true);return;
    }
    if((event.code==='AltLeft'||event.code==='AltRight'||event.key==='Alt')&&!event.repeat&&!event.ctrlKey&&!event.metaKey&&!event.shiftKey&&!isBlocked()){
      event.preventDefault();event.stopImmediatePropagation();setMenu(menu.hidden,true);
    }
  },true);
  document.addEventListener('pointerdown',event=>{
    if(!menu.hidden&&!menu.contains(event.target)&&!toggle.contains(event.target))setMenu(false);
  },true);
  document.addEventListener('focusin',event=>{
    if(!menu.hidden&&!menu.contains(event.target)&&!toggle.contains(event.target))setMenu(false);
  });
  function mount(){
    const empty=actionBar.querySelector('.action-empty');
    if(empty&&actionBar.lastElementChild!==empty)actionBar.append(empty);
    render(current());
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
  render(current());
})();
