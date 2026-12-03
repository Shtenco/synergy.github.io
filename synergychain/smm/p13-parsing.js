/* Parsing Lab P1.3: genuine team endpoints, no invented live API results. */
(()=>{'use strict';
const $=id=>document.getElementById(id),base='/synergy.github.io/synergychain/api/v2/smm/team';
const t=(key,fallback,params={})=>{const full='smm.parsing.'+key,value=window.SynergyPortalLanguage?.t?.(full,params);return String(value&&value!==full?value:fallback).replace(/\{([A-Za-z0-9_.-]+)\}/g,(_,name)=>String(params[name]??'{'+name+'}'))};
let me=null;const csrf=()=>sessionStorage.getItem('smm_team_csrf')||'';
const el=(tag,value,className)=>{const e=document.createElement(tag);e.textContent=String(value??'');if(className)e.className=className;return e};
const feedback=(message,bad=false)=>{const n=$('feedback');n.textContent=message;n.classList.toggle('error',!!bad)};
async function api(path,{method='GET',body}={}){
 const headers={};if(body!==undefined)headers['Content-Type']='application/json';if(method!=='GET'){headers['Origin']=location.origin;headers['X-SMM-CSRF']=csrf()}
 const r=await fetch(base+path,{credentials:'same-origin',cache:'no-store',method,headers,body:body!==undefined?JSON.stringify(body):undefined});
 const v=await r.json().catch(()=>({}));if(!r.ok)throw Error(typeof v.detail==='string'?v.detail:t('runtime.httpError','HTTP {status}',{status:r.status}));return v
}
const lines=(s)=>[...new Set(String(s||'').split(/[\r\n,;]+/).map(x=>x.trim()).filter(Boolean))];
const button=(label,fn)=>{const b=el('button',label,'p13-action secondary');b.type='button';b.addEventListener('click',fn);return b};
async function refresh(){const [ar,comp,overview]=await Promise.all([api('/synergy.github.io/synergychain/audiences'),api('/synergy.github.io/synergychain/p13/comparisons'),api('/synergy.github.io/synergychain/p13/overview')]);
 const audiences=ar.audiences||[];$('metric-audiences').textContent=audiences.length;$('metric-reports').textContent=(comp.reports||[]).length;$('metric-api').textContent='OK';
 const root=$('audience-list');root.replaceChildren();for(const a of audiences){const n=el('div','','p13-item');const body=el('div');body.append(el('strong',a.title),el('small',`${a.platform.toUpperCase()} · ${t('runtime.memberCount','{count} участников · {active} активных',{count:a.size,active:a.active_size})}`),el('small',t('runtime.expiry','До {date}',{date:a.expires_at.slice(0,10)})));n.append(body);root.append(n)}if(!audiences.length)root.append(el('p',t('status.audienceEmpty','Аудитории ещё не загружены.'),'p13-empty'));
 for(const id of ['compare-left','compare-right']){const select=$(id);select.replaceChildren();for(const a of audiences){const option=el('option',`${a.title} · ${a.platform}`);option.value=a.id;select.append(option)}}
 if(audiences.length>1)$('compare-right').selectedIndex=1;
 const rr=$('report-list');rr.replaceChildren();for(const a of comp.reports||[]){const n=el('div','','p13-item'),body=el('div');body.append(el('strong',a.label),el('small',`${a.platform} · ${t('runtime.reportCounts','{intersection} общих · {active} активных',{intersection:a.intersection,active:a.active_intersection})}`),el('small',t('runtime.reportScore','Жаккар {score}% · до {date}',{score:(100*a.jaccard).toFixed(1),date:a.expires_at.slice(0,10)})));n.append(body);rr.append(n)}if(!comp.reports?.length)rr.append(el('p',t('status.reportsEmpty','Сохранённых отчётов пока нет.'),'p13-empty'));
}
$('import-form').addEventListener('submit',async e=>{e.preventDefault();const f=new FormData(e.target);try{const members=lines(f.get('members')),active=lines(f.get('active'));if(members.length>3000||active.length>3000)throw Error(t('runtime.limit','Лимит: {count} идентификаторов',{count:3000}));
 const r=await api('/synergy.github.io/synergychain/audiences',{method:'POST',body:{title:f.get('title'),platform:f.get('platform'),members,active,authorized:f.has('authorized'),retention_days:30}});feedback(t('runtime.saved','Аудитория сохранена: {count} участников, {active} активных. ID не сохранены в открытом виде.',{count:r.count,active:r.active_count}));e.target.reset();await refresh()}catch(err){feedback(err.message,true)}});
$('compare-form').addEventListener('submit',async e=>{e.preventDefault();const f=new FormData(e.target);try{const r=await api('/synergy.github.io/synergychain/p13/comparisons',{method:'POST',body:Object.fromEntries(f.entries())});$('latest-comparison').textContent=t('runtime.compareResult','{intersection} общих участников · {active} общих активных · Jaccard {score}%',{intersection:r.intersection,active:r.active_intersection,score:(100*r.jaccard).toFixed(2)});feedback(t('runtime.compareSaved','Расчёт завершён. Создан проверяемый отчёт без идентификаторов участников.'));await refresh()}catch(err){feedback(err.message,true)}});
$('refresh-audiences').addEventListener('click',()=>refresh().catch(e=>feedback(e.message,true)));
api('/synergy.github.io/synergychain/session').then(async r=>{me=r.user;$('login-needed').hidden=true;$('workspace').hidden=false;$('auth-indicator').textContent=`● ${me.role} · ${me.email}`;feedback(t('runtime.sessionActive','Командная сессия активна. Источники данных ограничены организацией.'));await refresh()}).catch(e=>{$('login-needed').hidden=false;$('workspace').hidden=true;$('auth-indicator').textContent='● '+t('status.loginRequired','Вход обязателен');feedback(t('runtime.loginPrefix','Сначала авторизуйтесь в CaseFlow Team: {detail}',{detail:e.message}),true)});
})();

window.addEventListener('synergy:localechange',()=>{if(me)refresh().catch(()=>{});});
