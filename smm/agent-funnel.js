(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;if(root)root.SYNERGY_AGENT_FUNNEL=api;})(typeof window!=='undefined'?window:globalThis,function(){
 'use strict';
 const tr=(key,fallback)=>{const full='smm.control.runtime.'+key,value=globalThis.SynergyPortalLanguage?.t?.(full);return value&&value!==full?value:fallback};
 const labels={radar:'Найти клиентов и данные',engagement:'Вовлечение и общение',autopilot:'Контент и автоматизация'};
 const unique=(items,key)=>[...new Map(items.map(item=>[String(item[key]),item])).values()];
 const option=(id,label,extra={})=>({id:String(id),label:String(label),...extra});
 const sectionLabel=(items,section)=>{const names=items.filter(x=>x.section===section).map(x=>x.name).filter(Boolean);return names.length===1?names[0]:names.slice(0,2).join(' · ')||'Инструменты площадки'};
 function view(stage,items,selected={}){
  if(stage==='cluster')return{stage,question:tr('funnel.question.cluster','Что нужно сделать?'),items,selected,options:unique(items,'cluster').map(x=>option(x.cluster,(labels[x.cluster]?tr('funnel.cluster.'+x.cluster,labels[x.cluster]):x.cluster)))};
  if(stage==='platform')return{stage,question:tr('funnel.question.platform','На какой площадке?'),items,selected,options:unique(items.filter(x=>x.cluster===selected.cluster),'platform').map(x=>option(x.platform,x.platform))};
  if(stage==='section'){const filtered=items.filter(x=>x.cluster===selected.cluster&&x.platform===selected.platform);return{stage,question:tr('funnel.question.section','Какое направление?'),items,selected,options:unique(filtered,'section').map(x=>option(x.section,sectionLabel(filtered,x.section)))};}
  if(stage==='method'){const filtered=items.filter(x=>x.cluster===selected.cluster&&x.platform===selected.platform&&x.section===selected.section);return{stage,question:tr('funnel.question.method','Что именно сделать?'),items,selected,options:filtered.map(x=>option(x.code,x.name,{hint:x.executable?(x.configured?tr('funnel.ready','Готово к работе'):tr('funnel.accessNeeded','Нужно подключить доступ')):tr('funnel.executorMissing','Исполнитель пока не подключён'),executable:x.executable,configured:x.configured}))};}
  const method=items.find(x=>x.code===selected.method);return{stage:'parameters',question:tr('funnel.question.parameters','Проверьте параметры метода'),items,selected,method,options:[]};
 }
 function begin(items){return view('cluster',Array.isArray(items)?items:[]);}
 function choose(state,value){if(!state||state.stage==='parameters')return state;const order=['cluster','platform','section','method'],key=order[order.indexOf(state.stage)],selected={...state.selected,[key]:String(value)},next=order[order.indexOf(state.stage)+1]||'parameters';return view(next,state.items,selected);}
 function cast(field,value){if(field.type==='number')return Number(value);if(field.type==='checkbox')return value===true||value==='true'||value==='on'||value==='1';return String(value??'');}
 function complete(state,values={}){if(state?.stage!=='parameters'||!state.method)return null;const parameters={};for(const field of state.method.fields||[]){const raw=values[field.name];if(raw===undefined||raw===''||raw===false&&!field.required)continue;parameters[field.name]=cast(field,raw);}const payload={method:state.method.code,parameters};return{done:true,method:state.method.code,parameters,prompt:'SYNERGY_METHOD_SELECTION '+JSON.stringify(payload)+'\nВыбран точный метод '+state.method.code+'. Подготовь план только для него; не заменяй другим методом.'};}
 return{begin,choose,complete};
});

