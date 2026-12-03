(function(){
  'use strict';
  const TRIAL_SECONDS=7*24*60*60;
  const query=new URLSearchParams(location.search);
  function setText(selector,value){
    const node=document.querySelector(selector);
    if(node)node.textContent=value;
  }
  window.addEventListener('synergy:session',function(event){
    const session=event.detail;
    if(!session.authenticated){location.replace('/synergy.github.io/synergychain/auth/?next=%2Fwelcome.html');return;}
    const view=SYNERGY_ACCOUNT.trialView(session);
    const lifetime=session.access_tier==='lifetime';
    const seconds=Math.max(0,Number(session.trial_seconds_remaining)||0);
    const percent=lifetime?100:Math.min(100,seconds/TRIAL_SECONDS*100);
    const progress=document.querySelector('#welcome-progress');
    setText('#welcome-name',session.name||'Пользователь SYNERGY');
    setText('#welcome-email',session.email||'Подтверждённый аккаунт');
    setText('#welcome-trial',view.label);
    setText('#welcome-state',`${session.name||'Ваш'} аккаунт подтверждён. ${view.label}.`);
    if(lifetime){
      setText('.portal-kicker','ПОСТОЯННЫЙ ДОСТУП АКТИВЕН');
      setText('.trial-profile-top span','ПОСТОЯННЫЙ ПРОФИЛЬ');
    }
    if(progress)progress.style.setProperty('--trial-progress',percent.toFixed(1)+'%');
    if(query.get('verified'))SYNERGY_ACCOUNT.sendEvent('email_verified','portal');
  });
  const logout=document.querySelector('#logout');
  if(logout)logout.addEventListener('click',function(){
    logout.disabled=true;
    SYNERGY_ACCOUNT.request('/synergy.github.io/synergychain/api/v1/customer/logout',{method:'POST'})
      .then(function(){location.replace('/synergy.github.io/synergychain/');})
      .catch(function(){logout.disabled=false;});
  });
  document.querySelectorAll('[data-product]').forEach(function(link){
    link.addEventListener('click',function(){
      SYNERGY_ACCOUNT.sendEvent('onboarding_completed',link.dataset.product||'portal');
    });
  });
})();
