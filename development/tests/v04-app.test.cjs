'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const base=path.resolve(__dirname,'..');
async function app(){
 const handlers={},nodes={},stored=new Map();let clock='2027-01-20T12:00:00Z';
 const node=key=>nodes[key]||(nodes[key]={innerHTML:'',textContent:'',value:'',checked:false,style:{},dataset:{},focus(){},select(){},appendChild(){},remove(){},setAttribute(){},scrollIntoView(){}});
 const doc={hidden:false,body:node('body'),activeElement:node('active'),querySelector:node,querySelectorAll:()=>[],addEventListener:(k,fn)=>handlers[k]=fn,createElement:()=>node('created')};
 const sandbox={document:doc,navigator:{standalone:false},console,crypto:require('node:crypto').webcrypto,TextEncoder,TextDecoder,Uint8Array,URL,Blob,btoa,atob,setTimeout:()=>1,clearTimeout(){},setInterval:()=>1,qaClock:()=>clock,localStorage:{getItem:k=>stored.get(k)||null,setItem:(k,v)=>stored.set(k,v)}};
 sandbox.window=sandbox;sandbox.innerWidth=390;sandbox.matchMedia=()=>({matches:true});sandbox.addEventListener=()=>{};
 const ctx=vm.createContext(sandbox);
 vm.runInContext('const NativeDate=Date; Date=class extends NativeDate{constructor(...a){super(...(a.length?a:[qaClock()]));}static now(){return new NativeDate(qaClock()).getTime();}};',ctx);
 for(const name of ['core.js','vault.js','foods.js','intake.js'])vm.runInContext(fs.readFileSync(path.join(base,name),'utf8'),ctx);
 const source=fs.readFileSync(path.join(base,'app.js'),'utf8').replace('/* __DASHBOARD__ */',fs.readFileSync(path.join(base,'dashboard.part.js'),'utf8')).replace('/* __CAPTURE__ */',fs.readFileSync(path.join(base,'capture.part.js'),'utf8'));
 const marker='  render();\n  if(storageProblem)';assert.ok(source.includes(marker));
 vm.runInContext(source.replace(marker,`  globalThis.qa={state:()=>JSON.stringify(S),draft:()=>JSON.stringify(draft),capture:()=>JSON.stringify(captureState),modal:()=>modal?.kind,error:()=>modalError,date:()=>selectedDate,fixturePhoto(){photoTemp='data:image/jpeg;base64,VEVTVA==';renderModal();},replaceEntries(raw){S=C.emptyState();S.profile.goalHistory=[{effectiveFrom:'2020-01-01',kcal:2000}];for(const input of JSON.parse(raw))S=C.upsertEntry(S,C.createEntry(input));selectedDate=C.localDate();page='today';render();}};\n`+marker),ctx);
 const click=async(action,extra={})=>handlers.click({target:{closest:()=>({dataset:{action,...extra}})}});
 const fill=data=>{for(const [id,value] of Object.entries(data)){if(typeof value==='boolean')node('#'+id).checked=value;else node('#'+id).value=value==null?'':String(value);}};
 const submit=async(kind)=>handlers.submit({preventDefault(){},target:{closest:()=>({id:kind+'-form',dataset:{form:kind},querySelector:node})}});
 const state=()=>JSON.parse(sandbox.qa.state());
 const draft=()=>JSON.parse(sandbox.qa.draft());
 const capture=()=>JSON.parse(sandbox.qa.capture());
 const editor=overrides=>{const d=draft();fill({'entry-title':d.title,'entry-category':d.category,'entry-date':d.date,'entry-time':d.time,'entry-factor':d.portionFactor*100,'entry-notes':d.notes,'entry-assumptions':d.assumptions.join('\n'),'save-template':false,'template-name':d.title,...overrides});};
 const label=overrides=>{const s=capture();fill({'capture-name':s.name,'capture-basis':s.basisMode,'capture-reference':s.basisQuantity,'capture-quantity':s.quantity,'capture-preparation':s.preparation,'capture-raw':s.rawText,'capture-kj':s.kj,'capture-reviewed':true,...Object.fromEntries(['kcal','protein','fat','carbs','fiber','sugar','saturatedFat','salt'].map(k=>['capture-'+k,s.nutrients[k]])),...overrides});};
 const password=require('node:crypto').randomUUID();
 fill({'new-password':password,'confirm-password':password});await submit('setup');
 assert.equal(state().dataset,'personal');
 return {nodes,click,fill,submit,state,draft,capture,editor,label,qa:sandbox.qa,replace:entries=>sandbox.qa.replaceEntries(JSON.stringify(entries)),html:()=>node('#app').innerHTML,modalHtml:()=>node('#modal-root').innerHTML,clock:value=>{clock=value;}};
}
test('new diary and week render actual 2000-kcal remainder, overage, and unknown calorie states',async()=>{
 const a=await app();assert.match(a.html(),/data-page="week"/);assert.match(a.html(),/Nährwerttabelle/);
 const make=kcal=>[{date:'2027-01-20',time:'13:00',title:'UI Fixture',items:[{name:'Bekannte Portion',nutrients:{kcal}}]}];
 a.replace(make(1400));assert.match(a.html(),/Noch 600 kcal bis zu deinem Tagesziel/);
 a.replace(make(2150));assert.match(a.html(),/150 kcal über deinem Tagesziel/);
 a.replace(make(null));assert.match(a.html(),/Kalorien fehlen/);assert.doesNotMatch(a.html(),/Noch 2[.\s]000 kcal/);
 await a.click('nav',{page:'week'});assert.match(a.html(),/Aus 0 vollständig erfassten Tagen/);assert.match(a.html(),/Auswertung offen/);
 await a.click('nav',{page:'today'});await a.click('diary-view',{view:'meals'});assert.match(a.html(),/Frühstück hinzufügen/);assert.match(a.html(),/Abendessen hinzufügen/);
});
test('label workflow saves original basis and scales later edits without resetting date or category',async()=>{
 const a=await app();await a.click('open-day',{date:'2027-01-18'});await a.click('entry-label',{category:'Abendessen'});
 a.label({'capture-name':'Etikett Prüfprodukt','capture-quantity':'80','capture-kcal':'250','capture-protein':'10','capture-raw':'Nährwerte je 100 g\nEnergie 250 kcal\nEiweiß 10 g'});
 await a.submit('capture-label');assert.equal(a.qa.modal(),'editor');assert.equal(a.draft().items[0].nutrients.kcal,200);assert.equal(a.draft().items[0].nutrients.protein,8);
 a.editor({'entry-time':'22:15'});await a.submit('entry');let entry=a.state().entries.find(e=>e.title==='Etikett Prüfprodukt');assert.ok(entry);assert.equal(entry.date,'2027-01-18');assert.equal(entry.category,'Abendessen');assert.equal(entry.time,'22:15');
 await a.click('edit-meal',{id:entry.id});a.editor();await a.click('edit-item',{index:'0'});assert.equal(a.qa.modal(),'capture-label');assert.equal(a.capture().nutrients.kcal,'250');
 a.label({'capture-quantity':'120'});await a.submit('capture-label');a.editor();await a.submit('entry');entry=a.state().entries.find(e=>e.id===entry.id);
 assert.equal(entry.items[0].nutrients.kcal,300);assert.equal(entry.items[0].nutritionBasis.nutrients.kcal,250);assert.equal(entry.history.length,1);assert.equal(entry.history[0].snapshot.items[0].nutrients.kcal,200);assert.equal(entry.date,'2027-01-18');
});
test('written meal parses catalog quantities and requires review before transfer',async()=>{
 const a=await app();await a.click('entry-text',{category:'Frühstück'});
 a.fill({'capture-description':'150 g Joghurt, 40,5 g Haferflocken und eine Banane','capture-text-title':'Mein Textfrühstück','capture-text-reviewed':false});await a.click('capture-parse-text');
 assert.equal(a.capture().items.length,3);assert.equal(a.capture().items[0].grams,150);assert.equal(a.capture().items[1].grams,40.5);assert.equal(a.capture().items[2].grams,118);
 await a.submit('capture-text');assert.match(a.qa.error(),/prüfen/);assert.equal(a.qa.modal(),'capture-text');
 a.fill({'capture-text-reviewed':true});await a.submit('capture-text');assert.equal(a.qa.modal(),'editor');a.editor();await a.submit('entry');const entry=a.state().entries.find(e=>e.title==='Mein Textfrühstück');assert.ok(entry);assert.equal(entry.items.length,3);assert.equal(entry.category,'Frühstück');assert.match(entry.notes,/Schriftliche Angabe/);
});
test('unknown written food retains explicitly supplied grams when opened for correction',async()=>{
 const a=await app();await a.click('entry-text');a.fill({'capture-description':'150 g Drachenknolle','capture-text-title':'Unbekannt','capture-text-reviewed':false});await a.click('capture-parse-text');await a.click('capture-text-edit',{index:'0'});
 assert.equal(a.capture().quantity,'150');assert.equal(a.capture().basisQuantity,'150');assert.equal(a.capture().basisMode,'custom-g');a.label({'capture-kcal':'200','capture-reviewed':true});await a.submit('capture-label');assert.equal(a.qa.modal(),'capture-text');assert.equal(a.capture().items[0].grams,150);assert.equal(a.capture().items[0].nutrients.kcal,200);
});
test('pending photo is a reviewed open meal, never a zero-calorie record',async()=>{
 const a=await app();await a.click('photo',{category:'Mittagessen'});a.qa.fixturePhoto();a.fill({'photo-context':'Foto für die spätere Auswertung'});await a.click('save-photo-pending');assert.equal(a.qa.modal(),'editor');assert.equal(a.draft().items[0].nutrients.kcal,null);a.editor();await a.submit('entry');const entry=a.state().entries.find(e=>e.title==='Foto – Auswertung offen');assert.ok(entry?.photo);assert.equal(entry.category,'Mittagessen');assert.equal(entry.items[0].nutrients.kcal,null);assert.match(a.html(),/noch ohne vollständige Kalorien/);
});
