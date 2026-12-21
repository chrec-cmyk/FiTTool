  // Capture UI: all values stay on this device. Embedded inside the app closure.
  let captureState = null;
  let barcodeState=null,barcodeToken=0;
  const captureUnits = {g:'g', ml:'ml', portion:'Portion(en)'};
  const captureEmptyNutrients = () => Object.fromEntries(C.NUTRIENTS.map(k=>[k,null]));
  function captureReset(){ captureState=null; }
  function barcodeReset(){barcodeState=null;barcodeToken++;}
  function captureRead(){
    if(!captureState)return;
    if(modal?.kind==='capture-label' && $('#capture-label-form')){
      captureState.name=val('#capture-name');captureState.basisMode=val('#capture-basis');captureState.basisQuantity=val('#capture-reference');captureState.quantity=val('#capture-quantity');captureState.preparation=val('#capture-preparation');captureState.rawText=val('#capture-raw');captureState.kj=val('#capture-kj');captureState.reviewed=checked('#capture-reviewed');
      captureState.nutrients=Object.fromEntries(C.NUTRIENTS.map(k=>[k,val('#capture-'+k)]));
    }else if(modal?.kind==='capture-text' && $('#capture-text-form')){
      captureState.rawText=val('#capture-description');captureState.title=val('#capture-text-title');captureState.reviewed=checked('#capture-text-reviewed');
    }
  }
  function captureNumber(raw,label,allowEmpty=false){
    const n=cleanNum(raw);if(n===null&&allowEmpty)return null;
    if(n===null||!Number.isFinite(n)||n<0)throw Error(label+' bitte als gültige Zahl eingeben.');return n;
  }
  function captureOwnItems(){
    const out=[],seen=new Set();
    for(const entry of [...S.templates,...S.entries.slice().reverse()])for(const item of entry.items||[]){
      if(!item.nutritionBasis || item.catalogId)continue;
      const key=item.name+'|'+JSON.stringify(item.nutritionBasis);
      if(seen.has(key))continue;seen.add(key);out.push(item);
      if(out.length>=24)return out;
    }
    return out;
  }
  function captureLabelState(item=null,index=-1,backText=null){
    const basis=item?.nutritionBasis,unit=basis?.unit||'g',quantity=basis?.quantity||100;
    const nutrients=basis?.nutrients||captureEmptyNutrients();
    return {type:'label',name:item?.name||'',basisMode:unit==='g'&&quantity===100?'100g':unit==='ml'&&quantity===100?'100ml':unit==='portion'?'portion':unit==='ml'?'custom-ml':'custom-g',basisQuantity:String(quantity),quantity:item?.consumedQuantity?String(item.consumedQuantity.quantity):item?.grams!=null?String(item.grams):'',nutrients:Object.fromEntries(C.NUTRIENTS.map(k=>[k,nutrients[k]==null?'':String(nutrients[k])])),preparation:basis?.preparation||'',rawText:basis?.rawText||'',kj:'',photo:item?.labelPhoto||null,reviewed:false,modified:false,seed:item?C.clone(item):null,index,backText,originEditor:!!draft?.items?.length,ownItems:captureOwnItems(),messages:[]};
  }
  function captureBasisData(s){
    let unit=s.basisMode==='100ml'||s.basisMode==='custom-ml'?'ml':s.basisMode==='portion'?'portion':'g';
    const quantity=['100g','100ml'].includes(s.basisMode)?100:captureNumber(s.basisQuantity,'Bezugsmenge');
    if(quantity<=0)throw Error('Die Bezugsmenge muss größer als null sein.');
    const nutrients=Object.fromEntries(C.NUTRIENTS.map(k=>[k,captureNumber(s.nutrients[k],nutrientNames[k],true)]));
    let note='';
    if(nutrients.kcal===null&&String(s.kj||'').trim()){
      const kj=captureNumber(s.kj,'Energie in kJ');nutrients.kcal=kj/4.184;note='Energie aus '+kj+' kJ / 4,184 berechnet.';
    }
    return {quantity,unit,nutrients,preparation:s.preparation.trim(),rawText:s.rawText,energyNote:note};
  }
  function captureMakeItem(s){
    const basis=captureBasisData(s),amount=captureNumber(s.quantity,basis.unit==='ml'?'Getrunkene Menge':'Gegessene Menge');
    if(amount<=0)throw Error('Bitte eine tatsächlich verzehrte Menge größer als null eingeben.');
    if(!s.name.trim())throw Error('Bitte das Lebensmittel benennen.');
    const seed=s.seed||{},isLabel=!seed.catalogId&&(seed.source?.name||'').indexOf('Offline')<0;
    const oldBasis=seed.nutritionBasis,valuesChanged=oldBasis&&C.NUTRIENTS.some(k=>oldBasis.nutrients[k]!==basis.nutrients[k]);
    const source=seed.source?C.clone(seed.source):{name:'Nährwerttabelle · manuell geprüft',url:'',reference:'',basis:''};
    source.basis='Originalwerte je '+fmt(basis.quantity,3)+' '+captureUnits[basis.unit]+(basis.preparation?' · '+basis.preparation:'')+(basis.energyNote?' · '+basis.energyNote:'');
    if(valuesChanged&&(seed.catalogId||source.reference?.startsWith('barcode:'))){source.name='Barcode · lokal korrigiert';}
    const item=C.nutritionItem({...seed,id:seed.id||C.uuid(),name:s.name.trim(),nutritionBasis:{quantity:basis.quantity,unit:basis.unit,nutrients:basis.nutrients,preparation:basis.preparation,rawText:basis.rawText},consumedQuantity:{quantity:amount,unit:basis.unit},source,estimated:seed.estimated===true||!!(valuesChanged&&seed.catalogId),catalogId:valuesChanged?'':seed.catalogId||'',notes:seed.notes||'',assumptions:seed.assumptions||[],labelPhoto:s.photo===seed.labelPhoto?seed.labelPhoto:(S.preferences.storePhotos?s.photo:null)});
    return item;
  }
  function capturePreview(){
    try{
      const item=captureMakeItem(captureState);
      return `<div class="capture-preview-values">${['kcal','protein','carbs','fat'].map(k=>`<div><span>${nutrientNames[k]}</span><strong>${fmt(item.nutrients[k],k==='kcal'?0:1)} <small>${k==='kcal'?'kcal':'g'}</small></strong></div>`).join('')}</div><p class="fineprint">Für ${fmt(item.consumedQuantity.quantity,2)} ${captureUnits[item.consumedQuantity.unit]}. Leere Nährwerte bleiben unbekannt.</p>`;
    }catch(err){return `<p class="hint">${esc(err.message)}</p>`;}
  }
  function captureLabelBody(){
    const s=captureState, generic=!!(s.seed?.catalogId||s.backText),custom=!['100g','100ml'].includes(s.basisMode);
    const unit=s.basisMode.includes('ml')?'ml':s.basisMode==='portion'?'Portion(en)':'g';
    return `<form id="capture-label-form" data-form="capture-label" class="capture-form"><p class="dialog-content-note">${generic?'Passe die gegessene Menge an. Die ursprüngliche Nährwertbasis bleibt separat gespeichert.':'Etikett prüfen, gegessene Menge eintragen – FiTTool rechnet deine Portion aus.'}</p>${!generic&&s.ownItems.length?`<div class="field"><label for="capture-own-product">Gespeichertes eigenes Produkt</label><select class="select" id="capture-own-product"><option value="">Neues Produkt erfassen</option>${s.ownItems.map((it,i)=>`<option value="${i}">${esc(it.name)}</option>`).join('')}</select><small>Die bestätigten Werte werden als unabhängige Kopie übernommen.</small></div>`:''}<div class="capture-label-layout"><div class="capture-label-photo"><div class="capture-camera-actions"><label class="btn secondary" for="capture-camera">${icon('camera')}Etikett fotografieren<input class="sr-only" type="file" id="capture-camera" accept="image/jpeg,image/png,image/webp,image/heic,image/heif" capture="environment"></label><label class="btn ghost" for="capture-gallery">${icon('upload')}Bild auswählen<input class="sr-only" type="file" id="capture-gallery" accept="image/jpeg,image/png,image/webp,image/heic,image/heif"></label></div>${s.photo?`<details class="capture-zoom"><summary><img src="${s.photo}" alt="Nährwerttabelle, zum Vergrößern antippen"><span>Foto vergrößern</span></summary><div class="capture-zoom-scroll"><img src="${s.photo}" alt="Vergrößerte Nährwerttabelle"></div></details><div class="button-row">${btn('Bild entfernen','capture-remove-photo','ghost small','','trash')}</div>`:'<div class="capture-photo-empty">'+icon('camera')+'<span>Ein Foto ist optional.<br>Werte lassen sich auch direkt eintragen.</span></div>'}<details class="capture-text-import"><summary>Text aus dem Etikett übernehmen</summary><p class="small-text">Am iPhone: In der Fotos-App die Schrift im Etikettfoto gedrückt halten, „Kopieren“ wählen und hier einfügen. FiTTool überträgt dein Bild nicht.</p><label for="capture-raw">Kopierter Etiketttext</label><textarea class="text-input" id="capture-raw" rows="5" maxlength="12000" placeholder="Nährwerte je 100 g&#10;Energie 250 kcal&#10;Fett 10 g&#10;Kohlenhydrate 30 g&#10;Eiweiß 10 g">${esc(s.rawText)}</textarea>${btn('Textwerte übernehmen','capture-parse-label','secondary small','','check')}<p class="fineprint">Aus dem Text entstehen Vorschläge. Kontrolliere Spalte, Einheit und Zahlen am Etikett.</p></details></div><div class="capture-label-fields">${field('Lebensmittel / Produkt','capture-name',s.name,'text','required maxlength="200" autocomplete="off"')}<div class="form-grid two"><div class="field"><label for="capture-basis">Etikettwerte gelten für</label><select id="capture-basis" class="select">${[['100g','100 g'],['100ml','100 ml'],['custom-g','Herstellerportion in Gramm'],['custom-ml','Herstellerportion in Milliliter'],['portion','Eine bekannte Anzahl Portionen']].map(([v,l])=>`<option value="${v}" ${s.basisMode===v?'selected':''}>${l}</option>`).join('')}</select></div>${field('Davon gegessen / getrunken ('+unit+')','capture-quantity',s.quantity,'text','required inputmode="decimal" autocomplete="off" placeholder="z. B. 80"')}</div><div id="capture-reference-wrap" ${custom?'':'hidden'}>${field('Bezugsmenge des Etiketts ('+unit+')','capture-reference',s.basisQuantity,'text','inputmode="decimal" autocomplete="off"')}</div>${s.basisMode==='portion'?'<p class="hint">Wenn die Grammzahl einer Herstellerportion unbekannt ist, nur mit der Anzahl gegessener Portionen rechnen. Für Grammangaben oben die Bezugsmenge in Gramm wählen.</p>':''}<div class="form-grid two">${['kcal','protein','carbs','fat'].map(k=>field(nutrientNames[k]+(k==='kcal'?' (kcal)':' (g)'),'capture-'+k,s.nutrients[k],'text','inputmode="decimal" autocomplete="off" placeholder="unbekannt"')).join('')}</div><details class="capture-more"><summary>Weitere Werte & Zubereitung</summary><div class="form-grid two margintop">${['fiber','sugar','saturatedFat','salt'].map(k=>field(nutrientNames[k]+' (g)','capture-'+k,s.nutrients[k],'text','inputmode="decimal" autocomplete="off" placeholder="unbekannt"')).join('')}${field('Energie in kJ, falls kcal fehlen','capture-kj',s.kj,'text','inputmode="decimal" autocomplete="off"')}${field('Zubereitung / Bezugszustand','capture-preparation',s.preparation,'text','maxlength="500" placeholder="z. B. ungekocht / zubereitet"')}</div></details><p class="fineprint">Alle Nährwerte oben beziehen sich auf die Etikettmenge. Gramm und Milliliter werden nicht gleichgesetzt.</p></div></div>${s.messages.length?`<div class="notice warning"><ul>${s.messages.map(m=>`<li>${esc(m)}</li>`).join('')}</ul></div>`:''}<section class="capture-preview" aria-label="Berechnete Portion"><h3>Deine Portion</h3><div id="capture-preview" aria-live="polite">${capturePreview()}</div></section><label class="checkbox-row"><input type="checkbox" id="capture-reviewed" ${s.reviewed?'checked':''} required><span>${generic?'Menge und Nährwerte geprüft.':'Etikettwerte, Bezugsmenge und meinen Verzehr geprüft.'}</span></label>${!S.preferences.storePhotos&&s.photo?'<p class="fineprint">Neue Fotos werden laut Profileinstellung nicht dauerhaft gespeichert.</p>':''}</form>`;
  }
  function captureTextRow(item,index){
    const quantity=item.consumedQuantity,itemKnown=C.NUTRIENTS.some(k=>item.nutrients?.[k]!=null);
    return `<article class="capture-text-row"><div><strong>${esc(item.name)}</strong><span class="capture-source ${itemKnown?'':'needs-review'}">${esc(item.review?.matched?'Vorschlag aus deinen Lebensmitteln':itemKnown?'Nährwerte vorhanden':'Nährwerte noch offen')}</span><small>${quantity?fmt(quantity.quantity,2)+' '+captureUnits[quantity.unit]:item.grams!=null?fmt(item.grams,2)+' g':'Menge prüfen'} · ${item.nutrients?.kcal==null?'Kalorien unbekannt':fmt(item.nutrients.kcal)+' kcal'}</small>${item.review?.quantityEstimated?'<small class="needs-review">Portionsgröße vorgeschlagen – bitte prüfen</small>':''}</div><div class="capture-row-actions">${btn('Prüfen','capture-text-edit','secondary small',`data-index="${index}"`,'edit')}${btn('<span class="sr-only">'+esc(item.name)+' entfernen</span>','capture-text-remove','ghost icon',`data-index="${index}"`,'trash')}</div></article>`;
  }
  function captureTextBody(){
    const s=captureState;
    return `<form id="capture-text-form" data-form="capture-text" class="capture-form"><p class="dialog-content-note">Schreibe, was und wie viel du gegessen hast. Vorschläge entstehen lokal aus deinem Katalog und gespeicherten Produkten.</p><div class="field"><label for="capture-description">Deine Mahlzeit</label><textarea class="text-input" id="capture-description" rows="4" maxlength="6000" placeholder="150 g Joghurt, 40 g Haferflocken und eine Banane" autofocus>${esc(s.rawText)}</textarea><small>Mehrere Lebensmittel mit Komma, „und“ oder Zeilenumbruch trennen. Du kannst auch über deine iPhone-Tastatur diktieren.</small></div>${btn(s.items.length?'Vorschläge neu erstellen':'Vorschläge erstellen','capture-parse-text','primary','','spark')}${s.messages.length?`<div class="notice warning margintop"><ul>${s.messages.map(m=>`<li>${esc(m)}</li>`).join('')}</ul></div>`:''}${s.items.length?`<div class="divider"></div>${field('Name der Mahlzeit','capture-text-title',s.title,'text','required maxlength="200"')}<div class="capture-text-results">${s.items.map(captureTextRow).join('')}</div><p class="fineprint">Unbekannte Lebensmittel bleiben als offene Angaben erhalten. Mit „Prüfen“ kannst du ihre Menge und Nährwerte ergänzen.</p><label class="checkbox-row"><input type="checkbox" id="capture-text-reviewed" ${s.reviewed?'checked':''} required><span>Die Vorschläge geprüft; offene Werte sind mir bekannt.</span></label>`:'<div class="capture-text-empty"><span>'+icon('edit')+'</span><h3>Ein Satz genügt zum Starten.</h3><p>Du prüfst die gefundenen Lebensmittel, bevor etwas in deinem Tagebuch gespeichert wird.</p></div>'}</form>`;
  }

  function barcodeSaved(code){
    if(!window.FitBarcode)return null;
    for(const entry of [...S.templates,...S.entries.slice().reverse()])for(const item of entry.items||[]){
      const ref=item.source?.reference||'';
      if(!ref.startsWith('barcode:')||!item.nutritionBasis)continue;
      try{if(window.FitBarcode.sameCode(ref.slice(8),code))return C.clone(item);}catch(_){}
    }
    return null;
  }
  function barcodeRead(){
    if(!barcodeState)return;
    if($('#barcode-code')){const next=val('#barcode-code');if(next!==barcodeState.code){barcodeState.product=null;barcodeState.warning='';barcodeState.status='Barcode geändert. Bitte erneut suchen.';}barcodeState.code=next;}
    if($('#barcode-quantity'))barcodeState.quantity=val('#barcode-quantity');
  }
  function barcodeBody(){
    const b=barcodeState,p=b?.product;
    return `<div class="capture-form"><div class="notice info"><strong>Barcode fotografieren oder Nummer eingeben</strong><p>Das Bild wird nur auf deinem Gerät gelesen. Zur Produktsuche wird nur die Nummer an Open Food Facts geschickt. Menge und Tagebuch bleiben lokal.</p></div>
      <div class="capture-camera-actions"><label class="btn secondary" for="barcode-camera">${icon('camera')}Fotografieren<input class="sr-only" type="file" id="barcode-camera" accept="image/jpeg,image/png,image/webp,image/heic,image/heif" capture="environment"></label><label class="btn ghost" for="barcode-gallery">${icon('upload')}Bild auswählen<input class="sr-only" type="file" id="barcode-gallery" accept="image/jpeg,image/png,image/webp,image/heic,image/heif"></label></div>
      <div class="field"><label for="barcode-code">Barcode-Nummer (EAN-8, EAN-13, UPC-A)</label><input id="barcode-code" class="text-input" type="text" inputmode="numeric" autocomplete="off" maxlength="24" placeholder="Barcode-Ziffern" value="${esc(b.code)}"></div>
      <div class="button-row">${btn('Produkt suchen','barcode-lookup','primary','','search')}${p?btn('Online erneut prüfen','barcode-online','ghost small'):''}</div>
      <p class="small-text" role="status" aria-live="polite">${esc(b.status)}</p>
      ${b.warning?`<div class="notice warning"><p>${esc(b.warning)}</p></div>`:''}
      ${p?`<div class="barcode-result card"><span class="badge muted">${p.fromLocal?'Bereits lokal gespeichert':'Open Food Facts'}</span><h3>${esc(p.name)}</h3><p class="small-text">${esc([p.brand,p.packaging,'Barcode '+p.code].filter(Boolean).join(' · '))}</p><p class="hint">Angaben je 100 ${p.unit} · Bitte mit Verpackung vergleichen!</p><div class="capture-preview-values">${['kcal','protein','carbs','fat'].map(k=>`<div><span>${nutrientNames[k]}</span><strong>${fmt(p.nutrients[k],k==='kcal'?0:1)} <small>${k==='kcal'?'kcal':'g'}</small></strong></div>`).join('')}</div>
      ${field('Wie viel davon gegessen/getrunken ('+p.unit+')?','barcode-quantity',b.quantity,'text','inputmode="decimal" placeholder="z. B. 80"')}
      ${btn('Menge und Nährwerte prüfen','barcode-use','primary','','check')}</div>`:''}
      <div class="divider"></div><p class="fineprint">Produkt nicht gefunden? Du kannst die Etikettwerte selbst eintragen. Das Barcodefoto wird nicht gespeichert und nicht hochgeladen. Die kostenlose Bilderkennung benötigt unter Umständen beim ersten Laden Internet.</p>
      ${btn('Nährwerte selbst eingeben','barcode-manual','secondary','','edit')}</div>`;
  }
  async function barcodeLookup(force=false){
    barcodeRead();const B=window.FitBarcode;
    if(!B)throw Error('Barcode-Erkennung nicht verfügbar. Bitte FiTTool online neu laden.');
    const code=B.normalizeCode(barcodeState.code),token=++barcodeToken;
    barcodeState.code=code;barcodeState.product=null;barcodeState.status='Produktsuche läuft …';barcodeState.warning='';
    if(!force){
      const own=barcodeSaved(code);
      if(own){
        barcodeState.product={code,name:own.name,brand:'',packaging:'',unit:own.nutritionBasis.unit,nutrients:C.clone(own.nutritionBasis.nutrients),fromLocal:true,seed:own};
        barcodeState.status='Aus deinem verschlüsselten Tagebuch übernommen.';renderModal();return;
      }
    }
    renderModal();
    try{
      const data=await B.lookup(code);
      if(token!==barcodeToken||modal?.kind!=='barcode')return;
      barcodeState.product=data;
      barcodeState.status=data?'Produkt gefunden – Verpackungsangaben prüfen.':'Für diesen Barcode gibt es noch keinen Eintrag.';
      barcodeState.warning=data?.warnings?.join(' ')||'';
    }catch(err){
      if(token!==barcodeToken||modal?.kind!=='barcode')return;
      barcodeState.warning=err.message;barcodeState.status='Keine automatische Übernahme.';
    }
    renderModal();
  }
  function barcodeContinue(withProduct){
    barcodeRead();
    const b=barcodeState,B=window.FitBarcode,code=B.normalizeCode(b.code),p=withProduct?b.product:null;
    if(withProduct&&!p)throw Error('Bitte zuerst das Produkt nachschlagen.');
    let seed;
    if(p){
      seed=p.seed?{...C.clone(p.seed),id:C.uuid()}: {id:C.uuid(),name:p.name,estimated:false,source:{name:'Barcode · Open Food Facts',url:p.sourceURL||'https://world.openfoodfacts.org/product/'+encodeURIComponent(code),reference:'barcode:'+code,basis:'Originalangaben je 100 '+p.unit,retrievedAt:p.retrievedAt||new Date().toISOString()},nutritionBasis:{quantity:100,unit:p.unit,nutrients:C.clone(p.nutrients),preparation:'',rawText:''},consumedQuantity:{quantity:100,unit:p.unit},nutrients:C.clone(p.nutrients),grams:p.unit==='g'?100:null,notes:p.brand?'Marke: '+p.brand:'',assumptions:[]};
    }else{
      seed={id:C.uuid(),name:'',estimated:false,source:{name:'Barcode · eigene Angaben',url:'',reference:'barcode:'+code,basis:'Verpackung manuell geprüft'},nutritionBasis:{quantity:100,unit:'g',nutrients:captureEmptyNutrients(),preparation:'',rawText:''},consumedQuantity:{quantity:100,unit:'g'},grams:100,nutrients:captureEmptyNutrients(),assumptions:[]};
    }
    captureState=captureLabelState(seed);
    captureState.originEditor=b.fromEditor;
    if(b.quantity)captureState.quantity=b.quantity;
    captureState.messages=p?.warnings||[];
    barcodeReset();openModal('capture-label');
  }

  function captureModalSpec(kind){
    if(kind==='capture-discard')return {title:'Eingabe verlassen?',body:'<p class="dialog-content-note">Deine Änderungen in dieser Eingabemaske sind noch nicht übernommen. Möchtest du sie verwerfen?</p>',foot:btn('Weiter bearbeiten','capture-keep','secondary')+btn('Änderungen verwerfen','capture-discard-confirm','danger'),wide:false};
    if(!captureState)return null;
    if(kind==='capture-label')return {title:captureState.seed?.catalogId||captureState.backText?'Lebensmittel & Menge':'Nährwerttabelle erfassen',body:captureLabelBody(),foot:btn('Zurück','close-modal','secondary')+'<button type="submit" form="capture-label-form" class="btn primary">'+icon('check')+'Portion übernehmen</button>',wide:true};
    if(kind==='capture-text')return {title:'Schriftlich eingeben',body:captureTextBody(),foot:btn('Zurück','close-modal','secondary')+`<button type="submit" form="capture-text-form" class="btn primary" ${captureState.items.length?'':'disabled'}>${icon('check')}Mahlzeit prüfen</button>`,wide:true};
    return null;
  }
  function captureItemEdit(index){
    const item=draft?.items?.[index];if(!item?.nutritionBasis)return false;
    readDraft();captureState=captureLabelState(item,index);captureState.originEditor=true;openModal('capture-label');return true;
  }
  function captureLeave(){
    const s=captureState;
    if(s?.backText){captureState=s.backText;modal={kind:'capture-text',data:{}};modalError='';renderModal();return;}
    const returnToEditor=s?.originEditor;captureReset();
    if(returnToEditor){returnEditor();}else closeModal(true);
  }
  function captureClose(force=false){
    if(force){captureReset();return false;}
    if(modal?.kind==='capture-discard'){
      modal={kind:captureState?.type==='text'?'capture-text':'capture-label',data:{}};modalError='';renderModal();return true;
    }
    if(!['capture-label','capture-text'].includes(modal?.kind))return false;
    captureRead();
    if(captureState?.modified){openModal('capture-discard');}else captureLeave();
    return true;
  }
  async function captureAction(action,target){
    if(action==='entry-barcode'){
      const fromEditor=modal?.kind==='editor',fromChoose=modal?.kind==='choose-entry';
      if(fromEditor)readDraft();
      if(!fromEditor&&!fromChoose)newDraft('barcode');
      if(!draft)newDraft('barcode');
      const category=target?.dataset?.category||(fromChoose?draft?.category:null);
      if(C.CATEGORIES.includes(category))draft.category=category;
      if(!fromEditor)draft.source='barcode';
      barcodeState={code:'',quantity:'',product:null,status:'',warning:'',fromEditor};
      openModal('barcode');return true;
    }
    if(action==='barcode-lookup'||action==='barcode-online'){await barcodeLookup(action==='barcode-online');return true;}
    if(action==='barcode-use'){barcodeContinue(true);return true;}
    if(action==='barcode-manual'){barcodeContinue(false);return true;}
    if(action==='entry-label'||action==='entry-text'){
      const fromEditor=modal?.kind==='editor',fromChoose=modal?.kind==='choose-entry';
      if(fromEditor)readDraft();
      const category=target?.dataset?.category||(fromChoose?draft?.category:null);
      if(!fromEditor&&!fromChoose)newDraft(action==='entry-label'?'label':'text');
      if(!draft)newDraft(action==='entry-label'?'label':'text');
      if(C.CATEGORIES.includes(category))draft.category=category;
      if(!fromEditor)draft.source=action==='entry-label'?'label':'text';
      captureState=action==='entry-label'?captureLabelState():{type:'text',rawText:'',title:'',items:[],messages:[],reviewed:false,modified:false};captureState.originEditor=fromEditor;
      openModal(action==='entry-label'?'capture-label':'capture-text');return true;
    }
    if(action==='capture-keep'){modal={kind:captureState?.type==='text'?'capture-text':'capture-label',data:{}};modalError='';renderModal();return true;}
    if(action==='capture-discard-confirm'){captureLeave();return true;}
    if(!captureState)return false;
    if(action==='capture-remove-photo'){captureRead();captureState.photo=null;captureState.modified=true;captureState.reviewed=false;renderModal();return true;}
    if(action==='capture-parse-label'){
      captureRead();if(!captureState.rawText.trim())throw Error('Bitte zuerst den Text aus der Nährwerttabelle einfügen.');
      if(!window.FitIntake?.parseLabelText)throw Error('Der Textleser ist noch nicht verfügbar. Bitte die Etikettwerte direkt eingeben.');
      const parsed=window.FitIntake.parseLabelText(captureState.rawText);
      captureState.messages=parsed.warnings||[];
      if(parsed.ambiguous){captureState.messages.unshift('Mehrere mögliche Spalten erkannt. Die vorhandenen Felder wurden nicht überschrieben; bitte die richtige Spalte manuell übernehmen.');}
      else{
        C.NUTRIENTS.forEach(k=>{captureState.nutrients[k]=parsed.nutrients?.[k]==null?'':String(parsed.nutrients[k]);});captureState.kj='';
        const basis=parsed.basis||(parsed.quantity&&parsed.unit?{quantity:parsed.quantity,unit:parsed.unit}:null);
        if(basis){captureState.basisMode=basis.quantity===100&&basis.unit==='g'?'100g':basis.quantity===100&&basis.unit==='ml'?'100ml':basis.unit==='g'?'custom-g':basis.unit==='ml'?'custom-ml':'portion';captureState.basisQuantity=String(basis.quantity);}
      }
      captureState.modified=true;captureState.reviewed=false;renderModal();return true;
    }
    if(action==='capture-parse-text'){
      captureRead();if(!captureState.rawText.trim())throw Error('Bitte zuerst deine Mahlzeit beschreiben.');
      if(!window.FitIntake?.parseMealText)throw Error('Der Textleser ist noch nicht verfügbar. Die manuelle Erfassung funktioniert weiterhin.');
      const parsed=window.FitIntake.parseMealText(captureState.rawText,{foods:FOODS,ownItems:captureOwnItems()});
      captureState.items=(parsed.items||[]).map(it=>({...it,id:it.id||C.uuid()}));captureState.messages=parsed.warnings||[];
      if(!captureState.items.length)throw Error('Keine Lebensmittel erkannt. Schreibe pro Lebensmittel eine Menge und einen Namen.');
      if(!captureState.title)captureState.title=captureState.items.map(it=>it.name).join(' · ').slice(0,200);
      captureState.reviewed=false;captureState.modified=true;renderModal();return true;
    }
    if(action==='capture-text-edit'){
      captureRead();const index=Number(target.dataset.index),item=captureState.items[index];if(!item)throw Error('Dieses Lebensmittel wurde nicht gefunden.');
      const back=captureState;let seed=C.clone(item);
      if(!seed.nutritionBasis){const grams=seed.grams>0?seed.grams:null;seed.nutritionBasis={quantity:grams||1,unit:grams?'g':'portion',nutrients:seed.nutrients||captureEmptyNutrients(),preparation:'',rawText:seed.review?.raw||''};seed.consumedQuantity={quantity:grams||1,unit:grams?'g':'portion'};}
      captureState=captureLabelState(seed,index,back);openModal('capture-label');return true;
    }
    if(action==='capture-text-remove'){
      captureRead();captureState.items.splice(Number(target.dataset.index),1);captureState.reviewed=false;captureState.modified=true;renderModal();return true;
    }
    return false;
  }
  async function captureSubmit(formId,event){
    if(formId==='capture-label-form'||formId==='capture-label'){
      captureRead();if(!captureState.reviewed)throw Error('Bitte Werte und verzehrte Menge prüfen und bestätigen.');
      const item=captureMakeItem(captureState),s=captureState;
      if(s.backText){s.backText.items[s.index]=item;s.backText.reviewed=false;s.backText.modified=true;captureState=s.backText;modal={kind:'capture-text',data:{}};modalError='';renderModal();return true;}
      if(s.index>=0)draft.items[s.index]=item;else draft.items.push(item);
      if(!draft.title)draft.title=item.name;
      if(!draft.photo&&s.photo&&S.preferences.storePhotos)draft.photo=s.photo;
      dirty=true;captureReset();returnEditor();toast('Portion übernommen. Datum und Mahlzeit prüfen, dann speichern.');return true;
    }
    if(formId==='capture-text-form'||formId==='capture-text'){
      captureRead();if(!captureState.items.length)throw Error('Bitte zuerst Vorschläge erstellen.');if(!captureState.reviewed)throw Error('Bitte die vorgeschlagenen Lebensmittel prüfen und bestätigen.');
      const items=captureState.items.map(it=>C.nutritionItem(it));draft.items.push(...items);if(!draft.title)draft.title=(captureState.title||items.map(it=>it.name).join(' · ')).slice(0,200);
      draft.notes=(draft.notes?draft.notes+'\n':'')+'Schriftliche Angabe: '+captureState.rawText;dirty=true;captureReset();returnEditor();toast('Lebensmittel übernommen. Datum und Mahlzeit prüfen, dann speichern.');return true;
    }
    return false;
  }
  function captureInput(el){
    if(!el.closest?.('#capture-label-form, #capture-text-form'))return false;
    captureRead();captureState.modified=true;
    if(el.id!=='capture-reviewed'&&el.id!=='capture-text-reviewed'){
      captureState.reviewed=false;const box=$('#capture-reviewed')||$('#capture-text-reviewed');if(box)box.checked=false;
    }
    if(modal?.kind==='capture-label'&&$('#capture-preview'))$('#capture-preview').innerHTML=capturePreview();
    return true;
  }
  async function captureChange(el){
    if(!captureState)return false;
    if(el.id==='capture-camera'||el.id==='capture-gallery'){
      captureRead();const file=el.files?.[0];if(!file)return true;const generation=sessionVersion,active=captureState;
      const photo=await preparePhoto(file);if(generation!==sessionVersion||captureState!==active||modal?.kind!=='capture-label')return true;
      captureState.photo=photo;captureState.modified=true;captureState.reviewed=false;renderModal();return true;
    }
    if(el.id==='capture-own-product'){
      captureRead();if(el.value==='')return true;const item=captureState.ownItems[Number(el.value)];if(!item)return true;
      const previous=captureState;captureState=captureLabelState({...C.clone(item),id:C.uuid()},previous.index,previous.backText);captureState.originEditor=previous.originEditor;captureState.modified=true;renderModal();return true;
    }
    if(el.id==='capture-basis'){
      captureRead();if(['100g','100ml'].includes(captureState.basisMode))captureState.basisQuantity='100';else if(captureState.basisMode==='portion')captureState.basisQuantity='1';
      captureState.modified=true;captureState.reviewed=false;renderModal();return true;
    }
    if(el.closest?.('#capture-label-form, #capture-text-form')){captureInput(el);return true;}
    return false;
  }
