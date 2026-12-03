'use strict';
const API='/synergy.github.io/synergychain/api/v1';
const $=id=>document.getElementById(id);
let authenticated=false;
let repos=[];
const tr=(key,source,params={})=>{const fullKey=`nexus.runtime.${key}`,value=window.SynergyPortalLanguage?.t?.(fullKey,params);return value&&value!==fullKey?value:String(source).replace(/\{([A-Za-z0-9_.-]+)\}/g,(_,name)=>String(params[name]??`{${name}}`));};
const shortStatus=v=>v==='configured-not-verified'?tr('status.check','Проверьте'):v==='configured'?tr('status.connected','Подключено'):v==='not-configured'?tr('status.notConnected','Не подключено'):tr('status.noData','Нет данных');
function setText(id,v){const e=$(id);if(e)e.textContent=v;}
async function api(path,options={}){
 const res=await fetch(path.startsWith('/synergy.github.io/synergychain/api/v3/')?path:API+path,{credentials:'same-origin',cache:'no-store',headers:{'Content-Type':'application/json'},...options});
 let body;try{body=await res.json()}catch{body={detail:'Ответ сервера не JSON'}}
 if(!res.ok)throw Error(typeof body.detail==='string'?body.detail:`HTTP ${res.status}`);return body;
}
function notify(element,message){element.textContent=message;}
async function bootstrap(){
 try{
  const s=await api('/synergy.github.io/synergychain/session');authenticated=s.authenticated;
  setText('auth-state',s.authenticated?tr('auth.confirmed','Авторизация подтверждена'):s.login_enabled?tr('auth.required','Требуется авторизация'):tr('auth.unavailable','Вход недоступен'));
  $('login-form').hidden=s.authenticated||!s.login_enabled;$('logout').hidden=!s.authenticated;
  if(!s.authenticated){
   const h=await api('/synergy.github.io/synergychain/health');setText('live-status',h.status==='running'?tr('health.loginToCheck','API доступен · войдите для проверки подключений'):tr('service.unavailable','Сервис временно недоступен'));
   setText('ai-state',tr('auth.loginToCheck','Войдите, чтобы проверить подключение'));setText('cloud-state',tr('auth.loginToCheck','Войдите, чтобы проверить подключение'));return;
  }
  const [h,r]=await Promise.all([api('/synergy.github.io/synergychain/health'),api('/synergy.github.io/synergychain/api/v3/system/readiness')]);
  setText('live-status',h.status==='running'?tr('health.available','Панель оператора доступна'):tr('service.unavailable','Сервис временно недоступен'));
  const status=v=>v==='configured-not-verified'?tr('status.configuredNeedsCheck','Подключение задано · нужна проверка'):shortStatus(v);
  setText('ai-state',status(r.gemini?.state));setText('cloud-state',status(r.cloud_run?.state));
 }catch(err){
  setText('ai-state',tr('error.connectionCheck','Не удалось проверить подключение'));setText('cloud-state',tr('error.connectionCheck','Не удалось проверить подключение'));
  setText('live-status',tr('error.apiCheck','Не удалось проверить доступность API'));
  if(!authenticated){setText('auth-state',tr('error.authCheck','Не удалось проверить вход'));$('login-form').hidden=true;$('logout').hidden=true;}
 }
}
 $('login-form').addEventListener('submit',async e=>{e.preventDefault();try{await api('/synergy.github.io/synergychain/auth/login',{method:'POST',body:JSON.stringify({password:$('login-pass').value})});$('login-pass').value='';await bootstrap();}catch(err){setText('auth-state',tr('error.loginPrefix','Вход не выполнен: {error}',{error:err.message}))}});
$('logout').addEventListener('click',async()=>{try{await api('/synergy.github.io/synergychain/auth/logout',{method:'POST'});}finally{authenticated=false;repos=[];paintRepos();await bootstrap()}});
for(const button of document.querySelectorAll('[data-tab]'))button.addEventListener('click',()=>{
 for(const b of document.querySelectorAll('[data-tab]')){b.classList.toggle('active',b===button);b.setAttribute('aria-selected',b===button?'true':'false')}
 for(const c of document.querySelectorAll('[data-content]'))c.classList.toggle('active',c.dataset.content===button.dataset.tab);
});
function paintRepos(){const q=$('repo-search').value.trim().toLowerCase();const shown=repos.filter(x=>x.full_name.toLowerCase().includes(q));const list=$('repo-list');list.replaceChildren();setText('repo-counter',tr('repos.count','Получено: {count}',{count:repos.length}));if(!shown.length){const empty=document.createElement('div');empty.className='empty';empty.textContent=repos.length?tr('repos.noMatches','Ничего не найдено'):tr('repos.liveNotLoaded','Живой реестр пока не получен');list.append(empty);return}
 for(const r of shown){const item=document.createElement('div');item.className='repo-item';const a=document.createElement('a');a.textContent=r.full_name;a.href=r.url==='#'?'https://github.com/'+encodeURI(r.full_name):r.url;a.rel='noopener noreferrer';a.target='_blank';const sm=document.createElement('small');sm.textContent=[r.private?'PRIVATE':'PUBLIC',r.language||'—',r.archived?'ARCHIVED':''].filter(Boolean).join(' / ');item.append(a,sm);list.append(item)}
}
$('repo-search').addEventListener('input',paintRepos);
$('show-audit').addEventListener('click',async()=>{setText('repos-status',tr('repos.loadingSnapshot','Загрузка списка…'));try{const data=await api('/synergy.github.io/synergychain/repository-audit');repos=data.repositories.map(r=>({full_name:r.full_name,url:'#',private:null,language:r.role,archived:false}));paintRepos();setText('repos-status',tr('repos.snapshot','{count} репозитория: проверенный снимок каталога, НЕ живое подключение. Для ссылок и текущего состояния нажмите LIVE GITHUB.',{count:data.audited_count}));}catch(err){setText('repos-status',tr('repos.snapshotError','Снимок каталога: {error}',{error:err.message}))}});

 $('load-repos').addEventListener('click',async()=>{setText('repos-status',tr('repos.loadingGithub','Загрузка GitHub…'));try{const data=await api('/synergy.github.io/synergychain/repositories');repos=data.repositories||[];paintRepos();setText('repos-status',tr('repos.loadedGithub','Получено {count} репозиториев. В сохранённом списке — {snapshot}. Состав может отличаться из-за прав доступа.',{count:data.count,snapshot:data.snapshot_count}));}catch(err){setText('repos-status',tr('repos.githubError','GitHub: {error}',{error:err.message}))}});
$('load-cloud').addEventListener('click',async()=>{const el=$('cloud-list');el.replaceChildren();const p=document.createElement('div');p.className='empty';p.textContent=tr('cloud.checking','Проверка Cloud Run…');el.append(p);try{const r=await api('/synergy.github.io/synergychain/cloud/services');el.replaceChildren();if(!r.services.length){p.textContent=tr('cloud.empty','Сервисы не найдены в выбранном проекте/регионе.');el.append(p)}for(const svc of r.services){const row=document.createElement('div');row.className='repo-item';const label=document.createElement('strong');label.textContent=svc.name;const small=document.createElement('small');small.textContent=svc.latest_ready_revision||tr('cloud.revisionUnknown','READY REVISION NOT VERIFIED');row.append(label,small);el.append(row)}}catch(err){p.textContent=tr('cloud.error','Cloud Run: {error}',{error:err.message});el.replaceChildren(p)}});
 $('chat-form').addEventListener('submit',async e=>{e.preventDefault();const msg=$('chat-input').value.trim();if(!msg)return;const out=$('chat-output');const b=document.createElement('div');b.className='bubble user';b.textContent=msg;out.append(b);$('chat-input').value='';const ans=document.createElement('div');ans.className='bubble';ans.textContent=tr('chat.generating','Генерация…');out.append(ans);out.scrollTop=out.scrollHeight;try{const r=await api('/synergy.github.io/synergychain/ai/chat',{method:'POST',body:JSON.stringify({message:msg,model:$('ai-model').value})});ans.textContent=r.answer}catch(err){ans.textContent=tr('chat.geminiError','Gemini: {error}',{error:err.message})}out.scrollTop=out.scrollHeight});
bootstrap();
