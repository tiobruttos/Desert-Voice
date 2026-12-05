'use strict';
(() => {
  const names={
    helmet:'Capacete',chest:'Peitoral',pants:'Calças',gloves:'Luvas',boots:'Botas',
    necklace:'Colar',ring:'Anel',earrings:'Brincos',cape:'Capa',sword:'Espada',shield:'Escudo'
  };
  const extras={sword:'Mão direita',shield:'Mão esquerda'};
  const slotAbbreviations={helmet:'Elmo',chest:'Peito',earrings:'Brinco'};
  const SIZE=18,KEY='desert-voice.loadout.v1';
  const inventory=document.querySelector('#inventory'), grid=inventory.querySelector('.inv-grid');
  const status=document.querySelector('#loadout-status'), info=document.querySelector('#loadout-selection');
  const unequipButton=document.querySelector('#loadout-remove'), equipButton=document.querySelector('#loadout-equip');
  const clearButton=document.querySelector('#loadout-clear'), bagTab=document.querySelector('#tab-bag');
  const figure=document.querySelector('#loadout-figure'), hero=figure.querySelector('img');
  const preview=figure.querySelector('canvas'), staging=document.createElement('canvas');
  let portraitKey=null;
  const known=id=>typeof id==='string'&&Object.hasOwn(names,id);
  const potionNames=['Poção de vida','Poção de mana'];
  const vaultPane=document.querySelector('#bank-vault'), vaultGrid=document.querySelector('#vault-slots');
  const vaultStatus=document.querySelector('#vault-status'), vaultTransfer=document.querySelector('#vault-transfer');
  const bagPotions=['#red-slot','#blue-slot'].map(sel=>document.querySelector(sel));
  const vaultPotions=[...vaultGrid.querySelectorAll('[data-potion-side]')];
  bagPotions.forEach((el,i)=>{el.dataset.potionSide='bag';el.dataset.potionIndex=String(i);});
  let saved={};try{saved=JSON.parse(localStorage.getItem(KEY))??{};}catch{}
  const seen=new Set();
  const hydrate=items=>Array.from({length:SIZE},(_,index)=>{
    const item=items?.[index];
    if(!known(item)||seen.has(item))return null;
    seen.add(item);return item;
  });
  const bag=hydrate(saved.bag),vault=hydrate(saved.vault);
  const rack=kind=>kind==='vault'?vault:bag;
  let selection=null, dragged=false, suppressClickUntil=0,lastPress=null, bankApi=null;
  const isEquipped=id=>known(id)&&!bag.includes(id)&&!vault.includes(id);
  const canUse=target=>target&&(!['vault','potion'].includes(target.kind)||Boolean(bankApi));
  const same=(a,b)=>a&&b&&a.kind===b.kind&&a.id===b.id&&a.index===b.index&&a.side===b.side;
  function store(){
    try{localStorage.setItem(KEY,JSON.stringify({bag,vault}));}catch{/* Session stays available */}
    render();drawFigure();window.dispatchEvent(new Event('dv-loadout-change'));
  }
  function select(target){
    if(same(target,selection)){
      selection=null;
    }else selection=target;
    render();
  }
  function report(message){status.textContent=bankApi?'':message;vaultStatus.textContent=bankApi?message:'';}
  function pickSlot(id,index,el,kind=id?'gear':'bag'){return {id,index,kind,el};}
  const slotSelector='[data-gear],[data-bag-index],[data-vault-index],[data-potion-index]';
  function fromElement(element){
    if(!element)return null;
    if(element.dataset.gear)return pickSlot(element.dataset.gear,undefined,element);
    if(element.dataset.bagIndex!==undefined)return pickSlot(undefined,Number(element.dataset.bagIndex),element);
    if(element.dataset.vaultIndex!==undefined)return pickSlot(undefined,Number(element.dataset.vaultIndex),element,'vault');
    if(element.dataset.potionIndex!==undefined)return {kind:'potion',side:element.dataset.potionSide,index:Number(element.dataset.potionIndex),el:element};
    return null;
  }
  function gearItem(target){
    if(!target||target.kind==='potion')return null;
    return target.kind==='gear'?isEquipped(target.id)?target.id:null:rack(target.kind)[target.index]||null;
  }
  function count(target){return target?.kind==='potion'?bankApi?.count(target.index,target.side)??0:0;}
  function move(destination){
    const origin=selection,item=gearItem(origin);
    if(!destination||!origin||!canUse(destination))return;
    if(same(origin,destination)){select(null);return;}
    if(origin.kind==='potion'){
      if(destination.kind!=='potion'||origin.side===destination.side||origin.index!==destination.index){
        report('Escolha o espaço da mesma poção no outro painel.');return;
      }
      const n=bankApi.transfer(origin.index,origin.side);
      selection=null;render();
      report(n?((n===1?'1 poção movida.':n+' poções movidas.')+
        (count(origin)?' O destino atingiu o limite.':'')):'Não há poções ou espaço disponível no destino.');
      return;
    }
    if(!item)return;
    if(destination.kind==='potion'){report('Esse espaço é reservado para poções.');return;}
    if(destination.kind==='gear'){
      if(destination.id!==item){report(`${names[item]} só pode ser equipado no próprio espaço.`);return;}
      if(origin.kind==='gear'){select(null);return;}
      if(origin.kind==='vault'){report('Retire o equipamento do baú antes de equipar.');return;}
      rack(origin.kind)[origin.index]=null;
      selection=null;store();report(`${names[item]} equipado.`);return;
    }
    const targetRack=rack(destination.kind),index=destination.index;
    if(!Number.isInteger(index)||index<0||index>=SIZE)return;
    if(origin.kind==='gear'){
      if(targetRack[index]){report('Esse espaço já está ocupado. Escolha um espaço vazio.');return;}
      targetRack[index]=item;
    }else{
      const sourceRack=rack(origin.kind);
      [targetRack[index],sourceRack[origin.index]]=[sourceRack[origin.index],targetRack[index]];
    }
    selection=null;store();report(`${names[item]} ${destination.kind==='vault'?'guardado no baú':'movido para a bolsa'}.`);
  }
  function sendSelected(){
    if(!selection||!bankApi)return;
    if(selection.kind==='potion'){
      move({...selection,side:selection.side==='bag'?'vault':'bag'});return;
    }
    if(selection.kind==='gear'){report('Desequipe o item para a bolsa primeiro.');return;}
    const kind=selection.kind==='bag'?'vault':'bag',index=rack(kind).indexOf(null);
    if(index<0){report(kind==='vault'?'O baú está cheio.':'A bolsa está cheia.');return;}
    move(pickSlot(null,index,null,kind));
  }
  function quick(target){
    if(!canUse(target)||!(gearItem(target)||count(target)))return;
    selection=target;
    if(bankApi&&target.kind!=='gear'){sendSelected();return;}
    if(target.kind==='bag'){equipSelected();return;}
    if(target.kind==='gear'){
      const index=bag.indexOf(null);
      if(index<0){render();report('A bolsa está cheia.');return;}
      move(pickSlot(null,index));return;
    }
  }
  function action(target){
    if(!canUse(target))return;
    if(!selection){
      if(gearItem(target)||count(target))select(target);
      else report('Espaço vazio. Selecione primeiro um item.');
      return;
    }
    if(same(target,selection)){select(null);return;}
    move(target);
  }
  function createIcon(id){
    const icon=document.createElement('img'),fallback=document.createElement('span');
    icon.alt='';icon.draggable=false;icon.src=`gear/first-${id}.webp`;
    fallback.className='gear-mark';fallback.textContent=names[id];fallback.hidden=true;
    icon.addEventListener('error',()=>{
      if(!icon.dataset.fallback){icon.dataset.fallback='true';icon.src=`gear/gear-${id}.svg`;return;}
      icon.hidden=true;fallback.hidden=false;
    });
    return [icon,fallback];
  }
  const gearSlots=[...inventory.querySelectorAll('[data-gear]')];
  function makeSlots(container,kind){
    return rack(kind).map((_,index)=>{
      const slot=document.createElement('button');
      slot.type='button';slot.className='bag-cell loadout-cell';slot.dataset[kind+'Index']=String(index);
      container.append(slot);return slot;
    });
  }
  const bagSlots=makeSlots(grid,'bag'),vaultSlots=makeSlots(vaultGrid,'vault');
  function slotContent(slot,id,equipped){
    const key=equipped?id:'';
    if(slot.dataset.iconKey===key)return;
    slot.dataset.iconKey=key;slot.replaceChildren();
    if(equipped)slot.append(...createIcon(id));
    else if(id){
      const label=document.createElement('span');label.className='gear-mark';label.textContent=slotAbbreviations[id]??names[id];slot.append(label);
    }
  }
  function drawFigure(force=false){
    const equippedKey=Object.keys(names).map(id=>isEquipped(id)?'1':'0').join('');
    if(!force&&portraitKey===equippedKey)return;
    const draw=window.dvGearArt?.drawPortrait;
    if(typeof draw!=='function')return;
    const width=preview.width,height=preview.height;
    if(staging.width!==width)staging.width=width;
    if(staging.height!==height)staging.height=height;
    const buffer=staging.getContext('2d'),ctx=preview.getContext('2d');
    if(!buffer||!ctx)return;
    // Keep the old portrait visible until the full replacement is ready.
    buffer.clearRect(0,0,width,height);
    let painted=false;
    try{painted=draw(buffer,{equipped:isEquipped,width,height});}catch{}
    if(!painted)return;
    ctx.clearRect(0,0,width,height);
    ctx.drawImage(staging,0,0);
    preview.setAttribute('aria-label',Object.keys(names).every(id=>extras[id]||!isEquipped(id))
      ?'Guardião com roupa de pano':'Guardião com os equipamentos que está usando');
    if(preview.hidden)preview.hidden=false;
    if(!hero.hidden)hero.hidden=true;
    portraitKey=equippedKey;
  }
  function render(){
    for(const slot of gearSlots){
      const id=slot.dataset.gear, has=isEquipped(id),picked=selection?.kind==='gear'&&selection.id===id;
      slot.draggable=has;slot.classList.toggle('equipped',has);slot.classList.toggle('empty',!has);
      slot.classList.toggle('loadout-picked',picked);
      const label=has?`${names[id]} equipado`:`${names[id]}: espaço vazio`;
      slot.setAttribute('aria-label',label);slot.setAttribute('aria-pressed',String(picked));
      slot.title=extras[id]?`${label} · ${extras[id]}`:label;
      slotContent(slot,id,has);
    }
    for(const [kind,nodes] of [['bag',bagSlots],['vault',vaultSlots]]){
      const where=kind==='vault'?'do baú':'da bolsa';
      nodes.forEach((slot,index)=>{
        const item=rack(kind)[index],picked=selection?.kind===kind&&selection.index===index;
        slot.draggable=Boolean(item);slot.classList.toggle('occupied',Boolean(item));
        slot.classList.toggle('loadout-picked',picked);
        slot.setAttribute('aria-pressed',String(picked));
        const label=item?`${names[item]} · espaço ${index+3} ${where}`:`Espaço ${index+3} ${where}: vazio`;
        slot.setAttribute('aria-label',label);slot.title=label;
        slotContent(slot,item,Boolean(item));
      });
    }
    if(bankApi)for(const slot of [...bagPotions,...vaultPotions]){
      const target=fromElement(slot),n=count(target),addition=target.side==='vault'?'no baú':'na bolsa';
      slot.setAttribute('aria-label',`${potionNames[target.index]}: ${n} ${addition}`);
      slot.setAttribute('aria-pressed',String(Boolean(same(target,selection))));
      slot.draggable=Boolean(n);slot.classList.toggle('empty-potion',!n);
      const badge=slot.querySelector('span');if(badge.textContent!==String(n))badge.textContent=n;
    }
    const item=gearItem(selection);
    info.textContent=item?`${names[item]} selecionado.`:count(selection)?`${potionNames[selection.index]} selecionada.`:
      bankApi?'Selecione um item ou dê dois toques para transferir.':'Dois cliques ou dois toques para equipar ou retirar.';
    unequipButton.hidden=!item||selection?.kind!=='gear';
    equipButton.hidden=!item||selection?.kind!=='bag';
    clearButton.hidden=!item;
    unequipButton.disabled=!item||selection?.kind!=='gear'||!bag.includes(null);
    equipButton.disabled=!item||selection?.kind!=='bag';
    clearButton.disabled=!item;
    const toVault=selection?.kind==='bag'||selection?.side==='bag';
    vaultTransfer.disabled=!bankApi||selection?.kind==='gear'||!(item||count(selection));
    vaultTransfer.textContent=toVault?'Guardar no baú':vaultTransfer.disabled?'Transferir selecionado':'Retirar do baú';
  }
  function equipSelected(){
    const item=gearItem(selection);
    if(item&&selection?.kind==='bag')move(pickSlot(item));
  }
  unequipButton.addEventListener('click',()=>{
    const index=bag.indexOf(null);
    if(selection?.kind==='gear'&&index>=0)move(pickSlot(null,index));
  });
  equipButton.addEventListener('click',equipSelected);
  clearButton.addEventListener('click',()=>{select(null);report('Seleção cancelada.');});
  vaultTransfer.addEventListener('click',sendSelected);
  inventory.addEventListener('click',event=>{
    const target=fromElement(event.target.closest(slotSelector));
    if(!target||dragged||Date.now()<suppressClickUntil)return;
    if(target.kind==='potion'&&!bankApi){if(selection){select(null);report('');}return;}
    const now=Date.now();
    if(event.detail!==0&&lastPress&&same(target,lastPress.target)&&now-lastPress.at<=420){
      lastPress=null;quick(target);return;
    }
    // Keyboard users can use the labeled action buttons; taps and clicks can be doubled.
    lastPress=event.detail===0?null:{target,at:now};
    action(target);
  });
  inventory.addEventListener('dragstart',event=>{
    const target=fromElement(event.target.closest(slotSelector));
    if(!target||!(gearItem(target)||count(target))){event.preventDefault();return;}
    dragged=true;selection=target;lastPress=null;
    event.dataTransfer.setData('text/plain','desert-voice-item');event.dataTransfer.effectAllowed='move';
    render();
  });
  inventory.addEventListener('dragover',event=>{
    if(dragged&&canUse(fromElement(event.target.closest(slotSelector)))){
      event.preventDefault();event.dataTransfer.dropEffect='move';
    }
  });
  inventory.addEventListener('drop',event=>{
    const target=fromElement(event.target.closest(slotSelector));
    if(!dragged||!canUse(target))return;
    event.preventDefault();move(target);dragged=false;suppressClickUntil=Date.now()+240;
  });
  inventory.addEventListener('dragend',()=>{dragged=false;suppressClickUntil=Date.now()+240;});
  hero.addEventListener('load',()=>drawFigure());
  window.addEventListener('dv-gear-art-ready',()=>drawFigure(true));
  if(typeof MutationObserver==='function')new MutationObserver(()=>{
    if(inventory.hidden){lastPress=null;if(selection){selection=null;render();}report('');}
    else drawFigure();
  }).observe(inventory,{attributes:true,attributeFilter:['hidden']});
  bagTab.addEventListener('click',()=>drawFigure());
  window.dvLoadout={isEquipped,getBag:()=>bag.slice(),getVault:()=>vault.slice(),refresh:render,
    setBank(api=null){
      bankApi=api;selection=null;lastPress=null;dragged=false;
      vaultPane.hidden=!api;
      inventory.dataset.bank=String(Boolean(api));
      if(!api)for(const slot of bagPotions){slot.draggable=false;slot.classList.remove('empty-potion');}
      render();report('');
    }
  };
  render();drawFigure();
})();
