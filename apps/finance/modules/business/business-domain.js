/* SYNERGY NEXT 2.1 — direct integration with original Business Capital v1.2 pure engines. */
(function(root,factory){const api=factory(root.BusinessCapitalFamilyKernel || (typeof require==='function'?require('./family-kernel-v4.js'):null),root.BusinessCapitalConsolidationEngine || (typeof require==='function'?require('./consolidation-engine-v1.js'):null));if(typeof module==='object'&&module.exports)module.exports=api;root.SynergyBusiness=api;})(typeof globalThis!=='undefined'?globalThis:this,function(K,E){
'use strict';
if(!K||!E)throw Error('Missing Business Capital original engines');
const clone=x=>JSON.parse(JSON.stringify(x));
const uuid=p=>p+'_'+(typeof crypto!=='undefined'&&crypto.randomUUID?crypto.randomUUID():Date.now()+'_'+Math.random().toString(36).slice(2));
const num=v=>Number.isFinite(Number(v))?Number(v):0;
function ensure(state){
  if(!state||state.schema!==2)throw Error('Expected NEXT schema 2 ledger');
  if(!state.familyTwin){let raw={...clone(state),schema:3};let mig=K.migrateStateV3ToV4(raw,{sourceAppVersion:'SYNERGY NEXT 2.1'});state.familyTwin=mig.familyTwin;}
  else {const normal=K.normalizeV4({...clone(state),schema:4});state.familyTwin=normal.familyTwin;}
  const t=state.familyTwin; t.persons=t.persons||[];t.households=t.households||[];t.families=t.families||[];
  if(!t.persons.length){t.persons.push({id:'person_primary',displayName:state.profile.name||'Владелец',primary:true,personType:'NATURAL_PERSON',legacyRole:'owner',lifeStage:'ADULT',source:{kind:'USER_CREATED'}});t.primaryPersonId=t.persons[0].id;}
  if(!t.households.length)t.households.push({id:'household_primary',name:'Домохозяйство',memberPersonIds:t.persons.map(x=>x.id),reportingCurrency:state.profile.currency,status:'ACTIVE'});
  if(!t.families.length)t.families.push({id:'family_primary',name:'Семья',personIds:t.persons.map(x=>x.id),householdIds:[t.households[0].id],status:'ACTIVE'});
  t.meta=t.meta||{};
  if(!state.businessProfile){state.businessProfile=E.normalizeProfile({familyId:t.families[0].id,reportingCurrency:state.profile.currency}, {...state,familyTwin:t});}
  return state;
}
function view(state){ // Original engine expects all monetary values in a common reporting currency.
  const s=clone(state);const base=s.profile.currency;const rates=s.profile.fx||{};if(s.portfolioPro&&typeof globalThis!=='undefined'&&globalThis.SynergyPortfolio){s.investments=s.investments.filter(i=>i._source!=='portfolio-pro'&&i.origin!=='PORTFOLIO_PRO_V5');s.investments.push(...globalThis.SynergyPortfolio.projections(s));}
  const needed=new Set([...s.accounts.map(a=>a.currency||base),...s.transactions.map(t=>t.currency||base),...s.assets.map(a=>a.currency||base),...s.debts.map(a=>a.currency||base),...s.investments.map(a=>a.currency||base)]);
  const missing=[...needed].filter(c=>c!==base&&!(Number(rates[c])>0));
  if(missing.length)throw Error('Для консолидации укажите курс к '+base+': '+missing.join(', '));
  const cv=(a,c)=>num(a)* (c===base?1:Number(rates[c]));
  for(const a of s.accounts)a.openingBalance=cv(a.openingBalance,a.currency||base);
  for(const t of s.transactions){const account=s.accounts.find(a=>a.id===t.accountId);const cur=t.currency||account?.currency||base;if(account&&cur!==(account.currency||base))throw Error('Операция '+t.id+' имеет валюту, отличную от валюты счёта');t.amount=cv(t.amount,cur);t.baseAmount=t.amount;if(t.type==='transfer')t.toBaseAmount=t.amount;}
  for(const a of s.assets)a.value=cv(a.value,a.currency||base);
  for(const a of s.debts)a.balance=cv(a.balance,a.currency||base);
  for(const a of s.investments)a.currentPrice=cv(a.currentPrice,a.currency||base);
  s.profile.fxRates={[base]:1};s.profile.currency=base;s.schema=4;
  return s;
}
function report(state,mode='FAMILY_STANDALONE',from='',to=''){
  ensure(state);const p=E.normalizeProfile(state.businessProfile,state);
  const current={...p,businessDefaultTreatment:mode==='ECONOMIC_GROUP'?'FULL_CONSOLIDATION':p.businessDefaultTreatment};
  return E.buildReport(view(state),current,{scope:mode,from,to});
}
function addPerson(s,{name,role='adult',relationship='NONE'}){ensure(s);if(!String(name||'').trim())throw Error('Укажите имя');const t=s.familyTwin,id=uuid('person');const p={id,displayName:name.trim(),personType:'NATURAL_PERSON',primary:false,legacyRole:role,lifeStage:role==='child'?'CHILD':'ADULT',citizenships:[],taxResidencies:[],residenceCountries:[],source:{kind:'USER_CREATED'},createdAt:new Date().toISOString()};t.persons.push(p);t.families[0].personIds.push(id);t.households[0].memberPersonIds.push(id);if(relationship!=='NONE')t.relationships.push({id:uuid('rel'),fromPersonId:t.primaryPersonId,toPersonId:id,type:relationship,legalStatus:'USER_DECLARED',economicStatus:'ACTIVE',source:{kind:'USER_DECLARED'}});return p}
function addBusiness(s,{name,jurisdiction='UNKNOWN',legalId='',personId='',share=100}){ensure(s);if(!String(name||'').trim())throw Error('Укажите название бизнеса');const t=s.familyTwin;if(!t.persons.some(p=>p.id===personId))throw Error('Выберите владельца');let pct=num(share);if(!(pct>=0&&pct<=100))throw Error('Доля 0–100%');const b={id:uuid('business'),name:name.trim(),legalEntityId:legalId||null,jurisdiction,ownerInterests:[{personId,sharePct:pct}],accountRefs:[],assetRefs:[],liabilityRefs:[],status:'ACTIVE',valuationMethod:null,valuation:null};t.businesses.push(b);return b}
function own(s,{kind,id,regime='UNKNOWN',ownerIds=[],shares=[],businessId=''}){ensure(s);const t=s.familyTwin;const map={ACCOUNT:'accounts',ASSET:'assets',INVESTMENT:'investments',DEBT:'debts'};if(!map[kind]||!s[map[kind]].some(x=>x.id===id))throw Error('Объект не найден');if(!['PERSONAL','JOINT_MARITAL','SHARED_FRACTIONAL','CHILD_OWNED','BUSINESS_OWNED','TRUST_OR_CUSTODIAL','OTHER','UNKNOWN'].includes(regime))throw Error('Неизвестный режим владения');if(regime!=='UNKNOWN'&&regime!=='BUSINESS_OWNED'&&!ownerIds.length)throw Error('Укажите владельца');if(regime==='PERSONAL'&&ownerIds.length!==1)throw Error('Личная собственность — один владелец');if(regime==='CHILD_OWNED'&&(ownerIds.length!==1||!t.persons.some(p=>p.id===ownerIds[0]&&(p.lifeStage==='CHILD'||p.legacyRole==='child'))))throw Error('Выберите одного ребёнка');if(['JOINT_MARITAL','SHARED_FRACTIONAL'].includes(regime)&&ownerIds.length<2)throw Error('Выберите минимум двух владельцев');if(ownerIds.some(o=>!t.persons.some(p=>p.id===o)))throw Error('Владелец не найден');if(regime==='BUSINESS_OWNED'&&!t.businesses.some(b=>b.id===businessId))throw Error('Выберите бизнес');
 if(kind==='DEBT'){
   let p=t.legacyBindings.debtResponsibility.find(x=>x.debtId===id);if(!p){p={debtId:id};t.legacyBindings.debtResponsibility.push(p)}Object.assign(p,{responsibilityStatus:regime==='UNKNOWN'?'UNKNOWN':'CONFIRMED',legalBorrowerPersonIds:regime==='BUSINESS_OWNED'?[]:ownerIds,guarantorPersonIds:[],businessRelated:regime==='BUSINESS_OWNED',source:'USER_CONFIRMED'});
   for(const b of t.businesses)b.liabilityRefs=b.liabilityRefs.filter(x=>x!==id);if(regime==='BUSINESS_OWNED')t.businesses.find(b=>b.id===businessId).liabilityRefs.push(id);return p;
 }
 let p=t.ownershipProfiles.find(x=>x.subjectType===kind&&x.subjectId===id);if(!p){p={id:uuid('ownership'),subjectType:kind,subjectId:id,sourceOfFunds:[],supportingDocuments:[]};t.ownershipProfiles.push(p)}
 const portions=regime==='SHARED_FRACTIONAL'?shares.map((x,i)=>({personId:ownerIds[i],sharePct:num(x)})):ownerIds.map(x=>({personId:x,sharePct:100/ownerIds.length}));if(regime==='SHARED_FRACTIONAL'&&Math.abs(portions.reduce((a,b)=>a+b.sharePct,0)-100)>.01)throw Error('Доли должны составлять 100%');
 Object.assign(p,{ownershipStatus:regime==='UNKNOWN'?'UNKNOWN':'CONFIRMED',legalRegime:regime,registeredOwnerPersonIds:regime==='BUSINESS_OWNED'?[]:ownerIds,economicShares:regime==='BUSINESS_OWNED'?[]:portions,ownershipConfidence:regime==='UNKNOWN'?null:1});
 if(kind==='ACCOUNT'||kind==='ASSET'){
 const field=kind==='ACCOUNT'?'accountRefs':'assetRefs';for(const b of t.businesses)b[field]=b[field].filter(x=>x!==id);if(regime==='BUSINESS_OWNED')t.businesses.find(b=>b.id===businessId)[field].push(id);
 }
 if(kind==='INVESTMENT'){let q=t.legacyBindings.investmentOwnership.find(x=>x.investmentId===id);if(!q){q={investmentId:id};t.legacyBindings.investmentOwnership.push(q)}Object.assign(q,{ownershipStatus:p.ownershipStatus,ownerType:regime==='BUSINESS_OWNED'?'BUSINESS':'PERSON',ownerIds:regime==='BUSINESS_OWNED'?[businessId]:ownerIds,source:'USER_CONFIRMED'});}
 return p;
}
function confirmDebt(s,{id,borrowers=[],guarantors=[],businessId=''}){ensure(s);const t=s.familyTwin;if(!s.debts.some(d=>d.id===id))throw Error('Долг не найден');if([...borrowers,...guarantors].some(id=>!t.persons.some(p=>p.id===id)))throw Error('Неизвестный участник');if(businessId&&!t.businesses.some(b=>b.id===businessId))throw Error('Бизнес не найден');const refs=t.legacyBindings.debtResponsibility;let b=refs.find(x=>x.debtId===id);if(!b){b={debtId:id};refs.push(b)}Object.assign(b,{responsibilityStatus:(borrowers.length||guarantors.length||businessId)?'CONFIRMED':'UNKNOWN',legalBorrowerPersonIds:borrowers,guarantorPersonIds:guarantors,householdId:borrowers.length?t.households[0]?.id||null:null,businessRelated:!!businessId,source:'USER_CONFIRMED'});for(const b of t.businesses)b.liabilityRefs=b.liabilityRefs.filter(x=>x!==id);if(businessId)t.businesses.find(b=>b.id===businessId).liabilityRefs.push(id);return b}
function classify(s,{transactionId,nature='AUTO',businessId=''}){ensure(s);if(!s.transactions.some(x=>x.id===transactionId))throw Error('Операция не найдена');if(!E.NATURES.includes(nature))throw Error('Неизвестная классификация');if(businessId&&!s.familyTwin.businesses.some(b=>b.id===businessId))throw Error('Бизнес не найден');let c=s.businessProfile.transactionClassifications.find(x=>x.transactionId===transactionId);if(!c){c={transactionId};s.businessProfile.transactionClassifications.push(c)}c.nature=nature;c.businessId=businessId||null;return c}
function unresolved(s){ensure(s);const t=s.familyTwin,res=[];for(const [kind,key] of [['ACCOUNT','accounts'],['ASSET','assets'],['INVESTMENT','investments']])for(const x of s[key])if(!t.ownershipProfiles.some(y=>y.subjectType===kind&&y.subjectId===x.id&&y.ownershipStatus==='CONFIRMED'))res.push({kind,id:x.id,name:x.name||x.symbol||x.id});for(const x of s.debts)if(!t.legacyBindings.debtResponsibility.some(y=>y.debtId===x.id&&y.responsibilityStatus==='CONFIRMED'))res.push({kind:'DEBT',id:x.id,name:x.name||x.id});return res}
return {ensure,view,report,addPerson,addBusiness,own,confirmDebt,classify,unresolved,K,E};
});
