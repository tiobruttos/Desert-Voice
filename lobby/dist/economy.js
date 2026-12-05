'use strict';
(() => {
  const gold=document.querySelector('#currency-gold'), crystals=document.querySelector('#currency-crystals');
  const shop=document.querySelector('#shop-panel'), feedback=document.querySelector('#shop-status');
  const goods=[
    {name:'Poção de vida',buy:100,sell:50},
    {name:'Poção de mana',buy:120,sell:60}
  ].map((item,index)=>({
    ...item,index,stock:document.querySelector(`#shop-stock-${index}`),
    buyButton:document.querySelector(`#shop-buy-${index}`),
    sellButton:document.querySelector(`#shop-sell-${index}`)
  }));
  const openPromo=document.querySelector('#open-promotions'), promo=document.querySelector('#promotions-dialog');
  const closePromo=document.querySelector('#close-promotions');
  const format=new Intl.NumberFormat('pt-BR');
  // Group four-digit integers as well; pt-BR Intl normally starts grouping at 10,000.
  const number=n=>n<10000?String(n).replace(/(\d)(?=\d{3}$)/,'$1.'):format.format(n);
  const amount=value=>Number.isSafeInteger(value)&&value>=0?value:0;
  const notify=()=>window.dispatchEvent(new Event('dv-settings-mode'));
  let wallet=null,getPotions=()=>null,onChange=()=>{};
  function sync(){
    if(!wallet)return;
    const goldAmount=amount(wallet.gold), potionStocks=getPotions();
    gold.textContent=number(goldAmount);
    crystals.textContent=number(amount(wallet.crystals));
    for(const good of goods){
      const count=amount(potionStocks?.[good.index]);
      good.stock.textContent=`Na bolsa: ${number(count)}`;
      good.buyButton.disabled=!Array.isArray(potionStocks)||goldAmount<good.buy||count===Number.MAX_SAFE_INTEGER;
      good.sellButton.disabled=!Array.isArray(potionStocks)||count===0||goldAmount>Number.MAX_SAFE_INTEGER-good.sell;
    }
  }
  function trade(good,buy){
    if(!wallet||shop.hidden||shop.closest('[hidden]'))return;
    const current=getPotions();
    if(!Array.isArray(current))return;
    const count=amount(current[good.index]), goldAmount=amount(wallet.gold);
    if(buy&&(goldAmount<good.buy||count===Number.MAX_SAFE_INTEGER))return;
    if(!buy&&(count===0||goldAmount>Number.MAX_SAFE_INTEGER-good.sell))return;
    const delta=buy?-good.buy:good.sell;
    wallet.gold=goldAmount+delta;
    current[good.index]=count+(buy?1:-1);
    onChange();
    sync();
    feedback.textContent=`${good.name}: ${buy?'compra concluída':'venda concluída'}. ${number(Math.abs(delta))} de ouro ${buy?'gasto':'recebido'}.`;
  }
  for(const good of goods){
    good.buyButton.addEventListener('click',()=>trade(good,true));
    good.sellButton.addEventListener('click',()=>trade(good,false));
  }
  openPromo.addEventListener('click',()=>{
    if(promo.open||window.dvSettings?.isOpen)return;
    promo.showModal();
    openPromo.setAttribute('aria-expanded','true');
    notify();
  });
  closePromo.addEventListener('click',()=>promo.close());
  promo.addEventListener('click',event=>{if(event.target===promo)promo.close();});
  promo.addEventListener('close',()=>{
    if(promo.open)return;
    openPromo.setAttribute('aria-expanded','false');
    openPromo.focus({preventScroll:true});
    notify();
  });
  window.dvEconomy={
    init(nextWallet,potions,changed){
      wallet=nextWallet;getPotions=potions;onChange=typeof changed==='function'?changed:()=>{};sync();
    },
    openShop(){
      shop.hidden=false;feedback.textContent='Preços por unidade. As trocas usam apenas ouro do jogo.';sync();
    },
    closeShop(){shop.hidden=true;},
    get isOpen(){return promo.open;},
    sync
  };
})();
