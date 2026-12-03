(() => {
  'use strict';

  const api = () => window.SinergyApp;
  const state = () => api().getState();
  const metrics = () => api().getMetrics();
  const qs = (s, root = document) => root.querySelector(s);
  const qsa = (s, root = document) => [...root.querySelectorAll(s)];
  const num = value => Number.isFinite(Number(value)) ? Number(value) : 0;
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  const sum = values => values.reduce((a, b) => a + num(b), 0);
  const esc = value => String(value ?? '').replace(/[&<>'"]/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[ch]));
  const localDate = (d = new Date()) => {
    const x = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
    return x.toISOString().slice(0, 10);
  };
  const dateFrom = value => new Date(`${value}T12:00:00`);
  const addDays = (date, days) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + days, 12);
  const monthKey = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`;
  const money = value => api().money(value);
  const category = id => api().categoryMap[id]?.name || id || 'Без категории';
  const toast = (message, type = '') => api().toast(message, type);
  const uid = prefix => api().uid(prefix);
  let activeCommandTab = 'director';
  let pendingReceipt = null;
  let lastLeakResult = null;

  function save() { api().saveState(); }

  function ensureState() {
    const s = state();
    s.schema = Math.max(2, num(s.schema));
    s.household ||= {members:[], sharedRatio:50};
    if (!Array.isArray(s.household.members)) s.household.members = [];
    s.recurring ||= [];
    s.receiptScans ||= [];
    s.growthQuests ||= [];
    s.scenario = {years:5,incomeGrowth:5,expenseCut:5,returnRate:8,inflation:6,monthlyContribution:0,...(s.scenario||{})};
    s.intelligence = {acceptedActions:[],dismissedLeaks:[],lastReview:'',...(s.intelligence||{})};
  }

  function monthlySeries(months = 6) {
    const s = state();
    const today = new Date();
    const out = [];
    for (let i = months - 1; i >= 0; i--) {
      const d = new Date(today.getFullYear(), today.getMonth() - i, 1);
      const key = monthKey(d);
      const txs = s.transactions.filter(t => String(t.date).startsWith(key));
      out.push({
        key,
        income: sum(txs.filter(t=>t.type==='income').map(t=>t.amount)),
        expense: sum(txs.filter(t=>t.type==='expense').map(t=>t.amount)),
        count: txs.length
      });
    }
    return out;
  }

  function coefficientOfVariation(values) {
    const usable = values.filter(v => v > 0);
    if (usable.length < 2) return 1;
    const mean = sum(usable)/usable.length;
    const variance = sum(usable.map(v => (v-mean)**2))/usable.length;
    return mean ? Math.sqrt(variance)/mean : 1;
  }

  function goalProgress() {
    const goals = state().goals;
    if (!goals.length) return 0;
    return sum(goals.map(g => clamp(num(g.current)/Math.max(1,num(g.target))*100,0,100)))/goals.length;
  }

  function computeWealthScore(m = metrics()) {
    const series = monthlySeries(6);
    const stability = clamp(100 - coefficientOfVariation(series.map(x=>x.income))*100, 0, 100);
    const savings = clamp((m.savingsRate + 10) / 50 * 100, 0, 100);
    const discipline = clamp(state().transactions.length * 1.6 + state().budgets.length * 7 + state().recurring.length * 5, 0, 100);
    const goals = goalProgress();
    const liquidity = m.assetsTotal > 0 ? clamp(Math.max(0,m.liquid)/m.assetsTotal*250,0,100) : 0;
    const factors = [
      {id:'flow',name:'Денежный поток',score:m.cashflowScore,weight:1,tip:'Удерживайте доходы выше расходов.'},
      {id:'reserve',name:'Резерв',score:m.reserveScore,weight:1,tip:'Цель — 3–6 месяцев расходов.'},
      {id:'debt',name:'Долговая устойчивость',score:m.debtScore,weight:1,tip:'Снижайте дорогие обязательства.'},
      {id:'budget',name:'Бюджетная дисциплина',score:m.budgetCompliance,weight:1,tip:'Создайте лимиты ключевых категорий.'},
      {id:'diversity',name:'Диверсификация',score:m.diversityScore,weight:1,tip:'Разделяйте ликвидность, активы и инвестиции.'},
      {id:'saving',name:'Норма сбережений',score:savings,weight:1,tip:'Стремитесь сохранять 15–30% дохода.'},
      {id:'stability',name:'Стабильность дохода',score:stability,weight:1,tip:'Создавайте повторяемые источники дохода.'},
      {id:'discipline',name:'Качество учёта',score:discipline,weight:1,tip:'Регулярно фиксируйте операции и события.'},
      {id:'goals',name:'Прогресс целей',score:goals,weight:1,tip:'Пополняйте цели автоматически.'},
      {id:'liquidity',name:'Ликвидность капитала',score:liquidity,weight:1,tip:'Не держите весь капитал в неликвидных активах.'}
    ];
    const total = Math.round(sum(factors.map(f=>clamp(f.score,0,100))));
    const rank = total >= 900 ? 'АРХИТЕКТОР КАПИТАЛА' : total >= 780 ? 'МАГНАТ' : total >= 650 ? 'ИНВЕСТОР' : total >= 500 ? 'СТРАТЕГ' : total >= 350 ? 'УПРАВЛЯЮЩИЙ' : total >= 180 ? 'СТРОИТЕЛЬ' : 'СТАРТ';
    const weakest = [...factors].sort((a,b)=>a.score-b.score)[0];
    return {total,rank,factors,weakest};
  }

  function normalizeMerchant(tx) {
    return String(tx.merchant || tx.description || '')
      .toLowerCase().replace(/\d+/g,'').replace(/[^a-zа-яё ]/gi,' ').replace(/\s+/g,' ').trim().slice(0,40) || 'неизвестно';
  }

  function detectLeaks() {
    const s = state();
    const expenses = s.transactions.filter(t=>t.type==='expense').map(t=>({...t,merchantKey:normalizeMerchant(t),dt:dateFrom(t.date)}));
    const leaks = [];
    const duplicateKeys = new Set();
    const sorted = [...expenses].sort((a,b)=>a.dt-b.dt);
    for (let i=0;i<sorted.length;i++) {
      for (let j=i+1;j<sorted.length;j++) {
        const days=Math.abs(sorted[j].dt-sorted[i].dt)/86400000;
        if(days>2) break;
        if(sorted[i].merchantKey===sorted[j].merchantKey && Math.abs(num(sorted[i].amount)-num(sorted[j].amount))<1) {
          const key=`${sorted[i].merchantKey}-${sorted[i].amount}-${sorted[i].date}`;
          if(!duplicateKeys.has(key)) {
            duplicateKeys.add(key);
            leaks.push({id:`dup-${key}`,type:'duplicate',severity:'high',icon:'⧉',title:'Возможное двойное списание',detail:`${sorted[i].merchant || sorted[i].description}: два платежа по ${money(sorted[i].amount)} в течение 48 часов.`,saving:num(sorted[i].amount),confidence:92,transactions:[sorted[i].id,sorted[j].id]});
          }
        }
      }
    }

    const groups = new Map();
    for(const tx of expenses) {
      if(!groups.has(tx.merchantKey)) groups.set(tx.merchantKey,[]);
      groups.get(tx.merchantKey).push(tx);
    }
    for(const [merchant,txs] of groups) {
      const months = new Set(txs.map(t=>String(t.date).slice(0,7)));
      const avg = sum(txs.map(t=>t.amount))/Math.max(1,txs.length);
      const deviation = avg ? Math.max(...txs.map(t=>Math.abs(num(t.amount)-avg)/avg)) : 1;
      const intervals=[];
      const dates=[...txs].sort((a,b)=>a.dt-b.dt).map(t=>t.dt);
      for(let i=1;i<dates.length;i++) intervals.push((dates[i]-dates[i-1])/86400000);
      const recurringInterval = intervals.some(v=>v>=20&&v<=40);
      if(txs.length>=2 && months.size>=2 && deviation<.22 && recurringInterval) {
        leaks.push({id:`sub-${merchant}`,type:'subscription',severity:'medium',icon:'∞',title:'Повторяющийся платёж',detail:`${txs[0].merchant || txs[0].description}: около ${money(avg)} в месяц. Проверьте, используется ли сервис.`,saving:avg,confidence:Math.min(95,65+txs.length*8),transactions:txs.map(t=>t.id)});
      }
      if(txs.length>=3) {
        const ordered=[...txs].sort((a,b)=>a.dt-b.dt);
        const split=Math.max(1,Math.floor(ordered.length/2));
        const oldAvg=sum(ordered.slice(0,split).map(t=>t.amount))/split;
        const newAvg=sum(ordered.slice(split).map(t=>t.amount))/Math.max(1,ordered.length-split);
        if(oldAvg>0 && newAvg>oldAvg*1.15 && newAvg-oldAvg>100) {
          leaks.push({id:`creep-${merchant}`,type:'price',severity:'medium',icon:'↗',title:'Рост стоимости',detail:`${txs[0].merchant || txs[0].description}: средний платёж вырос примерно на ${Math.round((newAvg/oldAvg-1)*100)}%.`,saving:Math.max(0,newAvg-oldAvg),confidence:78,transactions:txs.map(t=>t.id)});
        }
      }
    }

    const m=metrics();
    const threshold=Math.max(1500,Math.min(7000,m.avgExpense*.04||3000));
    const micro=expenses.filter(t=>num(t.amount)<=threshold);
    if(micro.length>=5) {
      const total=sum(micro.map(t=>t.amount));
      leaks.push({id:'micro',type:'micro',severity:'low',icon:'·',title:'Накопленные микротраты',detail:`${micro.length} небольших покупок до ${money(threshold)} составили ${money(total)}.`,saving:total*.2,confidence:70,transactions:micro.map(t=>t.id)});
    }
    const fees=expenses.filter(t=>['taxes','fees'].includes(t.category));
    if(fees.length>=2) {
      const total=sum(fees.map(t=>t.amount));
      leaks.push({id:'fees',type:'fees',severity:'medium',icon:'%',title:'Комиссии и сервисные платежи',detail:`Зафиксировано ${fees.length} комиссий на ${money(total)}. Сравните тарифы банков и сервисов.`,saving:total*.3,confidence:74,transactions:fees.map(t=>t.id)});
    }

    const dismissed = new Set(state().intelligence.dismissedLeaks||[]);
    const visible=leaks.filter(l=>!dismissed.has(l.id)).sort((a,b)=>b.saving-a.saving);
    return {items:visible,totalSaving:sum(visible.map(l=>l.saving)),all:leaks};
  }

  function calendarEvents(days = 50) {
    const s=state();
    const today=new Date();today.setHours(12,0,0,0);
    const end=addDays(today,days);
    const events=[];
    const add=(event)=>{const d=dateFrom(event.date);if(d>=addDays(today,-1)&&d<=end)events.push({...event,dateObj:d})};
    for(const r of s.recurring.filter(r=>r.active!==false)) {
      for(let offset=0;offset<3;offset++) {
        const base=new Date(today.getFullYear(),today.getMonth()+offset,1,12);
        const last=new Date(base.getFullYear(),base.getMonth()+1,0).getDate();
        const day=clamp(num(r.day)||1,1,last);
        add({id:`rec-${r.id}-${monthKey(base)}`,source:'recurring',sourceId:r.id,name:r.name,type:r.type,amount:num(r.amount),date:localDate(new Date(base.getFullYear(),base.getMonth(),day,12)),category:r.category,scope:r.scope||'shared',memberId:r.memberId||''});
      }
    }
    for(const d of s.debts.filter(d=>num(d.balance)>0)) {
      for(let offset=0;offset<3;offset++) {
        const base=new Date(today.getFullYear(),today.getMonth()+offset,1,12);
        const last=new Date(base.getFullYear(),base.getMonth()+1,0).getDate();
        const day=clamp(num(d.dueDay)||10,1,last);
        add({id:`debt-${d.id}-${monthKey(base)}`,source:'debt',sourceId:d.id,name:`Платёж: ${d.name}`,type:'expense',amount:num(d.minPayment),date:localDate(new Date(base.getFullYear(),base.getMonth(),day,12)),category:'debt_payment',scope:'shared'});
      }
    }
    for(const g of s.goals.filter(g=>g.deadline)) {
      add({id:`goal-${g.id}`,source:'goal',sourceId:g.id,name:`Срок цели: ${g.name}`,type:'goal',amount:Math.max(0,num(g.target)-num(g.current)),date:g.deadline,category:'goal'});
    }
    return events.sort((a,b)=>a.dateObj-b.dateObj);
  }

  function calendarProjection() {
    const m=metrics();
    const events=calendarEvents(60).filter(e=>e.type==='income'||e.type==='expense');
    let balance=num(m.liquid);
    const points=[];
    const today=new Date();today.setHours(12,0,0,0);
    let firstGap=null;
    for(let i=0;i<=60;i++) {
      const d=addDays(today,i), key=localDate(d);
      const dayEvents=events.filter(e=>e.date===key);
      balance += sum(dayEvents.filter(e=>e.type==='income').map(e=>e.amount));
      balance -= sum(dayEvents.filter(e=>e.type==='expense').map(e=>e.amount));
      if(balance<0&&!firstGap) firstGap={date:key,balance};
      points.push({date:key,balance,events:dayEvents});
    }
    return {events,points,firstGap,minBalance:Math.min(...points.map(p=>p.balance)),endBalance:points.at(-1).balance};
  }

  function aiActions(m=metrics()) {
    const score=computeWealthScore(m);
    const leaks=detectLeaks();
    const calendar=calendarProjection();
    const actions=[];
    const add=(a)=>actions.push({priority:'medium',impact:0,...a});
    if(m.cashflow<0) add({id:'stabilize',priority:'critical',title:'Остановить отрицательный поток',detail:`Расходы выше доходов на ${money(Math.abs(m.cashflow))}. До новых инвестиций сократите крупнейшие переменные категории.`,impact:Math.abs(m.cashflow),route:'transactions'});
    const topExpense=(()=>{const by={};for(const t of state().transactions.filter(t=>t.type==='expense'&&String(t.date).startsWith(api().monthKey())))by[t.category]=(by[t.category]||0)+num(t.amount);return Object.entries(by).sort((a,b)=>b[1]-a[1])[0]})();
    if(topExpense) add({id:'top-category',priority:m.cashflow<0?'high':'medium',title:`Оптимизировать: ${category(topExpense[0])}`,detail:`Крупнейшая категория месяца — ${money(topExpense[1])}. Цель: снизить её минимум на 10%.`,impact:topExpense[1]*.1,route:'plan'});
    const expensiveDebt=[...state().debts].filter(d=>num(d.balance)>0).sort((a,b)=>num(b.apr)-num(a.apr))[0];
    if(expensiveDebt&&num(expensiveDebt.apr)>=15) add({id:'debt-target',priority:num(expensiveDebt.apr)>=35?'critical':'high',title:`Атаковать долг «${expensiveDebt.name}»`,detail:`Ставка ${num(expensiveDebt.apr).toFixed(1)}%. Направьте на него ${money(Math.max(num(expensiveDebt.minPayment),Math.max(0,m.cashflow)*.5))} в этом месяце.`,impact:num(expensiveDebt.balance)*num(expensiveDebt.apr)/1200,route:'capital'});
    if(m.reserveMonths<3) add({id:'reserve',priority:m.reserveMonths<1?'high':'medium',title:'Усилить резерв',detail:`Сейчас запас покрывает ${m.reserveMonths.toFixed(1)} мес. расходов. Ближайшая цель — ${money(Math.max(0,m.avgExpense*3-Math.max(0,m.liquid)))}.`,impact:Math.max(0,m.avgExpense*3-Math.max(0,m.liquid)),route:'plan'});
    if(leaks.totalSaving>0) add({id:'leaks',priority:leaks.totalSaving>m.avgExpense*.1?'high':'medium',title:'Проверить финансовые утечки',detail:`Найден потенциальный резерв до ${money(leaks.totalSaving)}. Каждая находка помечена уровнем уверенности.`,impact:leaks.totalSaving,route:'command',commandTab:'leaks'});
    if(calendar.firstGap) add({id:'gap',priority:'critical',title:'Предотвратить кассовый разрыв',detail:`По плановым событиям баланс может стать отрицательным ${dateFrom(calendar.firstGap.date).toLocaleDateString('ru-RU')}. Не хватает около ${money(Math.abs(calendar.firstGap.balance))}.`,impact:Math.abs(calendar.firstGap.balance),route:'command',commandTab:'calendar'});
    if(m.cashflow>0&&m.reserveMonths>=3&&(!expensiveDebt||num(expensiveDebt.apr)<15)) add({id:'invest',priority:'medium',title:'Автоматизировать рост капитала',detail:`Свободный поток ${money(m.cashflow)} можно распределить между инвестициями и целями.`,impact:m.cashflow,route:'capital'});
    if(state().household.members.length===0) add({id:'family',priority:'low',title:'Настроить семейный контур',detail:'Добавьте участников семьи, чтобы видеть общий и личный бюджет без смешивания расходов.',impact:0,route:'command',commandTab:'family'});
    if(state().recurring.length===0) add({id:'calendar-setup',priority:'low',title:'Заполнить денежный календарь',detail:'Добавьте зарплату, аренду, подписки и обязательные платежи для раннего предупреждения о дефиците.',impact:0,route:'command',commandTab:'calendar'});
    if(actions.length<3) add({id:'data',priority:'low',title:'Усилить качество данных',detail:'Импортируйте выписку и назначьте категории: точность рекомендаций и Wealth Score вырастет.',impact:0,route:'banks'});
    const order={critical:0,high:1,medium:2,low:3};
    return actions.sort((a,b)=>order[a.priority]-order[b.priority]||b.impact-a.impact).slice(0,8);
  }

  function allocationProtocol(m=metrics()) {
    const cash=Math.max(0,m.cashflow);
    if(cash<=0) return {mode:'stabilize',items:[{name:'Закрытие дефицита',share:100,amount:Math.abs(m.cashflow)}]};
    const hasExpensiveDebt=state().debts.some(d=>num(d.balance)>0&&num(d.apr)>=15);
    const reserveNeed=m.reserveMonths<3;
    let debt=hasExpensiveDebt?50:10;
    let reserve=reserveNeed?35:15;
    let invest=100-debt-reserve;
    if(!hasExpensiveDebt&&m.reserveMonths>=6){debt=0;reserve=10;invest=70;}
    const goals=100-debt-reserve-invest;
    const items=[['Дорогие долги',debt],['Резерв',reserve],['Инвестиции',invest],['Цели/качество жизни',goals]].filter(x=>x[1]>0).map(([name,share])=>({name,share,amount:cash*share/100}));
    return {mode:'growth',items};
  }

  function renderWealthScore() {
    const w=computeWealthScore();
    qs('#wealthScoreV2').textContent=w.total;
    qs('#wealthRankV2').textContent=w.rank;
    qs('#wealthScoreAdvice').textContent=`Главная точка роста: ${w.weakest.name.toLowerCase()} — ${Math.round(w.weakest.score)}/100.`;
    qs('#wealthOrbit').style.background=`conic-gradient(var(--green) ${w.total/1000*360}deg,rgba(255,255,255,.07) 0)`;
    qs('#wealthFactorsV2').innerHTML=w.factors.slice(0,5).map(f=>`<div title="${esc(f.tip)}"><span>${esc(f.name)}</span><b>${Math.round(f.score)}</b><i><em style="width:${clamp(f.score,0,100)}%"></em></i></div>`).join('');
    qs('#wealthScoreLabel').textContent=`${w.total} / 1000 · ${w.rank}`;
    qs('#wealthScoreDiagnostic').innerHTML=w.factors.map(f=>`<article class="score-factor ${f.score<40?'weak':f.score>=75?'strong':''}"><header><span>${esc(f.name)}</span><b>${Math.round(f.score)}/100</b></header><div><i style="width:${clamp(f.score,0,100)}%"></i></div><p>${esc(f.tip)}</p></article>`).join('');
  }

  function renderAiDirector() {
    const m=metrics();
    const actions=aiActions(m);
    const accepted=new Set(state().intelligence.acceptedActions||[]);
    qs('#aiAlertBadge').textContent=actions.filter(a=>['critical','high'].includes(a.priority)&&!accepted.has(a.id)).length;
    qs('#aiAlertBadge').style.display=actions.length?'inline-flex':'none';
    qs('#aiPlanDate').textContent=new Date().toLocaleDateString('ru-RU',{day:'numeric',month:'long'});
    const top=actions[0];
    qs('#aiDailyBriefHome').innerHTML=top?`<div class="ai-brief-priority ${top.priority}">${top.priority==='critical'?'КРИТИЧНО':top.priority==='high'?'ВЫСОКИЙ ПРИОРИТЕТ':'ГЛАВНЫЙ ШАГ'}</div><h3>${esc(top.title)}</h3><p>${esc(top.detail)}</p><div class="ai-brief-impact"><span>Потенциальный эффект</span><b>${top.impact?money(top.impact):'Рост управляемости'}</b></div>`:'<div class="empty"><b>План чист</b><span>Критических действий сегодня нет.</span></div>';
    qs('#aiDirectorPlan').innerHTML=actions.map((a,i)=>`<article class="ai-action ${a.priority} ${accepted.has(a.id)?'done':''}"><div class="ai-action-index">${accepted.has(a.id)?'✓':String(i+1).padStart(2,'0')}</div><div><span>${a.priority==='critical'?'КРИТИЧНО':a.priority==='high'?'ВАЖНО':a.priority==='low'?'НАСТРОЙКА':'РОСТ'}</span><h3>${esc(a.title)}</h3><p>${esc(a.detail)}</p>${a.impact?`<small>Расчётный эффект: ${money(a.impact)}</small>`:''}</div><div class="ai-action-buttons"><button data-ai-open="${esc(a.route)}" data-ai-tab="${esc(a.commandTab||'')}">Открыть</button><button data-ai-done="${esc(a.id)}">${accepted.has(a.id)?'Вернуть':'Готово'}</button></div></article>`).join('');
    const protocol=allocationProtocol(m);
    qs('#allocationProtocol').innerHTML=`<div class="allocation-protocol-title"><strong>${protocol.mode==='growth'?money(Math.max(0,m.cashflow)):'РЕЖИМ СТАБИЛИЗАЦИИ'}</strong><span>${protocol.mode==='growth'?'свободный поток месяца':'сначала восстановите положительный поток'}</span></div>`+protocol.items.map(i=>`<div class="protocol-row"><div><span>${esc(i.name)}</span><b>${money(i.amount)}</b></div><div><i style="width:${i.share}%"></i></div><em>${i.share}%</em></div>`).join('');
    const w=computeWealthScore(m), leaks=detectLeaks(), cal=calendarProjection();
    qs('#commandKpis').innerHTML=[['Wealth Score',`${w.total}/1000`,w.rank],['Свободный поток',money(m.cashflow),m.cashflow>=0?'Положительный':'Дефицит'],['Потенциал экономии',money(leaks.totalSaving),`${leaks.items.length} сигналов`],['Календарный минимум',money(cal.minBalance),cal.firstGap?'Есть риск разрыва':'Разрыв не найден']].map(([a,b,c])=>`<article><span>${esc(a)}</span><strong>${esc(b)}</strong><small>${esc(c)}</small></article>`).join('');
  }

  function renderCalendar() {
    const projection=calendarProjection();
    const today=new Date();
    const year=today.getFullYear(),month=today.getMonth();
    const first=new Date(year,month,1,12), startDay=(first.getDay()+6)%7;
    const last=new Date(year,month+1,0,12).getDate();
    const prevLast=new Date(year,month,0,12).getDate();
    const eventByDate={};
    for(const e of projection.events){(eventByDate[e.date]||=[]).push(e)}
    const days=[];
    for(let i=0;i<42;i++){
      let d,muted=false;
      if(i<startDay){d=new Date(year,month-1,prevLast-startDay+i+1,12);muted=true}
      else if(i>=startDay+last){d=new Date(year,month+1,i-startDay-last+1,12);muted=true}
      else d=new Date(year,month,i-startDay+1,12);
      const key=localDate(d), events=eventByDate[key]||[];
      const point=projection.points.find(p=>p.date===key);
      days.push(`<div class="calendar-day ${muted?'muted':''} ${key===localDate(today)?'today':''} ${point&&point.balance<0?'danger':''}"><span>${d.getDate()}</span><div>${events.slice(0,3).map(e=>`<i class="${e.type}" title="${esc(e.name)}">${e.type==='income'?'+':e.type==='expense'?'−':'◎'}</i>`).join('')}</div>${events.length?`<small>${money(sum(events.filter(e=>e.type==='income').map(e=>e.amount))-sum(events.filter(e=>e.type==='expense').map(e=>e.amount)))}</small>`:''}</div>`);
    }
    qs('#moneyCalendar').innerHTML=`<header><button id="calendarPrev" disabled>‹</button><div><b>${today.toLocaleDateString('ru-RU',{month:'long',year:'numeric'}).toUpperCase()}</b><span>Прогноз по активным событиям</span></div><button id="calendarNext" disabled>›</button></header><div class="weekday-row">${['ПН','ВТ','СР','ЧТ','ПТ','СБ','ВС'].map(x=>`<b>${x}</b>`).join('')}</div><div class="calendar-grid">${days.join('')}</div>`;
    qs('#calendarTimeline').innerHTML=projection.events.length?projection.events.slice(0,18).map(e=>`<article class="timeline-event ${e.type}"><time><b>${e.dateObj.getDate()}</b><span>${e.dateObj.toLocaleDateString('ru-RU',{month:'short'}).replace('.','')}</span></time><div><b>${esc(e.name)}</b><small>${e.source==='recurring'?'Регулярное событие':e.source==='debt'?'Обязательный платёж':'Финансовая цель'}</small></div><strong>${e.type==='income'?'+':e.type==='expense'?'−':''}${money(e.amount)}</strong>${e.source==='recurring'?`<button data-edit-recurring="${e.sourceId}">✎</button>`:''}</article>`).join(''):'<div class="empty"><b>Событий нет</b><span>Добавьте регулярные доходы и расходы.</span></div>';
    const alerts=[];
    if(projection.firstGap) alerts.push(`<article class="calendar-alert danger"><i>!</i><div><b>Риск кассового разрыва</b><span>${dateFrom(projection.firstGap.date).toLocaleDateString('ru-RU',{day:'numeric',month:'long'})}: прогноз ${money(projection.firstGap.balance)}.</span></div><strong>${money(Math.abs(projection.firstGap.balance))}</strong></article>`);
    else alerts.push(`<article class="calendar-alert safe"><i>✓</i><div><b>Плановый горизонт устойчив</b><span>На 60 дней отрицательный баланс по введённым событиям не обнаружен.</span></div><strong>${money(projection.minBalance)}</strong></article>`);
    alerts.push(`<article class="calendar-alert neutral"><i>→</i><div><b>Баланс через 60 дней</b><span>Учитываются только внесённые регулярные события и минимальные платежи.</span></div><strong>${money(projection.endBalance)}</strong></article>`);
    qs('#calendarAlerts').innerHTML=alerts.join('');
  }

  function simulateTwin(input) {
    const m=metrics();
    const months=input.years*12;
    const start=num(m.netWorth);
    const baseIncome=Math.max(0,num(m.avgIncome||m.income));
    const baseExpense=Math.max(0,num(m.avgExpense||m.expense));
    const base=[];const target=[];const stress=[];
    let b=start,t=start,z=start;
    let ti=baseIncome,te=baseExpense*(1-input.expenseCut/100),zi=baseIncome,ze=baseExpense;
    const monthlyGrowth=(1+input.incomeGrowth/100)**(1/12)-1;
    const inflation=(1+input.inflation/100)**(1/12)-1;
    const r=(1+input.returnRate/100)**(1/12)-1;
    const stressR=(1+Math.max(-.95,(input.returnRate-10)/100))**(1/12)-1;
    for(let i=0;i<=months;i++) {
      if(i%12===0){base.push(b);target.push(t);stress.push(z)}
      if(i===months)break;
      b += Math.max(0,b)*((1.03)**(1/12)-1) + (baseIncome-baseExpense);
      t += Math.max(0,t)*r + (ti-te) + num(input.monthlyContribution);
      z += Math.max(0,z)*stressR + (zi-ze) + num(input.monthlyContribution)*.5;
      ti*=1+monthlyGrowth;te*=1+inflation;
      zi*=1+Math.min(monthlyGrowth,0);ze*=1+inflation*1.25;
    }
    return {base,target,stress,start,finalBase:base.at(-1),finalTarget:target.at(-1),finalStress:stress.at(-1)};
  }

  function svgSeries(series,width=900,height=260,pad=24) {
    const all=series.flatMap(s=>s.values);const min=Math.min(...all,0),max=Math.max(...all,1),range=max-min||1;
    const path=values=>values.map((v,i)=>`${i?'L':'M'} ${(pad+i/(Math.max(1,values.length-1))*(width-pad*2)).toFixed(1)} ${(pad+(max-v)/range*(height-pad*2)).toFixed(1)}`).join(' ');
    return `<svg viewBox="0 0 ${width} ${height}" preserveAspectRatio="none"><g class="twin-grid-lines">${[0,.25,.5,.75,1].map(v=>`<line x1="${pad}" x2="${width-pad}" y1="${pad+v*(height-pad*2)}" y2="${pad+v*(height-pad*2)}"/>`).join('')}</g>${series.map(s=>`<path class="${s.className}" d="${path(s.values)}" fill="none"/>`).join('')}</svg>`;
  }

  function readTwinInputs() {
    return {years:num(qs('#twinYears').value),incomeGrowth:num(qs('#twinIncomeGrowth').value),expenseCut:num(qs('#twinExpenseCut').value),returnRate:num(qs('#twinReturnRate').value),inflation:num(qs('#twinInflation').value),monthlyContribution:num(qs('#twinContribution').value)};
  }

  function renderTwin(syncControls=false) {
    const s=state(), v=s.scenario;
    if(syncControls){
      qs('#twinYears').value=v.years;qs('#twinIncomeGrowth').value=v.incomeGrowth;qs('#twinExpenseCut').value=v.expenseCut;qs('#twinReturnRate').value=v.returnRate;qs('#twinInflation').value=v.inflation;qs('#twinContribution').value=v.monthlyContribution;
    }
    const input=readTwinInputs();
    qs('#twinYearsOut').textContent=`${input.years} лет`;
    qs('#twinIncomeGrowthOut').textContent=`${input.incomeGrowth>=0?'+':''}${input.incomeGrowth}%`;
    qs('#twinExpenseCutOut').textContent=`−${input.expenseCut}%`;
    qs('#twinReturnRateOut').textContent=`${input.returnRate}%`;
    qs('#twinInflationOut').textContent=`${input.inflation}%`;
    const result=simulateTwin(input);
    qs('#twinDeltaLabel').textContent=`Эффект сценария: ${money(result.finalTarget-result.finalBase)}`;
    qs('#twinChart').innerHTML=svgSeries([{values:result.base,className:'base'},{values:result.target,className:'target'},{values:result.stress,className:'stress'}])+`<div class="twin-legend"><span class="base">Базовый</span><span class="target">Целевой</span><span class="stress">Стресс</span></div>`;
    const multiple=Math.abs(result.start)>1?result.finalTarget/Math.abs(result.start):0;
    qs('#twinKpis').innerHTML=[['Целевой капитал',money(result.finalTarget)],['Базовый капитал',money(result.finalBase)],['Стресс-сценарий',money(result.finalStress)],['Мультипликатор',`${multiple.toFixed(2)}×`]].map(([a,b])=>`<article><span>${a}</span><b>${b}</b></article>`).join('');
    qs('#twinTable').innerHTML=`<div class="twin-table-head"><span>ГОД</span><span>БАЗОВЫЙ</span><span>ЦЕЛЕВОЙ</span><span>СТРЕСС</span><span>ЭФФЕКТ</span></div>`+result.base.map((b,i)=>`<div class="twin-table-row"><b>${i===0?'Сейчас':`Год ${i}`}</b><span>${money(b)}</span><span>${money(result.target[i])}</span><span>${money(result.stress[i])}</span><strong>${money(result.target[i]-b)}</strong></div>`).join('');
  }

  function renderLeaks() {
    lastLeakResult=detectLeaks();
    qs('#leakSummary').innerHTML=[['Потенциал экономии',money(lastLeakResult.totalSaving)],['Сигналы',String(lastLeakResult.items.length)],['Высокий приоритет',String(lastLeakResult.items.filter(i=>i.severity==='high').length)]].map(([a,b])=>`<article><span>${a}</span><strong>${b}</strong></article>`).join('');
    qs('#leakGrid').innerHTML=lastLeakResult.items.length?lastLeakResult.items.map(l=>`<article class="leak-card ${l.severity}"><header><i>${l.icon}</i><span>${l.severity==='high'?'ВЫСОКИЙ РИСК':l.severity==='medium'?'ПРОВЕРИТЬ':'НАБЛЮДЕНИЕ'}</span><em>${l.confidence}% уверенность</em></header><h3>${esc(l.title)}</h3><p>${esc(l.detail)}</p><footer><div><span>Потенциал</span><b>${money(l.saving)}</b></div><button data-leak-review="${esc(l.id)}">Операции</button><button data-leak-dismiss="${esc(l.id)}">Скрыть</button></footer></article>`).join(''):'<div class="empty wide-empty"><b>Явных утечек не найдено</b><span>Алгоритм продолжит анализировать повторения, интервалы и изменение средних сумм.</span></div>';
  }

  function memberName(id) { return state().household.members.find(m=>m.id===id)?.name || 'Не назначено'; }

  function renderFamily() {
    const s=state(), members=s.household.members;
    const shared=s.transactions.filter(t=>t.scope!=='personal'&&t.type!=='transfer');
    const personal=s.transactions.filter(t=>t.scope==='personal'&&t.type!=='transfer');
    const totalIncome=sum(shared.filter(t=>t.type==='income').map(t=>t.amount));
    const totalExpense=sum(shared.filter(t=>t.type==='expense').map(t=>t.amount));
    const assignedExpense=sum(shared.filter(t=>t.type==='expense'&&t.memberId).map(t=>t.amount));
    const unassigned=sum(shared.filter(t=>t.type==='expense'&&!t.memberId).map(t=>t.amount));
    qs('#familyKpis').innerHTML=[['Общий доход',money(totalIncome)],['Общие расходы',money(totalExpense)],['Личные операции',String(personal.length)],['Не распределено',money(unassigned)]].map(([a,b])=>`<article><span>${a}</span><strong>${b}</strong></article>`).join('');
    qs('#familyMembers').innerHTML=members.length?members.map(m=>{const income=sum(s.transactions.filter(t=>t.memberId===m.id&&t.type==='income').map(t=>t.amount));const expense=sum(s.transactions.filter(t=>t.memberId===m.id&&t.type==='expense').map(t=>t.amount));return `<article class="family-member ${m.accent||'green'}"><i>${esc(m.name.slice(0,2).toUpperCase())}</i><div><b>${esc(m.name)}</b><small>${m.role==='owner'?'Владелец':m.role==='partner'?'Партнёр':m.role==='child'?'Ребёнок':'Член семьи'} · цель ${num(m.share)}%</small><span>Доход ${money(income)} · расходы ${money(expense)}</span></div><button data-edit-member="${m.id}">✎</button><button data-delete-member="${m.id}">×</button></article>`}).join(''):'<div class="empty"><b>Участников нет</b><span>Добавьте членов семьи и назначайте им операции.</span></div>';
    const totalShares=sum(members.map(m=>m.share))||100;
    const rows=members.map(m=>{const actual=sum(shared.filter(t=>t.type==='expense'&&t.memberId===m.id).map(t=>t.amount));const targetShare=num(m.share)/totalShares;const target=assignedExpense*targetShare;const delta=actual-target;return {m,actual,target,delta,actualShare:assignedExpense?actual/assignedExpense*100:0,targetPct:targetShare*100}});
    const fairness=rows.length?Math.max(0,100-sum(rows.map(r=>Math.abs(r.actualShare-r.targetPct)))/2):0;
    qs('#familyFairnessLabel').textContent=members.length?`${fairness.toFixed(0)} / 100`:'Нет данных';
    qs('#familyFairness').innerHTML=rows.length?rows.map(r=>`<article class="fairness-row"><header><b>${esc(r.m.name)}</b><span>факт ${r.actualShare.toFixed(0)}% · цель ${r.targetPct.toFixed(0)}%</span></header><div><i style="width:${clamp(r.actualShare,0,100)}%"></i><em style="left:${clamp(r.targetPct,0,100)}%"></em></div><p class="${r.delta>0?'over':'under'}">${r.delta>0?'Выше целевой доли на ':'Ниже целевой доли на '}${money(Math.abs(r.delta))}</p></article>`).join(''):'<div class="empty"><b>Настройте участников</b><span>После назначения общих расходов появится баланс вклада.</span></div>';
    qs('#familyTransactions').innerHTML=s.transactions.filter(t=>t.memberId||t.scope==='personal').slice().sort((a,b)=>String(b.date).localeCompare(String(a.date))).slice(0,15).map(t=>`<div class="family-tx"><span>${t.scope==='personal'?'ЛИЧНОЕ':'ОБЩЕЕ'}</span><div><b>${esc(t.description)}</b><small>${esc(memberName(t.memberId))} · ${esc(category(t.category))}</small></div><strong class="${t.type}">${t.type==='income'?'+':'−'}${money(t.amount)}</strong></div>`).join('')||'<div class="empty"><b>Назначений пока нет</b><span>Откройте операцию и выберите участника и контур.</span></div>';
  }

  const questTemplates = [
    {code:'clients',icon:'◎',title:'5 тёплых контактов',text:'Напишите пяти потенциальным клиентам с конкретным предложением.',target:5,unit:'контактов',estimatedIncome:50000,xp:180},
    {code:'offer',icon:'◇',title:'Упаковать одно предложение',text:'Создайте короткий оффер: проблема, результат, срок и цена.',target:1,unit:'оффер',estimatedIncome:30000,xp:160},
    {code:'price',icon:'↗',title:'Проверка цены +10%',text:'Предложите следующему новому клиенту цену на 10% выше.',target:1,unit:'предложение',estimatedIncome:20000,xp:200},
    {code:'article',icon:'▤',title:'Опубликовать экспертный материал',text:'Подготовьте статью, кейс или пост с измеримым результатом.',target:1,unit:'публикация',estimatedIncome:80000,xp:240},
    {code:'sell',icon:'▦',title:'Продать 3 неиспользуемые вещи',text:'Разместите объявления и направьте выручку в резерв.',target:3,unit:'вещи',estimatedIncome:25000,xp:150},
    {code:'referral',icon:'∞',title:'Запросить 3 рекомендации',text:'Попросите довольных клиентов познакомить вас с потенциальными заказчиками.',target:3,unit:'запроса',estimatedIncome:60000,xp:220},
    {code:'recurring',icon:'⌘',title:'Создать повторяемый доход',text:'Сформируйте подписку, сопровождение или ежемесячный пакет услуг.',target:1,unit:'продукт',estimatedIncome:100000,xp:300},
    {code:'followup',icon:'↶',title:'Вернуть старых клиентов',text:'Сделайте 5 follow-up сообщений по прошлым диалогам.',target:5,unit:'сообщений',estimatedIncome:40000,xp:180}
  ];

  function generateIncomeQuests(force=false) {
    const s=state();
    if(s.growthQuests.length&&!force)return;
    const completedCodes=new Set(s.growthQuests.filter(q=>q.status==='completed').map(q=>q.code));
    const selected=questTemplates.filter(q=>!completedCodes.has(q.code)).sort(()=>Math.random()-.5).slice(0,5);
    const completed=s.growthQuests.filter(q=>q.status==='completed').slice(-20);
    s.growthQuests=[...completed,...selected.map(t=>({id:uid('growth'),...t,progress:0,status:'active',createdAt:new Date().toISOString()}))];
  }

  function renderIncomeQuests() {
    generateIncomeQuests(false);
    const quests=state().growthQuests.filter(q=>q.status!=='skipped').slice(-8);
    qs('#incomeQuestList').innerHTML=quests.length?quests.map(q=>{const p=clamp(num(q.progress)/Math.max(1,num(q.target))*100,0,100);return `<article class="income-quest ${q.status}"><i>${q.status==='completed'?'✓':q.icon}</i><div><header><b>${esc(q.title)}</b><span>+${q.xp} XP</span></header><p>${esc(q.text)}</p><div class="income-quest-track"><i style="width:${p}%"></i></div><small>${num(q.progress)} / ${num(q.target)} ${esc(q.unit)} · потенциал ${money(q.estimatedIncome)}</small></div><div>${q.status==='completed'?'<strong>ВЫПОЛНЕНО</strong>':`<button data-quest-progress="${q.id}">+1</button><button data-quest-complete="${q.id}">Готово</button><button data-quest-skip="${q.id}">×</button>`}</div></article>`}).join(''):'<div class="empty"><b>Квестов нет</b><span>Сгенерируйте новый набор задач роста.</span></div>';
  }

  function renderDebtCampaign() {
    const s=state(), m=metrics();
    if(!s.debts.length){qs('#debtCampaign').innerHTML='<div class="empty"><b>Кампания завершена</b><span>Активных долгов нет. Капитал освобождён.</span></div>';return;}
    const original=sum(s.debts.map(d=>Math.max(num(d.originalBalance),num(d.balance))));
    const current=sum(s.debts.map(d=>num(d.balance)));
    const paid=Math.max(0,original-current),progress=original?paid/original*100:100;
    const target=[...s.debts].filter(d=>num(d.balance)>0).sort((a,b)=>num(b.apr)-num(a.apr)||num(a.balance)-num(b.balance))[0];
    const extra=Math.max(0,m.cashflow)*.5;
    const plan=api().simulateDebtPlan('avalanche',extra);
    const milestones=[10,25,50,75,100];
    qs('#debtCampaign').innerHTML=`<div class="campaign-head"><div><span>ОБЩИЙ ПРОГРЕСС</span><strong>${progress.toFixed(1)}%</strong></div><div><span>ПОГАШЕНО</span><strong>${money(paid)}</strong></div><div><span>ПРОГНОЗ СВОБОДЫ</span><strong>${plan?.months?`${plan.months} мес.`:'—'}</strong></div></div><div class="campaign-track"><i style="width:${clamp(progress,0,100)}%"></i>${milestones.map(v=>`<em class="${progress>=v?'done':''}" style="left:${v}%">${v}%</em>`).join('')}</div>${target?`<article class="campaign-target"><span>ТЕКУЩИЙ БОСС</span><h3>${esc(target.name)}</h3><div><b>${money(target.balance)}</b><em>${num(target.apr).toFixed(1)}% годовых</em></div><p>Рекомендуемая атака: ${money(Math.max(num(target.minPayment),extra))} в месяц.</p><button class="btn primary full" data-open="debtAttackModal">Нанести досрочный удар</button></article>`:''}`;
  }

  function renderCityV2() {
    const m=metrics(), w=computeWealthScore(m), s=state();
    const stage=w.total>=850?'МЕГАПОЛИС СВОБОДЫ':w.total>=650?'ИНВЕСТИЦИОННЫЙ ЦЕНТР':w.total>=450?'РАСТУЩИЙ ГОРОД':w.total>=250?'ФИНАНСОВЫЙ ПОСЁЛОК':'ТОЧКА ОСНОВАНИЯ';
    const districts=[
      {name:'Казначейство',icon:'▰',level:clamp(Math.ceil(m.reserveMonths),0,6),power:m.liquid,good:m.liquid>0},
      {name:'Бизнес-квартал',icon:'⌘',level:clamp(Math.ceil(m.avgIncome/Math.max(1,m.avgExpense)),0,6),power:m.avgIncome,good:m.avgIncome>0},
      {name:'Инвест-центр',icon:'△',level:clamp(s.investments.length+Math.ceil(m.investments/Math.max(1,m.avgExpense*3)),0,6),power:m.investments,good:m.investments>0},
      {name:'Активный район',icon:'◇',level:clamp(s.assets.length+1,0,6),power:m.fixedAssets,good:m.fixedAssets>0},
      {name:'Центр управления',icon:'◈',level:clamp(Math.ceil(w.total/170),1,6),power:w.total,good:true},
      {name:'Долговая зона',icon:'⚔',level:clamp(s.debts.length+Math.ceil(m.debtRatio/20),0,6),power:m.liabilities,good:m.liabilities===0,danger:m.liabilities>0}
    ];
    qs('#capitalCity').innerHTML=`<div class="city-v2"><header><span>${stage}</span><b>${w.total} энергии</b></header><div class="city-skyline">${districts.map((d,i)=>`<article class="city-district ${d.danger?'danger':''} ${d.good?'active':''}" style="--height:${70+d.level*24}px;--delay:${i*.08}s"><div class="tower"><i>${d.icon}</i>${Array.from({length:Math.max(1,d.level)},()=>'<em></em>').join('')}</div><b>${esc(d.name)}</b><small>${d.danger?money(d.power):d.power>1000?money(d.power):`${d.level}/6`}</small></article>`).join('')}</div><footer><span>Город меняется вместе с реальными финансами</span><strong>${s.transactions.length} операций · ${s.assets.length+s.investments.length} активов</strong></footer></div>`;
  }

  function populateV2Selects() {
    const s=state();
    const memberOptions='<option value="">Не назначен</option>'+s.household.members.map(m=>`<option value="${m.id}">${esc(m.name)}</option>`).join('');
    qsa('select[name="memberId"]').forEach(sel=>{const old=sel.value;sel.innerHTML=memberOptions;if([...sel.options].some(o=>o.value===old))sel.value=old});
    const accountOptions=s.accounts.map(a=>`<option value="${a.id}">${esc(a.name)}</option>`).join('');
    qsa('#recurringForm select[name="accountId"],#debtAttackForm select[name="accountId"]').forEach(sel=>{const old=sel.value;sel.innerHTML=accountOptions;if([...sel.options].some(o=>o.value===old))sel.value=old});
    const form=qs('#recurringForm');
    if(form){const old=form.elements.category.value;const type=form.elements.type.value||'expense';form.elements.category.innerHTML=api().categories.filter(c=>c.type===type).map(c=>`<option value="${c.id}">${c.icon} ${esc(c.name)}</option>`).join('');if([...form.elements.category.options].some(o=>o.value===old))form.elements.category.value=old;}
    const debtSelect=qs('#debtAttackForm select[name="debtId"]');
    if(debtSelect){const old=debtSelect.value;debtSelect.innerHTML=s.debts.filter(d=>num(d.balance)>0).map(d=>`<option value="${d.id}">${esc(d.name)} · ${money(d.balance)}</option>`).join('');if([...debtSelect.options].some(o=>o.value===old))debtSelect.value=old;}
  }

  function renderAllV2() {
    ensureState();
    populateV2Selects();
    renderWealthScore();
    renderAiDirector();
    renderCalendar();
    renderTwin(false);
    renderLeaks();
    renderFamily();
    renderIncomeQuests();
    renderDebtCampaign();
    renderCityV2();
  }

  function setCommandTab(tab) {
    activeCommandTab=tab||'director';
    qsa('[data-command-tab]').forEach(b=>b.classList.toggle('active',b.dataset.commandTab===activeCommandTab));
    qsa('[data-command-panel]').forEach(p=>p.classList.toggle('active',p.dataset.commandPanel===activeCommandTab));
    if(activeCommandTab==='twin')renderTwin(false);
  }

  function prepareRecurring(item=null) {
    const form=qs('#recurringForm');form.reset();
    const data=item||{id:'',name:'',type:'expense',amount:'',day:1,category:'groceries',accountId:state().accounts[0]?.id||'',memberId:'',scope:'shared',active:true};
    for(const [k,v] of Object.entries(data)){const f=form.elements[k];if(!f)continue;if(f.type==='checkbox')f.checked=v!==false;else f.value=v??''}
    populateV2Selects();
    if(data.category)form.elements.category.value=data.category;
  }

  function prepareMember(item=null) {
    const form=qs('#memberForm');form.reset();
    const data=item||{id:'',name:'',role:'partner',share:50,accent:'green'};
    for(const [k,v] of Object.entries(data)){if(form.elements[k])form.elements[k].value=v??''}
  }

  function prepareDebtAttack() {
    const form=qs('#debtAttackForm');form.reset();form.elements.date.value=localDate();form.elements.createTransaction.checked=true;populateV2Selects();updateDebtAttackPreview();
  }

  function updateDebtAttackPreview() {
    const form=qs('#debtAttackForm');const debt=state().debts.find(d=>d.id===form.elements.debtId.value);const amount=num(form.elements.amount.value);
    qs('#debtAttackPreview').textContent=debt?`После платежа останется ${money(Math.max(0,num(debt.balance)-amount))}. Процент экономии зависит от графика банка.`:'Добавьте долг для запуска кампании.';
  }

  function parseReceiptText(text) {
    const raw=String(text||'').replace(/\r/g,'');
    const lines=raw.split('\n').map(x=>x.trim()).filter(Boolean);
    const merchant=lines.find(l=>l.length>2&&!/^(кассир|чек|receipt|дата|время|итого|total|сумма|бин|инн)/i.test(l))||'Покупка по чеку';
    const dateMatch=raw.match(/(?:дата[:\s]*)?(\d{1,2}[.\/-]\d{1,2}[.\/-]\d{2,4})/i);
    let date=localDate();
    if(dateMatch){const p=dateMatch[1].split(/[.\/-]/).map(Number);let y=p[2];if(y<100)y+=2000;const d=new Date(y,p[1]-1,p[0],12);if(!Number.isNaN(d.getTime()))date=localDate(d)}
    const amountPattern=/(-?\d{1,3}(?:[\s.,]\d{3})*(?:[.,]\d{2})|-?\d{3,}(?:[.,]\d{2})?)/g;
    const parseAmount=x=>num(String(x).replace(/\s/g,'').replace(',','.'));
    let total=0;
    const priority=lines.filter(l=>/(итого|к оплате|total|сумма оплаты|оплачено)/i.test(l));
    for(const line of [...priority,...lines].reverse()){
      const matches=[...line.matchAll(amountPattern)].map(m=>parseAmount(m[1])).filter(v=>v>0&&v<1e9);
      if(matches.length){total=Math.max(...matches);if(priority.includes(line))break}
    }
    const categoryId=api().inferCategory(`${merchant} ${raw.slice(0,500)}`,'expense');
    const itemLines=lines.filter(l=>/\d/.test(l)&&!/(итого|total|дата|время|бин|инн|фиск|кассир)/i.test(l));
    return {merchant,description:`Покупка по чеку: ${merchant}`,date,total,category:categoryId,itemCount:itemLines.length,text:raw};
  }

  function showReceiptParse(parsed) {
    pendingReceipt=parsed;
    const result=qs('#receiptParseResult');
    if(!parsed.total){result.innerHTML='<div class="receipt-result error"><b>Сумма не найдена</b><span>Проверьте распознанный текст и добавьте строку «ИТОГО 12345».</span></div>';qs('#createReceiptTransaction').disabled=true;return}
    result.innerHTML=`<div class="receipt-result"><div><span>Магазин</span><b>${esc(parsed.merchant)}</b></div><div><span>Дата</span><b>${dateFrom(parsed.date).toLocaleDateString('ru-RU')}</b></div><div><span>Категория</span><b>${esc(category(parsed.category))}</b></div><div><span>Сумма</span><strong>${money(parsed.total)}</strong></div><small>Найдено строк товаров: ${parsed.itemCount}. Все поля можно изменить перед сохранением.</small></div>`;
    qs('#createReceiptTransaction').disabled=false;
  }

  function onReceiptOcr(text) {
    qs('#receiptOcrText').value=text||'';
    showReceiptParse(parseReceiptText(text));
    toast('Чек распознан локально');
  }

  function bindEvents() {
    document.addEventListener('sinergy:render',()=>renderAllV2());
    document.addEventListener('click',async event=>{
      const tab=event.target.closest('[data-command-tab]');if(tab){setCommandTab(tab.dataset.commandTab);return}
      const aiOpen=event.target.closest('[data-ai-open]');if(aiOpen){api().routeTo(aiOpen.dataset.aiOpen);if(aiOpen.dataset.aiTab)setTimeout(()=>setCommandTab(aiOpen.dataset.aiTab),0);return}
      const done=event.target.closest('[data-ai-done]');if(done){const arr=state().intelligence.acceptedActions||[];const id=done.dataset.aiDone;state().intelligence.acceptedActions=arr.includes(id)?arr.filter(x=>x!==id):[...arr,id];save();return}
      const leakDismiss=event.target.closest('[data-leak-dismiss]');if(leakDismiss){state().intelligence.dismissedLeaks=[...(state().intelligence.dismissedLeaks||[]),leakDismiss.dataset.leakDismiss];save();return}
      const leakReview=event.target.closest('[data-leak-review]');if(leakReview){api().routeTo('transactions');const leak=lastLeakResult?.items.find(x=>x.id===leakReview.dataset.leakReview);if(leak){const tx=state().transactions.find(t=>leak.transactions.includes(t.id));setTimeout(()=>{const input=qs('#transactionSearch');input.value=tx?.merchant||tx?.description||'';input.dispatchEvent(new Event('input',{bubbles:true}))},50)}return}
      const editRecurring=event.target.closest('[data-edit-recurring]');if(editRecurring){prepareRecurring(state().recurring.find(r=>r.id===editRecurring.dataset.editRecurring));qs('#recurringModal').showModal();return}
      const editMember=event.target.closest('[data-edit-member]');if(editMember){prepareMember(state().household.members.find(m=>m.id===editMember.dataset.editMember));qs('#memberModal').showModal();return}
      const deleteMember=event.target.closest('[data-delete-member]');if(deleteMember){const id=deleteMember.dataset.deleteMember;state().household.members=state().household.members.filter(m=>m.id!==id);state().transactions.forEach(t=>{if(t.memberId===id)t.memberId=''});save();toast('Участник удалён');return}
      const qp=event.target.closest('[data-quest-progress]');if(qp){const q=state().growthQuests.find(x=>x.id===qp.dataset.questProgress);if(q){q.progress=clamp(num(q.progress)+1,0,num(q.target));if(q.progress>=q.target)completeQuest(q)}save();return}
      const qc=event.target.closest('[data-quest-complete]');if(qc){const q=state().growthQuests.find(x=>x.id===qc.dataset.questComplete);if(q){q.progress=q.target;completeQuest(q)}save();return}
      const qskip=event.target.closest('[data-quest-skip]');if(qskip){const q=state().growthQuests.find(x=>x.id===qskip.dataset.questSkip);if(q)q.status='skipped';save();return}
      const open=event.target.closest('[data-open]');if(open){if(open.dataset.open==='recurringModal')prepareRecurring();if(open.dataset.open==='memberModal')prepareMember();if(open.dataset.open==='debtAttackModal')prepareDebtAttack();}
    });

    qs('#runAiReview').addEventListener('click',()=>{state().intelligence.lastReview=new Date().toISOString();state().intelligence.acceptedActions=[];save();toast('Полный локальный анализ обновлён')});
    qs('#refreshLeaks').addEventListener('click',()=>{renderLeaks();toast('Сигналы пересчитаны')});
    qs('#generateIncomeQuests').addEventListener('click',()=>{generateIncomeQuests(true);save();toast('Сформирован новый набор квестов')});
    qsa('#twinControls input').forEach(input=>input.addEventListener('input',()=>renderTwin(false)));
    qs('#saveTwinScenario').addEventListener('click',()=>{state().scenario={...readTwinInputs()};save();toast('Сценарий цифрового двойника сохранён')});
    qs('#recurringForm').elements.type.addEventListener('change',populateV2Selects);
    qs('#recurringForm').addEventListener('submit',event=>{event.preventDefault();const form=event.currentTarget,data=Object.fromEntries(new FormData(form));const item={id:data.id||uid('rec'),name:data.name.trim(),type:data.type,amount:num(data.amount),day:clamp(num(data.day),1,31),category:data.category,accountId:data.accountId,memberId:data.memberId||'',scope:data.scope||'shared',frequency:'monthly',active:form.elements.active.checked};const index=state().recurring.findIndex(x=>x.id===item.id);if(index>=0)state().recurring[index]={...state().recurring[index],...item};else state().recurring.push(item);form.closest('dialog').close();save();toast('Событие календаря сохранено')});
    qs('#memberForm').addEventListener('submit',event=>{event.preventDefault();const data=Object.fromEntries(new FormData(event.currentTarget));const item={id:data.id||uid('member'),name:data.name.trim(),role:data.role,share:clamp(num(data.share),0,100),accent:data.accent};const index=state().household.members.findIndex(x=>x.id===item.id);if(index>=0)state().household.members[index]={...state().household.members[index],...item};else state().household.members.push(item);state().profile.householdMode=true;event.currentTarget.closest('dialog').close();save();toast('Семейный профиль обновлён')});
    qs('#debtAttackForm').addEventListener('input',updateDebtAttackPreview);
    qs('#debtAttackForm').addEventListener('submit',event=>{event.preventDefault();const form=event.currentTarget,data=Object.fromEntries(new FormData(form));const debt=state().debts.find(d=>d.id===data.debtId);if(!debt)return toast('Выберите долг','error');const amount=Math.min(num(data.amount),num(debt.balance));if(amount<=0)return toast('Введите сумму','error');const before=num(debt.balance);debt.balance=Math.max(0,before-amount);debt.lastPaymentAt=new Date().toISOString();if(form.elements.createTransaction.checked){state().transactions.push({id:uid('tx'),type:'expense',amount,date:data.date,accountId:data.accountId,toAccountId:'',category:'debt_payment',description:`Досрочное погашение: ${debt.name}`,merchant:debt.name,tags:['досрочно','долг'],memberId:'',scope:'shared',receiptId:'',source:'debt_campaign',createdAt:new Date().toISOString(),updatedAt:new Date().toISOString()})}const progress=Math.max(0,(Math.max(num(debt.originalBalance),before)-debt.balance)/Math.max(1,num(debt.originalBalance))*100);state().game.bonusXp=num(state().game.bonusXp)+Math.max(15,Math.round(amount/10000)*5);form.closest('dialog').close();save();toast(`Урон ${money(amount)}. Босс ослаблен до ${money(debt.balance)} · ${progress.toFixed(0)}% закрыто`);api().haptic(55)});
    qs('#scanReceiptNative').addEventListener('click',()=>{try{if(window.Android?.scanReceipt){window.Android.scanReceipt();toast('Выберите фото или сделайте снимок чека');}else toast('Нативное OCR доступно в Android APK. Вставьте текст чека вручную.')}catch{toast('Не удалось запустить сканер','error')}});
    qs('#receiptImageFile').addEventListener('change',event=>{const file=event.target.files[0];if(!file)return;const url=URL.createObjectURL(file);qs('#receiptImagePreview').innerHTML=`<img src="${url}" alt="Чек"><p>Изображение выбрано. В Android используйте верхнюю кнопку для автоматического OCR.</p>`});
    qs('#parseReceiptText').addEventListener('click',()=>showReceiptParse(parseReceiptText(qs('#receiptOcrText').value)));
    qs('#createReceiptTransaction').addEventListener('click',()=>{if(!pendingReceipt)return;const scan={id:uid('receipt'),createdAt:new Date().toISOString(),merchant:pendingReceipt.merchant,total:pendingReceipt.total,date:pendingReceipt.date,category:pendingReceipt.category,text:pendingReceipt.text.slice(0,20000)};state().receiptScans.push(scan);api().prepareTransactionForm({id:'',type:'expense',amount:pendingReceipt.total,date:pendingReceipt.date,accountId:state().accounts[0]?.id||'',category:pendingReceipt.category,description:pendingReceipt.description,merchant:pendingReceipt.merchant,tags:['чек','ocr'],memberId:'',scope:'shared',receiptId:scan.id});qs('#receiptModal').close();qs('#transactionModal').showModal();toast('Операция заполнена по чеку — проверьте данные')});
  }

  function completeQuest(q) {
    if(q.status==='completed')return;
    q.status='completed';q.completedAt=new Date().toISOString();state().game.bonusXp=num(state().game.bonusXp)+num(q.xp);toast(`Квест выполнен: +${q.xp} XP`);api().haptic(45);
  }

  function init() {
    ensureState();
    const hadIncomeQuests = state().growthQuests.length > 0;
    generateIncomeQuests(false);
    if (!hadIncomeQuests && state().growthQuests.length) api().saveState(false);
    bindEvents();
    setCommandTab(activeCommandTab);
    renderTwin(true);
    renderAllV2();
  }

  window.SinergyV2={onReceiptOcr,parseReceiptText,renderAll:renderAllV2,setCommandTab};
  document.addEventListener('DOMContentLoaded',init);
})();
