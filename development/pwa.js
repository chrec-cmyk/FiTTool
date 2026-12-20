
(function(){
  'use strict';
  let offlineReady=false;
  function status(message){window.FitPWAStatus=message;document.querySelectorAll('.pwa-status').forEach(el=>{el.textContent=message;});}
  function updateStatus(){status(offlineReady?(navigator.onLine?'Für Offline-Nutzung vorbereitet · FiTTool 0.4':'Offline · Einträge bleiben auf diesem Gerät'):'Offline-Nutzung wird vorbereitet …');}
  window.addEventListener('online',updateStatus);window.addEventListener('offline',updateStatus);
  if(!('serviceWorker' in navigator)||!window.isSecureContext||location.protocol==='file:'){status('Offline-Installation benötigt die HTTPS-Webadresse.');return;}
  window.addEventListener('load',async()=>{
    try{
      const registration=await navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'});
      await navigator.serviceWorker.ready;
      offlineReady=true;updateStatus();
      // A newer worker only changes the next navigation; no reload of an open meal.
      registration.update().catch(()=>{});
    }catch(_){status('Offline-Vorbereitung fehlgeschlagen. Mit Internet erneut öffnen.');}
  });
})();
