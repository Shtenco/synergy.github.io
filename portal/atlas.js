(()=>{'use strict';
const services=[
['01','ИИ СММ — КОНТЕНТ','Контент, аналитика конкурентов и AI-черновики','smm','/synergy.github.io/smm/ai-studio.html','Создание контента','✳'],
['02','ИИ ЛИД-РАДАР','Чат с ИИ-агентом: поиск потенциальных клиентов и оценка намерений','smm','/synergy.github.io/smm/lead-agent.html','Чат с агентом','⌁'],
['20','CRM КЛИЕНТОВ','Карточки клиентов, этапы работы и история взаимодействий','smm','/synergy.github.io/smm/caseflow.html','Работа с карточками клиентов','✳'],
['21','КОМАНДНАЯ CRM','Совместная работа с обращениями и клиентами','smm','/synergy.github.io/smm/caseflow-team.html','Работа с командой','✳'],
['22','ИССЛЕДОВАНИЕ АУДИТОРИИ','Сравнение аудиторий и сохранение результатов анализа','smm','/synergy.github.io/smm/audiences-team.html','Сравнение аудитории','◉'],
['03','ИСТОЧНИКИ ДАННЫХ','Исследование аудиторий и пересечений','smm','/synergy.github.io/smm/parsing.html','Анализ аудитории','◉'],
['04','ОБРАЩЕНИЯ','Черновики, согласование публикаций, журнал','smm','/synergy.github.io/smm/engagement.html','Согласование публикаций','↗'],
['05','ФОНОВЫЕ ЗАДАНИЯ','Подготовка и отслеживание задач','smm','/synergy.github.io/smm/jobs.html','Выполнение задач','▦'],
['06','РАБОЧИЕ РАЗДЕЛЫ ИИ СММ','Маршруты и сервисы SMM-платформы','smm','/synergy.github.io/smm/workspaces.html','Навигация','✳'],
['07','ИИ СММ','Чат с ИИ, проекты и инструменты для работы в социальных сетях','smm','/synergy.github.io/smm/control-center.html','Рабочий кабинет','✳'],
['08','КОНТРОЛЬ РИСКОВ','Портфельный риск, лимиты, stress-test','finance','/synergy.github.io/solutions/riskguard/','Оценка рисков','◉'],
['09','ПОРТФЕЛЬ ИНВЕСТОРА','Учёт портфелей, Markowitz, бэктест','finance','/synergy.github.io/solutions/investor-folio/','Учёт портфеля','◒'],
['10','СВЯЗЬ С БРОКЕРАМИ','FINAM, T-Invest, RoboForex, IBKR, OANDA','finance','/synergy.github.io/broker-mesh/','Просмотр данных','⌁'],
['11','КАБИНЕТ ИНВЕСТОРА','Инвесторский и казначейский интерфейс','finance','/synergy.github.io/investor/','Интерфейс','◇'],
['12','ИИ Финансист','Финансовая аналитика в браузере: CSV/XLSX, прогноз, аномалии, налоги, документы','finance','/synergy.github.io/solutions/cfo/','Финансовый анализ','▥'],
['29','SINERGY FINANCE','Планирование капитала и мультичейн-кошелёк; облачная версия не синхронизирует данные аккаунта','finance','/synergy.github.io/apps/finance/index.html','Открыть приложение','◈'],
['13','ИИ ОЛЬГА','Интеллектуальный ассистент и инструменты','ai','/synergy.github.io/ai/','Помощник ИИ','◎'],
['14','ИИ ВИДЕО','Медиапроизводство и видео','ai','/synergy.github.io/video/','Интерфейс','▷'],
['15','ИИ РЕКЛАМА','Реклама и контент для кампаний','ai','/synergy.github.io/advert/','Рекламные материалы','✳'],
['16','ИИ МАРКЕТ','Подготовка карточек товаров и управление ассортиментом','ai','/synergy.github.io/market/','Каталог товаров','⌁'],
['17','СИСТЕМА УПРАВЛЕНИЯ БИЗНЕСОМ','Продукты, бизнес-процессы и партнёры','ai','/synergy.github.io/mvp.html','SITE','↗'],
['18','ОБЗОР СЕРВИСОВ','Управление подключениями и настройками сервисов','system','/synergy.github.io/nexus/','Подключения','⌘'],
['30','SINERGY SUPER APP','Общий каталог сервисов SYNERGY и точки перехода между продуктами','system','/synergy.github.io/ecosystem/','Каталог экосистемы','⌘'],
['19','АРХИВ ДАННЫХ','Сжатие и восстановление пользовательских данных','system','/synergy.github.io/archiver.html','Работа с данными','▧'],
['23','ИИ Авито','Управление объявлениями, обращениями, AI-ответами и CRM','ai','/synergy.github.io/solutions/avito/','Объявления и обращения','✳'],
['24','ИНТЕГРАЦИИ ИИ','API и MCP discovery, политики и безопасное исполнение','system','/synergy.github.io/solutions/meta-api/','Подключения сервисов','⌘'],
['25','ИИ Рабочее пространство','Единый центр задач, агентов, разрешений и результатов','system','/synergy.github.io/solutions/workspace/','Управление задачами','▦'],
['26','ИИ АВТОПИЛОТ','Планирование задач и контроль их выполнения','system','/synergy.github.io/portal/autopilot/','Автоматизация','⬡'],
['27','ИИ Кэшбэк','Кэшбэк, промокоды, полная стоимость покупки и контроль экономии','finance','/synergy.github.io/solutions/cashback/','Поиск выгодных предложений','◈'],
['28','ИИ CRM КЛИЕНТОВ','Клиентская база Синергии: карточки, этапы сделок и лиды из ИИ СММ и ИИ Лид-Радара','ai','/synergy.github.io/portal/autopilot/?view=leads','Кабинет продукта','◈']
];
const glossary=new Map((window.SYNERGY_PRODUCT_GLOSSARY||[]).map(product=>[product.id,product]));for(const service of services){const product=glossary.get(service[0]);if(product)service[1]=product.canonicalName}const el=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!==undefined)e.textContent=txt;return e};let group='all';const target=document.querySelector('#cards'),search=document.querySelector('#search'),matchCount=document.querySelector('#match-count');const refreshMatchCount=(count=Number(matchCount?.dataset.currentCount||services.length))=>{if(!matchCount)return;matchCount.dataset.currentCount=String(count);const translated=window.SynergyPortalLanguage?.t?.('portal.catalog.matchCount',{count});matchCount.textContent=typeof translated==='string'&&translated!=='portal.catalog.matchCount'?translated:`${count} сервисов`};const countProbe=document.querySelector('[data-i18n="portal.hero.line1"]');if(countProbe)new MutationObserver(()=>refreshMatchCount()).observe(countProbe,{childList:true,subtree:true,characterData:true});window.addEventListener('synergy:localechange',()=>refreshMatchCount());
function update(){const q=search.value.toLocaleLowerCase('ru').trim();target.replaceChildren();let count=0;for(const [n,name,description,category,href,kind,symbol] of services){if(group!=='all'&&category!==group)continue;if(q && !(name+' '+description+' '+category).toLocaleLowerCase('ru').includes(q))continue;count++;const card=el('a','card');card.href=href.startsWith('/synergy.github.io/')?'../'+href.slice('/synergy.github.io/'.length):href.startsWith('/synergy.github.io/')?'..'+href:href;const head=el('div','card-head');const categoryLabel=el('small','',n+' / ');const categoryName=el('span','',category.toUpperCase());categoryName.dataset.i18n='portal.category.'+category;categoryLabel.append(categoryName);head.append(categoryLabel,el('span','symbol',symbol));const nameEl=el('h3','',name);const desc=el('p','',description);desc.dataset.i18n='portal.product.'+n+'.description';const foot=el('div','card-foot');const kindLabel=el('span','flag',kind);kindLabel.dataset.i18n='portal.product.'+n+'.kind';foot.append(kindLabel,el('span','arrow','↗'));card.append(head,nameEl,desc,foot);target.append(card)}refreshMatchCount(count);if(!count){const empty=el('p','empty','Ничего не найдено. Измени запрос.');empty.dataset.i18n='portal.search.empty';target.append(empty)}}
for(const category of ['all','smm','finance','ai','system']){const el=document.querySelector('[data-count="'+category+'"]');if(el)el.textContent=services.filter(item=>category==='all'||item[3]===category).length}const total=document.querySelector('#catalog-total');if(total)total.textContent=services.length;search.addEventListener('input',update);document.querySelectorAll('.filter').forEach(b=>b.addEventListener('click',()=>{group=b.dataset.filter;document.querySelectorAll('.filter').forEach(x=>(x.classList.toggle('active',x===b),x.setAttribute('aria-pressed',String(x===b))));update()}));update();
// Product entry points use the shared customer account; infrastructure diagnostics stay out of the product catalog.
})();
