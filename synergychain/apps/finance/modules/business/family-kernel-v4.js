(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports) module.exports=api;
  root.BusinessCapitalFamilyKernel=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';

  const SCHEMA_VERSION=4;
  const SCHEMA_ID='business-capital-family-twin-v4';
  const clone=v=>v==null?v:JSON.parse(JSON.stringify(v));
  const arr=v=>Array.isArray(v)?v:[];
  const obj=v=>v&&typeof v==='object'&&!Array.isArray(v)?v:{};
  const text=v=>String(v??'').trim();
  const num=v=>Number.isFinite(Number(v))?Number(v):0;
  const nowIso=()=>new Date().toISOString();
  const UNKNOWN='UNKNOWN';

  function fnv1a(value){
    const s=typeof value==='string'?value:JSON.stringify(value);
    let h=0x811c9dc5;
    for(let i=0;i<s.length;i++){
      h^=s.charCodeAt(i);
      h=Math.imul(h,0x01000193)>>>0;
    }
    return h.toString(16).padStart(8,'0');
  }

  function collectionFingerprint(state){
    const keys=['accounts','transactions','assets','debts','investments','budgets','goals','imports','recurring','historySnapshots'];
    const out={};
    for(const key of keys) out[key]={count:arr(state?.[key]).length,hash:fnv1a(arr(state?.[key]))};
    return out;
  }

  function primaryPersonIdFromLegacy(raw){
    const members=arr(raw?.household?.members);
    const owner=members.find(m=>m&&m.role==='owner'&&m.id);
    return owner?.id||'person_primary';
  }

  function memberToPerson(member,isPrimary=false){
    return {
      id:text(member.id)||`legacy_member_${fnv1a(member)}`,
      displayName:text(member.name)||'Без имени',
      personType:'NATURAL_PERSON',
      primary:isPrimary,
      legacyRole:text(member.role)||UNKNOWN,
      legacyContributionSharePct:Number.isFinite(Number(member.share))?Number(member.share):null,
      accent:text(member.accent)||null,
      citizenships:[],
      taxResidencies:[],
      residenceCountries:[],
      lifeStage:UNKNOWN,
      humanCapitalProfileId:null,
      privacyProfileId:null,
      source:{kind:'LEGACY_HOUSEHOLD_MEMBER',legacyMemberId:text(member.id)||null},
      createdAt:null,
      updatedAt:null
    };
  }

  function createPrimaryFromProfile(profile,id='person_primary'){
    return {
      id,
      displayName:text(profile?.name)||'Пользователь',
      personType:'NATURAL_PERSON',
      primary:true,
      legacyRole:'owner',
      legacyContributionSharePct:null,
      accent:null,
      citizenships:[],taxResidencies:[],residenceCountries:[],
      lifeStage:UNKNOWN,humanCapitalProfileId:null,privacyProfileId:null,
      source:{kind:'LEGACY_PROFILE',legacyMemberId:null},
      createdAt:null,updatedAt:null
    };
  }

  function createEmptyFamilyTwin(options={}){
    const createdAt=options.createdAt||nowIso();
    const primaryId=options.primaryPersonId||'person_primary';
    const primary=options.includePrimary===false?[]:[createPrimaryFromProfile({name:options.profileName||'Пользователь'},primaryId)];
    return {
      schema:SCHEMA_VERSION,
      schemaId:SCHEMA_ID,
      status:'ACTIVE',
      primaryPersonId:primary.length?primaryId:null,
      persons:primary,
      relationships:[],
      households:[],
      families:[],
      businesses:[],
      ownershipProfiles:[],
      obligations:[],
      sinkingFunds:[],
      goalFunding:[],
      entitlements:[],
      familyLoans:[],
      remittances:[],
      protectionPolicies:[],
      lifeEvents:[],
      scenarios:[],
      consents:[],
      accessGrants:[],
      humanCapitalProfiles:[],
      countryContexts:[],
      legacyBindings:{
        accountOwnership:[],assetOwnership:[],debtResponsibility:[],investmentOwnership:[],portfolioOwnership:[],
        transactionAttribution:[],recurringAttribution:[],budgetOwnership:[],goalOwnership:[]
      },
      migration:{
        sourceSchema:null,sourceAppVersion:null,migratedAt:null,
        strategy:'NON_DESTRUCTIVE_OVERLAY',financialFingerprintBefore:null,financialFingerprintAfter:null,
        warnings:[]
      },
      meta:{createdAt,updatedAt:createdAt}
    };
  }

  function normalizeScope(scope){
    if(scope==='personal')return 'PERSONAL';
    if(scope==='shared')return 'HOUSEHOLD_SHARED';
    return UNKNOWN;
  }

  function migrateStateV3ToV4(input,options={}){
    const raw=clone(obj(input));
    if(Number(raw.schema)>=4&&raw.familyTwin&&Number(raw.familyTwin.schema)>=4){
      return normalizeV4(raw);
    }

    const before=collectionFingerprint(raw);
    const members=arr(raw?.household?.members).filter(Boolean);
    let primaryId=primaryPersonIdFromLegacy(raw);
    let persons=members.map(m=>memberToPerson(m,m.id===primaryId));
    if(!persons.length){
      primaryId='person_primary';
      persons=[createPrimaryFromProfile(raw.profile,primaryId)];
    } else if(!persons.some(p=>p.primary)) {
      // Do not guess which household member is the account owner.
      // Keep all legacy members and add an explicit profile person instead.
      primaryId='person_primary';
      persons.push(createPrimaryFromProfile(raw.profile,primaryId));
    }

    const householdId='household_legacy_primary';
    const familyId='family_legacy_primary';
    const memberIds=members.map(m=>text(m.id)).filter(Boolean);
    if(!memberIds.includes(primaryId)) memberIds.unshift(primaryId);

    const twin=createEmptyFamilyTwin({includePrimary:false,createdAt:raw?.meta?.createdAt||options.createdAt||nowIso()});
    twin.primaryPersonId=primaryId;
    twin.persons=persons;
    twin.households=[{
      id:householdId,
      name:'Основное домохозяйство',
      memberPersonIds:[...new Set(memberIds)],
      budgetMode:'LEGACY_SHARED_RATIO',
      sharedRatioPct:Number.isFinite(Number(raw?.household?.sharedRatio))?Number(raw.household.sharedRatio):null,
      reportingCurrency:text(raw?.profile?.currency)||'KZT',
      status:'ACTIVE',
      source:{kind:'LEGACY_HOUSEHOLD'},
      createdAt:raw?.meta?.createdAt||null
    }];
    twin.families=[{
      id:familyId,
      name:'Семья',
      personIds:[...new Set(memberIds)],
      householdIds:[householdId],
      status:'ACTIVE',
      source:{kind:'LEGACY_HOUSEHOLD'},
      createdAt:raw?.meta?.createdAt||null
    }];

    // Explicit legacy role does not prove marriage, parentage, guardianship or legal status.
    // Therefore relationships remain empty until the user confirms them.
    twin.relationships=[];

    twin.legacyBindings.accountOwnership=arr(raw.accounts).map(a=>({
      accountId:a.id,ownershipStatus:UNKNOWN,legalOwnerPersonIds:[],economicShares:[],householdId:null,source:'MIGRATION_UNKNOWN'
    }));
    twin.legacyBindings.assetOwnership=arr(raw.assets).map(a=>({
      assetId:a.id,ownershipStatus:UNKNOWN,ownershipProfileId:null,source:'MIGRATION_UNKNOWN',businessCandidate:a?.type==='business'
    }));
    twin.legacyBindings.debtResponsibility=arr(raw.debts).map(d=>({
      debtId:d.id,responsibilityStatus:UNKNOWN,legalBorrowerPersonIds:[],guarantorPersonIds:[],householdId:null,businessRelated:d?.type==='business',source:'MIGRATION_UNKNOWN'
    }));
    twin.legacyBindings.investmentOwnership=arr(raw.investments).map(i=>({
      investmentId:i.id,ownershipStatus:UNKNOWN,ownerType:UNKNOWN,ownerIds:[],source:'MIGRATION_UNKNOWN'
    }));
    twin.legacyBindings.transactionAttribution=arr(raw.transactions).map(t=>({
      transactionId:t.id,
      attributedPersonId:text(t.memberId)||null,
      legacyMemberId:text(t.memberId)||null,
      scope:normalizeScope(t.scope),
      payerPersonId:null,
      beneficiaryPersonIds:[],
      ownershipStatus:UNKNOWN,
      source:'LEGACY_MEMBER_SCOPE'
    }));
    twin.legacyBindings.recurringAttribution=arr(raw.recurring).map(r=>({
      recurringId:r.id,attributedPersonId:text(r.memberId)||null,scope:normalizeScope(r.scope),source:'LEGACY_MEMBER_SCOPE'
    }));
    twin.legacyBindings.budgetOwnership=arr(raw.budgets).map(b=>({budgetId:b.id,ownerType:UNKNOWN,ownerIds:[],source:'MIGRATION_UNKNOWN'}));
    twin.legacyBindings.goalOwnership=arr(raw.goals).map(g=>({goalId:g.id,ownerType:UNKNOWN,ownerIds:[],source:'MIGRATION_UNKNOWN'}));

    twin.countryContexts=[{
      id:'country_context_primary',
      country:UNKNOWN,
      role:'PRIMARY_REPORTING_CONTEXT',
      reportingCurrency:text(raw?.profile?.currency)||'KZT',
      taxResidencyPersonIds:[],
      source:'MIGRATION_CURRENCY_ONLY_DO_NOT_INFER_COUNTRY'
    }];

    twin.migration={
      sourceSchema:Number(raw.schema)||null,
      sourceAppVersion:text(options.sourceAppVersion)||'1.1.2',
      migratedAt:options.migratedAt||nowIso(),
      strategy:'NON_DESTRUCTIVE_OVERLAY',
      financialFingerprintBefore:before,
      financialFingerprintAfter:null,
      warnings:[
        'Legacy household roles were preserved but not converted into legal marriage/parent/guardian relationships.',
        'Account, asset, debt, investment, budget and goal ownership remains UNKNOWN until explicitly confirmed.',
        'Profile currency was preserved as reporting currency; country/tax residency was not inferred from currency.',
        'Legacy contribution share was preserved as metadata and was not treated as legal/economic ownership.'
      ]
    };

    raw.familyTwin=twin;
    raw.schema=SCHEMA_VERSION;
    raw.meta={...obj(raw.meta),businessCapitalSchema:SCHEMA_VERSION,familyTwinSchema:SCHEMA_VERSION};
    twin.migration.financialFingerprintAfter=collectionFingerprint(raw);
    twin.meta.updatedAt=twin.migration.migratedAt;
    return raw;
  }

  function normalizeV4(input){
    const state=clone(obj(input));
    state.schema=SCHEMA_VERSION;
    const base=createEmptyFamilyTwin({includePrimary:false});
    const incoming=obj(state.familyTwin);
    const twin={...base,...incoming};
    for(const key of ['persons','relationships','households','families','businesses','ownershipProfiles','obligations','sinkingFunds','goalFunding','entitlements','familyLoans','remittances','protectionPolicies','lifeEvents','scenarios','consents','accessGrants','humanCapitalProfiles','countryContexts']) twin[key]=arr(incoming[key]);
    twin.legacyBindings={...base.legacyBindings,...obj(incoming.legacyBindings)};
    for(const key of Object.keys(base.legacyBindings)) twin.legacyBindings[key]=arr(twin.legacyBindings[key]);
    twin.migration={...base.migration,...obj(incoming.migration)};
    twin.meta={...base.meta,...obj(incoming.meta),updatedAt:obj(incoming.meta).updatedAt||nowIso()};
    twin.schema=SCHEMA_VERSION;twin.schemaId=SCHEMA_ID;
    state.familyTwin=twin;
    state.meta={...obj(state.meta),businessCapitalSchema:SCHEMA_VERSION,familyTwinSchema:SCHEMA_VERSION};
    return state;
  }

  function buildPortfolioOwnershipOverlay(portfolioState){
    const s=obj(portfolioState);
    return arr(s.portfolios).map(p=>({
      portfolioId:p.id,
      portfolioName:text(p.name)||null,
      ownerType:UNKNOWN,
      ownerIds:[],
      ownershipStatus:UNKNOWN,
      sourceStorageKey:'sinergy_investment_tracker_v4',
      sourceSchema:Number(s.schema)||null
    }));
  }

  function attachPortfolioOwnership(state,portfolioState){
    const next=normalizeV4(state);
    next.familyTwin.legacyBindings.portfolioOwnership=buildPortfolioOwnershipOverlay(portfolioState);
    return next;
  }

  function compareFinancialCollections(before,after){
    const keys=['accounts','transactions','assets','debts','investments','budgets','goals','imports','recurring','historySnapshots'];
    const differences=[];
    for(const key of keys){
      if(JSON.stringify(arr(before?.[key]))!==JSON.stringify(arr(after?.[key]))) differences.push(key);
    }
    return {equal:differences.length===0,differences};
  }

  return {
    SCHEMA_VERSION,SCHEMA_ID,UNKNOWN,
    createEmptyFamilyTwin,migrateStateV3ToV4,migrateState:migrateStateV3ToV4,normalizeV4,
    buildPortfolioOwnershipOverlay,attachPortfolioOwnership,collectionFingerprint,compareFinancialCollections,fnv1a
  };
});
