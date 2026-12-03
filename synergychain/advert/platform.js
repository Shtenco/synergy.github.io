(()=>{
'use strict';
const data={
 telegram:{name:'TELEGRAM',mark:'TG',lead:'Покажите рекламу в подходящих Telegram-каналах и ведите человека в своего бота.',funnel:'Человек увидел рекламу → открыл бота → ответил на вопросы → оставил заявку → купил.'},
 vk:{name:'ВКОНТАКТЕ',mark:'VK',lead:'Покажите рекламу подходящим людям и получайте сообщения или заполненные заявки.',funnel:'Человек увидел рекламу → написал или заполнил форму → менеджер ответил → произошла продажа.'},
 ok:{name:'ОДНОКЛАССНИКИ',mark:'OK',lead:'Настройте понятную рекламу для аудитории Одноклассников и считайте не клики, а заказы.',funnel:'Человек увидел предложение → перешёл → обратился → сделал заказ → вернулся снова.'},
 mytarget:{name:'MYTARGET',mark:'MT',lead:'Сохраните старые результаты рекламы и перенесите удачные настройки в новый кабинет.',funnel:'Загрузите старые данные → сравните результаты → выберите лучшее → создайте новую кампанию.'},
 instagram:{name:'INSTAGRAM',mark:'IG',lead:'Запускайте рекламу, после которой человек сам открывает Direct и начинает разговор.',funnel:'Человек увидел Reels или Stories → написал в Direct → ответил на вопросы → купил.'},
 facebook:{name:'FACEBOOK',mark:'FB',lead:'Получайте обращения в Messenger и через простые формы, затем передавайте их менеджеру.',funnel:'Человек увидел рекламу → написал или заполнил форму → менеджер связался → произошла продажа.'}
};
const requested=new URLSearchParams(location.search).get('platform')||location.pathname.split('/synergy.github.io/synergychain/').filter(Boolean).pop().replace(/\.html?$/i,'').toLowerCase();
const key=Object.prototype.hasOwnProperty.call(data,requested)?requested:'vk';
const p=data[key];
function renderPlatform(){
 const tr=(id)=>window.SynergyPortalLanguage?.t(`advert.platform.${id}`)||'';
 document.title=`${tr('ui.pageTitle')||'ИИ РЕКЛАМА'} · ${p.name}`;
 document.querySelector('#platformMark').textContent=p.mark;
 document.querySelector('#platformEyebrow').textContent=`${p.name} · ${tr('ui.eyebrowSuffix')||'ПРОСТОЙ РЕКЛАМНЫЙ КАБИНЕТ'}`;
 document.querySelector('#platformTitle').innerHTML=`${p.name}<br><em>${tr('ui.headingSuffix')||'РЕКЛАМА ПО ШАГАМ.'}</em>`;
 document.querySelector('#platformLead').textContent=tr(`dynamic.${key}.lead`)||p.lead;
 document.querySelector('#funnelText').textContent=tr(`dynamic.${key}.funnel`)||p.funnel;
 document.querySelector('#icon').textContent=p.mark;
}
renderPlatform();
window.addEventListener('synergy:localechange',renderPlatform);
document.addEventListener('DOMContentLoaded',()=>window.SynergyPortalLanguage?.ready?.().then(renderPlatform));
})();
