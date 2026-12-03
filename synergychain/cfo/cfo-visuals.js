(()=>{'use strict';
 const esc=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
 const finite=value=>Number.isFinite(Number(value))?Number(value):0;
 const percent=value=>`${new Intl.NumberFormat('ru-RU',{maximumFractionDigits:1}).format(finite(value))}%`;
 function money(value,currency){
  const amount=finite(value),code=String(currency||'').toUpperCase();
  try{return new Intl.NumberFormat('ru-RU',{style:code?'currency':'decimal',currency:code||undefined,maximumFractionDigits:2}).format(amount)}catch{return `${new Intl.NumberFormat('ru-RU',{maximumFractionDigits:2}).format(amount)}${code?' '+code:''}`}
 }
 const section=(title,body,wide=false)=>`<section class="cfo-viz-section${wide?' wide':''}"><h4>${esc(title)}</h4>${body}</section>`;
 function kpi(label,value,tone='',note=''){return `<div class="cfo-kpi ${tone}"><span>${esc(label)}</span><strong>${esc(value)}</strong>${note?`<small>${esc(note)}</small>`:''}</div>`}
 function table(headers,rows,empty='Нет данных'){
  if(!rows.length)return `<p class="cfo-empty">${esc(empty)}</p>`;
  return `<div class="cfo-table-wrap"><table class="cfo-table"><thead><tr>${headers.map(item=>`<th>${esc(item)}</th>`).join('')}</tr></thead><tbody>${rows.map(row=>`<tr>${row.map(cell=>`<td>${cell}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
 }
 function monthlyChart(items,currency){
  const data=(Array.isArray(items)?items:[]).slice(-18);if(!data.length)return '<p class="cfo-empty">Нет помесячной динамики</p>';
  const width=720,height=270,left=54,right=18,top=24,bottom=48,plotW=width-left-right,plotH=height-top-bottom,max=Math.max(1,...data.flatMap(row=>[finite(row.income),finite(row.expense)]));
  const group=plotW/data.length,bar=Math.max(3,Math.min(18,(group-8)/2));let marks='';
  for(let tick=0;tick<=4;tick++){const y=top+plotH*tick/4,value=max*(1-tick/4);marks+=`<line x1="${left}" y1="${y}" x2="${width-right}" y2="${y}" class="grid"/><text x="${left-8}" y="${y+4}" text-anchor="end">${esc(new Intl.NumberFormat('ru-RU',{notation:'compact',maximumFractionDigits:1}).format(value))}</text>`}
  data.forEach((row,index)=>{const center=left+group*(index+.5),income=finite(row.income),expense=finite(row.expense),ih=income/max*plotH,eh=expense/max*plotH,label=String(row.month||index+1).replace(/^\d{4}-/,'');marks+=`<rect x="${center-bar-1}" y="${top+plotH-ih}" width="${bar}" height="${ih}" rx="3" class="income"><title>Доходы: ${esc(money(income,currency))}</title></rect><rect x="${center+1}" y="${top+plotH-eh}" width="${bar}" height="${eh}" rx="3" class="expense"><title>Расходы: ${esc(money(expense,currency))}</title></rect><text x="${center}" y="${height-22}" text-anchor="middle">${esc(label)}</text>`});
  return `<div class="cfo-chart"><div class="cfo-legend"><span class="income">Доходы</span><span class="expense">Расходы</span></div><svg viewBox="0 0 ${width} ${height}" role="img" aria-label="Динамика доходов и расходов">${marks}</svg></div>`;
 }
 function categoryBars(items,currency){
  const data=(Array.isArray(items)?items:[]).slice(0,8);if(!data.length)return '<p class="cfo-empty">Категории не определены</p>';
  return `<div class="cfo-category-list">${data.map(row=>`<div class="cfo-category"><div><b>${esc(row.category||'Прочее')}</b><span>${esc(money(row.total,currency))} · ${esc(percent(row.percent))}</span></div><div class="cfo-category-track"><i style="width:${Math.max(0,Math.min(100,finite(row.percent)))}%"></i></div></div>`).join('')}</div>`;
 }
 function statsView(stats){
  const currency=stats.currency||'',net=finite(stats.net),rate=stats.savingsRate==null?'—':percent(finite(stats.savingsRate)*100);
  let html=`<div class="cfo-kpi-grid">${kpi('Доходы',money(stats.totalIncome,currency),'positive')}${kpi('Расходы',money(stats.totalExpense,currency),'negative')}${kpi('Чистый поток',money(net,currency),net>=0?'positive':'negative')}${kpi('Норма сбережений',rate,finite(stats.savingsRate)>=0?'positive':'negative')}${kpi('Операций',new Intl.NumberFormat('ru-RU').format(finite(stats.transactionCount)),'','в выписке')}</div>`;
  html+=section('Доходы и расходы по месяцам',monthlyChart(stats.byMonth,currency),true);
  html+=section('Структура расходов',categoryBars(stats.byCategory,currency));
  const top=(Array.isArray(stats.topExpenses)?stats.topExpenses:[]).slice(0,10);
  html+=section('Крупнейшие расходы',table(['Дата','Операция','Категория','Сумма'],top.map(row=>[esc(row.date||'—'),esc(row.description||'—'),esc(row.category||'—'),`<b class="money negative">${esc(money(row.amount,currency))}</b>`])));
  const recurring=(Array.isArray(stats.recurring)?stats.recurring:[]).slice(0,8);
  html+=section('Регулярные платежи',table(['Платёж','Периодов','В месяц','За год'],recurring.map(row=>[esc(row.description||'—'),esc(row.months||row.occurrences||'—'),esc(money(row.monthlyAmount,currency)),esc(money(row.annualCost,currency))])));
  return html;
 }
 function insightsView(insights){if(!insights||typeof insights!=='object')return '';const actions=Array.isArray(insights.priority_actions)?insights.priority_actions:[],risks=Array.isArray(insights.risks)?insights.risks:[];return `<div class="cfo-insight-lead">${esc(insights.summary||'')}</div><div class="cfo-insight-grid">${section('Приоритетные действия',actions.length?`<ol class="cfo-action-list">${actions.map(item=>`<li>${esc(item)}</li>`).join('')}</ol>`:'<p class="cfo-empty">Нет рекомендаций</p>')}${section('Риски и ограничения',risks.length?`<ul class="cfo-risk-list">${risks.map(item=>`<li>${esc(item)}</li>`).join('')}</ul>`:'<p class="cfo-empty">Дополнительные риски не выделены</p>')}</div>${insights.disclaimer?`<p class="cfo-method-note">${esc(insights.disclaimer)}</p>`:''}`}
 function forecastView(forecast){
  const rows=Array.isArray(forecast?.months)?forecast.months.slice(0,24):[],currency=forecast?.currency||'';if(!rows.length)return '<p class="cfo-empty">Нет данных для прогноза</p>';
  const values=rows.flatMap(row=>[finite(row.cumulativeBalance),finite(row.confidenceLow),finite(row.confidenceHigh)]),min=Math.min(0,...values),max=Math.max(0,...values),range=Math.max(1,max-min),width=720,height=270,left=54,right=18,top=24,bottom=45,plotW=width-left-right,plotH=height-top-bottom,x=index=>left+(rows.length===1?plotW/2:index*plotW/(rows.length-1)),y=value=>top+(max-finite(value))/range*plotH;
  const high=rows.map((row,index)=>`${x(index)},${y(row.confidenceHigh)}`).join(' '),low=rows.map((row,index)=>`${x(index)},${y(row.confidenceLow)}`).reverse().join(' '),line=rows.map((row,index)=>`${x(index)},${y(row.cumulativeBalance)}`).join(' '),zero=y(0);let labels='';rows.forEach((row,index)=>{labels+=`<text x="${x(index)}" y="${height-18}" text-anchor="middle">${index+1}</text>`});
  const chart=`<div class="cfo-chart forecast"><svg viewBox="0 0 ${width} ${height}" role="img" aria-label="Прогноз денежного потока"><line x1="${left}" y1="${zero}" x2="${width-right}" y2="${zero}" class="zero"/><polygon points="${high} ${low}" class="range"/><polyline points="${line}" class="forecast-line"/>${rows.map((row,index)=>`<circle cx="${x(index)}" cy="${y(row.cumulativeBalance)}" r="4"><title>Месяц ${index+1}: ${esc(money(row.cumulativeBalance,currency))}</title></circle>`).join('')}${labels}</svg></div>`;
  const basis=forecast.basis||{};return chart+`<div class="cfo-kpi-grid compact">${kpi('Наблюдаемых месяцев',basis.observedMonths??'—')}${kpi('Постоянные расходы',money(basis.fixedMonthlyExpense,currency))}${kpi('Переменные расходы',money(basis.avgVariableExpense,currency))}</div>`+table(['Период','Накопленный поток','Нижняя граница','Верхняя граница'],rows.slice(0,12).map((row,index)=>[`Месяц ${index+1}`,esc(money(row.cumulativeBalance,currency)),esc(money(row.confidenceLow,currency)),esc(money(row.confidenceHigh,currency))]))+(forecast.warning?`<p class="cfo-method-note">${esc(forecast.warning)}</p>`:'');
 }
 function anomaliesView(payload){
  const outliers=Array.isArray(payload.outliers)?payload.outliers:[],duplicates=Array.isArray(payload.duplicates)?payload.duplicates:[],currency=outliers.find(row=>row.currency)?.currency||'';let html=`<div class="cfo-kpi-grid compact">${kpi('Крупных отклонений',outliers.length,outliers.length?'warning':'positive')}${kpi('Возможных дублей',duplicates.length,duplicates.length?'warning':'positive')}</div>`;
  html+=section('Крупные отклонения',table(['Дата','Описание','Сумма'],outliers.slice(0,10).map(row=>[esc(row.date||'—'),esc(row.description||'—'),`<b class="money negative">${esc(money(Math.abs(finite(row.amount)),row.currency||currency))}</b>`]))+(outliers.length>10?`<p class="cfo-table-note">Показано 10 из ${outliers.length}</p>`:''));
  html+=section('Возможные дубли',table(['Операции','Интервал'],duplicates.slice(0,10).map(item=>{const pair=Array.isArray(item.pair)?item.pair:[];return [pair.map(row=>`${esc(row.date||'—')} · ${esc(row.description||'—')} · ${esc(money(Math.abs(finite(row.amount)),row.currency||currency))}`).join('<br>'),`${esc(item.daysDiff??'—')} дн.`]})));
  html+=`<p class="cfo-method-note">Эвристическая проверка: совпадение требует ручного подтверждения по оригиналу.</p>`;return html;
 }
 function scoreView(score){const grade=String(score?.overallGrade||'—').toUpperCase(),share=finite(score?.topCategoryShare),recurring=finite(score?.recurringLoadShare);return `<div class="cfo-score"><div class="cfo-grade grade-${esc(grade.toLowerCase())}">${esc(grade)}</div><div class="cfo-score-copy"><h4>Диагностический финансовый скоринг</h4><p>${esc(score?.expenseDiversification||'Концентрация не рассчитана')}</p><div class="cfo-kpi-grid compact">${kpi('Крупнейшая категория',percent(share),share>60?'warning':'')}${kpi('Регулярная нагрузка',percent(recurring),recurring>50?'warning':'')}</div></div></div>${score?.percentileNote?`<p class="cfo-method-note">${esc(score.percentileNote)}</p>`:''}`}
 function render(payload){
  if(!payload||typeof payload!=='object')return '<p class="cfo-empty">Для этого результата пока нет отдельной визуализации.</p>';
  let html='';const stats=payload.stats||(Object.prototype.hasOwnProperty.call(payload,'totalIncome')?payload:null);
  if(stats)html+=statsView(stats);
  if(payload.insights)html+=insightsView(payload.insights);
  if(payload.forecast)html+=forecastView(payload.forecast);
  if(payload.outliers||payload.duplicates)html+=anomaliesView(payload);
  if(payload.score)html+=scoreView(payload.score);
  if(payload.tax)html+=section('Налоговая оценка',table(['Показатель','Значение'],Object.entries(payload.tax).filter(([key])=>key!=='disclaimer').map(([key,value])=>[esc(key),esc(value)]))+(payload.tax.disclaimer?`<p class="cfo-method-note">${esc(payload.tax.disclaimer)}</p>`:''));
  if(payload.letter)html+=section('Черновик обращения',`<div class="cfo-letter">${esc(payload.letter).replace(/\n/g,'<br>')}</div>`,true);
  return html||'<p class="cfo-empty">Для этого результата пока нет отдельной визуализации.</p>';
 }
 window.SYNERGY_CFO_VISUALS={render};
})();
