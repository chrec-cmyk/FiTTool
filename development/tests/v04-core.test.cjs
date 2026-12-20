'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../core.js');
const V = require('../vault.js');
const C03 = require('../../fittool-testmode/core.js');

const PHOTO = 'data:image/jpeg;base64,TEFCRUxQSE9UTw==';
const label = (extra = {}) => C.nutritionItem({
  name: 'Etikettprodukt',
  nutritionBasis: {quantity: 100, unit: 'g', nutrients: {kcal: 250, protein: 10, carbs: 35, fat: 5}, preparation: 'unzubereitet', rawText: 'je 100 g: 250 kcal; Eiweiß 10 g'},
  consumedQuantity: {quantity: 80, unit: 'g'},
  estimated: false, labelPhoto: PHOTO, source: {name: 'Nährwerttabelle'}, ...extra
});
const meal = (day, items = [label()], extra = {}) => C.createEntry({date: day, time: '12:00', category: 'Mittagessen', source: 'label', title: 'Etikett-Mahlzeit', items, ...extra});
const confirmed = (state, day, today = day) => C.setDayComplete(state, day, true, {today});

test('label quantities always calculate from original values without rounded-portion drift', () => {
  const first = label();
  assert.equal(first.nutrients.kcal, 200);
  assert.equal(first.nutrients.protein, 8);
  assert.equal(first.nutrients.fiber, null);
  assert.equal(first.grams, 80);
  const second = C.rescaleItem(first, 33.3);
  assert.equal(second.nutrients.kcal, 83.25);
  const third = C.rescaleItem(second, {quantity: 80, unit: 'g'});
  assert.deepEqual(third, first);
  assert.equal(first.consumedQuantity.quantity, 80);
  assert.equal(third.nutritionBasis.rawText, 'je 100 g: 250 kcal; Eiweiß 10 g');
  assert.equal(third.labelPhoto, PHOTO);
  const fourth = C.rescaleItem({...third, nutrients: {kcal: 999}}, 80);
  assert.equal(fourth.nutrients.kcal, 200);
  assert.equal(C.entryTotals(meal('2026-12-20', [first], {portionFactor: .5})).kcal, 100);
});

test('units and reference sizes are explicit; no silent grams/milliliter conversion', () => {
  assert.throws(() => C.rescaleItem(label(), {quantity: 80, unit: 'ml'}), /dieselbe Einheit/);
  assert.throws(() => label({nutritionBasis: {quantity: 0, unit: 'g', nutrients: {kcal: 1}}}), /größer als null/);
  assert.throws(() => label({consumedQuantity: {quantity: -1, unit: 'g'}}), /Bereichs/);
  const drink = label({nutritionBasis: {quantity: 100, unit: 'ml', nutrients: {kcal: 40}}, consumedQuantity: {quantity: 250, unit: 'ml'}});
  assert.equal(drink.nutrients.kcal, 100);
  assert.equal(drink.grams, null);
  const portion = label({nutritionBasis: {quantity: 1, unit: 'portion', nutrients: {kcal: 120}}, consumedQuantity: {quantity: 1.5, unit: 'portion'}});
  assert.equal(portion.nutrients.kcal, 180);
  assert.equal(portion.grams, null);
  assert.throws(() => C.nutritionItem({name: 'Unklar', consumedQuantity: {quantity: 80, unit: 'g'}}), /Nährwertbasis/);
});

test('v2 migration preserves originals, separate test data and unknown meal times', () => {
  let old = C03.emptyState();
  old.profile.kcalGoal = 2200;
  old.profile.name = 'Prüfprofil';
  old.entries = [C03.createEntry({date: '2027-01-01', time: '12:00', title: 'Regulär', items: [{name: 'Essen', nutrients: {kcal: 500}}]})];
  old.testData.entries = [C03.createEntry({date: '2026-12-20', time: '09:00', title: 'Testfoto', photo: PHOTO, items: [{name: 'Test', nutrients: {}}]})];
  delete old.entries[0].time;
  const original = C.clone(old), migrated = C.validateState(old);
  assert.deepEqual(old, original);
  assert.equal(migrated.schema, 'fittool-state-v3');
  assert.equal(migrated.entries[0].time, '');
  assert.equal(migrated.testData.entries[0].photo, PHOTO);
  assert.equal(migrated.profile.kcalGoal, 2000);
  assert.equal(migrated.profile.legacyKcalGoal, 2200);
  assert.equal(C.goalForDate(migrated, '2026-12-19'), null);
  assert.equal(C.goalForDate(migrated, '2026-12-20'), 2000);
  assert.equal(C.workspaceState(migrated, 'tracking').entries.length, 1);
  assert.equal(C.workspaceState(migrated, 'test').entries.length, 1);
  assert.throws(() => C03.validateState(migrated), /Datenversion/);
});

test('goal changes are dated, do not reset on reload and preserve unrelated profile fields', () => {
  let state = C.emptyState();
  assert.equal(state.profile.kcalGoal, 2000);
  state = C.updateProfile(state, {name: 'Christian', kcalGoal: 1900}, {effectiveFrom: '2027-01-02'});
  assert.equal(C.goalForDate(state, '2027-01-01'), 2000);
  assert.equal(C.goalForDate(state, '2027-01-02'), 1900);
  state = C.validateState(JSON.parse(JSON.stringify(state)));
  assert.equal(C.goalForDate(state, '2027-01-02'), 1900);
  const history = C.clone(state.profile.goalHistory);
  state = C.updateProfile(state, {notes: 'Notiz', heightCm: 178});
  assert.deepEqual(state.profile.goalHistory, history);
  assert.equal(state.profile.name, 'Christian');
  state = C.setGoal(state, 1950, '2027-01-02');
  assert.equal(state.profile.goalHistory.filter(g => g.effectiveFrom === '2027-01-02').length, 1);
  assert.equal(C.goalForDate(state, '2027-01-02'), 1950);
});

test('missing calories block confirmation while missing individual nutrients remain distinguishable', () => {
  let state = C.upsertEntry(C.emptyState(), meal('2026-12-20', [{name: 'Foto ohne Auswertung', nutrients: {}}]));
  assert.throws(() => C.setDayComplete(state, '2026-12-20', true), /Kalorienwerte/);
  state.days['2026-12-20'] = {complete: true, updatedAt: '2026-12-20T08:00:00Z'};
  assert.equal(C.daySummary(state, '2026-12-20').confirmed, false);
  const current = state.entries[0];
  state = C.upsertEntry(state, {...current, items: [{name: 'Kalorien bekannt', nutrients: {kcal: 200}}]});
  state = confirmed(state, '2026-12-20');
  const day = C.daySummary(state, '2026-12-20');
  assert.equal(day.confirmed, true);
  assert.equal(day.totals.kcal, 200);
  assert.equal(day.totals.protein, null);
  state = C.upsertEntry(state, {...state.entries[0], time: '13:00'});
  assert.equal(C.daySummary(state, '2026-12-20').confirmed, false);
});

test('future day confirmation rejects only confirmation and leaves future entry editing available', () => {
  const state = C.upsertEntry(C.emptyState(), meal('2027-01-01'));
  assert.equal(state.entries.length, 1);
  assert.throws(() => C.setDayComplete(state, '2027-01-01', true, {today: '2026-12-20'}), /zukünftiger Tag/);
  assert.equal(C.setDayComplete(state, '2027-01-01', false).days['2027-01-01'].complete, false);
});

test('new-year week uses Monday, clips start/future days and counts each nutrient separately', () => {
  let state = C.emptyState();
  for (const [day, kcal, protein] of [['2026-12-31', 3000, 100], ['2027-01-01', 1800, 90], ['2027-01-02', 2000, null], ['2027-01-03', 5000, 120]]) {
    state = C.upsertEntry(state, meal(day, [{name: day, nutrients: {kcal, protein}}]));
    state = confirmed(state, day, '2027-01-03');
  }
  const week = C.weekSummary(state, '2027-01-01', {earliestDate: '2027-01-01', today: '2027-01-02'});
  assert.equal(week.start, '2026-12-28');
  assert.equal(week.end, '2027-01-03');
  assert.equal(week.days.length, 7);
  assert.equal(week.days[3].beforeStart, true);
  assert.equal(week.days[6].future, true);
  assert.equal(week.eligibleDays, 2);
  assert.equal(week.completeDays, 2);
  assert.equal(week.totals.kcal, 3800);
  assert.equal(week.averages.kcal, 1900);
  assert.equal(week.averageCounts.kcal, 2);
  assert.equal(week.averages.protein, 90);
  assert.equal(week.averageCounts.protein, 1);
  assert.equal(week.goalTotal, 4000);
  const prestart = C.weekSummary(state, '2027-01-01', {earliestDate: '2027-01-01', today: '2026-12-20'});
  assert.equal(prestart.eligibleDays, 0);
  assert.equal(prestart.averages.kcal, null);
  assert.equal(prestart.totals.kcal, null);
});

test('partial and missing days stay visible and do not dilute completed-day averages', () => {
  let state = C.upsertEntry(C.emptyState(), meal('2026-12-14', [{name: 'Vollständig', nutrients: {kcal: 1600}}]));
  state = confirmed(state, '2026-12-14');
  state = C.upsertEntry(state, meal('2026-12-15', [{name: 'Teilweise', nutrients: {kcal: 400}}]));
  const week = C.weekSummary(state, '2026-12-17', {today: '2026-12-20'});
  assert.equal(week.days.length, 7);
  assert.equal(week.recordedDays, 2);
  assert.equal(week.completeDays, 1);
  assert.equal(week.totals.kcal, 2000);
  assert.equal(week.averages.kcal, 1600);
  assert.equal(week.averageCounts.kcal, 1);
});

test('label basis, raw text and photos survive snapshots, templates and encrypted backup', async () => {
  let root = C.emptyState(), trial = C.workspaceState(root, 'test');
  trial = C.upsertEntry(trial, meal('2026-12-20'));
  const changed = C.clone(trial.entries[0]);
  changed.items[0] = C.rescaleItem(changed.items[0], 50);
  trial = C.upsertEntry(trial, changed);
  trial = C.saveTemplate(trial, changed, 'Eigenes Etikettprodukt');
  root = C.mergeWorkspace(root, trial, 'test');
  assert.equal(root.testData.entries[0].history[0].snapshot.items[0].consumedQuantity.quantity, 80);
  assert.equal(root.testData.entries[0].items[0].consumedQuantity.quantity, 50);
  assert.equal(C.testDataSummary(root).photos, 1);
  const serialized = await V.exportBackup(root, 'fixture-label-backup');
  const restored = await V.importBackup(serialized, 'fixture-label-backup');
  assert.deepEqual(restored, root);
  assert.equal(restored.testData.templates[0].items[0].labelPhoto, PHOTO);
  assert.equal(JSON.stringify(C.clearTestData(restored)).includes(PHOTO), false);
});
