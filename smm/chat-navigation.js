(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 if(root)root.SYNERGY_CHAT_NAV=api;
})(typeof window!=='undefined'?window:null,function(){
 'use strict';
 const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
 function read(href){
  try{const value=new URL(href,'https://sinergychain.asia').searchParams.get('chat');return UUID.test(value||'')?value:null}catch{return null}
 }
 function href(hrefValue,id){
  const url=new URL(hrefValue,'https://sinergychain.asia');
  if(UUID.test(id||''))url.searchParams.set('chat',id);else url.searchParams.delete('chat');
  return url.pathname+url.search+url.hash;
 }
 function write(id,{location,history,mode='push'}={}){
  if(!location||!history)return;
  const next=href(location.href,id),method=mode==='replace'?'replaceState':'pushState';
  history[method]({chat:id},'',next);
 }
 return {read,href,write,isValid:id=>UUID.test(id||'')};
});
