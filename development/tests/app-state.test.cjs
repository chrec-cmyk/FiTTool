'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const path=require('node:path'),base=path.resolve(__dirname,'..');
test('live diary isolates archived data on restore, save, backup, lock and day rollover',async()=>{
  const handlers={},nodes={},stored=new Map(),values={};let clock='2026-12-31T23:00:00Z';
  const node=key=>nodes[key]||(nodes[key]={innerHTML:'',value:'',checked:false,style:{},dataset:{},focus(){},appendChild(){},remove(){},setAttribute(){},scrollIntoView(){}});
  const doc={hidden:false,body:node('body'),activeElement:node('active'),querySelector:s=>s in values?{value:values[s]}:node(s),querySelectorAll:()=>[],addEventListener:(k,fn)=>handlers[k]=fn,createElement:()=>node('created')};
  const sandbox={document:doc,navigator:{standalone:false},console,crypto:require('node:crypto').webcrypto,TextEncoder,TextDecoder,Uint8Array,URL,Blob,btoa,atob,setTimeout:()=>1,clearTimeout(){},setInterval:()=>1,qaClock:()=>clock,localStorage:{getItem:k=>stored.get(k)||null,setItem:(k,v)=>stored.set(k,v)}};
  sandbox.window=sandbox;sandbox.innerWidth=390;sandbox.matchMedia=()=>({matches:true});sandbox.addEventListener=()=>{};
  const ctx=vm.createContext(sandbox);
  vm.runInContext('const NativeDate=Date; Date=class extends NativeDate{constructor(...a){super(...(a.length?a:[qaClock()]));}static now(){return new NativeDate(qaClock()).getTime();}};',ctx);
  for(const name of ['core.js','vault.js','foods.js','intake.js'])vm.runInContext(fs.readFileSync(path.join(base,name),'utf8'),ctx);
  const source=fs.readFileSync(path.join(base,'app.js'),'utf8').replace('/* __DASHBOARD__ */',fs.readFileSync(path.join(base,'dashboard.part.js'),'utf8')).replace('/* __CAPTURE__ */',fs.readFileSync(path.join(base,'capture.part.js'),'utf8'));
  const marker='  render();\n  if(storageProblem)';assert.ok(source.includes(marker));
  const instrumented=source.replace(marker,`
    globalThis.qa={
      root:()=>JSON.stringify(fullState),view:()=>JSON.stringify(S),date:()=>selectedDate,roll:checkTrackingDate,
      modal:()=>modal?.kind, draftOpen:()=>!!draft,
      async oldBackup(){
        const entry=(date,title,kcal)=>C.createEntry({date,time:'12:00',title,items:[{name:'Prüfwert',nutrients:{kcal}}]});
        const data=C.emptyState();
        data.entries.push(entry('2026-12-31','PRE_START',300),entry('2027-01-01','REAL_RECORD',230));
        data.testData.entries.push(entry('2027-01-01','ARCHIVED_RECORD',999));
        data.testData.weights.push({date:'2027-01-01',time:'09:15',kg:95});
        return V.exportBackup(data,'fixture-only-password');
      },
      async add(date,title){
        const e=C.createEntry({date,time:'12:00',title,photo:'data:image/jpeg;base64,VEVTVA==',items:[{name:'Prüfwert',nutrients:{kcal:100}}]});
        return commit(C.upsertEntry(S,e));
      },
      async backup(){return JSON.stringify(await V.importBackup(modal.data.result,'fixture-only-password'));}
    };
  `+marker);
  vm.runInContext(instrumented,ctx);
  const click=async(action,extra={})=>handlers.click({target:{closest:()=>({dataset:{action,...extra}})}});
  const submit=async(kind)=>{const form={dataset:{form:kind},querySelector:s=>({value:values[s]||''})};await handlers.submit({preventDefault(){},target:{closest:()=>form}});};
  const page=()=>nodes['#app'].innerHTML, view=()=>JSON.parse(sandbox.qa.view()), root=()=>JSON.parse(sandbox.qa.root());
  assert.match(page(),/Tagebuch anlegen/);assert.doesNotMatch(page(),/Beispielansicht|Porridge|Testbereich|TESTMODUS/);
  assert.equal(stored.size,0);
  values['#new-password']=values['#confirm-password']='fixture-only-password';
  await submit('setup');
  assert.equal(sandbox.qa.date(),'2027-01-01');
  assert.deepEqual(view().entries,[]);assert.deepEqual(view().weights,[]);
  assert.doesNotMatch(page(),/Beispielansicht|Porridge|Testbereich|TESTMODUS/);
  await click('prev-day');assert.equal(sandbox.qa.date(),'2027-01-01');
  const old=await sandbox.qa.oldBackup();
  await click('restore');values['#restore-password']='fixture-only-password';
  node('#backup-file').files=[{size:old.length,text:async()=>old}];
  await submit('restore');assert.equal(sandbox.qa.modal(),'restore-preview');
  assert.equal(view().entries.length,0);
  await click('confirm-restore');
  assert.equal(view().entries.length,1);assert.equal(view().entries[0].title,'REAL_RECORD');
  assert.equal(view().weights.length,0);
  assert.match(page(),/230 kcal/);assert.doesNotMatch(page(),/ARCHIVED_RECORD|PRE_START|999 kcal/);
  await click('nav',{page:'week'});assert.match(page(),/230/);assert.doesNotMatch(page(),/999 kcal/);
  await click('nav',{page:'profile'});assert.match(page(),/Archivierte Daten/);
  assert.doesNotMatch(page(),/Zum Testbereich|data-action="workspace"/);
  await click('nav',{page:'today'});
  await click('workspace',{workspace:'test'});await click('example');
  assert.equal(view().entries[0].title,'REAL_RECORD');
  assert.equal(await sandbox.qa.add('2027-01-01','NEW_RECORD'),true);
  assert.equal(root().testData.entries.length,1);
  assert.equal(root().entries.length,3);
  assert.equal(root().entries.at(-1).title,'NEW_RECORD');
  await click('backup');values['#backup-password']=values['#backup-confirm']='fixture-only-password';await submit('backup');
  const backup=JSON.parse(await sandbox.qa.backup());
  assert.equal(backup.testData.entries[0].title,'ARCHIVED_RECORD');
  assert.equal(backup.testData.weights[0].kg,95);
  assert.equal(backup.entries[0].title,'PRE_START');
  assert.equal(backup.entries.at(-1).title,'NEW_RECORD');
  await click('close-modal');
  await click('lock');assert.doesNotMatch(page(),/NEW_RECORD|Beispielansicht|ARCHIVED_RECORD/);
  values['#unlock-password']='fixture-only-password';await submit('unlock');
  assert.equal(view().entries.length,2);
  assert.equal(root().testData.entries.length,1);
  await click('manual');assert.equal(sandbox.qa.draftOpen(),true);
  clock='2027-01-01T23:00:00Z';sandbox.qa.roll();assert.equal(sandbox.qa.date(),'2027-01-01');
  await click('close-modal');sandbox.qa.roll();assert.equal(sandbox.qa.date(),'2027-01-02');
  await click('clear-tests');await click('close-modal');assert.equal(root().testData.entries.length,1);
  await click('clear-tests');await click('confirm-clear-tests');
  assert.equal(root().testData.entries.length,0);assert.equal(view().entries.length,2);
  assert.equal(root().entries[0].title,'PRE_START');
  assert.equal(stored.size,1);assert.doesNotMatch([...stored.values()][0],/REAL_RECORD|NEW_RECORD/);

});

// Include the meal-link integration suite in the existing app-state CI target.
require("./meal-link.cjs");
