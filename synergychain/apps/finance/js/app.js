(() => {
  'use strict';

  const qs = (s, root = document) => root.querySelector(s);
  const qsa = (s, root = document) => [...root.querySelectorAll(s)];
  const now = () => new Date();
  const isoDate = (d = now()) => d.toISOString().slice(0, 10);
  const monthKey = (d = now()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  const uid = (prefix = 'id') => `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
  const num = value => Number.isFinite(Number(value)) ? Number(value) : 0;
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  const esc = value => String(value ?? '').replace(/[&<>'"]/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[ch]));
  const STORAGE_KEY = 'sinergy_finance_state_v1';
  const currencySymbols = {KZT:'₸',RUB:'₽',USD:'$',EUR:'€',GBP:'£',CNY:'¥',JPY:'¥',AED:'د.إ',TRY:'₺',CHF:'CHF',UAH:'₴',GEL:'₾',USDT:'₮',USDC:'USDC',BTC:'₿',ETH:'Ξ',POL:'POL',SYNA:'SYNA',SYNR:'SYNR'};
  const currencyNames = {KZT:'Казахстанский тенге',RUB:'Российский рубль',USD:'Доллар США',EUR:'Евро',GBP:'Фунт стерлингов',CNY:'Китайский юань',JPY:'Японская иена',AED:'Дирхам ОАЭ',TRY:'Турецкая лира',CHF:'Швейцарский франк',UAH:'Украинская гривна',GEL:'Грузинский лари',USDT:'Tether USD',USDC:'USD Coin',BTC:'Bitcoin',ETH:'Ethereum',POL:'Polygon',SYNA:'Synergy',SYNR:'Synergy Reserve'};
  const currencyCodes = Object.keys(currencyNames);
  const fiatCodes=['KZT','RUB','USD','EUR','GBP','CNY','JPY','AED','TRY','CHF','UAH','GEL'];
  const quickDisplayCurrencies=['KZT','RUB','USD','EUR','GBP','CNY','JPY','AED','TRY','CHF','UAH','GEL','USDT','USDC'];
  const accountTypes = {
    bank_account:'Банковский счёт',checking:'Расчётный счёт',card:'Банковская карта',cash:'Наличные',
    savings:'Накопительный счёт',deposit:'Вклад / депозит',broker:'Брокерский счёт',investment:'Инвестиционный счёт',
    crypto:'Криптокошелёк',ewallet:'Электронный кошелёк',business:'Бизнес-счёт',escrow:'Эскроу',other:'Другой счёт'
  };
  const baseAssetTypes = {
    cash:'Наличные',bank_balance:'Средства на счетах',savings:'Накопления',deposit:'Вклад / депозит',broker_cash:'Деньги у брокера',
    property:'Недвижимость',land:'Земля',business:'Бизнес',vehicle:'Транспорт',equipment:'Оборудование',
    precious_metal:'Драгоценные металлы',receivable:'Дебиторская задолженность',intellectual_property:'Интеллектуальная собственность',
    collectible:'Коллекционные активы',insurance_cash_value:'Накопительное страхование',other:'Другое'
  };
  const assetTypes = {...baseAssetTypes};
  const debtTypes = {credit_card:'Кредитная карта',consumer:'Потребительский кредит',mortgage:'Ипотека',microloan:'Микрозайм',personal:'Личный долг',business:'Бизнес-кредит',installment:'Рассрочка',tax_debt:'Налоговая задолженность',overdraft:'Овердрафт',other:'Другое обязательство'};
  const investmentTypes = {stock:'Акция',bond:'Облигация',fund:'ETF / фонд',crypto:'Криптовалюта',metal:'Металл',real_estate_fund:'Фонд недвижимости',deposit:'Инвестиционный депозит',startup:'Доля в стартапе',other:'Другое'};
  const accountAccents = {green:'rgba(0,239,115,.35)',lime:'rgba(170,255,75,.35)',white:'rgba(255,255,255,.25)',violet:'rgba(167,139,250,.35)',gold:'rgba(255,207,91,.35)',cyan:'rgba(75,225,255,.35)',orange:'rgba(255,153,72,.35)'};

  const builtInCategories = [
    {id:'groceries',name:'Продукты',icon:'▦',type:'expense',keywords:['magnum','small','магазин','market','супермаркет','продукт','гипермаркет','food']},
    {id:'cafes',name:'Кафе и рестораны',icon:'◉',type:'expense',keywords:['кафе','coffee','restaurant','ресторан','burger','kfc','mcdonald','doner','еда']},
    {id:'transport',name:'Общественный транспорт и такси',icon:'↗',type:'expense',keywords:['такси','yandex go','uber','indriver','автобус','metro','метро','проезд']},
    {id:'fuel',name:'Топливо и автомобиль',icon:'⛽',type:'expense',keywords:['бензин','gas','азс','топливо','шиномонтаж','автомойка','парковка']},
    {id:'rent',name:'Аренда жилья',icon:'⌂',type:'expense',keywords:['аренда','rent','квартира','найм жилья']},
    {id:'utilities',name:'ЖКХ и коммунальные услуги',icon:'⌁',type:'expense',keywords:['коммунал','квартплата','электро','вода','газ','жкх','отопление']},
    {id:'home',name:'Дом и быт',icon:'⌂',type:'expense',keywords:['дом','хозтовары','мебель','посуда','быт']},
    {id:'repairs',name:'Ремонт и обслуживание',icon:'⚒',type:'expense',keywords:['ремонт','сервис','обслуживание','мастер']},
    {id:'health',name:'Медицина',icon:'+',type:'expense',keywords:['clinic','клиник','doctor','врач','мед','анализ','стоматолог']},
    {id:'pharmacy',name:'Аптеки и лекарства',icon:'✚',type:'expense',keywords:['аптек','pharm','лекарств','таблетк']},
    {id:'shopping',name:'Покупки',icon:'◇',type:'expense',keywords:['wildberries','ozon','kaspi магазин','shop','покупка']},
    {id:'clothing',name:'Одежда и обувь',icon:'♢',type:'expense',keywords:['одежд','обув','fashion','бутик']},
    {id:'electronics',name:'Электроника и техника',icon:'▣',type:'expense',keywords:['техника','электроника','смартфон','ноутбук','computer']},
    {id:'entertainment',name:'Развлечения',icon:'✦',type:'expense',keywords:['кино','cinema','game','игр','театр','развлеч']},
    {id:'travel',name:'Путешествия',icon:'✈',type:'expense',keywords:['отель','hotel','билет','авиа','travel','поездка','тур']},
    {id:'education',name:'Образование и книги',icon:'▤',type:'expense',keywords:['курс','образован','school','школ','university','университет','книг']},
    {id:'subscriptions',name:'Подписки',icon:'∞',type:'expense',keywords:['subscription','подписк','netflix','spotify','youtube premium','cloud']},
    {id:'communication',name:'Связь и интернет',icon:'⌁',type:'expense',keywords:['tele2','beeline','activ','kcell','интернет','мобильная связь']},
    {id:'family',name:'Семья',icon:'♡',type:'expense',keywords:['семья','родител','family']},
    {id:'children',name:'Дети',icon:'☆',type:'expense',keywords:['дети','child','садик','игрушк']},
    {id:'pets',name:'Домашние животные',icon:'♧',type:'expense',keywords:['зоомагазин','ветеринар','корм','pet']},
    {id:'gifts',name:'Подарки',icon:'🎁',type:'expense',keywords:['подар','gift','цветы']},
    {id:'charity',name:'Благотворительность',icon:'♥',type:'expense',keywords:['благотвор','пожертв','donation']},
    {id:'beauty',name:'Красота и уход',icon:'✧',type:'expense',keywords:['салон','косметик','парикмахер','beauty']},
    {id:'sports',name:'Спорт и фитнес',icon:'⚡',type:'expense',keywords:['фитнес','спорт','gym','зал']},
    {id:'insurance',name:'Страхование',icon:'◈',type:'expense',keywords:['страхов','insurance','полис']},
    {id:'debt_payment',name:'Платежи по долгам',icon:'⚑',type:'expense',keywords:['кредит','займ','loan','рассроч','долг','ипотека']},
    {id:'taxes',name:'Налоги',icon:'%',type:'expense',keywords:['налог','tax','ипн','ндфл']},
    {id:'fees',name:'Банковские комиссии',icon:'¤',type:'expense',keywords:['комисси','fee','обслуживание карты']},
    {id:'business_expense',name:'Расходы бизнеса',icon:'⌘',type:'expense',keywords:['реклама','подрядчик','бизнес расход','crm','хостинг']},
    {id:'other_expense',name:'Прочие расходы',icon:'−',type:'expense',keywords:[]},

    {id:'salary',name:'Зарплата',icon:'↑',type:'income',keywords:['salary','зарплат','оклад']},
    {id:'advance',name:'Аванс',icon:'↥',type:'income',keywords:['аванс']},
    {id:'bonus',name:'Премия и бонус',icon:'★',type:'income',keywords:['премия','bonus','бонус']},
    {id:'business_income',name:'Доход бизнеса',icon:'✧',type:'income',keywords:['business','бизнес','выручка','оплата услуг']},
    {id:'sales',name:'Продажи товаров',icon:'▰',type:'income',keywords:['продажа','товар','маркетплейс']},
    {id:'freelance',name:'Фриланс и заказы',icon:'⌘',type:'income',keywords:['freelance','фриланс','гонорар','mql5','заказ']},
    {id:'consulting',name:'Консалтинг',icon:'◫',type:'income',keywords:['консалтинг','консультац','consulting']},
    {id:'royalties',name:'Роялти и авторские выплаты',icon:'✎',type:'income',keywords:['роялти','авторск','royalty','статья']},
    {id:'rental_income',name:'Доход от аренды',icon:'⌂',type:'income',keywords:['арендный доход','сдача квартиры','rent income']},
    {id:'investment_income',name:'Инвестиционный доход',icon:'△',type:'income',keywords:['инвестиционный доход','прибыль брокер']},
    {id:'dividends',name:'Дивиденды',icon:'◬',type:'income',keywords:['дивиденд','dividend']},
    {id:'interest_income',name:'Проценты и купоны',icon:'%',type:'income',keywords:['купон','процент по вкладу','interest']},
    {id:'capital_gain',name:'Прибыль от продажи активов',icon:'↗',type:'income',keywords:['capital gain','прибыль от продажи','фиксация прибыли']},
    {id:'pension',name:'Пенсия',icon:'◉',type:'income',keywords:['пенсия','pension']},
    {id:'benefits',name:'Пособия и социальные выплаты',icon:'▥',type:'income',keywords:['пособие','социальная выплата','benefit']},
    {id:'gifts_income',name:'Подарки и помощь',icon:'♡',type:'income',keywords:['подарок','помощь','gift']},
    {id:'cashback',name:'Кэшбэк',icon:'↶',type:'income',keywords:['cashback','кэшбэк']},
    {id:'refund',name:'Возврат покупки',icon:'↶',type:'income',keywords:['refund','возврат']},
    {id:'tax_refund',name:'Возврат налогов',icon:'%',type:'income',keywords:['налоговый вычет','tax refund']},
    {id:'asset_sale',name:'Продажа имущества',icon:'◇',type:'income',keywords:['продажа имущества','продал автомобиль','продажа актива']},
    {id:'other_income',name:'Прочие доходы',icon:'+',type:'income',keywords:[]},
    {id:'transfer',name:'Перевод между счетами',icon:'⇄',type:'transfer',keywords:[]}
  ];
  const categories = [...builtInCategories];
  const categoryMap = {};
  function rebuildTaxonomy(custom=[]) {
    const safeCustom=(Array.isArray(custom)?custom:[]).filter(c=>c&&['expense','income'].includes(c.type)&&c.id&&c.name).map(c=>({...c,keywords:Array.isArray(c.keywords)?c.keywords:[]}));
    categories.splice(0,categories.length,...builtInCategories,...safeCustom);
    for(const key of Object.keys(categoryMap))delete categoryMap[key];
    Object.assign(categoryMap,Object.fromEntries(categories.map(c=>[c.id,c])));
    for(const key of Object.keys(assetTypes))if(key.startsWith('custom_asset_'))delete assetTypes[key];
    Object.assign(assetTypes,baseAssetTypes);
    for(const c of (Array.isArray(custom)?custom:[]).filter(c=>c?.type==='asset'&&c.id&&c.name))assetTypes[c.id]=c.name;
  }
  rebuildTaxonomy();

  const banks = [
    {id:'kaspi',name:'Kaspi Bank',logo:'K',country:'Казахстан',format:'CSV / TXT',oauth:false},
    {id:'halyk',name:'Halyk Bank',logo:'H',country:'Казахстан',format:'CSV / TXT',oauth:false},
    {id:'freedom',name:'Freedom Bank',logo:'F',country:'Казахстан',format:'CSV / TXT',oauth:false},
    {id:'forte',name:'ForteBank',logo:'FB',country:'Казахстан',format:'CSV / TXT',oauth:false},
    {id:'jusan',name:'Alatau City Bank',logo:'A',country:'Казахстан',format:'CSV / TXT',oauth:false},
    {id:'bereke',name:'Bereke Bank',logo:'B',country:'Казахстан',format:'CSV / TXT',oauth:false},
    {id:'eurasian',name:'Eurasian Bank',logo:'E',country:'Казахстан',format:'CSV / TXT',oauth:false},
    {id:'openbanking',name:'Open Banking / API',logo:'API',country:'Официальный агрегатор',format:'OAuth 2.0',oauth:true}
  ];

  const defaultState = () => ({
    schema: 3,
    profile: {name:'Евгений',currency:'KZT',displayCurrency:'KZT',freedomMonths:300,householdMode:false,accountGroupFilter:'all',analyticsPeriod:'month',analyticsFrom:'',analyticsTo:'',homeCapitalRange:'3m',capitalRange:'1y',fxMeta:{source:'',updatedAt:'',nextUpdate:''},fxRates:{KZT:1,RUB:5.2,USD:500,EUR:545,GBP:635,CNY:69,JPY:3.35,AED:136,TRY:14.5,CHF:570,UAH:12,GEL:185,USDT:500,USDC:500,BTC:32500000,ETH:1750000,POL:110,SYNA:1,SYNR:1}},
    household: {members:[],sharedRatio:50},
    customCategories: [], accountGroups: [{id:'group_main',name:'Основные деньги',icon:'◫',accent:'green'}], historySnapshots: [], libraryProgress: {completed:[],favorites:[]},
    recurring: [], receiptScans: [], growthQuests: [],
    scenario: {years:5,incomeGrowth:5,expenseCut:5,returnRate:8,inflation:6,monthlyContribution:0},
    intelligence: {acceptedActions:[],dismissedLeaks:[],lastReview:''},
    accounts: [{id:uid('acc'),name:'Наличные',type:'cash',currency:'KZT',nativeOpeningBalance:0,openingBalance:0,bank:'',last4:'',accent:'green',groupId:'group_main',includeNetWorth:true,createdAt:new Date().toISOString()}],
    transactions: [], assets: [], debts: [], investments: [], budgets: [], goals: [], imports: [],
    bankConnections: {},
    game: {bonusXp:0,checkins:[],lastCheckin:'',streak:0},
    meta: {createdAt:new Date().toISOString(),updatedAt:new Date().toISOString()}
  });

  function normalizeState(raw) {
    const base = defaultState();
    if (!raw || typeof raw !== 'object') return base;
    const state = {...base, ...raw};
    state.profile = {...base.profile, ...(raw.profile || {})};
    if(!currencyCodes.includes(state.profile.displayCurrency))state.profile.displayCurrency=state.profile.currency;
    state.household = {...base.household, ...(raw.household || {})};
    state.scenario = {...base.scenario, ...(raw.scenario || {})};
    state.intelligence = {...base.intelligence, ...(raw.intelligence || {})};
    state.game = {...base.game, ...(raw.game || {})};
    state.meta = {...base.meta, ...(raw.meta || {})};
    for (const key of ['accounts','transactions','assets','debts','investments','budgets','goals','imports','recurring','receiptScans','growthQuests','customCategories','accountGroups','historySnapshots']) {
      if (!Array.isArray(state[key])) state[key] = [];
    }
    if (!state.accounts.length) state.accounts = base.accounts;
    if (!state.accountGroups.length) state.accountGroups = base.accountGroups;
    if (!state.libraryProgress || typeof state.libraryProgress !== 'object') state.libraryProgress = {completed:[],favorites:[]};
    if (!Array.isArray(state.libraryProgress.completed)) state.libraryProgress.completed=[];
    if (!Array.isArray(state.libraryProgress.favorites)) state.libraryProgress.favorites=[];
    if (!state.profile.fxRates || typeof state.profile.fxRates !== 'object') state.profile.fxRates={};
    currencyCodes.forEach(code=>{if(code===state.profile.currency)state.profile.fxRates[code]=1;else if(!Number.isFinite(Number(state.profile.fxRates[code]))||Number(state.profile.fxRates[code])<=0)state.profile.fxRates[code]=base.profile.fxRates[code]||1});
    state.accounts.forEach(a=>{
      if(!a.groupId)a.groupId=state.accountGroups[0]?.id||'group_main';
      if(!a.currency)a.currency=state.profile.currency;
      if(!Number.isFinite(Number(a.nativeOpeningBalance)))a.nativeOpeningBalance=Number(a.openingBalance)||0;
      if(!Number.isFinite(Number(a.openingBalance)))a.openingBalance=(Number(a.nativeOpeningBalance)||0)*(a.currency===state.profile.currency?1:Number(state.profile.fxRates[a.currency])||1);
    });
    const accountById=Object.fromEntries(state.accounts.map(a=>[a.id,a]));
    state.transactions.forEach(t=>{
      const source=accountById[t.accountId],target=accountById[t.toAccountId];
      if(!t.currency)t.currency=source?.currency||state.profile.currency;
      if(!Number.isFinite(Number(t.nativeAmount)))t.nativeAmount=(Number(t.amount)||0)/(t.currency===state.profile.currency?1:Number(state.profile.fxRates[t.currency])||1);
      if(t.type==='transfer'){
        if(!t.toCurrency)t.toCurrency=target?.currency||state.profile.currency;
        if(!Number.isFinite(Number(t.toNativeAmount)))t.toNativeAmount=(Number(t.amount)||0)/(t.toCurrency===state.profile.currency?1:Number(state.profile.fxRates[t.toCurrency])||1);
        if(!Number.isFinite(Number(t.toBaseAmount)))t.toBaseAmount=toBase(t.toNativeAmount,t.toCurrency);
      }
      t.baseAmount=Number(t.amount)||0;
    });
    rebuildTaxonomy(state.customCategories);
    if (!state.bankConnections || typeof state.bankConnections !== 'object') state.bankConnections = {};
    if (!Array.isArray(state.household.members)) state.household.members = [];
    state.schema = 3;
    return state;
  }

  function loadState() {
    try { return normalizeState(JSON.parse(localStorage.getItem(STORAGE_KEY))); }
    catch { return defaultState(); }
  }

  let state = loadState();
  let route = 'home';
  let pendingImport = [];
  let pendingImportFile = '';
  let pendingConfirm = null;

  function recordDailySnapshot() {
    const key=isoDate();
    const m=computeMetrics();
    const snap={date:key,netWorth:m.netWorth,assetsTotal:m.assetsTotal,liabilities:m.liabilities,liquid:m.liquid,fixedAssets:m.fixedAssets,investments:m.investments,income:m.income,expense:m.expense};
    const index=state.historySnapshots.findIndex(x=>x.date===key);
    if(index>=0)state.historySnapshots[index]=snap;else state.historySnapshots.push(snap);
    state.historySnapshots=state.historySnapshots.sort((a,b)=>String(a.date).localeCompare(String(b.date))).slice(-740);
  }

  function saveState(render = true) {
    rebuildTaxonomy(state.customCategories);
    state.meta.updatedAt = new Date().toISOString();
    recordDailySnapshot();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    if (render) renderAll();
  }

  function fxRate(currency) {
    const code=String(currency||state.profile.currency).toUpperCase();
    if(code===state.profile.currency)return 1;
    const rate=num(state.profile.fxRates?.[code]);
    return rate>0?rate:1;
  }
  function toBase(value,currency){return num(value)*fxRate(currency)}
  function fromBase(value,currency){return num(value)/fxRate(currency)}
  function symbol(currency=state.profile.currency) { return currencySymbols[currency] || currency; }
  function moneyIn(value,currency=state.profile.currency,compact=false) {
    const amount=num(value),code=String(currency||state.profile.currency).toUpperCase();
    try{return new Intl.NumberFormat('ru-RU',{style:'currency',currency:code,maximumFractionDigits:compact?0:(Math.abs(amount)<100?4:2),notation:compact?'compact':'standard'}).format(amount)}
    catch{return `${amount.toLocaleString('ru-RU',{maximumFractionDigits:4})} ${symbol(code)}`}
  }
  function displayCurrency(){const c=String(state.profile.displayCurrency||state.profile.currency).toUpperCase();return currencyCodes.includes(c)?c:state.profile.currency}
  function money(value, compact = false) { const c=displayCurrency();return moneyIn(c===state.profile.currency?value:fromBase(value,c),c,compact); }
  function revalueNativeMoney(){
    state.accounts.forEach(a=>{a.openingBalance=toBase(a.nativeOpeningBalance,a.currency)});
    state.transactions.forEach(t=>{t.amount=toBase(t.nativeAmount,t.currency);t.baseAmount=t.amount;t.fxRate=fxRate(t.currency);if(t.type==='transfer'){t.toFxRate=fxRate(t.toCurrency);t.toBaseAmount=toBase(t.toNativeAmount,t.toCurrency)}});
  }
  async function refreshFxRates(silent=false){
    const base=state.profile.currency;
    if(!fiatCodes.includes(base)){if(!silent)toast('Автокурсы доступны для фиатной основной валюты','error');return false}
    const status=qs('#fxRatesStatus');if(status)status.textContent='Получаю актуальные курсы…';
    try{
      const r=await fetch(`https://open.er-api.com/v6/latest/${encodeURIComponent(base)}`,{headers:{Accept:'application/json'}}),d=await r.json();
      if(!r.ok||d?.result!=='success'||!d?.rates)throw Error(d?.['error-type']||`FX HTTP ${r.status}`);
      if(!Number.isFinite(Number(d.rates[base]))||Number(d.rates[base])<=0)throw Error('Нет базового FX курса');
      for(const code of fiatCodes){const direct=Number(d.rates[code]);if(code===base)state.profile.fxRates[code]=1;else if(direct>0)state.profile.fxRates[code]=1/direct}
      const usd=base==='USD'?1:state.profile.fxRates.USD;if(usd>0){state.profile.fxRates.USDT=usd;state.profile.fxRates.USDC=usd}
      state.profile.fxMeta={source:'ExchangeRate-API Open Access',updatedAt:new Date().toISOString(),nextUpdate:d.time_next_update_utc||'',providerBase:base};
      revalueNativeMoney();saveState(false);renderAll();document.dispatchEvent(new CustomEvent('sinergy:fx-updated',{detail:{base,updatedAt:state.profile.fxMeta.updatedAt}}));if(!silent)toast('Курсы валют обновлены автоматически');return true
    }catch(e){if(status)status.textContent='Не удалось обновить · используются сохранённые курсы';if(!silent)toast('Не удалось получить курсы: '+(e?.message||e),'error');return false}
  }
  function maybeRefreshFxRates(){const t=Date.parse(state.profile.fxMeta?.updatedAt||0),age=Date.now()-(Number.isFinite(t)?t:0);if(navigator.onLine&&age>20*3600*1000)setTimeout(()=>refreshFxRates(true),1200)}
  function setDisplayCurrency(code){code=String(code||'').toUpperCase();if(!currencyCodes.includes(code))return;state.profile.displayCurrency=code;saveState();document.dispatchEvent(new CustomEvent('sinergy:currency-changed',{detail:{currency:code}}));}
  function pct(value, digits = 0) { return `${num(value).toFixed(digits)}%`; }
  function dateLabel(value) {
    const d = new Date(value + (String(value).length === 10 ? 'T12:00:00' : ''));
    if (Number.isNaN(d.getTime())) return value || '—';
    return d.toLocaleDateString('ru-RU', {day:'2-digit',month:'short',year:d.getFullYear() !== now().getFullYear() ? 'numeric' : undefined});
  }
  function monthName(key) {
    const [y,m] = key.split('-').map(Number);
    return new Date(y,m-1,1).toLocaleDateString('ru-RU',{month:'long',year:'numeric'});
  }
  function haptic(strength = 18) { try { window.Android?.haptic(strength); } catch {} }
  function toast(message, type = '') {
    const node = document.createElement('div');
    node.className = `toast ${type}`;
    node.textContent = message;
    qs('#toastStack').append(node);
    setTimeout(() => node.remove(), 3200);
  }
  function empty(title, text) { return `<div class="empty"><b>${esc(title)}</b><span>${esc(text)}</span></div>`; }

  function startOfPeriod(period) {
    const d = now();
    if (period === 'month') return new Date(d.getFullYear(), d.getMonth(), 1);
    if (period === '90') return new Date(d.getTime() - 89 * 86400000);
    if (period === 'year') return new Date(d.getFullYear(), 0, 1);
    return new Date(0);
  }

  function txInPeriod(tx, period = 'month') { return new Date(`${tx.date}T12:00:00`) >= startOfPeriod(period); }
  function currentMonthTransactions() { return state.transactions.filter(t => String(t.date).startsWith(monthKey())); }
  function transactionsByMonth(months = 6) {
    const result = [];
    const d = now();
    for (let i = months - 1; i >= 0; i--) {
      const date = new Date(d.getFullYear(), d.getMonth() - i, 1);
      const key = monthKey(date);
      const txs = state.transactions.filter(t => String(t.date).startsWith(key));
      result.push({key,date, income:sum(txs.filter(t=>t.type==='income').map(t=>t.amount)), expense:sum(txs.filter(t=>t.type==='expense').map(t=>t.amount))});
    }
    return result;
  }
  function sum(values) { return values.reduce((a,b) => a + num(b), 0); }

  function accountBalances() {
    const balances = Object.fromEntries(state.accounts.map(a => [a.id, num(a.openingBalance)]));
    for (const tx of state.transactions) {
      if (!(tx.accountId in balances)) continue;
      const base=Math.abs(num(tx.baseAmount??tx.amount));
      if (tx.type === 'income') balances[tx.accountId] += base;
      if (tx.type === 'expense') balances[tx.accountId] -= base;
      if (tx.type === 'transfer') {
        balances[tx.accountId] -= base;
        if (tx.toAccountId in balances) balances[tx.toAccountId] += Math.abs(num(tx.toBaseAmount??base));
      }
    }
    return balances;
  }
  function accountBalancesNative() {
    const accounts=Object.fromEntries(state.accounts.map(a=>[a.id,a]));
    const balances=Object.fromEntries(state.accounts.map(a=>[a.id,num(a.nativeOpeningBalance)]));
    for(const tx of state.transactions){
      const source=accounts[tx.accountId];if(!source||!(tx.accountId in balances))continue;
      const sourceAmount=Math.abs(Number.isFinite(Number(tx.nativeAmount))?num(tx.nativeAmount):fromBase(tx.amount,source.currency));
      if(tx.type==='income')balances[tx.accountId]+=sourceAmount;
      else if(tx.type==='expense')balances[tx.accountId]-=sourceAmount;
      else if(tx.type==='transfer'){
        balances[tx.accountId]-=sourceAmount;
        const target=accounts[tx.toAccountId];
        if(target&&tx.toAccountId in balances){const targetAmount=Math.abs(Number.isFinite(Number(tx.toNativeAmount))?num(tx.toNativeAmount):fromBase(tx.amount,target.currency));balances[tx.toAccountId]+=targetAmount}
      }
    }
    return balances;
  }

  function computeMetrics() {
    const balances = accountBalances();
    const includedAccounts = state.accounts.filter(a => a.includeNetWorth !== false);
    const liquid = sum(includedAccounts.map(a => balances[a.id]));
    const fixedAssets = sum(state.assets.map(a => a.value));
    const investments = sum(state.investments.map(i => num(i.quantity) * num(i.currentPrice)));
    const liabilities = sum(state.debts.map(d => d.balance));
    const assetsTotal = liquid + fixedAssets + investments;
    const netWorth = assetsTotal - liabilities;
    const monthTx = currentMonthTransactions();
    const income = sum(monthTx.filter(t => t.type === 'income').map(t => t.amount));
    const expense = sum(monthTx.filter(t => t.type === 'expense').map(t => t.amount));
    const cashflow = income - expense;
    const monthSeries = transactionsByMonth(3);
    const activeExpenseMonths = monthSeries.filter(x => x.expense > 0);
    const avgExpense = activeExpenseMonths.length ? sum(activeExpenseMonths.map(x=>x.expense)) / activeExpenseMonths.length : expense;
    const activeIncomeMonths = monthSeries.filter(x => x.income > 0);
    const avgIncome = activeIncomeMonths.length ? sum(activeIncomeMonths.map(x=>x.income)) / activeIncomeMonths.length : income;
    const savingsRate = income > 0 ? cashflow / income * 100 : 0;
    const reserveMonths = avgExpense > 0 ? Math.max(0, liquid) / avgExpense : 0;
    const debtRatio = assetsTotal > 0 ? liabilities / assetsTotal * 100 : (liabilities > 0 ? 100 : 0);
    const minPayments = sum(state.debts.map(d=>d.minPayment));
    const debtService = avgIncome > 0 ? minPayments / avgIncome * 100 : (minPayments > 0 ? 100 : 0);
    const budgets = currentBudgets();
    const budgetScores = budgets.map(b => b.spent <= b.limit ? 100 : clamp(100 - ((b.spent - b.limit) / Math.max(1,b.limit) * 100),0,100));
    const budgetCompliance = budgetScores.length ? sum(budgetScores)/budgetScores.length : (state.transactions.length ? 45 : 0);
    const cashflowScore = income > 0 ? clamp(45 + savingsRate * 2.2,0,100) : (expense > 0 ? 10 : 0);
    const reserveScore = clamp(reserveMonths / 6 * 100,0,100);
    const debtScore = liabilities === 0 ? 100 : clamp(100 - debtRatio*.55 - debtService*.65,0,100);
    const diversityCount = [liquid > 0,fixedAssets > 0,investments > 0].filter(Boolean).length;
    const diversityScore = state.accounts.length + state.assets.length + state.investments.length ? clamp(25 + diversityCount*25,0,100) : 0;
    const health = Math.round(cashflowScore*.28 + reserveScore*.24 + debtScore*.24 + budgetCompliance*.14 + diversityScore*.10);
    return {balances,liquid,fixedAssets,investments,liabilities,assetsTotal,netWorth,income,expense,cashflow,avgExpense,avgIncome,savingsRate,reserveMonths,debtRatio,debtService,minPayments,budgetCompliance,cashflowScore,reserveScore,debtScore,diversityScore,health};
  }

  function currentBudgets() {
    const key = monthKey();
    const txs = currentMonthTransactions().filter(t=>t.type==='expense');
    return state.budgets.filter(b => b.month === key).map(b => ({...b,spent:sum(txs.filter(t=>t.category===b.category).map(t=>t.amount))}));
  }

  function inferCategory(description, type) {
    const text = String(description || '').toLowerCase();
    const matches = categories.filter(c => c.type === type && c.keywords.some(k => text.includes(k.toLowerCase())));
    return matches[0]?.id || (type === 'income' ? 'other_income' : 'other_expense');
  }

  function buildQuests(metrics = computeMetrics()) {
    const txCount = state.transactions.length;
    const budgets = currentBudgets();
    const debtOriginal = sum(state.debts.map(d=>Math.max(num(d.originalBalance),num(d.balance))));
    const debtPaid = Math.max(0,debtOriginal - metrics.liabilities);
    const debtProgress = debtOriginal > 0 ? debtPaid / debtOriginal * 100 : 100;
    const quests = [
      {id:'map',title:'Соберите финансовую карту',text:'Добавьте счёт и минимум 3 операции.',current:Math.min(3,txCount),target:3,complete:state.accounts.length>0&&txCount>=3,reward:100,icon:'⌖',route:'transactions'},
      {id:'budgets',title:'Поставьте щиты расходов',text:'Создайте 3 бюджета на текущий месяц.',current:Math.min(3,budgets.length),target:3,complete:budgets.length>=3,reward:150,icon:'◎',route:'plan'},
      {id:'cashflow',title:'Выйдите в плюс',text:'Сделайте денежный поток месяца положительным.',current:metrics.cashflow>0?1:0,target:1,complete:metrics.cashflow>0&&metrics.income>0,reward:200,icon:'↑',route:'transactions'},
      {id:'reserve',title:'Постройте первый резерв',text:'Накопите сумму одного месяца расходов.',current:Math.min(metrics.reserveMonths,1),target:1,complete:metrics.reserveMonths>=1,reward:250,icon:'▰',route:'plan'},
      {id:'debt',title:'Ослабьте босса-долг',text:'Погасите 20% первоначальной суммы долгов.',current:Math.min(debtProgress,20),target:20,complete:state.debts.length>0&&debtProgress>=20,reward:300,icon:'⚔',route:'capital'},
      {id:'invest',title:'Запустите двигатель капитала',text:'Добавьте первую инвестиционную позицию.',current:state.investments.length?1:0,target:1,complete:state.investments.length>0,reward:250,icon:'△',route:'capital'}
    ];
    return quests;
  }

  function calculateXp(metrics = computeMetrics()) {
    const questXp = sum(buildQuests(metrics).filter(q=>q.complete).map(q=>q.reward));
    const paidDebt = sum(state.debts.map(d=>Math.max(0,num(d.originalBalance)-num(d.balance))));
    return Math.round(
      num(state.game.bonusXp) + questXp +
      Math.min(state.transactions.length,100)*8 + state.accounts.length*35 + state.budgets.length*35 +
      state.goals.length*45 + state.assets.length*80 + state.investments.length*90 +
      state.growthQuests.filter(q=>q.status==='completed').length*180 + state.receiptScans.length*12 +
      Math.min(500,paidDebt/1000)
    );
  }

  function gameLevel(xp) { return Math.floor(xp / 500) + 1; }
  function rankForLevel(level) {
    if (level >= 12) return 'АРХИТЕКТОР СВОБОДЫ';
    if (level >= 9) return 'МАГНАТ КАПИТАЛА';
    if (level >= 6) return 'ИНВЕСТОР';
    if (level >= 4) return 'СТРАТЕГ';
    if (level >= 2) return 'УПРАВЛЯЮЩИЙ';
    return 'НОВИЧОК';
  }

  function healthLabel(score) {
    if (score >= 85) return ['Отличная форма','Система капитала работает устойчиво.'];
    if (score >= 70) return ['Устойчиво','Есть запас прочности, но остаются точки роста.'];
    if (score >= 50) return ['Нужен контроль','Финансовая система работает, но уязвима к сбоям.'];
    if (score >= 25) return ['Зона риска','Сначала восстановите денежный поток и резерв.'];
    return ['Нужны данные','Добавьте счета и операции для точной диагностики.'];
  }

  function svgLine(values, width, height, padding = 6) {
    if (!values.length) return {line:`M0 ${height/2} L${width} ${height/2}`,area:`M0 ${height} L0 ${height/2} L${width} ${height/2} L${width} ${height} Z`};
    const min = Math.min(...values), max = Math.max(...values);
    const range = max - min || Math.max(1,Math.abs(max));
    const points = values.map((v,i) => {
      const x = values.length === 1 ? width/2 : i/(values.length-1)*width;
      const y = padding + (max-v)/range*(height-padding*2);
      return [x,y];
    });
    const line = points.map((p,i)=>`${i?'L':'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ');
    const area = `${line} L${points.at(-1)[0].toFixed(1)} ${height} L${points[0][0].toFixed(1)} ${height} Z`;
    return {line,area};
  }

  function wealthHistory(metrics) {
    const months = transactionsByMonth(7);
    let current = metrics.netWorth;
    const values = [current];
    for (let i = months.length - 1; i > 0; i--) {
      current -= months[i].income - months[i].expense;
      values.unshift(current);
    }
    return values;
  }

  function renderNavigation() {
    qsa('[data-route]').forEach(btn => btn.classList.toggle('active', btn.dataset.route === route && (route!=='family-business' || (window.__sy88BusinessTab==='companies' ? btn.dataset.businessTab==='companies' : btn.dataset.businessTab!=='companies'))));
    const bar=document.querySelector('.bottom-nav'); if(bar && route!==window.__sy88LastNavRoute){const active=[...bar.querySelectorAll('[data-route]')].find(b=>b.dataset.route===route && (route!=='family-business'||b.dataset.businessTab===(window.__sy88BusinessTab==='companies'?'companies':undefined)));if(active)bar.scrollTo({left:Math.max(0,active.offsetLeft-bar.offsetLeft-bar.clientWidth/2+active.clientWidth/2),behavior:'instant'});window.__sy88LastNavRoute=route;}
    qsa('.route').forEach(page => page.classList.toggle('active', page.dataset.page === route));
    const appScroller=document.getElementById('mainContent');
    if(appScroller)appScroller.scrollTop=0;
    window.scrollTo({top:0,behavior:'instant'});
  }

  function renderHeader(metrics) {
    const xp = calculateXp(metrics), level = gameLevel(xp), within = xp % 500;
    qs('#levelMini').textContent = `LVL ${level}`;
    qs('#xpMini').style.width = `${within/500*100}%`;
    const initials = state.profile.name.trim().split(/\s+/).slice(0,2).map(x=>x[0]).join('').toUpperCase() || 'SF';
    qs('.avatar').textContent = initials;
    const cs=qs('#globalCurrencySelect');if(cs){const cur=displayCurrency();cs.innerHTML=quickDisplayCurrencies.map(c=>`<option value="${c}" ${c===cur?'selected':''}>${c} ${symbol(c)}</option>`).join('')}
  }

  const homePiePalette=['#2b7451','#87a994','#c8dcd0','#8094ae','#b79d72','#b68a83','#8882ad','#a4b1a5'];
  function compactFinanceAmount(value){
    const n=Math.abs(Number(value)||0);
    if(n<10000)return money(value,true);
    const unit=money(0).replace(/[\d\s\u00a0\u202f.,+\-]/g,'').trim();
    const scale=n>=1e9?1e9:n>=1e6?1e6:1e3;
    const suffix=scale===1e9?'млрд':scale===1e6?'млн':'тыс.';
    return `${value<0?'−':''}${new Intl.NumberFormat('ru-RU',{maximumFractionDigits:1}).format(n/scale)} ${suffix}${unit?' '+unit:''}`;
  }
  function monthCategoryRows(type){
    const today=isoDate(),from=`${today.slice(0,7)}-01`,totals={};
    (state.transactions||[]).forEach(tx=>{if(tx.type!==type||String(tx.date||'')<from||String(tx.date||'')>today)return;const id=tx.category||`other_${type}`;totals[id]=(totals[id]||0)+Math.abs(num(tx.amount))});
    const rows=Object.entries(totals).map(([category,value])=>({category,value})).sort((a,b)=>b.value-a.value);
    if(rows.length<=6)return rows;return[...rows.slice(0,5),{category:'__other__',value:sum(rows.slice(5).map(x=>x.value))}];
  }
  function renderHomeCategoryPie(type){
    const donut=qs(type==='income'?'#homeIncomeDonut':'#homeExpenseDonut'),legend=qs(type==='income'?'#homeIncomeLegend':'#homeExpenseLegend');if(!donut||!legend)return;
    const rows=monthCategoryRows(type),total=sum(rows.map(x=>x.value));donut.querySelector('strong').textContent=compactFinanceAmount(total);donut.title=money(total);
    if(!total){donut.style.background='conic-gradient(rgba(255,255,255,.08) 0 360deg)';legend.innerHTML='<div class="home-pie-empty">Нет операций в этом месяце</div>';return}
    let acc=0;const stops=rows.map((x,i)=>{const start=acc;acc+=x.value/total*360;return`${homePiePalette[i%homePiePalette.length]} ${start.toFixed(2)}deg ${acc.toFixed(2)}deg`});donut.style.background=`conic-gradient(${stops.join(',')})`;
    legend.innerHTML=rows.map((x,i)=>`<div><i style="--pie:${homePiePalette[i%homePiePalette.length]}"></i><span>${esc(x.category==='__other__'?'Прочее':categoryMap[x.category]?.name||x.category)}</span><b>${(x.value/total*100).toFixed(0)}%</b></div>`).join('');
  }

  function renderHome(metrics) {
    qs('#netWorthMain').textContent = money(metrics.netWorth);fitCapitalNumbers();
    qs('#totalAssets').textContent = money(metrics.assetsTotal);
    qs('#totalLiabilities').textContent = money(metrics.liabilities);
    const history = wealthHistory(metrics);
    const previous = history.length > 1 ? history.at(-2) : metrics.netWorth;
    const delta = previous ? (metrics.netWorth-previous)/Math.abs(previous)*100 : 0;
    const deltaEl = qs('#netWorthDelta');
    deltaEl.textContent = `${delta>=0?'+':''}${delta.toFixed(1)}%`;
    deltaEl.className = `delta ${delta>=0?'positive':'negative'}`;
    // v7.7: the home equity curve uses the exact same operation-by-operation
    // series as the Capital tab. Every saved income/expense/transfer is a point.
    const homeRange=state.profile.homeCapitalRange||'3m';syncCapitalRangeControls('home',homeRange);
    const homeCapitalPoints=capitalHistorySeries(metrics,homeRange);
    const homeChart=qs('#homeCapitalLiveChart');if(homeChart)homeChart.innerHTML=capitalChartSvg(homeCapitalPoints,capitalGraphChoices('home').style,capitalGraphChoices('home').interval);
    const homeCount=qs('#homeCapitalPointCount'),homeRealCount=capitalVisibleTxCount(homeRange);if(homeCount)homeCount.textContent=`${homeRealCount} ${homeRealCount===1?'операция':'операций'} · ${capitalRangeSpec(homeRange).label}`;
    const homeLast=[...homeCapitalPoints].reverse().find(x=>!x.synthetic),homeLastEl=qs('#homeCapitalLastPoint');
    if(homeLastEl)homeLastEl.textContent=homeLast?`${homeLast.date} · ${homeLast.label}`:`Нет операций за ${capitalRangeSpec(homeRange).label.toLowerCase()}`;
    renderHomeCategoryPie('expense');renderHomeCategoryPie('income');

    const [healthTitle, healthAdvice] = healthLabel(metrics.health);
    qs('#healthScore').textContent = metrics.health;
    qs('#healthTitle').textContent = healthTitle;
    qs('#healthAdvice').textContent = healthAdvice;
    qs('#scoreRing').style.background = `conic-gradient(var(--green) ${metrics.health*3.6}deg,rgba(255,255,255,.08) 0deg)`;
    const healthParts = [
      ['Денежный поток',metrics.cashflowScore],['Резерв',metrics.reserveScore],['Долговая нагрузка',metrics.debtScore],['Бюджет',metrics.budgetCompliance]
    ];
    qs('#healthBars').innerHTML = healthParts.map(([name,val])=>`<div class="health-bar"><span>${name}</span><b>${Math.round(val)}</b><div><i style="width:${clamp(val,0,100)}%"></i></div></div>`).join('');

    const freeCashflowEl=qs('#freeCashflow');freeCashflowEl.textContent=money(metrics.cashflow);freeCashflowEl.classList.toggle('cashflow-positive',metrics.cashflow>=0);freeCashflowEl.classList.toggle('cashflow-negative',metrics.cashflow<0);
    qs('#cashflowCaption').textContent = metrics.cashflow >= 0 ? `Вы сохраняете ${metrics.income?Math.round(metrics.savingsRate):0}% дохода этого месяца.` : `Расходы превышают доходы на ${money(Math.abs(metrics.cashflow))}.`;
    const months=transactionsByMonth(7);
    const flows=months.map(x=>x.income-x.expense),maxFlow=Math.max(1,...flows.map(Math.abs));
    const heights=flows.map(x=>Math.abs(x)/maxFlow*100);
    qs('#cashflowBars').innerHTML=`<div class="sy88-cashflow" role="img" aria-label="Свободный денежный поток: общая нулевая ось и семь месяцев">
      <div class="sy88-cashflow-plot"><div class="sy88-cashflow-zero" aria-hidden="true"><span>0</span></div>
      ${months.map((x,i)=>{const flow=flows[i],height=Math.min(48,Math.abs(flow)/maxFlow*46.5),loc=((i+.5)/months.length*100).toFixed(5),label=x.date.toLocaleDateString('ru-RU',{month:'short'}).replace('.','');return flow===0?'':`<div class="sy88-cashflow-bar ${flow>0?'positive':'negative'}" style="left:${loc}%;height:${height.toFixed(4)}%" title="${esc(label)}: ${esc(money(flow))}"></div>`}).join('')}</div>
      <div class="sy88-cashflow-labels">${months.map(x=>`<span>${esc(x.date.toLocaleDateString('ru-RU',{month:'short'}).replace('.',''))}</span>`).join('')}</div>
      <div class="sy88-cashflow-note">Ноль — центральная линия. Столбцы выше нуля показывают профицит, ниже — дефицит.</div></div>`;

    const quests = buildQuests(metrics), primary = quests.find(q=>!q.complete) || quests.at(-1);
    const questPct = primary.complete ? 100 : clamp(primary.current/primary.target*100,0,100);
    qs('#primaryQuestTitle').textContent = primary.complete ? 'Главные миссии выполнены' : primary.title;
    qs('#primaryQuestText').textContent = primary.complete ? 'Продолжайте укреплять капитал и держать систему в форме.' : primary.text;
    qs('#primaryQuestProgress').style.width = `${questPct}%`;
    qs('#primaryQuestValue').textContent = `${Math.round(primary.current*10)/10} / ${primary.target}`;
    qs('#primaryQuestReward').textContent = `+${primary.reward} XP`;
    qs('#streakLabel').textContent = `${state.game.streak || 0} дней`;
    qs('#questBadge').textContent = quests.filter(q=>!q.complete).length;
    qs('#sideMission').textContent = primary.title;
    qs('#sideMissionText').textContent = primary.text;
    qs('#sideProgress').style.width = `${questPct}%`;

    renderInsights(metrics);
    renderRecentTransactions();
    renderBudgetSnapshot();
  }

  function renderInsights(metrics) {
    const insights = [];
    if (!state.transactions.length) insights.push({icon:'⇩',title:'Загрузите банковскую выписку',text:'Импорт автоматически создаст операции и категории.',tone:'',route:'banks'});
    if (metrics.cashflow < 0) insights.push({icon:'!',title:'Отрицательный денежный поток',text:`Нужно сократить расходы минимум на ${money(Math.abs(metrics.cashflow))}.`,tone:'danger',route:'plan'});
    else if (metrics.income > 0) insights.push({icon:'↑',title:'Денежный поток положительный',text:`Свободно ${money(metrics.cashflow)} — направьте часть в резерв или долги.`,tone:'',route:'plan'});
    if (metrics.reserveMonths < 1 && metrics.avgExpense > 0) insights.push({icon:'▰',title:'Резерв меньше месяца',text:`До первого защитного месяца не хватает ${money(Math.max(0,metrics.avgExpense-Math.max(0,metrics.liquid)))}.`,tone:'warn',route:'plan'});
    if (state.debts.some(d=>num(d.apr)>=30)) {
      const worst=[...state.debts].sort((a,b)=>num(b.apr)-num(a.apr))[0];
      insights.push({icon:'⚠',title:`Дорогой долг: ${worst.name}`,text:`Ставка ${pct(worst.apr,1)}. Стратегия «лавина» может снизить переплату.`,tone:'danger',route:'capital'});
    }
    const over = currentBudgets().filter(b=>b.spent>b.limit);
    if (over.length) insights.push({icon:'◎',title:'Лимит превышен',text:`Категорий сверх бюджета: ${over.length}. Пересмотрите остаток месяца.`,tone:'warn',route:'plan'});
    if (!state.budgets.filter(b=>b.month===monthKey()).length) insights.push({icon:'◎',title:'Бюджеты не настроены',text:'Создайте лимиты для трёх крупнейших категорий расходов.',tone:'',route:'plan'});
    if (!state.investments.length && metrics.cashflow > 0 && metrics.reserveMonths >= 1) insights.push({icon:'△',title:'Можно запускать инвестиции',text:'Поток положительный и первый резерв уже есть.',tone:'',route:'capital'});
    const fallback = [
      {icon:'⌁',title:'Еженедельная сверка',text:'Проверьте категории и остатки — это повышает точность прогноза.',tone:'',route:'transactions'},
      {icon:'✦',title:'Продолжайте игру капитала',text:'Полезные действия дают XP и открывают новые уровни.',tone:'',route:'game'}
    ];
    while (insights.length < 4) insights.push(fallback[insights.length % fallback.length]);
    qs('#insightGrid').innerHTML = insights.slice(0,4).map(x=>`<button class="insight-card ${x.tone}" data-route="${x.route}"><i>${x.icon}</i><b>${esc(x.title)}</b><p>${esc(x.text)}</p></button>`).join('');
  }

  function transactionIcon(tx) { return categoryMap[tx.category]?.icon || (tx.type==='income'?'↑':tx.type==='transfer'?'⇄':'−'); }
  function transactionName(tx) { return tx.description || categoryMap[tx.category]?.name || 'Операция'; }
  function renderRecentTransactions() {
    const rows = [...state.transactions].sort((a,b)=>String(b.date).localeCompare(String(a.date))).slice(0,6);
    qs('#recentTransactions').innerHTML = rows.length ? rows.map(tx => `<div class="transaction-item"><span class="tx-icon">${transactionIcon(tx)}</span><div><b>${esc(transactionName(tx))}</b><small>${dateLabel(tx.date)} · ${esc(categoryMap[tx.category]?.name || 'Без категории')}</small></div><strong class="${tx.type==='income'?'income':''}">${tx.type==='income'?'+':tx.type==='expense'?'−':''}${moneyIn(tx.nativeAmount??fromBase(tx.amount,tx.currency),tx.currency||state.profile.currency)}${(tx.currency||state.profile.currency)!==state.profile.currency?`<small class="base-equivalent">≈ ${money(tx.amount)}</small>`:''}</strong></div>`).join('') : empty('Операций пока нет','Добавьте вручную или импортируйте выписку.');
  }

  function renderBudgetSnapshot() {
    const budgets = currentBudgets().slice(0,5);
    qs('#budgetSnapshot').innerHTML = budgets.length ? budgets.map(b=>{const p=clamp(b.spent/Math.max(1,b.limit)*100,0,140);return `<div class="budget-mini ${p>100?'over':''}"><span>${esc(categoryMap[b.category]?.name||b.category)}</span><b>${money(b.spent)} / ${money(b.limit)}</b><div><i style="width:${Math.min(p,100)}%"></i></div></div>`}).join('') : empty('Лимиты не заданы','Добавьте бюджет на текущий месяц.');
  }

  function renderTransactions(metrics) {
    qs('#transactionStats').innerHTML = [
      ['Доходы месяца',money(metrics.income),metrics.income?'Поступления':'Нет данных'],
      ['Расходы месяца',money(metrics.expense),metrics.expense?'Списания':'Нет данных'],
      ['Денежный поток',money(metrics.cashflow),metrics.cashflow>=0?'Положительный':'Отрицательный'],
      ['Норма сбережений',pct(metrics.savingsRate,1),metrics.income?'От дохода':'Нужны доходы']
    ].map(([a,b,c])=>`<article class="stat-card"><span>${a}</span><strong>${b}</strong><small>${c}</small></article>`).join('');
    filterTransactions();
  }

  function filterTransactions() {
    const search = (qs('#transactionSearch')?.value || '').trim().toLowerCase();
    const type = qs('#transactionTypeFilter')?.value || 'all';
    const period = qs('#transactionPeriodFilter')?.value || 'month';
    const accounts = Object.fromEntries(state.accounts.map(a=>[a.id,a]));
    const rows = [...state.transactions]
      .filter(t => (type==='all'||t.type===type) && txInPeriod(t,period))
      .filter(t => !search || `${t.description} ${t.merchant} ${categoryMap[t.category]?.name}`.toLowerCase().includes(search))
      .sort((a,b)=>`${b.date}${b.createdAt||''}`.localeCompare(`${a.date}${a.createdAt||''}`));
    qs('#transactionLedger').innerHTML = rows.length ? rows.map(tx=>`<div class="ledger-row"><div class="ledger-main"><span class="tx-icon">${transactionIcon(tx)}</span><div><b>${esc(transactionName(tx))}</b><small>${dateLabel(tx.date)}${tx.merchant?` · ${esc(tx.merchant)}`:''}</small></div></div><span>${esc(categoryMap[tx.category]?.name||'Без категории')}</span><span>${esc(accounts[tx.accountId]?.name||'Удалённый счёт')}${tx.type==='transfer'&&accounts[tx.toAccountId]?` → ${esc(accounts[tx.toAccountId].name)}`:''}</span><strong class="${tx.type==='income'?'income':''}">${tx.type==='income'?'+':tx.type==='expense'?'−':''}${moneyIn(tx.nativeAmount??fromBase(tx.amount,tx.currency),tx.currency||state.profile.currency)}${(tx.currency||state.profile.currency)!==state.profile.currency?`<small class="base-equivalent">≈ ${money(tx.amount)}</small>`:''}</strong><div class="row-actions"><button class="row-menu" data-row-menu>•••</button><div class="row-actions-menu"><button data-edit-tx="${tx.id}">Изменить</button><button class="delete" data-delete-tx="${tx.id}">Удалить</button></div></div></div>`).join('') : empty('Ничего не найдено','Измените фильтр или добавьте операцию.');
  }

  function renderAccounts(metrics) {
    const nativeBalances=accountBalancesNative();
    const allTotal=sum(state.accounts.map(a=>toBase(nativeBalances[a.id],a.currency)));
    qs('#accountsTotal').textContent = money(allTotal);
    const values = state.accounts.map(a=>Math.max(0,toBase(nativeBalances[a.id],a.currency)));
    const max = Math.max(1,...values);
    qs('#accountSummaryChart').innerHTML = values.map((v,i)=>`<div class="account-summary-bar" title="${esc(state.accounts[i]?.name||'Счёт')}: ${money(v)}"><i style="height:${Math.max(10,v/max*100)}%"></i><small>${esc((state.accounts[i]?.name||'').slice(0,8))}</small></div>`).join('');
    const filter=qs('#accountGroupFilter')?.value||state.profile.accountGroupFilter||'all';
    const groups=state.accountGroups.map(g=>({...g,accounts:state.accounts.filter(a=>a.groupId===g.id)}));
    const ungrouped=state.accounts.filter(a=>!state.accountGroups.some(g=>g.id===a.groupId));
    if(ungrouped.length)groups.push({id:'ungrouped',name:'Без группы',icon:'◇',accent:'white',accounts:ungrouped});
    const visible=filter==='all'?groups:groups.filter(g=>g.id===filter);
    const card=a=>{const native=nativeBalances[a.id],base=toBase(native,a.currency);return `<article class="account-card" style="--accent:${accountAccents[a.accent]||accountAccents.green}"><div class="account-top"><span class="account-type">${accountTypes[a.type]||a.type} · ${esc(a.currency)}</span><div class="card-actions"><button data-edit-account="${a.id}">✎</button><button data-delete-account="${a.id}">×</button></div></div><h3>${esc(a.name)}</h3><p>${esc(a.bank||'КОШЕЛЁК')}${a.last4?` · •••• ${esc(a.last4)}`:''}</p><strong>${moneyIn(native,a.currency)}</strong>${a.currency!==state.profile.currency?`<div class="account-base-equivalent">≈ ${money(base)} · курс ${fxRate(a.currency).toLocaleString('ru-RU')}</div>`:''}<footer><span>${a.includeNetWorth!==false?'Денежный актив':'Не входит в капитал'}</span><button data-open-tx-account="${a.id}">+ операция</button></footer></article>`};
    qs('#accountsGrid').innerHTML=visible.map(g=>`<section class="account-group-section"><header><div><i>${esc(g.icon||'◫')}</i><span><b>${esc(g.name)}</b><small>${g.accounts.length} счетов · ${money(sum(g.accounts.map(a=>toBase(nativeBalances[a.id],a.currency))))}</small></span></div><div class="group-actions">${g.id!=='ungrouped'?`<button data-edit-account-group="${g.id}">✎</button><button data-delete-account-group="${g.id}">×</button>`:''}</div></header><div class="cards-grid">${g.accounts.length?g.accounts.map(card).join(''):empty('Группа пуста','Добавьте или перенесите сюда счёт.')}</div></section>`).join('')||empty('Счета не найдены','Измените фильтр групп.');
  }

  function renderPlan(metrics) {
    const budgets=currentBudgets(), budgetTotal=sum(budgets.map(b=>b.limit)), budgetSpent=sum(budgets.map(b=>b.spent));
    const goalsTarget=sum(state.goals.map(g=>g.target)), goalsCurrent=sum(state.goals.map(g=>g.current));
    qs('#planKpis').innerHTML = [
      ['Бюджет месяца',money(budgetTotal),`${money(budgetSpent)} использовано`],
      ['Остаток лимитов',money(Math.max(0,budgetTotal-budgetSpent)),budgets.length?`${budgets.length} категорий`:'Лимиты не заданы'],
      ['Цели',money(goalsCurrent),goalsTarget?`из ${money(goalsTarget)}`:'Нет целей'],
      ['Резерв',`${metrics.reserveMonths.toFixed(1)} мес.`,metrics.avgExpense?`Расходы ${money(metrics.avgExpense)}/мес.`:'Нужны расходы']
    ].map(([a,b,c])=>`<article class="plan-kpi"><span>${a}</span><strong>${b}</strong><small>${c}</small></article>`).join('');

    qs('#budgetsList').innerHTML = budgets.length ? budgets.map(b=>{const p=b.spent/Math.max(1,b.limit)*100;return `<div class="budget-row"><header><div><b>${esc(categoryMap[b.category]?.name||b.category)}</b><span>${money(b.spent)} из ${money(b.limit)}</span></div><div class="row-tools"><button data-edit-budget="${b.id}">✎</button><button data-delete-budget="${b.id}">×</button></div></header><div class="budget-track ${p>100?'over':''}"><i style="width:${Math.min(100,p)}%"></i></div><div class="budget-meta"><span>${p.toFixed(0)}% использовано</span><span>${p>100?`сверх ${money(b.spent-b.limit)}`:`осталось ${money(b.limit-b.spent)}`}</span></div></div>`}).join('') : empty('Бюджетов нет','Добавьте лимит на продукты, транспорт или другую категорию.');

    qs('#goalsList').innerHTML = state.goals.length ? state.goals.map(g=>{const p=clamp(num(g.current)/Math.max(1,num(g.target))*100,0,100);const remaining=Math.max(0,num(g.target)-num(g.current));return `<div class="goal-row"><header><div><b>${esc(g.name)}</b><span>${g.deadline?`до ${dateLabel(g.deadline)}`:'без срока'}</span></div><div class="row-tools"><button data-edit-goal="${g.id}">✎</button><button data-delete-goal="${g.id}">×</button></div></header><div class="goal-track"><i style="width:${p}%"></i></div><div class="goal-meta"><span>${money(g.current)} · ${p.toFixed(0)}%</span><span>осталось ${money(remaining)}</span></div></div>`}).join('') : empty('Финансовых целей нет','Создайте резерв, цель покупки или инвестиционный план.');
    renderForecast(metrics);
  }

  function renderForecast(metrics) {
    const assetIncome=sum(state.assets.map(a=>a.monthlyIncome));
    const monthlyDelta=metrics.avgIncome-metrics.avgExpense+assetIncome;
    const values=[];let value=metrics.netWorth;
    for(let i=0;i<12;i++){value+=monthlyDelta;values.push(value)}
    qs('#forecastNetWorth').textContent=money(values.at(-1)||metrics.netWorth);
    qs('#forecastText').textContent=monthlyDelta>=0?`При текущем темпе капитал растёт примерно на ${money(monthlyDelta)} в месяц.`:`При текущем темпе капитал снижается примерно на ${money(Math.abs(monthlyDelta))} в месяц.`;
    const path=svgLine(values,1000,230,12);qs('#forecastPath').setAttribute('d',path.line);qs('#forecastArea').setAttribute('d',path.area);const fmin=Math.min(...values,metrics.netWorth),fmax=Math.max(...values,metrics.netWorth),fspan=fmax-fmin||1;const fy=v=>12+(fmax-v)/fspan*(230-24);const fg=qs('#forecastGrid');if(fg)fg.innerHTML=[.2,.4,.6,.8].map(q=>`<line x1="0" x2="1000" y1="${(230*q).toFixed(1)}" y2="${(230*q).toFixed(1)}"/>`).join('');const fd=qs('#forecastEndDot');if(fd){fd.setAttribute('cx','988');fd.setAttribute('cy',String(fy(values.at(-1)||metrics.netWorth)))}if(qs('#forecastStartValue'))qs('#forecastStartValue').textContent=money(metrics.netWorth,true);if(qs('#forecastEndValue'))qs('#forecastEndValue').textContent=money(values.at(-1)||metrics.netWorth,true);
    const d=now();qs('#forecastMonths').innerHTML=values.map((v,i)=>{const date=new Date(d.getFullYear(),d.getMonth()+i+1,1);return `<div class="forecast-month"><span>${date.toLocaleDateString('ru-RU',{month:'short'}).slice(0,3)}</span><b>${money(v,true)}</b></div>`}).join('');
  }

  function capitalTxDelta(tx) {
    const src=state.accounts.find(a=>a.id===tx.accountId),dst=state.accounts.find(a=>a.id===tx.toAccountId);
    const sourceIncluded=!!src&&src.includeNetWorth!==false,targetIncluded=!!dst&&dst.includeNetWorth!==false;
    const amount=Math.abs(num(tx.baseAmount??tx.amount)),target=Math.abs(num(tx.toBaseAmount??tx.baseAmount??tx.amount));
    if(tx.type==='income')return sourceIncluded?amount:0;
    if(tx.type==='expense')return sourceIncluded?-amount:0;
    if(tx.type==='transfer')return (sourceIncluded?-amount:0)+(targetIncluded?target:0);
    return 0;
  }

  const capitalRangeOptions={
    '1d':{days:1,label:'1 день'},'1w':{days:7,label:'1 неделя'},'1m':{months:1,label:'1 месяц'},'3m':{months:3,label:'3 месяца'},'6m':{months:6,label:'6 месяцев'},
    '1y':{months:12,label:'1 год'},'2y':{months:24,label:'2 года'},'3y':{months:36,label:'3 года'},'5y':{months:60,label:'5 лет'},'all':{all:true,label:'вся история'}
  };
  function capitalRangeSpec(key,anchor=isoDate()) {
    const option=capitalRangeOptions[key]||capitalRangeOptions['1y'];
    const to=String(anchor||isoDate()).slice(0,10);const d=new Date(`${to}T12:00:00`);
    if(option.days){d.setDate(d.getDate()-option.days)}
    else if(option.all){const dates=[...(state.historySnapshots||[]).map(x=>x.date),...(state.transactions||[]).map(x=>x.date)].filter(x=>/^\d{4}-\d{2}-\d{2}/.test(String(x||''))).sort();if(dates.length)d.setTime(new Date(dates[0]+'T12:00:00').getTime());else d.setFullYear(d.getFullYear()-10)}
    else {const originalDay=d.getDate();d.setDate(1);d.setMonth(d.getMonth()-option.months);const lastDay=new Date(d.getFullYear(),d.getMonth()+1,0).getDate();d.setDate(Math.min(originalDay,lastDay));}
    return{key:key in capitalRangeOptions?key:'1y',from:isoDate(d),to,label:option.label};
  }
  function capitalOperationSeries(metrics,rangeKey='1y') {
    const rows=(state.transactions||[]).map((tx,index)=>({tx,index,delta:capitalTxDelta(tx)}))
      .sort((a,b)=>String(a.tx.date||'').localeCompare(String(b.tx.date||''))||String(a.tx.createdAt||'').localeCompare(String(b.tx.createdAt||''))||a.index-b.index);
    const totalDelta=sum(rows.map(x=>x.delta));const initial=metrics.netWorth-totalDelta;
    const range=capitalRangeSpec(rangeKey);const before=rows.filter(x=>String(x.tx.date||'')<range.from);const visible=rows.filter(x=>String(x.tx.date||'')>=range.from&&String(x.tx.date||'')<=range.to);
    let value=initial+sum(before.map(x=>x.delta));
    const out=[{value,type:'start',date:range.from,label:`Начало периода · ${range.label}`,delta:0,synthetic:true}];
    visible.forEach(({tx,delta})=>{value+=delta;out.push({value,type:tx.type||'transfer',date:tx.date||'',label:tx.description||tx.merchant||'Операция',delta,synthetic:false})});
    if(!visible.length)out.push({value:metrics.netWorth,type:'current',date:range.to,label:'Текущий капитал · операций в периоде нет',delta:0,synthetic:true});
    else{out.push({value:metrics.netWorth,type:'current',date:range.to,label:'Текущий капитал',delta:0,synthetic:true})}
    return out;
  }
  function capitalHistorySeries(metrics,rangeKey='1y'){
    const range=capitalRangeSpec(rangeKey);
    const snapshots=(state.historySnapshots||[])
      .filter(x=>String(x.date||'')&&Number.isFinite(Number(x.netWorth)))
      .map(x=>({date:String(x.date).slice(0,10),value:num(x.netWorth),type:'snapshot',label:'История капитала',delta:0,synthetic:false}))
      .sort((a,b)=>a.date.localeCompare(b.date));
    if(!snapshots.length)return capitalOperationSeries(metrics,rangeKey);
    const before=snapshots.filter(x=>x.date<=range.from).at(-1);
    // Never borrow a future snapshot for the start: if there is no exact prior state, use transaction fallback.
    const startValue=before?.value;
    if(!Number.isFinite(startValue))return capitalOperationSeries(metrics,rangeKey);
    const visible=snapshots.filter(x=>x.date>range.from&&x.date<=range.to);
    const out=[{value:startValue,type:'start',date:range.from,label:`Начало периода · ${range.label}`,delta:0,synthetic:true},...visible];
    // Hybrid tail: preserve exact calibrated snapshots, then show any operations added after the latest snapshot.
    const lastSnapshot=snapshots.filter(x=>x.date<=range.to).at(-1);
    let tailValue=lastSnapshot?.value ?? startValue;
    const tailRows=(state.transactions||[]).map((tx,index)=>({tx,index,delta:capitalTxDelta(tx)}))
      .filter(x=>String(x.tx.date||'')>(lastSnapshot?.date||range.from)&&String(x.tx.date||'')<=range.to)
      .sort((a,b)=>String(a.tx.date||'').localeCompare(String(b.tx.date||''))||String(a.tx.createdAt||'').localeCompare(String(b.tx.createdAt||''))||a.index-b.index);
    tailRows.forEach(({tx,delta})=>{tailValue+=delta;out.push({value:tailValue,type:tx.type||'transfer',date:tx.date||'',label:tx.description||tx.merchant||'Операция',delta,synthetic:false})});
    const last=out.at(-1);
    if(!last||last.date!==range.to||Math.abs(num(last.value)-num(metrics.netWorth))>.005){
      out.push({value:metrics.netWorth,type:'current',date:range.to,label:'Текущий капитал',delta:0,synthetic:true});
    }else{last.type='current';last.label='Текущий капитал';last.synthetic=true;last.value=metrics.netWorth}
    return out;
  }
  function capitalVisibleTxCount(rangeKey='1y'){
    const range=capitalRangeSpec(rangeKey);
    return (state.transactions||[]).filter(tx=>String(tx.date||'')>=range.from&&String(tx.date||'')<=range.to).length;
  }
  function capitalRealPointCount(points){return points.filter(x=>!x.synthetic&&x.type!=='start').length}
  function syncCapitalRangeControls(scope,key){qsa(`[data-capital-range-scope="${scope}"] [data-capital-range]`).forEach(b=>b.classList.toggle('active',b.dataset.capitalRange===key))}

  function niceAxisDomain(values,targetTicks=5){
    let lo=Math.min(...values.map(num)),hi=Math.max(...values.map(num));
    if(!Number.isFinite(lo)||!Number.isFinite(hi))return{min:0,max:1,ticks:[0,1]};
    if(lo===hi){const bump=Math.max(1,Math.abs(hi)*.1);lo-=bump;hi+=bump}
    if(lo<0&&hi>0){lo=Math.min(lo,0);hi=Math.max(hi,0)}
    const raw=(hi-lo)/Math.max(2,targetTicks-1),pow=Math.pow(10,Math.floor(Math.log10(Math.max(raw,1e-9)))),n=raw/pow;
    const mult=n<=1?1:n<=2?2:n<=2.5?2.5:n<=5?5:10,step=mult*pow;
    const min=Math.floor(lo/step)*step,max=Math.ceil(hi/step)*step;
    const ticks=[];for(let v=max,i=0;v>=min-step*.25&&i<12;v-=step,i++)ticks.push(Math.abs(v)<step*1e-9?0:v);
    return{min,max,ticks,step};
  }
  function capitalChartSvg(points, style='line', bucket='day') {
    if(points.length<=1)return '<div class="capital-live-empty">Добавьте операции или исторические значения для построения графика.</div>';
    const w=1000,h=246,left=16,right=16,top=18,bottom=15,plotW=w-left-right,plotH=h-top-bottom;
    const valid=points.filter(p=>Number.isFinite(Number(p.value)) && /^\d{4}-\d{2}-\d{2}/.test(String(p.date||'')));
    if(!valid.length)return '<div class="capital-live-empty">Нет валидных значений капитала.</div>';
    if(!valid.some(p=>!p.synthetic)){
      const last=valid.at(-1),v=Number(last.value),fmt=money(v);
      return `<div class="sy85-current-only"><div class="sy85-current-grid"><i></i><i></i><i></i><div class="sy85-current-point" title="Текущее подтверждённое значение: ${esc(fmt)}"></div><span class="sy85-current-value">${esc(fmt)}</span></div><p>Текущее значение показано точкой. Для линии или свечей нужна история изменений капитала: операции либо ежедневные снимки.</p></div>`;
    }
    function periodKey(date){const d=new Date(String(date).slice(0,10)+'T12:00:00');if(bucket==='month')return String(date).slice(0,7);if(bucket==='week'){const dow=(d.getDay()+6)%7;d.setDate(d.getDate()-dow);return isoDate(d)}return String(date).slice(0,10)}
    const plotted=style==='line'?valid:valid.filter(p=>!p.synthetic);
    const groups=[];for(const p of plotted){const k=periodKey(p.date);if(!groups.length||groups.at(-1).key!==k)groups.push({key:k,observations:[]});groups.at(-1).observations.push(p)}
    const bars=groups.map(g=>{const vals=g.observations.map(p=>num(p.value));return{date:g.key,open:vals[0],close:vals.at(-1),high:Math.max(...vals),low:Math.min(...vals),count:vals.length}});
    if(!plotted.length)return '<div class="capital-live-empty">Нет записанных значений для свечного графика.</div>';
    const values=style==='line'?valid.map(x=>num(x.value)):bars.flatMap(x=>[x.low,x.high]);
    const axis=niceAxisDomain(values,6),min=axis.min,max=axis.max,span=max-min||1;
    const y=v=>top+(max-v)/span*plotH;
    const arr=style==='line'?valid:bars;
    // Calendar-time x-axis: the distance between points reflects elapsed time.
    const epoch=date=>{const m=String(date||'').match(/^(\d{4})-(\d{2})(?:-(\d{2}))?/);return m?Date.UTC(+m[1],+m[2]-1,+(m[3]||1)):NaN};
    const times=arr.map(p=>epoch(p.date)),t0=Math.min(...times),t1=Math.max(...times),tspan=Math.max(1,t1-t0);
    const x=i=>left+(tspan===1?plotW/2:(times[i]-t0)/tspan*plotW);
    const shortDate=t=>{const d=new Date(t),m=d.toLocaleDateString('ru-RU',{month:'short'}).replace('.','');return tspan>86400000*700?`${m} ${d.getFullYear()}`:`${d.getDate()} ${m} ${String(d.getFullYear()).slice(-2)}`};
    const grid=axis.ticks.map(v=>`<line x1="${left}" x2="${w-right}" y1="${y(v).toFixed(1)}" y2="${y(v).toFixed(1)}"/>`).join('');
    const yScale=axis.ticks.map(v=>`<span class="capital-axis-label" style="top:${(y(v)/h*100).toFixed(2)}%">${esc(money(v))}</span>`).join('');
    const dateLabels=Array.from({length:5},(_,i)=>`<span>${esc(shortDate(t0+tspan*i/4))}</span>`).join('');
    const zero=(min<0&&max>0)?`<line class="capital-zero" x1="${left}" x2="${w-right}" y1="${y(0).toFixed(2)}" y2="${y(0).toFixed(2)}"/>`:'';
    const first=plotted[0],last=plotted.at(-1),firstValue=style==='line'?num(first.value):num(bars[0].open),lastValue=style==='line'?num(last.value):num(bars.at(-1).close),delta=lastValue-firstValue;
    let artwork='',footnote='';
    if(style==='line'){
      const line=valid.map((p,i)=>`${i?'L':'M'}${x(i).toFixed(2)} ${y(p.value).toFixed(2)}`).join(' ');
      const area=`${line} L${x(valid.length-1).toFixed(2)} ${top+plotH} L${x(0).toFixed(2)} ${top+plotH} Z`;
      artwork=`<path class="capital-area" d="${area}"/><path class="capital-line" d="${line}"/>`;
    }else{
      const width=Math.max(2,Math.min(19,plotW/Math.max(3,bars.length)*.58));
      artwork=bars.map((p,i)=>{const cx=x(i),yyO=y(p.open),yyC=y(p.close),yyH=y(p.high),yyL=y(p.low),rise=p.close>=p.open,cl=rise?'capital-ohlc-up':'capital-ohlc-down';const tooltip=`${p.date} | О ${money(p.open)} | В ${money(p.high)} | Н ${money(p.low)} | З ${money(p.close)} | наблюдений: ${p.count}`;
        if(style==='candles')return `<g class="${cl}"><title>${esc(tooltip)}</title><line x1="${cx}" x2="${cx}" y1="${yyH}" y2="${yyL}"/><rect x="${(cx-width/2).toFixed(2)}" y="${Math.min(yyO,yyC).toFixed(2)}" width="${width.toFixed(2)}" height="${Math.max(1,Math.abs(yyO-yyC)).toFixed(2)}" rx="1.2"/></g>`;
        return `<g class="${cl}"><title>${esc(tooltip)}</title><line x1="${cx}" x2="${cx}" y1="${yyH}" y2="${yyL}"/><line x1="${cx-width/2}" x2="${cx}" y1="${yyO}" y2="${yyO}"/><line x1="${cx}" x2="${cx+width/2}" y1="${yyC}" y2="${yyC}"/></g>`;
      }).join('');
      footnote=`<small class="capital-ohlc-disclaimer">OHLC построен из записанных значений капитала по ${bucket==='day'?'дням':bucket==='week'?'неделям':'месяцам'}. Это не рыночные свечи и не непрерывная внутридневная котировка. Бакеты с одной точкой отражают только одно наблюдение.</small>`;
    }
    return `<div class="capital-chart-summary"><span>СТАРТ <b>${money(firstValue)}</b></span><span class="${delta>=0?'up':'down'}">ИЗМЕНЕНИЕ <b>${delta>=0?'+':''}${money(delta)}</b></span><span>СЕЙЧАС <b>${money(lastValue)}</b></span></div><div class="capital-plot-shell"><div class="capital-y-scale" aria-label="Шкала капитала">${yScale}</div><div class="capital-svg-pane"><svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" role="img" aria-label="${style==='line'?'Линейный':style==='candles'?'Свечной':'OHLC'} график капитала"><g class="capital-grid">${grid}</g>${zero}${artwork}</svg><div class="sy87-capital-dates">${dateLabels}</div></div></div>${footnote}`;
  }
  function capitalGraphChoices(scope){const home=scope==='home',p=state.profile;const type=home?p.homeCapitalStyle:p.capitalStyle,bucket=home?p.homeCapitalBucket:p.capitalBucket;const style=['line','candles','bars'].includes(type)?type:'line';const interval=['day','week','month'].includes(bucket)?bucket:'day';qsa(`[data-capital-style-scope="${scope}"] [data-capital-style]`).forEach(b=>b.classList.toggle('active',b.dataset.capitalStyle===style));qsa(`[data-capital-style-scope="${scope}"] [data-capital-bucket]`).forEach(b=>b.classList.toggle('active',b.dataset.capitalBucket===interval));return{style,interval}}

  function measureMoneyText(el,px){
    const cs=getComputedStyle(el),canvas=fitMoneyText._canvas||(fitMoneyText._canvas=document.createElement('canvas'));
    const ctx=canvas.getContext('2d');
    ctx.font=`${cs.fontStyle} ${cs.fontWeight} ${px}px ${cs.fontFamily}`;
    const text=el.textContent||'';
    const spacing=parseFloat(cs.letterSpacing)||0;
    return ctx.measureText(text).width+Math.max(0,text.length-1)*spacing;
  }
  function fitMoneyText(el,maxPx=86,minPx=12){
    if(!el || !el.getClientRects().length || el.closest('.route')?.classList.contains('active')===false)return;
    const available=Math.max(32,el.clientWidth||el.parentElement?.clientWidth||32);
    el.style.boxSizing='border-box';el.style.maxWidth='100%';el.style.minWidth='0';el.style.whiteSpace='nowrap';el.style.overflow='hidden';el.style.textOverflow='clip';
    let lo=minPx,hi=maxPx,best=minPx;
    for(let i=0;i<16;i++){const mid=(lo+hi)/2;if(measureMoneyText(el,mid)<=available){best=mid;lo=mid}else hi=mid}
    el.style.fontSize=`${Math.max(10,Math.floor(best*10)/10)}px`;
    const actual=measureMoneyText(el,parseFloat(el.style.fontSize));
    if(actual>available){el.style.transformOrigin='left center';el.style.transform=`scaleX(${Math.max(.55,available/actual)})`;el.style.width=`${Math.min(181.8,100/Math.max(.55,available/actual))}%`}else{el.style.transform='';el.style.width='100%'}
  }
  function fitCapitalNumbers(){
    requestAnimationFrame(()=>{
      fitMoneyText(qs('#capitalTotal'),68,12);fitMoneyText(qs('#netWorthMain'),78,12);
      qsa('.money-asset-card>strong,.asset-value,.investment-summary strong,.debt-overview strong').forEach(el=>fitMoneyText(el,30,10));
    });
  }
  if(window.ResizeObserver){new ResizeObserver(()=>fitCapitalNumbers()).observe(document.documentElement)}else window.addEventListener('resize',fitCapitalNumbers);

  function renderCapital(metrics) {
    qs('#capitalTotal').textContent=money(metrics.netWorth);qs('#capitalStatus').textContent=metrics.netWorth>0?'Капитал положительный и работает на вас':metrics.liabilities?'Обязательства пока выше активов':'Добавьте активы и счета';
    const capitalRange=state.profile.capitalRange||'1y';syncCapitalRangeControls('capital',capitalRange);const capitalPoints=capitalHistorySeries(metrics,capitalRange);const graph=capitalGraphChoices('capital');qs('#capitalLiveChart').innerHTML=capitalChartSvg(capitalPoints,graph.style,graph.interval);const realCount=capitalVisibleTxCount(capitalRange);qs('#capitalPointCount').textContent=`${realCount} ${realCount===1?'операция':'операций'} · ${capitalRangeSpec(capitalRange).label}`;const lastPoint=[...capitalPoints].reverse().find(x=>!x.synthetic);qs('#capitalLastPoint').textContent=lastPoint?`${lastPoint.date} · ${lastPoint.label}`:`Нет операций за ${capitalRangeSpec(capitalRange).label.toLowerCase()}`;fitCapitalNumbers();
    const freedomTarget=metrics.avgExpense*num(state.profile.freedomMonths||300);const freedomPct=freedomTarget>0?clamp(metrics.netWorth/freedomTarget*100,0,100):0;
    qs('#freedomPercent').textContent=pct(freedomPct,1);qs('#freedomProgress').style.width=`${freedomPct}%`;qs('#freedomText').textContent=freedomTarget?`Цель: ${money(freedomTarget)} (${state.profile.freedomMonths} месяцев расходов)`:'Укажите расходы для расчёта';
    const allocation=[['Счета',Math.max(0,metrics.liquid)],['Активы',metrics.fixedAssets],['Инвестиции',metrics.investments],['Долги',metrics.liabilities]];const max=Math.max(1,...allocation.map(x=>x[1]));
    const allocationTotal=Math.max(1,sum(allocation.slice(0,3).map(x=>Math.max(0,x[1]))));qs('#allocationChart').innerHTML=`<div class="sy85-allocation-list">${allocation.map(([name,raw],idx)=>{const v=Math.max(0,num(raw)),base=idx===3?Math.max(1,metrics.assetsTotal):allocationTotal,share=Math.min(100,v/base*100);return `<div class="sy85-alloc-row ${idx===3?'debt':''}"><span class="label">${name}</span><strong class="sum">${money(v)}</strong><div class="sy85-alloc-track" role="meter" aria-label="Доля: ${name}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${share.toFixed(1)}"><i style="width:${share.toFixed(2)}%"></i></div><span class="caption">${share.toFixed(1)}% ${idx===3?'от активов':'в активах'}</span></div>`}).join('')}</div>`;

    const moneyAccounts=state.accounts.filter(a=>a.includeNetWorth!==false);
    qs('#moneyAssetsGrid').innerHTML=moneyAccounts.length?moneyAccounts.map(a=>`<article class="money-asset-card"><div><span>${accountTypes[a.type]||a.type}</span><b>${esc(a.name)}</b><small>${esc(state.accountGroups.find(g=>g.id===a.groupId)?.name||'Без группы')}</small></div><strong>${money(metrics.balances[a.id])}</strong><button class="money-account-manage" data-route="accounts" aria-label="Управлять счётом ${esc(a.name)}"><i>⚙</i><span>Управлять</span><em>›</em></button></article>`).join(''):empty('Денежные активы скрыты','Включите «Учитывать в капитале» в настройках счёта.');
    qs('#assetsGrid').innerHTML=state.assets.length?state.assets.map(a=>`<article class="asset-card"><div class="account-top"><span class="account-type">${assetTypes[a.type]||a.type}</span><div class="card-actions"><button data-edit-asset="${a.id}">✎</button><button data-delete-asset="${a.id}">×</button></div></div><h3>${esc(a.name)}</h3><strong class="asset-value">${money(a.value)}</strong><p>Ликвидность: ${a.liquidity==='high'?'высокая':a.liquidity==='medium'?'средняя':'низкая'}</p><footer><span class="asset-yield">${num(a.monthlyIncome)>0?`+${money(a.monthlyIncome)}/мес.`:'не приносит поток'}</span><span>${assetTypes[a.type]||''}</span></footer></article>`).join(''):empty('Материальных и прочих активов пока нет','Денежные средства уже учтены выше. Добавьте недвижимость, бизнес, транспорт или другой актив.');

    renderDebts(metrics);
    renderInvestments(metrics);
  }

  function renderDebts(metrics) {
    const original=sum(state.debts.map(d=>Math.max(num(d.originalBalance),num(d.balance))));const paid=Math.max(0,original-metrics.liabilities);const avgApr=metrics.liabilities?sum(state.debts.map(d=>num(d.balance)*num(d.apr)))/metrics.liabilities:0;
    qs('#debtOverview').innerHTML=[['Общий долг',money(metrics.liabilities)],['Минимум в месяц',money(metrics.minPayments)],['Средняя ставка',pct(avgApr,1)]].map(([a,b])=>`<div class="debt-kpi"><span>${a}</span><b>${b}</b></div>`).join('');
    qs('#debtStrategySummary').textContent=state.debts.length?`Погашено ${original?Math.round(paid/original*100):100}% · рекомендуем ${state.debts.some(d=>num(d.apr)>20)?'лавину по ставке':'снежный ком для мотивации'}.`:'Добавьте обязательства, чтобы построить план.';
    qs('#debtsGrid').innerHTML=state.debts.length?state.debts.map(d=>{const orig=Math.max(num(d.originalBalance),num(d.balance),1);const progress=clamp((orig-num(d.balance))/orig*100,0,100);return `<article class="debt-card ${num(d.apr)>=30?'critical':''}"><div class="account-top"><span class="account-type">${debtTypes[d.type]||d.type}</span><div class="card-actions"><button data-edit-debt="${d.id}">✎</button><button data-delete-debt="${d.id}">×</button></div></div><h3>${esc(d.name)}</h3><strong class="debt-value">${money(d.balance)}</strong><p>${pct(d.apr,1)} годовых · платёж ${money(d.minPayment)} · до ${d.dueDay} числа</p><div class="progress"><i style="width:${progress}%"></i></div><footer><span>${progress.toFixed(0)}% закрыто</span><span>${money(Math.max(0,orig-num(d.balance)))} погашено</span></footer></article>`}).join(''):empty('Долгов нет','Это сильная позиция. Добавляйте обязательства только для полного учёта.');
  }

  function renderInvestments(metrics) {
    const cost=sum(state.investments.map(i=>num(i.quantity)*num(i.avgPrice)));const market=metrics.investments;const pnl=market-cost;const pnlPct=cost?pnl/cost*100:0;
    qs('#investmentSummary').innerHTML=[['Рыночная стоимость',money(market)],['Вложено',money(cost)],['Результат',`${pnl>=0?'+':''}${money(pnl)}`],['Доходность',`${pnlPct>=0?'+':''}${pct(pnlPct,1)}`]].map(([a,b],i)=>`<article class="stat-card"><span>${a}</span><strong class="${i>1?(pnl>=0?'profit':'loss'):''}">${b}</strong></article>`).join('');
    qs('#investmentsTable').innerHTML=state.investments.length?state.investments.map(i=>{const position=num(i.quantity)*num(i.currentPrice),positionCost=num(i.quantity)*num(i.avgPrice),result=position-positionCost,resultPct=positionCost?result/positionCost*100:0;return `<div class="investment-row"><div class="investment-symbol"><i>${esc(String(i.symbol).slice(0,3).toUpperCase())}</i><div><b>${esc(i.symbol.toUpperCase())}</b><small>${esc(i.name)} · ${investmentTypes[i.type]||i.type}</small></div></div><span>${num(i.quantity).toLocaleString('ru-RU',{maximumFractionDigits:8})}</span><span>${money(i.avgPrice)}</span><span>${money(i.currentPrice)}</span><strong class="${result>=0?'profit':'loss'}">${result>=0?'+':''}${money(result)}<small>${resultPct>=0?'+':''}${pct(resultPct,1)}</small></strong><div class="row-actions"><button class="row-menu" data-row-menu>•••</button><div class="row-actions-menu"><button data-edit-investment="${i.id}">Изменить</button><button class="delete" data-delete-investment="${i.id}">Удалить</button></div></div></div>`}).join(''):empty('Инвестиций нет','Добавьте акции, облигации, фонды, металлы или криптоактивы.');
  }

  function renderGame(metrics) {
    const xp=calculateXp(metrics),level=gameLevel(xp),within=xp%500,quests=buildQuests(metrics);
    qs('#gameRank').textContent=rankForLevel(level);qs('#gameLevel').textContent=`УРОВЕНЬ ${level}`;qs('#gameXpProgress').style.width=`${within/500*100}%`;qs('#gameXpText').textContent=`${within} / 500 XP`;
    const buildingCount=9,unlocked=clamp(level,1,buildingCount);qs('#capitalCity').innerHTML=Array.from({length:buildingCount},(_,i)=>`<div class="building ${i>=unlocked?'locked':''}" style="height:${45+i*20+((i%3)*16)}px"></div>`).join('');
    qs('#gameStats').innerHTML=[['Опыт',`${xp} XP`],['Серия',`${state.game.streak||0} дней`],['Миссии',`${quests.filter(q=>q.complete).length}/${quests.length}`],['Капитал',money(metrics.netWorth,true)]].map(([a,b])=>`<article class="game-stat"><span>${a}</span><b>${b}</b></article>`).join('');
    qs('#questList').innerHTML=quests.map(q=>{const p=clamp(q.current/q.target*100,0,100);return `<button class="quest-card ${q.complete?'complete':''}" data-route="${q.route}"><span class="quest-icon">${q.complete?'✓':q.icon}</span><div><b>${esc(q.title)}</b><small>${esc(q.text)}</small><div class="quest-track"><i style="width:${p}%"></i></div></div><strong>${q.complete?'ГОТОВО':`+${q.reward} XP`}</strong></button>`}).join('');
    qs('#completedQuestCount').textContent=`${quests.filter(q=>q.complete).length} выполнено`;
    qs('#debtBosses').innerHTML=state.debts.length?[...state.debts].sort((a,b)=>num(b.apr)-num(a.apr)).slice(0,5).map(d=>{const orig=Math.max(num(d.originalBalance),num(d.balance),1);const hp=clamp(num(d.balance)/orig*100,0,100);return `<div class="boss-card"><header><b>${esc(d.name)}</b><span>${money(d.balance)}</span></header><p>${pct(d.apr,1)} годовых · урон минимум ${money(d.minPayment)}/мес.</p><div class="boss-health"><i style="width:${hp}%"></i></div></div>`}).join(''):empty('Боссов нет','У вас нет зарегистрированных долгов.');

    const achievements=[
      {id:'first_tx',icon:'⇄',name:'Первый шаг',text:'Добавить операцию',ok:state.transactions.length>=1},
      {id:'accountant',icon:'▦',name:'Учёт налажен',text:'50 операций',ok:state.transactions.length>=50},
      {id:'budgeter',icon:'◎',name:'Хранитель бюджета',text:'3 активных лимита',ok:currentBudgets().length>=3},
      {id:'reserve',icon:'▰',name:'Первый щит',text:'Резерв на месяц',ok:metrics.reserveMonths>=1},
      {id:'cashflow',icon:'↑',name:'Положительный поток',text:'Месяц в плюсе',ok:metrics.cashflow>0&&metrics.income>0},
      {id:'debt_free',icon:'⚔',name:'Без долгов',text:'Закрыть все долги',ok:state.debts.length>0&&metrics.liabilities<=0},
      {id:'investor',icon:'△',name:'Инвестор',text:'Первая позиция',ok:state.investments.length>=1},
      {id:'diversified',icon:'◇',name:'Диверсификация',text:'3 класса активов',ok:[metrics.liquid>0,metrics.fixedAssets>0,metrics.investments>0].filter(Boolean).length>=3},
      {id:'streak',icon:'✦',name:'Дисциплина',text:'Серия 7 дней',ok:(state.game.streak||0)>=7},
      {id:'positive',icon:'∞',name:'Положительный капитал',text:'Активы выше долгов',ok:metrics.netWorth>0&&metrics.assetsTotal>0},
      {id:'health',icon:'+',name:'Финансовый атлет',text:'Здоровье 80+',ok:metrics.health>=80},
      {id:'level10',icon:'★',name:'Архитектор',text:'Достичь 10 уровня',ok:level>=10}
    ];
    qs('#achievementGrid').innerHTML=achievements.map(a=>`<article class="achievement ${a.ok?'unlocked':''}"><i>${a.ok?a.icon:'?'}</i><b>${esc(a.name)}</b><small>${esc(a.text)}</small></article>`).join('');
    const checkin=qs('#dailyCheckin');checkin.disabled=state.game.lastCheckin===isoDate();checkin.textContent=checkin.disabled?'Сегодня уже получено ✓':'Ежедневный вход +25 XP';
  }

  function renderBanks() {
    qs('#bankGrid').innerHTML=banks.map(bank=>{const conn=state.bankConnections[bank.id];return `<article class="bank-card"><div class="bank-logo">${bank.logo}</div><h3>${esc(bank.name)}</h3><p>${esc(bank.country)} · ${esc(bank.format)}. ${bank.oauth?'Требует договор и OAuth-ключи.':'Доступен импорт выписки.'}</p><footer><span class="connection-status ${conn?'ready':''}">${conn?`ИМПОРТОВ: ${conn.imports||0}`:'НЕ ПОДКЛЮЧЁН'}</span><button data-bank="${bank.id}">${conn?'Управление':'Подключить'}</button></footer></article>`}).join('');
    qs('#importHistory').innerHTML=state.imports.length?[...state.imports].reverse().slice(0,20).map(i=>`<div class="history-row"><i>⇩</i><div><b>${esc(i.filename||'Выписка')}</b><small>${dateLabel(String(i.createdAt).slice(0,10))} · ${esc(i.bankName||'Ручной импорт')}</small></div><span>+${i.imported||0} операций</span></div>`).join(''):empty('История пуста','Загрузите первую банковскую выписку.');
  }

  function renderSettings() {
    const form=qs('#profileForm');form.elements.name.value=state.profile.name;form.elements.currency.value=state.profile.currency;form.elements.freedomMonths.value=state.profile.freedomMonths;
    const fxGrid=qs('#fxRatesGrid');if(fxGrid)fxGrid.innerHTML=currencyCodes.filter(c=>c!==state.profile.currency).map(code=>`<label><span>1 ${code} в ${state.profile.currency}</span><input name="rate_${code}" type="number" min="0.00000001" step="any" value="${fxRate(code)}"></label>`).join('');
    const fxStatus=qs('#fxRatesStatus');if(fxStatus){const d=state.profile.fxMeta?.updatedAt?new Date(state.profile.fxMeta.updatedAt).toLocaleString('ru-RU'):'никогда';fxStatus.textContent=`Автокурс: ${d} · база ${state.profile.currency}`}
    qsa('[data-currency-symbol]').forEach(el=>el.textContent=symbol());
    try{qs('#appVersion').textContent=window.Android?.getVersion?.()||'8.8.0'}catch{}
  }

  function renderAll() {
    rebuildTaxonomy(state.customCategories);
    const metrics=computeMetrics();
    renderHeader(metrics);renderHome(metrics);renderTransactions(metrics);renderAccounts(metrics);renderPlan(metrics);renderCapital(metrics);renderGame(metrics);renderBanks();renderSettings();populateSelects();renderNavigation();
    document.dispatchEvent(new CustomEvent('sinergy:render',{detail:{metrics,state}}));
  }

  function populateSelects() {
    const accountOptions=state.accounts.map(a=>`<option value="${a.id}">${esc(a.name)} · ${esc(a.currency||state.profile.currency)}</option>`).join('');
    qsa('select[name="accountId"],select[name="toAccountId"],#importAccount').forEach(sel=>{const val=sel.value;sel.innerHTML=accountOptions;if([...sel.options].some(o=>o.value===val))sel.value=val});
    const groupOptions=state.accountGroups.map(g=>`<option value="${g.id}">${esc(g.icon||'◫')} ${esc(g.name)}</option>`).join('');
    qsa('select[name="groupId"],#accountGroupFilter').forEach(sel=>{const current=sel.value;const prefix=sel.id==='accountGroupFilter'?'<option value="all">Все группы</option>':'';sel.innerHTML=prefix+groupOptions;if([...sel.options].some(o=>o.value===current))sel.value=current;else if(sel.id==='accountGroupFilter'&&state.profile.accountGroupFilter)sel.value=state.profile.accountGroupFilter});
    const assetTypeSelect=qs('#assetForm select[name="type"]');if(assetTypeSelect){const current=assetTypeSelect.value;assetTypeSelect.innerHTML=Object.entries(assetTypes).map(([id,name])=>`<option value="${id}">${esc(name)}</option>`).join('');if([...assetTypeSelect.options].some(o=>o.value===current))assetTypeSelect.value=current}
    const categorySelects=qsa('select[name="category"]');
    categorySelects.forEach(sel=>{const current=sel.value;const form=sel.closest('form');const formId=form?.getAttribute('id')||'';const isBudget=formId==='budgetForm';const type=formId==='transactionForm'?form.elements.type.value:'expense';const allowed=categories.filter(c=>isBudget?c.type==='expense':(c.type===type||(!type&&c.type==='expense')));sel.innerHTML=allowed.map(c=>`<option value="${c.id}">${c.icon} ${esc(c.name)}</option>`).join('');if([...sel.options].some(o=>o.value===current))sel.value=current});
  }

  function openDialog(id) {
    const dialog=typeof id==='string'?document.getElementById(id):id;
    if(!dialog)return;
    if(id==='transactionModal') prepareTransactionForm();
    if(id==='accountModal') { qs('#accountForm').reset(); qs('#accountForm').elements.id.value=''; populateSelects(); qs('#accountForm').elements.groupId.value=state.accountGroups[0]?.id||'group_main'; if(qs('#accountForm').elements.currency)qs('#accountForm').elements.currency.value=state.profile.currency; }
    if(id==='assetModal') { qs('#assetForm').reset(); qs('#assetForm').elements.id.value=''; }
    if(id==='debtModal') { qs('#debtForm').reset(); qs('#debtForm').elements.id.value=''; }
    if(id==='investmentModal') { qs('#investmentForm').reset(); qs('#investmentForm').elements.id.value=''; }
    if(id==='budgetModal') prepareBudgetForm();
    if(id==='goalModal') { qs('#goalForm').reset(); qs('#goalForm').elements.id.value=''; }
    if(id==='importModal') resetImportModal();
    dialog.showModal();haptic();
  }
  function closeDialog(dialog) { dialog?.close(); }
  function formObject(form) { return Object.fromEntries(new FormData(form).entries()); }
  function setForm(form,data={}) { for(const [key,value] of Object.entries(data)){const field=form.elements[key];if(!field)continue;if(field.type==='checkbox')field.checked=Boolean(value);else field.value=value??''} }
  function findById(key,id) { return state[key].find(x=>x.id===id); }
  function upsert(key,item) { const index=state[key].findIndex(x=>x.id===item.id);if(index>=0)state[key][index]={...state[key][index],...item};else state[key].push(item); }

  function prepareTransactionForm(tx=null,accountId='') {
    const form=qs('#transactionForm');form.reset();
    const type=tx?.type||'expense';
    const sourceAccount=state.accounts.find(a=>a.id===(tx?.accountId||accountId))||state.accounts[0];
    setForm(form,{id:tx?.id||'',type,date:tx?.date||isoDate(),accountId:tx?.accountId||accountId||state.accounts[0]?.id||'',toAccountId:tx?.toAccountId||state.accounts[1]?.id||state.accounts[0]?.id||'',category:tx?.category||'',description:tx?.description||'',merchant:tx?.merchant||'',tags:(tx?.tags||[]).join?.(', ')||tx?.tags||'',amount:tx?(tx.nativeAmount??fromBase(tx.amount,tx.currency||sourceAccount?.currency)):'' ,toAmount:tx?.toNativeAmount||'',memberId:tx?.memberId||'',scope:tx?.scope||'shared',receiptId:tx?.receiptId||''});
    setTransactionType(type,tx?.category);updateTransactionCurrencyHints();qs('#transactionModalTitle').textContent=tx?'ИЗМЕНИТЬ ОПЕРАЦИЮ':'НОВАЯ ОПЕРАЦИЯ';
  }
  function setTransactionType(type,category='') {
    const form=qs('#transactionForm');form.elements.type.value=type;
    qsa('[data-tx-type]').forEach(b=>b.classList.toggle('active',b.dataset.txType===type));
    qs('.transfer-only').classList.toggle('hidden',type!=='transfer');qs('.category-field').classList.toggle('hidden',type==='transfer');
    qs('#amountSign').textContent=type==='income'?'+':type==='transfer'?'⇄':'−';populateSelects();
    const target=category||(type==='income'?'salary':type==='expense'?'groceries':'transfer');if([...form.elements.category.options].some(o=>o.value===target))form.elements.category.value=target;updateTransactionCurrencyHints();
  }
  function updateTransactionCurrencyHints(){const form=qs('#transactionForm');if(!form)return;const source=state.accounts.find(a=>a.id===form.elements.accountId?.value),target=state.accounts.find(a=>a.id===form.elements.toAccountId?.value);qsa('[data-currency-symbol]').forEach(el=>{if(el.closest('#transactionModal'))el.textContent=symbol(source?.currency||state.profile.currency)});const hint=qs('#transactionCurrencyHint');if(hint)hint.textContent=source?`${source.currency} · 1 ${source.currency} = ${fxRate(source.currency).toLocaleString('ru-RU')} ${state.profile.currency}`:'';const targetHint=qs('#transferTargetCurrency');if(targetHint)targetHint.textContent=target?.currency||state.profile.currency;}
  function prepareBudgetForm(item=null) { const form=qs('#budgetForm');form.reset();setForm(form,{id:item?.id||'',category:item?.category||'groceries',limit:item?.limit||'',month:item?.month||monthKey()});populateSelects(); }

  async function confirmAction(title,text,button='Удалить') {
    const dialog=qs('#confirmModal');qs('#confirmTitle').textContent=title;qs('#confirmText').textContent=text;qs('#confirmButton').textContent=button;
    return new Promise(resolve=>{pendingConfirm=resolve;dialog.showModal()});
  }

  function deleteItem(key,id,label,extraCheck=null) {
    confirmAction('ПОДТВЕРДИТЕ УДАЛЕНИЕ',`Удалить ${label}? Это действие нельзя отменить.`).then(ok=>{
      if(!ok)return;if(extraCheck&&!extraCheck())return;
      state[key]=state[key].filter(x=>x.id!==id);saveState();toast('Удалено');haptic(24);
    });
  }

  function handleTransactionSubmit(event) {
    event.preventDefault();const form=event.currentTarget,data=formObject(form),type=data.type;
    const source=state.accounts.find(a=>a.id===data.accountId),target=state.accounts.find(a=>a.id===data.toAccountId);
    if(!source)return toast('Выберите счёт','error');
    const nativeAmount=Math.abs(num(data.amount));if(!nativeAmount)return toast('Введите сумму','error');
    if(type==='transfer'&&data.accountId===data.toAccountId)return toast('Выберите другой счёт назначения','error');
    const baseAmount=toBase(nativeAmount,source.currency);
    let toNativeAmount=0;
    if(type==='transfer'){if(!target)return toast('Выберите счёт назначения','error');toNativeAmount=Math.abs(num(data.toAmount))||fromBase(baseAmount,target.currency)}
    const old=findById('transactions',data.id);
    const toBaseAmount=type==='transfer'?toBase(toNativeAmount,target.currency):0;
    const item={id:data.id||uid('tx'),type,amount:baseAmount,baseAmount,nativeAmount,currency:source.currency,toNativeAmount:type==='transfer'?toNativeAmount:0,toBaseAmount,toCurrency:type==='transfer'?target.currency:'',fxRate:fxRate(source.currency),toFxRate:type==='transfer'?fxRate(target.currency):0,date:data.date,accountId:data.accountId,toAccountId:type==='transfer'?data.toAccountId:'',category:type==='transfer'?'transfer':data.category,description:data.description.trim(),merchant:data.merchant.trim(),tags:data.tags.split(',').map(x=>x.trim()).filter(Boolean),memberId:data.memberId||'',scope:data.scope||'shared',receiptId:data.receiptId||'',source:old?.source||(data.receiptId?'receipt_ocr':'manual'),createdAt:old?.createdAt||new Date().toISOString(),updatedAt:new Date().toISOString()};
    upsert('transactions',item);closeDialog(qs('#transactionModal'));saveState();toast(data.id?'Операция обновлена':'Операция добавлена');haptic(28);
  }
  function handleAccountSubmit(event) {
    event.preventDefault();const data=formObject(event.currentTarget);const old=findById('accounts',data.id);const currency=(data.currency||state.profile.currency).toUpperCase();const nativeOpeningBalance=num(data.balance);
    const item={id:data.id||uid('acc'),name:data.name.trim(),type:data.type,currency,nativeOpeningBalance,openingBalance:toBase(nativeOpeningBalance,currency),bank:data.bank.trim(),last4:data.last4.trim(),accent:data.accent,groupId:data.groupId||state.accountGroups[0]?.id||'group_main',includeNetWorth:event.currentTarget.elements.includeNetWorth.checked,walletMode:data.walletMode||old?.walletMode||'',publicAddress:data.publicAddress?.trim()||old?.publicAddress||'',createdAt:old?.createdAt||new Date().toISOString()};
    upsert('accounts',item);closeDialog(qs('#accountModal'));saveState();toast(data.id?'Счёт обновлён':'Счёт создан');
  }
  function handleAssetSubmit(event) {
    event.preventDefault();const data=formObject(event.currentTarget);upsert('assets',{id:data.id||uid('asset'),name:data.name.trim(),type:data.type,value:num(data.value),monthlyIncome:num(data.monthlyIncome),liquidity:data.liquidity});closeDialog(qs('#assetModal'));saveState();toast('Актив сохранён');
  }
  function handleDebtSubmit(event) {
    event.preventDefault();const data=formObject(event.currentTarget);const balance=num(data.balance);upsert('debts',{id:data.id||uid('debt'),name:data.name.trim(),type:data.type,balance,originalBalance:num(data.originalBalance)||balance,apr:num(data.apr),minPayment:num(data.minPayment),dueDay:clamp(num(data.dueDay)||10,1,31)});closeDialog(qs('#debtModal'));saveState();toast('Долг сохранён');
  }
  function handleInvestmentSubmit(event) {
    event.preventDefault();const data=formObject(event.currentTarget);upsert('investments',{id:data.id||uid('inv'),symbol:data.symbol.trim(),name:data.name.trim(),quantity:num(data.quantity),avgPrice:num(data.avgPrice),currentPrice:num(data.currentPrice),type:data.type});closeDialog(qs('#investmentModal'));saveState();toast('Инвестиция сохранена');
  }
  function handleBudgetSubmit(event) {
    event.preventDefault();const data=formObject(event.currentTarget);const existing=state.budgets.find(b=>b.month===data.month&&b.category===data.category&&b.id!==data.id);if(existing)return toast('Для этой категории уже есть бюджет','error');
    upsert('budgets',{id:data.id||uid('budget'),category:data.category,limit:num(data.limit),month:data.month});closeDialog(qs('#budgetModal'));saveState();toast('Бюджет сохранён');
  }
  function handleGoalSubmit(event) {
    event.preventDefault();const data=formObject(event.currentTarget);upsert('goals',{id:data.id||uid('goal'),name:data.name.trim(),target:num(data.target),current:num(data.current),deadline:data.deadline,type:data.type});closeDialog(qs('#goalModal'));saveState();toast('Цель сохранена');
  }
  function handleProfileSubmit(event) {
    event.preventDefault();const data=formObject(event.currentTarget),oldBase=state.profile.currency,newBase=String(data.currency||oldBase).toUpperCase();
    if(newBase!==oldBase){const oldRates={...(state.profile.fxRates||{}),[oldBase]:1},factor=num(oldRates[newBase]);if(factor<=0)return toast('Сначала обновите курс новой основной валюты','error');const div=v=>num(v)/factor;for(const code of currencyCodes){const r=num(oldRates[code]);if(r>0)state.profile.fxRates[code]=r/factor}state.profile.fxRates[newBase]=1;state.assets.forEach(x=>{x.value=div(x.value);if(Number.isFinite(Number(x.purchasePrice)))x.purchasePrice=div(x.purchasePrice)});state.debts.forEach(x=>{x.balance=div(x.balance);x.originalBalance=div(x.originalBalance);x.minPayment=div(x.minPayment)});state.investments.forEach(x=>{x.avgPrice=div(x.avgPrice);x.currentPrice=div(x.currentPrice)});state.budgets.forEach(x=>x.limit=div(x.limit));state.goals.forEach(x=>{x.target=div(x.target);x.current=div(x.current)});if(Number.isFinite(Number(state.scenario?.monthlyContribution)))state.scenario.monthlyContribution=div(state.scenario.monthlyContribution);state.profile.currency=newBase;state.profile.displayCurrency=newBase;revalueNativeMoney();state.profile.fxMeta={...(state.profile.fxMeta||{}),updatedAt:'',providerBase:newBase}}
    state.profile={...state.profile,name:data.name.trim(),currency:newBase,freedomMonths:clamp(num(data.freedomMonths)||300,12,600)};saveState();toast('Настройки сохранены');maybeRefreshFxRates();
  }

  function editAccount(id) { const item=findById('accounts',id);if(!item)return;const form=qs('#accountForm');form.reset();setForm(form,{...item,balance:item.nativeOpeningBalance??fromBase(item.openingBalance,item.currency),currency:item.currency||state.profile.currency});form.elements.includeNetWorth.checked=item.includeNetWorth!==false;qs('#accountModal').showModal();haptic(); }
  function editAsset(id) { const item=findById('assets',id);if(!item)return;const form=qs('#assetForm');form.reset();setForm(form,item);qs('#assetModal').showModal();haptic(); }
  function editDebt(id) { const item=findById('debts',id);if(!item)return;const form=qs('#debtForm');form.reset();setForm(form,item);qs('#debtModal').showModal();haptic(); }
  function editInvestment(id) { const item=findById('investments',id);if(!item)return;const form=qs('#investmentForm');form.reset();setForm(form,item);qs('#investmentModal').showModal();haptic(); }
  function editBudget(id) { const item=findById('budgets',id);if(!item)return;prepareBudgetForm(item);qs('#budgetModal').showModal();haptic(); }
  function editGoal(id) { const item=findById('goals',id);if(!item)return;const form=qs('#goalForm');form.reset();setForm(form,item);qs('#goalModal').showModal();haptic(); }

  function dailyCheckin() {
    const today=isoDate();if(state.game.lastCheckin===today)return toast('Награда уже получена');
    const yesterday=isoDate(new Date(Date.now()-86400000));state.game.streak=state.game.lastCheckin===yesterday?(state.game.streak||0)+1:1;state.game.lastCheckin=today;state.game.checkins=[...(state.game.checkins||[]),today].slice(-120);state.game.bonusXp=num(state.game.bonusXp)+25;saveState();toast('+25 XP. Серия продолжается!');haptic(45);
  }

  function normalizeHeader(value) { return String(value||'').toLowerCase().replace(/ё/g,'е').replace(/[\s_\-./\\()]+/g,'').replace(/[^a-zа-я0-9]/g,''); }
  function parseNumber(value) {
    if(typeof value==='number')return value;
    let text=String(value??'').replace(/\u00a0/g,' ').trim().replace(/[₸₽$€₴]/g,'').replace(/[A-Za-zА-Яа-я]/g,'').replace(/\s/g,'');
    if(!text)return 0;
    if(text.includes(',')&&text.includes('.')) {
      if(text.lastIndexOf(',')>text.lastIndexOf('.')) text=text.replace(/\./g,'').replace(',','.');
      else text=text.replace(/,/g,'');
    } else if(text.includes(',')) text=text.replace(',','.');
    return num(text);
  }
  function parseDate(value) {
    const text=String(value||'').trim();if(!text)return isoDate();
    if(/^\d{4}-\d{2}-\d{2}/.test(text))return text.slice(0,10);
    let m=text.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{2,4})/);if(m){let y=num(m[3]);if(y<100)y+=2000;return `${y}-${String(num(m[2])).padStart(2,'0')}-${String(num(m[1])).padStart(2,'0')}`}
    const d=new Date(text);return Number.isNaN(d.getTime())?isoDate():d.toISOString().slice(0,10);
  }
  function detectDelimiter(text) {
    const first=(text.split(/\r?\n/).find(x=>x.trim())||'');const scores=[[';',first.split(';').length],[',',first.split(',').length],['\t',first.split('\t').length]];scores.sort((a,b)=>b[1]-a[1]);return scores[0][1]>1?scores[0][0]:';';
  }
  function parseDelimited(text,delimiter) {
    const rows=[];let row=[],cell='',quoted=false;
    for(let i=0;i<text.length;i++){
      const ch=text[i],next=text[i+1];
      if(ch==='"'&&quoted&&next==='"'){cell+='"';i++;continue}
      if(ch==='"'){quoted=!quoted;continue}
      if(ch===delimiter&&!quoted){row.push(cell.trim());cell='';continue}
      if((ch==='\n'||ch==='\r')&&!quoted){if(ch==='\r'&&next==='\n')i++;row.push(cell.trim());if(row.some(x=>x!==''))rows.push(row);row=[];cell='';continue}
      cell+=ch;
    }
    row.push(cell.trim());if(row.some(x=>x!==''))rows.push(row);return rows;
  }
  function findColumn(headers,variants) {
    const normalized=headers.map(normalizeHeader);for(const v of variants){const target=normalizeHeader(v);const index=normalized.findIndex(h=>h===target||h.includes(target));if(index>=0)return index}return -1;
  }
  function parseCsv(text,delimiterChoice='auto') {
    const delimiter=delimiterChoice==='auto'?detectDelimiter(text):(delimiterChoice==='tab'?'\t':delimiterChoice);const rows=parseDelimited(text.replace(/^\ufeff/,''),delimiter);if(rows.length<2)throw new Error('В файле недостаточно строк');
    let headerIndex=0;for(let i=0;i<Math.min(8,rows.length);i++){const joined=rows[i].map(normalizeHeader);if(joined.some(x=>/дата|date|сумм|amount|опис|description|детал/.test(x))){headerIndex=i;break}}
    const headers=rows[headerIndex];const dataRows=rows.slice(headerIndex+1);
    const idx={
      date:findColumn(headers,['дата операции','дата транзакции','дата','date','transaction date','operation date']),
      amount:findColumn(headers,['сумма операции','сумма','amount','transaction amount']),
      debit:findColumn(headers,['расход','списание','debit','withdrawal']),
      credit:findColumn(headers,['приход','зачисление','credit','deposit']),
      description:findColumn(headers,['детали','описание операции','описание','назначение платежа','контрагент','description','details','memo','merchant']),
      category:findColumn(headers,['категория','category']),
      type:findColumn(headers,['тип операции','тип','type','direction'])
    };
    if(idx.amount<0&&idx.debit<0&&idx.credit<0)throw new Error('Не найдена колонка суммы');
    const result=[];
    for(const row of dataRows){
      if(!row.some(Boolean))continue;let amount=0,type='expense';
      const debit=idx.debit>=0?Math.abs(parseNumber(row[idx.debit])):0,credit=idx.credit>=0?Math.abs(parseNumber(row[idx.credit])):0;
      if(credit>0){amount=credit;type='income'}else if(debit>0){amount=debit;type='expense'}else {const signed=parseNumber(row[idx.amount]);amount=Math.abs(signed);type=signed>0?'income':'expense';if(idx.type>=0){const typeText=String(row[idx.type]||'').toLowerCase();if(/расход|спис|debit|withdraw|покуп/.test(typeText))type='expense';if(/приход|зачис|credit|deposit|поступ/.test(typeText))type='income'}}
      if(!amount)continue;const description=(idx.description>=0?row[idx.description]:'Операция по выписке')||'Операция по выписке';const rawCategory=idx.category>=0?row[idx.category]:'';
      result.push({date:parseDate(idx.date>=0?row[idx.date]:isoDate()),type,amount,description:String(description).trim(),merchant:'',category:rawCategory?inferCategory(`${rawCategory} ${description}`,type):inferCategory(description,type),source:'statement'});
    }
    return result;
  }
  function parseOfx(text) {
    const blocks=text.match(/<STMTTRN>[\s\S]*?(?=<STMTTRN>|<\/BANKTRANLIST>|$)/gi)||[];return blocks.map(block=>{const get=tag=>{const m=block.match(new RegExp(`<${tag}>([^<\\r\\n]+)`,'i'));return m?m[1].trim():''};const signed=parseNumber(get('TRNAMT'));const type=signed>=0?'income':'expense';const desc=get('NAME')||get('MEMO')||'Операция OFX';return {date:parseDate(get('DTPOSTED').slice(0,8).replace(/^(\d{4})(\d{2})(\d{2}).*/,'$1-$2-$3')),type,amount:Math.abs(signed),description:desc,merchant:get('NAME'),category:inferCategory(`${desc} ${get('MEMO')}`,type),source:'ofx'}}).filter(x=>x.amount>0);
  }
  function parseQif(text) {
    return text.split(/^\^\s*$/m).map(block=>{const fields={};block.split(/\r?\n/).forEach(line=>{if(line.length>1)fields[line[0]]=(fields[line[0]]?`${fields[line[0]]} `:'')+line.slice(1).trim()});const signed=parseNumber(fields.T);if(!signed)return null;const type=signed>=0?'income':'expense',desc=fields.P||fields.M||'Операция QIF';return {date:parseDate(fields.D),type,amount:Math.abs(signed),description:desc,merchant:fields.P||'',category:inferCategory(`${fields.L||''} ${desc}`,type),source:'qif'}}).filter(Boolean);
  }
  function txFingerprint(tx) { return `${tx.date}|${tx.type}|${num(tx.amount).toFixed(2)}|${String(tx.description).toLowerCase().replace(/\s+/g,' ').trim()}|${tx.accountId||''}`; }

  function resetImportModal() {
    pendingImport=[];pendingImportFile='';qs('#statementFile').value='';qs('#importChoose').classList.add('active');qs('#importPreview').classList.remove('active');const steps=qsa('.import-steps span');steps[0].classList.add('active');steps[1].classList.remove('active');steps[2].classList.remove('active');populateSelects();
  }
  async function handleStatementFile(file) {
    if(!file)return;pendingImportFile=file.name;const extension=file.name.split('.').pop().toLowerCase();
    if(extension==='json'){toast('Для резервной копии используйте «Восстановить»','error');return}
    try{const text=await file.text();let parsed;if(extension==='ofx')parsed=parseOfx(text);else if(extension==='qif')parsed=parseQif(text);else parsed=parseCsv(text,qs('#importDelimiter').value);if(!parsed.length)throw new Error('Операции не найдены');
      const accountId=qs('#importAccount').value;pendingImport=parsed.map(tx=>({...tx,id:uid('tx'),accountId,toAccountId:'',createdAt:new Date().toISOString()}));renderImportPreview();
    }catch(error){toast(error.message||'Не удалось разобрать файл','error')}
  }
  function renderImportPreview() {
    qs('#importChoose').classList.remove('active');qs('#importPreview').classList.add('active');const steps=qsa('.import-steps span');steps[0].classList.remove('active');steps[1].classList.add('active');
    const income=sum(pendingImport.filter(x=>x.type==='income').map(x=>x.amount)),expense=sum(pendingImport.filter(x=>x.type==='expense').map(x=>x.amount));
    qs('#importSummary').innerHTML=[['Операций',pendingImport.length],['Поступления',money(income)],['Списания',money(expense)]].map(([a,b])=>`<div><span>${a}</span><b>${b}</b></div>`).join('');
    qs('#previewRows').innerHTML=pendingImport.slice(0,150).map(tx=>`<div class="preview-row"><span>${dateLabel(tx.date)}</span><span>${esc(tx.description)}</span><span>${esc(categoryMap[tx.category]?.name||'Прочее')}</span><span class="${tx.type}">${tx.type==='income'?'+':'−'}${money(tx.amount)}</span></div>`).join('');
  }
  function commitImport() {
    if(!pendingImport.length)return;const existing=new Set(state.transactions.map(txFingerprint));const unique=pendingImport.filter(tx=>!existing.has(txFingerprint(tx)));const skipped=pendingImport.length-unique.length;state.transactions.push(...unique);
    const selectedBank=state.meta.pendingBankImport;const bank=banks.find(b=>b.id===selectedBank);if(selectedBank){const conn=state.bankConnections[selectedBank]||{imports:0};conn.imports+=1;conn.lastImport=new Date().toISOString();state.bankConnections[selectedBank]=conn;delete state.meta.pendingBankImport}
    state.imports.push({id:uid('import'),filename:pendingImportFile,imported:unique.length,skipped,bankId:selectedBank||'',bankName:bank?.name||'',createdAt:new Date().toISOString()});
    qsa('.import-steps span').forEach((s,i)=>s.classList.toggle('active',i===2));closeDialog(qs('#importModal'));saveState();toast(`Импортировано ${unique.length}. Дубликатов: ${skipped}.`);haptic(45);
  }

  function openBank(id) {
    const bank=banks.find(b=>b.id===id);if(!bank)return;qs('#bankModalName').textContent=bank.name.toUpperCase();
    qs('#bankModalContent').innerHTML=`<div class="bank-connect-options"><button class="bank-option" data-bank-import="${bank.id}"><b>Загрузить выписку</b><span>Данные разбираются локально и не покидают устройство. Поддерживаются CSV, TXT, OFX и QIF.</span></button><button class="bank-option" data-oauth-info="${bank.id}"><b>${bank.oauth?'Подключить официальный OAuth':'Запросить банковский API'}</b><span>${bank.oauth?'Для запуска нужны URL авторизации, client_id и договор с провайдером.':'Банк должен предоставить открытый API или доступ лицензированному агрегатору. Логин и пароль интернет-банка здесь не вводятся.'}</span></button></div>`;
    qs('#bankModal').showModal();
  }

  function simulateDebtPlan(strategy,extraPayment) {
    const debts=state.debts.filter(d=>num(d.balance)>0).map(d=>({...d,balance:num(d.balance),paidInterest:0,payoffMonth:null}));if(!debts.length)return null;
    let month=0,totalInterest=0,totalPaid=0;const payoffOrder=[];let stalled=false;
    while(debts.some(d=>d.balance>.01)&&month<600){month++;const active=debts.filter(d=>d.balance>.01);for(const d of active){const interest=d.balance*Math.max(0,num(d.apr))/1200;d.balance+=interest;d.paidInterest+=interest;totalInterest+=interest}
      let budget=sum(active.map(d=>Math.min(d.balance,Math.max(0,num(d.minPayment)))))+Math.max(0,num(extraPayment));
      for(const d of active){const pay=Math.min(d.balance,Math.max(0,num(d.minPayment)));d.balance-=pay;budget-=pay;totalPaid+=pay;if(d.balance<=.01&&!d.payoffMonth){d.payoffMonth=month;payoffOrder.push(d)}}
      while(budget>.01){const targets=debts.filter(d=>d.balance>.01).sort((a,b)=>strategy==='snowball'?a.balance-b.balance:(num(b.apr)-num(a.apr)||a.balance-b.balance));if(!targets.length)break;const target=targets[0],pay=Math.min(target.balance,budget);target.balance-=pay;budget-=pay;totalPaid+=pay;if(target.balance<=.01&&!target.payoffMonth){target.payoffMonth=month;payoffOrder.push(target)}}
      const remaining=sum(debts.map(d=>d.balance));if(month>24&&totalPaid<=totalInterest){stalled=true;break}if(!Number.isFinite(remaining))break;
    }
    const finish=new Date(now().getFullYear(),now().getMonth()+month,1);return {months:month,totalInterest,totalPaid,payoffOrder,finished:!debts.some(d=>d.balance>.01),stalled,finish};
  }
  function renderDebtPlan(result,strategy,extra) {
    if(!result){qs('#debtPlanResult').innerHTML=empty('Долгов нет','Добавьте долг, чтобы рассчитать стратегию.');return}
    qs('#debtPlanResult').innerHTML=`<div class="debt-plan-summary"><div><span>СРОК</span><b>${result.finished?`${result.months} мес.`:'более 50 лет'}</b></div><div><span>ПРОЦЕНТЫ</span><b>${money(result.totalInterest)}</b></div><div><span>ПЛАТЁЖИ</span><b>${money(result.totalPaid)}</b></div><div><span>ФИНИШ</span><b>${result.finished?result.finish.toLocaleDateString('ru-RU',{month:'short',year:'numeric'}):'не достигнут'}</b></div></div>${!result.finished?`<div class="security-note"><b>ПЛАН НЕ СХОДИТСЯ</b><span>Минимальные платежи не перекрывают проценты. Увеличьте дополнительный платёж.</span></div>`:''}<div class="payoff-order">${result.payoffOrder.map((d,i)=>`<div class="payoff-step"><i>${i+1}</i><div><b>${esc(d.name)}</b><small>${pct(d.apr,1)} · стратегия ${strategy==='avalanche'?'лавина':'снежный ком'}</small></div><strong>${d.payoffMonth} мес.</strong></div>`).join('')}</div><p class="form-note">Расчёт модельный: ставка считается постоянной, комиссии и изменение условий банка не учитываются. Дополнительный платёж: ${money(extra)}.</p>`;
  }

  function saveFile(filename,content,mime='text/plain;charset=utf-8') {
    try { if(window.Android?.saveFile){window.Android.saveFile(filename,content,mime);return} } catch {}
    const blob=new Blob([content],{type:mime}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  function exportBackup() { saveFile(`synergy-finance-backup-${isoDate()}.json`,JSON.stringify(state,null,2),'application/json');toast('Резервная копия подготовлена'); }
  function exportTransactionsCsv() {
    const accountNames=Object.fromEntries(state.accounts.map(a=>[a.id,a.name]));const rows=[['date','type','description','category','account','amount','merchant'],...state.transactions.map(t=>[t.date,t.type,t.description,categoryMap[t.category]?.name||t.category,accountNames[t.accountId]||'',t.type==='expense'?-num(t.amount):num(t.amount),t.merchant||''])];
    const csv='\ufeff'+rows.map(r=>r.map(v=>`"${String(v??'').replaceAll('"','""')}"`).join(';')).join('\n');saveFile(`synergy-finance-transactions-${isoDate()}.csv`,csv,'text/csv;charset=utf-8');toast('CSV подготовлен');
  }
  async function restoreBackup(file) {
    if(!file)return;try{const parsed=JSON.parse(await file.text());if(!parsed||!Array.isArray(parsed.accounts)||!Array.isArray(parsed.transactions))throw new Error('Неверная структура копии');const ok=await confirmAction('ВОССТАНОВИТЬ ДАННЫЕ?',`Текущая база будет заменена файлом ${file.name}.`,'Восстановить');if(!ok)return;state=normalizeState(parsed);saveState();closeDialog(qs('#restoreModal'));toast('Данные восстановлены');}catch(error){toast(error.message||'Не удалось прочитать копию','error')}
  }

  function routeTo(next) { if(!document.querySelector(`[data-page="${next}"]`))next='home';route=next;renderNavigation();requestAnimationFrame(fitCapitalNumbers);haptic(12); }
  function handleBack() {
    const open=qsa('dialog[open]').at(-1);if(open){open.close();return true}if(route!=='home'){routeTo('home');return true}return false;
  }
  window.SinergyApp={handleBack,seedDemo:()=>seedDemo(),routeTo,renderAll,saveState,getState:()=>state,getMetrics:()=>computeMetrics(),money,moneyIn,symbol,fxRate,toBase,fromBase,currencyCodes,currencyNames,displayCurrency,setDisplayCurrency,refreshFxRates,accountBalancesNative,uid,isoDate,monthKey,categories,categoryMap,assetTypes,accountTypes,inferCategory,toast,haptic,openDialog,closeDialog,prepareTransactionForm,accountBalances,simulateDebtPlan,normalizeState,parseNumber,parseDate,parseCsv,parseOfx,parseQif,txFingerprint,buildQuests,calculateXp,currentBudgets,transactionsByMonth,wealthHistory,rebuildTaxonomy,capitalRangeSpec,capitalOperationSeries,capitalHistorySeries,capitalRealPointCount};

  function handleDelegatedClick(event) {
    const routeButton=event.target.closest('[data-route]');if(routeButton){if(routeButton.dataset.route==='family-business')window.__sy88BusinessTab=routeButton.dataset.businessTab||'people';routeTo(routeButton.dataset.route);if(routeButton.dataset.route==='family-business'){const target=document.querySelector(`[data-biz-tab="${routeButton.dataset.businessTab||'people'}"]`);if(target)target.click();}return}
    const open=event.target.closest('[data-open]');if(open){openDialog(open.dataset.open);return}
    const openTx=event.target.closest('[data-open-tx]');if(openTx){prepareTransactionForm();qs('#transactionModal').showModal();haptic();return}
    const close=event.target.closest('[data-close]');if(close){close.closest('dialog')?.close();return}
    const type=event.target.closest('[data-tx-type]');if(type){setTransactionType(type.dataset.txType);return}
    const rowMenu=event.target.closest('[data-row-menu]');if(rowMenu){const wrapper=rowMenu.closest('.row-actions');qsa('.row-actions.open').filter(x=>x!==wrapper).forEach(x=>x.classList.remove('open'));wrapper.classList.toggle('open');return}
    const editTx=event.target.closest('[data-edit-tx]');if(editTx){prepareTransactionForm(findById('transactions',editTx.dataset.editTx));qs('#transactionModal').showModal();return}
    const deleteTx=event.target.closest('[data-delete-tx]');if(deleteTx){deleteItem('transactions',deleteTx.dataset.deleteTx,'операцию');return}
    const openTxAccount=event.target.closest('[data-open-tx-account]');if(openTxAccount){prepareTransactionForm(null,openTxAccount.dataset.openTxAccount);qs('#transactionModal').showModal();return}
    const editAccountButton=event.target.closest('[data-edit-account]');if(editAccountButton){editAccount(editAccountButton.dataset.editAccount);return}
    const deleteAccountButton=event.target.closest('[data-delete-account]');if(deleteAccountButton){const id=deleteAccountButton.dataset.deleteAccount;if(state.accounts.length<=1)return toast('Нельзя удалить единственный счёт','error');deleteItem('accounts',id,'счёт',()=>{if(state.transactions.some(t=>t.accountId===id||t.toAccountId===id)){toast('Сначала удалите или перенесите операции этого счёта','error');return false}return true});return}
    const actions=[
      ['editAsset','edit-asset',editAsset],['deleteAsset','delete-asset',id=>deleteItem('assets',id,'актив')],
      ['editDebt','edit-debt',editDebt],['deleteDebt','delete-debt',id=>deleteItem('debts',id,'долг')],
      ['editInvestment','edit-investment',editInvestment],['deleteInvestment','delete-investment',id=>deleteItem('investments',id,'инвестицию')],
      ['editBudget','edit-budget',editBudget],['deleteBudget','delete-budget',id=>deleteItem('budgets',id,'бюджет')],
      ['editGoal','edit-goal',editGoal],['deleteGoal','delete-goal',id=>deleteItem('goals',id,'цель')]
    ];
    for(const [,attr,fn] of actions){const button=event.target.closest(`[data-${attr}]`);if(button){fn(button.dataset[attr.replace(/synergy.github.io/synergychain/-([a-z])/g,(_,c)=>c.toUpperCase())]);return}}
    const graphStyleButton=event.target.closest('[data-capital-style]');if(graphStyleButton){const scope=graphStyleButton.closest('[data-capital-style-scope]')?.dataset.capitalStyleScope||'capital',value=graphStyleButton.dataset.capitalStyle;if(!['line','candles','bars'].includes(value))return;state.profile[scope==='home'?'homeCapitalStyle':'capitalStyle']=value;saveState();return}
    const graphBucketButton=event.target.closest('[data-capital-bucket]');if(graphBucketButton){const scope=graphBucketButton.closest('[data-capital-style-scope]')?.dataset.capitalStyleScope||'capital',value=graphBucketButton.dataset.capitalBucket;if(!['day','week','month'].includes(value))return;state.profile[scope==='home'?'homeCapitalBucket':'capitalBucket']=value;saveState();return}
    const capitalRangeButton=event.target.closest('[data-capital-range]');if(capitalRangeButton){const scope=capitalRangeButton.closest('[data-capital-range-scope]')?.dataset.capitalRangeScope||'capital',key=capitalRangeButton.dataset.capitalRange;if(!capitalRangeOptions[key])return;state.profile[scope==='home'?'homeCapitalRange':'capitalRange']=key;saveState();return}
    const capitalTab=event.target.closest('[data-capital-tab]');if(capitalTab){qsa('[data-capital-tab]').forEach(b=>b.classList.toggle('active',b===capitalTab));qsa('[data-capital-panel]').forEach(p=>p.classList.toggle('active',p.dataset.capitalPanel===capitalTab.dataset.capitalTab));return}
    const bank=event.target.closest('[data-bank]');if(bank){openBank(bank.dataset.bank);return}
    const bankImport=event.target.closest('[data-bank-import]');if(bankImport){state.meta.pendingBankImport=bankImport.dataset.bankImport;closeDialog(qs('#bankModal'));openDialog('importModal');return}
    const oauth=event.target.closest('[data-oauth-info]');if(oauth){toast('Нужны официальный договор, OAuth client_id и серверный обмен токенов. Пароли банка не принимаются.');return}
    if(!event.target.closest('.row-actions'))qsa('.row-actions.open').forEach(x=>x.classList.remove('open'));
  }

  function bindEvents() {
    document.addEventListener('click',handleDelegatedClick);
    qs('#transactionForm').addEventListener('submit',handleTransactionSubmit);qs('#accountForm').addEventListener('submit',handleAccountSubmit);qs('#assetForm').addEventListener('submit',handleAssetSubmit);qs('#debtForm').addEventListener('submit',handleDebtSubmit);qs('#investmentForm').addEventListener('submit',handleInvestmentSubmit);qs('#budgetForm').addEventListener('submit',handleBudgetSubmit);qs('#goalForm').addEventListener('submit',handleGoalSubmit);qs('#profileForm').addEventListener('submit',handleProfileSubmit);
    qs('#accountGroupFilter')?.addEventListener('change',e=>{state.profile.accountGroupFilter=e.target.value;saveState()});
    qs('#transactionForm').elements.accountId?.addEventListener('change',updateTransactionCurrencyHints);qs('#transactionForm').elements.toAccountId?.addEventListener('change',updateTransactionCurrencyHints);
    qs('#fxRatesForm')?.addEventListener('submit',e=>{e.preventDefault();const data=new FormData(e.currentTarget);currencyCodes.forEach(code=>{if(code===state.profile.currency)state.profile.fxRates[code]=1;else{const r=num(data.get(`rate_${code}`));if(r>0)state.profile.fxRates[code]=r}});revalueNativeMoney();saveState();toast('Курсы пересчёта сохранены')});
        qs('#transactionSearch').addEventListener('input',filterTransactions);qs('#transactionTypeFilter').addEventListener('change',filterTransactions);qs('#transactionPeriodFilter').addEventListener('change',filterTransactions);
    qs('#statementFile').addEventListener('change',e=>handleStatementFile(e.target.files[0]));qs('#importDelimiter').addEventListener('change',()=>{const file=qs('#statementFile').files[0];if(file)handleStatementFile(file)});qs('#importBack').addEventListener('click',resetImportModal);qs('#commitImport').addEventListener('click',commitImport);
    qs('#debtPlanForm').addEventListener('submit',e=>{e.preventDefault();const data=formObject(e.currentTarget),result=simulateDebtPlan(data.strategy,num(data.extraPayment));renderDebtPlan(result,data.strategy,num(data.extraPayment))});
    qs('#dailyCheckin').addEventListener('click',dailyCheckin);qs('#recalculateForecast').addEventListener('click',()=>{renderForecast(computeMetrics());toast('Прогноз обновлён')});
    qs('#exportBackup').addEventListener('click',exportBackup);qs('#exportCsv').addEventListener('click',exportTransactionsCsv);qs('#restoreFile').addEventListener('change',e=>restoreBackup(e.target.files[0]));
    qs('#resetData').addEventListener('click',async()=>{const ok=await confirmAction('УДАЛИТЬ ВСЕ ДАННЫЕ?','Будут удалены счета, операции, активы, долги, инвестиции, семейный режим, календарь, AI-планы и игровой прогресс.','Удалить всё');if(!ok)return;state=defaultState();saveState();toast('Локальная база очищена')});
    qs('#confirmModal').addEventListener('close',()=>{if(pendingConfirm){pendingConfirm(qs('#confirmModal').returnValue==='confirm');pendingConfirm=null}});
    qs('#quickSearch').addEventListener('click',()=>{routeTo('transactions');setTimeout(()=>qs('#transactionSearch').focus(),100)});
    qs('#globalCurrencySelect')?.addEventListener('change',e=>setDisplayCurrency(e.target.value));
    qs('#refreshFxRates')?.addEventListener('click',()=>refreshFxRates(false));
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)renderAll()});window.addEventListener('resize',fitCapitalNumbers,{passive:true});
  }

  function init() {
    window.addEventListener('online',()=>maybeRefreshFxRates());
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)maybeRefreshFxRates()});
    setInterval(()=>{if(!document.hidden)maybeRefreshFxRates()},60*60*1000);
    bindEvents();renderAll();maybeRefreshFxRates();
    const params=new URLSearchParams(location.search);if(params.get('demo')==='1'&&!state.transactions.length) seedDemo();
  }

  function seedDemo() {
    const cash=state.accounts[0];cash.name='Наличные';cash.currency=state.profile.currency;cash.nativeOpeningBalance=15000;cash.openingBalance=15000;
    const card={id:uid('acc'),name:'Kaspi Gold',type:'card',currency:state.profile.currency,nativeOpeningBalance:185000,openingBalance:185000,bank:'Kaspi Bank',last4:'2845',accent:'green',groupId:'group_main',includeNetWorth:true,createdAt:new Date().toISOString()};state.accounts.push(card);
    const d=now(),mk=(offset)=>new Date(d.getFullYear(),d.getMonth(),Math.max(1,d.getDate()+offset)).toISOString().slice(0,10);
    state.transactions.push(
      {id:uid('tx'),type:'income',amount:420000,date:mk(-18),accountId:card.id,category:'business_income',description:'Оплата проекта автоматизации',merchant:'Клиент',tags:['работа'],source:'demo',createdAt:new Date().toISOString()},
      {id:uid('tx'),type:'expense',amount:68000,date:mk(-12),accountId:card.id,category:'home',description:'Аренда квартиры',merchant:'Арендодатель',tags:[],source:'demo',createdAt:new Date().toISOString()},
      {id:uid('tx'),type:'expense',amount:18500,date:mk(-6),accountId:card.id,category:'groceries',description:'Magnum',merchant:'Magnum',tags:[],source:'demo',createdAt:new Date().toISOString()},
      {id:uid('tx'),type:'expense',amount:7400,date:mk(-4),accountId:card.id,category:'transport',description:'Такси и транспорт',merchant:'Yandex Go',tags:[],source:'demo',createdAt:new Date().toISOString()},
      {id:uid('tx'),type:'income',amount:80000,date:mk(-2),accountId:card.id,category:'freelance',description:'Гонорар за статью',merchant:'MQL5',tags:['статья'],source:'demo',createdAt:new Date().toISOString()},
      {id:uid('tx'),type:'expense',amount:13000,date:mk(-1),accountId:card.id,category:'debt_payment',description:'Платёж по микрозайму',merchant:'МФО',tags:[],source:'demo',createdAt:new Date().toISOString()},
      {id:uid('tx'),type:'expense',amount:4990,date:new Date(d.getFullYear(),d.getMonth()-1,12).toISOString().slice(0,10),accountId:card.id,category:'subscriptions',description:'Облачный сервис PRO',merchant:'Cloud PRO',tags:['подписка'],source:'demo',createdAt:new Date().toISOString()},
      {id:uid('tx'),type:'expense',amount:4990,date:new Date(d.getFullYear(),d.getMonth()-2,12).toISOString().slice(0,10),accountId:card.id,category:'subscriptions',description:'Облачный сервис PRO',merchant:'Cloud PRO',tags:['подписка'],source:'demo',createdAt:new Date().toISOString()}
    );
    state.budgets.push({id:uid('budget'),category:'groceries',limit:50000,month:monthKey()},{id:uid('budget'),category:'transport',limit:25000,month:monthKey()},{id:uid('budget'),category:'entertainment',limit:18000,month:monthKey()});
    state.debts.push({id:uid('debt'),name:'Микрозайм',type:'microloan',balance:107000,originalBalance:120000,apr:46,minPayment:13000,dueDay:15});
    state.goals.push({id:uid('goal'),name:'Резерв на 3 месяца',target:300000,current:45000,deadline:'',type:'reserve'});
    state.household.members=[{id:uid('member'),name:'Евгений',role:'owner',share:55,accent:'green'},{id:uid('member'),name:'Ольга',role:'partner',share:45,accent:'gold'}];
    state.recurring=[{id:uid('rec'),name:'Аренда квартиры',type:'expense',amount:68000,day:5,category:'home',accountId:card.id,memberId:'',scope:'shared',frequency:'monthly',active:true},{id:uid('rec'),name:'Плановый доход',type:'income',amount:300000,day:20,category:'business_income',accountId:card.id,memberId:'',scope:'shared',frequency:'monthly',active:true}];
    state.game.bonusXp=75;saveState();toast('Демо-профиль загружен');
  }

  document.addEventListener('DOMContentLoaded',init);
})();
