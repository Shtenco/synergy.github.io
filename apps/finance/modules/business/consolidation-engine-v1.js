(function(root,factory){
  const api=factory(
    root.SinergyFinanceCore || (typeof require==='function' ? require('./finance-core.js') : null)
  );
  if(typeof module==='object'&&module.exports) module.exports=api;
  root.BusinessCapitalConsolidationEngine=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(finance){
  'use strict';

  if(!finance) throw new Error('BusinessCapitalConsolidationEngine requires SinergyFinanceCore');

  const ENGINE_VERSION=1;
  const PROFILE_SCHEMA_ID='business-capital-consolidation-profile-v1';
  const UNKNOWN='UNKNOWN';
  const arr=v=>Array.isArray(v)?v:[];
  const obj=v=>v&&typeof v==='object'&&!Array.isArray(v)?v:{};
  const text=v=>String(v??'').trim();
  const num=v=>Number.isFinite(Number(v))?Number(v):0;
  const moneyValue=m=>m&&typeof m==='object'?num(m.amount):0;
  const dateOnly=v=>String(v||'').slice(0,10);
  const sum=xs=>arr(xs).reduce((a,b)=>a+num(b),0);
  const setOf=xs=>new Set(arr(xs).filter(Boolean));
  const intersects=(xs,set)=>arr(xs).some(x=>set.has(x));
  const isSubset=(xs,set)=>arr(xs).length>0&&arr(xs).every(x=>set.has(x));
  const inRange=(date,from,to)=>{
    const d=dateOnly(date); if(!d)return false;
    if(from&&d<dateOnly(from))return false;
    if(to&&d>dateOnly(to))return false;
    return true;
  };

  const NATURES=new Set([
    'AUTO','EXTERNAL_INCOME','EXTERNAL_EXPENSE','INTERNAL_TRANSFER','DEBT_PRINCIPAL','DEBT_INTEREST',
    'SALARY_FROM_BUSINESS','DIVIDEND_FROM_BUSINESS','OWNER_DRAW_FROM_BUSINESS',
    'CAPITAL_CONTRIBUTION_TO_BUSINESS','OWNER_LOAN_TO_BUSINESS','OWNER_LOAN_REPAYMENT_FROM_BUSINESS',
    'BUSINESS_LOAN_TO_OWNER','BUSINESS_LOAN_REPAYMENT','EXPENSE_REIMBURSEMENT','CHILD_TRANSFER',
    'FAMILY_SUPPORT','GIFT','TAX','INSURANCE','OTHER_CAPITAL_MOVEMENT','UNKNOWN'
  ]);

  function normalizeProfile(input,state){
    const p=obj(input);
    const twin=obj(state?.familyTwin);
    return {
      schema:1,
      schemaId:PROFILE_SCHEMA_ID,
      id:text(p.id)||'consolidation_profile_default',
      familyId:text(p.familyId)||text(twin.families?.[0]?.id)||null,
      reportingCurrency:text(p.reportingCurrency)||text(state?.profile?.currency)||'KZT',
      unknownOwnershipPolicy:['INCLUDE_AT_FAMILY_LEVEL_ONLY','EXCLUDE','ERROR'].includes(p.unknownOwnershipPolicy)?p.unknownOwnershipPolicy:'INCLUDE_AT_FAMILY_LEVEL_ONLY',
      childAssetPolicy:['PROTECTED_SEPARATE_BUCKET','INCLUDE_AS_ACCESSIBLE'].includes(p.childAssetPolicy)?p.childAssetPolicy:'PROTECTED_SEPARATE_BUCKET',
      businessDefaultTreatment:['EQUITY_METHOD','FULL_CONSOLIDATION','EXCLUDE'].includes(p.businessDefaultTreatment)?p.businessDefaultTreatment:'EQUITY_METHOD',
      transactionClassifications:arr(p.transactionClassifications),
      businessPolicies:arr(p.businessPolicies),
      notes:arr(p.notes)
    };
  }

  function familyBoundary(state,profile,options={}){
    const twin=obj(state.familyTwin);
    const scope=options.scope||'FAMILY_STANDALONE';
    const familyId=options.familyId||profile.familyId||twin.families?.[0]?.id||null;
    const family=arr(twin.families).find(x=>x.id===familyId)||null;
    if(!family&&scope!=='PERSON') throw new Error(`Family not found: ${familyId}`);
    const personIds=scope==='PERSON'
      ? setOf([options.personId])
      : setOf(family?.personIds||[]);
    const householdIds=setOf(family?.householdIds||[]);
    return {scope,familyId,family,personIds,householdIds};
  }

  function businessPolicyMap(state,profile){
    const out=new Map();
    for(const b of arr(state?.familyTwin?.businesses)){
      out.set(b.id,{
        businessId:b.id,
        treatment:profile.businessDefaultTreatment,
        valuationSource:'AUTO',
        valuationAssetId:null,
        includeIfFamilyOwnershipPctAtLeast:50
      });
    }
    for(const raw of profile.businessPolicies){
      const current=out.get(raw.businessId)||{businessId:raw.businessId,treatment:profile.businessDefaultTreatment,valuationSource:'AUTO',valuationAssetId:null,includeIfFamilyOwnershipPctAtLeast:50};
      out.set(raw.businessId,{...current,...raw});
    }
    return out;
  }

  function familyBusinessOwnershipPct(business,personIds){
    return sum(arr(business?.ownerInterests).filter(x=>personIds.has(x.personId)).map(x=>x.sharePct));
  }

  function selectedFullBusinesses(state,profile,boundary){
    const policies=businessPolicyMap(state,profile);
    const selected=new Set();
    const warnings=[];
    if(boundary.scope!=='ECONOMIC_GROUP') return {selected,warnings,policies};
    for(const b of arr(state?.familyTwin?.businesses)){
      const p=policies.get(b.id)||{};
      if(p.treatment!=='FULL_CONSOLIDATION')continue;
      const familyPct=familyBusinessOwnershipPct(b,boundary.personIds);
      const threshold=Number.isFinite(Number(p.includeIfFamilyOwnershipPctAtLeast))?Number(p.includeIfFamilyOwnershipPctAtLeast):50;
      if(familyPct>=threshold) selected.add(b.id);
      else warnings.push(`Business ${b.id} requested FULL_CONSOLIDATION but family ownership ${familyPct}% is below ${threshold}% threshold; treated as EQUITY_METHOD.`);
    }
    return {selected,warnings,policies};
  }

  function businessMaps(state){
    const accountToBusiness=new Map(),assetToBusiness=new Map(),debtToBusiness=new Map();
    for(const b of arr(state?.familyTwin?.businesses)){
      for(const id of arr(b.accountRefs)) accountToBusiness.set(id,b.id);
      for(const id of arr(b.assetRefs)) assetToBusiness.set(id,b.id);
      for(const id of arr(b.liabilityRefs)) debtToBusiness.set(id,b.id);
    }
    return {accountToBusiness,assetToBusiness,debtToBusiness};
  }

  function explicitOwnership(state,subjectType,subjectId){
    return arr(state?.familyTwin?.ownershipProfiles).find(x=>x.subjectType===subjectType&&x.subjectId===subjectId)||null;
  }

  function legacyBinding(state,kind,idField,id){
    return arr(state?.familyTwin?.legacyBindings?.[kind]).find(x=>x?.[idField]===id)||null;
  }

  function ownershipClass(state,subjectType,id,boundary,profile,businessId=null){
    const own=explicitOwnership(state,subjectType,id);
    if(businessId) return {kind:'BUSINESS',businessId,ownership:own,confidence:'EXPLICIT_BUSINESS_REF'};
    if(own){
      if(own.legalRegime==='CHILD_OWNED') return {kind:'CHILD_PROTECTED',ownership:own,confidence:'CONFIRMED'};
      if(own.legalRegime==='BUSINESS_OWNED') return {kind:'BUSINESS_UNASSIGNED',ownership:own,confidence:'CONFIRMED'};
      const owners=new Set([...arr(own.registeredOwnerPersonIds),...arr(own.economicShares).map(x=>x.personId)]);
      if([...owners].some(x=>boundary.personIds.has(x))) return {kind:'FAMILY_CONFIRMED',ownership:own,confidence:own.ownershipStatus};
      if(owners.size) return {kind:'EXTERNAL',ownership:own,confidence:own.ownershipStatus};
    }
    const bindingKind={ACCOUNT:['accountOwnership','accountId'],ASSET:['assetOwnership','assetId'],INVESTMENT:['investmentOwnership','investmentId']}[subjectType];
    if(bindingKind){
      const b=legacyBinding(state,bindingKind[0],bindingKind[1],id);
      const ids=[...arr(b?.legalOwnerPersonIds),...arr(b?.ownerIds),...arr(b?.economicShares).map(x=>x.personId)];
      if(ids.some(x=>boundary.personIds.has(x))) return {kind:'FAMILY_CONFIRMED',ownership:b,confidence:b?.ownershipStatus||'PARTIAL'};
      if(ids.length) return {kind:'EXTERNAL',ownership:b,confidence:b?.ownershipStatus||'PARTIAL'};
    }
    if(boundary.scope==='PERSON') return {kind:'UNRESOLVED_EXCLUDED',ownership:null,confidence:UNKNOWN};
    if(profile.unknownOwnershipPolicy==='ERROR') throw new Error(`${subjectType} ${id} ownership is UNKNOWN`);
    if(profile.unknownOwnershipPolicy==='EXCLUDE') return {kind:'UNRESOLVED_EXCLUDED',ownership:null,confidence:UNKNOWN};
    return {kind:'FAMILY_UNRESOLVED',ownership:null,confidence:UNKNOWN};
  }

  function classifyAccounts(state,profile,boundary,fullBusinesses){
    const maps=businessMaps(state); const balances=finance.accountBalances(state);
    const rows=[];
    for(const a of arr(state.accounts)){
      const bId=maps.accountToBusiness.get(a.id)||null;
      let cls=ownershipClass(state,'ACCOUNT',a.id,boundary,profile,bId);
      let included=false,bucket='EXCLUDED';
      if(cls.kind==='BUSINESS'){
        included=boundary.scope==='ECONOMIC_GROUP'&&fullBusinesses.has(bId);
        bucket=included?'BUSINESS_LIQUID':'BUSINESS_EXCLUDED';
      }else if(cls.kind==='CHILD_PROTECTED'){
        included=true;bucket=profile.childAssetPolicy==='INCLUDE_AS_ACCESSIBLE'?'FAMILY_ACCESSIBLE_LIQUID':'CHILD_PROTECTED_LIQUID';
      }else if(cls.kind==='FAMILY_CONFIRMED'){
        included=true;bucket='FAMILY_ACCESSIBLE_LIQUID';
      }else if(cls.kind==='FAMILY_UNRESOLVED'){
        included=true;bucket='FAMILY_UNRESOLVED_LIQUID';
      }
      rows.push({id:a.id,name:a.name||a.id,balance:num(balances[a.id]),includeNetWorth:a.includeNetWorth!==false,businessId:bId,classification:cls.kind,bucket,included,confidence:cls.confidence});
    }
    return rows;
  }

  function classifyAssets(state,profile,boundary,fullBusinesses,policies){
    const maps=businessMaps(state); const rows=[];
    const eliminatedValuationAssetIds=new Set();
    for(const bId of fullBusinesses){
      const p=policies.get(bId)||{};
      if(p.valuationSource==='LEGACY_ASSET'&&p.valuationAssetId) eliminatedValuationAssetIds.add(p.valuationAssetId);
    }
    for(const a of arr(state.assets)){
      if(a.archived)continue;
      const bId=maps.assetToBusiness.get(a.id)||null;
      const cls=ownershipClass(state,'ASSET',a.id,boundary,profile,bId);
      let included=false,bucket='EXCLUDED',eliminated=false;
      if(eliminatedValuationAssetIds.has(a.id)&&boundary.scope==='ECONOMIC_GROUP'){
        eliminated=true;bucket='ELIMINATED_BUSINESS_INTEREST';
      }else if(cls.kind==='BUSINESS'){
        included=boundary.scope==='ECONOMIC_GROUP'&&fullBusinesses.has(bId);bucket=included?'BUSINESS_UNDERLYING_ASSET':'BUSINESS_EXCLUDED';
      }else if(cls.kind==='CHILD_PROTECTED'){
        included=true;bucket='CHILD_PROTECTED_ASSET';
      }else if(cls.kind==='FAMILY_CONFIRMED'){
        included=true;bucket=a.type==='business'?'BUSINESS_INTEREST_ASSET':'FAMILY_ASSET';
      }else if(cls.kind==='FAMILY_UNRESOLVED'){
        included=true;bucket=a.type==='business'?'BUSINESS_INTEREST_UNRESOLVED':'FAMILY_UNRESOLVED_ASSET';
      }
      rows.push({id:a.id,name:a.name||a.id,value:num(a.value),businessId:bId,type:a.type||null,classification:cls.kind,bucket,included,eliminated,confidence:cls.confidence});
    }
    return rows;
  }

  function classifyInvestments(state,profile,boundary){
    const rows=[];
    for(const i of arr(state.investments)){
      const cls=ownershipClass(state,'INVESTMENT',i.id,boundary,profile,null);
      let included=false,bucket='EXCLUDED';
      if(cls.kind==='CHILD_PROTECTED'){included=true;bucket='CHILD_PROTECTED_INVESTMENT';}
      else if(cls.kind==='FAMILY_CONFIRMED'){included=true;bucket='FAMILY_INVESTMENT';}
      else if(cls.kind==='FAMILY_UNRESOLVED'){included=true;bucket='FAMILY_UNRESOLVED_INVESTMENT';}
      rows.push({id:i.id,name:i.name||i.symbol||i.id,value:num(i.quantity)*num(i.currentPrice),classification:cls.kind,bucket,included,confidence:cls.confidence});
    }
    return rows;
  }

  function debtBinding(state,id){
    return legacyBinding(state,'debtResponsibility','debtId',id)||{};
  }

  function classifyDebts(state,profile,boundary,fullBusinesses){
    const maps=businessMaps(state);const rows=[];
    for(const d of arr(state.debts)){
      if(d.archived)continue;
      const binding=debtBinding(state,d.id);
      const bId=maps.debtToBusiness.get(d.id)||null;
      const borrowers=setOf(binding.legalBorrowerPersonIds);
      const guarantors=setOf(binding.guarantorPersonIds);
      const familyBorrower=[...borrowers].some(x=>boundary.personIds.has(x));
      const familyGuarantor=[...guarantors].some(x=>boundary.personIds.has(x));
      const businessRelated=!!(bId||binding.businessRelated||d.type==='business');
      let bucket='EXCLUDED',included=false,contingent=false,unresolved=false;
      if(businessRelated&&bId&&boundary.scope==='ECONOMIC_GROUP'&&fullBusinesses.has(bId)){
        bucket='BUSINESS_DIRECT_LIABILITY';included=true;
      }else if(familyBorrower){
        bucket='FAMILY_DIRECT_LIABILITY';included=true;
      }else if(familyGuarantor&&businessRelated){
        bucket='FAMILY_CONTINGENT_GUARANTEE';contingent=true;
      }else if(arr(binding.legalBorrowerPersonIds).length||arr(binding.guarantorPersonIds).length){
        bucket='EXTERNAL_LIABILITY';
      }else if(boundary.scope!=='PERSON'&&profile.unknownOwnershipPolicy==='INCLUDE_AT_FAMILY_LEVEL_ONLY'){
        // Preserve conservative continuity for legacy debts until responsibility is confirmed.
        bucket='FAMILY_UNRESOLVED_LIABILITY';included=true;unresolved=true;
      }else if(profile.unknownOwnershipPolicy==='ERROR'){
        throw new Error(`DEBT ${d.id} responsibility is UNKNOWN`);
      }
      rows.push({id:d.id,name:d.name||d.id,balance:Math.max(0,num(d.balance)),businessId:bId,businessRelated,bucket,included,contingent,unresolved,legalBorrowerPersonIds:[...borrowers],guarantorPersonIds:[...guarantors]});
    }
    return rows;
  }

  function businessInterestRows(state,boundary,fullBusinesses,policies,assets){
    const rows=[];
    for(const b of arr(state?.familyTwin?.businesses)){
      const familyPct=familyBusinessOwnershipPct(b,boundary.personIds);
      if(familyPct<=0)continue;
      const p=policies.get(b.id)||{};
      if(boundary.scope==='ECONOMIC_GROUP'&&fullBusinesses.has(b.id)){
        rows.push({businessId:b.id,name:b.name,familyOwnershipPct:familyPct,treatment:'FULL_CONSOLIDATION',value:0,eliminated:true,source:'GROUP_UNDERLYING'});
        continue;
      }
      if(p.treatment==='EXCLUDE')continue;
      let value=0,source='NONE';
      if(p.valuationSource==='LEGACY_ASSET'&&p.valuationAssetId){
        const a=assets.find(x=>x.id===p.valuationAssetId); value=a?num(a.value)*familyPct/100:0;source='LEGACY_ASSET';
        // The legacy asset itself is already included in family assets. This row is memorandum only.
        rows.push({businessId:b.id,name:b.name,familyOwnershipPct:familyPct,treatment:'EQUITY_METHOD',value,eliminated:false,source,memorandum:true});
        continue;
      }
      if((p.valuationSource==='TWIN_VALUATION'||p.valuationSource==='AUTO')&&b.valuation){
        value=moneyValue(b.valuation)*familyPct/100;source='TWIN_VALUATION';
        rows.push({businessId:b.id,name:b.name,familyOwnershipPct:familyPct,treatment:'EQUITY_METHOD',value,eliminated:false,source,memorandum:false});
      }
    }
    return rows;
  }

  function familyLoanAdjustments(state,boundary){
    let externalReceivables=0,externalPayables=0,internalEliminated=0;
    const rows=[];
    for(const loan of arr(state?.familyTwin?.familyLoans)){
      if(!['ACTIVE','DEFAULTED','UNKNOWN'].includes(loan.status))continue;
      const balance=moneyValue(loan.remainingBalance);
      const lenders=arr(loan.lenderPersonIds),borrowers=arr(loan.borrowerPersonIds);
      const lenderInside=lenders.length>0&&isSubset(lenders,boundary.personIds);
      const borrowerInside=borrowers.length>0&&isSubset(borrowers,boundary.personIds);
      let treatment='UNRESOLVED';
      if(lenderInside&&borrowerInside&&loan.consolidationTreatment==='ELIMINATE_IF_SAME_FAMILY'){
        internalEliminated+=balance;treatment='ELIMINATED_INTERNAL';
      }else if(lenderInside&&!intersects(borrowers,boundary.personIds)){
        externalReceivables+=balance;treatment='EXTERNAL_RECEIVABLE';
      }else if(borrowerInside&&!intersects(lenders,boundary.personIds)){
        externalPayables+=balance;treatment='EXTERNAL_PAYABLE';
      }
      rows.push({loanId:loan.id,balance,treatment});
    }
    return {externalReceivables,externalPayables,internalEliminated,rows};
  }

  function entitlementMemorandum(state,boundary){
    const rows=[];
    for(const e of arr(state?.familyTwin?.entitlements)){
      if(!boundary.personIds.has(e.personId)||!['ACTIVE','EXPECTED','UNKNOWN'].includes(e.status))continue;
      rows.push({id:e.id,personId:e.personId,type:e.type,value:moneyValue(e.estimatedValue),liquidityClass:e.liquidityClass,ownershipClass:e.ownershipClass,recognizedInNetWorth:false});
    }
    return rows;
  }

  function obligationMemorandum(state,boundary){
    return arr(state?.familyTwin?.obligations).filter(o=>o.status==='ACTIVE'&&intersects(o.debtorPersonIds,boundary.personIds)).map(o=>({id:o.id,type:o.type,amount:moneyValue(o.amount),currency:o.amount?.currency||null,frequency:o.frequency,mandatory:!!o.mandatory,priority:num(o.priority)}));
  }

  function classificationMap(profile){
    const out=new Map();
    for(const c of profile.transactionClassifications){
      if(c&&c.transactionId)out.set(c.transactionId,c);
    }
    return out;
  }

  function accountBucketMap(accountRows){
    return new Map(accountRows.map(r=>[r.id,r]));
  }

  function autoNature(tx,accountRows,boundary){
    if(tx.type==='income')return 'EXTERNAL_INCOME';
    if(tx.type==='expense')return 'EXTERNAL_EXPENSE';
    if(tx.type!=='transfer')return 'UNKNOWN';
    const map=accountBucketMap(accountRows);
    const from=map.get(tx.accountId),to=map.get(tx.toAccountId);
    if(from?.included&&to?.included)return 'INTERNAL_TRANSFER';
    if(from?.bucket==='BUSINESS_EXCLUDED'&&to?.included)return 'UNKNOWN';
    if(from?.included&&to?.bucket==='BUSINESS_EXCLUDED')return 'UNKNOWN';
    return 'UNKNOWN';
  }

  function transactionCashImpact(tx,accountIds){
    const amount=Math.abs(num(tx.baseAmount??tx.amount));
    if(tx.type==='income') return accountIds.has(tx.accountId)?amount:0;
    if(tx.type==='expense') return accountIds.has(tx.accountId)?-amount:0;
    if(tx.type==='transfer'){
      let v=0;
      if(accountIds.has(tx.accountId))v-=amount;
      if(accountIds.has(tx.toAccountId))v+=Math.abs(num(tx.toBaseAmount??amount));
      return v;
    }
    return 0;
  }

  function flowReport(state,profile,boundary,accountRows,fullBusinesses,options={}){
    const classifications=classificationMap(profile);
    const includedIds=setOf(accountRows.filter(r=>r.included).map(r=>r.id));
    const adultIds=setOf(accountRows.filter(r=>r.included&&!['CHILD_PROTECTED_LIQUID','BUSINESS_LIQUID'].includes(r.bucket)).map(r=>r.id));
    const businessIds=setOf(accountRows.filter(r=>r.bucket==='BUSINESS_LIQUID').map(r=>r.id));
    const childIds=setOf(accountRows.filter(r=>r.bucket==='CHILD_PROTECTED_LIQUID').map(r=>r.id));
    const from=options.from||null,to=options.to||null;
    const totals={
      externalIncome:0,externalExpense:0,economicDelta:0,
      debtPrincipalOutflow:0,capitalMovementIn:0,capitalMovementOut:0,
      businessDistributionIncome:0,businessSalaryIncome:0,
      internalTransferGross:0,childTransferGross:0,reimbursements:0,
      unresolvedSignedCash:0,familyCashDelta:0,adultAccessibleCashDelta:0,businessCashDelta:0,childCashDelta:0
    };
    const rows=[],warnings=[];
    for(const tx of arr(state.transactions)){
      if(!inRange(tx.date,from,to))continue;
      const familyImpact=transactionCashImpact(tx,includedIds);
      const adultImpact=transactionCashImpact(tx,adultIds);
      const businessImpact=transactionCashImpact(tx,businessIds);
      const childImpact=transactionCashImpact(tx,childIds);
      const touchesPerimeter=includedIds.has(tx.accountId)||includedIds.has(tx.toAccountId)||adultIds.has(tx.accountId)||adultIds.has(tx.toAccountId)||businessIds.has(tx.accountId)||businessIds.has(tx.toAccountId)||childIds.has(tx.accountId)||childIds.has(tx.toAccountId);
      if(!touchesPerimeter)continue;
      const explicit=classifications.get(tx.id)||null;
      let nature=explicit?.nature||'AUTO';
      if(!NATURES.has(nature)) nature='UNKNOWN';
      if(nature==='AUTO') nature=autoNature(tx,accountRows,boundary);
      const amount=Math.abs(num(tx.baseAmount??tx.amount));
      const businessId=explicit?.businessId||null;
      const businessIsInside=businessId&&fullBusinesses.has(businessId)&&boundary.scope==='ECONOMIC_GROUP';
      let economicIncome=0,economicExpense=0,nonPnl=0,eliminated=false;

      switch(nature){
        case 'EXTERNAL_INCOME': economicIncome=Math.max(0,familyImpact);break;
        case 'EXTERNAL_EXPENSE': economicExpense=Math.max(0,-familyImpact);break;
        case 'DEBT_PRINCIPAL': totals.debtPrincipalOutflow+=Math.max(0,-familyImpact);nonPnl=familyImpact;break;
        case 'DEBT_INTEREST': case 'TAX': case 'INSURANCE': case 'FAMILY_SUPPORT': case 'GIFT':
          economicExpense=Math.max(0,-familyImpact);break;
        case 'SALARY_FROM_BUSINESS':
          if(businessIsInside){eliminated=true;}else{economicIncome=Math.max(0,familyImpact);totals.businessSalaryIncome+=economicIncome;}
          break;
        case 'DIVIDEND_FROM_BUSINESS': case 'OWNER_DRAW_FROM_BUSINESS':
          if(businessIsInside){eliminated=true;}else{economicIncome=Math.max(0,familyImpact);totals.businessDistributionIncome+=economicIncome;}
          break;
        case 'CAPITAL_CONTRIBUTION_TO_BUSINESS': case 'OWNER_LOAN_TO_BUSINESS': case 'BUSINESS_LOAN_REPAYMENT':
          if(businessIsInside){eliminated=true;}else{totals.capitalMovementOut+=Math.max(0,-familyImpact);nonPnl=familyImpact;}
          break;
        case 'OWNER_LOAN_REPAYMENT_FROM_BUSINESS': case 'BUSINESS_LOAN_TO_OWNER':
          if(businessIsInside){eliminated=true;}else{totals.capitalMovementIn+=Math.max(0,familyImpact);nonPnl=familyImpact;}
          break;
        case 'EXPENSE_REIMBURSEMENT':
          totals.reimbursements+=Math.max(0,familyImpact);nonPnl=familyImpact;break;
        case 'INTERNAL_TRANSFER':
          totals.internalTransferGross+=amount;
          if(Math.abs(familyImpact)>1e-9) warnings.push(`Transaction ${tx.id} is classified INTERNAL_TRANSFER but changes consolidation-perimeter cash by ${familyImpact}.`);
          eliminated=true;break;
        case 'CHILD_TRANSFER':
          totals.childTransferGross+=amount;
          if(Math.abs(familyImpact)>1e-9) warnings.push(`Transaction ${tx.id} is CHILD_TRANSFER but changes total family-perimeter cash by ${familyImpact}.`);
          eliminated=true;break;
        case 'OTHER_CAPITAL_MOVEMENT': nonPnl=familyImpact;if(familyImpact>=0)totals.capitalMovementIn+=familyImpact;else totals.capitalMovementOut+=-familyImpact;break;
        case 'UNKNOWN': default:
          totals.unresolvedSignedCash+=familyImpact;nonPnl=familyImpact;break;
      }

      totals.externalIncome+=economicIncome;
      totals.externalExpense+=economicExpense;
      totals.familyCashDelta+=familyImpact;
      totals.adultAccessibleCashDelta+=adultImpact;
      totals.businessCashDelta+=businessImpact;
      totals.childCashDelta+=childImpact;
      rows.push({transactionId:tx.id,date:tx.date,nature,businessId,familyCashImpact:familyImpact,adultCashImpact:adultImpact,businessCashImpact:businessImpact,childCashImpact:childImpact,economicIncome,economicExpense,nonPnlCashImpact:nonPnl,eliminated,classificationSource:explicit?'EXPLICIT':'AUTO'});
    }
    totals.economicDelta=totals.externalIncome-totals.externalExpense;
    totals.cashVsEconomicBridge=totals.familyCashDelta-totals.economicDelta;
    return {period:{from,to},totals,rows,warnings};
  }

  function buildReport(stateInput,profileInput={},options={}){
    const state=obj(stateInput); const twin=obj(state.familyTwin);
    if(Number(state.schema)<4||Number(twin.schema)<4) throw new Error('Consolidation Engine v1 requires Business Capital schema:4 state');
    const profile=normalizeProfile(profileInput,state);
    const boundary=familyBoundary(state,profile,options);
    const full=selectedFullBusinesses(state,profile,boundary);
    const accounts=classifyAccounts(state,profile,boundary,full.selected);
    const assets=classifyAssets(state,profile,boundary,full.selected,full.policies);
    const investments=classifyInvestments(state,profile,boundary);
    const debts=classifyDebts(state,profile,boundary,full.selected);
    const businessInterests=businessInterestRows(state,boundary,full.selected,full.policies,assets);
    const loans=familyLoanAdjustments(state,boundary);
    const entitlements=entitlementMemorandum(state,boundary);
    const obligations=obligationMemorandum(state,boundary);

    const liquidAccessible=sum(accounts.filter(r=>r.included&&r.includeNetWorth&&r.bucket==='FAMILY_ACCESSIBLE_LIQUID').map(r=>r.balance));
    const liquidUnresolved=sum(accounts.filter(r=>r.included&&r.includeNetWorth&&r.bucket==='FAMILY_UNRESOLVED_LIQUID').map(r=>r.balance));
    const childLiquid=sum(accounts.filter(r=>r.included&&r.includeNetWorth&&r.bucket==='CHILD_PROTECTED_LIQUID').map(r=>r.balance));
    const businessLiquid=sum(accounts.filter(r=>r.included&&r.includeNetWorth&&r.bucket==='BUSINESS_LIQUID').map(r=>r.balance));

    const familyAssetValue=sum(assets.filter(r=>r.included&&['FAMILY_ASSET','BUSINESS_INTEREST_ASSET'].includes(r.bucket)).map(r=>r.value));
    const unresolvedAssetValue=sum(assets.filter(r=>r.included&&['FAMILY_UNRESOLVED_ASSET','BUSINESS_INTEREST_UNRESOLVED'].includes(r.bucket)).map(r=>r.value));
    const childAssetValue=sum(assets.filter(r=>r.included&&r.bucket==='CHILD_PROTECTED_ASSET').map(r=>r.value));
    const businessUnderlyingAssets=sum(assets.filter(r=>r.included&&r.bucket==='BUSINESS_UNDERLYING_ASSET').map(r=>r.value));

    const familyInvestmentValue=sum(investments.filter(r=>r.included&&r.bucket==='FAMILY_INVESTMENT').map(r=>r.value));
    const unresolvedInvestmentValue=sum(investments.filter(r=>r.included&&r.bucket==='FAMILY_UNRESOLVED_INVESTMENT').map(r=>r.value));
    const childInvestmentValue=sum(investments.filter(r=>r.included&&r.bucket==='CHILD_PROTECTED_INVESTMENT').map(r=>r.value));

    // Twin valuation is added only when it is not already represented by a legacy business-interest asset.
    const twinBusinessInterestValue=sum(businessInterests.filter(r=>!r.eliminated&&!r.memorandum).map(r=>r.value));
    const directFamilyLiabilities=sum(debts.filter(r=>r.included&&['FAMILY_DIRECT_LIABILITY','FAMILY_UNRESOLVED_LIABILITY'].includes(r.bucket)).map(r=>r.balance));
    const businessDirectLiabilities=sum(debts.filter(r=>r.included&&r.bucket==='BUSINESS_DIRECT_LIABILITY').map(r=>r.balance));
    const contingentLiabilities=sum(debts.filter(r=>r.contingent).map(r=>r.balance));

    const adultFamilyAssets=liquidAccessible+liquidUnresolved+familyAssetValue+unresolvedAssetValue+familyInvestmentValue+unresolvedInvestmentValue+twinBusinessInterestValue+loans.externalReceivables;
    const childProtectedAssets=childLiquid+childAssetValue+childInvestmentValue;
    const groupBusinessNetAssets=businessLiquid+businessUnderlyingAssets-businessDirectLiabilities;
    const adultFamilyNetWorth=adultFamilyAssets-directFamilyLiabilities-loans.externalPayables;
    const economicGroupNetWorth=adultFamilyNetWorth+(boundary.scope==='ECONOMIC_GROUP'?groupBusinessNetAssets:0);
    const familyEcosystemNetWorthIncludingChild=economicGroupNetWorth+childProtectedAssets;
    const confirmedReserveEligibleLiquid=liquidAccessible;
    const provisionalLegacyLiquid=liquidAccessible+liquidUnresolved;

    const flows=flowReport(state,profile,boundary,accounts,full.selected,options);
    const unresolved=[];
    for(const r of accounts.filter(x=>x.classification==='FAMILY_UNRESOLVED'||x.classification==='UNRESOLVED_EXCLUDED')) unresolved.push({kind:'ACCOUNT_OWNERSHIP',id:r.id,value:r.balance});
    for(const r of assets.filter(x=>x.classification==='FAMILY_UNRESOLVED'||x.classification==='UNRESOLVED_EXCLUDED')) unresolved.push({kind:'ASSET_OWNERSHIP',id:r.id,value:r.value});
    for(const r of investments.filter(x=>x.classification==='FAMILY_UNRESOLVED'||x.classification==='UNRESOLVED_EXCLUDED')) unresolved.push({kind:'INVESTMENT_OWNERSHIP',id:r.id,value:r.value});
    for(const r of debts.filter(x=>x.unresolved)) unresolved.push({kind:'DEBT_RESPONSIBILITY',id:r.id,value:r.balance});

    const eliminations=[];
    if(loans.internalEliminated) eliminations.push({kind:'INTRA_FAMILY_LOANS',amount:loans.internalEliminated});
    for(const a of assets.filter(x=>x.eliminated)) eliminations.push({kind:'BUSINESS_INTEREST_VS_UNDERLYING',id:a.id,amount:a.value});
    for(const r of flows.rows.filter(x=>x.eliminated)) eliminations.push({kind:'INTERNAL_CASHFLOW',id:r.transactionId,amount:Math.abs(r.familyCashImpact)||Math.abs(r.businessCashImpact)||0,nature:r.nature});

    const auditWarnings=[...full.warnings,...flows.warnings];
    if(boundary.scope==='ECONOMIC_GROUP'&&full.selected.size===0) auditWarnings.push('ECONOMIC_GROUP requested but no business passed FULL_CONSOLIDATION ownership/policy gate.');

    return {
      engineVersion:ENGINE_VERSION,
      profile:{id:profile.id,schema:profile.schema,schemaId:profile.schemaId,reportingCurrency:profile.reportingCurrency},
      perimeter:{scope:boundary.scope,familyId:boundary.familyId,personIds:[...boundary.personIds],householdIds:[...boundary.householdIds],fullConsolidatedBusinessIds:[...full.selected]},
      balanceSheet:{
        confirmedFamilyLiquid:liquidAccessible,
        unresolvedLegacyLiquid:liquidUnresolved,
        confirmedReserveEligibleLiquid,
        provisionalLegacyLiquid,
        childProtectedLiquid:childLiquid,
        businessLiquidExcludedOrLookThrough:businessLiquid,
        familyFixedAndBusinessInterestAssets:familyAssetValue,
        unresolvedFamilyAssets:unresolvedAssetValue,
        familyInvestments:familyInvestmentValue,
        unresolvedFamilyInvestments:unresolvedInvestmentValue,
        twinBusinessInterestValue,
        childProtectedNonCashAssets:childAssetValue+childInvestmentValue,
        externalFamilyLoanReceivables:loans.externalReceivables,
        externalFamilyLoanPayables:loans.externalPayables,
        directFamilyLiabilities,
        businessDirectLiabilitiesLookThrough:businessDirectLiabilities,
        contingentPersonalGuarantees:contingentLiabilities,
        adultFamilyAssets,
        adultFamilyNetWorth,
        groupBusinessNetAssets:boundary.scope==='ECONOMIC_GROUP'?groupBusinessNetAssets:0,
        economicGroupNetWorth,
        childProtectedAssets,
        familyEcosystemNetWorthIncludingChild
      },
      cashFlow:flows,
      memorandum:{familyLoans:loans.rows,entitlements,obligations,businessInterests},
      eliminations,
      unresolved,
      detail:{accounts,assets,investments,debts},
      audit:{warnings:auditWarnings,unresolvedCount:unresolved.length,unknownOwnershipPolicy:profile.unknownOwnershipPolicy,childAssetPolicy:profile.childAssetPolicy}
    };
  }

  return {ENGINE_VERSION,PROFILE_SCHEMA_ID,NATURES:[...NATURES],normalizeProfile,buildReport};
});
