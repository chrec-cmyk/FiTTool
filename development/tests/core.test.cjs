'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const Core = require('../core.js');
const VaultApi = require('../vault.js');

const makeItem = (overrides = {}) => ({
  id: Core.uuid(), name: 'Testlebensmittel', grams: 120,
  nutrients: {kcal: 200, protein: 10, fat: 4, carbs: 30, fiber: null, sugar: 2, saturatedFat: 1, salt: 0.3},
  source: {name: 'Prüfquelle', url: 'https://example.test/food', reference: 'Test1', basis: 'Werte für diese Portion'},
  assumptions: ['Testannahme'], ...overrides
});
const makeEntry = (overrides = {}) => Core.createEntry({
  title: 'Testmahlzeit', date: '2026-12-13', time: '12:00', category: 'Mittagessen',
  items: [makeItem()], notes: 'Eine Notiz mit Umlauten: äöüß.', source: 'manual', ...overrides
});
const memoryStorage = () => {
  const map = new Map();
  return {getItem: (key) => map.has(key) ? map.get(key) : null, setItem: (key, value) => map.set(key, value), removeItem: (key) => map.delete(key), map};
};

test('Vienna date boundaries, DST and invalid calendar dates', () => {
  assert.equal(Core.localDate('2026-12-12T23:30:00Z'), '2026-12-13');
  assert.equal(Core.localTime('2026-12-12T23:30:00Z'), '00:30');
  assert.equal(Core.localDate('2026-07-12T22:30:00Z'), '2026-07-13');
  assert.equal(Core.localTime('2026-07-12T22:30:00Z'), '00:30');
  assert.equal(Core.shiftDate('2024-02-28', 1), '2024-02-29');
  assert.equal(Core.shiftDate('2026-03-29', 1), '2026-03-30');
  assert.equal(Core.validDate('2026-02-29'), false);
  assert.throws(() => makeEntry({date: '2026-02-30'}), /Kalenderdatum/);
});

test('nutrition totals scale portions and preserve unknown values', () => {
  const entry = makeEntry({portionFactor: 0.75, items: [makeItem(), makeItem({nutrients: {kcal: 100, protein: null, fat: 2, carbs: 20, fiber: 5}})]});
  const total = Core.entryTotals(entry);
  assert.equal(total.kcal, 225);
  assert.equal(total.fat, 4.5);
  assert.equal(total.protein, null);
  assert.equal(total.known.protein, 7.5);
  assert.deepEqual(total.completeness.protein, {knownCount: 1, totalCount: 2, complete: false});
  assert.equal(total.fiber, null);
  assert.equal(total.known.fiber, 3.75);
  assert.equal(Core.itemsTotals([]).kcal, null);
  assert.equal(Core.itemsTotals([]).known.kcal, 0);
});

test('empty, partial and confirmed days are distinct; missing days are not zeros in averages', () => {
  let state = Core.emptyState();
  assert.equal(Core.daySummary(state, '2026-12-13').status, 'empty');
  assert.throws(() => Core.setDayComplete(state, '2026-12-13', true), /mindestens eine/);
  state = Core.upsertEntry(state, makeEntry());
  assert.equal(Core.daySummary(state, '2026-12-13').status, 'partial');
  state = Core.setDayComplete(state, '2026-12-13', true);
  assert.equal(Core.daySummary(state, '2026-12-13').status, 'complete');
  state = Core.upsertEntry(state, makeEntry({date: '2026-12-12', items: [makeItem({nutrients: {kcal: 400}})]}));
  const report = Core.periodSummary(state, '2026-12-07', '2026-12-13');
  assert.equal(report.recordedDays, 2);
  assert.equal(report.completeDays, 1);
  assert.equal(report.averages.kcal, 300);
  assert.equal(report.averageCounts.kcal, 2);
  assert.equal(report.averageCounts.protein, 1);
  assert.equal(Core.periodSummary(state, '2026-12-07', '2026-12-13', {completeOnly: true}).averages.kcal, 200);
});

test('editing moves invalidation to both days and keeps immutable history', () => {
  const original = makeEntry({analysisId: 'ana123', analysisProvider: 'Testdienst', uncertainty: 'Ölmenge unbekannt', question: 'Sauce?', corrections: ['Portion angepasst']});
  let state = Core.upsertEntry(Core.emptyState(), original);
  state = Core.setDayComplete(state, '2026-12-13', true);
  state = Core.upsertEntry(state, makeEntry({date: '2026-12-12'}));
  state = Core.setDayComplete(state, '2026-12-12', true);
  const old = Core.clone(state);
  const edited = Core.clone(original); edited.date = '2026-12-12'; edited.portionFactor = 0.5; edited.notes = 'Geändert';
  const next = Core.upsertEntry(state, edited);
  assert.equal(next.entries.length, 2);
  assert.equal(next.days['2026-12-12'].complete, false);
  assert.equal(next.days['2026-12-13'].complete, false);
  assert.deepEqual(state, old);
  const found = next.entries.find((e) => e.id === original.id);
  assert.equal(Core.entryTotals(found).kcal, 100);
  assert.equal(found.history.length, 1);
  assert.equal(found.history[0].snapshot.portionFactor, 1);
  assert.equal(found.history[0].snapshot.analysisId, 'ana123');
  assert.equal(found.history[0].snapshot.question, 'Sauce?');
});

test('repeat and template snapshots remain independent; identical id never appends duplicate', () => {
  const entry = makeEntry();
  let state = Core.upsertEntry(Core.emptyState(), entry);
  state = Core.upsertEntry(state, entry);
  assert.equal(state.entries.length, 1);
  state = Core.saveTemplate(state, entry, 'Mein Frühstück');
  const template = state.templates[0];
  const repeated = Core.templateEntry(template, {date: '2026-12-14', time: '07:30'});
  repeated.items[0].nutrients.kcal = 999;
  repeated.portionFactor = 0.5;
  assert.equal(template.items[0].nutrients.kcal, 200);
  assert.equal(state.entries[0].items[0].nutrients.kcal, 200);
  assert.notEqual(repeated.id, template.id);
  assert.equal(repeated.history.length, 0);
  assert.equal(repeated.source, 'template');
  state = Core.upsertEntry(state, repeated);
  assert.equal(state.entries.length, 2);
  state = Core.deleteEntry(state, repeated.id);
  assert.equal(state.entries.length, 1);
});

test('analysis is strict passive JSON; missing nutrients stay unknown; no guessing on malformed input', () => {
  const analysis = {schema: 'fittool-analysis-v1', title: 'Gemüse', items: [{name: 'Gemüse', grams: null, nutrients: {kcal: 50}}], assumptions: ['Geschätzt'], uncertainty: 'Portionshöhe unbekannt', question: 'Mit Öl?'};
  const parsed = Core.parseAnalysis('```json\n' + JSON.stringify(analysis) + '\n```');
  assert.equal(parsed.items[0].nutrients.protein, null);
  assert.equal(parsed.question, 'Mit Öl?');
  assert.ok(parsed.analysisId);
  assert.throws(() => Core.parseAnalysis('Das Essen hat 300 kcal'), /kein gültiges JSON/);
  assert.throws(() => Core.parseAnalysis(JSON.stringify({...analysis, items: []})), /keine Lebensmittel/);
  assert.throws(() => Core.parseAnalysis('{"schema":"fittool-analysis-v1","__proto__":{"polluted":true}}'), /Unsicherer/);
  assert.throws(() => makeEntry({items: [makeItem({source: {url: 'javascript:alert(1)'}})]}), /Quellenadressen/);
  assert.throws(() => makeEntry({items: [makeItem({nutrients: {kcal: -50}})]}), /erlaubten Bereichs/);
  assert.throws(() => makeEntry({id: 'bad" autofocus onfocus="alert(1)'}), /unzulässige Zeichen/);
  assert.throws(() => Core.addWeight(Core.emptyState(), {id: 'bad<svg>', kg: 80}), /unzulässige Zeichen/);
  assert.equal({}.polluted, undefined);
});

test('all snapshot metadata survive state validation; duplicated IDs and unknown versions are rejected', () => {
  let state = Core.upsertEntry(Core.emptyState(), makeEntry({photo: 'data:image/jpeg;base64,YQ==', corrections: ['Korrektur'] }));
  state = Core.saveTemplate(state, state.entries[0], 'Vorlage');
  state = Core.addWeight(state, {date: '2026-12-13', time: '08:00', kg: 80.4, notes: 'Morgens'});
  state.profile.heightCm = 177; state.profile.kcalGoal = 2100; state.profile.notes = 'Persönliche Notiz';
  state = Core.validateState(state);
  assert.deepEqual(Core.validateState(JSON.parse(JSON.stringify(state))), state);
  assert.throws(() => Core.validateState({...state, schema: 'fittool-state-v999'}), /Datenversion/);
  assert.throws(() => Core.validateState({...state, entries: [state.entries[0], state.entries[0]]}), /Doppelte/);
  assert.throws(() => Core.validateState({...state, dataset: 'mixed'}), /Datenbereich/);
  assert.equal(Core.validateState({...state, dataset: 'example'}).dataset, 'example');
});

test('weight series keeps gaps and distinguishes observations from seven-day mean', () => {
  let state = Core.emptyState();
  state = Core.addWeight(state, {date: '2026-12-11', time: '07:00', kg: 81});
  state = Core.addWeight(state, {date: '2026-12-13', time: '07:00', kg: 80});
  const series = Core.weightSeries(state, '2026-12-11', '2026-12-13');
  assert.equal(series[0].trend, null);
  assert.equal(series[1].kg, null);
  assert.equal(series[1].trend, null);
  assert.equal(series[2].kg, 80);
  assert.equal(series[2].trend, 80.5);
  assert.equal(series[2].trendCount, 2);
});

test('encrypted vault survives new instance/reload and never persists plaintext', async () => {
  const storage = memoryStorage();
  const vault = new VaultApi.Vault(storage);
  const password = 'Test-Passwort-2026';
  const state = Core.upsertEntry(Core.emptyState(), makeEntry());
  await vault.create(password, state);
  assert.equal(vault.exists(), true);
  assert.equal(vault.isUnlocked, true);
  const raw = storage.getItem(VaultApi.STORAGE_KEY);
  assert.equal(raw.includes('Testmahlzeit'), false);
  assert.equal(raw.includes(password), false);
  assert.equal(raw.includes('Eine Notiz'), false);
  const reopened = new VaultApi.Vault(storage);
  const loaded = await reopened.unlock(password);
  assert.deepEqual(loaded, state);
  vault.lock();
  assert.equal(vault.isUnlocked, false);
  await assert.rejects(() => vault.save(state), /gesperrt/);
  await assert.rejects(() => new VaultApi.Vault(storage).unlock('Falsches-Passwort'), /Passwort stimmt nicht/);
  await assert.rejects(() => new VaultApi.Vault(storage).create(password, state), /bereits vorhanden/);
});

test('complete encrypted backup roundtrip includes notes, correction history, photos, templates, goals and weights', async () => {
  const password = 'Ein-Anderes-Passwort';
  let state = Core.upsertEntry(Core.emptyState(), makeEntry({photo: 'data:image/jpeg;base64,YQ==', analysisId: 'abc', uncertainty: 'Unsicher', question: 'Öl?'}));
  const edited = Core.clone(state.entries[0]); edited.portionFactor = 0.75; edited.corrections = ['Nur 3/4 gegessen'];
  state = Core.upsertEntry(state, edited);
  state = Core.saveTemplate(state, edited, 'Mein Gericht');
  state = Core.addWeight(state, {date: '2026-12-13', time: '07:15', kg: 82.3, notes: 'Test'});
  state = Core.setDayComplete(state, '2026-12-13', true);
  state.profile.kcalGoal = 2200; state.profile.heightCm = 179;
  state.preferences.autoLockMinutes = 5;
  const backup = await VaultApi.exportBackup(state, password);
  assert.equal(VaultApi.inspectBackup(backup).encrypted, true);
  assert.equal(backup.includes('Mein Gericht'), false);
  const restored = await VaultApi.importBackup(backup, password);
  assert.deepEqual(restored, state);
  await assert.rejects(() => VaultApi.importBackup(backup, 'Falsches-Passwort'), /Passwort stimmt nicht/);
  const envelope = JSON.parse(backup); envelope.data = (envelope.data[0] === 'A' ? 'B' : 'A') + envelope.data.slice(1);
  await assert.rejects(() => VaultApi.importBackup(JSON.stringify(envelope), password), /beschädigt/);
  const header = JSON.parse(backup); header.createdAt = '2026-12-01T00:00:00Z';
  await assert.rejects(() => VaultApi.importBackup(JSON.stringify(header), password), /beschädigt/);
  assert.throws(() => VaultApi.inspectBackup(JSON.stringify({...JSON.parse(backup), iterations: 1000000000})), /Einstellungen/);
});

test('quota failure keeps the previously saved vault and does not advance in-memory revision', async () => {
  const storage = memoryStorage(); const vault = new VaultApi.Vault(storage);
  const state = await vault.create('Test-Passwort-2026');
  const raw = storage.getItem(VaultApi.STORAGE_KEY);
  storage.setItem = () => { throw new Error('QuotaExceeded'); };
  await assert.rejects(() => vault.save(Core.upsertEntry(state, makeEntry())), /zuvor gespeicherte Stand/);
  assert.equal(storage.getItem(VaultApi.STORAGE_KEY), raw);
  assert.equal(vault.changedExternally(), false);
});

test('another window edit is rejected; a pending lock cannot leak a new saved state', async () => {
  const storage = memoryStorage(); const first = new VaultApi.Vault(storage); const second = new VaultApi.Vault(storage);
  const state = await first.create('Test-Passwort-2026');
  const loaded = await second.unlock('Test-Passwort-2026');
  await first.save(Core.upsertEntry(state, makeEntry()));
  assert.equal(second.changedExternally(), true);
  await assert.rejects(() => second.save(loaded), /anderen Fenster/);
  const raw = storage.getItem(VaultApi.STORAGE_KEY);
  const pending = first.save(Core.upsertEntry(state, makeEntry({title: 'Noch nicht gespeichert'})));
  first.lock();
  await assert.rejects(() => pending, /inzwischen gesperrt/);
  assert.equal(storage.getItem(VaultApi.STORAGE_KEY), raw);
});

test('example provenance survives reuse and cannot enter a personal imported state', () => {
  let state = Core.emptyState(); state.dataset = 'example';
  const sample = makeEntry({source: 'example', analysisId: 'original-analysis', corrections: ['Portion berichtigt']});
  state = Core.upsertEntry(state, sample);
  state = Core.saveTemplate(state, sample, 'Beispielvorlage');
  const template = state.templates[0];
  assert.equal(template.source, 'template');
  assert.equal(template.example, true);
  assert.equal(template.originAnalysisId, 'original-analysis');
  assert.deepEqual(template.corrections, ['Portion berichtigt']);
  const personal = Core.emptyState(); personal.templates.push(template);
  assert.throws(() => Core.validateState(personal), /Beispieldaten/);
  const weightState = Core.addWeight(state, {kg: 80, source: 'example'});
  assert.equal(weightState.weights[0].example, true);
  assert.throws(() => Core.validateState({...weightState, dataset: 'personal', entries: [], templates: []}), /Beispieldaten/);
});

test('pending instance backup/restore operations are invalidated by locking', async () => {
  const vault = new VaultApi.Vault(memoryStorage());
  const password = 'Test-Passwort-2026';
  const state = Core.emptyState();
  const pendingExport = vault.exportBackup(state, password); vault.lock();
  await assert.rejects(() => pendingExport, /inzwischen gesperrt/);
  const backup = await VaultApi.exportBackup(state, password);
  const pendingImport = vault.importBackup(backup, password); vault.lock();
  await assert.rejects(() => pendingImport, /inzwischen gesperrt/);
});
