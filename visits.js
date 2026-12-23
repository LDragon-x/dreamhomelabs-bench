// Send no page address, query string, cookies or persistent identifier.
(() => {
 const endpoint=document.currentScript?.dataset.endpoint;
 if(!endpoint || window!==window.top || window.__dhlCounted ||
    navigator.globalPrivacyControl===true || navigator.doNotTrack==='1')return;
 function send(){
  if(document.visibilityState!=='visible'||document.prerendering||window.__dhlCounted)return;
  window.__dhlCounted=true;
  document.removeEventListener('visibilitychange',send);
  fetch(endpoint+'/v1/view',{method:'POST',body:'view',credentials:'omit',mode:'cors',keepalive:true,
   referrerPolicy:'no-referrer',cache:'no-store'}).catch(()=>{});
 }
 document.addEventListener('visibilitychange',send);send();
})();
