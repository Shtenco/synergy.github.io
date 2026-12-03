/* SYNERGY Workspaces V8.8 — real authenticated API interactions; no fabricated success */
(()=>{'use strict';
const $=id=>document.getElementById(id), page=document.body.dataset.workspace;
const url=(s)=>s==='chat'?'/synergy.github.io/synergychain/api/v1/ai/chat':'/synergy.github.io/synergychain/api/v1/smm/studio/'+s;
const t=(key,source,params={})=>{const ns=page==='ai'?'smm.aiStudio.runtime.':'leadRadar.';const value=window.SynergyPortalLanguage?.t?.(ns+key,params);return value&&value!==ns+key?value:String(source).replace(/\{([A-Za-z0-9_.-]+)\}/g,(_,name)=>String(params[name]??'{'+name+'}'));};
function el(tag,cls,content){const n=document.createElement(tag);if(cls)n.className=cls;if(content!==undefined)n.textContent=String(content);return n}
function clear(n){n.replaceChildren();n.classList.add('ready');n.classList.remove('error')}
function error(n,message){n.replaceChildren(el('div','',String(message)));n.classList.add('error');n.classList.remove('ready')}
function lines(id,max){return $(id).value.split(/\r?\n/).map(s=>s.trim()).filter(Boolean).slice(0,max)}
async function request(route,payload){const response=await fetch(url(route),{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});let body={};try{body=await response.json()}catch{throw Error(t('state.unexpected','Сервер вернул некорректный ответ'))};if(!response.ok)throw Error(typeof body.detail==='string'?body.detail:(response.status===401?t('state.loginRequired','Сначала войдите в систему'):t('state.http','HTTP {status}',{status:response.status})));return body}
async function query(route){const response=await fetch(url(route),{credentials:'same-origin'});const body=await response.json();if(!response.ok)throw Error(body.detail||`HTTP ${response.status}`);return body}
function showList(node,items,label){clear(node);node.append(el('strong','result-title',label));if(!items?.length){node.append(el('p','helper',t('result.noResults','Нет результатов для выбранных данных')));return}const div=el('div','result-list');for(const it of items){const r=el('article','result');r.append(el('div','result-title',it.title));if(it.note)r.append(el('small','',it.note));div.append(r)}node.append(div)}
/* Save selected ИИ Лид-Радар results into the signed-in user's ИИ CRM. */
function caseflowHandoff(out,rows){
 if(!rows?.length)return;
 const wrap=el('section','synv9-card');wrap.style.marginTop='18px';wrap.setAttribute('aria-label',t('crm.aria','Сохранить ИИ Лид-Радар в ИИ CRM'));
 wrap.append(el('h3','',t('crm.heading','РЕЗУЛЬТАТЫ LEAD RADAR → ИИ CRM')));
 wrap.append(el('p','helper',t('crm.description','Сохраняйте нужные сигналы в CRM аккаунта SYNERGY. Импорт не отправляет сообщения.')));
 rows.forEach((r,i)=>{
   const row=el('div','result');row.style.display='flex';row.style.alignItems='center';row.style.justifyContent='space-between';row.style.gap='12px';
   row.append(el('span','',`${r.label||'Сигнал'} · ${Number(r.score||0)}/100 · ${(r.text||'').slice(0,110)}`));
   const button=el('button','btn secondary',t('crm.save','Сохранить в ИИ CRM'));button.type='button';button.style.flexShrink='0';
   button.addEventListener('click',async()=>{
     button.disabled=true;button.textContent=t('crm.saving','Сохраняю…');
     try{
       if(!window.SynergyCRMBridge)throw Error(t('crm.bridgeError','Модуль связи с CRM не загружен. Обновите страницу.'));
       await window.SynergyCRMBridge.saveLeads([{
         text:r.text,score:r.score,label:r.label,verdict:r.label,reasons:r.reasons,
         platform:$('radar-profile')?.selectedOptions?.[0]?.textContent||'ИИ Лид-Радар',
         source_group:'AI ИИ Лид-Радар',source_url:r.source_url||r.url||'',profile:r.profile||''
       }],'AI ИИ Лид-Радар');
       button.textContent=t('crm.saved','Сохранено в ИИ CRM ✓');
     }catch(err){
       button.textContent=t('crm.retry','Повторить сохранение');
       if(String(err.message).includes('Войдите в единый аккаунт')){
         const link=el('a','helper',t('crm.signin','Открыть единый вход →'));link.href='/synergy.github.io/synergychain/auth/?next=%2Fportal%2Fautopilot%2F';link.style.marginLeft='10px';row.append(link);
       }
       const note=el('small','helper',err.message);row.append(note);
     }finally{button.disabled=false}
   });
   row.append(button);wrap.append(row);
 });
 out.append(wrap);
}
function bindForm(id,output,route,payload,render){const form=$(id),out=$(output);if(!form||!out)return;form.addEventListener('submit',async e=>{e.preventDefault();const button=form.querySelector('button[type=submit]');let old=button?.textContent||'';if(button){button.disabled=true;button.textContent=t('form.busy','ВЫПОЛНЯЮ…')}out.textContent=t('form.loading','Выполняется запрос к Python API…');out.classList.remove('ready','error');try{const p=payload();const resp=await request(route,p);render(out,resp)}catch(err){error(out,err.message)}finally{if(button){button.disabled=false;button.textContent=old}}})}
async function loadAuth(){try{const r=await fetch('/synergy.github.io/synergychain/api/v1/session',{credentials:'same-origin'});const s=await r.json();$('auth-status').textContent=s.authenticated?t('auth.connected','● ОПЕРАТОР ПОДКЛЮЧЁН'):t('auth.required','○ ТРЕБУЕТСЯ ВХОД');$('auth-status').classList.toggle('ok',!!s.authenticated);$('login-area').hidden=!!s.authenticated;if(s.authenticated&&page==='radar')await loadProfiles()}catch{$('auth-status').textContent=t('auth.unavailable','○ API НЕДОСТУПЕН')}}
$('auth-form')?.addEventListener('submit',async e=>{e.preventDefault();const out=$('auth-message');try{const resp=await fetch('/synergy.github.io/synergychain/api/v1/auth/login',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({password:$('auth-pass').value})});if(!resp.ok)throw Error(t('auth.serverError','Проверь пароль или настройки сервера ({status})',{status:resp.status}));$('auth-pass').value='';out.textContent=t('auth.success','Вход выполнен');await loadAuth()}catch(err){out.textContent=err.message}});
async function loadProfiles(){try{const data=await query('profiles');for(const id of ['radar-profile','queries-profile']){const select=$(id);const current=select.value;select.replaceChildren();for(const r of data.profiles){const o=el('option','',r.name);o.value=r.id;select.append(o)}if(current)select.value=current}}catch(e){error($('radar-results'),e.message)}}
if(page==='radar'){
 bindForm('radar-form','radar-results','analyze-leads',()=>({profile_id:$('radar-profile').value||null,items:lines('radar-lines',100).map(text=>({text}))}),(out,data)=>{showList(out,data.results.map(r=>({title:`${r.label} · ${r.score} / 100 · ${r.text}`,note:(r.reasons||[]).join(' · ')})),t('output.leadsHeading','{count} обращений · оригинальный ИИ Лид-Радар',{count:data.count}));$('metric-samples').textContent=data.count;$('metric-hot').textContent=data.results.filter(r=>r.label==='HOT').length;$('metric-warm').textContent=data.results.filter(r=>r.label==='WARM').length;caseflowHandoff(out,data.results)});
 bindForm('queries-form','queries-results','queries',()=>({profile_id:$('queries-profile').value||null,pasted_queries:$('queries-lines').value}), (out,data)=>{clear(out);out.append(el('strong','',t('output.queriesHeading','{count} поисковых формулировок',{count:data.count})));const area=el('textarea','field textarea previewbox');area.value=data.queries.join('\n');area.readOnly=true;area.style.marginTop='12px';area.setAttribute('aria-label',t('output.queriesLabel','Готовые поисковые запросы'));out.append(area);const copy=el('button','btn secondary',t('output.copy','КОПИРОВАТЬ'));copy.type='button';copy.style.marginTop='9px';copy.addEventListener('click',()=>navigator.clipboard?.writeText(area.value).then(()=>{copy.textContent=t('output.copied','СКОПИРОВАНО')}).catch(()=>{area.focus();area.select()}));out.append(copy)});
 bindForm('bm25-form','bm25-results','index-search',()=>({query:$('bm25-query').value,rows:lines('bm25-docs',120).map(text=>({text})),limit:25}), (out,data)=>showList(out,data.matches.map(m=>({title:m.text||'(без текста)',note:t('output.similarity','Сходство · {score}',{score:Number(m.index_hybrid_score??0).toFixed(2)})})),t('output.bm25Heading','Найдено {count} из {indexed} · BM25 / FTS5',{count:data.matches.length,indexed:data.indexed})));
}
if(page==='ai'){
 bindForm('ai-form','ai-results','chat',()=>({model:$('ai-model').value,message:[`Ты редактор корпоративного SMM. Пиши на ${({ru:'русском языке',en:'английском языке',kk:'казахском языке',be:'белорусском языке',uk:'украинском языке',hy:'армянском языке',ky:'кыргызском языке',uz:'узбекском языке',tg:'таджикском языке'}[document.documentElement.lang]||'русском языке')}. Задача: ${$('ai-task').value}.`, `Продукт: ${$('ai-product').value}.`, `Целевая аудитория: ${$('ai-audience').value}.`, `Тон: ${$('ai-tone').value}.`, 'Создай практический, оригинальный и проверяемый контент без выдуманных фактов. Не раскрывай персональные данные.'].join('\n')}),(out,data)=>{clear(out);const text=typeof data.answer==='string'?data.answer:typeof data.reply==='string'?data.reply:typeof data.text==='string'?data.text:JSON.stringify(data,null,2);out.append(el('div','previewbox',text))});
 bindForm('competitor-form','competitor-results','competitors',()=>({posts:lines('competitor-lines',100).map(line=>{const x=line.split('|');const nums=x.slice(1,5).map(v=>Number(v?.trim()||0));if(nums.some(n=>!Number.isInteger(n)||n<0))throw Error(t('input.metricsInteger','Метрики должны быть целыми неотрицательными числами'));return{text:x[0].trim(),views:nums[0]||0,likes:nums[1]||0,comments:nums[2]||0,shares:nums[3]||0}}),top_n:10}),(out,data)=>{clear(out);const a=data.analysis;out.append(el('h4','',t('analysis.postsCount','Проанализировано: {count} постов',{count:a.posts})));for(const [title,key] of [[t('analysis.topics','Темы'),'topics'],[t('analysis.hashtags','Хэштеги'),'hashtags'],[t('analysis.headlines','Заголовки'),'headlines']]){out.append(el('b','result-title',title));const group=el('div','result-list');for(const x of (a.by_engagement?.[key]||[]).slice(0,7)){const n=el('div','result',x.text||'—');n.append(el('small','',t('analysis.frequencyScore','Частота: {frequency} · Оценка: {score}',{frequency:x.posts,score:x.score})));group.append(n)}out.append(group)}});
 bindForm('timing-form','timing-results','posting-times',()=>({posts:lines('timing-lines',300).map(line=>{const v=line.split('|').map(x=>x.trim());const ts=Math.trunc(Date.parse(v[0])/1000);const n=v.slice(1,5).map(x=>Number(x||0));if(!Number.isFinite(ts)||n.some(x=>!Number.isInteger(x)||x<0))throw Error(t('input.timingFormat','Формат: дата | лайки | комментарии | репосты | просмотры'));return{ts,likes:n[0]||0,comments:n[1]||0,shares:n[2]||0,views:n[3]||0}}),tz_offset_hours:Number($('timing-tz').value)}),(out,data)=>{clear(out);out.append(el('strong','',t('analysis.postsCount','Проанализировано: {count} постов',{count:data.used_posts})));for(const [title,key] of [[t('analysis.bestHours','Лучшие часы'),'best_hours'],[t('analysis.bestDays','Лучшие дни'),'best_days']]){out.append(el('h4','',title));for(const v of (data[key]||[]).slice(0,5)){const n=el('div','result',v.label+' · '+Number(v.adjusted_score||0).toFixed(2));n.append(el('small','',t('analysis.postsConfidence','Постов: {posts} · Достоверность: {confidence}',{posts:v.posts,confidence:v.confidence})));out.append(n)}}});
}
window.addEventListener('synergy:localechange',()=>{if(page==='radar')loadAuth()});
loadAuth();
})();
