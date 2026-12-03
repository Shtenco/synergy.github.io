/* SYNERGY social automation. The VK token stays in this tab; allowed calls go straight to VK API from the user's browser. No local extension or server proxy is used. */
(()=>{'use strict';
 const vault=new Map();
 const tr=(key,fallback,params={})=>{if(document.documentElement.dataset.synPath!=='smm/control-center.html')return fallback;const full='smm.control.runtime.'+key,value=window.SynergyPortalLanguage?.t?.(full,params);return String(value&&value!==full?value:fallback).replace(/\{([A-Za-z0-9_.-]+)\}/g,(_,name)=>String(params[name]??'{'+name+'}'))};
 const fixedErrorText=new Map([
  ["Сначала подключите VK в настройках", "smm.control.runtime.connector.fixedError.002"],
  ["Достигнут защитный лимит: не более 30 лайков за сутки в этой вкладке", "smm.control.runtime.connector.fixedError.003"],
  ["Этот объект уже отмечен как обработанный, повторный лайк пропущен", "smm.control.runtime.connector.fixedError.004"],
  ["Достигнут защитный лимит: не более 30 сообщений VK за сутки в этой вкладке", "smm.control.runtime.connector.fixedError.005"],
  ["Сначала заполните ключи", "smm.control.runtime.connector.fixedError.006"],
  ["Данные сохранены. Выполните проверку VK, чтобы подтвердить токен и доступ к API.", "smm.control.runtime.connector.fixedError.007"],
  ["Нужно подтвердить работу только со своим аккаунтом", "smm.control.runtime.connector.fixedError.008"],
  ["Добавление друзей и массовые сообщения VK здесь отключены", "smm.control.runtime.connector.fixedError.009"],
  ["Укажите хотя бы одну ключевую фразу", "smm.control.runtime.connector.fixedError.010"],
  ["Укажите ID, screen name или ссылку VK на сообщество", "smm.control.runtime.connector.fixedError.011"],
  ["Принимаются только ссылки на vk.com", "smm.control.runtime.connector.fixedError.012"],
  ["Некорректный ID сообщества VK", "smm.control.runtime.connector.fixedError.013"],
  ["VK не вернул сведения об этом сообществе", "smm.control.runtime.connector.fixedError.014"],
  ["Напишите тему или ключевые слова для поиска публикаций", "smm.control.runtime.connector.fixedError.015"],
  ["Укажите тему или ключевые слова для поиска вирусных публикаций", "smm.control.runtime.connector.fixedError.016"],
  ["Укажите числовой ID пользователя или сообщества VK", "smm.control.runtime.connector.fixedError.017"],
  ["VK не вернул ID подключённого профиля", "smm.control.runtime.connector.fixedError.018"],
  ["Укажите ссылку на публичный профиль или сообщество VK", "smm.control.runtime.connector.fixedError.019"],
  ["Проверьте ссылку VK", "smm.control.runtime.connector.fixedError.020"],
  ["Поддерживаются только ссылки на vk.com", "smm.control.runtime.connector.fixedError.021"],
  ["Укажите корректный публичный адрес VK", "smm.control.runtime.connector.fixedError.022"],
  ["Адрес должен вести на публичный профиль или сообщество VK", "smm.control.runtime.connector.fixedError.023"],
  ["Укажите ID или ссылки сообществ VK", "smm.control.runtime.connector.fixedError.024"],
  ["Выберите, где искать недавние лайки: публикации, фото или истории", "smm.control.runtime.connector.fixedError.025"],
  ["VK не вернул ID подключённого аккаунта", "smm.control.runtime.connector.fixedError.026"],
  ["Подтвердите взаимные лайки в своём VK-аккаунте", "smm.control.runtime.connector.fixedError.027"],
  ["Предварительный список не найден или устарел. Сначала проверьте недавние лайки заново", "smm.control.runtime.connector.fixedError.028"],
  ["Подключён другой VK-аккаунт. Проверьте список заново для текущего аккаунта", "smm.control.runtime.connector.fixedError.029"],
  ["Выберите, где ставить лайки: публикации, фото или истории", "smm.control.runtime.connector.fixedError.030"],
  ["Защитный дневной лимит лайков уже исчерпан", "smm.control.runtime.connector.fixedError.031"],
  ["Сначала сохраните Bot Token Telegram в настройках", "smm.control.runtime.connector.fixedError.032"],
  ["Для реального запуска подтвердите работу только со своим аккаунтом и разрешёнными ресурсами", "smm.control.runtime.connector.fixedError.033"],
  ["Для отправки сообщений заполните текст сообщения", "smm.control.runtime.connector.fixedError.034"],
  ["Сначала добавьте ключ нужной соцсети в настройках чата", "smm.control.runtime.connector.fixedError.035"],
  ["VK не вернул профиль подключённого аккаунта", "smm.control.runtime.connector.fixedError.036"],
  ["Этот метод пока не включён в список VK API портала", "smm.control.runtime.connector.fixedError.037"]]);
 const fixedReasonKeys=new Map([
  ['Платформа сообщила об ограничении','smm.control.runtime.connector.fixedError.reasonDefault'],
  ['VK вернул ограничение частоты запросов','smm.control.runtime.connector.fixedError.reasonVkRate'],
  ['VK вернул flood control','smm.control.runtime.connector.fixedError.reasonVkFlood'],
  ['VK запросил капчу','smm.control.runtime.connector.fixedError.reasonVkCaptcha'],
  ['VK требует проверки безопасности','smm.control.runtime.connector.fixedError.reasonVkSecurity'],
  ['VK ограничил доступ','smm.control.runtime.connector.fixedError.reasonVkLimited'],
  ['VK отклонил авторизацию или ограничил аккаунт','smm.control.runtime.connector.fixedError.reasonVkAuth'],
  ['VK не подтвердил результат запроса. Проверьте аккаунт и историю действий перед продолжением.','smm.control.runtime.connector.fixedError.reasonVkUncertain'],
  ['Остановлено в другой вкладке','smm.control.runtime.connector.fixedError.reasonOtherTab'],
  ['требуется проверка','smm.control.runtime.connector.fixedError.reasonReview']
 ]);
 const fixedPhrase=(key,fallback,params={})=>tr(key,fallback,params);
 const displayError=value=>{
  const text=String(value?.message??value??'');
  const key=fixedErrorText.get(text)||fixedReasonKeys.get(text);
  if(key)return tr(key.replace('smm.control.runtime.',''),text);
  let m=text.match(/^Пауза действует ещё (\d+) сек\.$/);if(m)return fixedPhrase('connector.fixedError.pauseRemaining','Пауза действует ещё {seconds} сек.',{seconds:m[1]});
  m=text.match(/^VK завершил сценарий частично: ошибок (\d+)\. Откройте результат и проверьте неуспешные методы$/);if(m)return fixedPhrase('connector.fixedError.partialExecution','VK завершил сценарий частично: ошибок {errors}. Откройте результат и проверьте неуспешные методы',{errors:m[1]});
  m=text.match(/^(VK|TELEGRAM) очередь остановлена: (.*?)(?: \(ещё (\d+) сек\.\))?$/);if(m){const reason=displayError(m[2]),suffix=m[3]?fixedPhrase('connector.fixedError.queueSuffix',' (ещё {seconds} сек.)',{seconds:m[3]}):'';return fixedPhrase('connector.fixedError.queueStopped','{platform} очередь остановлена: {reason}{suffix}',{platform:m[1],reason,suffix})}
  m=text.match(/^(VK|TELEGRAM) остановлен в другой вкладке: (.*)$/);if(m)return fixedPhrase('connector.fixedError.queueOtherTab','{platform} остановлен в другой вкладке: {reason}',{platform:m[1],reason:displayError(m[2])});
  m=text.match(/^(VK|TELEGRAM): очередь остановлена\. (.*)$/);if(m)return fixedPhrase('connector.fixedError.queueNotification','{platform}: очередь остановлена. {reason}',{platform:m[1],reason:displayError(m[2])});
  m=text.match(/^(VK|TELEGRAM): очередь возобновлена вручную$/);if(m)return fixedPhrase('connector.fixedError.resumeNotification','{platform}: очередь возобновлена вручную',{platform:m[1]});
  m=text.match(/^Telegram вернул 429; дождитесь retry_after=(\d+) сек\.$/);if(m)return fixedPhrase('connector.fixedError.telegramRetry','Telegram вернул 429; дождитесь retry_after={seconds} сек.',{seconds:m[1]});
  if(text==='Telegram вернул HTTP 429.')return fixedPhrase('connector.fixedError.telegramHttp','Telegram вернул HTTP 429.');
  return text;
 };

 // Remove credentials left by older builds: sessionStorage survives reloads.
 try{sessionStorage.removeItem('synergy-connectors-session')}catch{}
 function extractVkAccessToken(value){const raw=String(value||'').trim();if(!raw)return '';try{const url=new URL(raw);const fragment=new URLSearchParams(url.hash.replace(/^#/,'')).get('access_token');return fragment||url.searchParams.get('access_token')||raw}catch{}const match=raw.match(/[?#&]access_token=([^&#\s]+)/i);if(!match)return raw;try{return decodeURIComponent(match[1])}catch{return match[1]}}
 // If VK redirected directly back to this page, keep only the token in tab memory and scrub OAuth data from the address bar.
 try{const fragment=new URLSearchParams(location.hash.replace(/^#/,'') );const token=fragment.get('access_token');if(token){vault.set('vk',{access_token:token});const safe=new URL(location.href);safe.hash='';for(const key of ['access_token','expires_in','user_id','email','state','code'])safe.searchParams.delete(key);history.replaceState(history.state,'',safe.pathname+safe.search)}}catch{}
 const services=[
  {id:'vk',name:'VK',fields:[['access_token','VK access token (ручной ввод сохранён)','password']]},
  {id:'telegram',name:'Telegram',fields:[['bot_token','Bot token','password']]},
  {id:'meta',name:'Meta / Instagram / Facebook',fields:[['access_token','Access token','password'],['page_id','Page ID','text'],['ig_user_id','Instagram User ID','text']]},
  {id:'whatsapp',name:'WhatsApp',fields:[['access_token','Access token','password'],['phone_number_id','Phone Number ID','text'],['waba_id','WABA ID','text']]},
  {id:'ok',name:'OK',fields:[['access_token','Access token','password'],['application_key','Application key','password'],['application_secret','Application secret (только память вкладки)','password']]},
  {id:'youtube',name:'YouTube',fields:[['access_token','OAuth access token','password'],['api_key','API key','password'],['client_id','OAuth Client ID','text']]},
  {id:'tiktok',name:'TikTok',fields:[['access_token','Access token','password'],['open_id','Open ID','text']]},
  {id:'max',name:'MAX',fields:[['token','Token','password']]},
  {id:'signal',name:'Signal',fields:[['service_url','Локальный URL клиента','url'],['token','Token','password']]}
 ];
 const esc=s=>String(s??'').replace(/[&<>'"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c]));
 const pause=ms=>new Promise(r=>setTimeout(r,Math.round(ms*(0.72+Math.random()*0.62))));
 const randomDelay=(min,max)=>pause((min+Math.random()*Math.max(0,max-min))*1000);
 const get=id=>vault.get(id)||{};
 const SAFETY_KEY='synergy-social-safety-v1';
 const METHOD_TIMES_KEY='synergy-social-method-times-v1',LOG_KEY='synergy-social-safety-log-v1';
 const safety={vk:{interval:1000,paused:false,reason:'',until:0,lastAt:0,queue:Promise.resolve()},telegram:{interval:1000,paused:false,reason:'',until:0,lastAt:0,queue:Promise.resolve()}};
 const safetyLog=[];try{const saved=JSON.parse(localStorage.getItem(LOG_KEY)||'[]');if(Array.isArray(saved))safetyLog.push(...saved.filter(x=>x&&typeof x==='object').slice(-100))}catch{}
 const safetyLoad=()=>{try{const saved=JSON.parse(localStorage.getItem(SAFETY_KEY)||'{}');for(const p of ['vk','telegram'])if(saved[p])Object.assign(safety[p],{paused:!!saved[p].paused,reason:String(saved[p].reason||''),until:Number(saved[p].until)||0,lastAt:Number(saved[p].lastAt)||0})}catch{}};
 const safetySave=platform=>{try{const saved=JSON.parse(localStorage.getItem(SAFETY_KEY)||'{}'),s=safety[platform];saved[platform]={paused:s.paused,reason:s.reason,until:s.until,lastAt:s.lastAt};localStorage.setItem(SAFETY_KEY,JSON.stringify(saved))}catch{}};
 safetyLoad();
 function logSafety(platform,method,event,code='',wait=0){const item={at:new Date().toISOString(),platform,method,event,code:String(code||''),wait_seconds:Math.max(0,Math.ceil(wait/1000))};safetyLog.unshift(item);safetyLog.length=Math.min(safetyLog.length,100);try{localStorage.setItem(LOG_KEY,JSON.stringify(safetyLog))}catch{}window.dispatchEvent(new CustomEvent('synergy-social-safety',{detail:item}));return item}
 function pausePlatform(platform,reason,code='',waitMs=0,method=''){const s=safety[platform];if(!s)return;s.paused=true;s.reason=String(reason||'Платформа сообщила об ограничении').slice(0,180);const n=Number(code),fallback=platform==='vk'?([9,14,17,29,1105].includes(n)?3600000:n===6?60000:([5,16,37].includes(n)?3600000:300000)):(Number(code)===429?300000:300000);const duration=Math.round(Math.max(waitMs,fallback)*(0.85+Math.random()*0.35));s.until=Date.now()+duration;safetySave(platform);logSafety(platform,method,'paused',code,duration);notify(`${platform.toUpperCase()}: очередь остановлена. ${s.reason}`)}
 function resumePlatform(platform){const s=safety[platform];if(!s)return false;if(s.until>Date.now())throw Error(`Пауза действует ещё ${Math.ceil((s.until-Date.now())/1000)} сек.`);s.paused=false;s.reason='';s.until=0;safetySave(platform);logSafety(platform,'','manual_resume');notify(`${platform.toUpperCase()}: очередь возобновлена вручную`);return true}
 function protectionSnapshot(){return Object.fromEntries(['vk','telegram'].map(p=>[p,{paused:safety[p].paused,reason:safety[p].reason,until:safety[p].until,log:safetyLog.filter(x=>x.platform===p).slice(0,30),...(p==='vk'?{daily_likes_used:dailyLikeCount(),daily_messages_used:(()=>{const x=readJson(MESSAGE_DAY_KEY,{});return Number(x.day===utcDay()?x.count:0)||0})(),daily_like_limit:30,daily_message_limit:30}:{})}]))}
 function classifyVkError(code){const n=Number(code);if([6,9,14,17,29,1105,429].includes(n))return {pause:true,wait:n===6?60000:0,reason:n===6?'VK вернул ограничение частоты запросов':n===9?'VK вернул flood control':n===14?'VK запросил капчу':n===17?'VK требует проверки безопасности':n===429?'VK вернул HTTP 429':'VK ограничил доступ'};if([5,16,37].includes(n))return {pause:true,wait:0,reason:'VK отклонил авторизацию или ограничил аккаунт'};return null}
 function enqueue(platform,method,fn,scope=''){const s=safety[platform];const run=async()=>{if(s.paused)throw Object.assign(Error(`${platform.toUpperCase()} очередь остановлена: ${s.reason}${s.until>Date.now()?` (ещё ${Math.ceil((s.until-Date.now())/1000)} сек.)`:''}`),{safetyPaused:true});const lockName=`synergy-social-${platform}-request`;const perform=async()=>{const read=()=>{try{return JSON.parse(localStorage.getItem(SAFETY_KEY)||'{}')}catch{return {}}};let state=read(),saved=state[platform];if(saved?.paused){Object.assign(s,{paused:true,reason:String(saved.reason||'Остановлено в другой вкладке'),until:Number(saved.until)||0});throw Object.assign(Error(`${platform.toUpperCase()} остановлен в другой вкладке: ${s.reason}`),{safetyPaused:true})}const methodKey=`${platform}:${method}`,methodTimes=(()=>{try{return JSON.parse(localStorage.getItem(METHOD_TIMES_KEY)||'{}')}catch{return {}}})();const scopeKey=scope?`${platform}:${String(scope).slice(0,120)}`:'';const chatTimes=(()=>{try{return JSON.parse(localStorage.getItem('synergy-social-chat-times-v1')||'{}')}catch{return {}}})();const globalLast=Math.max(s.lastAt,Number(saved?.lastAt)||0),globalWait=Math.max(0,s.interval-(Date.now()-globalLast)),methodWait=Math.max(0,3000-(Date.now()-(Number(methodTimes[methodKey])||0))),scopeInterval=platform==='telegram'&&scopeKey?3100:0,scopeWait=scopeInterval?Math.max(0,scopeInterval-(Date.now()-(Number(chatTimes[scopeKey])||0))):0,wait=Math.max(globalWait,methodWait,scopeWait);if(wait)await pause(wait);state=read();saved=state[platform];if(s.paused||saved?.paused)throw Object.assign(Error(`${platform.toUpperCase()} очередь остановлена: ${s.reason||saved?.reason||'требуется проверка'}`),{safetyPaused:true});const now=Date.now();s.lastAt=now;safetySave(platform);methodTimes[methodKey]=now;try{localStorage.setItem(METHOD_TIMES_KEY,JSON.stringify(methodTimes))}catch{}if(scopeKey){chatTimes[scopeKey]=now;try{localStorage.setItem('synergy-social-chat-times-v1',JSON.stringify(chatTimes))}catch{}}logSafety(platform,method,'request_started');try{const result=await fn();logSafety(platform,method,'request_ok');return result}catch(error){const code=error?.platformCode||error?.httpStatus||error?.retryAfter||'';if(platform==='vk'){const c=classifyVkError(code);if(c)pausePlatform(platform,c.reason,code,c.wait,method);else if(error?.uncertain)pausePlatform(platform,'VK не подтвердил результат запроса. Проверьте аккаунт и историю действий перед продолжением.', 'uncertain',0,method)}else if(Number(error?.httpStatus)===429||Number(error?.retryAfter)>0){const retry=Number(error?.retryAfter)||0;pausePlatform(platform,retry?`Telegram вернул 429; дождитесь retry_after=${retry} сек.`:'Telegram вернул HTTP 429.',429,retry*1000,method)}logSafety(platform,method,'request_failed',code);throw error}};if(navigator.locks?.request)return navigator.locks.request(lockName,{mode:'exclusive'},perform);return perform()};const task=s.queue.then(run);s.queue=task.catch(()=>{});return task}
 const telegramMethodMap={telegram_post:'sendMessage',tg_get_chat:'getChat',tg_get_member_count:'getChatMemberCount',tg_get_admins:'getChatAdministrators',tg_get_member:'getChatMember',tg_send_message:'sendMessage',tg_delete_message:'deleteMessage',tg_pin_message:'pinChatMessage',tg_unpin_message:'unpinChatMessage',tg_unpin_all:'unpinAllChatMessages',tg_set_chat_title:'setChatTitle',tg_set_chat_description:'setChatDescription',tg_promote_member:'promoteChatMember',tg_restrict_member:'restrictChatMember',tg_ban_member:'banChatMember',tg_unban_member:'unbanChatMember',tg_set_permissions:'setChatPermissions',tg_create_invite:'createChatInviteLink',tg_export_invite:'exportChatInviteLink',tg_revoke_invite:'revokeChatInviteLink',tg_approve_join:'approveChatJoinRequest',tg_decline_join:'declineChatJoinRequest',tg_forward_message:'forwardMessage',tg_leave_chat:'leaveChat'};
 const requiredFor=method=>['vk_check','vk_base_actions','vk_dialog_actions','vk_search_groups','vk_search_groups_scored','vk_group_info','vk_newsfeed_search','vk_competitor_posts_ai','vk_viral_search_ai','vk_post_analytics','vk_collect_users','vk_analyze_activity','vk_reciprocal_preview','vk_reciprocal_likes'].includes(method)?'vk':Object.hasOwn(telegramMethodMap,method)?'telegram':null;
 function isConfiguredFor(method){const id=requiredFor(method);return !id||Object.values(get(id)).some(Boolean)}
 function renderSettings(root){
  root.innerHTML=`<div class="connection-intro"><div class="safety-status" data-safety-status></div><div class="safety-controls"><button class="secondary" type="button" data-resume="vk">${tr('antiBan.resume','Возобновить VK вручную',{platform:'VK'})}</button><button class="secondary" type="button" data-resume="telegram">${tr('antiBan.resume','Возобновить Telegram вручную',{platform:'Telegram'})}</button></div></div><div class="connection-services">${services.map(s=>`<section class="connection-service" data-service="${s.id}"><header><b>${esc(s.name)}</b><span class="connection-state">${tr('connector.notConfigured','Не настроено')}</span></header>${s.fields.map(([id,label,type])=>`<label>${esc(tr('connector.field.'+s.id+'.'+id,label))}<input name="${esc(id)}" type="${type}" autocomplete="off" value="${esc(get(s.id)[id]||'')}"></label>`).join('')}<div class="connection-row"><button class="secondary" type="button" data-save="${s.id}">${tr('connector.save','Сохранить в памяти вкладки')}</button><button class="secondary" type="button" data-test="${s.id}">${tr('connector.test','Проверить')}</button></div></section>`).join('')}</div>`;
  const drawSafety=()=>{const el=root.querySelector('[data-safety-status]');if(!el)return;el.innerHTML=['vk','telegram'].map(p=>{const s=safety[p];return `<p><b>${p.toUpperCase()}:</b> ${s.paused?tr('antiBan.paused','ОСТАНОВЛЕНО'):tr('antiBan.ready','готово')}${s.reason?` · ${esc(displayError(s.reason))}`:''}${s.until>Date.now()?` · ${tr('antiBan.pauseCompact','пауза {seconds} сек.',{seconds:Math.ceil((s.until-Date.now())/1000)})}`:''}</p>`}).join('')+`<p>${tr('antiBan.dailyCap','Дневной предел в этом браузере: лайки VK {likes}/30 · сообщения VK {messages}/30.',{likes:dailyLikeCount(),messages:(readJson(MESSAGE_DAY_KEY,{}).day===utcDay()?Number(readJson(MESSAGE_DAY_KEY,{}).count)||0:0)})}</p>`};drawSafety();
  const update=id=>{const state=root.querySelector(`[data-service="${id}"] .connection-state`),configured=Object.values(get(id)).some(Boolean);state.textContent=configured?tr('connector.inMemory','В памяти вкладки'):tr('connector.notConfigured','Не настроено');state.classList.toggle('ready',configured)};
  services.forEach(s=>update(s.id));
  const vkTokenInput=root.querySelector('[data-service="vk"] input[name="access_token"]');if(vkTokenInput){const normalize=()=>{const token=extractVkAccessToken(vkTokenInput.value);if(token&&token!==vkTokenInput.value){vkTokenInput.value=token;vault.set('vk',{...get('vk'),access_token:token});notify(tr('connector.tokenExtracted','Из ссылки извлечён токен VK. Остальные данные ссылки удалены из поля.'))}};vkTokenInput.addEventListener('input',normalize);vkTokenInput.addEventListener('paste',()=>setTimeout(normalize,0))}
  root.addEventListener('click',async event=>{const resume=event.target.closest('[data-resume]'),save=event.target.closest('[data-save]'),test=event.target.closest('[data-test]');if(resume){try{resumePlatform(resume.dataset.resume)}catch(e){notify(e.message)}drawSafety();return}if(!save&&!test)return;const id=(save||test).dataset[save?'save':'test'],section=root.querySelector(`[data-service="${id}"]`),values={};section.querySelectorAll('input').forEach(input=>{const value=input.name==='access_token'&&id==='vk'?extractVkAccessToken(input.value):input.value.trim();values[input.name]=value;if(input.name==='access_token'&&id==='vk'&&value!==input.value)input.value=value});vault.set(id,values);update(id);if(save){notify(tr('connector.saved','Данные сохранены только в памяти вкладки'));return}event.target.disabled=true;try{await testService(id);notify(tr('connector.verified','Подключение подтверждено'))}catch(e){notify(e.message)}finally{event.target.disabled=false;drawSafety()}});
  window.addEventListener('synergy-social-safety',drawSafety);
 }
 function notify(text){window.dispatchEvent(new CustomEvent('synergy-connectors-message',{detail:{text:displayError(text)}}))}
 const LIKE_DAY_KEY='synergy-vk-like-budget-v1',LIKE_ITEM_KEY='synergy-vk-liked-items-v1',LIKE_DAY_CAP=30,MESSAGE_DAY_KEY='synergy-vk-message-budget-v1',MESSAGE_DAY_CAP=30;
 function readJson(key,fallback){try{return JSON.parse(localStorage.getItem(key)||'')}catch{return fallback}}
 function utcDay(){return new Date().toISOString().slice(0,10)}
 function dailyLikeCount(){const state=readJson(LIKE_DAY_KEY,{});return Number(state.day===utcDay()?state.count:0)||0}
  const VK_BROWSER_METHODS=new Set([
   'users.get','friends.get','groups.search','groups.getById','groups.getMembers',
   'newsfeed.search','utils.resolveScreenName','wall.get','wall.getComments',
   'photos.get','stories.get','likes.getList','likes.add','messages.getConversations',
  ]);
  function requestVkInTab(method,params,token){
   return new Promise((resolve,reject)=>{
    // stories.get returns JSON without a JSONP callback. Wrap that read in VK's
    // JSONP-compatible execute method so it still runs with the user's tab token.
    const requestMethod=method==='stories.get'?'execute':method;
    const requestParams=method==='stories.get'
     ?{code:`return API.stories.get(${JSON.stringify(params)});`}
     :params;
    const callback=`synVk${Date.now()}${Math.random().toString(36).slice(2)}`;
    const script=document.createElement('script');
    let settled=false;
    const finish=(error,value)=>{
     if(settled)return;
     settled=true;
     clearTimeout(timer);
     delete window[callback];
     script.remove();
     error?reject(error):resolve(value);
    };
    const timer=setTimeout(()=>{
     const error=Object.assign(Error(`VK не ответил на запрос «${method}» из этой вкладки`),{transport:true});
     if(['likes.add','messages.send','friends.add'].includes(method))error.uncertain=true;
     finish(error);
    },15000);
    window[callback]=body=>{
     if(body?.error){
      const error=Error(`VK: ${String(body.error.error_msg||'Ошибка API').slice(0,220)}`);
      error.platformCode=Number(body.error.error_code)||0;
      error.code='vk_api_error';
      finish(error);
      return;
     }
     const executeError=method==='stories.get'&&Array.isArray(body?.execute_errors)?body.execute_errors.find(item=>item?.error_code):null;
     if(executeError){
      const error=Object.assign(Error('VK не выполнил чтение историй через API execute'),{platformCode:Number(executeError.error_code)||0,code:'vk_api_error'});
      finish(error);
      return;
     }
     finish(null,body?.response);
    };
    const query=new URLSearchParams({...requestParams,access_token:token,v:'5.199',callback});
    script.src=`https://api.vk.com/method/${encodeURIComponent(requestMethod)}?${query.toString()}`;
    script.onerror=()=>{
     const error=Object.assign(Error(`VK не разрешил запрос «${method}» из этой вкладки`),{transport:true});
     if(['likes.add','messages.send','friends.add'].includes(method))error.uncertain=true;
     finish(error);
    };
    document.head.appendChild(script);
   });
  }
  async function vkCall(method,params={}){return enqueue('vk',method,async()=>{
   if(!VK_BROWSER_METHODS.has(method))throw Object.assign(Error('Этот метод VK недоступен в безопасном режиме портала.'),{code:'vk_method_not_available'});
  const token=get('vk').access_token;if(!token)throw Error('Сначала подключите VK в настройках');
  const likeKey=method==='likes.add'?`${params.owner_id}:${params.type}:${params.item_id}`:'';
  if(method==='likes.add'){if(dailyLikeCount()>=LIKE_DAY_CAP)throw Error('Достигнут защитный лимит: не более 30 лайков за сутки в этой вкладке');const stored=readJson(LIKE_ITEM_KEY,[]),liked=Array.isArray(stored)?stored:[];if(liked.includes(likeKey))throw Error('Этот объект уже отмечен как обработанный, повторный лайк пропущен')}
  const messageState=readJson(MESSAGE_DAY_KEY,{}),messagesToday=Number(messageState.day===utcDay()?messageState.count:0)||0;if(method==='messages.send'&&messagesToday>=MESSAGE_DAY_CAP)throw Error('Достигнут защитный лимит: не более 30 сообщений VK за сутки в этой вкладке');
   // The token stays in this tab and VK sees the user's own browser/IP.
   const response=await requestVkInTab(method,params,token);
  if(method==='likes.add'){try{const state=readJson(LIKE_DAY_KEY,{}),count=Number(state.day===utcDay()?state.count:0)||0;localStorage.setItem(LIKE_DAY_KEY,JSON.stringify({day:utcDay(),count:count+1}));const previous=readJson(LIKE_ITEM_KEY,[]),liked=Array.isArray(previous)?previous:[];liked.push(likeKey);localStorage.setItem(LIKE_ITEM_KEY,JSON.stringify(liked.slice(-5000)))}catch(error){pausePlatform('vk','Лайк отправлен, но защитный счётчик не сохранился. Проверьте историю и не продолжайте.', 'uncertain',0,method);error.uncertain=true;throw error}}if(method==='messages.send'){try{localStorage.setItem(MESSAGE_DAY_KEY,JSON.stringify({day:utcDay(),count:messagesToday+1}))}catch(error){pausePlatform('vk','VK отправил сообщение, но защитный счётчик не сохранился. Проверьте историю и не продолжайте.','uncertain',0,method);error.uncertain=true;throw error}}return response;
 })}
 async function json(url,options={}){const response=await fetch(url,options);const body=await response.json().catch(()=>null);if(!response.ok||body?.ok===false||body?.error)throw Error(String(body?.description||body?.error?.message||body?.error||`HTTP ${response.status}`).slice(0,220));return body}
 async function testService(id){const c=get(id);if(!Object.values(c).some(Boolean))throw Error('Сначала заполните ключи');
  if(id==='vk')return vkCall('users.get');
  if(id==='telegram')return enqueue('telegram','getMe',async()=>{const response=await fetch(`https://api.telegram.org/bot${encodeURIComponent(c.bot_token)}/getMe`),body=await response.json().catch(()=>null);if(!response.ok||body?.ok!==true){const e=Error(String(body?.description||`HTTP ${response.status}`).slice(0,220));e.retryAfter=Number(body?.parameters?.retry_after)||0;e.httpStatus=response.status;throw e}return body.result});
  if(id==='meta')return json(`https://graph.facebook.com/v21.0/me?fields=id,name&access_token=${encodeURIComponent(c.access_token)}`);
  if(id==='whatsapp')return json(`https://graph.facebook.com/v21.0/${encodeURIComponent(c.phone_number_id)}?fields=id,display_phone_number&access_token=${encodeURIComponent(c.access_token)}`);
  if(id==='youtube')return json(`https://www.googleapis.com/youtube/v3/channels?part=id&mine=true&access_token=${encodeURIComponent(c.access_token)}`);
  throw Error('Данные сохранены. Проверка будет выполнена самим методом, если платформа разрешает прямой вызов из браузера.')
 }
 async function executeVkBase(parameters,report){
  const limit=Math.max(1,Math.min(100,Number(parameters.user_limit)||20)),maxActions=Math.max(1,Math.min(500,Number(parameters.max_actions)||300));
  if(parameters.owner_confirm!==true)throw Error('Нужно подтвердить работу только со своим аккаунтом');
  if(parameters.add_friends||parameters.send_messages)throw Error('Добавление друзей и рассылки этим браузерным адаптером запрещены');
  const min=Math.max(1,Number(parameters.delay_min)||2),max=Math.max(min,Number(parameters.delay_max)||Math.max(min,7));
  await report({phase:'started',current:0,total:limit,text:'VK отвечает браузеру пользователя; получаю список контактов'});
  const friends=await vkCall('friends.get',{count:String(limit),fields:'id'}),ids=(friends?.items||[]).map(x=>typeof x==='object'?x.id:x).slice(0,limit);let actions=0,liked=0,stories=0,storiesLiked=0,errors=0;
  for(let i=0;i<ids.length&&actions<maxActions;i++){
   const ownerId=ids[i];try{
    if(parameters.like_posts&&actions<maxActions){const wall=await vkCall('wall.get',{owner_id:String(ownerId),count:'1',filter:'owner'}),post=wall?.items?.[0];if(post){await vkCall('likes.add',{type:'post',owner_id:String(ownerId),item_id:String(post.id)});liked++;actions++;}}
    if((parameters.view_stories||parameters.like_stories)&&actions<maxActions){const found=await vkCall('stories.get',{owner_id:String(ownerId),extended:'0'}),items=found?.items||[];stories+=items.length;if(parameters.like_stories){for(const story of items.slice(0,Math.max(0,maxActions-actions))){await vkCall('likes.add',{type:'story',owner_id:String(ownerId),item_id:String(story.id)});actions++;storiesLiked++;}}else if(parameters.view_stories)actions+=Math.min(items.length,maxActions-actions)}
   }catch{errors++}
   await report({phase:'running',current:i+1,total:ids.length,text:`Обработано контактов: ${i+1} из ${ids.length}`,metrics:{liked_posts:liked,stories_seen:stories,liked_stories:storiesLiked,errors}});if(i<ids.length-1&&actions<maxActions)await randomDelay(min,max);
  }
  return {status:'acknowledged',verification:'browser_platform_receipt',output:{users_processed:ids.length,actions,liked_posts:liked,stories_seen:stories,liked_stories:storiesLiked,errors,source_ip:'browser'}}
 }
 const bounded=(value,min,max,fallback)=>Math.max(min,Math.min(max,Number.isFinite(Number(value))?Number(value):fallback));
 const enabled=value=>value===true||value===1||['true','1','on','yes'].includes(String(value??'').trim().toLowerCase());
 const numericIds=value=>[...new Set(String(value||'').split(/[^0-9-]+/).map(Number).filter(id=>Number.isSafeInteger(id)&&id!==0).map(Math.abs))];
 const lines=value=>String(value||'').split(/[\r\n;,]+/).map(item=>item.trim()).filter(Boolean);
 async function executeVkSearchGroups(parameters,report){
  const keywords=lines(parameters.keywords),maxGroups=bounded(parameters.max_groups,1,500,40),minMembers=bounded(parameters.min_members,0,1000000000,0),delayMin=bounded(parameters.delay_min,0,300,0),delayMax=Math.max(delayMin,bounded(parameters.delay_max,0,300,delayMin));
  if(!keywords.length)throw Error('Укажите хотя бы одну ключевую фразу');
  const groups=new Map();await report({phase:'started',current:0,total:keywords.length,text:'Ищу сообщества VK по ключевым фразам'});
  for(let i=0;i<keywords.length&&groups.size<maxGroups;i++){const response=await vkCall('groups.search',{q:keywords[i],count:String(Math.min(1000,maxGroups)),sort:'0'});for(const group of response?.items||[]){if(Number(group.members_count||0)>=minMembers&&!groups.has(Number(group.id)))groups.set(Number(group.id),{id:Number(group.id),name:String(group.name||''),screen_name:String(group.screen_name||''),members_count:Number(group.members_count||0),keyword:keywords[i]});if(groups.size>=maxGroups)break}await report({phase:'running',current:i+1,total:keywords.length,text:`Обработано фраз: ${i+1} из ${keywords.length}`,metrics:{groups_found:groups.size}});if(i<keywords.length-1&&delayMax>0)await randomDelay(delayMin,delayMax)}
  return {status:'verified',verification:'browser_platform_read',output:{groups:[...groups.values()],count:groups.size,keywords,source_ip:'browser'}}
 }
 function normalizeVkGroupReference(value){
  const raw=String(value||'').trim();if(!raw)throw Error('Укажите ID, screen name или ссылку VK на сообщество');
  let reference=raw;
  if(/^https?:\/\//i.test(raw)||/^(?:www\.|m\.)?vk\.com\//i.test(raw)){
   let url;try{url=new URL(/^https?:\/\//i.test(raw)?raw:`https://${raw}`)}catch{throw Error('Укажите ID, screen name или ссылку VK на сообщество')}
   if(!/(^|\.)vk\.com$/i.test(url.hostname))throw Error('Принимаются только ссылки на vk.com');
   reference=url.pathname.split('/synergy.github.io/synergychain/').filter(Boolean)[0]||'';
  }
  reference=reference.replace(/^@/,'');
  const numericAlias=reference.match(/^(?:club|public|event)(\d+)$/i);if(numericAlias)reference=numericAlias[1];
  if(!/^\d+$/.test(reference)&&! /^[A-Za-z][A-Za-z0-9_.]{0,99}$/.test(reference))throw Error('Укажите ID, screen name или ссылку VK на сообщество');
  if(/^\d+$/.test(reference)&&(!Number.isSafeInteger(Number(reference))||Number(reference)<1))throw Error('Некорректный ID сообщества VK');
  return reference;
 }
 async function executeVkGroupInfo(parameters,report){
  const groupId=normalizeVkGroupReference(parameters.group_id);
  await report({phase:'started',current:0,total:1,text:'Получаю открытые сведения о сообществе VK'});
  const response=await vkCall('groups.getById',{group_id:groupId,fields:'members_count,activity,verified,description,site,status'});
  const group=Array.isArray(response)?response[0]:(response?.groups||response?.items||[])[0];
  if(!group||!Number(group.id))throw Error('VK не вернул сведения об этом сообществе');
  const output={id:Number(group.id),name:String(group.name||''),screen_name:String(group.screen_name||''),members_count:Number(group.members_count)||0,verified:Boolean(Number(group.verified)||0)};
  for(const field of ['activity','description','site','status'])if(group[field]!=null)output[field]=String(group[field]).slice(0,field==='description'?2000:500);
  await report({phase:'completed',current:1,total:1,text:'Сведения о сообществе получены'});
  return {status:'verified',verification:'browser_platform_read',output:{group:output,source_ip:'browser'}};
 }
 async function executeVkNewsfeedSearch(parameters,report){
  const query=String(parameters.query||'').trim().slice(0,200),count=bounded(parameters.count,1,50,20),days=bounded(parameters.days,1,30,7);
  if(!query)throw Error('Напишите тему или ключевые слова для поиска публикаций');
  const endTime=Math.floor(Date.now()/1000),startTime=endTime-days*86400;
  await report({phase:'started',current:0,total:1,text:`Ищу публикации открытых VK-сообществ за ${days} дн.`});
  const response=await vkCall('newsfeed.search',{q:query,count:String(count),start_time:String(startTime),end_time:String(endTime),extended:'0'});
  const posts=(response?.items||[]).filter(item=>Number(item?.owner_id)<0&&Number(item?.id)>0).map(item=>({
   url:`https://vk.com/wall${Number(item.owner_id)}_${Number(item.id)}`,
   text:String(item.text||'').slice(0,600),
   published_at:Number(item.date)>0?new Date(Number(item.date)*1000).toISOString():null,
   likes:Number(item.likes?.count)||0,
   comments:Number(item.comments?.count)||0,
   reposts:Number(item.reposts?.count)||0,
   views:Number(item.views?.count)||0
  }));
  await report({phase:'completed',current:1,total:1,text:`Найдено открытых публикаций сообществ: ${posts.length}`,metrics:{public_posts:posts.length}});
  return {status:'verified',verification:'browser_platform_read',output:{query,days,requested:count,public_community_posts:posts.length,posts,source_ip:'browser'}};
 }
 async function executeVkViralSearch(parameters,report){
  const keywords=String(parameters.keywords||'').trim().slice(0,200),postsCount=bounded(parameters.posts_count,1,50,30),topCount=bounded(parameters.top_count,1,10,5);
  if(!keywords)throw Error('Укажите тему или ключевые слова для поиска вирусных публикаций');
  const endTime=Math.floor(Date.now()/1000),startTime=endTime-30*86400;
  await report({phase:'started',current:0,total:1,text:'Ищу популярные публичные публикации сообществ VK за 30 дней'});
  const response=await vkCall('newsfeed.search',{q:keywords,count:String(postsCount),start_time:String(startTime),end_time:String(endTime),extended:'0'});
  const posts=(response?.items||[]).filter(item=>Number(item?.owner_id)<0&&Number(item?.id)>0&&Number(item?.date)>=startTime).map(item=>{
   const likes=Number(item.likes?.count)||0,comments=Number(item.comments?.count)||0,reposts=Number(item.reposts?.count)||0,views=Number(item.views?.count)||0,engagement=likes+comments*2+reposts*3;
   return {url:`https://vk.com/wall${Number(item.owner_id)}_${Number(item.id)}`,text:String(item.text||'').slice(0,600),published_at:new Date(Number(item.date)*1000).toISOString(),likes,comments,reposts,views,engagement,engagement_rate:views>0?Number((engagement/views*100).toFixed(2)):null};
  }).sort((a,b)=>((b.engagement_rate??-1)-(a.engagement_rate??-1))||b.engagement-a.engagement).slice(0,topCount);
  await report({phase:'completed',current:1,total:1,text:`Найдено популярных публикаций: ${posts.length}`,metrics:{public_posts:posts.length}});
  return {status:'verified',verification:'browser_platform_read',output:{keywords,days:30,posts_requested:postsCount,top_count:topCount,posts,ranking:'engagement_rate_then_weighted_interactions',source_ip:'browser'}};
 }
 const vkAnalyticsStopWords=new Set('это как для или что при где когда если уже были было быть есть нет ваш ваша ваши свой свои этот эта эти они она оно его её их мы вы вам наш наша наши меня тебя себя меня под над надом по про без при из от до за на во со же ли бы не ни а но да и в к с у о об от как так такой такая такие который которая которые всего очень можно нужно'.split(' '));
 function analyticsOwnerId(raw){const value=String(raw||'').trim();if(!/^-?\d+$/.test(value))throw Error('Укажите числовой ID пользователя или сообщества VK');const id=Number(value);if(!Number.isSafeInteger(id)||id===0)throw Error('Укажите числовой ID пользователя или сообщества VK');return id}
 async function executeVkPostAnalytics(parameters,report){
  const requested=bounded(parameters.count,10,500,100);let ownerId;
  if(String(parameters.owner_id||'').trim())ownerId=analyticsOwnerId(parameters.owner_id);
  else {const current=(await vkCall('users.get'))?.[0];ownerId=Number(current?.id);if(!Number.isSafeInteger(ownerId)||ownerId<1)throw Error('VK не вернул ID подключённого профиля')}
  const posts=[];let availableCount=null;
  await report({phase:'started',current:0,total:Math.ceil(requested/100),text:'Читаю выбранную стену VK для анализа статистики'});
  for(let offset=0;offset<requested;offset+=100){
   const pageSize=Math.min(100,requested-offset),response=await vkCall('wall.get',{domain:String(ownerId),offset:String(offset),count:String(pageSize),filter:'owner',extended:'0'});
   if(availableCount===null&&Number.isFinite(Number(response?.count)))availableCount=Number(response.count);
   const page=Array.isArray(response?.items)?response.items:[];
   posts.push(...page.filter(post=>Number(post?.date)>0).map(post=>({date:Number(post.date),text:String(post.text||''),likes:Number(post.likes?.count)||0,comments:Number(post.comments?.count)||0,reposts:Number(post.reposts?.count)||0,views:Number(post.views?.count)||0})));
   await report({phase:'running',current:Math.min(offset+pageSize,requested),total:requested,text:`Загружено публикаций: ${posts.length}`,metrics:{posts_analyzed:posts.length}});
   if(page.length<pageSize)break;
  }
  const hours=new Map(),weekdays=new Map(),ranked=posts.map(post=>{const engagement=post.likes+post.comments*2+post.reposts*3;const date=new Date(post.date*1000);const hour=date.getHours(),weekday=date.getDay();for(const [map,key] of [[hours,hour],[weekdays,weekday]]){const bucket=map.get(key)||{posts:0,total:0};bucket.posts++;bucket.total+=engagement;map.set(key,bucket)}return {...post,engagement}});
  const bestBucket=map=>[...map.entries()].map(([key,value])=>({key,posts:value.posts,average_engagement:Number((value.total/value.posts).toFixed(2))})).sort((a,b)=>b.average_engagement-a.average_engagement||b.posts-a.posts)[0]||null;
  const topSlice=ranked.slice().sort((a,b)=>b.engagement-a.engagement).slice(0,Math.max(1,Math.ceil(ranked.length/4))),words=new Map(),hashtags=new Map();
  for(const post of topSlice){const weight=Math.max(1,post.engagement);for(const token of post.text.toLocaleLowerCase('ru-RU').match(/[\p{L}\p{N}]{3,}/gu)||[])if(!vkAnalyticsStopWords.has(token))words.set(token,(words.get(token)||0)+weight);for(const tag of post.text.toLocaleLowerCase('ru-RU').match(/#[\p{L}\p{N}_]{2,}/gu)||[])hashtags.set(tag,(hashtags.get(tag)||0)+weight)}
  const topKeywords=[...words].map(([word,score])=>({word,score})).sort((a,b)=>b.score-a.score||a.word.localeCompare(b.word,'ru')).slice(0,20),topHashtags=[...hashtags].map(([tag,score])=>({tag,score})).sort((a,b)=>b.score-a.score||a.tag.localeCompare(b.tag,'ru')).slice(0,20);
  const weekdayNames=['воскресенье','понедельник','вторник','среда','четверг','пятница','суббота'];
  const bestHour=bestBucket(hours),bestWeekday=bestBucket(weekdays);
  await report({phase:'completed',current:requested,total:requested,text:`Анализ завершён: ${posts.length} публикаций`,metrics:{posts_analyzed:posts.length}});
  return {status:'verified',verification:'browser_platform_read',output:{owner_id:ownerId,posts_analyzed:posts.length,available_posts:availableCount,truncated:availableCount!==null&&availableCount>requested,requested_count:requested,best_hour:bestHour?{hour:bestHour.key,posts:bestHour.posts,average_engagement:bestHour.average_engagement}:null,best_weekday:bestWeekday?{day:weekdayNames[bestWeekday.key],posts:bestWeekday.posts,average_engagement:bestWeekday.average_engagement}:null,top_keywords:topKeywords,top_hashtags:topHashtags,source_ip:'browser'}};
 }
 function normalizeVkWallReference(raw){
  let value=String(raw||'').trim();if(!value)throw Error('Укажите ссылку на публичный профиль или сообщество VK');
  if(/^https?:\/\//i.test(value)){let url;try{url=new URL(value)}catch{throw Error('Проверьте ссылку VK')};if(!/(^|\.)vk\.com$/i.test(url.hostname))throw Error('Поддерживаются только ссылки на vk.com');value=url.pathname.split('/synergy.github.io/synergychain/').filter(Boolean)[0]||''}
  value=value.replace(/^@/,'');if(/^(?:club|public|event)(\d+)$/i.test(value))value=value.replace(/^(?:club|public|event)/i,'');
  if(!/^(?:id\d+|\d+|[A-Za-z][A-Za-z0-9_.]{0,99})$/.test(value))throw Error('Укажите корректный публичный адрес VK');return value;
 }
 async function executeVkCompetitorPosts(parameters,report){
  const reference=normalizeVkWallReference(parameters.profile_url),postsCount=bounded(parameters.posts_count,1,100,50),topCount=bounded(parameters.top_count,1,10,5);
  await report({phase:'started',current:0,total:2,text:'Проверяю адрес и читаю открытые публикации VK'});
  const resolved=await vkCall('utils.resolveScreenName',{screen_name:reference}),type=String(resolved?.type||''),ownerId=Number(resolved?.object_id);
  if(!['user','group'].includes(type)||!Number.isSafeInteger(ownerId)||ownerId<=0)throw Error('Адрес должен вести на публичный профиль или сообщество VK');
  const response=await vkCall('wall.get',{domain:reference,count:String(postsCount),filter:'owner',extended:'0'}),items=Array.isArray(response?.items)?response.items:[];
  const posts=items.filter(post=>Number(post?.id)>0&&Number(post?.owner_id)!==0).map(post=>{
   const likes=Number(post.likes?.count)||0,comments=Number(post.comments?.count)||0,reposts=Number(post.reposts?.count)||0,views=Number(post.views?.count)||0,engagement=likes+comments*2+reposts*3;
   return {url:`https://vk.com/wall${Number(post.owner_id)}_${Number(post.id)}`,text:String(post.text||'').slice(0,1200),published_at:Number(post.date)>0?new Date(Number(post.date)*1000).toISOString():null,likes,comments,reposts,views,engagement,engagement_rate:views>0?Number((engagement/views*100).toFixed(2)):null};
  }).sort((a,b)=>((b.engagement_rate??-1)-(a.engagement_rate??-1))||b.engagement-a.engagement).slice(0,topCount);
  await report({phase:'completed',current:2,total:2,text:`Подготовлен рейтинг открытых публикаций: ${posts.length}`,metrics:{public_posts:posts.length}});
  return {status:'verified',verification:'browser_platform_read',output:{target:{type,object_id:ownerId},requested_posts:postsCount,top_count:topCount,posts,ranking:'engagement_rate_then_weighted_interactions',source_ip:'browser'}};
 }
 async function executeVkSearchGroupsScored(parameters,report){
  const keywords=lines(parameters.keywords),maxGroups=bounded(parameters.max_groups,1,500,40),minMembers=bounded(parameters.min_members,0,1000000000,0),openWallOnly=enabled(parameters.open_wall_only);
  if(!keywords.length)throw Error('Укажите хотя бы одну ключевую фразу');
  const groups=new Map();await report({phase:'started',current:0,total:keywords.length,text:'Ищу сообщества VK и проверяю доступность стены'});
  for(let i=0;i<keywords.length&&groups.size<maxGroups;i++){
   const response=await vkCall('groups.search',{q:keywords[i],count:String(Math.min(1000,maxGroups-groups.size)),sort:'0'});
   for(const group of response?.items||[]){const id=Number(group.id),members=Number(group.members_count||0);if(Number.isSafeInteger(id)&&id>0&&members>=minMembers&&!groups.has(id))groups.set(id,{id,name:String(group.name||''),screen_name:String(group.screen_name||''),members_count:members,keyword:keywords[i]});if(groups.size>=maxGroups)break}
   await report({phase:'running',current:i+1,total:keywords.length,text:`Проверено фраз: ${i+1} из ${keywords.length}`,metrics:{groups_found:groups.size}});
  }
  const candidates=[...groups.values()],verified=[];
  for(let offset=0;offset<candidates.length;offset+=100){
   const batch=candidates.slice(offset,offset+100),result=await vkCall('groups.getById',{group_ids:batch.map(group=>group.id).join(','),fields:'wall'}),items=Array.isArray(result)?result:(result?.groups||[]);
   const byId=new Map(items.map(group=>[Number(group.id),group]));
   for(const candidate of batch){const current=byId.get(candidate.id);if(!current)continue;const wall=Number(current.wall);if(openWallOnly&&wall!==1)continue;verified.push({...candidate,name:String(current.name||candidate.name),screen_name:String(current.screen_name||candidate.screen_name),members_count:Number(current.members_count??candidate.members_count),wall:Number.isFinite(wall)?wall:null});}
  }
  verified.sort((a,b)=>b.members_count-a.members_count||a.id-b.id);
  return {status:'verified',verification:'browser_platform_read',output:{groups:verified,count:verified.length,keywords,min_members:minMembers,open_wall_only:openWallOnly,sort:'members_count_desc',ranking_note:'Сортировка по числу участников, не оценка вероятности покупки.',source_ip:'browser'}};
 }
 async function executeVkCollectUsers(parameters,report){
  const groupIds=numericIds(parameters.group_ids),limit=bounded(parameters.limit,1,10000,1000),delayMin=bounded(parameters.delay_min,0,300,0),delayMax=Math.max(delayMin,bounded(parameters.delay_max,0,300,delayMin));
  if(!groupIds.length)throw Error('Укажите ID или ссылки сообществ VK');
  const users=new Set(),byGroup={},skippedGroups=[];await report({phase:'started',current:0,total:groupIds.length,text:'Собираю доступных участников сообществ VK'});
  for(let i=0;i<groupIds.length&&users.size<limit;i++){
   try{
    const response=await vkCall('groups.getMembers',{group_id:String(groupIds[i]),count:String(Math.min(1000,limit-users.size))}),ids=(response?.items||[]).map(item=>Number(typeof item==='object'?item.id:item)).filter(id=>id>0);
    byGroup[groupIds[i]]=ids.length;for(const id of ids){users.add(id);if(users.size>=limit)break}
   }catch(error){if(Number(error?.platformCode)!==15)throw error;byGroup[groupIds[i]]=0;skippedGroups.push(groupIds[i])}
   await report({phase:'running',current:i+1,total:groupIds.length,text:`Обработано групп: ${i+1} из ${groupIds.length}`,metrics:{users_found:users.size,restricted_groups:skippedGroups.length}});
   if(i<groupIds.length-1&&delayMax>0)await randomDelay(delayMin,delayMax)
  }
  return {status:'verified',verification:'browser_platform_read',output:{user_ids:[...users],count:users.size,groups:groupIds,users_by_group:byGroup,skipped_groups:skippedGroups,partial:skippedGroups.length>0,source_ip:'browser'}}
 }
 async function executeVkAnalyzeActivity(parameters,report){
  const groupIds=numericIds(parameters.group_ids),postsCount=bounded(parameters.posts_count,1,100,20),days=bounded(parameters.days,1,3650,30),minLikes=bounded(parameters.min_likes,0,1000000,0),minComments=bounded(parameters.min_comments,0,1000000,0),delayMin=bounded(parameters.delay_min,0,300,0),delayMax=Math.max(delayMin,bounded(parameters.delay_max,0,300,delayMin));
  if(!groupIds.length)throw Error('Укажите ID или ссылки сообществ VK');
  const cutoff=Math.floor(Date.now()/1000)-days*86400,activity=new Map(),stats=[],restrictedGroups=[];let restrictedSignalReads=0;await report({phase:'started',current:0,total:groupIds.length,text:'Анализирую активность аудитории VK'});
  const add=(id,type)=>{id=Number(id);if(id<=0)return;const item=activity.get(id)||{user_id:id,likes:0,comments:0,groups:new Set()};item[type]++;activity.set(id,item);return item};
  for(let i=0;i<groupIds.length;i++){
   const gid=groupIds[i];let wall,checked=0;
   try{wall=await vkCall('wall.get',{owner_id:String(-gid),count:String(postsCount),filter:'owner'})}catch(error){if(Number(error?.platformCode)!==15)throw error;restrictedGroups.push(gid);stats.push({group_id:gid,posts_checked:0,unavailable:true});await report({phase:'running',current:i+1,total:groupIds.length,text:`Группа ${i+1} недоступна для чтения, продолжаю скан`,metrics:{active_users:activity.size,restricted_groups:restrictedGroups.length}});if(i<groupIds.length-1&&delayMax>0)await randomDelay(delayMin,delayMax);continue}
   for(const post of wall?.items||[]){if(Number(post.date||0)<cutoff)continue;if(Number(post.likes?.count||0)<minLikes&&Number(post.comments?.count||0)<minComments)continue;checked++;
    try{const likes=await vkCall('likes.getList',{type:'post',owner_id:String(post.owner_id||-gid),item_id:String(post.id),count:'1000'});for(const user of likes?.items||[]){const item=add(typeof user==='object'?user.id:user,'likes');if(item)item.groups.add(gid)}}catch(error){if(Number(error?.platformCode)!==15)throw error;restrictedSignalReads++}
    try{const comments=await vkCall('wall.getComments',{owner_id:String(post.owner_id||-gid),post_id:String(post.id),count:'100',extended:'0'});for(const comment of comments?.items||[]){const item=add(comment.from_id,'comments');if(item)item.groups.add(gid)}}catch(error){if(Number(error?.platformCode)!==15)throw error;restrictedSignalReads++}
   }
   stats.push({group_id:gid,posts_checked:checked});await report({phase:'running',current:i+1,total:groupIds.length,text:`Проанализировано групп: ${i+1} из ${groupIds.length}`,metrics:{active_users:activity.size,restricted_groups:restrictedGroups.length,restricted_signal_reads:restrictedSignalReads}});if(i<groupIds.length-1&&delayMax>0)await randomDelay(delayMin,delayMax)
  }
  const active=[...activity.values()].map(item=>({...item,groups:[...item.groups],score:item.likes+item.comments*2})).sort((a,b)=>b.score-a.score);return {status:'verified',verification:'browser_platform_read',output:{active_user_ids:active.map(item=>item.user_id),users:active,count:active.length,groups:stats,restricted_groups:restrictedGroups,restricted_signal_reads:restrictedSignalReads,partial:restrictedGroups.length>0||restrictedSignalReads>0,source_ip:'browser'}}
 }
 const reciprocalPreviews=new Map();
 async function executeVkReciprocalPreview(parameters,report){
  const days=bounded(parameters.days_back,1,7,3),peopleLimit=bounded(parameters.people_limit,1,200,50),wantPosts=enabled(parameters.source_posts),wantPhotos=enabled(parameters.source_photos),wantStories=enabled(parameters.source_stories);
  if(!wantPosts&&!wantPhotos&&!wantStories)throw Error('Выберите, где искать недавние лайки: публикации, фото или истории');
  const account=(await vkCall('users.get'))?.[0],ownerId=Number(account?.id);if(!ownerId)throw Error('VK не вернул ID подключённого аккаунта');
  const cutoff=Math.floor(Date.now()/1000)-days*86400,sources=[];let truncated=false;
  if(wantPosts){const wall=await vkCall('wall.get',{owner_id:String(ownerId),count:'100',filter:'owner'}),items=wall?.items||[];truncated ||= items.length>=100;sources.push(...items.filter(item=>Number(item.date)>=cutoff).map(item=>({type:'post',owner_id:Number(item.owner_id||ownerId),item_id:Number(item.id)})))}
  if(wantPhotos){const photos=await vkCall('photos.get',{owner_id:String(ownerId),album_id:'wall',rev:'1',count:'100'}),items=photos?.items||[];truncated ||= items.length>=100;sources.push(...items.filter(item=>Number(item.date)>=cutoff).map(item=>({type:'photo',owner_id:Number(item.owner_id||ownerId),item_id:Number(item.id)})))}
  if(wantStories){const stories=storyItems(await vkCall('stories.get',{owner_id:String(ownerId),extended:'0'}));for(const item of stories){if(Number(item.date||0)>=cutoff)sources.push({type:'story',owner_id:Number(item.owner_id||ownerId),item_id:Number(item.id),...(item.access_key?{access_key:item.access_key}:{})})}}
  const selected=sources.slice(0,100),people=new Set();await report({phase:'started',current:0,total:selected.length,text:`Проверяю свои материалы за ${days} дн.`,metrics:{materials:selected.length}});
  for(let i=0;i<selected.length;i++){const source=selected[i],response=await vkCall('likes.getList',{type:source.type,owner_id:String(source.owner_id),item_id:String(source.item_id),count:'1000',...(source.access_key?{access_key:source.access_key}:{})});for(const id of response?.items||[]){const userId=Number(typeof id==='object'?id.id:id);if(userId>0&&userId!==ownerId)people.add(userId);if(people.size>=peopleLimit)break}truncated ||= Number(response?.count||0)>1000;await report({phase:'running',current:i+1,total:selected.length,text:`Проверено материалов: ${i+1} из ${selected.length}`,metrics:{materials:selected.length,people_found:people.size}});if(people.size>=peopleLimit)break}
  const id=`rp_${Date.now().toString(36)}_${Math.random().toString(36).slice(2,10)}`;reciprocalPreviews.set(id,{ownerId,days,people:[...people],at:Date.now()});for(const [key,value] of reciprocalPreviews)if(Date.now()-value.at>15*60*1000)reciprocalPreviews.delete(key);
  return {status:'verified',verification:'browser_platform_read',output:{preview_id:id,days_back:days,materials_checked:selected.length,people_found:people.size,limited_to:peopleLimit,truncated,private_ids_kept_in_tab:true}}
 }
 async function executeVkReciprocalLikes(parameters,report){
  if(!enabled(parameters.owner_confirm))throw Error('Подтвердите взаимные лайки в своём VK-аккаунте');
  const preview=reciprocalPreviews.get(String(parameters.preview_id||''));if(!preview||Date.now()-preview.at>15*60*1000)throw Error('Предварительный список не найден или устарел. Сначала проверьте недавние лайки заново');
  const account=(await vkCall('users.get'))?.[0];if(Number(account?.id)!==preview.ownerId)throw Error('Подключён другой VK-аккаунт. Проверьте список заново для текущего аккаунта');
  const types=[...(enabled(parameters.like_posts)?['post']:[]),...(enabled(parameters.like_photos)?['photo']:[]),...(enabled(parameters.like_stories)?['story']:[])];if(!types.length)throw Error('Выберите, где ставить лайки: публикации, фото или истории');
  const maxActions=Math.min(30,bounded(parameters.max_actions,1,30,30),Math.max(0,30-dailyLikeCount()));if(!maxActions)throw Error('Защитный дневной лимит лайков уже исчерпан');
  const acted=new Set();let actions=0,usersProcessed=0,skipped=0;await report({phase:'started',current:0,total:maxActions,text:`Подготовлено ${preview.people.length} людей, которые лайкнули ваши материалы за ${preview.days} дн.`,metrics:{people_found:preview.people.length,action_limit:maxActions}});
  for(const userId of preview.people){if(actions>=maxActions)break;let userActions=0;
   for(const type of types){if(actions>=maxActions)break;let targets=[];
    if(type==='post'){const wall=await vkCall('wall.get',{owner_id:String(userId),count:'3',filter:'owner'});targets=(wall?.items||[]).slice(0,1).map(item=>({type,owner_id:Number(item.owner_id||userId),item_id:Number(item.id)}))}
    if(type==='photo'){const photos=await vkCall('photos.get',{owner_id:String(userId),album_id:'wall',rev:'1',count:'3'});targets=(photos?.items||[]).slice(0,1).map(item=>({type,owner_id:Number(item.owner_id||userId),item_id:Number(item.id)}))}
    if(type==='story'){targets=storyItems(await vkCall('stories.get',{owner_id:String(userId),extended:'0'})).slice(0,1).map(item=>({type,owner_id:Number(item.owner_id||userId),item_id:Number(item.id),...(item.access_key?{access_key:item.access_key}:{})}))}
    const target=targets[0];if(!target){skipped++;continue}const unique=`${target.owner_id}:${type}:${target.item_id}`;if(acted.has(unique)){skipped++;continue}acted.add(unique);
    await vkCall('likes.add',{type,owner_id:String(target.owner_id),item_id:String(target.item_id),...(target.access_key?{access_key:target.access_key}:{})});actions++;userActions++;
    if(actions<maxActions)await pause(5000+Math.floor(Math.random()*10000));
   }
   if(userActions)usersProcessed++;await report({phase:'running',current:actions,total:maxActions,text:`Поставлено лайков: ${actions} из ${maxActions}`,metrics:{people_processed:usersProcessed,actions,skipped,daily_limit:30}})
  }
  reciprocalPreviews.delete(String(parameters.preview_id));return {status:'acknowledged',verification:'browser_platform_receipt',output:{people_found:preview.people.length,people_processed:usersProcessed,likes_added:actions,skipped,daily_likes_used:dailyLikeCount(),daily_limit:30,source_ip:'browser'}}
 }
 const telegramWrites=new Set(['telegram_post','tg_send_message','tg_delete_message','tg_pin_message','tg_unpin_message','tg_unpin_all','tg_set_chat_title','tg_set_chat_description','tg_promote_member','tg_restrict_member','tg_ban_member','tg_unban_member','tg_set_permissions','tg_create_invite','tg_revoke_invite','tg_approve_join','tg_decline_join','tg_forward_message','tg_leave_chat']);
 const cleanObject=value=>Object.fromEntries(Object.entries(value).filter(([,item])=>item!==undefined&&item!==null&&item!==''));
 async function telegramCall(apiMethod,payload){return enqueue('telegram',apiMethod,async()=>{const token=get('telegram').bot_token;if(!token)throw Error('Сначала сохраните Bot Token Telegram в настройках');const response=await fetch(`https://api.telegram.org/bot${encodeURIComponent(token)}/${apiMethod}`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(cleanObject(payload))});const body=await response.json().catch(()=>null);if(!response.ok||body?.ok!==true){const e=Error(String(body?.description||`HTTP ${response.status}`).slice(0,220));e.retryAfter=Number(body?.parameters?.retry_after)||0;e.httpStatus=response.status;throw e}return body.result},payload?.chat_id??payload?.channel??'')}
 async function executeTelegram(method,p,report){
  let api=telegramMethodMap[method],payload={};
  const chatId=p.chat_id??p.channel;
  if(method==='telegram_post'){api=p.photo_url?'sendPhoto':'sendMessage';payload=p.photo_url?{chat_id:p.channel,photo:p.photo_url,caption:p.message,parse_mode:p.parse_mode}:{chat_id:p.channel,text:p.message,parse_mode:p.parse_mode}}
  else if(['tg_get_chat','tg_get_member_count','tg_get_admins','tg_unpin_all','tg_export_invite','tg_leave_chat'].includes(method))payload={chat_id:chatId};
  else if(method==='tg_get_member')payload={chat_id:chatId,user_id:p.user_id};
  else if(method==='tg_send_message')payload={chat_id:chatId,text:p.text,parse_mode:p.parse_mode,reply_to_message_id:p.reply_to};
  else if(method==='tg_delete_message')payload={chat_id:chatId,message_id:p.message_id};
  else if(method==='tg_pin_message')payload={chat_id:chatId,message_id:p.message_id,disable_notification:enabled(p.disable_notification)};
  else if(method==='tg_unpin_message')payload={chat_id:chatId,message_id:p.message_id};
  else if(method==='tg_set_chat_title')payload={chat_id:chatId,title:p.title};
  else if(method==='tg_set_chat_description')payload={chat_id:chatId,description:p.description};
  else if(method==='tg_promote_member')payload={chat_id:chatId,user_id:p.user_id,custom_title:p.custom_title,...Object.fromEntries(['can_manage_chat','can_delete_messages','can_ban_users','can_invite_users','can_pin_messages','can_post_messages','can_edit_messages','can_promote_members'].map(name=>[name,enabled(p.demote)?false:enabled(p[name])]))};
  else if(method==='tg_restrict_member')payload={chat_id:chatId,user_id:p.user_id,until_date:p.until_date,permissions:{can_send_messages:!enabled(p.mute)&&enabled(p.can_send_messages),can_send_audios:!enabled(p.mute)&&enabled(p.can_send_media_messages),can_send_documents:!enabled(p.mute)&&enabled(p.can_send_media_messages),can_send_photos:!enabled(p.mute)&&enabled(p.can_send_media_messages),can_send_videos:!enabled(p.mute)&&enabled(p.can_send_media_messages),can_send_polls:!enabled(p.mute)&&enabled(p.can_send_polls),can_add_web_page_previews:!enabled(p.mute)&&enabled(p.can_add_web_page_previews)}};
  else if(method==='tg_ban_member')payload={chat_id:chatId,user_id:p.user_id,until_date:p.until_date,revoke_messages:enabled(p.revoke_messages)};
  else if(method==='tg_unban_member')payload={chat_id:chatId,user_id:p.user_id,only_if_banned:enabled(p.only_if_banned)};
  else if(method==='tg_set_permissions')payload={chat_id:chatId,permissions:{can_send_messages:!enabled(p.lock_all)&&enabled(p.can_send_messages),can_send_audios:!enabled(p.lock_all)&&enabled(p.can_send_media_messages),can_send_documents:!enabled(p.lock_all)&&enabled(p.can_send_media_messages),can_send_photos:!enabled(p.lock_all)&&enabled(p.can_send_media_messages),can_send_videos:!enabled(p.lock_all)&&enabled(p.can_send_media_messages),can_send_polls:!enabled(p.lock_all)&&enabled(p.can_send_polls),can_add_web_page_previews:!enabled(p.lock_all)&&enabled(p.can_add_web_page_previews),can_change_info:!enabled(p.lock_all)&&enabled(p.can_change_info),can_invite_users:!enabled(p.lock_all)&&enabled(p.can_invite_users),can_pin_messages:!enabled(p.lock_all)&&enabled(p.can_pin_messages)}};
  else if(method==='tg_create_invite')payload={chat_id:chatId,name:p.name,member_limit:p.member_limit,expire_date:p.expire_date,creates_join_request:enabled(p.join_request)};
  else if(method==='tg_revoke_invite')payload={chat_id:chatId,invite_link:p.invite_link};
  else if(['tg_approve_join','tg_decline_join'].includes(method))payload={chat_id:chatId,user_id:p.user_id};
  else if(method==='tg_forward_message')payload={from_chat_id:p.from_chat_id,chat_id:p.to_chat_id,message_id:p.message_id,disable_notification:enabled(p.disable_notification)};
  await report({phase:'started',current:0,total:1,text:`Telegram: выполняю ${api}`});const result=await telegramCall(api,payload);await report({phase:'completed',current:1,total:1,text:'Telegram подтвердил ответ'});
  const write=telegramWrites.has(method);return {status:write?'acknowledged':'verified',verification:write?'browser_platform_receipt':'browser_platform_read',output:typeof result==='object'&&result!==null?{...result,source_ip:'browser'}:{result,source_ip:'browser'}}
 }
 const storyItems=response=>(response?.items||[]).flatMap(item=>Array.isArray(item?.stories)?item.stories:[item]).filter(item=>item&&item.id);
 async function executeVkDialog(parameters,report){
  const dryRun=enabled(parameters.dry_run),requestedDialogCount=Number(parameters.dialog_count??20),dialogCount=bounded(requestedDialogCount,1,100,20),dialogOffset=bounded(parameters.dialog_offset,0,10000,0),maxActions=bounded(parameters.max_actions,1,300,150);
  const postFrom=bounded(parameters.post_from,1,30,1),postTo=Math.max(postFrom,bounded(parameters.post_to,1,30,3));
  const photoFrom=bounded(parameters.photo_from,1,50,1),photoTo=Math.max(photoFrom,bounded(parameters.photo_to,1,50,3));
  const delayMin=bounded(parameters.delay_min,0,300,1),delayMax=Math.max(delayMin,bounded(parameters.delay_max,0,300,3));
  if(!dryRun&&!enabled(parameters.owner_confirm))throw Error('Для реального запуска подтвердите работу только со своим аккаунтом и разрешёнными ресурсами');
  if(!dryRun&&enabled(parameters.send_message)&&!String(parameters.message||'').trim())throw Error('Для отправки сообщений заполните текст сообщения');
  if(!dryRun&&enabled(parameters.add_friend))throw Error('Заявки в друзья отключены для автоматического списка диалогов: выберите конкретного пользователя вручную');
  if(!dryRun&&enabled(parameters.send_message))throw Error('Отправка сообщений через пакетный список диалогов отключена: адресат и согласие не подтверждаются');
  if(!Number.isInteger(requestedDialogCount)||requestedDialogCount<1||requestedDialogCount>100)throw Error('Пакет vk_dialog_actions принимает не более 100 диалогов; весь запуск остановлен до первого VK API вызова');
  await report({phase:'started',current:0,total:dialogCount,text:dryRun?'ТЕСТОВЫЙ ПРОГОН: проверяю сценарий без записывающих действий':'РЕАЛЬНЫЙ ЗАПУСК: отправляю действия в VK из браузера пользователя'});
  const conversations=await vkCall('messages.getConversations',{count:String(dialogCount),offset:String(dialogOffset),extended:'1'});
  const users=(conversations?.items||[]).map(item=>item?.conversation?.peer).filter(peer=>peer?.type==='user'&&Number(peer.id)>0).slice(0,dialogCount);
  const profiles=new Map((conversations?.profiles||[]).map(profile=>[Number(profile.id),profile]));
  const actionsPerUser=(enabled(parameters.like_posts)?postTo-postFrom+1:0)+(enabled(parameters.like_photos)?photoTo-photoFrom+1:0)+(enabled(parameters.like_stories)?1:0)+(enabled(parameters.add_friend)?1:0)+(enabled(parameters.send_message)?1:0);
  const plannedTotal=Math.max(1,Math.min(maxActions,users.length*Math.max(1,actionsPerUser)));
  let actions=0,processed=0,errors=0,likedPosts=0,likedPhotos=0,storiesSeen=0,storiesLiked=0,friendsAdded=0,messagesSent=0;
  const reports=[];
  await report({phase:'running',current:0,total:plannedTotal,text:`Найдено диалогов: ${users.length}. Начинаю обработку`,metrics:{processed_dialogs:0,total_dialogs:users.length,actions:0,errors:0}});
  const write=async(method,params,counter)=>{if(actions>=maxActions)return false;if(!dryRun)await vkCall(method,params);actions++;counter();const delaySeconds=delayMax>0?delayMin+Math.random()*Math.max(0,delayMax-delayMin):0;if(delaySeconds>0)await report({phase:'waiting',current:actions,total:plannedTotal,text:'Пауза перед следующим действием',metrics:{processed_dialogs:processed,total_dialogs:users.length,actions,errors,wait_seconds:Math.ceil(delaySeconds),wait_until:Date.now()+Math.ceil(delaySeconds*1000)}});if(delaySeconds>0)await pause(delaySeconds*1000);return true};
  for(let i=0;i<users.length&&actions<maxActions;i++){
   const ownerId=Number(users[i].id),profile=profiles.get(ownerId)||{},entry={user_id:ownerId,name:[profile.first_name,profile.last_name].filter(Boolean).join(' ')||`ID ${ownerId}`,preview:dryRun,actions:[],errors:[]};
   const attempt=async(stage,operation)=>{try{await operation()}catch(error){errors++;entry.errors.push({stage,message:String(error?.message||error).slice(0,220)})}};
   if(enabled(parameters.like_posts))await attempt('публикации',async()=>{const wall=await vkCall('wall.get',{owner_id:String(ownerId),count:String(postTo),filter:'owner'});for(const post of (wall?.items||[]).slice(postFrom-1,postTo)){if(!await write('likes.add',{type:'post',owner_id:String(post.owner_id||ownerId),item_id:String(post.id)},()=>likedPosts++))break;entry.actions.push(`post:${post.id}`)}});
   if(enabled(parameters.like_photos)&&actions<maxActions)await attempt('фотографии',async()=>{const photos=await vkCall('photos.get',{owner_id:String(ownerId),album_id:'profile',rev:'1',count:String(photoTo)});for(const photo of (photos?.items||[]).slice(photoFrom-1,photoTo)){if(!await write('likes.add',{type:'photo',owner_id:String(photo.owner_id||ownerId),item_id:String(photo.id)},()=>likedPhotos++))break;entry.actions.push(`photo:${photo.id}`)}});
   if((enabled(parameters.view_stories)||enabled(parameters.like_stories))&&actions<maxActions)await attempt('истории',async()=>{const found=storyItems(await vkCall('stories.get',{owner_id:String(ownerId),extended:'0'}));storiesSeen+=found.length;entry.stories=found.length;if(enabled(parameters.like_stories)){for(const story of found){if(!await write('likes.add',{type:'story',owner_id:String(story.owner_id||ownerId),item_id:String(story.id)},()=>storiesLiked++))break;entry.actions.push(`story:${story.id}`)}}});
   if(enabled(parameters.add_friend)&&actions<maxActions)await attempt('добавление в друзья',async()=>{if(await write('friends.add',{user_id:String(ownerId)},()=>friendsAdded++))entry.actions.push('friend')});
   if(enabled(parameters.send_message)&&actions<maxActions)await attempt('сообщение',async()=>{if(await write('messages.send',{user_id:String(ownerId),random_id:String(Math.floor(Math.random()*2147483647)),message:String(parameters.message||'').slice(0,4096)},()=>messagesSent++))entry.actions.push('message')});
   processed++;reports.push(entry);await report({phase:'running',current:actions,total:plannedTotal,text:`Обработано диалогов: ${processed} из ${users.length}`,metrics:dryRun?{processed_dialogs:processed,total_dialogs:users.length,planned_actions:actions,planned_post_likes:likedPosts,planned_photo_likes:likedPhotos,errors}:{processed_dialogs:processed,total_dialogs:users.length,actions,liked_posts:likedPosts,liked_photos:likedPhotos,errors}});
  }
  const errorBreakdown={};for(const item of reports)for(const failure of item.errors||[])errorBreakdown[failure.stage]=(errorBreakdown[failure.stage]||0)+1;
  const output={execution_mode:dryRun?'test':'real',users_found:users.length,processed_users:processed,actions,liked_posts:likedPosts,liked_photos:likedPhotos,stories_found:storiesSeen,stories_liked:storiesLiked,friends_added:friendsAdded,messages_sent:messagesSent,errors_count:errors,error_breakdown:errorBreakdown,source_ip:'browser',reports};
  if(errors){await report({phase:'attention',current:actions,total:Math.max(actions,1),text:`Обработка завершена с ошибками: ${errors}`,metrics:{processed_dialogs:processed,total_dialogs:users.length,actions,errors}});const failure=Error(`VK завершил сценарий частично: ошибок ${errors}. Откройте результат и проверьте неуспешные методы`);failure.output=output;throw failure}
  await report({phase:'completed',current:Math.max(actions,1),total:Math.max(actions,1),text:`Обработка завершена: ${processed} диалогов`,metrics:{processed_dialogs:processed,total_dialogs:users.length,actions,errors:0}});
  return {status:dryRun?'verified':'acknowledged',verification:dryRun?'browser_dry_run':'browser_platform_receipt',output}
 }
 async function execute(method,parameters,report=async()=>{}){if(!isConfiguredFor(method))throw Error('Сначала добавьте ключ нужной соцсети в настройках чата');if(method==='vk_check'){const result=await vkCall('users.get',{}),account=Array.isArray(result)?result[0]:null;if(!account?.id)throw Error('VK не вернул профиль подключённого аккаунта');return {status:'verified',verification:'browser_platform_read',output:{account:{id:account.id,first_name:account.first_name,last_name:account.last_name,screen_name:account.screen_name}}}}if(method==='vk_base_actions')return executeVkBase(parameters,report);if(method==='vk_dialog_actions')return executeVkDialog(parameters,report);if(method==='vk_search_groups')return executeVkSearchGroups(parameters,report);if(method==='vk_search_groups_scored')return executeVkSearchGroupsScored(parameters,report);if(method==='vk_group_info')return executeVkGroupInfo(parameters,report);if(method==='vk_newsfeed_search')return executeVkNewsfeedSearch(parameters,report);if(method==='vk_competitor_posts_ai')return executeVkCompetitorPosts(parameters,report);if(method==='vk_viral_search_ai')return executeVkViralSearch(parameters,report);if(method==='vk_post_analytics')return executeVkPostAnalytics(parameters,report);if(method==='vk_collect_users')return executeVkCollectUsers(parameters,report);if(method==='vk_analyze_activity')return executeVkAnalyzeActivity(parameters,report);if(method==='vk_reciprocal_preview')return executeVkReciprocalPreview(parameters,report);if(method==='vk_reciprocal_likes')return executeVkReciprocalLikes(parameters,report);if(Object.hasOwn(telegramMethodMap,method))return executeTelegram(method,parameters,report);throw Error('Для этого метода браузерный адаптер ещё не подключён')}
 window.SYNERGY_BROWSER_CONNECTORS={services,renderSettings,isConfiguredFor,execute,testService,protectionSnapshot,resumePlatform,exportSafetyLog:()=>JSON.stringify(safetyLog.map(({at,platform,method,event,code,wait_seconds})=>({at,platform,method,event,code,wait_seconds})),null,2)};
})();
