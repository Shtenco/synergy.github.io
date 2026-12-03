Promise.resolve(window.SynergyPortalLanguage?.ready()).then(()=>{
(()=>{
"use strict";
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>Array.from(r.querySelectorAll(s));
const GROUPS=[
 ["audience",window.SmmCabinetT("smm.cabinet.runtime.registry.group.audience.name","Audience research"),window.SmmCabinetT("smm.cabinet.runtime.registry.group.audience.description","Communities, segments and public sources."),/search_groups|parse_groups|collect_users|parse_users|intersection|friends_graph|group_members|group_search|newsfeed_search|audience|commenters|business_discovery|hashtag_search|users_info|chat_search/i],
 ["clients",window.SmmCabinetT("smm.cabinet.runtime.registry.group.clients.name","Customers and CRM"),window.SmmCabinetT("smm.cabinet.runtime.registry.group.clients.description","Customer requests, inquiries and the sales funnel."),/lead|crm|inbox|funnel/i],
 ["content",window.SmmCabinetT("smm.cabinet.runtime.registry.group.content.name","Content and publishing"),window.SmmCabinetT("smm.cabinet.runtime.registry.group.content.description","Drafts, media assets and posts."),/post|publish|wall_edit|wall_pin|wall_unpin|content|calendar|generate_|autopilot/i],
 ["communication",window.SmmCabinetT("smm.cabinet.runtime.registry.group.communication.name","Messages and replies"),window.SmmCabinetT("smm.cabinet.runtime.registry.group.communication.description","Conversations, templates and permitted notifications."),/message|mailing|bulk|reply|comment|send_dm|private_reply|auto_reply|story|invite|reactions|forward/i],
 ["analytics",window.SmmCabinetT("smm.cabinet.runtime.registry.group.analytics.name","Analytics"),window.SmmCabinetT("smm.cabinet.runtime.registry.group.analytics.description","Statistics, trends and performance comparisons."),/analy|insights|stats|sentiment|churn|virality|competitor|post_reactions|moments_view|stories_view|activity|predict/i],
 ["moderation",window.SmmCabinetT("smm.cabinet.runtime.registry.group.moderation.name","Communities and moderation"),window.SmmCabinetT("smm.cabinet.runtime.registry.group.moderation.description","Settings, roles, restrictions and requests."),/group_|chat_|member|admin|ban|restrict|permissions|request|pin_message|unpin_message|title|description|leave/i],
 ["accounts",window.SmmCabinetT("smm.cabinet.runtime.registry.group.accounts.name","Connections and security"),window.SmmCabinetT("smm.cabinet.runtime.registry.group.accounts.description","Account and permission checks."),/check$|oauth|send_code|sign_in|set_settings/i],
 ["files",window.SmmCabinetT("smm.cabinet.runtime.registry.group.files.name","Files and results"),window.SmmCabinetT("smm.cabinet.runtime.registry.group.files.description","Files, exports and downloads."),/read_file|write_file/i],
 ["other",window.SmmCabinetT("smm.cabinet.runtime.registry.group.other.name","Additional tools"),"Другие специализированные операции.",/./]
];
const NAME={
 hot_lead_vk_scan:window.SmmCabinetT("smm.cabinet.runtime.registry.method.hot_lead_vk_scan","Search for customer inquiries"),hot_lead_score:window.SmmCabinetT("smm.cabinet.runtime.registry.method.hot_lead_score","Assess an inquiry"),hot_lead_ingest:window.SmmCabinetT("smm.cabinet.runtime.registry.method.hot_lead_ingest","Save an inquiry"),hot_lead_list:window.SmmCabinetT("smm.cabinet.runtime.registry.method.hot_lead_list","Inquiry list"),
 crosspost_publish:window.SmmCabinetT("smm.cabinet.runtime.registry.method.crosspost_publish","Prepare a post for multiple platforms"),vk_search_groups:window.SmmCabinetT("smm.cabinet.runtime.registry.method.vk_search_groups","Find VK communities"),
 vk_collect_users:window.SmmCabinetT("smm.cabinet.runtime.registry.method.vk_collect_users","Research community members"),vk_audience_intersection:window.SmmCabinetT("smm.cabinet.runtime.registry.method.vk_audience_intersection","Compare audiences"),
 vk_analyze_activity:window.SmmCabinetT("smm.cabinet.runtime.registry.method.vk_analyze_activity","Analyze user activity"),vk_post_analytics:window.SmmCabinetT("smm.cabinet.runtime.registry.method.vk_post_analytics","Analyze post engagement"),
 vk_birthday_today:window.SmmCabinetT("smm.cabinet.runtime.registry.method.vk_birthday_today","Birthdays in your list"),vk_mailing:window.SmmCabinetT("smm.cabinet.runtime.registry.method.vk_mailing","Message subscribers with consent"),
 telegram_mass_message:window.SmmCabinetT("smm.cabinet.runtime.registry.method.telegram_mass_message","Message a permitted audience"),whatsapp_bulk_send:window.SmmCabinetT("smm.cabinet.runtime.registry.method.whatsapp_bulk_send","Notify customers who opted in"),
 ig_bulk_optin:window.SmmCabinetT("smm.cabinet.runtime.registry.method.ig_bulk_optin","Messages with confirmed consent"),fb_bulk_optin:window.SmmCabinetT("smm.cabinet.runtime.registry.method.fb_bulk_optin","Messages with confirmed consent"),
 generate_content:window.SmmCabinetT("smm.cabinet.runtime.registry.method.generate_content","Draft text with AI"),ai_autopilot:window.SmmCabinetT("smm.cabinet.runtime.registry.method.ai_autopilot","Create an AI plan"),inbox_list:window.SmmCabinetT("smm.cabinet.runtime.registry.method.inbox_list","View incoming inquiries"),
 inbox_capture:window.SmmCabinetT("smm.cabinet.runtime.registry.method.inbox_capture","Add an inquiry"),inbox_update:window.SmmCabinetT("smm.cabinet.runtime.registry.method.inbox_update","Change inquiry status"),read_file:window.SmmCabinetT("smm.cabinet.runtime.registry.method.read_file","Open file"),write_file:window.SmmCabinetT("smm.cabinet.runtime.registry.method.write_file","Save file")
};
function platform(code){
 if(/^vk_/.test(code))return window.SmmCabinetT("smm.cabinet.runtime.registry.platform.vk","VK");
 if(/^(tg_|telegram_)/.test(code))return "Telegram";
 if(/^(ig_|instagram_|fb_|meta_|post_instagram|post_facebook)/.test(code))return "Instagram / Facebook";
 if(/^(ok_|post_ok)/.test(code))return window.SmmCabinetT("smm.cabinet.runtime.registry.platform.ok","OK");
 if(/^(wa_|whatsapp_)/.test(code))return "WhatsApp";
 if(/^youtube_/.test(code))return "YouTube";
 return "SYNERGY";
}
const entries=$$("form[data-t]").map((form,index)=>{
 const code=form.dataset.t||"",card=form.closest(".tool"),section=form.closest("section[id]");
 const raw=($("h3",card)?.textContent||code).replace(/\b[a-z]+(?:_[a-z0-9]+){1,}\b/gi,"").replace(/[\u{1F300}-\u{1FAFF}\u2600-\u27BF]/gu,"").replace(/\s+/g," ").trim();
 const group=GROUPS.find(g=>g[3].test(code))||GROUPS[GROUPS.length-1];
 const risk=/synergy.github.io/synergychain/bulk|mass_message|mailing|invite|ban|unban|restrict|promote|edit_manager|group_leave|wall_delete|delete_message|send_message|send_dm|post_to_groups|remove_user|revoke|unpin_all|set_permissions|post_facebook|post_instagram|post_ok|telegram_post|vk_post_wall|crosspost_publish|whatsapp_send|forward_message/i.test(code);
 const fields=$$("input,textarea,select",form);
 const buttons=$$("button",form);
 const errors=[];
 if(!buttons.length)errors.push("Отсутствует кнопка");
 if(!buttons.some(b=>b.type==="submit"))errors.push("Нет отправки формы");
 if(fields.some(x=>x.type==="file"&&!x.name))errors.push("Проверить обработчик файла");
 return {index,code,name:NAME[code]||raw||window.SmmCabinetT("smm.cabinet.runtime.registry.fallback.action","Workspace action"),platform:platform(code),group:group[0],groupName:group[1],sectionId:section?.id||"",sectionName:($("h2",section)?.textContent||"").replace(/\s+/g," ").trim(),fields:fields.length,buttons:buttons.length,risk,errors,form};
});
const reg={count:entries.length,unique:new Set(entries.map(x=>x.code)).size,groups:GROUPS.map(g=>({id:g[0],name:g[1],description:g[2],count:entries.filter(e=>e.group===g[0]).length})),entries:entries.map(({form,...rest})=>rest)};
window.SynergySmmMethods=reg;
const root=$("#smm-method-browser");if(!root)return;
const list=$("#smm-method-list"),search=$("#smm-method-search"),select=$("#smm-method-group"),count=$("#smm-method-count"),subtitle=$("#smm-method-subtitle"),safety=$("#smm-method-safety");
for(const g of reg.groups)if(g.count){const o=document.createElement("option");o.value=g.id;o.textContent=g.name+" · "+g.count;select.append(o)}
safety.textContent=window.SmmCabinetT('smm.cabinet.runtime.registry.safety','{total} methods have forms. Server availability is checked separately. {risky} methods need additional review.',{total:entries.length,risky:entries.filter(e=>e.risk).length});
function open(entry){
 if(!window.SynergySimpleOpen?.(entry.code))window.SynergySimpleOpen?.(entry.sectionId);
 requestAnimationFrame(()=>entry.form.closest(".simple-tool-panel")?.scrollIntoView({block:"center"}));
}
function draw(){
 const q=search.value.trim().toLocaleLowerCase("ru-RU"),g=select.value;
 const matches=entries.filter(e=>(!g||e.group===g)&&(!q||[e.name,e.code,e.sectionName,e.platform,e.groupName].some(t=>String(t).toLocaleLowerCase("ru-RU").includes(q))));
 count.textContent=window.SmmCabinetT('smm.cabinet.runtime.registry.count','{shown} of {total}',{shown:matches.length,total:entries.length});
 subtitle.textContent=matches.length?window.SmmCabinetT('smm.cabinet.runtime.registry.subtitle.choose','Choose an action, then fill in one form.'):window.SmmCabinetT('smm.cabinet.runtime.registry.subtitle.empty','No results. Change your search.');
 list.replaceChildren();
 for(const entry of matches.slice(0,60)){
 const b=document.createElement("button");b.type="button";b.className="method-result";
 const label=document.createElement("span");label.className="method-label";label.textContent=entry.platform+" · "+entry.groupName;
 const heading=document.createElement("strong");heading.textContent=entry.name;
 const meta=document.createElement("small");meta.textContent=entry.risk?window.SmmCabinetT("smm.cabinet.runtime.registry.meta.risk","Review required before action"):window.SmmCabinetT("smm.cabinet.runtime.registry.meta.normal","Setup and result check");
 const link=document.createElement("span");link.className="method-go";link.textContent=window.SmmCabinetT("smm.cabinet.runtime.registry.open","Open ↗");
 b.append(label,heading,meta,link);b.addEventListener("click",()=>open(entry));list.append(b);
 }
 if(matches.length>60){const p=document.createElement("p");p.className="method-page-hint";p.textContent=window.SmmCabinetT("smm.cabinet.runtime.registry.pageHint","Showing the first 60. Refine your search or category.");list.append(p)}
}
search.addEventListener("input",draw);select.addEventListener("change",draw);draw();
document.documentElement.dataset.registryCount=String(entries.length);
})();
});
