/* SYNERGY Finance 8.8 — original second-app tabs, direct V7 ledger integration (no iframe or duplicate account ledger). */
(function(){'use strict';
const app=()=>window.SinergyApp;
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=x=>app()?.money?.(x)||'—';
const links=[['investments','Portfolio PRO','Сделки, позиции, дивиденды, watchlist'],['watchwallet','Watch Wallet','11 сетей и публичные адреса'],['dexlab','DEX / Арбитраж','CPMM, комиссия, price impact и edge'],['nexuslab','NEXUS Cognitive Lab','Локальный 180-доменный классификатор'],['insights','NEXUS Insights','Локальные финансовые подсказки'],['family-business','Семья и бизнес','Владение, компании, долги и денежные потоки'],['finance-lab','Finance PRO','Калькуляторы риска и капитала'],['tools','Калькуляторы','Проценты, кредиты, финансовые цели'],['library','Библиотека','Финансовые темы и база знаний']];
function hints(){const s=app().getState(),m=app().getMetrics(),msg=[];
 if(!s.accounts?.length)msg.push(['Начните с финансовых счетов','Добавьте счёт, чтобы видеть денежные остатки.','accounts']);
 if(m.income>0 && m.expense>m.income)msg.push(['Расходы превышают доход','Проверьте повторяющиеся траты и категории.','transactions']);
 if(m.liabilities>0&&m.assetsTotal>0&&m.liabilities/m.assetsTotal>.4)msg.push(['Долговая нагрузка больше 40% активов','Сравните стратегии досрочного погашения.','capital']);
 if((s.goals||[]).length)msg.push(['Финансовые цели',`Активных целей: ${s.goals.length}. Пересмотрите сроки и взносы.`,'plan']);
 if(!msg.length)msg.push(['Проверьте резерв и баланс','Обновляйте доходы, расходы и стоимость активов.','analytics']);
 return `<div class="info-notice">Локальные прозрачные правила на основании записанных данных; это не финансовый совет и не удалённый ИИ.</div><div class="sy88-module-grid">${msg.map(([t,d,r])=>`<article class="panel"><h2>${esc(t)}</h2><p>${esc(d)}</p><button class="button" data-route="${r}">Перейти →</button></article>`).join('')}</div>`+
 (window.SynergyNexusKnowledge?.render?.()||'');
}
function advanced(){return `<div class="sy88-module-grid">${links.map(([route,title,description])=>`<button class="sy88-feature" data-route="${route}"><span><strong>${esc(title)}</strong><small>${esc(description)}</small></span><b>›</b></button>`).join('')}</div><div class="info-notice">Операции с реальными средствами в DEX Lab и Watch Wallet недоступны; это исследовательские и read-only инструменты.</div>`}
const pages={insights:['insightsSourceRoot',hints],nexuslab:['nexusCognitiveRoot',()=>window.SynergyNexusAutonomy?.render?.()||'Модуль не загружен'],watchwallet:['watchOnlyRoot',()=>window.SynergyWatchWallet?.render?.(app().getState())||'Модуль не загружен'],dexlab:['dexLabRoot',()=>window.SynergyDEXLab?.render?.()||'Модуль не загружен'],advanced:['capitalLabRoot',advanced]};
let lastRoute='';
function renderSuite(){for(const [route,[id,fn]] of Object.entries(pages)){const node=document.getElementById(id);if(!node)continue;const active=node.closest('.route')?.classList.contains('active');if(!active)continue;if(route==='watchwallet'||route==='insights'||route==='advanced'||node.dataset.ready!=='1'){node.innerHTML=fn();node.dataset.ready='1'}lastRoute=route}}
function resetTabs(){for(const [route,[id]] of Object.entries(pages)){const node=document.getElementById(id);if(!node)continue;if(!node.closest('.route')?.classList.contains('active'))node.dataset.ready='0'}}
function integrate(){const a=app();if(!a)return;
 window.SynergyWatchWallet?.install?.({commit:fn=>{try{fn(a.getState());a.saveState();renderSuite();return true}catch(e){a.toast(e.message);return false}}});
 window.SynergyDEXLab?.install?.();window.SynergyNexusAutonomy?.install?.();window.SynergyNexusKnowledge?.install?.({refresh:()=>renderSuite()});
 document.addEventListener('click',e=>{if(!e.target.closest('[data-route]'))return;queueMicrotask(()=>{resetTabs();renderSuite()});});
 document.addEventListener('sinergy:render',()=>{resetTabs();renderSuite()});
 renderSuite();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',integrate);else integrate();
})();