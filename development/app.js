(function () {
  'use strict';
  const C = window.FitCore, V = window.FitVault, FOODS = window.FitFoods || [];
  const vault = new V.Vault();
  let storageProblem='';
  function hasVault(){try{return vault.exists();}catch(err){storageProblem=err.message||'Die lokale Speicherung ist in diesem Browser nicht verfügbar.';return false;}}
  const $ = (s, root = document) => root.querySelector(s);
  const esc = (x) => String(x == null ? '' : x).replace(/[&<>"']/g, (c) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const fmt = (n, dec = 0) => n == null ? '—' : new Intl.NumberFormat('de-AT', {maximumFractionDigits:dec, minimumFractionDigits:0}).format(n);
  const dateLabel = (d, long = false) => new Intl.DateTimeFormat('de-AT', {timeZone:'Europe/Vienna', day:'numeric', month:long?'long':'short', ...(long?{weekday:'long'}:{})}).format(new Date(d+'T12:00:00Z'));
  const cleanNum = (v) => String(v).trim() === '' ? null : Number(String(v).trim().replace(',', '.'));
  const val = (s, root = document) => $(s, root)?.value ?? '';
  const checked = (s, root = document) => !!$(s, root)?.checked;
  const icons = {
    calendar:'M4 5h16v16H4zM8 3v4M16 3v4M4 10h16M8 14h2M14 14h2M8 18h2', target:'M21 12a9 9 0 1 0-18 0 9 9 0 0 0 18 0M17 12a5 5 0 1 0-10 0 5 5 0 0 0 10 0M12 12h.01', label:'M4 3h16v18H4zM7 7h10M7 11h4M14 11h3M7 15h4M14 15h3M7 18h4M14 18h3', sun:'M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1 1M18 18l1 1M5 19l1-1M18 6l1-1M17 12a5 5 0 1 0-10 0 5 5 0 0 0 10 0', moon:'M20 15a9 9 0 0 1-11-11 9 9 0 1 0 11 11', home:'M3 10.5 12 3l9 7.5M5 9v11h5v-6h4v6h5V9', chart:'M4 3v17h17M8 15l4-5 4 2 5-7', user:'M20 21v-2a7 7 0 0 0-14 0v2M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8',
    camera:'M4 7h3l2-3h6l2 3h3v13H4zM16 13a4 4 0 1 0-8 0 4 4 0 0 0 8 0', plus:'M12 5v14M5 12h14', repeat:'M20 8H5l4-4M4 16h15l-4 4M20 8v4M4 16v-4',
    lock:'M6 10h12v11H6zM8 10V6a4 4 0 0 1 8 0v4M12 14v3', shield:'M12 3 3 6v6c0 5 9 10 9 10s9-5 9-10V6zM8 12l3 3 5-6', close:'M6 6l12 12M6 18 18 6',
    edit:'m4 16-1 5 5-1L21 7l-4-4zM14 6l4 4', trash:'M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7M14 10v7', left:'m15 6-6 6 6 6', right:'m9 6 6 6-6 6',
    flame:'M12 3c1 5 5 6 6 10a6 6 0 1 1-12 0c0-3 3-5 3-8l3 4z', meal:'M5 3v8M2 3v5a3 3 0 0 0 6 0V3M5 11v10M17 3c-3 4-3 8 0 9h3V3h-3v18',
    weight:'M4 5h16l2 16H2zM8 8a6 6 0 0 1 8 0M12 9l2-3', download:'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5', upload:'M12 16V4m-5 5 5-5 5 5M4 17v4h16v-4',
    check:'m5 12 4 4L19 6', clock:'M12 8v5l3 2M21 12a9 9 0 1 0-18 0 9 9 0 0 0 18 0', info:'M12 10v7M12 7h.01M21 12a9 9 0 1 0-18 0 9 9 0 0 0 18 0',
    watch:'M8 3h8l1 4M8 21h8l1-4M7 7h10v10H7zM12 9v3l2 1', leaf:'M20 3C10 2 3 7 5 14s14 5 15-11zM4 21l11-12', cup:'M4 5h13v9a6 6 0 0 1-12 0V5M17 6h3v5h-3M4 21h14',
    copy:'M8 8h13v13H8zM16 8V3H3v13h5', search:'M21 21l-5-5M18 10a8 8 0 1 0-16 0 8 8 0 0 0 16 0', export:'M12 3v12M8 7l4-4 4 4M4 12v9h16v-9', spark:'m12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5z',barcode:'M2 5v14M5 5v14M9 5v14M12 5v14M14 5v14M18 5v14M21 5v14'
  };
  const icon = (name) => `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${icons[name]||icons.meal}"/></svg>`;
  const btn = (label, action, cls='secondary', attrs='', ic='') => `<button type="button" class="btn ${cls}" data-action="${action}" ${attrs}>${ic?icon(ic):''}${label}</button>`;
  const field = (label, name, value='', type='text', extra='') => `<div class="field"><label for="${name}">${label}</label><input id="${name}" name="${name}" type="${type}" class="text-input" value="${esc(value)}" ${extra}></div>`;
  const sourceNames = {'barcode':'Barcode · Produkt','manual':'Manuell erfasst','catalog':'Nährwertkatalog','chat-photo':'Aus dem Chat','template':'Wiederverwendete Mahlzeit','example':'Beispieldaten','label':'Nährwerttabelle','text':'Schriftlich erfasst'};
  const nutrientNames = {kcal:'Kalorien',protein:'Eiweiß',fat:'Fett',carbs:'Kohlenhydrate',fiber:'Ballaststoffe',sugar:'Zucker',saturatedFat:'Gesättigte Fettsäuren',salt:'Salz'};
  const nutrition = ['protein','fat','carbs'];
  let mode = hasVault() ? 'locked' : 'example', S = null, page='today', selectedDate=C.localDate(), range=7, modal=null, draft=null, dirty=false, busy=false, modalError='', restoreState=null, photoTemp=null, lastFocus=null;
  let fullState=null, workspace='test', workspaceDay=C.localDate();
  let itemEditIndex = -1, itemSeed = null, foodQuery = '', autoLockTimer=null, lastSaved='';

  function exampleState() {
    let s = C.emptyState(); s.dataset='example';
    s.profile={...s.profile,name:'',kcalGoal:2000,goalHistory:[{effectiveFrom:'2020-01-01',kcal:2000}],proteinGoal:null,fatGoal:null,carbsGoal:null,weightGoalKg:80,focus:'nutrition'};
    const exampleItem=(name,kcal,protein,fat,carbs,grams)=>({name,grams,nutrients:{kcal,protein,fat,carbs,fiber:null,sugar:null,saturatedFat:null,salt:null},source:{name:'Fiktives Anwendungsbeispiel',url:'',reference:'demo-2026-12',basis:'Illustrative Werte je Portion; keine echte Fotoanalyse'},assumptions:['Beispieldaten zum Kennenlernen. Keine persönlichen Angaben.'],estimated:true});
    const recipes=[['Porridge mit Beeren','Frühstück','08:15',exampleItem('Haferflocken, Joghurt & Beeren',412,22,10,57,320)],['Bunte Bowl mit Huhn','Mittagessen','12:40',exampleItem('Reis, Gemüse & Hühnerbrust',586,42,18,61,470)],['Apfel & eine Handvoll Nüsse','Snack','15:30',exampleItem('Apfel und Nüsse',235,5,14,20,190)],['Ofengemüse mit Kräuterdip','Abendessen','19:10',exampleItem('Gemüse, Kartoffeln und Dip',510,21,16,65,420)]];
    for(let i=13;i>=0;i--){
      const d=C.shiftDate(C.localDate(),-i); if(i===5||i===10)continue;
      const count=i===0?3:i===3?2:4;
      for(let j=0;j<count;j++){
        const [title,category,time,item]=recipes[j];
        const e=C.createEntry({title,category,date:d,time,source:'example',items:[C.clone(item)],portionFactor:i===0?1:1+(i%3)*.07,notes:'Dies ist ein fiktiver Demoeintrag.'});
        s=C.upsertEntry(s,e);
      }
      if(i>0&&i!==3)s=C.setDayComplete(s,d,true);
      if(i%2===0||i===1)s=C.addWeight(s,{date:d,time:'07:30',kg:86.2+i*.075+((i%3)-1)*.12,notes:'Fiktiver Demowert; keine persönliche Messung.',source:'example'});
    }
    s=C.saveTemplate(s,s.entries[s.entries.length-3],'Mein übliches Frühstück');
    return s;
  }
  if(mode==='example')S=exampleState();

  function toast(message, error=false){
    const el=document.createElement('div');el.className='toast'+(error?' error':'');el.textContent=message;$('#toasts').appendChild(el);setTimeout(()=>el.remove(),5500);
  }
  function errorMessage(err){return err?.message||'Das hat nicht geklappt. Deine bisherigen Daten bleiben erhalten.';}
  function announceBusy(flag){busy=flag;document.querySelectorAll('[data-save-action]').forEach(x=>{x.disabled=flag;x.setAttribute('aria-busy',String(flag));});}
  async function commit(next,message,whole=false){
    if(busy)return false;
    const generation=sessionVersion;
    announceBusy(true);
    try{
      next=C.validateState(next);
      if(mode==='personal'){
        if(next.dataset!=='personal'||next.entries.some(e=>e.source==='example')||next.templates.some(e=>e.source==='example'))throw Error('Beispieldaten gehören nicht in dein persönliches Tagebuch.');
        next=await vault.save(whole?next:C.mergeWorkspace(fullState,next,workspace));lastSaved=new Date().toISOString();
      }
      if(generation!==sessionVersion)return false;
      if(mode==='personal'){fullState=next;S=C.workspaceState(fullState,workspace);}else S=next; if(message)toast(message); return true;
    }catch(err){modalError=errorMessage(err);toast(modalError,true);if(modal)renderModal();return false;}
    finally{announceBusy(false);}
  }
  function openModal(kind,data={}){lastFocus=document.activeElement;modal={kind,data};modalError='';renderModal();document.body.style.overflow='hidden';setTimeout(()=>{const first=$('#modal-root [data-chat-summary]')||$('#modal-root [autofocus]')||$('#modal-root input:not([type=file])')||$('#modal-root button');first?.focus();},30);}
  function closeModal(force=false){
    if(busy)return;
    if(captureClose(force))return;
    if(!force&&(modal?.kind==='discard'||modal?.kind==='delete-confirm')&&draft){returnEditor();return;}
    if(!force&&(modal?.kind==='food'||modal?.kind==='item')){modal={kind:'editor',data:{}};modalError='';renderModal();return;}
    if(!force&&modal?.kind==='barcode'&&draft?.items?.length){barcodeReset();returnEditor();return;}
    if(!force&&modal?.kind==='photo'&&draft?.items?.length){modal={kind:'editor',data:{}};modalError='';renderModal();return;}
    if(modal?.kind==='editor'&&dirty&&!force){readDraft();openModal('discard',{restore:{kind:'editor',data:{}}});return;}
    captureReset();barcodeReset();modal=null;modalError='';restoreState=null;photoTemp=null;photoResultText='';draft=null;dirty=false;$('#modal-root').innerHTML='';document.body.style.overflow='';$('#app').inert=false;lastFocus?.focus?.();
  }
  function switchExample(){pendingChat=null;sessionVersion++;vault.lock();draft=null;fullState=null;mode='example';S=exampleState();selectedDate=C.localDate();page='today';lastSaved='';closeModal(true);render();}
  function lockNow(){pendingChat=null;captureReset();barcodeReset();sessionVersion++;vault.lock();fullState=null;S=null;mode='locked';draft=null;photoTemp=null;restoreState=null;itemSeed=null;photoContext='';photoPhase='empty';photoResultText='';modalError='';lastFocus=null;dirty=false;modal=null;$('#modal-root').innerHTML='';document.body.style.overflow='';$('#app').inert=false;render();}
  function armAutoLock(){clearTimeout(autoLockTimer);if(mode==='personal'){const minutes=S.preferences.autoLockMinutes;autoLockTimer=setTimeout(()=>{lockNow();toast(`Das Tagebuch wurde nach ${minutes} Minuten Pause gesperrt. Ungespeicherte Eingaben wurden verworfen.`);},minutes*60*1000);}}
  const displayTotal=(t,k,dec=k==='kcal'?0:1)=>t[k]===null?(t.completeness[k].knownCount?`≥ ${fmt(t.known[k],dec)}`:'—'):fmt(t[k],dec);
  const emptyCard=(title,text,action,label)=>`<div class="empty-state"><span class="icon-tile">${icon('meal')}</span><h3>${title}</h3><p>${text}</p>${action?btn(label,action,'secondary'):''}</div>`;

  function trackingDateText() {
    const d = fullState?.trackingStartDate || C.TRACKING_START;
    return new Intl.DateTimeFormat('de-AT', {timeZone:'Europe/Vienna', day:'numeric', month:'long', year:'numeric'}).format(new Date(d+'T12:00:00Z'));
  }
  function setWorkspace(value) {
    if (mode!=='personal' || busy || modal || dirty) return;
    if (!['test','tracking'].includes(value)) return;
    sessionVersion++; workspace=value; workspaceDay=C.localDate();
    S=C.workspaceState(fullState,workspace);
    selectedDate=workspace==='tracking'&&workspaceDay<fullState.trackingStartDate?fullState.trackingStartDate:workspaceDay;
    render();
  }
  function checkTrackingDate() {
    if (mode==='personal' && page!=='profile' && !modal && !busy && !dirty && workspaceDay!==C.localDate()) {
      setWorkspace(C.recommendedWorkspace(C.localDate(),fullState.trackingStartDate));
    }
  }
  function testCountText(summary) {
    return summary.entries+' Mahlzeiten, '+summary.photos+' Fotos, '+summary.templates+' Vorlagen und '+summary.weights+' Gewichtseinträge'+(summary.measurements?', '+summary.measurements+' weitere Messwerte':'');
  }
  function workspaceBanner() {
    if(mode!=='personal')return '<section class="practice-banner"><div><strong>Dein Start: 1. Jänner 2027.</strong><p>Vorher kannst du Fotos und Einträge in deinem eigenen Testbereich ausprobieren.</p></div>'+btn(hasVault()?'Testbereich öffnen':'Mit Testfotos starten','personal','primary small','','camera')+'</section>';
    const testing=workspace==='test',counts=C.testDataSummary(fullState),legacy=C.legacyTestSummary(fullState);
    let html='<section class="practice-banner '+(testing?'is-test':'is-tracking')+'" aria-label="Aktiver Datenbereich"><div><span class="badge '+(testing?'amber':'green')+'">'+(testing?'TESTMODUS':'TRACKING')+'</span><h2>'+(testing?'Ausprobieren bis '+trackingDateText():'Dein persönliches Tagebuch')+'</h2><p>'+(testing?'Testeinträge bleiben getrennt und lassen sich gesammelt löschen.':'Deine regulären Aufzeichnungen ab '+trackingDateText()+'.')+'</p></div><div class="practice-controls">'+btn(testing?'Zum Tracking':'Zum Testbereich','workspace','secondary small','data-workspace="'+(testing?'tracking':'test')+'"')+(counts.total?btn('Testdaten löschen','clear-tests','danger small','','trash'):'')+'</div></section>';
    if(legacy.total)html+='<div class="notice warning"><strong>Frühere Einträge vor dem Trackingstart</strong><p>'+testCountText(legacy)+'. Sie bleiben erhalten und sind aus dem regulären Tracking ausgeschlossen.</p>'+btn('Frühere Einträge prüfen','move-legacy','secondary small')+'</div>';
    return html;
  }
  function testSettingsCard() {
    if (mode!=='personal') return '<section class="card"><h2 class="card-title">Testphase & Trackingstart</h2><p class="small-text">Dein Tracking beginnt am '+trackingDateText()+'. Eigene Testfotos werden in einem getrennten, verschlüsselten Bereich gespeichert.</p>'+btn('Mit Testfotos starten','personal','primary small')+'</section>';
    const count=C.testDataSummary(fullState);
    return '<section class="card"><h2 class="card-title">Testphase & Trackingstart</h2><p class="small-text">Start: <strong>'+trackingDateText()+'</strong></p><p class="small-text">Gespeichert im Testbereich: '+testCountText(count)+'.</p><p class="fineprint">Profil, Ziele und Sicherheitseinstellungen gelten für beide Bereiche. Beim Löschen der Testdaten bleiben sie sowie deine regulären Einträge erhalten.</p><div class="button-row">'+btn('Testdaten löschen','clear-tests','danger small',count.total?'':'disabled','trash')+btn(workspace==='test'?'Zum Tracking':'Zum Testbereich','workspace','secondary small','data-workspace="'+(workspace==='test'?'tracking':'test')+'"')+'</div></section>';
  }
  function workspaceDialogNote() {
    if (mode!=='personal' || !['editor','photo','weight','capture-label','capture-text','barcode'].includes(modal?.kind)) return '';
    return '<div class="notice '+(workspace==='test'?'warning':'info')+'"><strong>'+ (workspace==='test'?'Testeintrag':'Reguläres Tracking')+'</strong><p>'+(workspace==='test'?'Wird getrennt von deinem Tracking gespeichert und kann mit allen Testdaten gelöscht werden.':'Wird deinem Tracking ab '+trackingDateText()+' zugeordnet.')+'</p></div>';
  }
  function testDeleteBody() {
    const count=C.testDataSummary(fullState);
    return '<p class="dialog-content-note">Aus dem Testbereich auf diesem Gerät werden <strong>'+testCountText(count)+'</strong> sowie die zugehörigen Notizen, Auswertungen und früheren Korrekturstände entfernt.</p><div class="notice warning"><strong>Diese Löschung kann nicht rückgängig gemacht werden.</strong><p>Deine regulären Einträge, dein Profil, Ziele und Passwort bleiben erhalten.</p></div><p class="fineprint">Kopien in der Fotos-App, bereits exportierte Sicherungsdateien und im Chat hochgeladene Fotos werden dadurch nicht gelöscht. Diese Kopien verwaltest du dort separat.</p>';
  }
  function legacyMoveBody() {
    const count=C.legacyTestSummary(fullState);
    return '<p class="dialog-content-note">Vor dem '+trackingDateText()+' gespeichert: <strong>'+testCountText(count)+'</strong>.</p><p class="small-text">Wenn das deine bisherigen Tests sind, kannst du diese Einträge mit ihren Fotos, Vorlagen und Korrekturständen in den Testbereich verschieben. Danach lassen sie sich dort gemeinsam löschen.</p><div class="notice info">Einträge ab dem Trackingstart bleiben im regulären Tagebuch. Hier wird noch nichts gelöscht.</div>';
  }

  function deviceHelp(){
    const installed=window.matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
    return `<details class="device-help"><summary>${installed?'FiTTool auf diesem Gerät':'FiTTool auf dem iPhone installieren'}<span class="pwa-status" role="status">${esc(window.FitPWAStatus||'Offline-Verfügbarkeit wird geprüft …')}</span></summary><ol><li>Diese Adresse auf dem iPhone in Safari öffnen.</li><li>Teilen → Zum Home-Bildschirm → Hinzufügen. Falls angezeigt: „Als Web-App öffnen“ aktivieren.</li><li>FiTTool anschließend über das neue Symbol öffnen und dort das eigene Tagebuch starten oder eine Sicherung wiederherstellen.</li></ol><p>Safari, die Home-Bildschirm-App und dein PC können getrennte Tagebücher haben. Es gibt keine automatische Synchronisierung. Unter Profil kannst du verschlüsselte Sicherungen erstellen und wiederherstellen.</p><p>Nach dem ersten vollständigen Laden funktionieren Erfassung und Auswertungen offline. Für die Fotoauswertung im Chat brauchst du Internet. Deine Tagebucheinträge werden nicht an den Website-Host übertragen.</p></details>`;
  }
  function render(){
    if(mode==='locked'){renderAuth();return;}
    const title=page==='today'?'Dein Tag im Blick':page==='week'?'Deine Woche im Blick':page==='history'?'Deine Entwicklung':'Dein FiTTool';
    const nav=`${[['today','home','Heute'],['week','calendar','Woche'],['history','chart','Verlauf'],['profile','user','Profil']].map(([p,i,l])=>`<button class="nav-btn ${page===p?'active':''}" data-action="nav" data-page="${p}" ${page===p?'aria-current="page"':''}>${icon(i)}<span>${l}</span></button>`).join('')}`;
    $('#app').innerHTML=`<div class="app-shell"><aside class="sidebar"><div class="brand"><div class="brand-symbol">${icon('leaf')}</div><div class="brand-name">FiTTool<small>DEIN TAG. DEIN RHYTHMUS.</small></div></div><nav class="nav-links" aria-label="Hauptnavigation">${nav}</nav><div class="side-foot"><div class="coming-soon-icon">${icon('shield')}<strong>Für dich gemacht.</strong></div><p class="mini">Dein Ernährungstagebuch.<br>Auf deinem Gerät.</p><span class="badge muted">Version 0.9 · Jänner 2027</span></div></aside><div class="workspace"><header class="topbar"><div class="topbar-title"><span class="eyebrow">DEIN PERSÖNLICHER ÜBERBLICK</span><strong>FiTTool</strong></div><div class="topbar-actions"><span class="secure-label">${icon('lock')}${mode==='personal'?'Lokal verschlüsselt':'Beispielansicht'}</span>${mode==='personal'?btn('Sperren','lock','ghost small','','lock'):btn(hasVault()?'Tagebuch öffnen':'Eigenes Tagebuch starten','personal','primary small','','lock')}</div></header><main id="page" class="page-content"><div id="chat-status" aria-live="polite">${chatNotice()}</div><div class="demo-banner" ${mode!=='example'?'hidden':''}><div><strong>Du probierst gerade Beispieldaten aus.</strong><span> Alle Werte sind fiktiv und von deinem persönlichen Tagebuch getrennt.</span></div>${btn('Mit eigenen Daten starten','personal','ghost small')}</div>${workspaceBanner()}<div class="page-header"><div><h1>${title}</h1><p class="page-subtitle">${page==='today'?dateLabel(selectedDate,true):page==='week'?'Sieben Tage. Ein klarer Überblick.':page==='history'?'Muster erkennen. Deinen Fortschritt verstehen.':'Deine Angaben, deine Vorlagen und deine Sicherung.'}</p></div>${page==='today'?dateControls():''}</div>${page==='today'?todayPage():page==='week'?weekPage():page==='history'?historyPage():profilePage()}${deviceHelp()}<footer class="footer-note">FiTTool · ${mode==='personal'?'Deine Daten werden in diesem Browser verschlüsselt gespeichert.':'Beispieldemo ohne persönliche Angaben.'} Keine automatische Übertragung.</footer></main></div></div>`;
    armAutoLock();
  }
  function earliestDate(){return mode==='personal'&&workspace==='tracking'?fullState.trackingStartDate:'1900-01-01';}
  function displayDate(day){return day<earliestDate()?earliestDate():day;}
  function dateControls(){return `<div class="date-switcher">${btn('<span class="sr-only">Voriger Tag</span>','prev-day','icon ghost','','left')}<label class="sr-only" for="selected-date">Tag auswählen</label><input type="date" id="selected-date" value="${selectedDate}" min="${earliestDate()}" max="2200-12-31">${btn('<span class="sr-only">Nächster Tag</span>','next-day','icon ghost','','right')}${selectedDate!==C.localDate()?btn('Heute','today-date','ghost small'):''}</div>`;}
  /* __DASHBOARD__ */
  function weightCard(){
    const weights=S.weights.slice().sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time));const latest=weights.at(-1);
    return `<section class="card"><div class="card-header"><div class="energy-head"><span class="metric-icon">${icon('weight')}</span><h2 class="card-title">Dein Gewicht</h2></div>${btn('<span class="sr-only">Gewicht eintragen</span>','weight','icon ghost','','plus')}</div>${latest?`<div class="weight-card-top"><div><span class="weight-number">${fmt(latest.kg,1)} <small>kg</small></span><p class="hint">${dateLabel(latest.date)} · ${mode==='example'?'Beispielwert':'Eigene Messung'}</p></div></div>${weightChart(weights.slice(-14),true)}${S.profile.weightGoalKg?`<p class="hint">Dein eingestelltes Ziel: ${fmt(S.profile.weightGoalKg,1)} kg</p>`:''}${btn('Verlauf ansehen','nav','ghost small','data-page="history"')}`:`<div class="empty-state"><p>Noch kein Gewicht eingetragen.</p>${btn('Gewicht eintragen','weight','secondary small')}</div>`}</section>`;
  }
  function daysInRange(){return Array.from({length:range},(_,i)=>C.shiftDate(selectedDate,-range+1+i)).filter(d=>d>=earliestDate()&&d<=C.localDate());}
  function dayNutrition(d){const v=C.daySummary(S,d);return {entries:v.entries,totals:v.totals,complete:v.confirmed};}
  function historyPage(){
    const dates=daysInRange();if(!dates.length)return '<section class="card"><h2>Noch keine auswertbaren Tage</h2><p class="small-text">Wähle einen bereits begonnenen Tag ab deinem Trackingstart.</p>'+dateControls()+'</section>';const summary=dates.map(d=>({date:d,...dayNutrition(d)}));
    const full=summary.filter(d=>d.complete&&d.entries.length&&d.totals.kcal!==null),documented=summary.filter(d=>d.entries.length);
    const average=full.length?full.reduce((n,d)=>n+d.totals.kcal,0)/full.length:null;
    const weights=S.weights.filter(w=>w.date>=dates[0]&&w.date<=selectedDate).sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time));
    return `<div class="filter-row"><div class="segmented" aria-label="Zeitraum">${[7,30,90].map(r=>`<button data-action="range" data-range="${r}" class="${range===r?'active':''}" aria-pressed="${range===r}">${r} Tage</button>`).join('')}</div>${dateControls()}</div><div class="history-metrics"><div class="card"><div class="label">Ø vollständige Tage</div><div class="value">${fmt(average)} <small>kcal</small></div><div class="hint">${full.length} Tage mit vollständigen Kalorienangaben</div></div><div class="card"><div class="label">Dokumentierte Tage</div><div class="value">${documented.length} <small>/ ${dates.length}</small></div><div class="hint">Davon ${summary.filter(d=>d.complete&&d.entries.length).length} als vollständig bestätigt</div></div><div class="card"><div class="label">Gewicht im Zeitraum</div><div class="value">${weights.length?fmt(weights.at(-1).kg,1):'—'} <small>kg</small></div><div class="hint">${weights.length} ${weights.length===1?'Messung':'Messungen'} · letzter erfasster Wert</div></div></div><div class="page-grid"><div class="main-column"><section class="card chart-card"><div class="card-header"><div><h2 class="card-title">Erfasste Kalorien</h2><p class="card-subtitle">${dateLabel(dates[0])} bis ${dateLabel(selectedDate)}</p></div></div>${calorieChart(summary)}<div class="trend-legend"><span><i class="legend-swatch" style="background:#4767d8"></i>Vollständiger Tag</span><span><i class="legend-swatch" style="background:#a4b8ef"></i>Teilweise erfasst</span><span>Leerstelle = keine Daten</span></div><p class="fineprint">Bei fehlenden Kalorienwerten zeigt der Balken nur bekannte Anteile. Durchschnittswerte berücksichtigen ausschließlich bestätigte Tage mit vollständigen Kalorienangaben.</p></section><section class="card chart-card"><div class="card-header"><h2 class="card-title">Gewicht & Verlauf</h2>${btn('Eintragen','weight','ghost small','','plus')}</div>${weights.length?weightChart(weights,false):'<div class="chart-empty">Noch keine Gewichtsmessungen in diesem Zeitraum.</div>'}<p class="fineprint">Punkte sind erfasste Messwerte. Die gestrichelte Linie zeigt ein 7-Tage-Mittel, sobald mindestens drei Mess-Tage vorliegen. Datenlücken bleiben sichtbar. Einzelne Schwankungen sind keine Messung der Körperfettänderung.</p></section><section class="card"><h2 class="card-title">Deine Tage</h2><div class="table-wrap"><table class="nutrition-table"><thead><tr><th>Datum</th><th>kcal</th><th>Eiweiß</th><th>Status</th></tr></thead><tbody>${summary.slice().reverse().map(d=>`<tr><td><button class="day-link" data-action="open-day" data-date="${d.date}">${dateLabel(d.date)}</button></td><td>${d.entries.length?displayTotal(d.totals,'kcal'):'—'}</td><td>${d.entries.length?displayTotal(d.totals,'protein')+' g':'—'}</td><td><span class="badge ${d.complete&&d.entries.length?'green':'muted'}">${!d.entries.length?'Keine Einträge':d.complete?'Vollständig':'Teilweise'}</span></td></tr>`).join('')}</tbody></table></div></section></div><aside class="side-column"><section class="card"><h2 class="card-title">Nährwerte im Zeitraum</h2><p class="hint">Mittelwerte aus ${summary.filter(d=>d.complete&&d.entries.length).length} bestätigten Tagen; je Nährwert nur vollständig bekannte Werte.</p>${['protein','fat','carbs','fiber','sugar','salt'].map(k=>{const ds=summary.filter(d=>d.complete&&d.entries.length&&d.totals[k]!==null);const av=ds.length?ds.reduce((a,d)=>a+d.totals[k],0)/ds.length:null;return `<div class="stat-row"><span>${nutrientNames[k]}</span><strong>${fmt(av,1)} g</strong><small>${ds.length} berücksichtigte Tage</small></div>`;}).join('')}</section><section class="card"><h2 class="card-title">Ein ehrlicher Überblick</h2><p class="small-text">Nicht eingetragene Mahlzeiten und Tage werden nicht als null gerechnet. Teilweise erfasste Tage zeigen nur, was bisher dokumentiert wurde.</p><p class="small-text">Die Auswertung wird mit regelmäßigen Einträgen aussagekräftiger.</p></section></aside></div>`;
  }
  function calorieChart(data){
    if(!data.some(d=>d.entries.length))return '<div class="chart-empty">Noch keine Mahlzeiten in diesem Zeitraum erfasst.</div>';
    const W=window.innerWidth<760?Math.max(230,window.innerWidth-80):640,H=230,left=42,top=15,bottom=35,width=W-left-12,height=H-top-bottom;
    const max=Math.max(500,...data.map(d=>d.totals.known.kcal||0),...data.map(d=>dayGoal(d.date)||0))*1.13,step=width/data.length,bw=Math.max(2,step*.57);
    let svg=`<svg class="chart-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Kalorien je Tag; Tabelle darunter enthält die Werte"><title>Erfasste Kalorien im Zeitraum</title>`;
    for(let i=0;i<4;i++){const y=top+height-i*height/3;svg+=`<line x1="${left}" x2="${W-12}" y1="${y}" y2="${y}" stroke="#e7edf5"/><text x="${left-9}" y="${y+4}" text-anchor="end">${fmt(max*i/3)}</text>`;}
    data.forEach((d,i)=>{const x=left+i*step+(step-bw)/2,v=d.totals.known.kcal||0,h=v/max*height;if(d.entries.length)svg+=`<rect x="${x}" y="${top+height-h}" width="${bw}" height="${Math.max(1,h)}" rx="${Math.min(4,bw/3)}" fill="${d.complete?'#4767d8':'#a4b8ef'}"><title>${dateLabel(d.date)}: ${displayTotal(d.totals,'kcal')} kcal, ${d.complete?'vollständig':'teilweise'}</title></rect>`;if(i===0||i===data.length-1||(data.length<=7))svg+=`<text x="${x+bw/2}" y="${H-10}" text-anchor="middle">${Number(d.date.slice(8))}.${Number(d.date.slice(5,7))}.</text>`;});
    data.forEach((d,i)=>{const goal=dayGoal(d.date);if(goal){const y=top+height-(goal/max*height);svg+=`<line x1="${left+i*step}" x2="${left+(i+1)*step}" y1="${y}" y2="${y}" stroke="#718b7f" stroke-dasharray="4 5"><title>${dateLabel(d.date)} · Ziel ${fmt(goal)} kcal</title></line>`;}});
    return svg+'</svg>';
  }
  function weightChart(ws,small){
    if(!ws.length)return '';
    const W=small?300:(window.innerWidth<760?Math.max(230,window.innerWidth-80):640),H=small?110:230,left=small?16:48,right=small?16:20,top=20,bottom=small?12:35;
    const sorted=ws.slice().sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time)),lastByDate=new Map();sorted.forEach(w=>lastByDate.set(w.date,w));const pts=[...lastByDate.values()];
    const start=new Date(pts[0].date+'T12:00:00Z').getTime(),end=new Date(pts.at(-1).date+'T12:00:00Z').getTime(),span=Math.max(86400000,end-start),min=Math.min(...pts.map(w=>w.kg))-.35,max=Math.max(...pts.map(w=>w.kg))+.35;
    const x=w=>pts.length===1?W/2:left+(new Date(w.date+'T12:00:00Z')-start)/span*(W-left-right),y=k=>top+(max-k)/(max-min)*(H-top-bottom);
    let svg=`<svg class="${small?'mini-sparkline':'chart-svg'}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${pts.length} Tage mit Gewichtsmessungen"><title>Gewichtsmessungen</title>`;
    if(!small){for(let i=0;i<3;i++){const k=min+(max-min)*i/2;svg+=`<line x1="${left}" x2="${W-right}" y1="${y(k)}" y2="${y(k)}" stroke="#e7edf5"/><text x="${left-9}" y="${y(k)+4}" text-anchor="end">${fmt(k,1)}</text>`;}}
    pts.forEach((w,i)=>{if(i>0&&C.shiftDate(pts[i-1].date,1)===w.date)svg+=`<line x1="${x(pts[i-1])}" x2="${x(w)}" y1="${y(pts[i-1].kg)}" y2="${y(w.kg)}" stroke="#6680da" stroke-width="2"/>`;svg+=`<circle cx="${x(w)}" cy="${y(w.kg)}" r="${small?3.5:4.5}" fill="#526bd0"><title>${dateLabel(w.date)}: ${fmt(w.kg,1)} kg</title></circle>`;});
    if(!small){let previous=null;pts.forEach(w=>{const group=pts.filter(p=>p.date<=w.date&&p.date>=C.shiftDate(w.date,-6));if(group.length<3){previous=null;return;}const k=group.reduce((a,p)=>a+p.kg,0)/group.length,p={w,k};if(previous&&C.shiftDate(previous.w.date,1)===w.date)svg+=`<line x1="${x(previous.w)}" x2="${x(w)}" y1="${y(previous.k)}" y2="${y(k)}" stroke="#28a28d" stroke-width="2" stroke-dasharray="4 4"/>`;svg+=`<circle cx="${x(w)}" cy="${y(k)}" r="2.5" fill="#28a28d"><title>7-Tage-Mittel aus ${group.length} Mess-Tagen: ${fmt(k,2)} kg</title></circle>`;previous=p;});svg+=`<text x="${left}" y="${H-9}">${dateLabel(pts[0].date)}</text><text x="${W-right}" y="${H-9}" text-anchor="end">${dateLabel(pts.at(-1).date)}</text>`;}
    return svg+'</svg>';
  }
  function profilePage(){
    const p={...S.profile,kcalGoal:C.goalForDate(S,C.localDate())},latest=S.weights.slice().sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time)).at(-1);
    return `<div class="profile-grid"><section class="card"><div class="profile-summary"><span class="profile-avatar">${icon('user')}</span><div><h2 class="card-title">${mode==='example'?'Dein Beispielprofil':p.name?esc(p.name):'Dein persönliches Profil'}</h2><p class="tagline">Alle Angaben sind freiwillig. Das Tagebuch funktioniert auch ohne sie.</p></div></div><form data-form="profile" class="margintop"><div class="form-grid two">${field('Dein Name (optional)','profile-name',p.name,'text','maxlength="100" autocomplete="given-name"')}${field('Körpergröße (cm)','profile-height',p.heightCm,'number','min="50" max="260" step="0.1" inputmode="decimal"')}${field('Geburtsjahr (optional)','profile-year',p.birthYear,'number','min="1900" max="'+new Date().getFullYear()+'" inputmode="numeric"')}${field('Zielgewicht (kg)','profile-weight-goal',p.weightGoalKg,'number','min="20" max="500" step="0.1" inputmode="decimal"')}<div class="field span-all"><label>Letztes Gewicht</label><div class="button-row"><strong>${latest?fmt(latest.kg,1)+' kg · '+dateLabel(latest.date):'Noch kein Gewicht eingetragen'}</strong>${btn('Gewicht erfassen','weight','ghost small','','plus')}</div></div></div><div class="divider"></div><h3 class="subheading">Deine Ziele</h3><p class="hint">Du legst diese Werte selbst fest. Es wird kein Energiebedarf berechnet und kein Verbrauch automatisch dazugerechnet.</p><div class="form-grid two">${field('Kalorienziel pro Tag (kcal)','profile-kcal',p.kcalGoal,'number','min="1" max="15000" step="1" inputmode="numeric"')}${field('Kalorienziel gültig ab','profile-goal-from',C.localDate(),'date','required min="1900-01-01" max="2200-12-31"')}<div class="field"><label for="profile-focus">Dein Fokus auf der Startseite</label><select class="select" id="profile-focus"><option value="nutrition" ${p.focus!=='weight'?'selected':''}>Ernährung</option><option value="weight" ${p.focus==='weight'?'selected':''}>Gewicht zuerst anzeigen</option></select></div></div><details><summary>Optionale Nährstoffziele</summary><div class="form-grid three margintop">${nutrition.map(k=>field(nutrientNames[k]+' (g)','profile-'+k,p[k+'Goal'],'number','min="0" max="'+(k==='carbs'?2000:1000)+'" step="1" inputmode="numeric"')).join('')}</div></details><div class="divider"></div><h3 class="subheading">Fotos & Geräteschutz</h3><label class="checkbox-row"><input type="checkbox" id="store-photos" ${S.preferences.storePhotos?'checked':''}><span>Neue Fotos verkleinert im Tagebuch speichern und in Sicherungen einschließen. Bereits gespeicherte Fotos bleiben erhalten.</span></label><div class="field margintop"><label for="auto-lock">Automatisch sperren nach</label><select class="select" id="auto-lock">${[5,10,15,30,60].map(n=>`<option value="${n}" ${S.preferences.autoLockMinutes===n?'selected':''}>${n} Minuten ohne Bedienung</option>`).join('')}</select><small>Ungespeicherte Eingaben werden beim Sperren verworfen.</small></div><button type="submit" class="btn primary" data-save-action>${icon('check')}Einstellungen speichern</button></form></section><div class="setting-stack">${testSettingsCard()}<section class="card"><div class="card-header"><h2 class="card-title">Deine Daten bleiben bei dir</h2><span class="metric-icon">${icon('shield')}</span></div><div class="storage-info"><p>${mode==='personal'?'Dein Tagebuch wird mit deinem Passwort verschlüsselt in diesem Browser gespeichert.':'Die Beispielansicht bleibt getrennt. Für eigene Einträge legst du ein verschlüsseltes Tagebuch an.'}</p><p>Persönliche Daten werden nicht automatisch übertragen. Bei einer bewussten Barcode-Produktsuche wird nur die Nummer an Open Food Facts übermittelt; nicht deine Mahlzeiten oder Mengen. Für eine Essensfotoauswertung lädst du ein ausgewähltes Foto selbst in ChatGPT hoch.</p></div><span class="badge ${mode==='personal'?'green':'muted'}">${mode==='personal'?'Lokale Verschlüsselung aktiv':'Beispieldaten · nur in dieser Sitzung'}</span><details class="storage-details"><summary>Was bedeutet „lokal“?</summary><div class="storage-info"><p>Die verschlüsselten Daten liegen im Speicher dieses Browsers auf diesem Gerät. Sie sind an diese Datei bzw. Adresse und das Browserprofil gebunden. Ein anderer Browser oder Gerätewechsel übernimmt sie nicht automatisch.</p><p>Browserdaten löschen, Privatmodus, ein Geräteverlust oder ein geänderter Dateipfad können den Zugriff unterbrechen. Sichere deshalb regelmäßig eine verschlüsselte Datei. Ohne Passwort gibt es keine Wiederherstellung.</p><p>Solange das Tagebuch entsperrt ist, sind deine Angaben auf dem Bildschirm sichtbar. Die automatische Sperre schützt nach einer Pause. Geräteschutz und Bildschirmsperre bleiben sinnvoll.</p></div></details></section><section class="card"><div class="card-header"><h2 class="card-title">Sichern & wiederherstellen</h2>${icon('download')}</div><p class="small-text">Eine vollständige, verschlüsselte Datei mit regulärem Tagebuch und getrenntem Testbereich, einschließlich aller Fotos, Vorlagen, Korrekturen, Ziele, Quellen und Gewichte.</p><div class="button-row">${btn('Sicherung erstellen','backup','primary small',mode!=='personal'?'disabled':'','download')}${btn('Wiederherstellen','restore','secondary small',mode!=='personal'?'disabled':'','upload')}</div><p class="fineprint">${mode==='personal'?'Beim Wiederherstellen siehst du vorab den Umfang und bestätigst das Ersetzen. Bewahre Sicherungen auch außerhalb dieses Geräts auf.':'Diese Funktionen werden im persönlichen Tagebuch aktiv. Die mitgelieferten Beispiele werden nicht in deine Sicherung übernommen.'}</p><div class="divider"></div><h3 class="subheading">Dein iPhone als Haupttagebuch</h3><p class="small-text">Auf deinem iPhone erfasst du deine Mahlzeiten und führst deine Dokumentation. Am Windows-Laptop kannst du denselben Stand ansehen und bearbeiten, sobald du ihn mit einer verschlüsselten Sicherung übertragen hast.</p><details class="storage-details"><summary>So überträgst du deine Daten zwischen iPhone und Windows</summary><ol class="details-list"><li><strong>Vom iPhone zum Laptop:</strong> Speichere deine letzten Eingaben und verwende oben „Sicherung erstellen“. Speichere die verschlüsselte .fitbackup-Datei und übertrage sie auf deinen Windows-Laptop.</li><li><strong>Am Laptop öffnen:</strong> Öffne FiTTool. Lege bei der ersten Nutzung dort ein leeres persönliches Tagebuch an. Wähle anschließend „Wiederherstellen“, öffne die übertragene Datei und gib das Sicherungspasswort ein. Danach kannst du diesen Stand ansehen und bearbeiten.</li><li><strong>Änderungen zurück aufs iPhone:</strong> Hast du am Laptop etwas geändert, erstelle dort eine neue Sicherung. Übertrage sie aufs iPhone und verwende dort „Wiederherstellen“. Führe erst anschließend dein Haupttagebuch auf dem iPhone weiter.</li></ol><p class="small-text"><strong>Vor jedem Ersetzen:</strong> Erstelle auf dem Zielgerät zuerst eine Sicherung des bisherigen Standes. „Wiederherstellen“ ersetzt das ganze dortige Tagebuch.</p><p class="small-text"><strong>Immer nur auf einem Gerät ändern:</strong> Während du am Laptop arbeitest, erfasse am iPhone keine neuen Einträge. FiTTool synchronisiert die Geräte nicht automatisch und führt unterschiedliche Änderungen nicht zusammen. Wenn du am Laptop nur nachsiehst, ist keine Rückübertragung erforderlich.</p></details></section><section class="card"><div class="card-header"><h2 class="card-title">Deine Vorlagen</h2><span class="badge muted">${S.templates.length}</span></div>${S.templates.length?`<div>${S.templates.map(t=>`<div class="list-row"><div><strong>${esc(t.title)}</strong><small>${fmt(C.entryTotals(t).kcal)} kcal · ${esc(t.category)}</small></div><div class="button-row">${btn('Übernehmen','use-template','ghost small',`data-id="${t.id}"`)}${btn('<span class="sr-only">Vorlage '+esc(t.title)+' löschen</span>','delete-template','ghost icon',`data-id="${t.id}"`,'trash')}</div></div>`).join('')}</div>`:'<p class="small-text">Speichere eine Mahlzeit beim Erfassen als Vorlage. Änderungen an einzelnen Einträgen verändern diese Vorlage nicht.</p>'}</section><section class="card"><div class="coming-soon-icon">${icon('watch')}<h2 class="card-title">Withings · nach der Demo</h2></div><p class="small-text">Deine ScanWatch Nova 42 mm bleibt mit der Withings-App gekoppelt. Eine Verbindung zu FiTTool ist noch nicht eingerichtet.</p><p class="small-text">Später prüfen wir alle verfügbaren Datenarten und dein Konto. Danach wählst du ab, was du nicht übernehmen möchtest.</p><span class="badge muted">Keine Kontofreigabe angefordert</span></section><section class="card"><h2 class="card-title">Datenbasis & Grenzen</h2><p class="small-text">20 Lebensmittel aus USDA FoodData Central, SR Legacy. Fester Offlinebestand, alle Werte pro 100 g und mit Quelle am Eintrag.</p><p class="fineprint">Verfügbare Kohlenhydrate = Gesamtkohlenhydrate minus Ballaststoffe. Salzäquivalent = Natrium × 2,5. Portionsvorschläge sind keine Messungen. Marken und Zubereitung können abweichen.</p>${btn('Quellen & Fotoablauf','about','ghost small','','info')}</section></div></div>`;
  }
  function renderAuth(){
    $('#app').innerHTML=`<main class="auth-screen"><section class="auth-card"><div class="auth-brand"><div class="brand-symbol">${icon('leaf')}</div><span class="brand-name">FiTTool</span></div><span class="badge blue">Dein persönliches Tagebuch</span><h1>Schön, dass du da bist.</h1><p class="unlock-lead">Entsperre deine lokal gespeicherten Einträge mit deinem Passwort.</p><div id="chat-status" aria-live="polite">${chatNotice()}</div><form data-form="unlock">${field('Dein Passwort','unlock-password','','password','required autocomplete="current-password" autofocus')}<div class="dialog-error" id="auth-error" role="alert"></div><button type="submit" class="btn primary" data-save-action>${icon('lock')}Tagebuch entsperren</button></form><p class="fineprint">Das Passwort wird nicht gespeichert und kann nicht zurückgesetzt werden. Eine Sicherungsdatei benötigt ihr eigenes Sicherungspasswort.</p><div class="auth-option">${btn('Beispielansicht öffnen','example','ghost small')}</div></section></main>`;
  }
  function renderModal(){
    if(!modal){$('#modal-root').innerHTML='';return;}
    $('#app').inert=true;
    const kind=modal.kind;let title='',body='',footer='',wide=false;
    const capture=captureModalSpec(kind);
    if(kind==='barcode'){title='Barcode · Produkt + Menge';body=barcodeBody();footer=btn('Zurück','close-modal','secondary');wide=true;}else if(capture){title=capture.title;body=capture.body;footer=capture.foot||'';wide=!!capture.wide;}else if(kind==='setup'||kind==='unlock'){
      const create=kind==='setup';title=create?'Dein Testbereich & Tagebuch':'Tagebuch entsperren';
      body=`<p class="dialog-content-note">${create?'Du startest mit einem leeren Testbereich und einem getrennten Tagebuch für dein Tracking ab 1. Jänner 2027. Dein Passwort schützt beide Bereiche. Vor dem Startdatum öffnet sich der Testbereich automatisch.':'Deine verschlüsselten Einträge sind in diesem Browser gespeichert.'}</p><form data-form="${create?'setup':'unlock'}" id="auth-modal-form">${field('Passwort (mindestens 10 Zeichen)',create?'new-password':'unlock-password','','password',`required minlength="10" autocomplete="${create?'new-password':'current-password'}"`)}${create?field('Passwort wiederholen','confirm-password','','password','required minlength="10" autocomplete="new-password"'):''}<div class="notice info"><p>Merke dir dein Passwort gut. Es gibt keine Passwort-Zurücksetzung. Eine verschlüsselte Sicherungsdatei schützt zusätzlich vor Geräteverlust.</p></div></form>`;
      footer=`<button type="submit" form="auth-modal-form" class="btn primary" data-save-action>${icon('lock')}${create?'Leeres Tagebuch anlegen':'Entsperren'}</button>`;
    }else if(kind==='chat-input'){
      title='Chat-Link einfügen';
      body='<p class="dialog-content-note">Falls dein iPhone nachfragt, erlaube das Einfügen. Du kannst den Link oder das FiTTool-Ergebnis auch direkt in das Feld einsetzen.</p>'+
        '<div class="field"><label for="chat-input">Link oder Ergebnis aus dem Chat</label><textarea id="chat-input" class="text-input" rows="4" autocapitalize="off" autocomplete="off" autocorrect="off" spellcheck="false" maxlength="300000" placeholder="Hier einfügen"></textarea></div>'+
        '<p class="fineprint">Die Angaben werden auf diesem Gerät geprüft. Gespeichert wird erst nach deiner Bestätigung.</p>';
      footer=btn('Zurück','close-modal','secondary')+btn('Mahlzeit prüfen','chat-confirm','primary','','check');
    }else if(kind==='choose-entry'){title=draft.category+' erfassen';body=captureActions(draft.category);footer=btn('Lebensmittel direkt auswählen','manual','ghost small',`data-category="${draft.category}"`);
    }else if(kind==='editor'){
      title=draft.history?.length||S.entries.some(e=>e.id===draft.id)?'Mahlzeit bearbeiten':'Mahlzeit prüfen & speichern';wide=true;body=editorBody();
      footer=`${S.entries.some(e=>e.id===draft.id)?btn('Löschen','delete-meal','danger small',`data-id="${draft.id}"`,'trash'):''}<span style="flex:1"></span>${btn('Zurück','close-modal','secondary')}<button type="submit" form="entry-form" class="btn primary" data-save-action ${!draft.items.length?'disabled':''}>${icon('check')}Mahlzeit speichern</button>`;
    }else if(kind==='food'){
      title='Lebensmittel hinzufügen';body=`<div class="field"><label for="food-search">Im Offlinekatalog suchen</label><input id="food-search" class="text-input" placeholder="Zum Beispiel Banane, Reis oder Joghurt" value="${esc(foodQuery)}" autocomplete="off" autofocus></div><p class="fineprint">20 überprüfte Lebensmittel · Nährwerte pro 100 g · Portionsmengen sind veränderbare Vorschläge.</p><div class="search-results" id="food-results">${foodResults()}</div><div class="divider"></div>${btn('Eigenes Lebensmittel eingeben','custom-item','secondary','','plus')}`;
      footer=btn('Zur Mahlzeit','back-editor','secondary');
    }else if(kind==='item'){
      title=itemEditIndex>=0?'Lebensmittel & Nährwerte ändern':'Lebensmittel hinzufügen';wide=false;body=itemForm();
      footer=`${btn('Zurück','back-editor','secondary')}<button type="submit" form="item-form" class="btn primary">${icon('check')}Übernehmen</button>`;
    }else if(kind==='repeat'){
      title='Wie zuletzt';const es=S.entries.slice().sort((a,b)=>(b.date+b.time).localeCompare(a.date+a.time)).slice(0,12);
      body=`<p class="dialog-content-note">Eine unabhängige Kopie deiner bestätigten Angaben. Du kannst die Portion vor dem Speichern anpassen.</p>${S.templates.length?`<h3 class="subheading">Deine Vorlagen</h3><div class="repeat-grid">${S.templates.map(t=>`<button class="repeat-option" data-action="use-template" data-id="${t.id}"><strong>${esc(t.title)}</strong><small>${fmt(C.entryTotals(t).kcal)} kcal · ${esc(t.category)}</small></button>`).join('')}</div>`:''}<h3 class="subheading">Zuletzt erfasst</h3>${es.length?`<div class="repeat-grid">${es.map(e=>`<button class="repeat-option" data-action="reuse" data-id="${e.id}"><strong>${esc(e.title)}</strong><small>${dateLabel(e.date)} · ${fmt(C.entryTotals(e).kcal)} kcal · ${fmt(e.portionFactor*100)} %</small></button>`).join('')}</div>`:'<p class="hint">Hier erscheinen deine früheren Mahlzeiten, sobald du etwas gespeichert hast.</p>'}`;
    }else if(kind==='photo'){
      title='Dein Foto, verständlich erfasst';wide=true;body=photoBody();footer=btn('Manuell erfassen','photo-manual','secondary','','edit');
      if(photoTemp)footer+=btn(mode==='personal'&&workspace==='test'?'Testfoto ohne Auswertung speichern':'Foto später auswerten','save-photo-pending','primary',S.preferences.storePhotos?'':'disabled');
    }else if(kind==='weight'){
      const w=modal.data.id?S.weights.find(x=>x.id===modal.data.id):null;
      title=w?'Gewicht korrigieren':'Gewicht eintragen';
      body=`<form data-form="weight" id="weight-form"><div class="form-grid two">${field('Gewicht (kg)','weight-kg',w?.kg??'','number','required min="20" max="500" step="0.1" inputmode="decimal" autofocus')}${field('Datum','weight-date',w?.date||selectedDate,'date','required min="1900-01-01" max="2200-12-31"')}${field('Uhrzeit','weight-time',w?.time||C.localTime(),'time','required')}<div class="field span-all"><label for="weight-notes">Notiz (optional)</label><input class="text-input" id="weight-notes" maxlength="4000" value="${esc(w?.notes||'')}"></div></div></form><h3 class="subheading">Letzte Messungen</h3><div class="weight-history">${S.weights.slice().sort((a,b)=>(b.date+b.time).localeCompare(a.date+a.time)).slice(0,12).map(x=>`<div class="list-row"><div><strong>${fmt(x.kg,1)} kg</strong><small>${dateLabel(x.date)} · ${x.time}</small></div><div>${btn('<span class="sr-only">Gewicht bearbeiten</span>','edit-weight','ghost icon',`data-id="${x.id}"`,'edit')}${btn('<span class="sr-only">Gewicht löschen</span>','delete-weight','ghost icon',`data-id="${x.id}"`,'trash')}</div></div>`).join('')||'<p class="hint">Noch keine Messungen vorhanden.</p>'}</div>`;
      footer=`<button type="submit" form="weight-form" class="btn primary" data-save-action>${icon('check')}Gewicht speichern</button>`;
    }else if(kind==='backup'){
      title='Verschlüsselte Sicherung erstellen';const backupState=fullState||S;body=`<p class="dialog-content-note">Enthalten sind ${backupState.entries.length} reguläre Mahlzeiten, ${backupState.templates.length} reguläre Vorlagen und ${backupState.weights.length} reguläre Gewichtseinträge sowie alle gespeicherten Fotos, Korrekturen, Quellen und Einstellungen. Zusätzlich enthalten: ${esc(testCountText(C.testDataSummary(backupState)))} aus dem getrennten Testbereich. Trackingstart: ${trackingDateText()}.</p><form data-form="backup" id="backup-form">${field('Passwort für diese Sicherungsdatei','backup-password','','password','required minlength="10" autocomplete="new-password"')}${field('Sicherungspasswort wiederholen','backup-confirm','','password','required minlength="10" autocomplete="new-password"')}<p class="fineprint">Mindestens 10 Zeichen. Du kannst dein Tagebuchpasswort oder ein anderes verwenden. Merke es dir: Ohne dieses Passwort kann die Datei nicht geöffnet werden.</p></form>`;footer='<button type="submit" form="backup-form" class="btn primary" data-save-action>'+icon('download')+'Sicherung vorbereiten</button>';
    }else if(kind==='backup-ready'){
      title='Sicherung ist bereit';body=`<div class="notice success">Deine Sicherung ist verschlüsselt und zum Speichern bereit.</div><p class="dialog-content-note">Tippe auf „Sicherung herunterladen“. Auf dem iPhone kannst du die Datei in „Dateien“ sichern. Bewahre die Datei zusammen mit dem gemerkten Sicherungspasswort auf.</p><p class="fineprint">${esc(modal.data.filename)} · Die Sicherung wird ausschließlich auf deinem Gerät erzeugt.</p>`;footer=btn('Sicherung herunterladen','download-backup','primary','','download');
      try{const file=new File([modal.data.result],modal.data.filename,{type:'application/json'});if(navigator.canShare?.({files:[file]}))footer+=btn('Teilen / in Dateien sichern','share-backup','secondary','','export');}catch(_){}
    }else if(kind==='restore'){
      title='Sicherung wiederherstellen';body=`<p class="dialog-content-note">Deine aktuellen Einträge bleiben zunächst erhalten. Nach dem Entschlüsseln siehst du den Inhalt im Überblick und entscheidest über das Ersetzen.</p><form data-form="restore" id="restore-form"><div class="field"><label for="backup-file">FiTTool-Sicherungsdatei (.fitbackup)</label><input type="file" id="backup-file" accept=".fitbackup,.json,application/json" required></div>${field('Passwort dieser Sicherungsdatei','restore-password','','password','required autocomplete="off"')}</form>`;footer='<button type="submit" form="restore-form" class="btn primary" data-save-action>'+icon('upload')+'Datei prüfen</button>';
    }else if(kind==='restore-preview'){
      title='Sicherung geprüft';const r=restoreState;
      const dates=r.entries.map(e=>e.date).sort();
      body=`<div class="notice success">Die Sicherung wurde erfolgreich entschlüsselt und geprüft.</div><p class="small-text">Enthaltene Testdaten: ${esc(testCountText(C.testDataSummary(r)))}. Beide Bereiche und der gespeicherte Trackingstart werden wiederhergestellt.</p><div class="backup-overview"><div><strong>${r.entries.length}</strong><span>Mahlzeiten</span></div><div><strong>${r.templates.length}</strong><span>Vorlagen</span></div><div><strong>${r.weights.length}</strong><span>Gewichtswerte</span></div></div><p class="small-text">${dates.length?`Mahlzeiten vom ${dateLabel(dates[0],true)} bis ${dateLabel(dates.at(-1),true)}.`:'Die Sicherung enthält keine Mahlzeiten.'}</p><div class="notice warning"><strong>Dein aktuelles Tagebuch wird ersetzt.</strong><p>Aktuell regulär: ${fullState.entries.length} Mahlzeiten, ${fullState.templates.length} Vorlagen und ${fullState.weights.length} Gewichtseinträge. Zusätzlich werden die aktuellen Testdaten ersetzt. Erstelle vorher eine Sicherung, wenn du diese aufbewahren möchtest.</p></div><p class="fineprint">Die Daten werden mit deinem aktuellen Tagebuchpasswort gespeichert. Es werden keine Einträge automatisch zusammengeführt.</p>`;footer=`${btn('Abbrechen','close-modal','secondary')}${btn('Tagebuch durch Sicherung ersetzen','confirm-restore','primary','data-save-action','','')}`;
    }else if(kind==='clear-tests'){
      title='Alle Testdaten löschen?';body=testDeleteBody();footer=btn('Abbrechen','close-modal','secondary')+btn('Testdaten endgültig löschen','confirm-clear-tests','danger','data-save-action');
    }else if(kind==='move-legacy'){
      title='Frühere Einträge als Tests einordnen?';body=legacyMoveBody();footer=btn('Abbrechen','close-modal','secondary')+btn('In den Testbereich verschieben','confirm-move-legacy','primary','data-save-action');
    }else if(kind==='delete-confirm'){
      title=modal.data.title||'Eintrag löschen?';body=`<p class="dialog-content-note">${esc(modal.data.message||'Dieser Eintrag wird aus deinem Tagebuch gelöscht. Die Summen werden entsprechend angepasst.')}</p>`;footer=`${btn('Abbrechen','cancel-delete','secondary')}${btn('Löschen','confirm-delete','danger','data-save-action','','')}`;
    }else if(kind==='discard'){
      title='Änderungen verwerfen?';body='<p class="dialog-content-note">Deine Änderungen an dieser Mahlzeit sind noch nicht gespeichert.</p>';footer=`${btn('Weiter bearbeiten','back-editor','secondary')}${btn('Verwerfen','discard-draft','danger')}`;
    }else if(kind==='about'){
      title='So arbeitet die Demo';wide=true;body=aboutBody();
    }else if(kind==='copy-prompt'){
      title='Text für die Fotoauswertung';body=`<p class="hint">Markiere und kopiere den Text. Füge ihn zusammen mit deinem Foto in den Chat ein.</p><textarea class="code-input" readonly id="manual-copy">${esc(analysisPrompt())}</textarea>`;footer=btn('Zur Fotoerfassung','return-photo','secondary');
    }
    $('#modal-root').innerHTML=`<div class="dialog-overlay" data-overlay="true"><section class="dialog ${wide?'wide':''}" role="dialog" aria-modal="true" aria-labelledby="dialog-title"><header class="dialog-header"><h2 id="dialog-title">${title}</h2>${btn('<span class="sr-only">Schließen</span>','close-modal','icon ghost dialog-close','','close')}</header><div class="dialog-body">${workspaceDialogNote()}${body}<div class="dialog-error" role="alert">${esc(modalError)}</div></div>${footer?`<footer class="dialog-footer">${footer}</footer>`:''}</section></div>`;
  }
  function editorBody(){
    return `${chatReviewSummary()}${duplicateNotice()}<form id="entry-form" data-form="entry">${draft.photo?`<div class="editor-photo"><img src="${draft.photo}" alt="Foto dieser Mahlzeit"><div><strong>Dein ausgewähltes Foto</strong><p class="file-size-note">Verkleinert gespeichert · Bildmetadaten entfernt</p>${draft.items.some(it=>it.nutrients.kcal===null)?btn('Foto jetzt auswerten','resume-photo','secondary small'):''}${btn('Foto entfernen','remove-photo','ghost small')}</div></div>`:''}<div class="form-grid two"><div class="field span-all"><label for="entry-title">Bezeichnung</label><input class="text-input" id="entry-title" required maxlength="200" value="${esc(draft.title)}" placeholder="Zum Beispiel mein Frühstück"></div><div class="field"><label for="entry-category">Mahlzeit</label><select class="select" id="entry-category">${C.CATEGORIES.map(c=>`<option ${draft.category===c?'selected':''}>${c}</option>`).join('')}</select></div><div class="form-grid two">${field('Datum','entry-date',draft.date,'date','required min="1900-01-01" max="2200-12-31"')}${field('Essenszeit (optional)','entry-time',draft.time,'time')}</div></div><div class="section-header"><h3>Bestandteile</h3>${btn('Barcode','entry-barcode','ghost small','','barcode')}${btn('Hinzufügen','add-food','ghost small','','plus')}</div><div class="ingredient-list">${draft.items.length?draft.items.map((it,i)=>`<div class="ingredient-row"><div class="ingredient-description"><strong>${esc(it.name)}</strong><small>${entryUnit(it)?esc(entryUnit(it))+' · ':''}${it.nutrients.kcal!=null?fmt(it.nutrients.kcal)+' kcal':'Kalorien unbekannt'} · ${it.estimated?'geschätzt':'eigene Angabe'}</small><small>${esc(it.source.name||'Eigene Eingabe')}</small></div><div class="ingredient-buttons">${btn('<span class="sr-only">'+esc(it.name)+' bearbeiten</span>','edit-item','ghost icon',`data-index="${i}"`,'edit')}${btn('<span class="sr-only">'+esc(it.name)+' entfernen</span>','remove-item','ghost icon',`data-index="${i}"`,'trash')}</div></div>`).join(''):'<p class="hint">Füge Lebensmittel aus dem Katalog hinzu oder trage bekannte Nährwerte ein.</p>'}</div><div class="divider"></div><h3 class="subheading">Anteil der angegebenen Mengen</h3><p class="hint">Wenn die Mengen oben bereits deinem Verzehr entsprechen, lass 100 % eingestellt. Passe den Anteil nur für Reste oder Nachschlag an.</p><div class="portion-pills">${[[1,'Alles'],[.75,'Drei Viertel'],[.5,'Die Hälfte'],[1.5,'Mit Nachschlag']].map(([f,l])=>`<button type="button" class="btn secondary small" data-action="portion" data-factor="${f}" aria-pressed="${draft.portionFactor===f}">${l}</button>`).join('')}</div><div class="portion-input-row"><label class="small-text" for="entry-factor">Portion in %</label><input type="number" id="entry-factor" class="text-input" min="5" max="500" step="1" value="${fmtInput(draft.portionFactor*100)}" inputmode="decimal"><span class="fineprint">100 % = alle angegebenen Bestandteile</span></div><div id="editor-summary">${editorSummary()}</div><details class="editor-disclosure" ${draft.assumptions.length||draft.notes?'open':''}><summary>Notizen, Annahmen & Quellen</summary><div class="field"><label for="entry-notes">Deine Notiz (optional)</label><textarea class="text-input" id="entry-notes" maxlength="10000">${esc(draft.notes||'')}</textarea></div><div class="field"><label for="entry-assumptions">Annahmen – eine pro Zeile</label><textarea class="text-input" id="entry-assumptions" maxlength="20000">${esc(draft.assumptions.join('\n'))}</textarea></div>${draft.uncertainty?`<p class="source-warning small-text">${esc(draft.uncertainty)}</p>`:''}${draft.question?`<p class="small-text"><strong>Offene Rückfrage:</strong> ${esc(draft.question)}</p>`:''}<ul class="source-list">${draft.items.map(it=>`<li><strong>${esc(it.name)}</strong>: ${esc(it.source.name||'Eigene Eingabe')}${it.source.url?` · <a href="${esc(it.source.url)}" target="_blank" rel="noopener noreferrer">Quelle öffnen</a>`:''}<br>${esc(it.source.basis||'Werte für diese Portion')}${it.source.reference?' · '+esc(it.source.reference):''}${it.assumptions.length?'<br>'+it.assumptions.map(esc).join(' · '):''}</li>`).join('')}</ul>${draft.history?.length?`<p class="fineprint">${draft.history.length} frühere Versionen dieses Eintrags sind mit Zeitstempel in der Sicherung enthalten.</p>`:''}</details><div class="divider"></div><label class="checkbox-row"><input type="checkbox" id="save-template" ${draft._saveTemplate?'checked':''}><span>Als persönliche Vorlage speichern</span></label><div class="field margintop" id="template-name-wrap" ${draft._saveTemplate?'':'hidden'}><label for="template-name">Name der Vorlage</label><input id="template-name" class="text-input" maxlength="200" value="${esc(draft._templateName||draft.title)}"></div><p class="fineprint">${mode==='example'?'Du bearbeitest fiktive Beispieldaten. ':''}Schätzwerte bleiben als solche erkennbar. Unbekannte Nährwerte bleiben unbekannt.</p></form>`;
  }
  function fmtInput(n){return n==null?'':String(Math.round(n*1000000)/1000000);}
  function editorSummary(){
    const f=Number.isFinite(draft.portionFactor)&&draft.portionFactor>0?draft.portionFactor:1,t=C.itemsTotals(draft.items,f);
    return `<div class="editor-summary">${['kcal',...nutrition].map(k=>`<div><span>${nutrientNames[k]}</span><strong>${draft.items.length?displayTotal(t,k):'—'} <small>${k==='kcal'?'kcal':'g'}</small></strong></div>`).join('')}</div><p class="fineprint">${draft.items.length&&t.kcal===null?'Kalorienangaben sind noch unvollständig. „≥“ zeigt bekannte Anteile.':'Werte für die tatsächlich angegebene Verzehrmenge.'}</p>`;
  }
  function foodResults(){
    const list=FOODS.filter(f=>(f.name+' '+(f.preparation||'')).toLocaleLowerCase('de').includes(foodQuery.toLocaleLowerCase('de')));
    return list.length?list.map(f=>`<button class="food-option" data-action="select-food" data-food="${f.id}"><span class="food-label">${esc(f.name)}</span><span>${fmt(f.per100.kcal)} kcal / 100 g · Vorschlag: ${esc(f.portionLabel)} (${fmt(f.portionGrams)} g)</span></button>`).join(''):'<p class="hint">Nicht im kleinen Offlinekatalog gefunden. Du kannst das Lebensmittel selbst eingeben.</p>';
  }
  function itemForm(){
    const it=itemSeed;const food=it?.catalogId?FOODS.find(f=>f.id===it.catalogId):null;
    return `<form data-form="item" id="item-form">${field('Lebensmittel','item-name',it?.name||'','text','required maxlength="200"')}<div class="form-grid two">${field('Menge in Gramm (optional)','item-grams',it?.grams,'number','min="0" max="10000" step="0.1" inputmode="decimal"')}<div class="field"><label for="item-basis">Nährwerte gelten für</label><select class="select" id="item-basis"><option value="portion">Diese gesamte Portion</option><option value="100">Je 100 g (umrechnen)</option></select></div></div>${food?`<p class="notice info small-text">Bei einer Mengenänderung werden die Werte aus dem festen Katalogeintrag neu berechnet. Quelle: ${esc(food.source.name)}.</p>`:'<p class="hint">Trage die bekannten Werte ein. Leere Felder bleiben unbekannt, auch bei den Kalorien. Bei einer Mengenänderung werden vorhandene Portionswerte proportional mitgerechnet.</p>'}<div class="form-grid two">${C.NUTRIENTS.map(k=>field(nutrientNames[k]+(k==='kcal'?' (kcal)':' (g)'),'item-'+k,it?.nutrients?.[k],'number','min="0" max="'+(k==='kcal'?100000:10000)+'" step="any" inputmode="decimal"')).join('')}</div><label class="checkbox-row"><input type="checkbox" id="item-estimated" ${it?.estimated!==false?'checked':''}><span>Menge oder Nährwerte sind geschätzt</span></label><details class="item-source-fields"><summary>Quelle dokumentieren</summary>${field('Quellenname','item-source',it?.source?.name||'Eigene Eingabe','text','maxlength="500"')}${field('Quellenadresse (optional)','item-url',it?.source?.url||'','url','maxlength="2000"')}${field('Bezug / Produkt / Kennung','item-reference',it?.source?.reference||'','text','maxlength="1000"')}</details></form>`;
  }
  let photoPhase='empty', photoContext='', photoResultText='', itemBasis='portion', sessionVersion=0;
  function photoBody(){
    const hasPhoto=!!photoTemp;
    return `<div class="notice info"><strong>Foto → Auswertung → Prüfen</strong><p>Du übergibst das Foto bewusst an ChatGPT und übernimmst die Antwort hier zur Prüfung. Es wird keine kostenpflichtige API verwendet. Die Erkennung erfolgt im Chat.</p></div><div class="photo-instructions"><div><div class="photo-options"><label class="btn primary" for="meal-photo">${icon('camera')}Kamera öffnen<input id="meal-photo" class="sr-only" type="file" accept="image/jpeg,image/png,image/webp,image/heic,image/heif" capture="environment"></label><label class="btn secondary" for="meal-photo-library">${icon('upload')}Bild auswählen<input id="meal-photo-library" class="sr-only" type="file" accept="image/jpeg,image/png,image/webp,image/heic,image/heif"></label></div><p class="fineprint">JPEG, PNG, WebP oder unterstütztes HEIC · bis 20 MB</p>${hasPhoto?`<img class="photo-preview" src="${photoTemp}" alt="Dein ausgewähltes Mahlzeitenfoto"><div class="button-row margintop">${btn('Bild für den Chat herunterladen','download-photo','secondary small','','download')}${btn('Foto entfernen','clear-photo','ghost small')}</div>`:''}<p class="photo-phase" role="status">${photoPhase==='error'?'Ergebnis konnte nicht gelesen werden – erneut einfügen möglich.':photoPhase==='handoff'?'Auswertung erfolgt im Chat. Füge die Antwort anschließend unten ein.':hasPhoto?'Foto aufgenommen · noch nicht analysiert':'Noch kein Foto ausgewählt'}</p></div><div class="field"><label for="photo-context">Kurzer Hinweis zum Foto (optional)</label><input id="photo-context" class="text-input" maxlength="2000" placeholder="Zum Beispiel: Sauce übrig gelassen, Teller 26 cm" value="${esc(photoContext)}"><small>Eine 1-Euro-Münze oder die Tellergröße kann helfen. Beides ersetzt keine Messung.</small></div><div class="step-line"><span class="step-label">1</span><div><strong>Foto und vorbereiteten Text im Chat senden</strong><p class="small-text">Lade das ausgewählte Foto selbst in ChatGPT hoch. Der vorbereitete Text enthält das Ergebnisformat und die öffentlichen Katalogwerte, keine Tagebucheinträge.</p><div class="button-row">${btn('Auswertungstext kopieren','copy-analysis','primary small','','copy')}<a class="btn secondary small" href="https://chatgpt.com/" target="_blank" rel="noopener noreferrer">ChatGPT öffnen</a></div></div></div><div class="retention-note"><strong>Du entscheidest über das Senden.</strong> Foto, Hinweise und Antwort werden im Chat extern verarbeitet und können dort gespeichert bleiben. Die lokale Ablage im FiTTool löscht diese Chatkopien nicht. Es gelten die Upload- und Nutzungslimits deines vorhandenen ChatGPT-Zugangs. <a href="https://help.openai.com/en/articles/8983778-chat-and-file-retention-in-chatgpt" target="_blank" rel="noopener noreferrer">Hinweise zur Aufbewahrung</a></div><div class="step-line"><span class="step-label">2</span><div style="width:100%;min-width:0"><strong>Antwort übernehmen und prüfen</strong><p class="small-text">Kopiere den vollständigen JSON-Ergebnisblock aus dem Chat hier hinein. Erst nach deiner Prüfung wird eine Mahlzeit gespeichert.</p><label class="sr-only" for="analysis-json">JSON-Ergebnis aus dem Chat</label><textarea class="code-input" id="analysis-json" placeholder='{"schema":"fittool-analysis-v1", …}' spellcheck="false" maxlength="300000">${esc(photoResultText)}</textarea><div class="button-row margintop">${btn('Ergebnis zur Prüfung übernehmen','import-analysis','primary small','','check')}<label class="btn secondary small" for="analysis-file">Ergebnisdatei öffnen<input type="file" id="analysis-file" class="sr-only" accept=".json,application/json,text/plain"></label></div></div></div></div>`;
  }
  function analysisPrompt(){
    const catalog=FOODS.map(f=>({name:f.name,preparation:f.preparation,per100:f.per100,source:f.source}));
    return `Bitte werte mein beigefügtes Essensfoto für mein privates FiTTool aus. Analysiere nur dieses Foto und meinen Hinweis. Kein Zugriff auf Tagebuch, Profil oder Withings erforderlich.\n\nMein Hinweis: ${photoContext||'Kein zusätzlicher Hinweis.'}\n\nTrenne sichtbare Lebensmittel, angenommene essbare Portionsmengen und Nährwertberechnung. Keine genaue Gramm-Messung oder erfundene Zuverlässigkeitsprozente behaupten. Eine Größenreferenz erlaubt keine sichere Dichte-/Höhenbestimmung. Sichtbares ist nicht automatisch gegessen. Berücksichtige Reste/Nachschlag nur nach meinen Angaben. Wenn eine Frage das Ergebnis stark verändert, gib höchstens die wichtigste unter question an; gib trotzdem eine klar als Annahme markierte Schätzung, sofern sinnvoll. Bei ungeeignetem Foto sage das offen und liefere keine erfundenen Lebensmittel.\n\nVerwende passende feste Katalogwerte unten. Für andere Lebensmittel sind nachvollziehbare Quellen oder ausdrücklich als KI-Schätzung bezeichnete Werte zulässig; keine Quellenadresse erfinden. Roh/gegart unterscheiden. Kohlenhydrate bedeuten verfügbare Kohlenhydrate OHNE Ballaststoffe. Alle nutrients sind die Gesamtwerte für das jeweilige item in grams, NICHT je 100 g. Unbekannte Nährwerte als null. kcal können vom 4/4/9-Ansatz abweichen; keine künstliche Gleichsetzung. Werte höchstens sinnvoll genau ausgeben, keine Genauigkeit suggerieren.\n\nAntworte mit genau einem JSON-Codeblock in diesem Format. Ersetze Beispieltexte mit dem tatsächlichen Ergebnis; keine zusätzlichen Schlüssel nötig:\n{\n  "schema":"fittool-analysis-v1",\n  "title":"Name der Mahlzeit",\n  "analysisProvider":"ChatGPT · manuelle Fotoauswertung",\n  "analysisId":"eindeutige-Kennung-dieser-Auswertung",\n  "items":[{\n    "name":"Sichtbares Lebensmittel",\n    "grams":120,\n    "nutrients":{"kcal":null,"protein":null,"fat":null,"carbs":null,"fiber":null,"sugar":null,"saturatedFat":null,"salt":null},\n    "source":{"name":"Tatsächliche Quelle oder KI-Schätzung","url":"","reference":"","basis":"Werte für diese geschätzte essbare Portion"},\n    "assumptions":["Wesentliche Annahme"],\n    "estimated":true\n  }],\n  "assumptions":["Annahmen zur Mahlzeit"],\n  "notes":"",\n  "uncertainty":"Verständlicher Hinweis zur Unsicherheit",\n  "question":"Nur bei Bedarf eine wichtige Rückfrage, sonst leer"\n}\n\nÖffentliche feste Katalogbasis pro 100 g (USDA SR Legacy, CC0; verfügbare KH = Gesamt-KH minus Ballaststoffe, Salz aus Natrium ×2,5). Nutze den passenden Eintrag unverändert und skaliere auf die angenommene Portion:\n${JSON.stringify(catalog)}\n\nDie Werte bleiben Schätzungen und sind keine medizinische Bewertung.`;
  }
  function aboutBody(){
    return `<h3 class="subheading">Was bereits funktioniert</h3><p class="dialog-content-note">Mahlzeiten mit ihren Bestandteilen erfassen, prüfen, korrigieren, wiederholen und löschen. Tageswerte und Verläufe berechnen, Vorlagen speichern, Gewicht dokumentieren und alle persönlichen Daten lokal verschlüsseln und sichern.</p><h3 class="subheading">Barcode-Erfassung</h3><p class="dialog-content-note">Barcodefoto wird lokal gelesen (BarcodeDetector oder Quagga2). Für eine neue Produktsuche wird die Barcode-Nummer an Open Food Facts gesendet; bei Bedarf wird Quagga2 einmalig von einem versionierten CDN geladen. Die dortigen Daten können fehlen oder falsch sein und müssen mit der Verpackung verglichen werden. Offline funktionieren vorhandene bestätigte Produkte und die Mengenberechnung; eine neue Online-Produktsuche benötigt Internet.</p><h3 class="subheading">Was die Fotoerfassung macht</h3><p class="dialog-content-note">Die Demo verkleinert dein Bild auf höchstens 1.024 Pixel und entfernt beim Neu-Speichern die Bildmetadaten. Du sendest das Bild selbst mit dem vorbereiteten Text in einen Chat. Das Ergebnis wird über einen geprüften JSON-Import zur Korrektur angeboten. Eine automatische Lebensmittelerkennung in dieser Datei ist noch nicht angebunden.</p><h3 class="subheading">Kosten</h3><p class="dialog-content-note">Die Datei enthält keine kostenpflichtigen Dienste, API-Schlüssel, Abos oder Trackingdienste. Der Katalog funktioniert ohne Internet. Der manuelle Fotoablauf nutzt deinen bestehenden ChatGPT-Zugang mit dessen Grenzen. Bei erreichtem Uploadlimit funktionieren Katalog, manuelle Eingabe und Vorlagen weiterhin.</p><h3 class="subheading">Feste Nährwertbasis</h3><p class="dialog-content-note">Der Katalog enthält 20 dokumentierte Einträge aus USDA FoodData Central, SR Legacy. Die Daten stehen unter CC0. Die Werte werden beim Erfassen als Kopie mit Quelle und Annahmen im Eintrag gespeichert. Eine spätere Änderung am Katalog verändert alte Einträge nicht.</p><p class="fineprint">USDA carbohydrate-by-difference enthält Ballaststoffe. Für diesen Katalog werden verfügbare Kohlenhydrate als Gesamt-KH minus Ballaststoffe abgeleitet. Salzäquivalent wird aus Natrium berechnet. Bei einzelnen Referenzdaten sind analytische Unterschiede möglich, etwa Zucker und Kohlenhydrate bei Milch.</p><h3 class="subheading">Lokale Verschlüsselung</h3><p class="dialog-content-note">AES-GCM mit 256 Bit, passwortbasierter Schlüsselableitung und zufälligem Salz. Das Passwort wird nicht gespeichert. Die verschlüsselte Sicherungsdatei enthält auch lokale Bilder und die gespeicherten Korrekturstände. Ein Import zeigt zuerst den Umfang und ersetzt erst nach deiner Bestätigung.</p><h3 class="subheading">Technische Grenzen dieser Demo</h3><p class="dialog-content-note">Browserablage ist kein Ersatz für eine Sicherung. Öffne FiTTool auf dem iPhone über die HTTPS-Webadresse in Safari und füge es zum Home-Bildschirm hinzu. Nach der Offline-Vorbereitung sind Erfassung und Auswertungen auch ohne Internet verfügbar. Die Installation und Kamera auf deinem konkreten iPhone müssen noch praktisch geprüft werden. Keine automatische Synchronisierung und noch keine Withings-Kontoverbindung.</p><h3 class="subheading">Offizielle Quellen</h3><ul class="source-list"><li><a href="https://fdc.nal.usda.gov/" target="_blank" rel="noopener noreferrer">USDA FoodData Central · Daten und Nutzungsrechte</a></li><li><a href="https://fdc.nal.usda.gov/download-datasets/" target="_blank" rel="noopener noreferrer">USDA · SR Legacy-Datensatz</a></li><li><a href="https://www.fao.org/4/y5022e/y5022e03.htm" target="_blank" rel="noopener noreferrer">FAO · verfügbare Kohlenhydrate</a></li><li><a href="https://help.openai.com/en/articles/8400551-chatgpt-image-inputs-faq" target="_blank" rel="noopener noreferrer">ChatGPT · Bildeingaben und Grenzen</a></li><li><a href="https://help.openai.com/en/articles/8983778-chat-and-file-retention-in-chatgpt" target="_blank" rel="noopener noreferrer">ChatGPT · Aufbewahrung von Chats und Dateien</a></li><li><a href="https://help.openai.com/en/articles/9039756-managing-billing-for-chatgpt-and-the-api-platform" target="_blank" rel="noopener noreferrer">ChatGPT und API · getrennte Abrechnung</a></li><li><a href="https://support.withings.com/hc/en-us/articles/39368966174481-Withings-App-Home-tab" target="_blank" rel="noopener noreferrer">Withings Home · Gestaltungsreferenz</a></li></ul>`;
  }
  function newDraft(source='manual'){
    captureReset();photoTemp=null;photoContext='';photoResultText='';photoPhase='empty';dirty=false;
    draft={id:C.uuid(),date:selectedDate,time:C.localTime(),category:guessCategory(),title:'',source,items:[],portionFactor:1,notes:'',assumptions:[],photo:null,createdAt:new Date().toISOString(),updatedAt:new Date().toISOString(),history:[],example:mode==='example'};
  }
  function guessCategory(){const h=Number(C.localTime().slice(0,2));return h<10?'Frühstück':h<15?'Mittagessen':h<18?'Snack':'Abendessen';}
  function readDraft(){
    if(!draft||!$('#entry-form'))return;
    draft.title=val('#entry-title').trim();draft.category=val('#entry-category');draft.date=val('#entry-date');draft.time=val('#entry-time');draft.portionFactor=cleanNum(val('#entry-factor'))/100;
    draft._saveTemplate=checked('#save-template');draft._templateName=val('#template-name');draft.notes=val('#entry-notes');draft.assumptions=val('#entry-assumptions').split('\n').map(s=>s.trim()).filter(Boolean);
  }
  function returnEditor(){modal={kind:'editor',data:{}};modalError='';renderModal();}
  function showError(err){modalError=errorMessage(err);const el=$('#modal-root .dialog-error')||$('#auth-error');if(el){el.textContent=modalError;el.scrollIntoView({block:'nearest'});}else toast(modalError,true);}
  function download(text,filename,mime='application/json'){
    const blob=text instanceof Blob?text:new Blob([text],{type:mime}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=filename;a.className='offscreen-download';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),20000);
  }
  function downloadPhoto(){if(!photoTemp)return;const [head,base]=photoTemp.split(','),b=atob(base),array=Uint8Array.from(b,c=>c.charCodeAt(0));download(new Blob([array],{type:'image/jpeg'}),'FiTTool_Mahlzeit_'+C.localDate()+'.jpg','image/jpeg');}
  async function preparePhoto(file){
    if(!file)return;
    if(file.size>20*1024*1024)throw Error('Das Foto ist größer als 20 MB. Bitte wähle eine kleinere JPEG-, PNG- oder WebP-Datei.');
    if(!['image/jpeg','image/png','image/webp','image/heic','image/heif'].includes(file.type))throw Error('Dieses Bildformat kann FiTTool nicht öffnen. Bitte JPEG, PNG, WebP oder auf unterstützten Geräten HEIC/HEIF auswählen.');
    const url=URL.createObjectURL(file);
    try{
      const img=new Image();await new Promise((resolve,reject)=>{img.onload=resolve;img.onerror=()=>reject(Error('Das Foto konnte in diesem Browser nicht geöffnet werden. Bitte eine JPEG-, PNG- oder WebP-Datei wählen.'));img.src=url;});
      if(!img.naturalWidth||!img.naturalHeight)throw Error('Das Foto hat keine lesbare Bildgröße.');
      const scale=Math.min(1,1024/Math.max(img.naturalWidth,img.naturalHeight)),canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height);
      const data=canvas.toDataURL('image/jpeg',.76);if(data.length>1500000)throw Error('Das Foto bleibt nach dem Verkleinern zu groß. Bitte ein kleineres Foto wählen.');return data;
    }finally{URL.revokeObjectURL(url);}
  }
  // Only keep an incoming link in this tab's memory. A link never triggers a save.
  let pendingChat = null;
  function chatNotice() {
    if (!pendingChat) return '';
    const canReview = mode==='personal' && workspace==='tracking';
    const hint = canReview ? 'Prüfe die Angaben, bevor du die Mahlzeit speicherst.'
      : mode==='locked' ? 'Entsperre dein Tagebuch, um die Angaben zu prüfen.'
      : mode==='personal' ? 'Wechsle ins Tracking, um die Mahlzeit zu prüfen.'
      : hasVault() ? 'Öffne dein persönliches Tagebuch, um die Mahlzeit zu prüfen.'
      : 'Hier ist kein Tagebuch eingerichtet. Nutzt du FiTTool auf dem Home-Bildschirm? Kopiere den Link, öffne dort dein Tagebuch und tippe auf „Chat-Link einfügen“.';
    return '<section class="chat-notice" aria-label="Mahlzeit aus dem Chat">'+
      '<strong>Mahlzeit aus dem Chat</strong><p>'+hint+'</p><div class="button-row">'+
      (canReview ? btn('Mahlzeit prüfen','chat-review','primary small','','check') : '')+
      btn('Link kopieren','chat-copy','secondary small','','copy')+
      btn('Verwerfen','chat-dismiss','ghost small')+'</div><div id="chat-copy-help"></div>'+
      '<small>Der Link enthält deine Essensdaten. Halte ihn privat.</small></section>';
  }
  function refreshChatNotice() {
    const node=$('#chat-status');
    if(node)node.innerHTML=chatNotice();
  }
  function discardChat() {
    pendingChat=null;
    refreshChatNotice();
  }
  async function copyChatLink() {
    const current=pendingChat;
    if(!current)return;
    const value=new URL('./',window.location.href).href+current.hash;
    try {
      await navigator.clipboard.writeText(value);
      if(pendingChat===current)toast('Link kopiert. Öffne dein Tagebuch und tippe auf „Chat-Link einfügen“.');
    } catch (_) {
      if(pendingChat!==current)return;
      const help=$('#chat-copy-help');
      if(!help)return;
      help.innerHTML='<label for="chat-copy-value">Den markierten Link manuell kopieren</label><textarea class="text-input" id="chat-copy-value" readonly rows="2" spellcheck="false"></textarea>';
      const area=$('#chat-copy-value');
      area.value=value;area.focus();area.select();
    }
  }
  function chatPreview(meal) {
    if(mode!=='personal'||workspace!=='tracking')throw Error('Öffne dein persönliches Tagebuch im Bereich Tracking.');
    if(busy||dirty||(modal&&modal.kind!=='chat-input'))throw Error('Schließe zuerst die aktuelle Eingabe ab.');
    const {analysis,date,time,category}=meal;
    if(date<earliestDate())throw Error('Das Datum der Mahlzeit liegt vor deinem Trackingstart.');
    if(S.entries.some(e=>e.analysisId===analysis.analysisId)){
      throw Error('Diese Mahlzeit ist schon in deinem Tagebuch. Es wurde nichts doppelt eingetragen.');
    }
    newDraft('chat-photo');
    draft={...draft,date,time,category,title:analysis.title,items:analysis.items,
      analysisProvider:analysis.analysisProvider,analysisId:analysis.analysisId,
      assumptions:analysis.assumptions,notes:analysis.notes,uncertainty:analysis.uncertainty,
      question:analysis.question,_chatReview:true};
    dirty=true;
    openModal('editor');
  }
  function tryChatPreview() {
    if(!pendingChat||mode!=='personal'||workspace!=='tracking'||busy||dirty||modal)return;
    const meal=pendingChat;
    discardChat();
    try {chatPreview(meal);} catch(err){toast(errorMessage(err),true);}
  }
  function receiveChatLink() {
    const loc=window.location;
    if(!loc?.hash?.startsWith('#fit1='))return;
    const hash=loc.hash;
    try {window.history.replaceState(window.history.state,'',loc.pathname+loc.search);}
    catch(_){toast('Bitte den privaten Link nach dem Import aus der Adressleiste entfernen.',true);}
    if(pendingChat&&pendingChat.hash!==hash){
      toast('Ein anderer Link wartet noch. Bitte zuerst prüfen oder verwerfen und den neuen Link erneut öffnen.',true);
      return;
    }
    try {
      pendingChat={hash,...C.parseMealLink(hash)};
      refreshChatNotice();
      tryChatPreview();
      if(pendingChat&&modal)toast('Die Mahlzeit wartet, bis du mit der aktuellen Eingabe fertig bist.');
    } catch(err){toast(errorMessage(err),true);}
  }
  function chatFromText(text) {
    const raw=text.trim();
    if(raw.startsWith('{')||raw.startsWith('```')){
      return {analysis:C.parseAnalysis(raw),date:selectedDate,time:'',category:mealFilter==='Alle'?guessCategory():mealFilter};
    }
    if(raw.startsWith('#fit1='))return C.parseMealLink(raw);
    let link;
    try {link=new URL(raw);} catch(_){}
    const base=new URL('./',window.location.href);
    if(!link||link.origin!==base.origin||link.username||link.password||
       ![base.pathname,base.pathname+'index.html'].includes(link.pathname)||!link.hash.startsWith('#fit1=')){
      throw Error('Bitte den vollständigen FiTTool-Link aus dem Chat einfügen.');
    }
    return C.parseMealLink(link.hash);
  }
  async function pasteChatLink() {
    if(mode!=='personal'||workspace!=='tracking'||modal||dirty||busy)return;
    if(pendingChat){tryChatPreview();return;}
    const generation=sessionVersion;
    openModal('chat-input');
    const original=modal;
    let value;
    try {value=await navigator.clipboard.readText();} catch(_){return;}
    if(sessionVersion!==generation||modal!==original||val('#chat-input').trim()||!value)return;
    // Do not display unrelated clipboard contents.
    if(!/^(?:https?:\/\/|#fit1=|\{|```)/i.test(value.trim()))return;
    chatPreview(chatFromText(value));
  }
  function chatReviewSummary(){
    if(!draft?._chatReview)return '';
    const total=C.itemsTotals(draft.items,draft.portionFactor);
    return '<div class="chat-summary" tabindex="-1" data-chat-summary><div><strong>Mahlzeit aus dem Chat</strong>'+
      '<small>Prüfe die Mengen vor dem Speichern.</small></div><b id="chat-kcal">'+displayTotal(total,'kcal')+' kcal</b></div>';
  }

  function importAnalysis(text){
    const result=C.parseAnalysis(text);
    if(result.analysisId&&S.entries.some(e=>e.id!==draft.id&&e.analysisId===result.analysisId))throw Error('Diese Auswertung ist bereits gespeichert. Nutze „Wie zuletzt“, wenn du dieselbe Mahlzeit erneut gegessen hast.');
    draft={...draft,title:result.title,items:result.items,notes:result.notes,assumptions:result.assumptions,source:'chat-photo',analysisId:result.analysisId,analysisProvider:result.analysisProvider,uncertainty:result.uncertainty,question:result.question,photo:S.preferences.storePhotos?photoTemp:null};
    if(photoContext)draft.notes=(draft.notes?draft.notes+'\n':'')+'Dein Fotohinweis: '+photoContext;
    dirty=true;photoPhase='review';returnEditor();toast('Ergebnis zur Prüfung übernommen. Noch nicht gespeichert.');
  }

  /* __CAPTURE__ */

  function duplicateNotice(){
    if(!draft?.title)return '';const matches=S.entries.filter(e=>e.id!==draft.id&&e.date===draft.date&&e.title.trim().toLocaleLowerCase('de')===draft.title.trim().toLocaleLowerCase('de'));
    return matches.length?'<div class="entry-duplicate-note">Eine Mahlzeit mit diesem Namen ist an diesem Tag bereits erfasst. Prüfe, ob du sie noch einmal eintragen möchtest.</div>':'';
  }

  document.addEventListener('click',async(event)=>{
    const target=event.target.closest('[data-action]');
    if(!target){if(event.target.matches('[data-overlay]'))closeModal();return;}
    const a=target.dataset.action;checkTrackingDate();if(busy&&!['lock'].includes(a))return;
    try{
      if(a==='chat-copy')return await copyChatLink();
      if(a==='chat-dismiss')return discardChat();
      if(a==='chat-review')return tryChatPreview();
      if(a==='chat-paste')return await pasteChatLink();
      if(a==='chat-confirm'&&modal?.kind==='chat-input')return chatPreview(chatFromText(val('#chat-input')));
      if(await captureAction(a,target))return;
      if(a==='prev-week'||a==='next-week'){selectedDate=displayDate(C.shiftDate(selectedDate,a==='prev-week'?-7:7));render();}
      else if(a==='current-week'){selectedDate=displayDate(C.localDate());render();}
      else if(a==='meal-filter'){mealFilter=target.dataset.category;render();}
      else if(a==='diary-view'){diaryView=target.dataset.view;render();}
      else if(a==='add-category'){newDraft();draft.category=target.dataset.category;openModal('choose-entry');}
      else if(a==='nav'){page=target.dataset.page;render();}
      else if(a==='today-date'){selectedDate=displayDate(C.localDate());render();}
      else if(a==='prev-day'||a==='next-day'){selectedDate=displayDate(C.shiftDate(selectedDate,a==='prev-day'?-1:1));render();}
      else if(a==='open-day'){selectedDate=target.dataset.date;page='today';render();}
      else if(a==='range'){range=Number(target.dataset.range);render();}
      else if(a==='personal'){
        if(storageProblem)throw Error(storageProblem);if(!V.available())throw Error('Die sichere Verschlüsselung ist hier nicht verfügbar. Öffne FiTTool über seine HTTPS-Adresse in einem aktuellen Safari, Chrome oder Edge.');openModal(hasVault()?'unlock':'setup');
      }
      else if(a==='workspace'){setWorkspace(target.dataset.workspace);tryChatPreview();}
      else if(a==='clear-tests'&&mode==='personal')openModal('clear-tests');
      else if(a==='move-legacy'&&mode==='personal')openModal('move-legacy');
      else if(a==='confirm-clear-tests'&&modal?.kind==='clear-tests'){
        if(await commit(C.clearTestData(fullState),'Alle gespeicherten Testdaten auf diesem Gerät wurden gelöscht.',true)){closeModal(true);render();}
      }
      else if(a==='confirm-move-legacy'&&modal?.kind==='move-legacy'){
        if(await commit(C.moveLegacyToTest(fullState),'Frühere Einträge wurden in den Testbereich verschoben.',true)){closeModal(true);setWorkspace('test');}
      }
      else if(a==='example')switchExample();
      else if(a==='lock')lockNow();
      else if(a==='close-modal')closeModal();
      else if(a==='manual'){newDraft();if(target.dataset.category)draft.category=target.dataset.category;openModal('editor');}
      else if(a==='photo'){const cat=target.dataset.category||draft?.category;newDraft('chat-photo');if(cat)draft.category=cat;openModal('photo');}
      else if(a==='resume-photo'){readDraft();photoTemp=draft.photo;photoContext=draft.notes;photoPhase='selected';openModal('photo');}
      else if(a==='save-photo-pending'&&modal?.kind==='photo'){
        if(!photoTemp||!S.preferences.storePhotos)throw Error('Bitte ein Foto auswählen und die Fotoablage im Profil aktivieren.');
        draft.photo=photoTemp;draft.notes=val('#photo-context');draft.title=draft.title||(mode==='personal'&&workspace==='test'?'Testfoto – ohne Auswertung':'Foto – Auswertung offen');
        if(!draft.items.length)draft.items=[C.nutritionItem({name:'Foto ohne Nährwertauswertung',nutrients:{},source:{name:'Foto · noch nicht ausgewertet'},estimated:true})];dirty=true;returnEditor();
      }
      else if(a==='save-test-photo'&&mode==='personal'&&workspace==='test'&&modal?.kind==='photo'){
        if(!photoTemp||!S.preferences.storePhotos)throw Error('Bitte ein Foto auswählen und die Fotoablage im Profil aktivieren.');
        const entry=C.createEntry({title:'Testfoto – ohne Auswertung',date:draft.date,time:draft.time,category:draft.category,source:'manual',photo:photoTemp,notes:val('#photo-context'),items:[{name:'Foto ohne Nährwertauswertung',nutrients:{},source:{name:'Testaufnahme · keine Analyse'},estimated:true}]});
        if(await commit(C.upsertEntry(S,entry),'Testfoto getrennt gespeichert.')){closeModal(true);render();}
      }
      else if(a==='photo-manual'){draft.source='manual';draft.photo=S.preferences.storePhotos?photoTemp:null;draft.notes=val('#photo-context');returnEditor();}
      else if(a==='return-photo'){modal={kind:'photo',data:{}};renderModal();}
      else if(a==='repeat')openModal('repeat');
      else if(a==='edit-meal'){draft=C.clone(S.entries.find(e=>e.id===target.dataset.id));dirty=false;openModal('editor');}
      else if(a==='reuse'||a==='use-template'){
        const e=(a==='reuse'?S.entries:S.templates).find(e=>e.id===target.dataset.id);draft=a==='reuse'?C.reuseEntry(e,{date:selectedDate,time:C.localTime()}):C.templateEntry(e,{date:selectedDate,time:C.localTime()});dirty=false;openModal('editor');
      }
      else if(a==='add-food'){readDraft();foodQuery='';openModal('food');}
      else if(a==='select-food'){
        const f=FOODS.find(f=>f.id===target.dataset.food),g=f.portionGrams;itemEditIndex=-1;itemBasis='portion';
        itemSeed={id:C.uuid(),name:f.name,grams:g,nutrients:Object.fromEntries(C.NUTRIENTS.map(k=>[k,f.per100[k]===null?null:f.per100[k]*g/100])),source:C.clone(f.source),assumptions:C.clone(f.assumptions||[]),estimated:true,catalogId:f.id};openModal('item');
      }
      else if(a==='custom-item'){itemEditIndex=-1;itemSeed=null;itemBasis='portion';openModal('item');}
      else if(a==='edit-item'){readDraft();if(captureItemEdit(Number(target.dataset.index)))return;itemEditIndex=Number(target.dataset.index);itemSeed=C.clone(draft.items[itemEditIndex]);itemBasis='portion';openModal('item');}
      else if(a==='remove-item'){readDraft();draft.items.splice(Number(target.dataset.index),1);dirty=true;returnEditor();}
      else if(a==='back-editor'){if(modal?.kind==='discard'&&modal.data.restore){modal=modal.data.restore;modalError='';renderModal();}else returnEditor();}
      else if(a==='portion'){readDraft();draft.portionFactor=Number(target.dataset.factor);dirty=true;renderModal();}
      else if(a==='remove-photo'){readDraft();draft.photo=null;dirty=true;renderModal();}
      else if(a==='clear-photo'){photoTemp=null;photoPhase='empty';renderModal();}
      else if(a==='download-photo')downloadPhoto();
      else if(a==='copy-analysis'){
        photoContext=val('#photo-context');const text=analysisPrompt(),generation=sessionVersion,activeDraft=draft,activeModal=modal;photoPhase='handoff';
        try{await navigator.clipboard.writeText(text);if(generation!==sessionVersion||activeDraft!==draft||activeModal!==modal)return;toast('Auswertungstext kopiert. Füge ihn mit deinem Foto im Chat ein.');renderModal();}catch(_){if(generation!==sessionVersion||activeDraft!==draft||activeModal!==modal)return;openModal('copy-prompt');setTimeout(()=>$('#manual-copy')?.select(),30);}
      }
      else if(a==='import-analysis'){
        photoContext=val('#photo-context');try{importAnalysis(val('#analysis-json'));}catch(err){photoPhase='error';showError(err);const phase=$('.photo-phase');if(phase)phase.textContent='Ergebnis konnte nicht gelesen werden. Du kannst es korrigiert erneut einfügen.';}
      }
      else if(a==='weight')openModal('weight');
      else if(a==='edit-weight')openModal('weight',{id:target.dataset.id});
      else if(['delete-meal','delete-template','delete-weight'].includes(a)){
        if(draft)readDraft();openModal('delete-confirm',{type:a,id:target.dataset.id,title:a==='delete-template'?'Vorlage löschen?':a==='delete-weight'?'Gewichtseintrag löschen?':'Mahlzeit löschen?',message:a==='delete-template'?'Die Vorlage wird entfernt. Bereits gespeicherte Mahlzeiten bleiben erhalten.':undefined});
      }
      else if(a==='cancel-delete'){if(draft)returnEditor();else closeModal(true);}
      else if(a==='confirm-delete'){
        const {type,id}=modal.data;const next=type==='delete-meal'?C.deleteEntry(S,id):type==='delete-template'?C.deleteTemplate(S,id):C.deleteWeight(S,id);
        if(await commit(next,'Eintrag gelöscht.')){closeModal(true);render();}
      }
      else if(a==='discard-draft')closeModal(true);
      else if(a==='backup')openModal('backup');
      else if(a==='restore')openModal('restore');
      else if(a==='download-backup'&&modal?.kind==='backup-ready'){download(modal.data.result,modal.data.filename);toast('Datei zum Speichern geöffnet. Bitte den Speicherort bestätigen.');}
      else if(a==='share-backup'&&modal?.kind==='backup-ready'){
        const file=new File([modal.data.result],modal.data.filename,{type:'application/json'});
        try{await navigator.share({files:[file],title:'FiTTool-Sicherung'});}catch(err){if(err.name!=='AbortError')throw Error('Das Teilen ist hier nicht möglich. Verwende „Sicherung herunterladen“.');}
      }
      else if(a==='confirm-restore'){
        if(!restoreState)throw Error('Bitte die Sicherungsdatei erneut prüfen.');const next=C.clone(restoreState);next.revision=fullState.revision;
        if(await commit(next,'Sicherung vollständig wiederhergestellt.',true)){closeModal(true);setWorkspace(C.recommendedWorkspace(C.localDate(),fullState.trackingStartDate));}
      }
      else if(a==='about')openModal('about');
    }catch(err){showError(err);}
  });
  document.addEventListener('submit',async(event)=>{
    const form=event.target.closest('form[data-form]');if(!form)return;event.preventDefault();if(busy)return;
    const kind=form.dataset.form;
    try{
      if(await captureSubmit(form.id||kind,event))return;
      if(kind==='setup'||kind==='unlock'){
        const password=val(kind==='setup'?'#new-password':'#unlock-password',form);
        if(kind==='setup'&&password!==val('#confirm-password',form))throw Error('Die beiden Passwörter stimmen nicht überein.');
        announceBusy(true);const generation=sessionVersion;
        try{
          const next=kind==='setup'?await vault.create(password,C.emptyState()):await vault.unlock(password);
          if(generation!==sessionVersion)return;
          if(next.dataset!=='personal'){vault.lock();throw Error('Dieser Datenbestand ist kein persönliches Tagebuch.');}
          fullState=next;mode='personal';workspaceDay=C.localDate();workspace=C.recommendedWorkspace(workspaceDay,next.trackingStartDate);S=C.workspaceState(fullState,workspace);sessionVersion++;selectedDate=workspaceDay;page='today';announceBusy(false);closeModal(true);render();toast(kind==='setup'?'Dein verschlüsselter Testbereich und dein Tagebuch sind bereit.':'Tagebuch entsperrt.');tryChatPreview();
        }finally{announceBusy(false);}
      }else if(kind==='entry'){
        readDraft();if(!draft.items.length)throw Error('Bitte mindestens einen Bestandteil hinzufügen.');
        if(!draft.title)throw Error('Bitte gib der Mahlzeit einen Namen.');
        const useTemplate=checked('#save-template'),templateName=val('#template-name').trim()||draft.title;
        if(draft.analysisId&&S.entries.some(e=>e.id!==draft.id&&e.analysisId===draft.analysisId))throw Error('Diese Auswertung ist schon in deinem Tagebuch.');
        const entry=C.validateEntry(draft);let next=C.upsertEntry(S,entry);
        if(useTemplate)next=C.saveTemplate(next,entry,templateName);
        if(await commit(next,useTemplate?'Mahlzeit und Vorlage gespeichert.':'Mahlzeit gespeichert.')){if(draft?._chatReview)mealFilter='Alle';selectedDate=entry.date;page='today';dirty=false;closeModal(true);render();}
      }else if(kind==='item'){
        const grams=cleanNum(val('#item-grams')),basis=val('#item-basis');
        if(basis==='100'&&(grams===null||grams<=0))throw Error('Für Werte je 100 g bitte eine Portionsmenge in Gramm eintragen.');
        const nutrients=Object.fromEntries(C.NUTRIENTS.map(k=>{const n=cleanNum(val('#item-'+k));return [k,n===null?null:n*(basis==='100'?grams/100:1)];}));
        let item={...(itemSeed?C.clone(itemSeed):{}),id:itemSeed?.id||C.uuid(),name:val('#item-name').trim(),grams,nutrients,source:{...(itemSeed?.source||{}),name:val('#item-source').trim()||'Eigene Eingabe',url:val('#item-url').trim(),reference:val('#item-reference').trim(),basis:itemSeed?.source?.basis||'Eigene Werte für diese gesamte Portion'},assumptions:itemSeed?.assumptions||[],estimated:checked('#item-estimated')};
        const food=item.catalogId?FOODS.find(f=>f.id===item.catalogId):null;
        if(food){
          const modified=C.NUTRIENTS.some(k=>{const expected=grams===null||food.per100[k]===null?null:food.per100[k]*grams/100;return expected===null?nutrients[k]!==null:nutrients[k]===null||Math.abs(expected-nutrients[k])>.0001;});
          if(modified){item.source.name='Eigene Korrektur · Basis: '+item.source.name;item.source.basis='Manuell geänderte Nährwerte für diese Portion';item.catalogId='';item.assumptions=[...item.assumptions,'Nährwerte wurden bei der Erfassung manuell korrigiert.'];}
          else item.source.basis=`${food.source.basis}; auf ${fmt(grams,2)} g skaliert`;
        }else if(basis==='100')item.source.basis=`Eigene Nährwerte je 100 g, auf ${fmt(grams,2)} g skaliert`;
        else if(itemEditIndex>=0){
          const previous=draft.items[itemEditIndex];
          if(previous.grams!==grams||C.NUTRIENTS.some(k=>previous.nutrients[k]!==nutrients[k])){
            item.source.basis=`Manuell korrigierte Portion${grams!==null?' mit '+fmt(grams,2)+' g':''}. Ausgangsbasis: ${previous.source.basis||'zuvor erfasste Werte'}`;
            item.assumptions=[...item.assumptions,`Aktuelle Portionsangabe${grams!==null?': '+fmt(grams,2)+' g':''}; Nährwerte am ${C.localDate()} durch Mengenanpassung oder Eingabe korrigiert.`];
          }
        }
        if(basis==='100'){item.nutritionBasis={quantity:100,unit:'g',nutrients:Object.fromEntries(C.NUTRIENTS.map(k=>[k,cleanNum(val('#item-'+k))])),preparation:food?.preparation||'',rawText:''};item.consumedQuantity={quantity:grams,unit:'g'};}
        else if(food&&item.catalogId&&grams!==null){item.nutritionBasis={quantity:100,unit:'g',nutrients:C.clone(food.per100),preparation:food.preparation||'',rawText:''};item.consumedQuantity={quantity:grams,unit:'g'};}
        else if(grams>0){item.nutritionBasis={quantity:grams,unit:'g',nutrients:C.clone(nutrients),preparation:'',rawText:''};item.consumedQuantity={quantity:grams,unit:'g'};}
        item=C.nutritionItem(item);
        if(itemEditIndex>=0){draft.items[itemEditIndex]=item;draft.corrections=[...(draft.corrections||[]),'Bestandteil „'+item.name+'“ manuell bearbeitet am '+C.localDate()+'.'];}else draft.items.push(item);
        if(!draft.title)draft.title=item.name;
        if(draft.source==='manual'&&draft.items.every(x=>x.catalogId))draft.source='catalog';
        dirty=true;returnEditor();
      }else if(kind==='profile'){
        const next=C.updateProfile(S,{name:val('#profile-name').trim(),heightCm:cleanNum(val('#profile-height')),birthYear:cleanNum(val('#profile-year')),weightGoalKg:cleanNum(val('#profile-weight-goal')),kcalGoal:cleanNum(val('#profile-kcal')),proteinGoal:cleanNum(val('#profile-protein')),fatGoal:cleanNum(val('#profile-fat')),carbsGoal:cleanNum(val('#profile-carbs')),focus:val('#profile-focus')},{effectiveFrom:val('#profile-goal-from')||C.localDate()});next.preferences.storePhotos=checked('#store-photos');next.preferences.autoLockMinutes=Number(val('#auto-lock'));
        if(await commit(next,'Einstellungen gespeichert.'))render();
      }else if(kind==='weight'){
        const current=modal.data.id?S.weights.find(w=>w.id===modal.data.id):null;
        const next=C.addWeight(S,{...(current||{}),id:current?.id||C.uuid(),date:val('#weight-date'),time:val('#weight-time'),kg:cleanNum(val('#weight-kg')),notes:val('#weight-notes'),source:{name:mode==='example'?'example':'Eigene manuelle Messung'},example:mode==='example'});
        if(await commit(next,'Gewicht gespeichert.')){closeModal(true);render();}
      }else if(kind==='backup'){
        const password=val('#backup-password');if(password!==val('#backup-confirm'))throw Error('Die beiden Sicherungspasswörter stimmen nicht überein.');
        announceBusy(true);try{const result=await vault.exportBackup(fullState,password);announceBusy(false);openModal('backup-ready',{result,filename:'FiTTool_Sicherung_'+C.localDate()+'.fitbackup'});}finally{announceBusy(false);}
      }else if(kind==='restore'){
        const file=$('#backup-file').files?.[0];if(!file)throw Error('Bitte eine Sicherungsdatei auswählen.');if(file.size>35*1024*1024)throw Error('Die Sicherungsdatei ist für diese Demo zu groß (maximal 35 MB).');
        const password=val('#restore-password'),generation=sessionVersion;announceBusy(true);try{const fileText=await file.text();if(generation!==sessionVersion)return;const incoming=await vault.importBackup(fileText,password);if(generation!==sessionVersion)return;if(incoming.dataset!=='personal')throw Error('Beispieldaten können nicht als persönliches Tagebuch wiederhergestellt werden.');restoreState=incoming;announceBusy(false);openModal('restore-preview');}finally{announceBusy(false);}
      }
    }catch(err){showError(err);}
  });
  document.addEventListener('input',event=>{
    armAutoLock();const el=event.target;
    if(el.id==='barcode-code'||el.id==='barcode-quantity'){
      barcodeRead();
      if(el.id==='barcode-quantity'&&barcodeState?.product){
        const preview=$('#barcode-portion-preview');
        if(preview)preview.innerHTML=barcodePreview();
      }
      return;
    }
    if(el.id==='food-search'){foodQuery=el.value;$('#food-results').innerHTML=foodResults();}
    if(el.id==='photo-context')photoContext=el.value;
    if(captureInput(el))return;
    if(el.id==='analysis-json')photoResultText=el.value;
    if(el.id==='photo-context')photoContext=el.value;
    if(el.closest('#entry-form')){dirty=true;if(el.id==='entry-factor'){readDraft();try{$('#editor-summary').innerHTML=editorSummary();if(draft._chatReview)$('#chat-kcal').textContent=displayTotal(C.itemsTotals(draft.items,draft.portionFactor),'kcal')+' kcal';document.querySelectorAll('[data-action=portion]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.factor)===draft.portionFactor)));}catch(_){}}}
    if(el.id==='item-grams'&&itemSeed?.catalogId){const food=FOODS.find(f=>f.id===itemSeed.catalogId),g=cleanNum(el.value);if(food&&g!==null&&g>=0){C.NUTRIENTS.forEach(k=>{const value=food.per100[k];$('#item-'+k).value=value===null?'':fmtInput(value*(val('#item-basis')==='100'?1:g/100));});}}
  });
  document.addEventListener('change',async(event)=>{
    const el=event.target;try{
      if((el.id==='barcode-camera'||el.id==='barcode-gallery')&&modal?.kind==='barcode'){
        const file=el.files?.[0];if(!file)return;
        if(!file.size||file.size>20*1024*1024)throw Error('Das Barcodefoto muss zwischen 1 Byte und 20 MB groß sein.');
        if(file.type&&!['image/jpeg','image/png','image/webp','image/heic','image/heif'].includes(file.type))throw Error('Bitte JPEG, PNG, WebP oder ein unterstütztes HEIC-Foto wählen.');
        barcodeToken++;
        if(barcodeState.previewURL)URL.revokeObjectURL(barcodeState.previewURL);
        barcodeState.photoFile=file;barcodeState.previewURL=URL.createObjectURL(file);
        barcodeState.product=null;barcodeState.method='';barcodeState.code='';barcodeState.quantity='';barcodeState.reviewed=false;
        barcodeState.processing=false;barcodeState.warning='';
        barcodeState.status='Foto ausgewählt. Jetzt „Foto verarbeiten“ antippen.';
        renderModal();return;
      }
      if(await captureChange(el))return;
      if(el.id==='selected-date'){if(!C.validDate(el.value))throw Error('Bitte ein gültiges Datum wählen.');selectedDate=displayDate(el.value);render();}
      else if(el.dataset.change==='day-complete'){const previous=!!S.days[selectedDate]?.complete;if(!(await commit(C.setDayComplete(S,selectedDate,el.checked),el.checked?'Tag als vollständig markiert.':'Tag wieder als teilweise erfasst markiert.')))el.checked=previous;else render();}
      else if(el.id==='save-template'){$('#template-name-wrap').hidden=!el.checked;}
      else if(el.id==='item-grams'&&!itemSeed?.catalogId){
        const oldGrams=itemSeed?.grams,g=cleanNum(el.value);
        if(oldGrams>0&&g!==null&&g>=0&&val('#item-basis')==='portion'){
          const factor=g/oldGrams;C.NUTRIENTS.forEach(k=>{const value=cleanNum(val('#item-'+k));if(value!==null)$('#item-'+k).value=fmtInput(value*factor);});
          itemSeed.grams=g;
        }else if(itemSeed&&g!==null){itemSeed.grams=g;if(!oldGrams)toast('Bitte die Nährwerte passend zur neuen Menge prüfen. Die bisherige Menge war unbekannt.');}
      }
      else if(el.id==='meal-photo'||el.id==='meal-photo-library'){
        const generation=sessionVersion,activeDraft=draft;photoContext=val('#photo-context');photoResultText=val('#analysis-json');const image=await preparePhoto(el.files?.[0]);if(generation!==sessionVersion||activeDraft!==draft||modal?.kind!=='photo')return;photoTemp=image;photoPhase='selected';renderModal();
      }else if(el.id==='analysis-file'){
        const file=el.files?.[0];if(!file)return;if(file.size>500000)throw Error('Die Ergebnisdatei ist zu groß. Bitte nur den Ergebnis-JSON verwenden.');const generation=sessionVersion,activeDraft=draft;const text=await file.text();if(generation===sessionVersion&&activeDraft===draft&&modal?.kind==='photo'){photoResultText=text;$('#analysis-json').value=text;toast('Ergebnis geladen. Mit „Ergebnis zur Prüfung übernehmen“ fortfahren.');}
      }else if(el.id==='item-basis'){
        const to=el.value;if(to===itemBasis)return;const grams=cleanNum(val('#item-grams'));
        if(grams===null||grams<=0){if(C.NUTRIENTS.some(k=>val('#item-'+k)!=='')){el.value=itemBasis;throw Error('Bitte zuerst die Grammmenge angeben, damit die vorhandenen Werte korrekt umgerechnet werden.');}itemBasis=to;return;}
        const factor=to==='100'?100/grams:grams/100;C.NUTRIENTS.forEach(k=>{const value=cleanNum(val('#item-'+k));if(value!==null)$('#item-'+k).value=fmtInput(value*factor);});itemBasis=to;
      }
    }catch(err){showError(err);}
  });
  document.addEventListener('keydown',event=>{
    armAutoLock();if(!modal)return;
    if(event.key==='Escape'){event.preventDefault();closeModal();}
    if(event.key==='Tab'){
      const all=[...document.querySelectorAll('#modal-root button:not([disabled]),#modal-root input:not([disabled]),#modal-root select,#modal-root textarea,#modal-root a[href]')].filter(el=>el.offsetParent!==null);
      if(!all.length)return;const first=all[0],last=all.at(-1);
      if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus();}else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus();}
    }
  });
  window.addEventListener('storage',event=>{
    if(mode==='personal'&&event.key===V.STORAGE_KEY&&vault.changedExternally()){lockNow();toast('Das Tagebuch wurde in einem anderen Fenster geändert. Bitte erneut entsperren.',true);}
  });
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)checkTrackingDate();});
  window.addEventListener('focus',checkTrackingDate);
  setInterval(checkTrackingDate,60000);
  window.addEventListener('beforeunload',event=>{if(draft&&dirty){event.preventDefault();event.returnValue='';}});
  document.addEventListener('pointerdown',armAutoLock,{passive:true});
  render();
  if(storageProblem)toast(storageProblem+' Die Beispielansicht funktioniert weiterhin.',true);
  window.addEventListener('hashchange',receiveChatLink);
  receiveChatLink();
})();
