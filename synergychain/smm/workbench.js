(()=>{
  'use strict';
  const $=id=>document.getElementById(id);
  const base='/synergy.github.io/synergychain/api/v1/smm/workbench/';
  const tr=(key,params)=>window.SynergyPortalLanguage?.t(`smm.workbench.runtime.${key}`,params)??`smm.workbench.runtime.${key}`;
  let lastRender=null,lastSession=null,lastCapabilities=null;
  function show(id,obj,error=false){const el=$(id);if(!el)return;el.classList.toggle('error',error);el.classList.toggle('ok',!error);el.textContent=typeof obj==='string'?obj:JSON.stringify(obj,null,2)}
  async function api(path,data){const r=await fetch(base+path,{method:data===undefined?'GET':'POST',credentials:'same-origin',headers:data===undefined?{}:{'Content-Type':'application/json'},body:data===undefined?undefined:JSON.stringify(data)});let j;try{j=await r.json()}catch{throw Error(tr('serverResponseError'))}if(!r.ok)throw Error(typeof j.detail==='string'?j.detail:tr('httpError',{status:r.status}));return j}
  async function submit(event,out,path,make){event.preventDefault();const btn=event.submitter;try{if(btn)btn.disabled=true;show(out,tr('processing'));const j=await api(path,make());render(out,j,path)}catch(err){show(out,err.message,true)}finally{if(btn)btn.disabled=false}}
  function render(out,data,path){
    lastRender={out,data,path};
    if(path==='audience/intersections'){
      let s=`${tr('intersection.union')}: ${data.union} · ${tr('intersection.all')}: ${data.intersection_all} · ${tr('intersection.jaccard')}: ${(data.jaccard_all*100).toFixed(1)}%\n`;
      for(const row of data.pairwise)s+=`${row.left} ∩ ${row.right}: ${row.common} ${tr('intersection.pairCommon')} · ${tr('intersection.similarity')} ${(row.jaccard*100).toFixed(1)}%\n`;
      show(out,s);
    }else if(path==='audience/activity'){
      show(out,`${tr('activity.activeMembers')}: ${data.active_people}\n${tr('activity.totalEvents')}: ${data.events}\n${tr('activity.multiMode')}: ${data.multi_type_active_people}\n${tr('activity.diversityIndex')}: ${(data.repeat_action_type_rate*100).toFixed(1)}%`);
    }else if(path==='audience/plan'){
      show(out,`${tr('plan.queries')}: ${data.queries.join(' · ')}\n${tr('plan.matches')}: ${data.matches_count}\n${tr('plan.examples')}:\n${data.matches.join('\n')}`);
    }else if(path==='connectors/vk/group-search'){
      show(out,data.groups.map(g=>`${g.name} (@${g.screen_name||g.id})`).join('\n')||tr('notFound'));
    }else if(path==='engagement/drafts'){
      show(out,`Черновик создан: ${data.id}\nСтатус: ${data.status}\nДопущено по основанию: ${data.eligible_count}\nОтправлено: НЕТ. Сохрани ID черновика для подтверждения предпросмотра.`);
      $('draft-id').value=data.id;refreshDrafts();
    }else show(out,data);
  }
  function list(id){return $(id).value.split(/\r?\n/).map(x=>x.trim()).filter(Boolean)}
  function selected(id){return $(id).value}
  async function setup(){await window.SynergyPortalLanguage?.ready?.();try{const session=await fetch('/synergy.github.io/synergychain/api/v1/session',{credentials:'same-origin'}).then(r=>r.json());lastSession=session;$('login-panel').hidden=!!session.authenticated;$('auth-status').textContent=session.authenticated?tr('auth.online'):tr('auth.required');if(session.authenticated){const c=await api('capabilities');lastCapabilities=c;$('engine').textContent=c.python_engines.join(', ');$('vk-status').textContent=c.vk_groups_search_configured?tr('vk.tokenConfigured'):tr('vk.notConnected');if($('draft-table'))refreshDrafts()}}catch(e){$('auth-status').textContent=tr('serverUnavailable')}}
  window.addEventListener('synergy:localechange',()=>{if(lastSession)$('auth-status').textContent=lastSession.authenticated?tr('auth.online'):tr('auth.required');if(lastCapabilities)$('vk-status').textContent=lastCapabilities.vk_groups_search_configured?tr('vk.tokenConfigured'):tr('vk.notConnected');if(lastRender)render(lastRender.out,lastRender.data,lastRender.path)});
  $('login-form').addEventListener('submit',async e=>{e.preventDefault();try{const pass=$('password').value;const r=await fetch('/synergy.github.io/synergychain/api/v1/auth/login',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({password:pass})});if(!r.ok)throw Error(tr('login.invalid'));$('password').value='';setup()}catch(err){$('login-error').textContent=err.message}});
  const plan=$('plan-form');if(plan)plan.addEventListener('submit',e=>submit(e,'plan-result','audience/plan',()=>({query:$('query').value,mode:selected('mode'),exclude:$('exclude').value,snippets:list('snippets')})));
  const vk=$('vk-form');if(vk)vk.addEventListener('submit',e=>submit(e,'vk-result','connectors/vk/group-search',()=>({query:$('vk-query').value,mode:'all'})));
  const compare=$('compare-form');if(compare)compare.addEventListener('submit',e=>submit(e,'compare-result','audience/intersections',()=>({groups:[{name:$('group-a-name').value,ids:list('group-a')},{name:$('group-b-name').value,ids:list('group-b')}],permission_confirmed:$('permission').checked})));
  const activity=$('activity-form');if(activity)activity.addEventListener('submit',e=>submit(e,'activity-result','audience/activity',()=>({period_days:Number($('period').value),events:list('activity-lines').map(l=>{const [actor,action,age]=l.split('|').map(v=>v.trim());return {actor,action,age_days:Number(age)}})})));
  const churn=$('churn-button');if(churn)churn.addEventListener('click',async()=>{try{churn.disabled=true;const parse=id=>list(id).map(x=>{if(!/^[0-9]{1,15}$/.test(x))throw Error(tr('churn.numericIds'));return Number(x)});const d=await api('audience/churn',{baseline:parse('churn-before'),current:parse('churn-after'),permission_confirmed:$('churn-permission').checked});show('churn-result',`${tr('churn.joined')}: ${d.joined}\n${tr('churn.left')}: ${d.left}\n${tr('churn.retained')}: ${d.retained}\n${tr('churn.retention')}: ${(d.retention_rate*100).toFixed(1)}%`)}catch(e){show('churn-result',e.message,true)}finally{churn.disabled=false}});
  const draft=$('draft-form');if(draft)draft.addEventListener('submit',e=>submit(e,'draft-result','engagement/drafts',()=>({kind:selected('kind'),platform:selected('platform'),title:$('draft-title').value,body:$('draft-body').value,relationship:selected('relationship'),recipient_count:Number($('recipients').value),eligible_count:Number($('eligible').value)})));
  const approve=$('approve-form');if(approve)approve.addEventListener('submit',e=>submit(e,'approve-result',`engagement/drafts/${encodeURIComponent($('draft-id').value)}/approve`,()=>({confirmation:'APPROVE_PREVIEW_ONLY'})));
  async function refreshDrafts(){if(!$('draft-table'))return;try{const d=await api('engagement/drafts');const box=$('draft-table');box.replaceChildren();if(!d.drafts.length){box.textContent='Пока нет черновиков.';return}for(const item of d.drafts){const row=document.createElement('div');row.className='rowborder';const name=document.createElement('strong');name.textContent=`${item.platform.toUpperCase()} · ${item.title}`;const info=document.createElement('p');info.textContent=`${item.kind} · ${item.eligible_count} разрешённых · ${item.status}`;row.append(name,info);box.append(row)}}catch(err){$('draft-table').textContent=err.message}}
  const reload=$('reload-drafts');if(reload)reload.addEventListener('click',refreshDrafts);
  setup();
})();
