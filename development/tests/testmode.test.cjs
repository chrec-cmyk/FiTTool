'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const C=require('../core.js');
const V=require('../vault.js');
const OldC=require('./fixtures/v02/core.js');
const OldV=require('./fixtures/v02/vault.js');
const photo='data:image/jpeg;base64,VEVTVFBIT1RP';
const item={name:'Neutraler Prüfeintrag',nutrients:{kcal:123,protein:7,fat:3,carbs:17},source:{name:'Testfixture'}};
const entry=(date, extra={})=>C.createEntry({title:'Prüfmahlzeit',date,time:'12:00',items:[item],...extra});
const store=()=>{const map=new Map();return {getItem:k=>map.get(k)||null,setItem:(k,v)=>map.set(k,v),map};};
function populated(){
  let root=C.emptyState();root.profile.name='Prüfprofil';root.profile.kcalGoal=2100;
  root=C.upsertEntry(root,entry('2027-01-01',{title:'ECHT_BLEIBT'}));
  root=C.addWeight(root,{date:'2027-01-01',time:'07:00',kg:80,notes:'ECHTES_GEWICHT'});
  let trial=C.workspaceState(root,'test');
  let meal=entry('2026-12-19',{photo,notes:'TESTNOTIZ_LOESCHEN'});
  trial=C.upsertEntry(trial,meal);meal={...meal,photo:null,title:'Foto entfernt aber im Verlauf'};
  trial=C.upsertEntry(trial,meal);
  trial=C.saveTemplate(trial,trial.entries[0],'TESTVORLAGE_LOESCHEN');
  trial=C.addWeight(trial,{date:'2026-12-19',time:'08:00',kg:81,notes:'TESTGEWICHT_LOESCHEN'});
  trial=C.setDayComplete(trial,'2026-12-19',true);
  trial.measurements=[{id:'m-test',type:'Prüfwert',value:1,unit:'x',timestamp:'2026-12-19T10:00:00Z',notes:'TESTMESSWERT_LOESCHEN'}];
  return C.mergeWorkspace(root,trial,'test');
}
test('Vienna midnight selects tracking on Jan 1; leap/invalid date validation retained',()=>{
  assert.equal(C.recommendedWorkspace(C.localDate('2026-12-31T22:59:59Z')),'test');
  assert.equal(C.recommendedWorkspace(C.localDate('2026-12-31T23:00:00Z')),'tracking');
  assert.equal(C.recommendedWorkspace('2027-01-01'),'tracking');
  assert.throws(()=>C.recommendedWorkspace('2027-02-29'));
});
test('v1 records are retained on migration and not implicitly deleted/moved',()=>{
  const old=OldC.emptyState();old.entries=[OldC.createEntry({...entry('2026-12-19'),photo})];
  const next=C.validateState(old);
  assert.equal(next.schema,C.SCHEMA);
  assert.equal(next.entries[0].photo,photo);assert.equal(next.testData.entries.length,0);
  assert.equal(C.workspaceState(next,'tracking').entries.length,0);
  assert.equal(C.legacyTestSummary(next).entries,1);
  assert.throws(()=>OldC.validateState(next),/Datenversion/);
});
test('test and tracking totals, weights and templates remain separated even for identical calendar dates',()=>{
  let root=populated();
  let trial=C.workspaceState(root,'test');trial=C.upsertEntry(trial,entry('2027-01-01',{title:'JANUAR_TEST',items:[{...item,nutrients:{kcal:999}}]}));
  root=C.mergeWorkspace(root,trial,'test');
  const real=C.workspaceState(root,'tracking');
  assert.equal(C.daySummary(real,'2027-01-01').totals.kcal,123);
  assert.equal(C.daySummary(C.workspaceState(root,'test'),'2027-01-01').totals.kcal,999);
  assert.equal(real.weights.length,1);assert.equal(real.templates.length,0);
});
test('bulk deletion removes test photos in histories, notes, templates and measurements but preserves real data and shared settings',()=>{
  const root=populated(), before=C.clone(root);
  assert.equal(C.testDataSummary(root).photos,1);
  const cleared=C.clearTestData(root), encoded=JSON.stringify(cleared);
  assert.deepEqual(root,before);
  assert.equal(C.testDataSummary(cleared).total,0);
  for(const marker of [photo,'TESTNOTIZ_LOESCHEN','TESTVORLAGE_LOESCHEN','TESTGEWICHT_LOESCHEN','TESTMESSWERT_LOESCHEN'])assert.equal(encoded.includes(marker),false,marker);
  assert.deepEqual(cleared.entries,before.entries);assert.deepEqual(cleared.weights,before.weights);
  assert.deepEqual(cleared.profile,before.profile);assert.deepEqual(cleared.preferences,before.preferences);
  assert.equal(cleared.trackingStartDate,'2027-01-01');
});
test('saving either workspace preserves the other and legacy records',()=>{
  let root=populated();root=C.upsertEntry(root,entry('2026-12-18',{title:'LEGACY_BLEIBT'}));
  const tests=C.clone(root.testData);
  let real=C.workspaceState(root,'tracking');real=C.upsertEntry(real,entry('2027-01-02'));real.profile.heightCm=180;
  root=C.mergeWorkspace(root,real,'tracking');
  assert.deepEqual(root.testData,tests);assert.equal(root.entries.some(e=>e.title==='LEGACY_BLEIBT'),true);
  assert.equal(root.profile.heightCm,180);
  real=C.workspaceState(root,'tracking');real=C.upsertEntry(real,entry('2026-12-20'));
  assert.throws(()=>C.mergeWorkspace(root,real,'tracking'),/vor dem Trackingstart/);
});
test('legacy transfer is explicit, date bounded and preserves corrections and future real records',()=>{
  let root=populated();
  root=C.upsertEntry(root,entry('2026-12-20',{title:'ALT_TEST',photo}));
  root=C.addWeight(root,{date:'2026-12-20',time:'08:00',kg:82});
  const moved=C.moveLegacyToTest(root);
  assert.equal(C.legacyTestSummary(moved).total,0);
  assert.equal(moved.entries[0].title,'ECHT_BLEIBT');
  assert.equal(moved.testData.entries.some(e=>e.title==='ALT_TEST'&&e.photo===photo),true);
  const cleared=C.clearTestData(moved);assert.equal(cleared.entries[0].title,'ECHT_BLEIBT');
  assert.equal(root.entries.some(e=>e.title==='ALT_TEST'),true);
});
test('a test photo without nutritional analysis keeps all calories unknown',()=>{
  const e=entry('2026-12-19',{photo,items:[{name:'Foto ohne Auswertung',nutrients:{}}]});
  assert.equal(C.entryTotals(e).kcal,null);
});
test('new encrypted backups roundtrip both workspaces; old backups migrate and old app rejects new schema',async()=>{
  const root=populated(), backup=await V.exportBackup(root,'fixture-only-password');
  assert.equal(backup.includes('TESTNOTIZ'),false);
  assert.deepEqual(await V.importBackup(backup,'fixture-only-password'),C.validateState(root));
  await assert.rejects(OldV.importBackup(backup,'fixture-only-password'),/Datenversion/);
  const legacy=OldC.emptyState();legacy.entries=[OldC.createEntry(entry('2026-12-19',{photo}))];
  const oldBackup=await OldV.exportBackup(legacy,'fixture-only-password');
  const migrated=await V.importBackup(oldBackup,'fixture-only-password');
  assert.equal(migrated.entries[0].photo,photo);assert.equal(migrated.schema,C.SCHEMA);
});
test('encrypted clear persists after reopening with the same password and storage key',async()=>{
  const storage=store(),vault=new V.Vault(storage),root=populated();
  await vault.create('fixture-only-password',root);
  await vault.save(C.clearTestData(root));vault.lock();
  const reopened=await vault.unlock('fixture-only-password');
  assert.equal(C.testDataSummary(reopened).total,0);assert.equal(reopened.entries[0].title,'ECHT_BLEIBT');
  assert.equal(storage.map.size,1);assert.equal(storage.map.has('fittool.v1.vault'),true);
});
