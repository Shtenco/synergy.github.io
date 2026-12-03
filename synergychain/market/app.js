const $=q=>document.querySelector(q),$$=q=>[...document.querySelectorAll(q)];const tr=(id,source,params={})=>{const key='market.runtime.'+id,value=window.SynergyPortalLanguage?.t?.(key,params);return typeof value==='string'&&value!==key?value:source};const tx=value=>{const map={'Тариф Start':'product.commissionStart','Зависит от моделей':'product.commissionModels','Корпоративный доступ':'product.commissionCorporate','Бюджет отдельно':'product.commissionBudget','API отдельно':'product.commissionApi','7 дней trial кабинета':'product.commissionTrial','Не подключён':'currency.unconnected','Счёт не подключён':'currency.accountUnconnected','Криптосчёт не подключён':'currency.cryptoUnconnected','Токеновый счёт не подключён':'currency.tokenUnconnected'};return map[value]?tr(map[value],value):value};document.head.insertAdjacentHTML('beforeend','<style>.trial-banner{display:flex;align-items:center;justify-content:space-between;gap:18px;padding:17px 20px;margin-bottom:18px;border:1px solid #28623a;border-radius:12px;background:linear-gradient(90deg,#0d2816,#09100b)}.trial-banner b,.trial-banner span{display:block}.trial-banner b{font-size:12px}.trial-banner span{font-size:9px;color:#8fa699;margin-top:4px}.trial-chip{padding:8px 12px!important;border:1px solid var(--g);border-radius:20px;color:var(--g)!important;font:9px var(--mono)!important;white-space:nowrap}.product[data-product-url]{cursor:pointer}@media(max-width:560px){.trial-banner{align-items:flex-start;flex-direction:column}}</style>');
const products=[
 {tag:'AI · SOCIAL',title:'SINERGY ИИ СММ',desc:'Единый кабинет аналитики, контента, лидов и публикаций в соцсетях.',price:'3 000 ₽/мес',commission:'Тариф Start',mark:'SMM',url:'/synergy.github.io/synergychain/smm/'},
 {tag:'MULTI-AGENT AI',title:'ИИ Ольга',desc:'Мультиагентный AI-чат, команды моделей, файлы и рекурсивная память.',price:'Цена по запросу',commission:'Зависит от моделей',mark:'OLGA',url:'/synergy.github.io/synergychain/ai/'},
 {tag:'FINTECH AI',title:'SINERGY ИИ Финансист',desc:'Анализ выписок, расходов, денежного потока и финансовых сценариев.',price:'Цена по запросу',commission:'Корпоративный доступ',mark:'CFO',url:'/synergy.github.io/synergychain/cfo/'},
 {tag:'PERFORMANCE',title:'SINERGY ИИ РЕКЛАМА',desc:'Создание рекламных кампаний, креативов и контролируемая публикация.',price:'Цена по запросу',commission:'Бюджет отдельно',mark:'ADS',url:'/synergy.github.io/synergychain/advert/'},
 {tag:'VIDEO PIPELINE',title:'SINERGY ИИ ВИДЕО',desc:'Производственный конвейер от брифа и сценария до адаптации площадок.',price:'Цена по запросу',commission:'API отдельно',mark:'VIDEO',url:'/synergy.github.io/synergychain/video/'},
 {tag:'AI COMMERCE OS',title:'SYNERGY ИИ МАРКЕТ',desc:'Маркетплейс, магазины, CPA, партнёрские сети и мультивалютный ledger.',price:'Цена по запросу',commission:'7 дней trial кабинета',mark:'MARKET',url:'/synergy.github.io/synergychain/market/'}];
const activities=[];
const campaigns=[];
const currencies=[['RUB','Не подключён','Счёт не подключён'],['KZT','Не подключён','Счёт не подключён'],['USD','Не подключён','Счёт не подключён'],['USDT','Не подключён','Криптосчёт не подключён'],['BTC','Не подключён','Криптосчёт не подключён'],['ETH','Не подключён','Криптосчёт не подключён'],['SYNT','Не подключён','Токеновый счёт не подключён'],['SYNR','Не подключён','Токеновый счёт не подключён'],['SYNA','Не подключён','Токеновый счёт не подключён']];
const ledger=[];
const risks=[];
function appendDraftText(target, tag, className, value){const el=document.createElement(tag);if(className)el.className=className;el.textContent=value||'';target.append(el);return el}
async function loadMarketDrafts(){
 const target=$('#miniProducts');if(!target)return;target.replaceChildren();
 try{
  const response=await fetch('/synergy.github.io/synergychain/market/api/products/drafts',{credentials:'same-origin',cache:'no-store'});
  const data=await response.json().catch(()=>({}));
  if(response.status===401){
   appendDraftText(target,'p','safe-note wide',tr('draft.loginRequired','Войдите в общий аккаунт, чтобы увидеть сохранённые предложения.'));
   const link=document.createElement('a');link.href='../auth/?next=%2Fmarket%2F';link.textContent=tr('draft.login','Войти →');target.append(link);return;
  }
  if(!response.ok)throw new Error(tr('draft.loadFailed','Не удалось загрузить черновики'));
  const drafts=Array.isArray(data.drafts)?data.drafts:[];
  if(!drafts.length){appendDraftText(target,'p','safe-note wide',tr('draft.empty','Здесь появятся предложения, которые вы сохраните как черновики.'));return;}
  for(const draft of drafts){
   const row=document.createElement('article');row.className='mini-product';
   const marker=document.createElement('span');marker.textContent='Ч';
   const body=document.createElement('div');
   appendDraftText(body,'b','',draft.title);
   const categories={ai_saas:'ИИ и программы',service:'Услуги',education:'Обучение',goods:'Товары'};
   const category=categories[draft.category]||'Предложение';
   const categoryKeys={'ИИ и программы':'draft.category.ai','Услуги':'draft.category.service','Обучение':'draft.category.education','Товары':'draft.category.goods','Предложение':'draft.category.other'};
   appendDraftText(body,'small','',`${tr(categoryKeys[category],category)} · ${tr('draft.badge','Черновик')}`);
   if(draft.description)appendDraftText(body,'small','',draft.description);
   const price=document.createElement('strong');price.textContent=`${draft.price} ${draft.currency}`;
   row.append(marker,body,price);target.append(row);
  }
 }catch(_){appendDraftText(target,'p','safe-note wide',tr('draft.loadError','Не удалось загрузить черновики. Обновите страницу и попробуйте ещё раз.'));}
}
function renderProductCards(){$('#productGrid').innerHTML=products.map((p,i)=>`<article class="product" data-product-url="${p.url||'#'}"><div class="product-cover"><span>${p.mark}</span><i>${tr('product.offer','ОФФЕР')}</i></div><div class="product-body"><small>${p.tag}</small><h3>${p.title}</h3><p>${tr(`product.desc.${i}`,p.desc)}</p><div class="product-meta"><b>${p.price==='Цена по запросу'?tr('product.priceInquiry',p.price):p.price==='3 000 ₽/мес'?tr('product.priceMonthly',p.price):p.price}</b><span>${tx(p.commission)}<br>${tr('product.open','открыть →')}</span></div></div></article>`).join('')}
function renderCurrencies(){$('#currencyGrid').innerHTML=currencies.map(x=>`<article class="currency"><span>${x[0]}</span><b>${tx(x[1])}</b><small>${tx(x[2])}</small></article>`).join('')}
function render(){
 renderProductCards();
 $('#activityList').innerHTML=activities.length?activities.map(x=>`<div class="activity-item"><span>${x[0]}</span><div><b>${x[1]}</b><small>${x[2]}</small></div><strong>${x[3]}</strong></div>`).join(''):`<div class="safe-note wide">${tr('activity.empty','Подтверждённых транзакций нет: платёжные шлюзы не подключены.')}</div>`;
 $('#miniProducts').textContent=tr('draft.loading','Загружаем ваши черновики…');
 $('#campaignRows').innerHTML=campaigns.map((x,i)=>`<tr><td><b>${x[0]}</b><small>ID CMP-10${i+1}</small></td><td>${x[1]}</td><td class="up">${x[2]}</td><td>${x[3]}</td><td>${x[4]}</td><td>${x[5]}</td><td><span class="pill">${tr('campaign.active','Активна')}</span></td></tr>`).join('');
 renderCurrencies();
 $('#ledgerRows').innerHTML=ledger.map(x=>`<tr><td><b>${x[0]}</b></td><td>${x[1]}</td><td>${x[2]}</td><td><span class="pill">${x[3]}</span></td><td class="up">${x[4]}</td></tr>`).join('');
 $('#riskList').innerHTML=risks.map(x=>`<div class="risk-event"><b class="${+x[0]>75?'high':+x[0]>50?'mid':''}">${x[0]}</b><span>${x[1]}</span><span>${x[2]}</span><small>${x[3]}</small></div>`).join('');
 $('#kanban').innerHTML=`<div class="safe-note wide">${tr('kanban.empty','Сделок нет. Реальные продажи и платежи не подключены.')}</div>`;
}
function showPage(name){$$('.page').forEach(x=>x.classList.toggle('active',x.dataset.pageView===name));$$('#nav button[data-page]').forEach(x=>x.classList.toggle('active',x.dataset.page===name));$('#sidebar').classList.remove('open');$('#shade').classList.remove('show');scrollTo({top:0,behavior:'smooth'})}
$$('#nav button[data-page]').forEach(b=>b.onclick=()=>showPage(b.dataset.page));$$('[data-page-jump]').forEach(b=>b.onclick=()=>showPage(b.dataset.pageJump));
$('#menu').onclick=()=>{$('#sidebar').classList.toggle('open');$('#shade').classList.toggle('show')};$('#shade').onclick=()=>{$('#sidebar').classList.remove('open');$('#shade').classList.remove('show')};
$$('[data-open]').forEach(b=>b.onclick=()=>$('#'+b.dataset.open).classList.add('open'));$$('.modal .close').forEach(b=>b.onclick=()=>b.closest('.modal').classList.remove('open'));$$('.modal').forEach(m=>m.onclick=e=>{if(e.target===m)m.classList.remove('open')});
function toast(t){$('#toast').textContent=t;$('#toast').classList.add('show');setTimeout(()=>$('#toast').classList.remove('show'),2200)}
$('#publishProduct').textContent=tr('action.saveDraft','Сохранить черновик');
$('#publishProduct').onclick=async()=>{const title=$('#newTitle').value.trim(),price=Number($('#newPrice').value),currency=$('#newCurrency').value,category=$('#newCategory').value,description=$('#newDescription').value.trim();if(!title)return toast(tr('error.title','Укажите название'));if(!Number.isFinite(price)||price<0)return toast(tr('error.price','Укажите цену не меньше нуля'));try{const r=await fetch('/synergy.github.io/synergychain/market/api/products/drafts',{method:'POST',credentials:'same-origin',headers:{'content-type':'application/json'},body:JSON.stringify({title,price,currency,category,description})});const d=await r.json().catch(()=>({}));if(r.status===401)return toast(tr('error.login','Войдите в общий аккаунт, чтобы сохранить черновик.'));if(!r.ok)throw Error(tr('error.save','Не удалось сохранить черновик. Проверьте название, цену и валюту.'));$('#productModal').classList.remove('open');$('#newTitle').value='';$('#newPrice').value='';$('#newDescription').value='';await loadMarketDrafts();toast(tr('success.saved','Черновик сохранён в разделе «Мои черновики». Он не опубликован.'));}catch(e){toast(e.message||tr('error.save','Не удалось сохранить черновик.'))}};
$('#copyRef').disabled=true;$('#copyRef').title=tr('error.partnerLink','Партнёрские ссылки пока недоступны.');
$('#generate').onclick=()=>{const q=$('#aiPrompt').value.trim();if(!q)return toast(tr('error.prompt','Опишите продукт или услугу'));$('#aiResult').classList.remove('hidden');$('#aiOutput').textContent=`${tr('ai.heading.description','ОПИСАНИЕ')}\n${q}\n\n${tr('ai.heading.price','ЦЕНА И СРОКИ')}\n${tr('ai.body.price','Добавьте цену, сроки, результат и ограничения в форме предложения.')}\n\n${tr('ai.heading.partner','ПАРТНЁРСКИЕ УСЛОВИЯ')}\n${tr('ai.body.partner','Эта часть станет доступна после запуска партнёрской программы.')}`;toast(tr('ai.done','Черновик по шаблону собран'))};
$('#catalogSearch').oninput=e=>{$$('.product').forEach((el,i)=>el.style.display=(products[i]?.title+' '+products[i]?.tag).toLowerCase().includes(e.target.value.toLowerCase())?'':'none')};
$('#globalSearch').onkeydown=e=>{if(e.key==='Enter'){showPage('catalog');$('#catalogSearch').value=e.target.value;$('#catalogSearch').dispatchEvent(new Event('input'))}};
$$('.filters button').forEach(b=>b.onclick=()=>{$$('.filters button').forEach(x=>x.classList.remove('on'));b.classList.add('on');toast(tr('filter.prefix','Фильтр: ')+b.textContent)});
let contractsLoadFailed=false;async function loadContracts(){$('#disclaimerBox').textContent=tr('audit.loading','Загрузка статуса аудита…');contractsLoadFailed=false;try{const r=await fetch('api/status'),s=await r.json();$('#disclaimerBox').textContent=s.disclaimer||tr('info.section','Информационный раздел');const c=s.contracts||{};const rows=[['Core',c.core],['Vault',c.vault],['SYNA',c.syna],['SYNC',c.sync],['SYNR',c.synr],['Fee Router',c.feeRouter]].filter(x=>x[1]);$('#contractsGrid').innerHTML=rows.length?rows.map(x=>`<article class="card"><small>POLYGON CONTRACT</small><h3>${x[0]}</h3><p><a target="_blank" rel="noopener" href="https://polygonscan.com/address/${x[1]}" class="up">${x[1]}</a></p></article>`).join(''):`<article class="card"><h3>${tr('contracts.noDeployment','Deployment data unavailable')}</h3><p class="sub">${tr('contracts.unavailable','Контрактные адреса появятся после подтверждённого деплоя.')}</p></article>`}catch{contractsLoadFailed=true;$('#disclaimerBox').textContent=tr('audit.offline','Статус аудита временно недоступен')}}
function setupTrial(){
 const home=$('[data-page-view="home"]'),banner=document.createElement('div');
 $$('.metrics b').forEach(x=>x.textContent='—');$$('.metrics small').forEach(x=>x.textContent=tr('metrics.noData','Нет подтверждённых данных'));
 $('.balance b').textContent=tr('balance.noAccounts','Нет подключённых счетов');
 banner.className='trial-banner';banner.innerHTML=`<div><b>${tr('trial.title','Черновики магазина')}</b><span>${tr('trial.body','Пока вы можете подготовить предложение. Покупки, заказы и выплаты здесь не принимаются.')}</span></div>`;
 home.prepend(banner);
 $$('.product[data-product-url]').forEach(x=>x.onclick=()=>{const u=x.dataset.productUrl;if(u&&u!=='#')location.href=u});
}
function normalizeCatalog(){const filters=$('.filters');if(filters)filters.innerHTML=`<button class="on">${tr('filter.products','Все продукты')}</button><button>${tr('filter.aiTools','AI-инструменты')}</button><button>${tr('filter.marketing','Маркетинг и продажи')}</button><button>${tr('filter.finance','Финансы')}</button><button>${tr('filter.commerce','Commerce')}</button>`;const count=$('.catalog-toolbar>span');if(count)count.textContent=tr('catalog.count','{count} продуктов SYNERGY',{count:products.length});$$('.filters button').forEach(b=>b.onclick=()=>{$$('.filters button').forEach(x=>x.classList.remove('on'));b.classList.add('on');toast(tr('filter.section','Раздел: ')+b.textContent)})}
render();normalizeCatalog();setupTrial();loadContracts();loadMarketDrafts();window.addEventListener('synergy:localechange',()=>{renderProductCards();renderCurrencies();normalizeCatalog();if(!activities.length)$('#activityList').innerHTML=`<div class="safe-note wide">${tr('activity.empty','Подтверждённых транзакций нет: платёжные шлюзы не подключены.')}</div>`;$$('#campaignRows .pill').forEach(x=>x.textContent=tr('campaign.active','Активна'));$('.metrics small')&&$$('.metrics small').forEach(x=>{if(x.textContent==='Нет подтверждённых данных'||x.textContent===tr('metrics.noData','Нет подтверждённых данных'))x.textContent=tr('metrics.noData','Нет подтверждённых данных')});$('.balance b')&&($('.balance b').textContent=tr('balance.noAccounts','Нет подключённых счетов'));$('#publishProduct').textContent=tr('action.saveDraft','Сохранить черновик');$('#copyRef').title=tr('error.partnerLink','Партнёрские ссылки пока недоступны.');const banner=$('.trial-banner');if(banner)banner.innerHTML=`<div><b>${tr('trial.title','Черновики магазина')}</b><span>${tr('trial.body','Пока вы можете подготовить предложение. Покупки, заказы и выплаты здесь не принимаются.')}</span></div>`;if(contractsLoadFailed)loadContracts()});

