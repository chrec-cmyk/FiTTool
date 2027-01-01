  const mealStyles = {
    'Frühstück': {color:'#be7a22', light:'#fff5e3', icon:'sun'},
    'Mittagessen': {color:'#188274', light:'#e7f5f0', icon:'meal'},
    'Abendessen': {color:'#5868bc', light:'#eef0fc', icon:'moon'},
    'Snack': {color:'#9b619b', light:'#f7edf7', icon:'leaf'},
    'Getränk': {color:'#2387a1', light:'#e9f6fa', icon:'cup'}
  };
  let mealFilter='Alle', diaryView='meals';
  function mondayOf(day){const d=new Date(day+'T12:00:00Z');return C.shiftDate(day,-((d.getUTCDay()+6)%7));}
  function dayGoal(day){return C.goalForDate(S,day);}
  function summaryForEntries(entries){return C.itemsTotals(entries.flatMap(e=>e.items.map(it=>({...it,nutritionBasis:undefined,consumedQuantity:undefined,grams:it.grams===null?null:it.grams*e.portionFactor,nutrients:Object.fromEntries(C.NUTRIENTS.map(k=>[k,it.nutrients[k]===null?null:it.nutrients[k]*e.portionFactor]))}))));}
  function entryUnit(item,factor=1){
    if(item.consumedQuantity){const q=item.consumedQuantity;return fmt(q.quantity*factor,1)+' '+(q.unit==='portion'?'Portion(en)':q.unit);}
    return item.grams!==null?fmt(item.grams*factor,1)+' g':'';
  }
  function weekStrip(){
    const start=mondayOf(selectedDate),today=C.localDate();
    return `<nav class="week-strip" aria-label="Tage dieser Woche">${Array.from({length:7},(_,i)=>{const d=C.shiftDate(start,i),s=C.daySummary(S,d),disabled=d<earliestDate();return `<button type="button" class="week-day ${selectedDate===d?'selected':''} ${today===d?'is-today':''}" data-action="open-day" data-date="${d}" ${disabled?'disabled':''} ${selectedDate===d?'aria-current="date"':''} aria-label="${esc(dateLabel(d,true))}${s.entryCount?', '+s.entryCount+' Einträge':''}"><span>${['Mo','Di','Mi','Do','Fr','Sa','So'][i]}</span><strong>${Number(d.slice(8))}</strong><i class="day-dot ${s.confirmed?'complete':s.entryCount?'recorded':''}"></i></button>`;}).join('')}</nav>`;
  }
  function captureActions(category=''){
    const attrs=category?` data-category="${esc(category)}"`:'';
    const choices=[
      ['entry-barcode','barcode','Barcode','Barcode Produkt + Menge'],
      ['photo','camera','Foto','Essen fotografieren'],
      ['entry-label','label','Etikett','Nährwerttabelle und Menge'],
      ['entry-text','edit','Text','Schriftlich eingeben']
    ];
    return `<div class="capture-actions" aria-label="Mahlzeit erfassen">${choices.map(([action,symbol,label,name])=>
      `<button type="button" class="capture-choice" data-action="${action}"${attrs} aria-label="${name}">${icon(symbol)}<strong>${label}</strong></button>`).join('')}</div>`;
  }
  function dayEnergy(sum){
    const t=sum.totals,has=sum.entryCount>0,goal=dayGoal(selectedDate),known=t.kcal!==null;
    const value=t.known.kcal||0,over=known&&goal&&t.kcal>goal,ratio=goal?Math.min(value/goal,1):0;
    const rest=goal&&known?Math.abs(goal-t.kcal):null;
    const open=sum.entries.filter(e=>C.entryTotals(e).kcal===null).length;
    const headline=!goal?'Kein Tagesziel für dieses Datum.':!has?'Noch keine Mahlzeit eingetragen.':!known?'Kalorien fehlen noch bei einzelnen Bestandteilen.':
      over?`${fmt(rest)} kcal über deinem Tagesziel`:`Noch ${fmt(rest)} kcal bis zu deinem Tagesziel`;
    const macros=['protein','carbs','fat'].map(k=>{
      const g=S.profile[k+'Goal'];
      return `<div class="macro-card ${k}"><span class="macro-label"><i></i>${nutrientNames[k]}</span>
        <div class="macro-value">${has?displayTotal(t,k):'—'} <small>g</small></div>
        ${g?`<div class="macro-track"><span style="width:${Math.min(t.known[k]/g*100,100)}%"></span></div>`:''}
        ${(has&&t[k]===null)||g?`<div class="macro-note">${has&&t[k]===null?'unvollständig':'Ziel '+fmt(g)+' g'}</div>`:''}</div>`;
    }).join('');
    return `<section class="balance${over?' energy-over':''}" aria-labelledby="energy-title">
      <div class="energy-overview">
        <div class="energy-numbers"><h2 id="energy-title">${icon('flame')}Kalorien erfasst</h2>
          <div class="daily-total">${has?displayTotal(t,'kcal'):'0'} <small>kcal</small></div>
          <div class="goal-line">${has?`Tagesziel <strong>${goal?fmt(goal)+' kcal':'offen'}</strong>`:'Noch keine Einträge'}</div>
        </div>
        <div class="budget-ring">
          <svg viewBox="0 0 124 124" aria-hidden="true"><circle class="ring-base" cx="62" cy="62" r="55"/>
            ${ratio?`<circle class="ring-progress" cx="62" cy="62" r="55" pathLength="100" stroke-dasharray="${ratio*100} 100" transform="rotate(-90 62 62)"/>`:''}
          </svg>
          <strong>${rest!==null?fmt(rest):!has&&goal?fmt(goal):'—'}</strong>
          <span>${!has&&goal?'kcal Tagesziel':rest===null?'offen':over?'kcal darüber':'kcal übrig'}</span>
        </div>
      </div>
      <p class="${has&&!goal&&!open?'balance-warning':'sr-only'}">${headline}</p>
      ${open?`<p class="balance-warning">${open} ${open===1?'Eintrag':'Einträge'} noch ohne vollständige Kalorienangaben</p>`:''}
      <div class="macro-grid">${macros}</div>
    </section>`;
  }
  function dayActions(){
    const category=mealFilter==='Alle'?guessCategory():mealFilter;
    return `<section class="quick-entry" aria-label="Neuer Eintrag">
      <div class="quick-head"><h2>Eintragen</h2>${btn('Wie zuletzt','repeat','ghost small','','repeat')}</div>
      <div class="quick-primary">
        <button type="button" class="btn primary new-meal" data-action="add-category" data-category="${category}">
        ${icon('chat')}Mit ChatGPT erfassen${icon('right')}</button>
        ${canChat()?btn('Chat-Link einfügen','chat-paste','secondary small','','download'):''}
      </div>
      ${captureActions(mealFilter==='Alle'?'':mealFilter)}
    </section>`;
  }
  function dayDiary(sum){
    const timeline=diaryView==='timeline';
    const visible=mealFilter==='Alle'?sum.entries:sum.entries.filter(e=>e.category===mealFilter);
    const tabs=[['meals','meal','Mahlzeiten'],['timeline','clock','Zeitverlauf']].map(([key,symbol,label])=>
      `<button type="button" data-action="diary-view" data-view="${key}" class="${diaryView===key?'active':''}" aria-pressed="${diaryView===key}">${icon(symbol)}${label}</button>`).join('');
    return `<section class="day-diary" aria-label="Mahlzeiten des Tages">
      <div class="diary-tools"><div class="segmented" aria-label="Ansicht">${tabs}</div>${btn('Wie zuletzt','repeat','ghost small mobile-repeat','','repeat')}</div>
      ${timeline?`<div class="timeline-filter"><label for="timeline-category">Anzeigen</label>
        <select class="select" id="timeline-category">${['Alle',...C.CATEGORIES].map(c=>`<option${mealFilter===c?' selected':''}>${c}</option>`).join('')}</select></div>
        <div class="timeline">${visible.length?visible.map(mealCard).join(''):`<div class="card diary-empty"><p>Keine passenden Einträge für diesen Tag.</p>${btn('Mahlzeit erfassen','add-category','secondary small',`data-category="${mealFilter==='Alle'?guessCategory():mealFilter}"`,'plus')}</div>`}</div>`
        :groupedMeals(sum.entries)}
    </section>`;
  }
  function dayDetails(sum){
    const t=sum.totals,has=sum.entryCount>0,known=t.kcal!==null;
    return `${has?`<section class="card status-strip"><div class="complete-control"><label><input type="checkbox" data-change="day-complete" ${sum.confirmed?'checked':''} ${!known||selectedDate>C.localDate()?'disabled':''}><span>Tag vollständig erfasst</span></label></div>
        <p class="status-explanation">${selectedDate>C.localDate()?'Erst am ausgewählten Tag möglich.':!known?'Ergänze zuerst die offenen Kalorienangaben.':sum.confirmed?'Änderungen setzen die Bestätigung zurück.':'Bestätigte Tage zählen für den Wochenschnitt.'}</p></section>`:''}
      <details class="card storage-details"><summary>Weitere Nährwerte</summary><div class="detail-grid margintop">${['fiber','sugar','saturatedFat','salt'].map(k=>`<div class="stat-row"><span>${nutrientNames[k]}</span><strong>${has?displayTotal(t,k,k==='salt'?2:1):'—'} g</strong><small>${!has?'Keine Einträge':t[k]===null?'Angaben unvollständig':'Für alle Bestandteile bekannt'}</small></div>`).join('')}</div>
      <p class="fineprint">„≥“ zeigt bekannte Anteile. „—“ bedeutet unbekannt. Sportkalorien werden nicht zum Tagesziel addiert.</p></details>`;
  }
  function todayPage(){
    const sum=C.daySummary(S,selectedDate),weightFirst=S.profile.focus==='weight';
    return `<div class="diary-grid">
      <div class="day-main">${weightFirst?weightCard():''}${weekStrip()}${dayEnergy(sum)}</div>
      ${dayActions()}
      <div class="diary-content">${dayDiary(sum)}${dayDetails(sum)}</div>
      <aside class="day-more">${miniWeekCard()}${!weightFirst?weightCard():''}</aside>
    </div>`;
  }
  function mealCard(e){
    const t=C.entryTotals(e),style=mealStyles[e.category],units=e.items.map(it=>entryUnit(it,e.portionFactor)).filter(Boolean);
    const quantity=units.length===1?units[0]:t.grams!==null?fmt(t.grams,1)+' g':e.items.length+' Bestandteile';
    const provenance=t.kcal===null?'Auswertung offen':e.source==='chat-photo'?'Schätzung aus dem Chat':e.source==='label'?'Etikett · geprüft':e.items.some(i=>i.estimated)?'Schätzung':e.source==='text'?'Texteingabe':'Eigene Angaben';
    return `<article class="timeline-entry" style="--meal-color:${style.color};--meal-light:${style.light}"><div class="timeline-time"><span>${e.time||'—'}</span><i>${icon(style.icon)}</i></div><div class="meal-card"><div class="meal-main">${e.photo?`<img class="meal-thumbnail" src="${e.photo}" alt="${esc(e.title)}">`:`<div class="meal-symbol">${icon(style.icon)}</div>`}<div class="meal-body"><span class="category-label">${esc(e.category)}</span><h3 class="meal-title">${esc(e.title)}</h3><p class="meal-meta">${diaryView==='meals'&&e.time?e.time+' · ':''}${esc(quantity)}${!e.time?' · Uhrzeit nicht angegeben':''}</p></div><div class="meal-kcal">${displayTotal(t,'kcal')}<small>kcal</small></div></div><div class="meal-bottom"><span class="source-tag ${t.kcal===null?'pending':''}">${t.kcal===null?icon('clock'):icon('check')}${provenance}</span><div class="meal-actions">${btn('<span class="sr-only">'+esc(e.title)+' wiederholen</span>','reuse','icon ghost',`data-id="${e.id}"`,'repeat')}${btn('<span class="sr-only">'+esc(e.title)+' bearbeiten</span>','edit-meal','icon ghost',`data-id="${e.id}"`,'edit')}</div></div><details class="meal-detail"><summary>Eiweiß ${displayTotal(t,'protein')} g · KH ${displayTotal(t,'carbs')} g · Fett ${displayTotal(t,'fat')} g</summary><ul>${e.items.map(it=>`<li><strong>${esc(it.name)}</strong><span>${esc(entryUnit(it,e.portionFactor))}${it.nutrients.kcal===null?' · kcal unbekannt':' · '+fmt(it.nutrients.kcal*e.portionFactor)+' kcal'}</span></li>`).join('')}</ul>${e.notes?`<p>${esc(e.notes)}</p>`:''}${e.uncertainty?`<p>${esc(e.uncertainty)}</p>`:''}</details></div></article>`;
  }
  function groupedMeals(entries){
    return `<div class="meal-list">${C.CATEGORIES.map(category=>{
      const group=entries.filter(e=>e.category===category),st=mealStyles[category];
      const total=group.length?displayTotal(summaryForEntries(group),'kcal')+' kcal':'';
      const attrs=`data-action="add-category" data-category="${category}" aria-label="${category} hinzufügen"`;
      const symbol=`<span class="group-symbol">${icon(st.icon)}</span>`;
      const plus=`<span class="meal-plus">${icon('plus')}</span>`;
      const row=group.length?`<div class="meal-top"><details>
          <summary>${symbol}<span class="group-name"><strong>${category}</strong><small>${group.map(e=>esc(e.title)).join(' · ')}</small></span>
            <span class="group-kcal">${total}${icon('down')}</span></summary>
          <div class="meal-group">${group.map(mealCard).join('')}</div>
        </details><button type="button" class="add-more" ${attrs}>${plus}</button></div>`:
        `<button type="button" class="meal-empty-row" ${attrs}>${symbol}<strong>${category}</strong>${plus}</button>`;
      return `<section class="meal-slot" style="--meal-color:${st.color};--meal-light:${st.light}">${row}</section>`;
    }).join('')}</div>`;
  }
  function weekData(){return C.weekSummary(S,selectedDate,{earliestDate:earliestDate(),today:C.localDate()});}
  function weeklyChart(days,compact=false){
    const W=compact?310:700,H=compact?135:265,left=compact?10:48,right=compact?10:18,top=compact?24:38,bottom=compact?28:40,areaH=H-top-bottom,areaW=W-left-right;
    const max=Math.max(2000,...days.map(d=>d.totals.known.kcal||0),...days.map(d=>dayGoal(d.date)||0))*1.18;
    const step=areaW/7,bw=step*(compact?.50:.54),y=v=>top+areaH-(v/max*areaH);
    let svg=`<svg class="weekly-chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Kalorien je Wochentag. Die Tageskarten darunter enthalten Werte und Status."><title>Deine Woche · erfasste Kalorien und Tagesziel</title>`;
    if(!compact)for(let i=0;i<4;i++){const value=Math.round((max*i/3)/100)*100;svg+=`<line x1="${left}" x2="${W-right}" y1="${y(value)}" y2="${y(value)}" stroke="#e9eeef"/><text x="${left-9}" y="${y(value)+4}" text-anchor="end">${fmt(value)}</text>`;}
    days.forEach((d,i)=>{
      const x=left+i*step+(step-bw)/2,goal=dayGoal(d.date);let accumulated=0;
      if(goal&&!d.beforeStart)svg+=`<line x1="${left+i*step}" x2="${left+(i+1)*step}" y1="${y(goal)}" y2="${y(goal)}" stroke="#637975" stroke-width="1.5" stroke-dasharray="4 4"><title>${dateLabel(d.date)} · Ziel ${fmt(goal)} kcal</title></line>`;
      if(d.entries.length&&!d.beforeStart){for(const c of C.CATEGORIES){const subtotal=summaryForEntries(d.entries.filter(e=>e.category===c)).known.kcal||0;if(subtotal>0){const h=subtotal/max*areaH;svg+=`<rect x="${x}" y="${y(accumulated+subtotal)}" width="${bw}" height="${h}" fill="${mealStyles[c].color}" opacity="${d.future?.3:d.confirmed?1:.6}"><title>${dateLabel(d.date)} · ${c}: ${fmt(subtotal)} bekannte kcal</title></rect>`;accumulated+=subtotal;}}if(accumulated===0)svg+=`<circle cx="${x+bw/2}" cy="${y(0)-4}" r="4" fill="none" stroke="#8d9f9b"><title>${d.totals.kcal===0?'Explizit 0 kcal erfasst':'Kalorien noch unbekannt'}</title></circle>`;}
      else svg+=`<line x1="${x}" x2="${x+bw}" y1="${y(0)}" y2="${y(0)}" stroke="#cedad6" stroke-width="3" stroke-linecap="round"><title>${d.beforeStart?'Vor dem Trackingstart':d.future?'Zukünftiger Tag':'Keine Einträge'}</title></line>`;
      svg+=`<text class="${d.date===C.localDate()?'chart-today':''}" x="${x+bw/2}" y="${H-10}" text-anchor="middle">${['Mo','Di','Mi','Do','Fr','Sa','So'][i]}</text>`;
    });
    if(!compact){const goals=[...new Set(days.filter(d=>!d.beforeStart).map(d=>dayGoal(d.date)).filter(Boolean))];svg+=`<text x="${W-right}" y="17" text-anchor="end">${goals.length===1?'Tagesziel '+fmt(goals[0])+' kcal':'Gestrichelt: dein jeweiliges Tagesziel'}</text>`;}
    return svg+'</svg>';
  }
  function miniWeekCard(){
    const w=weekData(),complete=w.days.filter(d=>d.eligible&&d.confirmed&&d.totals.kcal!==null),avg=complete.length?complete.reduce((n,d)=>n+d.totals.kcal,0)/complete.length:null;
    return `<section class="card mini-week"><div class="card-header"><div><h2 class="card-title">Wochenübersicht</h2></div>${btn('<span class="sr-only">Wochenübersicht öffnen</span>','nav','icon ghost','data-page="week"','right')}</div>${weeklyChart(w.days,true)}<div class="week-mini-value"><strong>${fmt(avg)} <small>kcal Ø</small></strong><span>${complete.length} ${complete.length===1?'vollständiger Tag':'vollständige Tage'}</span></div></section>`;
  }
  function weekPage(){
    const w=weekData(),eligible=w.days.filter(d=>d.eligible),recorded=eligible.filter(d=>d.entryCount),complete=eligible.filter(d=>d.confirmed&&d.totals.kcal!==null),all=summaryForEntries(eligible.flatMap(d=>d.entries));
    const avg=complete.length?complete.reduce((n,d)=>n+d.totals.kcal,0)/complete.length:null;
    const goalDays=eligible.map(d=>dayGoal(d.date)),reference=goalDays.length&&goalDays.every(x=>x!==null)?goalDays.reduce((a,b)=>a+b,0):null;
    return `<div class="week-heading"><div class="week-navigation">${btn('<span class="sr-only">Vorige Woche</span>','prev-week','icon secondary','','left')}<div><h2>${dateLabel(w.start)} – ${dateLabel(w.end)}</h2><small>${w.start.slice(0,4)!==w.end.slice(0,4)?w.start.slice(0,4)+' / ':''}${w.end.slice(0,4)}</small></div>${btn('<span class="sr-only">Nächste Woche</span>','next-week','icon secondary','','right')}</div>${btn('Aktuelle Woche','current-week','ghost small')}</div><div class="week-metrics"><section class="card"><span class="label">Ø vollständige Tage</span><strong>${fmt(avg)} <small>kcal</small></strong><p>Aus ${complete.length} vollständig erfassten Tagen</p></section><section class="card"><span class="label">Bisher dokumentiert</span><strong>${recorded.length?displayTotal(all,'kcal'):'—'} <small>kcal</small></strong><p>${recorded.length} von ${eligible.length} bisherigen Trackingtagen erfasst</p></section><section class="card"><span class="label">Deine Dokumentation</span><strong>${complete.length}<small> / ${eligible.length} Tage</small></strong><p>${eligible.length?eligible.length-complete.length+' Tage noch offen':'Diese Woche hat noch keine auswertbaren Tage'}</p></section></div><div class="page-grid dashboard-grid"><div class="main-column"><section class="card week-chart-card"><div class="card-header"><div><h2 class="card-title">Kalorien nach Mahlzeit</h2></div></div>${weeklyChart(w.days)}<div class="meal-legend">${C.CATEGORIES.map(c=>`<span><i style="background:${mealStyles[c].color}"></i>${c}</span>`).join('')}</div><p class="fineprint">Helle Balken sind teilweise erfasste Tage. Lücken sind fehlende Einträge. Nur bestätigte Tage mit vollständigen Kalorien fließen in den Durchschnitt ein.</p></section><section class="week-day-cards" aria-label="Tage dieser Woche">${w.days.map((d,i)=>{const state=d.beforeStart?'Vor dem Start':d.future?'Zukünftig':!d.entryCount?'Keine Einträge':d.confirmed?'Vollständig':d.totals.kcal===null?'Auswertung offen':'Teilweise erfasst';return `<button type="button" class="week-day-card ${d.date===C.localDate()?'is-today':''}" data-action="open-day" data-date="${d.date}" ${d.beforeStart?'disabled':''}><span class="day-card-date"><strong>${['Mo','Di','Mi','Do','Fr','Sa','So'][i]}</strong><small>${dateLabel(d.date)}</small></span><span class="day-card-value">${d.entryCount?displayTotal(d.totals,'kcal'):'—'}<small> kcal</small></span><span class="badge ${d.confirmed&&d.eligible?'green':'muted'}">${state}</span>${icon('right')}</button>`;}).join('')}</section></div><aside class="side-column"><section class="card"><span class="eyebrow">DEINE WOCHENWERTE</span><h2 class="card-title">Nährstoffe im Schnitt</h2><p class="card-subtitle">Jeder Wert hat seine eigene Datengrundlage.</p>${['protein','carbs','fat','fiber','sugar','saturatedFat','salt'].map(k=>{const ds=complete.filter(d=>d.totals[k]!==null),value=ds.length?ds.reduce((n,d)=>n+d.totals[k],0)/ds.length:null;return `<div class="stat-row"><span>${nutrientNames[k]}</span><strong>${fmt(value,k==='salt'?2:1)} g</strong><small>${ds.length} Tage mit vollständigen Angaben</small></div>`;}).join('')}</section><section class="card weekly-note"><span class="routine-icon">${icon('target')}</span><h2 class="card-title">Dein täglicher Rahmen</h2><p class="small-text">${reference!==null?`Die Ziele der ${eligible.length} bisherigen Tage ergeben ${fmt(reference)} kcal als Vergleich.`:'Die Tagesziele werden ab ihrem Gültigkeitsdatum berücksichtigt.'}</p><p class="fineprint">Es gibt keinen automatischen Kalorienübertrag auf andere Tage. Fehlende Einträge sind kein Nachweis einer niedrigen Aufnahme.</p></section></aside></div>`;
  }
