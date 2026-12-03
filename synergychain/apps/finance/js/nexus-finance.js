(()=>{
'use strict';
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const LS='sinergy_nexus_finance_chat_v1';
const engine={kb:null,model:null,latent:null,lastLatent:null,byCat:new Map(),history:[],ready:false,search:{docs:[],df:new Map(),avgdl:1},domains:{},graph:{},dialog:{lastCategory:null,lastQuery:'',lastAnswer:'',style:'normal',simple:false,turn:0}};
const STOP=new Set('и в во на с со к ко из от до по для про при это как что где когда или а но не мне мой моя мои у я ты мы вы его ее их ли бы уже еще ещё если чем через над под без'.split(' '));
function tok(s){return (String(s||'').toLowerCase().replace(/ё/g,'е').match(/[a-zа-я0-9%]+/g)||[]).filter(x=>x.length>1&&!STOP.has(x));}
function money(v){return window.SinergyApp?.money?.(Number(v||0))??String(v||0)}
function pct(v,d=1){return `${formatNum(Number(v||0),d)}%`}
function formatNum(v,d=2){return Number(v||0).toLocaleString('ru-RU',{maximumFractionDigits:d})}
function loadHist(){try{const h=JSON.parse(localStorage.getItem(LS)||'[]');engine.history=Array.isArray(h)?h.slice(-40):[]}catch{engine.history=[]}}
function saveHist(){try{localStorage.setItem(LS,JSON.stringify(engine.history.slice(-40)))}catch{}}
function append(role,content,meta=''){
 const box=$('#nexusMessages'); if(!box)return;
 const d=document.createElement('div');d.className=`ai-message ${role}`;
 d.innerHTML=`<span>${role==='assistant'?'NX':'Я'}</span><div><b>${role==='assistant'?'NEXUS':'ВЫ'}</b><p>${esc(content).replace(/\n/g,'<br>')}</p>${meta?`<small>${esc(meta)}</small>`:''}</div>`;
 box.appendChild(d);box.scrollTop=box.scrollHeight;
}
function renderHist(){const b=$('#nexusMessages');if(!b)return;b.innerHTML='';if(!engine.history.length)append('assistant','Привет. Я NEXUS. Могу спокойно разобрать ваши финансы, работу приложения или инвестиционный вопрос и продолжать разговор с учётом предыдущих реплик. Основной контур работает локально на устройстве.');else engine.history.forEach(x=>append(x.role,x.content,''));}
function overrideIntent(text){
 const t=text.toLowerCase().replace(/ё/g,'е');
 const rules=[
  ['calculator',/(посчитай|рассчитай|калькулятор|сколько накоп|сколько будет|доход по вклад)/],
  ['portfolio',/(аллокац|распредел.{0,20}(актив|капитал|портф|акци|облигац|золот|ликвид)|между.{0,35}(акци|облигац).{0,35}(золот|ликвид)|сколько.{0,10}(акци|облигац)|структур.{0,10}портф)/],
  ['antifraud',/(мошенн|скам|пирамид|гарантир.{0,12}доход|без риска|просят.{0,18}(seed|сид|код|cvv)|удаленн.{0,12}доступ)/],
  ['bond_duration',/(дюрац|duration|процентн.{0,10}риск.{0,15}облигац|длинн.{0,10}облигац)/],
  ['credit_quality',/(кредитн.{0,10}(качеств|рейтинг|спред)|риск.{0,8}дефолт|качество.{0,10}эмитент)/],
  ['credit_cards',/(кредитн.{0,8}карт|кредитк|грейс|льготн.{0,10}период.{0,8}карт|минимальн.{0,10}платеж.{0,10}карт)/],
  ['mortgage',/(ипотек|первоначальн.{0,10}взнос.{0,12}(кварт|ипот)|досрочн.{0,10}погаш.{0,10}ипот)/],
  ['consumer_credit',/(потребительск.{0,10}кредит|кредит.{0,8}наличн|полная стоимость кредита|рефинансир.{0,12}кредит)/],
  ['inflation_real_return',/(инфляц|реальн.{0,10}доходност|покупательн.{0,10}способност)/],
  ['diversification',/(диверсифик|концентрац.{0,10}портф|риск.{0,10}одного эмитент)/],
  ['liquidity_management',/(ликвидност|кассов.{0,8}разрыв|доступност.{0,8}денег|ликвидн.{0,8}буфер)/],
  ['dividend_strategy',/(дивидендн.{0,12}стратег|устойчивост.{0,10}дивиденд|дивидендн.{0,8}доходност|дивидендн.{0,8}гэп)/],
  ['valuation_basics',/(p\/?e|p\/?b|ev\/?ebitda|мультипликатор|справедлив.{0,10}стоимост.{0,10}акц|оценк.{0,8}акц)/],
  ['behavioral_finance',/(fomo|поведенческ.{0,10}ошиб|эмоц.{0,12}(инвест|бирж)|паник.{0,8}(инвест|рынк)|подтверждающ.{0,8}смещ)/],
  ['portfolio_stress',/(стресс.?тест|stress.?test|сценар.{0,10}(кризис|паден).{0,15}портф|что будет если.{0,20}упад)/],
  ['drawdown_risk',/(просадк|drawdown|восстановлен.{0,12}после.{0,8}убыт)/],
  ['insurance_risk',/(страхован|страхов.{0,8}полис|страхов.{0,8}жизн|страхов.{0,8}защит)/],
  ['retirement_planning',/(пенси|пенсионн.{0,12}капитал|накоплен.{0,10}на старост)/],
  ['family_finance',/(семейн.{0,10}(бюджет|финанс|капитал)|совместн.{0,10}деньг|бюджет.{0,8}(пар|супруг))/],
  ['small_business_finance',/(финанс.{0,8}(малого )?бизнес|оборотн.{0,10}капитал.{0,10}бизнес|кассов.{0,8}разрыв.{0,10}бизнес|марж.{0,8}бизнес)/],
  ['tax_planning',/(налогов.{0,10}планирован|налог.{0,8}эффектив|налоги.{0,10}инвестор|ндфл.{0,10}инвест)/],
  ['asset_protection',/(защит.{0,8}капитал|кастодиальн.{0,8}риск|хранен.{0,8}актив|риск.{0,8}брокер)/],
  ['financial_habits',/(финансов.{0,8}привыч|еженедельн.{0,8}сверк|финансов.{0,8}дисциплин|автоматическ.{0,8}сбереж)/],
  ['app_accounts',/(добав.{0,12}(счет|счёт|карт)|kaspi|управля.{0,12}счет|остаток на сч|банковск.{0,8}(счет|счёт|карт))/],
  ['app_transactions',/(перевод.{0,15}(сво|между)|добав.{0,10}(расход|доход|операц)|транзакц|категор.{0,8}расход)/],
  ['app_fx',/(валют.{0,10}отображ|основн.{0,10}валют|авто.{0,10}курс|курс.{0,8}в прилож)/],
  ['current_rates',/(ключев.{0,10}ставк|ставк.{0,10}(цб|банка россии)|базов.{0,10}ставк|ставк.{0,10}нбк)/],
  ['crypto_investing',/(крипто.{0,18}(инвест|портф|дол|роль)|биткоин.{0,18}(портф|инвест|роль)|стейблкоин.{0,18}(риск|портф|инвест))/],
  ['app_wallet',/(сид.?фраз|seed|кошел[её]к|bip39|отправ.{0,12}(bitcoin|биткоин|tron|solana|ton|usdt|usdc)|получ.{0,12}(bitcoin|биткоин|tron|solana|ton)|dex|bridge)/],
  ['ofz',/(\bофз\b|облигац.{0,15}федерал|гособлигац)/],
  ['broker_selection',/(брокер|сбер.{0,10}инвест|т.?инвест|тинькофф.{0,10}инвест|альфа.{0,10}инвест|как купить.{0,20}(фонд|акц|облигац)|купить.{0,15}по тикер)/],
  ['funds_ru',/(бпиф|биржев.{0,8}фонд|вечн.{0,8}портф|\btrur\b|\bsbmx\b|\btmon\b|\bakmm\b|фонд.{0,20}акци)/],
  ['gold',/(золот|\bgold\b|\btgld\b|\bakgd\b|\bsbgd\b)/],
  ['bonds',/(корпоративн.{0,10}облигац|флоатер|кредитн.{0,8}риск.{0,15}облигац)/],
  ['bonds',/(облигац|купон|доходност.{0,10}погаш|эмитент.{0,12}облигац|риск.{0,10}облигац)/],
  ['debt',/(мфо|микрозайм|кредит|долг|ипотек|погас|лавин|снежн.{0,8}ком)/],
  ['emergency_fund',/(подушк|аварийн.{0,8}фонд|резерв.{0,15}(месяц|расход|финанс))/],
  ['budgeting',/(бюджет|утечк|перерасход|урезать.{0,8}расход|эконом.{0,12}деньг)/],
  ['cashflow',/(cash.?flow|кэшфлоу|денежн.{0,8}поток|свободн.{0,8}денег|доход.{0,12}расход)/],
  ['savings_rate',/(сколько.{0,10}отклады|норм.{0,10}сбереж|процент.{0,10}зарплат.{0,10}отклад)/],
  ['compound_interest',/(сложн.{0,8}процент|регулярн.{0,10}взнос|за \d+ лет|через \d+ лет.*капитал)/],
  ['kazakhstan_finance',/(казахстан|\bkzt\b|тенге|\bkase\b|\baix\b|нацбанк.{0,8}казахстан)/],
  ['cis_finance',/(снг|армени|узбекистан|кыргыз|киргиз|беларус|азербайджан|грузи)/],
  ['goals',/(цель|накопить на|деньги нужны через|через \d+ (месяц|год)|к какому срок)/],
  ['sanctions_infra',/(санкц|замороз|блокиров.{0,12}(бумаг|актив|счет)|иностранн.{0,10}бумаг|инфраструктурн.{0,8}риск)/],
  ['rebalancing',/(ребаланс|вернуть.{0,10}дол|доли.{0,12}(ушли|отклонил))/],
  ['risk_profile',/(риск.?проф|консервативн|агрессивн|сбалансированн|допустим.{0,8}просад)/],
  ['fx_risk',/(валютн.{0,10}риск|юан.{0,25}(рубл|гарант|защит)|доллар.{0,20}рубл|валютн.{0,10}дол)/],
  ['capital_strategy',/(постро.{0,10}капитал|создать капитал|финансов.{0,10}свобод|капитал с нуля|богатств)/],
  ['income_growth',/(увелич.{0,10}доход|дополнит.{0,10}доход|подработ|заработ|монетиз)/],
  ['deposits_ru',/(вклад|депозит|накопительн.{0,10}счет|лестниц.{0,8}вклад|\bасв\b)/],
  ['money_market',/(денежн.{0,10}рынок|фонд.{0,10}ликвидн|\blqdt\b|\bsbmm\b)/],
  ['stocks_ru',/(российск.{0,10}акци|дивиденд|мосбирж|акци.{0,12}(сбер|лукойл|газпром))/],
  ['iis_tax_ru',/(иис|налог.{0,12}(инвест|вычет)|ндфл|инвестиц.{0,10}вычет)/]
 ];
 for(const [c,r] of rules)if(r.test(t))return {category:c,authority:'DETERMINISTIC'};
 return null;
}
function charFeatures(text){
 const words=String(text||'').toLowerCase().replace(/ё/g,'е').replace(/[^a-zа-я0-9]+/g,' ').trim().split(/\s+/).filter(Boolean);const out=new Map(),v=engine.model?.vocab||{},idf=engine.model?.idf||[];
 for(const w0 of words){const w=' '+w0+' ';for(let n=3;n<=4;n++)for(let i=0;i+n<=w.length;i++){const g=w.slice(i,i+n),id=v[g];if(id!==undefined)out.set(id,(out.get(id)||0)+1)}}
 let norm=0;for(const [id,c] of out){const x=(1+Math.log(c))*(idf[id]||1);out.set(id,x);norm+=x*x}norm=Math.sqrt(norm)||1;for(const [id,x] of out)out.set(id,x/norm);return out;
}
function wordFeatures(text){
 const m=engine.model||{},v=m.vocab||{},idf=m.idf||[],words=(String(text||'').toLowerCase().replace(/ё/g,'е').match(/[a-zа-я0-9%]+/g)||[]).filter(x=>x.length>1),counts=new Map();
 const grams=[];for(let i=0;i<words.length;i++){grams.push(words[i]);if(i+1<words.length)grams.push(words[i]+' '+words[i+1])}
 for(const g of grams){const id=v[g];if(id!==undefined)counts.set(id,(counts.get(id)||0)+1)}
 let norm=0;for(const [id,c] of counts){const x=(1+Math.log(c))*(idf[id]||1);counts.set(id,x);norm+=x*x}norm=Math.sqrt(norm)||1;for(const [id,x] of counts)counts.set(id,x/norm);return counts;
}
function dictionaryIntent(text){
 const t=String(text||'').toLowerCase().replace(/ё/g,'е'),hits=[];
 for(const [cat,m] of Object.entries(engine.domains||{})){
   for(const raw of (m.terms||[])){
     const q=String(raw).toLowerCase().replace(/ё/g,'е').trim();if(!q||q.length<3)continue;
     if(t.includes(q))hits.push({category:cat,score:q.length+q.split(/\s+/).length*3,term:q});
   }
 }
 if(!hits.length)return null;hits.sort((a,b)=>b.score-a.score);const h=hits[0];return {category:h.category,authority:'DOMAIN_AUTHORITY',margin:h.score-(hits[1]?.score||0),matched:h.term};
}
function learnedIntent(text){
 const m=engine.model;if(!m)return {category:'capital_strategy',authority:'FALLBACK'};const f=m.analyzer==='word'?wordFeatures(text):charFeatures(text);let best=-Infinity,second=-Infinity,cat=m.classes[0];
 for(let ci=0;ci<m.classes.length;ci++){let s=m.intercept[ci]||0,w=m.weights[ci]||{};for(const [id,x] of f){const a=w[String(id)];if(a!==undefined)s+=a*x}if(s>best){second=best;best=s;cat=m.classes[ci]}else if(s>second)second=s}
 return {category:cat,authority:'TRAINED_SGD',margin:best-second};
}
function learnedEvidence(text){
 const m=engine.model;if(!m)return null;const f=m.analyzer==='word'?wordFeatures(text):charFeatures(text),scores=[];
 for(let ci=0;ci<m.classes.length;ci++){let sc=m.intercept[ci]||0,w=m.weights[ci]||{};for(const [id,x] of f){const a=w[String(id)];if(a!==undefined)sc+=a*x}scores.push(sc)}
 const ids=scores.map((v,i)=>i).sort((a,b)=>scores[b]-scores[a]).slice(0,10),mx=scores[ids[0]]||0,out=new Float32Array(m.classes.length);let z=0;
 for(const i of ids){const e=Math.exp(Math.max(-30,Math.min(30,scores[i]-mx)));out[i]=e;z+=e}if(z)for(const i of ids)out[i]/=z;return out;
}
function historyFinanceCategories(){return engine.history.map(x=>x.category).filter(c=>c&&!String(c).startsWith('dialog_')&&engine.domains?.[c]).slice(-8)}
function latentReason(text,forcedCategory=null){
 if(!engine.latent)return null;const e=learnedEvidence(text);if(!e)return null;
 const classes=engine.model.classes,di=engine.latent.domainIndex||{};
 if(forcedCategory&&di[forcedCategory]!==undefined){for(let i=0;i<e.length;i++)e[i]*=.45;e[di[forcedCategory]]+=.55}
 for(const c of financeCandidates(text,4)){const i=di[c.category];if(i!==undefined)e[i]+=Math.min(.22,.02*c.score)}
 let sum=0;for(const x of e)sum+=Math.max(0,x);if(sum)for(let i=0;i<e.length;i++)e[i]=Math.max(0,e[i])/sum;
 const r=engine.latent.infer(e,historyFinanceCategories());engine.lastLatent=r;return r;
}
function latentIntent(text){
 const r=latentReason(text);if(!r?.candidates?.length)return null;if(String(r.candidates[0]?.category||'').startsWith('dialog_'))return null;const f=r.candidates.find(x=>!String(x.category).startsWith('dialog_'));if(!f)return null;
 const second=r.candidates.find(x=>x.category!==f.category&&!String(x.category).startsWith('dialog_'));
 return {category:f.category,authority:'LATENT_CQ',margin:f.prob-(second?.prob||0),latent:r};
}
function intent(text){const f=dictionaryFinanceIntent(text)||overrideIntent(text);if(f)return f;const d=directDialogueIntent(text);if(d)return {category:d,authority:'DIALOG_AUTHORITY'};return learnedIntent(text)}
function trigrams(s){const x=' '+String(s||'').toLowerCase().replace(/ё/g,'е').replace(/\s+/g,' ').trim()+' ',o=new Set();for(let i=0;i+3<=x.length;i++)o.add(x.slice(i,i+3));return o}
function buildSearch(){const docs=engine.kb?.records||[],df=new Map();let total=0;for(const r of docs){r.__tokens=tok(`${r.title||''} ${r.text||''}`);r.__tf=new Map();for(const t of r.__tokens)r.__tf.set(t,(r.__tf.get(t)||0)+1);for(const t of new Set(r.__tokens))df.set(t,(df.get(t)||0)+1);r.__tri=trigrams(`${r.title||''} ${r.text||''}`);total+=r.__tokens.length}engine.search={docs,df,avgdl:docs.length?total/docs.length:1}}
function bm25(cat,text,n=16){const q=tok(text),docs=(engine.byCat.get(cat)||engine.search.docs),N=engine.search.docs.length||1,k1=1.35,b=0.72,avg=engine.search.avgdl||1,out=[];for(const r of docs){let score=0,dl=r.__tokens?.length||1;for(const t of q){const tf=r.__tf?.get(t)||0;if(!tf)continue;const df=engine.search.df.get(t)||0,idf=Math.log(1+(N-df+0.5)/(df+0.5));score+=idf*(tf*(k1+1))/(tf+k1*(1-b+b*dl/avg))}if(r.kind==='rule')score+=.04;if(score>0)out.push({r,score})}return out.sort((a,b)=>b.score-a.score).slice(0,n)}
function fuzzy(cat,text,n=16){const q=trigrams(text),docs=(engine.byCat.get(cat)||engine.search.docs),out=[];for(const r of docs){const d=r.__tri||trigrams(`${r.title||''} ${r.text||''}`);let inter=0;for(const x of q)if(d.has(x))inter++;const union=q.size+d.size-inter,score=union?inter/union:0;if(score>0)out.push({r,score})}return out.sort((a,b)=>b.score-a.score).slice(0,n)}
function retrieve(cat,text,n=5){const lists=[bm25(cat,text,18),fuzzy(cat,text,18)],scores=new Map(),raw=new Map(),K=60;lists.forEach((list,li)=>list.forEach((x,i)=>{scores.set(x.r.id,(scores.get(x.r.id)||0)+1/(K+i+1));raw.set(x.r.id,(raw.get(x.r.id)||0)+(li===0?x.score:2*x.score))}));return [...scores].sort((a,b)=>(b[1]-a[1])||((raw.get(b[0])||0)-(raw.get(a[0])||0))).slice(0,n).map(([id,rrf])=>{const r=engine.search.docs.find(x=>x.id===id);return {...r,__rrf:rrf}})}
function transferDomains(cat,text,limit=5){
 const links=(engine.graph?.[cat]||[]),q=new Set(tok(text));
 return links.map(c=>{const m=engine.domains?.[c]||{},terms=tok(`${m.title||''} ${(m.terms||[]).join(' ')}`);let overlap=0;for(const x of terms)if(q.has(x))overlap++;return {category:c,title:m.title||c,score:overlap*3+(m.cluster===engine.domains?.[cat]?.cluster?1:0)}}).sort((a,b)=>b.score-a.score||a.category.localeCompare(b.category)).slice(0,limit);
}
function retrieveUnified(cat,text,n=7){
 const primary=retrieve(cat,text,Math.max(5,n)),linked=transferDomains(cat,text,4),scores=new Map(),rows=new Map(),K=40;
 const latentLinked=(engine.lastLatent?.candidates||[]).filter(x=>x.category!==cat&&!String(x.category).startsWith('dialog_')).slice(0,2).map(x=>({category:x.category,score:x.prob||0}));
 const add=(arr,mult,from)=>arr.forEach((r,i)=>{const id=r.id;scores.set(id,(scores.get(id)||0)+mult/(K+i+1));if(!rows.has(id))rows.set(id,{...r,__from:from})});
 add(primary,2.2,cat);linked.forEach((d,j)=>add(retrieve(d.category,text,3),1/(1+j*.25),d.category));latentLinked.forEach((d,j)=>add(retrieve(d.category,text,2),.55/(1+j*.35),d.category));
 return [...scores].sort((a,b)=>b[1]-a[1]).slice(0,n).map(([id,score])=>({...rows.get(id),__transferRrf:score}));
}
function domainCluster(cat){return engine.domains?.[cat]?.cluster||'core'}
function metrics(){return window.SinergyApp?.getMetrics?.()||{}}
function appState(){return window.SinergyApp?.getState?.()||{accounts:[],transactions:[],debts:[],goals:[],investments:[],assets:[],budgets:[]}}
function firstBottleneck(m,s){
 if(!s.accounts?.length)return ['NO_FINANCIAL_MAP','Добавьте реальные счета и стартовые остатки, затем импортируйте/внесите операции.',['accounts_count','transactions_count']];
 if((s.transactions||[]).length<3)return ['LOW_DATA_QUALITY','Сначала наполните финансовую карту минимум несколькими реальными операциями: без этого cash-flow и бюджет слишком неопределённы.',['transactions_count','accounts_count']];
 if((m.income||0)<=0&&(m.avgIncome||0)<=0)return ['NO_INCOME_SIGNAL','В учёте нет подтверждённого регулярного дохода: сначала проверьте полноту операций и устойчивый источник притока денег.',['income','avg_income','transactions_count']];
 if((m.income||0)>0&&(m.cashflow||0)<0)return ['NEGATIVE_CASHFLOW','Сначала вернуть месячный cash-flow в плюс: найти 1–3 крупнейшие повторяемые утечки или увеличить регулярный доход.',['cashflow','savings_rate','expense']];
 const highDebt=(s.debts||[]).some(d=>Number(d.apr||0)>=25);
 if(highDebt||Number(m.debtService||0)>30)return ['EXPENSIVE_DEBT','Защитить минимальный резерв и направить свободную дельту на самый дорогой долг; сравнить лавину и снежный ком.',['debt_service','liabilities','min_payments']];
 if((m.avgExpense||0)>0&&Number(m.reserveMonths||0)<1)return ['CRITICAL_LIQUIDITY','Сначала создать минимум один месяц ликвидного резерва: система слишком уязвима к любому сбою дохода.',['reserve_months','liquid','avg_expense']];
 if((m.avgExpense||0)>0&&Number(m.reserveMonths||0)<3)return ['LIQUIDITY_GAP','Довести ликвидный резерв до целевого уровня, не используя для этого волатильные активы.',['reserve_months','liquid','avg_expense']];
 if((m.income||0)>0&&Number(m.savingsRate||0)<15)return ['LOW_SAVINGS_RATE','Поднять норму сбережений: автоматизировать взнос и улучшить один из двух рычагов — доход или повторяемые расходы.',['savings_rate','cashflow','income']];
 const openGoal=(s.goals||[]).find(g=>Number(g.target||0)>Number(g.current||0));
 if(openGoal&&Number(m.cashflow||0)>0&&!s.investments?.length)return ['UNFUNDED_GOAL','Привяжите свободный денежный поток к ближайшей цели: сумма, срок, ежемесячный взнос и контроль отклонения.',['goal_gap','cashflow','savings_rate']];
 if(!(s.investments||[]).length&&Number(m.reserveMonths||0)>=3&&!highDebt)return ['NO_CAPITAL_ENGINE','После резерва и дорогих долгов запустить регулярный инвестиционный взнос по горизонту и риск-профилю.',['investments_count','savings_rate','net_worth']];
 const inv=(s.investments||[]).map(i=>Math.max(0,Number(i.currentValue??i.value??i.amount??0))),invTotal=inv.reduce((a,b)=>a+b,0),top=invTotal?Math.max(...inv,0)/invTotal:0;
 if(invTotal>0&&top>.60)return ['CONCENTRATION_RISK','Сначала проверить концентрацию: одна позиция превышает 60% инвестиционного контура. Оцените риск эмитента/актива и сценарий глубокой просадки.',['largest_position_share','portfolio_value','drawdown']];
 return ['OPTIMIZE_ALLOCATION','Система устойчива на базовом уровне: оптимизируйте аллокацию, цели, ребалансировку и рост взносов, не повышая риск автоматически.',['net_worth','savings_rate','reserve_months']];
}
function stateBlock(){const m=metrics(),s=appState();if(!s.accounts?.length&&!s.transactions?.length)return '';
 return `\n\nПо данным приложения сейчас: капитал ${money(m.netWorth)}, cash-flow месяца ${money(m.cashflow)}, норма сбережений ${pct(m.savingsRate)}, резерв ${formatNum(m.reserveMonths,1)} мес., долги ${money(m.liabilities)}.`;
}
function calc(text){
 const t=text.toLowerCase().replace(/\s/g,'');
 // Monthly contribution / years / annual rate: tolerant RU extraction.
 const nums=[...String(text).matchAll(/([\d\s]+(?:[.,]\d+)?)\s*(?:₽|руб|тенге|₸|kzt|р\b)?/gi)].map(x=>Number(x[1].replace(/\s/g,'').replace(',','.'))).filter(Number.isFinite);
 const years=Number((String(text).match(/(\d+(?:[.,]\d+)?)\s*(?:лет|года|год)/i)||[])[1]?.replace(',','.'));
 const rate=Number((String(text).match(/(\d+(?:[.,]\d+)?)\s*%/i)||[])[1]?.replace(',','.'));
 const monthly=Number((String(text).match(/(?:по|взнос|откладыв\w*)\s*([\d\s]+(?:[.,]\d+)?)/i)||[])[1]?.replace(/\s/g,'').replace(',','.')) || (nums.length?nums[0]:0);
 if(years>0&&monthly>0){const r=rate>0?rate/100/12:0,n=Math.round(years*12);const fv=r?monthly*((Math.pow(1+r,n)-1)/r):monthly*n;return `Расчёт сценария: взнос ${formatNum(monthly,2)} в месяц × ${years} лет${rate>0?` при условной доходности ${rate}% годовых`:''} → около ${formatNum(fv,0)} до налогов/комиссий и без поправки на инфляцию. Это сценарий, а не гарантированный результат.`}
 return '';
}
function cyberDecision(){const m=metrics(),s=appState(),[diagnosis,action,kpis]=firstBottleneck(m,s);return{engine:'V7.3 Cyber Executive',diagnosis,goal:'уменьшить первое значимое рассогласование финансовой системы',action,kpis,observation:{netWorth:Number(m.netWorth||0),cashflow:Number(m.cashflow||0),savingsRate:Number(m.savingsRate||0),reserveMonths:Number(m.reserveMonths||0),liabilities:Number(m.liabilities||0),debtService:Number(m.debtService||0)},feedback:'сравнить факт с ожидаемым эффектом на следующем контрольном окне',correction:'если KPI не улучшается — локализовать следующее первое узкое место, а не усиливать действие вслепую'}}
function authorityValidate(cat,decision,text){
 const m=metrics(),s=appState(),cluster=domainCluster(cat),constraints=[],latentOps=new Set((engine.lastLatent?.operators||[]).map(x=>x.operator)),timeSensitive=cat==='current_rates'||latentOps.has('temporal_refresh')||/(ставк|налог|закон|тариф|цена|доходност|доступн|санкц|курс)/i.test(String(text||''));
 const investmentClusters=new Set(['invest_math','bonds_adv','equity_adv','funds_adv','ru_cis','crypto_defi']);
 const highDebt=(s.debts||[]).some(d=>Number(d.apr||0)>=25)||Number(m.debtService||0)>30;
 if(investmentClusters.has(cluster)&&Number(m.reserveMonths||0)>0&&Number(m.reserveMonths||0)<1)constraints.push('До увеличения рыночного риска восстановить минимум один месяц ликвидного резерва.');
 if(investmentClusters.has(cluster)&&highDebt)constraints.push('Сравнить ожидаемую доходность после риска с гарантированной экономией от дорогого долга; дорогой долг является первым ограничением.');
 if(cluster==='crypto_defi'||latentOps.has('custody_check'))constraints.push('Ограничить размер позиции сценарием полной технической потери и отдельно учитывать bridge/smart-contract/custody риск.');
 if(timeSensitive)constraints.push('Числа и правила, меняющиеся со временем, должны быть перепроверены по актуальному первичному источнику перед действием.');
 if(!s.accounts?.length&&['cash_budget','debt_credit','invest_math','bonds_adv','equity_adv','funds_adv','life_goals','business_income'].includes(cluster))constraints.push('Сначала создать минимальную финансовую карту в приложении; без нее персональный KPI не верифицируется.');
 let revised=decision.action;if(constraints.length&&investmentClusters.has(cluster)&&(highDebt||Number(m.reserveMonths||0)<1))revised=constraints[0]+' После этого повторно рассчитать инвестиционное действие.';
 return {engine:'V7.2 Post-Action Validator',status:constraints.length?'CONSTRAINED':'VALIDATED',constraints,revisedAction:revised};
}
function jointDecision(cat,text){const cyber=cyberDecision(),transfer=transferDomains(cat,text,5),validation=authorityValidate(cat,cyber,text),latent=engine.lastLatent?{candidates:engine.lastLatent.candidates,operators:engine.lastLatent.operators,steps:engine.lastLatent.steps,convergence:engine.lastLatent.convergence,sparsity:engine.lastLatent.sparsity}:null;return {engine:'NEXUS V8 Unified Cognitive Loop',category:cat,cluster:domainCluster(cat),transfer,latent,cyber,validation,finalAction:validation.revisedAction||cyber.action}}


function plainText(s){
 return String(s||'')
  .replace(/[*#`_~]/g,'')
  .replace(/^[\s]*[•●▪◦‣]\s*/gm,'')
  .replace(/^[\s]*\d+[.)]\s+/gm,'')
  .replace(/\bV7\.[23]\b/gi,'')
  .replace(/\bSEARCH_RRF\b/gi,'')
  .replace(/\bBM25\b/gi,'')
  .replace(/\bcash[ -]?flow\b/gi,'денежный поток')
  .replace(/\bfeedback\b/gi,'обратная связь')
  .replace(/\bbridge\b/gi,'мост')
  .replace(/\bsmart-contract\b/gi,'смарт-контракт')
  .replace(/\s+([,.;:!?])/g,'$1')
  .replace(/\.{2,}/g,'.')
  .replace(/\s{2,}/g,' ')
  .replace(/\n[ \t]+/g,'\n')
  .trim();
}
function sentences(s){
 return plainText(s).split(/(?<=[.!?])\s+/).map(x=>x.trim()).filter(Boolean);
}
function lastContext(){
 const h=[...engine.history].reverse();
 const a=h.find(x=>x.role==='assistant'&&x.category&&!String(x.category).startsWith('dialog_'));
 const u=h.find(x=>x.role==='user'&&x.category&&!String(x.category).startsWith('dialog_'));
 return {
   category:engine.dialog.lastCategory||a?.category||u?.category||null,
   query:engine.dialog.lastQuery||u?.content||'',
   answer:engine.dialog.lastAnswer||a?.content||''
 };
}
function rememberStyle(text){
 const t=String(text||'').toLowerCase().replace(/ё/g,'е');
 if(/говори короче|ответь коротко|коротко|в двух словах/.test(t))engine.dialog.style='short';
 if(/подробно|глубже|детально|основательно/.test(t))engine.dialog.style='deep';
 if(/обычно|нормально|средне/.test(t))engine.dialog.style='normal';
 if(/проще|простыми словами|без терминов/.test(t))engine.dialog.simple=true;
 if(/можно сложнее|термины можно|не упрощай/.test(t))engine.dialog.simple=false;
}
function directDialogueIntent(text){
 const t=String(text||'').toLowerCase().replace(/ё/g,'е').trim();
 const wc=(t.match(/[a-zа-я0-9]+/g)||[]).length;
 const rules=[
  ['dialog_greeting',/^(привет|здравствуй|доброе утро|добрый день|добрый вечер|начнем|поговорим)[!. ]*$/],
  ['dialog_thanks',/^(спасибо|благодарю|отлично[,!. ]*спасибо|понятно[,!. ]*спасибо|хорошо[,!. ]*спасибо)[!. ]*$/],
  ['dialog_farewell',/^(пока|до свидания|до встречи|на сегодня все|закончим)[!. ]*$/],
  ['dialog_continue',/^(продолжай|дальше|еще|ещё|расскажи дальше|что дальше|продолжи)[?.! ]*$/],
  ['dialog_explain_more',/^(подробнее|глубже|объясни подробнее|раскрой мысль|разбери глубже)[?.! ]*$/],
  ['dialog_rephrase',/^(скажи иначе|перефразируй|другими словами|сформулируй иначе)[?.! ]*$/],
  ['dialog_simplify',/^(проще|объясни проще|не понял|без терминов|по простому|простыми словами)[?.! ]*$/],
  ['dialog_clarify',/^(что ты имеешь в виду|уточни|что значит|поясни)[?.! ]*$/],
  ['dialog_challenge',/^(ты уверен|это точно|проверь|сомневаюсь|а если ты ошибся)[?.! ]*$/],
  ['dialog_agreement',/^(да|согласен|верно|именно|так и есть|подходит)[!. ]*$/],
  ['dialog_disagreement',/^(нет|не согласен|не так|неверно|ты не понял)[!. ]*$/],
  ['dialog_summary',/^(подведи итог|резюмируй|что в итоге|суммируй|коротко итог)[?.! ]*$/],
  ['dialog_example',/^(приведи пример|дай пример|покажи пример|на примере)[?.! ]*$/],
  ['dialog_what_next',/^(что делать дальше|какой следующий шаг|что теперь|с чего начать|что первое)[?.! ]*$/],
  ['dialog_why',/^(а )?(почему|зачем|из-за чего|какая причина)[?.! ]*$/],
  ['dialog_how',/^(а )?(как именно|как это сделать|каким образом|как действовать)[?.! ]*$/],
  ['dialog_recall_context',/^(о чем мы говорили|напомни|что мы решили|вернись к прошлому)[?.! ]*$/],
  ['dialog_uncertainty',/^(не знаю|не уверен|не могу решить|не понимаю чего хочу)[?.! ]*$/],
  ['dialog_short_answer',/^(коротко|ответь коротко|в двух словах|без подробностей)[?.! ]*$/],
  ['dialog_deep_answer',/^(подробно|максимально подробно|глубокий разбор|разбери детально)[?.! ]*$/],
  ['dialog_meta_capability',/^(кто ты|что ты умеешь|как ты работаешь|ты локальный|что знаешь)[?.! ]*$/]
 ];
 for(const [c,r] of rules)if(r.test(t))return c;
 if(wc<=6&&/^(а )?если\s+[\d\s.,]+/.test(t))return 'dialog_number_change';
 if(wc<=7&&/^(а )?если(?:\s|$)/.test(t))return 'dialog_scenario_change';
 if(wc<=8&&/я имел в виду|поправка|точнее|не это/.test(t))return 'dialog_correction';
 if(wc<=9&&/говори проще|говори короче|без списков|без markdown|не используй термины/.test(t))return 'dialog_user_preference';
 return null;
}
function dictionaryFinanceIntent(text){
 const t=String(text||'').toLowerCase().replace(/ё/g,'е'),hits=[];
 for(const [cat,m] of Object.entries(engine.domains||{})){
   if(cat.startsWith('dialog_'))continue;
   for(const raw of (m.terms||[])){
     const q=String(raw).toLowerCase().replace(/ё/g,'е').trim();if(!q||q.length<3)continue;
     if(t.includes(q))hits.push({category:cat,score:q.length+q.split(/\s+/).length*3,term:q});
   }
 }
 if(!hits.length)return null;hits.sort((a,b)=>b.score-a.score);return {category:hits[0].category,authority:'DOMAIN_AUTHORITY',margin:hits[0].score-(hits[1]?.score||0),matched:hits[0].term};
}
function financeIntent(text){
 const dic=dictionaryFinanceIntent(text); if(dic){latentReason(text,dic.category);return dic}
 const det=overrideIntent(text); if(det){latentReason(text,det.category);return det}
 const lr=latentIntent(text); if(lr)return lr;
 const l=learnedIntent(text); if(l&&!String(l.category).startsWith('dialog_'))return l;
 const cleaned=String(text||'').replace(/^(а\s+)?(почему|зачем|подробнее|проще|продолжай|сравни|объясни|скажи|что если|а если)\s*/i,'');
 const det2=dictionaryFinanceIntent(cleaned)||overrideIntent(cleaned);if(det2)return det2;
 return null;
}

function financeCandidates(text,limit=4){
 const t=String(text||'').toLowerCase().replace(/ё/g,'е'),scores=new Map();
 const add=(c,n)=>scores.set(c,(scores.get(c)||0)+n);
 const fixed=[
  ['deposits_ru',/вклад\w*|депозит\w*|накопительн\w*\s+счет/],
  ['ofz',/офз|гособлигац/],
  ['bonds',/облигац\w*|купон\w*/],
  ['stocks_ru',/акци\w*|мосбирж/],
  ['gold',/золот\w*|gold/],
  ['money_market',/денежн\w*\s+рынок|фонд\w*\s+ликвидн/],
  ['crypto_investing',/крипт\w*|биткоин|ethereum|(?:^|\s)eth(?:\s|$)|(?:^|\s)btc(?:\s|$)/],
  ['funds_ru',/бпиф|биржев\w*\s+фонд/]
 ];
 fixed.forEach(([c,r])=>{if(r.test(t))add(c,20)});
 for(const [cat,m] of Object.entries(engine.domains||{})){
   if(cat.startsWith('dialog_'))continue;
   for(const raw of (m.terms||[])){
     const q=String(raw).toLowerCase().replace(/ё/g,'е').trim();
     if(q.length>=3&&t.includes(q))add(cat,Math.min(18,q.length));
   }
 }
 return [...scores.entries()].sort((a,b)=>b[1]-a[1]).slice(0,limit).map(([category,score])=>({category,score,title:engine.domains?.[category]?.title||category}));
}
function compareFinance(text){
 const cs=financeCandidates(text,4).filter((x,i,a)=>a.findIndex(y=>y.category===x.category)===i);
 if(cs.length<2)return null;
 const a=cs[0],b=cs.find(x=>x.category!==a.category);if(!b)return null;
 const ar=retrieveUnified(a.category,text,5).map(r=>plainText(r.text)).filter(Boolean);
 const br=retrieveUnified(b.category,text,5).map(r=>plainText(r.text)).filter(Boolean);
 const aFact=ar[0]||`у ${a.title} есть собственные требования к сроку, риску и ликвидности`;
 const bFact=br[0]||`у ${b.title} есть собственные требования к сроку, риску и ликвидности`;
 let tail='Выбор зависит прежде всего от срока, нужной ликвидности и того, готовы ли вы видеть рыночные колебания до момента использования денег.';
 if(new Set([a.category,b.category]).has('deposits_ru')&&new Set([a.category,b.category]).has('ofz'))tail='Вклад удобнее, когда важны простота, заранее известные банковские условия и отсутствие рыночной цены на экране. ОФЗ дают больше рыночной гибкости и могут выиграть при движении ставок, но цена до погашения меняется. Поэтому для короткого жёсткого горизонта сначала сравнивают срок и ликвидность, а не рекламную доходность.';
 return {text:plainText(`Здесь нет универсально лучшего варианта. ${a.title}: ${aFact} ${b.title}: ${bFact} ${tail}`),category:'dialog_compare',joint:null,meta:'LOCAL'};
}


function parseRuAmount(text){
 const m=/(\d[\d\s]*(?:[.,]\d+)?)\s*(тыс(?:яч[аиу]?)?|млн|миллион\w*|млрд|миллиард\w*)?/i.exec(String(text||''));
 if(!m)return null;
 let v=Number(m[1].replace(/\s/g,'').replace(',','.'));if(!Number.isFinite(v))return null;
 const u=(m[2]||'').toLowerCase();
 if(u.startsWith('тыс'))v*=1000;
 else if(u.startsWith('млн')||u.startsWith('миллион'))v*=1000000;
 else if(u.startsWith('млрд')||u.startsWith('миллиард'))v*=1000000000;
 return v;
}
function humanAction(s){
 let x=plainText(s).replace(/^Сначала устранить текущее ограничение:\s*/i,'').trim();
 const replacements=[
  [/^Сравнить\b/i,'Сравните'],[/^Защитить\b/i,'Защитите'],[/^Довести\b/i,'Доведите'],
  [/^Поднять\b/i,'Поднимите'],[/^Ограничить\b/i,'Ограничьте'],[/^Проверить\b/i,'Проверьте'],
  [/^Запустить\b/i,'Запустите'],[/^Создать\b/i,'Создайте'],[/^Добавить\b/i,'Добавьте'],
  [/^Направить\b/i,'Направьте'],[/^Восстановить\b/i,'Восстановите']
 ];
 for(const [r,b] of replacements)if(r.test(x)){x=x.replace(r,b);break}
 x=x.replace(/\bнаправить\b/gi,'направьте')
    .replace(/\bсравнить\b/gi,'сравните')
    .replace(/\bвосстановить\b/gi,'восстановите')
    .replace(/\bповторно рассчитать\b/gi,'пересчитайте')
    .replace(/\bзапустить\b/gi,'запустите')
    .replace(/\bпроверить\b/gi,'проверьте');
 return x;
}

function dialogueAnswer(kind,text){
 const ctx=lastContext(),cat=ctx.category;
 if(kind==='dialog_greeting')return 'Привет. Я здесь. Можем продолжить с ваших финансов, приложения или просто спокойно разобрать вопрос с нуля.';
 if(kind==='dialog_thanks')return 'Пожалуйста. Контекст этого разговора сохранён локально, поэтому можно продолжить с того же места без повторения исходных данных.';
 if(kind==='dialog_farewell')return 'Хорошо. На этом остановимся. Когда вернётесь, можно будет продолжить с текущего контекста.';
 if(kind==='dialog_smalltalk'){
   if(/запут|устал|пережив|тревож|напряг/i.test(text)){const m=metrics();return `Не будем пытаться решить всё сразу. По данным приложения полезнее начать с одной точки: сейчас денежный поток ${money(m.cashflow)}, резерв около ${formatNum(m.reserveMonths,1)} месяца, а долги ${money(m.liabilities)}. Давайте сначала разберём, что из этого сильнее всего давит на систему, и только потом перейдём к инвестициям или оптимизации.`}
   return 'Всё в рабочем режиме. Если хотите, можем без спешки разобрать одну конкретную финансовую задачу или вопрос по приложению.';
 }
 if(kind==='dialog_meta_capability')return 'Я NEXUS, локальный финансовый помощник внутри Синергия-Финанс. Я связываю знания о приложении, бюджете, долгах, капитале и инвестициях с фактическим состоянием ваших данных. Внутренний контур не требует OpenRouter или другого облачного языкового сервиса, но я не считаю себя безошибочным и для меняющихся ставок, правил и цен отделяю устойчивую логику от фактов, которые нужно обновлять.';
 if(kind==='dialog_user_preference'){rememberStyle(text);return engine.dialog.style==='short'?'Понял. Дальше буду отвечать короче, обычным русским текстом, без Markdown и искусственных списков.':'Понял. Буду держать естественный русский язык, связные абзацы и не использовать Markdown или механические списки.'}
 if(kind==='dialog_recall_context'){
   if(!ctx.query)return 'В текущем локальном диалоге пока нет содержательной темы, к которой можно вернуться.';
   return `Последняя содержательная тема была такой: ${plainText(ctx.query)}. Главный вывод я сформулировал так: ${sentences(ctx.answer).slice(0,2).join(' ')||'мы ещё не дошли до устойчивого вывода'}. Можем продолжить именно отсюда.`;
 }
 if(!cat){
   if(kind==='dialog_uncertainty')return 'Это нормально, когда вариантов слишком много. Давайте сузим задачу одним вопросом: вам сейчас важнее сохранить доступность денег, быстрее убрать долг или наращивать капитал на долгий срок?';
   return 'Мне нужен один содержательный ориентир из предыдущего вопроса. Скажите, о чём именно продолжить: о бюджете, долгах, капитале, инвестициях или работе приложения?';
 }
 const baseQuery=(ctx.query+' '+text).trim(),recs=retrieveUnified(cat,baseQuery,8),primary=recs.filter(r=>(r.__from||cat)===cat),extra=recs.filter(r=>(r.__from||cat)!==cat);
 const facts=[...primary,...extra].map(r=>plainText(r.text)).filter(Boolean);
 const joint=jointDecision(cat,baseQuery);
 if(kind==='dialog_continue'||kind==='dialog_explain_more'||kind==='dialog_deep_answer'){
   const body=facts.slice(kind==='dialog_deep_answer'?0:1,kind==='dialog_deep_answer'?4:3).join(' ');
   return `Продолжу с той же темы. ${body||facts[0]||'Главная логика остаётся прежней.'} Здесь важно не потерять причинную связь: ближайшее практическое действие сейчас — ${humanAction(joint.finalAction)}.`;
 }
 if(kind==='dialog_why'){
   const cause=facts.slice(0,2).join(' ');
   return `Потому что здесь работает такая связь: ${cause||'результат определяется не одним показателем, а ограничением всей финансовой системы.'} Поэтому предыдущий вывод меняется только тогда, когда меняется само ограничение или исходные данные.`;
 }
 if(kind==='dialog_how'||kind==='dialog_what_next'){
   return `Если перевести это в действие, начните с самого близкого ограничения: ${humanAction(joint.finalAction)}. После этого посмотрите, изменился ли ключевой показатель; если нет, NEXUS пересоберёт следующий шаг на новых данных.`;
 }
 if(kind==='dialog_simplify'||kind==='dialog_rephrase'){
   const f=facts[0]||'сначала нужно убрать главный фактор, который мешает финансовой системе двигаться к цели';
   return `Проще говоря, ${f.charAt(0).toLowerCase()+f.slice(1)} Смысл не в том, чтобы сделать больше действий, а в том, чтобы первым исправить то, что сейчас сильнее всего ограничивает результат.`;
 }
 if(kind==='dialog_summary'||kind==='dialog_short_answer'){
   return `Если сжать всё до сути: ${facts[0]||'главное ограничение уже определено'}. Ближайшее действие — ${humanAction(joint.finalAction)}.`;
 }
 if(kind==='dialog_example'){
   return `Например, если два человека имеют одинаковый доход, но у одного есть дорогой долг и нет резерва, а у другого резерв уже создан, одинаковая инвестиционная стратегия для них будет нелогичной. Для первого система сначала уменьшает дорогой долг и восстанавливает ликвидность, для второго уже можно обсуждать распределение капитала.`;
 }
 if(kind==='dialog_challenge'){
   return `Сомнение уместно. Мой вывод держится не на авторитете NEXUS, а на исходных условиях и найденных правилах. Сейчас ключевое допущение такое: ${facts[0]||'первое ограничение определено корректно'}. Если это условие неверно или изменилось, вывод нужно пересчитать, а не защищать прежний ответ.`;
 }
 if(kind==='dialog_disagreement'||kind==='dialog_correction'){
   return 'Понял. Я не буду держаться за прежний вывод. Учитываю вашу поправку как новую исходную предпосылку; сформулируйте её одной фразой с конкретным изменением, и я пересоберу расчёт, не сбрасывая остальной контекст.';
 }
 if(kind==='dialog_agreement')return `Хорошо. Тогда логичный следующий шаг — ${humanAction(joint.finalAction)}.`;
 if(kind==='dialog_scenario_change'||kind==='dialog_number_change'){
   const named=/(\d[\d\s]*(?:[.,]\d+)?)/.exec(String(text));
   if(named&&/долг/i.test(text)){
     const amount=parseRuAmount(text)??Number(named[1].replace(/\s/g,'').replace(',','.'));const apr=Number((ctx.query.match(/(\d+(?:[.,]\d+)?)\s*%/)||[])[1]?.replace(',','.'));
     return `Сумма ${formatNum(amount,0)} меняет масштаб задачи, но не сам принцип. ${apr?`Если ставка по этому долгу около ${formatNum(apr,1)}% годовых, стоимость долга остаётся высокой даже при небольшом остатке. `:''}Сначала сохраните минимальный резерв на непредвиденные расходы, затем сравните гарантированную экономию процентов от погашения с реалистичной доходностью альтернативы после риска и комиссий.`;
   }
   if(named&&!/(взнос|срок|ставк|доход|расход|цель|капитал|долг|сумм)/i.test(text))return `Сохраняю прежний сценарий и меняю только названное число. Но из короткой реплики неясно, что именно означает ${named[1].trim()}: взнос, стартовая сумма, срок, ставка или цель. Уточните один параметр, и я пересчитаю без сброса остальных условий.`;
   return naturalFinance(baseQuery,cat,{contextual:true}).text;
 }
 if(kind==='dialog_uncertainty')return `По этой теме выбор лучше сузить через одно главное ограничение. Сейчас оно выглядит так: ${humanAction(joint.finalAction)}. Если это не соответствует вашей реальной цели, скажите срок и насколько важно сохранить деньги доступными в любой момент.`;
 return naturalFinance(baseQuery,cat,{contextual:true});
}
function naturalFinance(text,forcedCat=null,opts={}){
 const it=forcedCat?{category:forcedCat,authority:'CONTEXT'}:(financeIntent(text)||intent(text));
 let cat=it?.category||'capital_strategy';
 if(String(cat).startsWith('dialog_'))cat=lastContext().category||'capital_strategy';
 const recs=retrieveUnified(cat,text,9),joint=jointDecision(cat,text),m=metrics(),s=appState();
 const primary=recs.filter(r=>(r.__from||cat)===cat).slice(0,4);
 const transferred=recs.filter(r=>(r.__from||cat)!==cat).slice(0,2);
 const facts=[...primary,...transferred].map(r=>plainText(r.text)).filter(Boolean);
 const q=String(text||'').toLowerCase().replace(/ё/g,'е');
 const asksWhy=/(почему|зачем)/.test(q), asksHow=/(^|\s)как(?:\s|$)|что делать/.test(q);
 let paras=[];
 if(cat==='calculator'||/посчитай|рассчитай/i.test(text)){const c=calc(text);if(c)paras.push(plainText(c));}
 if(facts.length){
   let first=facts[0];
   if(asksWhy)paras.push(`Причина в следующем: ${first.charAt(0).toLowerCase()+first.slice(1)}`);
   else if(asksHow)paras.push(`Если говорить практически, ${first.charAt(0).toLowerCase()+first.slice(1)}`);
   else paras.push(`Если смотреть по сути, ${first.charAt(0).toLowerCase()+first.slice(1)}`);
   if(engine.dialog.style!=='short'&&facts[1])paras.push(facts.slice(1,engine.dialog.style==='deep'?4:3).join(' '));
 }
 if((s.accounts?.length||s.transactions?.length)&&!String(cat).startsWith('dialog_')){
   const obs=`По данным приложения сейчас чистый капитал ${money(m.netWorth)}, месячный денежный поток ${money(m.cashflow)}, норма сбережений ${pct(m.savingsRate)} и резерв примерно ${formatNum(m.reserveMonths,1)} месяца.`;
   if(engine.dialog.style!=='short')paras.push(obs);
 }
 const action=humanAction(joint.finalAction);
 if(action)paras.push(`Поэтому ближайшее разумное действие сейчас — ${action.charAt(0).toLowerCase()+action.slice(1)}`);
 if(joint.validation.constraints?.length){
   const cs=joint.validation.constraints.map(plainText).filter(Boolean);
   if(cs.length)paras.push(`Есть важное ограничение: ${cs.join(' ')}`);
 }
 const investmentClusters=new Set(['invest_math','bonds_adv','equity_adv','funds_adv','ru_cis','crypto_defi']);
 if(investmentClusters.has(domainCluster(cat))&&/(ставк|налог|закон|тариф|цена|доходност|санкц|курс|сейчас|сегодня)/i.test(text)){
   paras.push('Если решение зависит от текущей ставки, цены, закона или доступности инструмента, перед сделкой нужно перепроверить именно этот меняющийся факт по актуальному первичному источнику.');
 }
 let out=paras.filter(Boolean).join('\n\n');
 if(!out)out='Я понял вопрос, но локальной базе не хватает уверенного основания для конкретного вывода. Сформулируйте цель, срок и главное ограничение, и я сузлю решение.';
 if(engine.dialog.simple){
   const ss=sentences(out);out=ss.slice(0,engine.dialog.style==='deep'?5:3).join(' ');
 }
 return {text:plainText(out),category:cat,joint,meta:'LOCAL'};
}
function composeNatural(text){
 rememberStyle(text);
 if(/(сравни|что лучше|что важнее|в чем разница|чем отличается)/i.test(String(text))||/\S+\s+или\s+\S+/i.test(String(text))){const cmp=compareFinance(text);if(cmp){engine.dialog.lastCategory=financeCandidates(text,2)[0]?.category||engine.dialog.lastCategory;engine.dialog.lastQuery=text;engine.dialog.lastAnswer=cmp.text;engine.dialog.turn++;return cmp}}
 const finance=financeIntent(text);
 const dialog=directDialogueIntent(text);
 const last=lastContext();
 let chosenDialog=dialog;
 if(!chosenDialog){
   const l=learnedIntent(text);
   if(l&&String(l.category).startsWith('dialog_')&&!finance)chosenDialog=l.category;
 }
 // A substantive finance query wins over conversational framing. A short follow-up keeps context.
 if(finance&&!(dialog&&((String(text).match(/[a-zа-я0-9]+/gi)||[]).length<=8)&&last.category)){
   const a=naturalFinance(text,finance.category);
   engine.dialog.lastCategory=a.category;engine.dialog.lastQuery=text;engine.dialog.lastAnswer=a.text;engine.dialog.turn++;
   return a;
 }
 if(chosenDialog){
   const ans=dialogueAnswer(chosenDialog,text);
   if(last.category&&['dialog_continue','dialog_explain_more','dialog_rephrase','dialog_simplify','dialog_summary','dialog_short_answer','dialog_deep_answer','dialog_example','dialog_what_next','dialog_why','dialog_how','dialog_challenge','dialog_agreement','dialog_scenario_change','dialog_number_change','dialog_uncertainty'].includes(chosenDialog)){
     engine.dialog.lastCategory=last.category;
   }
   engine.dialog.lastAnswer=ans;engine.dialog.turn++;
   return {text:plainText(ans),category:chosenDialog,joint:null,meta:'LOCAL'};
 }
 const a=naturalFinance(text,null);
 engine.dialog.lastCategory=a.category;engine.dialog.lastQuery=text;engine.dialog.lastAnswer=a.text;engine.dialog.turn++;
 return a;
}

function compose(text){
 const it=intent(text),cat=it.category,recs=retrieveUnified(cat,text,8),joint=jointDecision(cat,text),m=metrics(),s=appState();let lines=[];
 const primary=recs.filter(r=>(r.__from||cat)===cat).slice(0,4),transferred=recs.filter(r=>(r.__from||cat)!==cat).slice(0,3);
 lines.push(`NEXUS V8.0 · UNIFIED RECURRENT-LATENT\nДомен: ${cat} · слой: ${domainCluster(cat)} · ${it.authority}`);
 if(primary.length)lines.push(`V7.2 Logic Authority · SEARCH_RRF\nИсточники: ${primary.map(r=>r.id).join(', ')}\n${primary.map((r,i)=>`${i+1}. ${r.text}`).join('\n')}`);
 if(transferred.length)lines.push(`L3 Transfer Mesh · перенос знаний\nСвязанные домены: ${[...new Set(transferred.map(r=>r.__from))].join(', ')}\n${transferred.map(r=>`• [${r.__from}] ${r.text}`).join('\n')}`);
 if(cat==='calculator'||/посчитай|рассчитай/i.test(text)){const c=calc(text);if(c)lines.push(c)}
 lines.push(`V7.3 Cyber Executive\n• Диагноз: ${joint.cyber.diagnosis}\n• Цель: ${joint.cyber.goal}\n• Действие: ${joint.finalAction}\n• KPI: ${joint.cyber.kpis.join(', ')}\n• Feedback: ${joint.cyber.feedback}`);
 lines.push(`V7.2 Post-Action Verification: ${joint.validation.status}${joint.validation.constraints.length?'\n'+joint.validation.constraints.map(x=>'• '+x).join('\n'):''}`);
 if(['stocks_ru','funds_ru','ofz','bonds','gold','portfolio','risk_profile','crypto_investing','broker_selection','sanctions_infra','kazakhstan_finance','cis_finance','deposits_ru','money_market','inflation_real_return','diversification','liquidity_management','bond_duration','credit_quality','dividend_strategy','valuation_basics','behavioral_finance','portfolio_stress','drawdown_risk','insurance_risk','mortgage','retirement_planning','tax_planning','asset_protection','asset_allocation','expected_return','yield_curve','bond_ladder','earnings_quality','gold_funds','ruble_risk','cny_instruments','stablecoin_risk','bridge_risk'].includes(cat))lines.push('Важно: это образовательная логика, а не индивидуальная инвестиционная рекомендация. Для конкретного действия проверьте актуальные цены, условия, ограничения и официальные документы на дату сделки.');
 lines.push(stateBlock());
 return {text:lines.filter(Boolean).join('\n\n').replace(/\n\n\n+/g,'\n\n'),category:cat,joint,meta:`V8.0 · 180D · RECURRENT_LATENT · TRANSFER_MESH · SEARCH_RRF/BM25/FUZZY · LOCAL`};
}
function initEngine(){
 try{const k=window.NEXUS_FINANCE_KB,m=window.NEXUS_FINANCE_ROUTER,lm=window.NEXUS_LATENT_CQ;if(!k||!m)throw Error('local NEXUS assets missing');engine.kb=k;engine.model=m;engine.domains=k.domains||{};engine.graph=k.domainGraph||{};if(lm&&window.NexusLatentCQRuntime)engine.latent=window.NexusLatentCQRuntime.create(lm);for(const r of k.records){if(!engine.byCat.has(r.category))engine.byCat.set(r.category,[]);engine.byCat.get(r.category).push(r)}buildSearch();engine.ready=true;const st=$('#nexusStatus');if(st){st.textContent='LOCAL · READY';st.classList.add('ok')}const ds=$('#nexusDatasetStats');if(ds){const tr=k.manifest?.training||{};ds.textContent=`${(tr.sourceCorpusExamples||0).toLocaleString('ru-RU')} текстовых примеров · ${tr.categories||0} доменов · ${tr.kbRecords||0} знаний · recurrent latent ${tr.latentHiddenSize||0}D · база 17.08.2026`}}catch(e){console.error('NEXUS init',e);const st=$('#nexusStatus');if(st)st.textContent='LOCAL ERROR';}
}
function send(text){text=String(text||'').trim();if(!text)return;if(!engine.ready){window.SinergyApp?.toast?.('NEXUS ещё загружает локальную базу');return}append('user',text);const t0=performance.now();const a=composeNatural(text);const ms=Math.max(1,Math.round(performance.now()-t0));engine.history.push({role:'user',content:text,category:a.category});append('assistant',a.text,'');engine.history.push({role:'assistant',content:a.text,category:a.category});if(engine.latent&&engine.lastLatent?.state){const lc=String(a.category||'').startsWith('dialog_')?(engine.dialog.lastCategory||null):a.category;if(lc)engine.latent.remember(engine.lastLatent.state,lc)}saveHist();const d=$('#nexusLastDecision');if(d)d.textContent=`Локальный диалог · ${ms} мс · скрытое уточнение ${engine.lastLatent?.steps||0}× · без сети`}
function bind(){loadHist();renderHist();initEngine();$('#nexusChatForm')?.addEventListener('submit',e=>{e.preventDefault();const i=$('#nexusPrompt'),v=i?.value||'';if(i)i.value='';send(v)});document.querySelectorAll('[data-nexus-prompt]').forEach(b=>b.addEventListener('click',()=>send(b.dataset.nexusPrompt)));$('#nexusAnalyzeMyFinance')?.addEventListener('click',()=>send('Разбери мои финансы в приложении: найди первое узкое место и дай кибернетический план действий с KPI.'));$('#nexusClear')?.addEventListener('click',()=>{engine.history=[];engine.latent?.reset?.();engine.lastLatent=null;saveHist();renderHist()});}
window.NexusFinance={ask:send,intent,compose:composeNatural,composeRaw:compose,search:(category,text,n=5)=>retrieveUnified(category,text,n),searchLocal:(category,text,n=5)=>retrieve(category,text,n),transfer:(category,text,n=5)=>transferDomains(category,text,n),cyber:cyberDecision,joint:jointDecision,validate:authorityValidate,getManifest:()=>engine.kb?.manifest||null,latent:(text)=>{const r=latentReason(text);return r?{candidates:r.candidates,operators:r.operators,steps:r.steps,convergence:r.convergence,sparsity:r.sparsity}:null}};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',bind);else bind();
})();
