
(()=>{'use strict';
const nativeFetch=window.fetch.bind(window);
const timeoutFetch=async(url,opt={},ms=18000)=>{const c=new AbortController(),t=setTimeout(()=>c.abort(),ms);try{return await nativeFetch(url,{...opt,signal:c.signal})}finally{clearTimeout(t)}};
document.addEventListener('DOMContentLoaded',()=>{
 const inv=document.querySelector('[data-page="investments"]');
 if(inv&&!inv.querySelector('.inv-healthbar')){
   const h=document.createElement('div');h.className='inv-healthbar';h.innerHTML='<span class="ok">Локальная база: готова</span><span>MOEX ISS: по запросу</span><span>KASE: нужен API</span><span>Global: нужен API key</span>';
   const target=inv.querySelector('h1')?.parentElement||inv.firstElementChild;target?.appendChild(h);
 }
 window.fetch=(input,init={})=>{const u=String(input?.url||input);if(/(?:iss\.moex|kase|eodhd|api\.nbrb)/i.test(u))return timeoutFetch(input,init);return nativeFetch(input,init)};
});
})();
