
(()=>{'use strict';
const boot=document.getElementById('syBoot');
const offline=document.getElementById('syOffline');
const finish=()=>{document.body.dataset.sinergyReady='1';boot?.classList.add('done');setTimeout(()=>boot?.remove(),520)};
const net=()=>offline?.classList.toggle('show',!navigator.onLine);
addEventListener('online',net);addEventListener('offline',net);net();
addEventListener('error',e=>{console.error('SINERGY runtime error',e.error||e.message)});
addEventListener('unhandledrejection',e=>{console.error('SINERGY rejected promise',e.reason)});
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>setTimeout(finish,260),{once:true});else setTimeout(finish,260);
setTimeout(finish,4200);
})();
