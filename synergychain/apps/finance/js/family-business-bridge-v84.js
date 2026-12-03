/* SYNERGY Finance 8.4 · Family/Business: original consolidation engines on the V7 ledger.
   Single source of truth for accounts, transactions and FX: sinergy_finance_state_v1.
   Ownership and classification are written back to that same record. */
(()=>{'use strict';
  const deep=x=>JSON.parse(JSON.stringify(x));
  const n=x=>Number.isFinite(+x)?+x:0;
  const app=()=>window.SinergyApp;
  const safeText=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function adapter(){
    const v=app()?.getState?.();if(!v)throw Error('Основной финансовый реестр ещё не готов');
    const base=v.profile?.currency||'KZT',fx={...(v.profile?.fxRates||{}),[base]:1};
    const rate=c=>c===base?1:n(fx[c]);
    const native=a=>Number.isFinite(Number(a.nativeOpeningBalance))?n(a.nativeOpeningBalance):n(a.openingBalance)/(rate(a.currency||base)||1);
    // Convert once into common base reporting currency, never silently invent a rate.
    const missing=new Set();const convert=(x,c)=>{const r=rate(c||base);if(!(r>0)){missing.add(c);return 0}return n(x)*r};
    const accounts=(v.accounts||[]).map(a=>({...deep(a),openingBalance:convert(native(a),a.currency),currency:base}));
    const transactions=(v.transactions||[]).map(t=>{const a=v.accounts.find(a=>a.id===t.accountId);const r=rate(t.currency||a?.currency||base);const nativeAmount=Number.isFinite(Number(t.nativeAmount))?n(t.nativeAmount):n(t.amount)/(r||1);return {...deep(t),amount:convert(nativeAmount,t.currency||a?.currency),currency:base,toBaseAmount:n(t.toBaseAmount||t.amount)};});
    const assets=(v.assets||[]).map(x=>({...deep(x),currency:base,value:n(x.value)}));
    const debts=(v.debts||[]).map(x=>({...deep(x),currency:base,balance:n(x.balance)}));
    const investments=(v.investments||[]).filter(x=>x._source!=='portfolio-pro').map(x=>({...deep(x),currency:base,currentPrice:n(x.currentPrice)}));
    return {schema:2,profile:{name:v.profile?.name||'',currency:base,fx:{[base]:1}},accounts,transactions,assets,debts,investments,goals:deep(v.goals||[]),budgets:deep(v.budgets||[]),familyMembers:deep(v.household?.members||[]),familyTwin:v.familyTwin?deep(v.familyTwin):undefined,businessProfile:v.businessProfile?deep(v.businessProfile):undefined,history:[],missingFx:[...missing]};
  }
  function refresh(){const host=document.getElementById('familyBusinessRoot');if(!host)return;try{const s=adapter();host.innerHTML=(s.missingFx.length?`<div class="capital-suite-note danger">Не заданы курсы: ${safeText(s.missingFx.join(', '))}. Не используйте итоговый расчёт, пока не обновлены курсы.</div>`:'')+window.SynergyBusinessUI.render(s)}catch(e){host.innerHTML=`<div class="capital-suite-note danger">${safeText(e.message)}</div>`;console.warn('Business Capital:',e)}}
  function commit(fn){try{const v=app()?.getState?.();if(!v)throw Error('Основной реестр недоступен');const s=adapter();window.SynergyBusiness.ensure(s);fn(s);v.familyTwin=deep(s.familyTwin);v.businessProfile=deep(s.businessProfile);app().saveState();refresh();return true}catch(e){app()?.toast?.(e.message);console.warn('Business Capital write rejected',e);return false}}
  document.addEventListener('DOMContentLoaded',()=>{
    if(!window.SynergyBusinessUI||!app())return;
    window.SynergyBusinessUI.install({commit,refresh,notify:(m)=>app()?.toast?.(m),isDemo:()=>false});
    refresh();
    const host=document.getElementById('familyBusinessRoot');if(host){const observer=new MutationObserver(()=>{if(document.querySelector('[data-page="family-business"].active'))refresh()});observer.observe(document.querySelector('[data-page="family-business"]'),{attributes:true,attributeFilter:['class']})}
    document.addEventListener('sinergy:fx-updated',refresh);
    window.SynergyFamilyBusiness={adapter,refresh};
  });
})();
