(() => {
'use strict';
const NAV='sinergy_wallet_nav_v1';
const $=s=>document.querySelector(s);
function walletHost(){const f=$('#sinergyWalletFrame');if(!f)return;window.addEventListener('message',e=>{if(e.data?.type==='sinergy-wallet-nav'){try{localStorage.setItem(NAV,JSON.stringify(e.data.nav||{}))}catch{}}})}
function boot(){const old=$('#sinergyWealthCard');if(old)old.remove();walletHost()}
document.addEventListener('DOMContentLoaded',boot);window.SinergyWealth={render:()=>{},calculate:async()=>({walletBase:0,known:0,total:0,nav:{}})};
})();
