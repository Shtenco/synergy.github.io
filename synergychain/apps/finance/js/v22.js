(() => {
  'use strict';
  const qs=(s,r=document)=>r.querySelector(s);
  const qsa=(s,r=document)=>[...r.querySelectorAll(s)];
  const api=()=>window.SinergyApp;
  const core=()=>window.SinergyFinanceCore;
  const state=()=>api().getState();
  const num=v=>core().num(v);
  const esc=v=>String(v??'').replace(/[&<>'"]/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[ch]));
  const clone=v=>JSON.parse(JSON.stringify(v));
  const money=v=>api().money(v);
  const uid=p=>api().uid(p);
  const today=()=>api().isoDate();
  let undoStack=[];
  let undoTimer=null;
  let pendingDelete=null;
  let transactionDraftDirty=false;
  let transactionDraftBaseline='';
  let transactionSubmitting=false;
  let dreamMode='forward';
  let latestDreamResult=null;
  let latestCompoundResult=null;

  function ensureState(){
    const s=state();
    for(const key of ['deletedBuiltInCategories','trash','dreamSavingsPlans','calculatorScenarios'])if(!Array.isArray(s[key]))s[key]=[];
    s.schema=Math.max(4,num(s.schema));
    s.trash=s.trash.slice(-50);
  }

  function formSignature(form){
    return JSON.stringify([...new FormData(form).entries()].sort((a,b)=>a[0].localeCompare(b[0])));
  }

  function pushUndo(label,undo){
    undoStack.push({id:uid('undo'),label,undo,createdAt:new Date().toISOString()});
    if(undoStack.length>30)undoStack.shift();
    showUndo(label);
    renderActionHistory();
  }

  function showUndo(label){
    const bar=qs('#undoBar');
    qs('#undoBarText').textContent=label;
    bar.hidden=false;
    clearTimeout(undoTimer);
    undoTimer=setTimeout(()=>{bar.hidden=true},12000);
  }

  function undoLast(){
    const action=undoStack.pop();
    if(!action)return api().toast('Нет действий для отмены');
    action.undo();
    qs('#undoBar').hidden=true;
    api().toast(`Отменено: ${action.label}`);
    api().haptic(35);
    renderActionHistory();
  }

  function addTrash(kind,label,payload){
    const item={id:uid('trash'),kind,label,payload:clone(payload),createdAt:new Date().toISOString()};
    state().trash.push(item);
    state().trash=state().trash.slice(-50);
    return item;
  }

  function removeTrash(id){state().trash=state().trash.filter(x=>x.id!==id)}

  function requestDelete(title,text,execute){
    pendingDelete=execute;
    qs('#v22DeleteTitle').textContent=title;
    qs('#v22DeleteText').textContent=text;
    qs('#v22DeleteModal').showModal();
  }

  function deleteTransaction(id){
    const tx=state().transactions.find(x=>x.id===id);if(!tx)return;
    requestDelete('УДАЛИТЬ ОПЕРАЦИЮ?',`${tx.description||'Операция'} · ${money(tx.amount)}. Её можно восстановить из корзины.`,()=>{
      const payload={transaction:clone(tx)};const trash=addTrash('transaction',tx.description||'Операция',payload);
      state().transactions=state().transactions.filter(x=>x.id!==id);api().saveState();
      pushUndo('Операция удалена',()=>{state().transactions.push(payload.transaction);removeTrash(trash.id);api().saveState()});
    });
  }

  function deleteAccount(id){
    const account=state().accounts.find(x=>x.id===id);if(!account)return;
    const impact=core().deletionImpact(state(),'account',id);
    const text=impact.total?`Счёт «${account.name}» и ${impact.transactions} связанных операций${impact.recurring?`, ${impact.recurring} регулярных событий`:''} будут перемещены в корзину. Всё можно восстановить.`:`Счёт «${account.name}» будет перемещён в корзину. Его можно восстановить.`;
    requestDelete('УДАЛИТЬ СЧЁТ?',text,()=>{
      const payload={account:clone(account),transactions:clone(state().transactions.filter(t=>t.accountId===id||t.toAccountId===id)),recurring:clone((state().recurring||[]).filter(r=>r.accountId===id))};
      const trash=addTrash('account',account.name,payload);
      state().accounts=state().accounts.filter(x=>x.id!==id);
      state().transactions=state().transactions.filter(t=>t.accountId!==id&&t.toAccountId!==id);
      state().recurring=(state().recurring||[]).filter(r=>r.accountId!==id);
      api().saveState();
      pushUndo('Счёт и связанные данные удалены',()=>{state().accounts.push(payload.account);state().transactions.push(...payload.transactions);state().recurring.push(...payload.recurring);removeTrash(trash.id);api().saveState()});
    });
  }

  function deleteCategory(id){
    const category=api().categories.find(x=>x.id===id)||api().builtInCategories?.find(x=>x.id===id)||state().customCategories.find(x=>x.id===id);
    if(!category)return;
    const impact=core().deletionImpact(state(),'category',id);
    requestDelete('УДАЛИТЬ КАТЕГОРИЮ?',`Категория «${category.name}» будет удалена. ${impact.total?`${impact.total} связанных записей будут переведены в состояние «Без категории».`:''} Действие можно откатить.`,()=>{
      const payload={category:clone(category),custom:Boolean(category.custom),transactions:[],recurring:[],budgets:[],assets:[]};
      for(const tx of state().transactions){if(tx.category===id){payload.transactions.push({id:tx.id,category:tx.category});tx.category=''}}
      for(const r of state().recurring||[]){if(r.category===id){payload.recurring.push({id:r.id,category:r.category});r.category=''}}
      for(const b of state().budgets||[]){if(b.category===id){payload.budgets.push({id:b.id,category:b.category});b.category=''}}
      for(const a of state().assets||[]){if(a.type===id){payload.assets.push({id:a.id,type:a.type});a.type='other'}}
      if(category.custom)state().customCategories=state().customCategories.filter(x=>x.id!==id);
      else if(!state().deletedBuiltInCategories.includes(id))state().deletedBuiltInCategories.push(id);
      const trash=addTrash('category',category.name,payload);
      api().rebuildTaxonomy(state().customCategories,state().deletedBuiltInCategories);api().saveState();
      pushUndo('Категория удалена',()=>restoreCategoryPayload(payload,trash.id));
    });
  }

  function restoreCategoryPayload(payload,trashId=''){
    if(payload.custom&&!state().customCategories.some(x=>x.id===payload.category.id))state().customCategories.push(payload.category);
    if(!payload.custom)state().deletedBuiltInCategories=state().deletedBuiltInCategories.filter(x=>x!==payload.category.id);
    for(const item of payload.transactions){const row=state().transactions.find(x=>x.id===item.id);if(row)row.category=item.category}
    for(const item of payload.recurring){const row=state().recurring.find(x=>x.id===item.id);if(row)row.category=item.category}
    for(const item of payload.budgets){const row=state().budgets.find(x=>x.id===item.id);if(row)row.category=item.category}
    for(const item of payload.assets){const row=state().assets.find(x=>x.id===item.id);if(row)row.type=item.type}
    if(trashId)removeTrash(trashId);
    api().rebuildTaxonomy(state().customCategories,state().deletedBuiltInCategories);api().saveState();
  }

  function restoreTrash(id){
    const item=state().trash.find(x=>x.id===id);if(!item)return;
    const p=item.payload||{};
    if(item.kind==='transaction'){if(!state().transactions.some(x=>x.id===p.transaction.id))state().transactions.push(p.transaction)}
    else if(item.kind==='account'){
      if(!state().accounts.some(x=>x.id===p.account.id))state().accounts.push(p.account);
      for(const tx of p.transactions||[])if(!state().transactions.some(x=>x.id===tx.id))state().transactions.push(tx);
      for(const r of p.recurring||[])if(!state().recurring.some(x=>x.id===r.id))state().recurring.push(r);
    } else if(item.kind==='category'){return restoreCategoryPayload(p,item.id)}
    else if(item.kind==='dream'){if(!state().dreamSavingsPlans.some(x=>x.id===p.plan.id))state().dreamSavingsPlans.push(p.plan)}
    removeTrash(id);api().saveState();api().toast('Восстановлено из корзины');
  }

  function cancelTransactionDraft(){
    const dialog=qs('#transactionModal');
    if(!dialog.open)return;
    if(transactionDraftDirty&&formSignature(qs('#transactionForm'))!==transactionDraftBaseline)qs('#draftCancelModal').showModal();
    else{transactionDraftDirty=false;dialog.close();qs('#transactionForm').reset()}
  }

  function captureCollectionSubmit(formId,key,labelNew,labelEdit){
    const form=qs(formId);if(!form)return;
    form.addEventListener('submit',()=>{
      const before=clone(state()[key]);const editing=Boolean(new FormData(form).get('id'));
      setTimeout(()=>{
        const after=clone(state()[key]);if(JSON.stringify(before)===JSON.stringify(after))return;
        pushUndo(editing?labelEdit:labelNew,()=>{state()[key]=before;api().saveState()});
      },0);
    },true);
  }

  function calculateCompound(){
    latestCompoundResult=core().compoundForecast({principal:num(qs('#cfPrincipal').value),contribution:num(qs('#cfContribution').value),annualRate:num(qs('#cfRate').value),years:num(qs('#cfYears').value),contributionsPerYear:num(qs('#cfFrequency').value),compoundsPerYear:num(qs('#cfCompounds').value),annualContributionGrowth:num(qs('#cfGrowth').value),inflation:num(qs('#cfInflation').value)});
    const r=latestCompoundResult;
    qs('#compoundForecastResult').innerHTML=`<span>ПРОГНОЗ КАПИТАЛА</span><strong>${money(r.futureValue)}</strong><div class="result-kpis"><b>Внесено <em>${money(r.contributed)}</em></b><b>Доход <em>${money(r.interest)}</em></b><b>В сегодняшних деньгах <em>${money(r.realFutureValue)}</em></b></div>`;
    const points=r.points;const max=Math.max(1,...points.map(x=>x.value));qs('#compoundForecastChart').innerHTML=points.slice(1).map(x=>`<div title="Год ${x.year}: ${money(x.value)}"><i style="height:${Math.max(4,x.value/max*100)}%"></i><span>${Number.isInteger(x.year)?x.year:''}</span></div>`).join('');
  }

  function calculateDream(){
    if(dreamMode==='forward')latestDreamResult=core().arithmeticProgressionPlan({startAmount:num(qs('#dreamStart').value),stepAmount:num(qs('#dreamStep').value),everyDays:num(qs('#dreamEvery').value),totalDays:num(qs('#dreamDays').value)});
    else latestDreamResult=core().solveArithmeticProgression({target:num(qs('#dreamTarget').value),everyDays:num(qs('#dreamTargetEvery').value),totalDays:num(qs('#dreamTargetDays').value),knownStart:num(qs('#dreamKnownStart').value),knownStep:num(qs('#dreamKnownStep').value),solveFor:qs('#dreamSolveFor').value});
    const r=latestDreamResult;
    const goal=dreamMode==='target'?num(qs('#dreamTarget').value):r.total;
    qs('#dreamCalcResult').innerHTML=`<span>${dreamMode==='forward'?'НАКОПИТЕ ЗА СРОК':'РАССЧИТАННЫЙ ПЛАН'}</span><strong>${money(r.total)}</strong><div class="result-kpis"><b>Взносов <em>${r.count}</em></b><b>Старт <em>${money(r.startAmount)}</em></b><b>Шаг <em>${money(r.stepAmount)}</em></b><b>Последний взнос <em>${money(r.lastAmount)}</em></b>${dreamMode==='target'?`<b>Отклонение <em>${money(r.total-goal)}</em></b>`:''}</div>`;
    const rows=[...r.schedule.slice(0,5),...(r.schedule.length>6?[{ellipsis:true}]:[]),...(r.schedule.length>5?r.schedule.slice(-1):[])];
    qs('#dreamSchedulePreview').innerHTML=rows.map(x=>x.ellipsis?'<div class="schedule-ellipsis">•••</div>':`<div><span>День ${x.day}</span><b>${money(x.amount)}</b><small>всего ${money(x.runningTotal)}</small></div>`).join('');
  }

  function saveDreamPlan(){
    calculateDream();const r=latestDreamResult;if(!r||!r.count)return;
    const target=dreamMode==='target'?num(qs('#dreamTarget').value):r.total;
    const name=(dreamMode==='target'?qs('#dreamTargetName').value:qs('#dreamName').value).trim()||'Моя мечта';
    const startDate=(dreamMode==='target'?qs('#dreamTargetStartDate').value:qs('#dreamStartDate').value)||today();
    const plan={id:uid('dream'),name,target,current:0,startDate,everyDays:r.everyDays,totalDays:r.totalDays,startAmount:r.startAmount,stepAmount:r.stepAmount,plannedTotal:r.total,deposits:[],createdAt:new Date().toISOString()};
    state().dreamSavingsPlans.push(plan);api().saveState();pushUndo(`Копилка «${name}» создана`,()=>{state().dreamSavingsPlans=state().dreamSavingsPlans.filter(x=>x.id!==plan.id);api().saveState()});api().toast('Копилка мечты создана');
  }

  function renderDreamPlans(){
    const rows=state().dreamSavingsPlans||[];qs('#dreamPlanCount').textContent=String(rows.length);
    qs('#dreamPlansGrid').innerHTML=rows.length?rows.map(p=>{const current=(p.deposits||[]).reduce((a,x)=>a+num(x.amount),num(p.current));const pct=Math.min(100,current/Math.max(1,num(p.target))*100);const nextIndex=(p.deposits||[]).length;const next=Math.max(0,num(p.startAmount)+nextIndex*num(p.stepAmount));return `<article class="dream-plan-card"><header><span>КОПИЛКА МЕЧТЫ</span><div><button data-dream-deposit="${p.id}">+ Взнос</button><button class="delete" data-delete-dream="${p.id}">×</button></div></header><h3>${esc(p.name)}</h3><strong>${money(current)} <small>из ${money(p.target)}</small></strong><div class="dream-progress"><i style="width:${pct}%"></i></div><footer><span>${pct.toFixed(1)}%</span><b>Следующий шаг ${money(next)}</b></footer></article>`}).join(''):'<div class="empty"><b>Копилок пока нет</b><span>Создайте арифметический план и начинайте с посильной суммы.</span></div>';
  }

  function renderTrust(){
    const tx=state().transactions||[];const groups={bank_verified:0,statement:0,receipt_ocr:0,manual:0};
    for(const t of tx){const k=t.source==='bank_verified'?'bank_verified':['statement','ofx','qif'].includes(t.source)?'statement':t.source==='receipt_ocr'?'receipt_ocr':'manual';groups[k]++}
    const weighted=groups.bank_verified+groups.statement*.8+groups.receipt_ocr*.6+groups.manual*.3;const score=tx.length?Math.round(weighted/tx.length*100):0;
    qs('#trustMetrics').innerHTML=`<div class="trust-score"><strong>${score}</strong><span>/ 100<br>игрового доверия</span></div><div class="trust-list"><p><i></i><span>Подтверждено банком</span><b>${groups.bank_verified}</b></p><p><i></i><span>Импортировано из выписки</span><b>${groups.statement}</b></p><p><i></i><span>Распознано по чеку</span><b>${groups.receipt_ocr}</b></p><p><i></i><span>Введено вручную</span><b>${groups.manual}</b></p></div>`;
  }

  function renderActionHistory(){
    const trash=(state().trash||[]).slice().reverse();const live=undoStack.slice().reverse();
    qs('#actionHistoryList').innerHTML=`<div class="history-block"><b>ДОСТУПНО ОТМЕНИТЬ СЕЙЧАС</b>${live.length?live.slice(0,8).map((x,i)=>`<button data-undo-index="${undoStack.length-1-i}"><span>${esc(x.label)}</span><em>Откатить</em></button>`).join(''):'<p>Нет действий текущей сессии.</p>'}</div><div class="history-block"><b>КОРЗИНА</b>${trash.length?trash.map(x=>`<button data-restore-trash="${x.id}"><span>${esc(x.label)}<small>${new Date(x.createdAt).toLocaleString('ru-RU')}</small></span><em>Восстановить</em></button>`).join(''):'<p>Корзина пуста.</p>'}</div>`;
  }

  function renderTools(){calculateCompound();calculateDream();renderDreamPlans();renderTrust();renderActionHistory();}

  function deleteDream(id){
    const plan=state().dreamSavingsPlans.find(x=>x.id===id);if(!plan)return;
    requestDelete('УДАЛИТЬ КОПИЛКУ?',`Копилка «${plan.name}» и её журнал пополнений будут перемещены в корзину.`,()=>{const trash=addTrash('dream',plan.name,{plan:clone(plan)});state().dreamSavingsPlans=state().dreamSavingsPlans.filter(x=>x.id!==id);api().saveState();pushUndo('Копилка удалена',()=>{state().dreamSavingsPlans.push(plan);removeTrash(trash.id);api().saveState()})});
  }

  function openDreamDeposit(id){
    const plan=state().dreamSavingsPlans.find(x=>x.id===id);if(!plan)return;const form=qs('#dreamDepositForm');form.reset();form.elements.planId.value=id;form.elements.date.value=today();const index=(plan.deposits||[]).length;form.elements.amount.value=Math.max(0,num(plan.startAmount)+index*num(plan.stepAmount));qs('#dreamDepositModal').showModal();
  }

  function submitDreamDeposit(e){
    e.preventDefault();const data=Object.fromEntries(new FormData(e.currentTarget));const plan=state().dreamSavingsPlans.find(x=>x.id===data.planId);if(!plan)return;const deposit={id:uid('deposit'),amount:Math.abs(num(data.amount)),date:data.date,note:(data.note||'').trim(),createdAt:new Date().toISOString()};if(!deposit.amount)return api().toast('Введите сумму','error');plan.deposits=plan.deposits||[];plan.deposits.push(deposit);qs('#dreamDepositModal').close();api().saveState();pushUndo('Пополнение копилки записано',()=>{plan.deposits=plan.deposits.filter(x=>x.id!==deposit.id);api().saveState()});
  }

  function saveCompoundScenario(){
    calculateCompound();const item={id:uid('scenario'),name:`Капитал на ${qs('#cfYears').value} лет`,inputs:{principal:num(qs('#cfPrincipal').value),contribution:num(qs('#cfContribution').value),annualRate:num(qs('#cfRate').value),years:num(qs('#cfYears').value),contributionsPerYear:num(qs('#cfFrequency').value),compoundsPerYear:num(qs('#cfCompounds').value),annualContributionGrowth:num(qs('#cfGrowth').value),inflation:num(qs('#cfInflation').value)},result:clone(latestCompoundResult),createdAt:new Date().toISOString()};state().calculatorScenarios.push(item);api().saveState();pushUndo('Сценарий сложного процента сохранён',()=>{state().calculatorScenarios=state().calculatorScenarios.filter(x=>x.id!==item.id);api().saveState()});api().toast('Сценарий сохранён локально');
  }

  function applyCompoundToGoal(){
    calculateCompound();const goal={id:uid('goal'),name:`Капитал по сложному проценту`,target:latestCompoundResult.futureValue,current:num(qs('#cfPrincipal').value),deadline:'',type:'investment'};state().goals.push(goal);api().saveState();pushUndo('Цель капитала создана',()=>{state().goals=state().goals.filter(x=>x.id!==goal.id);api().saveState()});api().toast('Цель добавлена в финансовый план');
  }

  function updateWalletFields(){
    const form=qs('#accountForm');const crypto=form.elements.type.value==='crypto';for(const name of ['walletMode','publicAddress'])form.elements[name]?.closest('label')?.classList.toggle('hidden',!crypto);
  }

  function bind(){
    ensureState();
    const txForm=qs('#transactionForm');
    document.addEventListener('click',e=>{
      const delTx=e.target.closest('[data-delete-tx]');if(delTx){e.preventDefault();e.stopImmediatePropagation();deleteTransaction(delTx.dataset.deleteTx);return}
      const delAcc=e.target.closest('[data-delete-account]');if(delAcc){e.preventDefault();e.stopImmediatePropagation();deleteAccount(delAcc.dataset.deleteAccount);return}
      const delCat=e.target.closest('[data-delete-category]');if(delCat){e.preventDefault();e.stopImmediatePropagation();deleteCategory(delCat.dataset.deleteCategory);return}
      const cancel=e.target.closest('#cancelTransactionDraft,#transactionModal .modal-close');if(cancel){e.preventDefault();e.stopImmediatePropagation();cancelTransactionDraft();return}
      const openTx=e.target.closest('[data-open-tx],[data-edit-tx],[data-open-tx-account]');if(openTx)setTimeout(()=>{transactionDraftBaseline=formSignature(txForm);transactionDraftDirty=false},0);
      const mode=e.target.closest('[data-dream-mode]');if(mode){dreamMode=mode.dataset.dreamMode;qsa('[data-dream-mode]').forEach(x=>x.classList.toggle('active',x===mode));qsa('[data-dream-panel]').forEach(x=>x.classList.toggle('active',x.dataset.dreamPanel===dreamMode));calculateDream();return}
      const dep=e.target.closest('[data-dream-deposit]');if(dep){openDreamDeposit(dep.dataset.dreamDeposit);return}
      const delDream=e.target.closest('[data-delete-dream]');if(delDream){deleteDream(delDream.dataset.deleteDream);return}
      const restore=e.target.closest('[data-restore-trash]');if(restore){restoreTrash(restore.dataset.restoreTrash);return}
      const undo=e.target.closest('[data-undo-index]');if(undo){const idx=num(undo.dataset.undoIndex),action=undoStack[idx];if(action){undoStack.splice(idx,1);action.undo();api().toast(`Отменено: ${action.label}`);renderActionHistory()}return}
    },true);
    txForm.addEventListener('input',()=>{if(qs('#transactionModal').open&&!transactionSubmitting)transactionDraftDirty=true});
    txForm.addEventListener('change',()=>{if(qs('#transactionModal').open&&!transactionSubmitting)transactionDraftDirty=true});
    txForm.addEventListener('submit',()=>{transactionSubmitting=true;transactionDraftDirty=false;setTimeout(()=>transactionSubmitting=false,0)},true);
    qs('#transactionModal').addEventListener('cancel',e=>{if(transactionDraftDirty){e.preventDefault();cancelTransactionDraft()}});
    qs('#draftCancelModal').addEventListener('close',()=>{if(qs('#draftCancelModal').returnValue==='discard'){transactionDraftDirty=false;txForm.reset();qs('#transactionModal').close();api().toast('Добавление операции отменено')}});
    qs('#v22DeleteModal').addEventListener('close',()=>{const fn=pendingDelete;pendingDelete=null;if(qs('#v22DeleteModal').returnValue==='confirm'&&fn)fn()});
    qs('#undoLastAction').addEventListener('click',undoLast);qs('#dismissUndo').addEventListener('click',()=>qs('#undoBar').hidden=true);
    qs('#clearTrash').addEventListener('click',()=>{state().trash=[];api().saveState();api().toast('Корзина очищена')});
    qsa('#cfPrincipal,#cfContribution,#cfFrequency,#cfRate,#cfCompounds,#cfYears,#cfGrowth,#cfInflation').forEach(x=>x.addEventListener('input',calculateCompound));
    qsa('#dreamStart,#dreamStep,#dreamEvery,#dreamDays,#dreamTarget,#dreamTargetDays,#dreamTargetEvery,#dreamKnownStart,#dreamKnownStep').forEach(x=>x.addEventListener('input',calculateDream));
    qs('#dreamSolveFor').addEventListener('change',()=>{const start=qs('#dreamSolveFor').value==='step';qs('#dreamKnownStartLabel').classList.toggle('hidden',!start);qs('#dreamKnownStepLabel').classList.toggle('hidden',start);calculateDream()});
    qs('#saveDreamPlan').addEventListener('click',saveDreamPlan);qs('#saveCompoundScenario').addEventListener('click',saveCompoundScenario);qs('#applyCompoundToGoal').addEventListener('click',applyCompoundToGoal);qs('#dreamDepositForm').addEventListener('submit',submitDreamDeposit);
    qs('#accountForm').elements.type.addEventListener('change',updateWalletFields);
    qs('#accountForm').addEventListener('submit',e=>{const f=e.currentTarget,mode=f.elements.walletMode.value,address=f.elements.publicAddress.value.trim();if(mode&&address.split(/\s+/).length>=10){e.preventDefault();e.stopImmediatePropagation();return api().toast('Seed-фразы и приватные ключи вводить запрещено','error')}if(f.elements.type.value==='crypto'&&mode==='watch_only'&&!address){e.preventDefault();e.stopImmediatePropagation();return api().toast('Для watch-only укажите публичный адрес','error')}},true);
    captureCollectionSubmit('#transactionForm','transactions','Операция добавлена','Операция изменена');
    captureCollectionSubmit('#accountForm','accounts','Счёт добавлен','Счёт изменён');
    captureCollectionSubmit('#categoryForm','customCategories','Категория добавлена','Категория изменена');
    document.addEventListener('sinergy:render',()=>{ensureState();renderTools();updateWalletFields()});
    const oldBack=api().handleBack;api().handleBack=()=>{if(qs('#transactionModal').open&&transactionDraftDirty){cancelTransactionDraft();return true}return oldBack()};
  }

  function init(){
    qs('#dreamStartDate').value=today();qs('#dreamTargetStartDate').value=today();bind();renderTools();updateWalletFields();
    window.SinergyV22={calculateCompound,calculateDream,deleteTransaction,deleteAccount,deleteCategory,restoreTrash,renderTools,undoLast};
  }
  document.addEventListener('DOMContentLoaded',init);
})();
