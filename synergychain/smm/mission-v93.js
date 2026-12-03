/* Read-only, real runtime status. Never substitutes demonstration data for authenticated results. */
(()=>{'use strict';
const s=(id)=>document.getElementById(id);
const fallback={
  refreshing:'ПРОВЕРЯЮ…', preparing:'Подготовка к проверке…',
  apiOk:'API отвечает', noConnection:'Нет связи', serverUnavailable:'Сервер FastAPI недоступен',
  version:'Версия', versionMissing:'не указана', authenticated:'Авторизован', loginRequired:'Нужен вход',
  operatorSession:'Рабочая сессия оператора', loginHint:'Войти можно в ИИ СММ / ИИ Лид-РАДАР',
  unchecked:'Не проверено', sessionError:'Ошибка запроса к сессии', teamReady:'Команда: вход есть',
  role:'Роль', roleUnknown:'неизвестно', teamLogin:'Нужен вход в Team', teamStorage:'CaseFlow Team хранит данные отдельно',
  modules:'Модулей: {count}', registryNote:'Реестр не подтверждает внешние интеграции',
  noData:'Нет данных', catalogUnavailable:'Каталог API недоступен', checkedAt:'Проверка выполнена: {time}'
};
const key=(name)=>`workspaces.status.${name}`;
const t=(name,params={})=>{
  const value=window.SynergyPortalLanguage?.t?.(key(name),params);
  return value && value!==key(name) ? value : fallback[name].replace(/\{([A-Za-z0-9_.-]+)\}/g,(_,p)=>String(params[p]??`{${p}}`));
};
function set(id,value,state='off',note){const x=s(id);if(!x)return;x.querySelector('strong').textContent=value;x.dataset.state=state;if(note)x.querySelector('p').textContent=note}
let latest=null,pending=false;
function render(){
  const b=s('s93-refresh');
  if(b){b.disabled=pending;b.textContent=pending?t('refreshing'):(window.SynergyPortalLanguage?.t?.('workspaces.connections.refresh')||'Обновить ↻');}
  const last=s('s93-last');
  if(last)last.textContent=latest?t('checkedAt',{time:latest.checkedTime}):t('preparing');
  if(!latest)return;
  const [health,operator,team,modules]=latest.result;
  if(health.status==='fulfilled')set('s93-gateway',t('apiOk'),'ok',`${t('version')}: ${String(health.value.version||t('versionMissing'))}`);
  else set('s93-gateway',t('noConnection'),'off',t('serverUnavailable'));
  if(operator.status==='fulfilled')set('s93-operator',operator.value.authenticated?t('authenticated'):t('loginRequired'),operator.value.authenticated?'ok':'off',operator.value.authenticated?t('operatorSession'):t('loginHint'));
  else set('s93-operator',t('unchecked'),'off',t('sessionError'));
  if(team.status==='fulfilled')set('s93-team',t('teamReady'),'ok',`${t('role')}: ${String(team.value.user?.role||t('roleUnknown'))}`);
  else set('s93-team',t('teamLogin'),'off',t('teamStorage'));
  if(modules.status==='fulfilled')set('s93-catalog',t('modules',{count:modules.value.modules?.length??'—'}),'ok',t('registryNote'));
  else set('s93-catalog',t('noData'),'off',t('catalogUnavailable'));
}
async function get(path){let r=await fetch(path,{credentials:'same-origin',cache:'no-store'});if(!r.ok)throw new Error('HTTP '+r.status);return r.json()}
async function refresh(){
  if(window.SynergyPortalLanguage?.ready)await window.SynergyPortalLanguage.ready();
  pending=true;render();
  const result=await Promise.allSettled([get('/synergy.github.io/synergychain/api/v1/health'),get('/synergy.github.io/synergychain/api/v1/session'),get('/synergy.github.io/synergychain/api/v2/smm/team/session'),get('/synergy.github.io/synergychain/api/v1/modules')]);
  latest={result,checkedTime:new Date().toLocaleTimeString('ru-RU')};pending=false;render();
}
s('s93-refresh')?.addEventListener('click',refresh);
window.addEventListener('synergy:localechange',render);
refresh();
})();
