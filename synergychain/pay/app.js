'use strict';
const tabs=[...document.querySelectorAll('[role=tab][data-page]')];
const panels=[...document.querySelectorAll('[role=tabpanel][data-view]')];
function show(name){
  const panel=panels.find(item=>item.dataset.view===name);
  if(!panel)return;
  panels.forEach(item=>item.classList.toggle('active',item===panel));
  tabs.forEach(tab=>{const active=tab.dataset.page===name;tab.classList.toggle('on',active);tab.setAttribute('aria-selected',String(active));});
}
tabs.forEach(tab=>tab.addEventListener('click',()=>show(tab.dataset.page)));
const menu=document.querySelector('#menu');
if(menu)menu.addEventListener('click',()=>document.body.classList.toggle('nav-open'));
