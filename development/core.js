(function (root, factory) {
  'use strict';
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.FitCore = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const SCHEMA = 'fittool-state-v3';
  const TRACKING_START = '2027-01-01';
  const GOAL_START = '2026-12-20';
  const DEFAULT_KCAL_GOAL = 2000;
  const ANALYSIS_SCHEMA = 'fittool-analysis-v1';
  const NUTRIENTS = Object.freeze(['kcal', 'protein', 'fat', 'carbs', 'fiber', 'sugar', 'saturatedFat', 'salt']);
  const CATEGORIES = Object.freeze(['Frühstück', 'Mittagessen', 'Abendessen', 'Snack', 'Getränk']);
  const SOURCES = Object.freeze(['manual', 'chat-photo', 'catalog', 'example', 'template', 'label', 'text', 'barcode']);
  const MAX_PHOTO_LENGTH = 2_000_000;
  const UNSAFE = new Set(['__proto__', 'prototype', 'constructor']);
  const fail = (message) => { throw new TypeError(message); };
  const now = () => new Date().toISOString();
  const clone = (x) => JSON.parse(JSON.stringify(x));
  const round = (n) => Math.round((n + Number.EPSILON) * 1e6) / 1e6;
  const plain = (x, label) => {
    if (!x || typeof x !== 'object' || Array.isArray(x) || ![Object.prototype, null].includes(Object.getPrototypeOf(x))) fail(label + ' ist kein gültiges Objekt.');
    return x;
  };
  function safeData(value, seen = new WeakSet(), depth = 0) {
    if (depth > 24) fail('Die Daten sind zu tief verschachtelt.');
    if (value === null || typeof value !== 'object') {
      if (value !== null && !['string', 'number', 'boolean', 'undefined'].includes(typeof value)) fail('Unzulässiger Datentyp.');
      if (typeof value === 'number' && !Number.isFinite(value)) fail('Eine Zahl ist ungültig.');
      return;
    }
    if (seen.has(value)) fail('Zyklische Daten sind nicht erlaubt.');
    if (!Array.isArray(value)) plain(value, 'Daten');
    seen.add(value);
    for (const key of Object.keys(value)) {
      if (UNSAFE.has(key)) fail('Unsicherer Objektschlüssel.');
      const property = Object.getOwnPropertyDescriptor(value, key);
      if (!property || property.get || property.set) fail('Dynamische Eigenschaften sind nicht erlaubt.');
      safeData(property.value, seen, depth + 1);
    }
    seen.delete(value);
  }
  function text(value, label, max = 10000, required = false, fallback = '') {
    if (value === undefined) value = fallback;
    if (typeof value !== 'string' || value.length > max || (required && !value.trim())) fail(label + ' fehlt oder ist zu lang.');
    return value;
  }
  function num(value, label, min = 0, max = 100000, nullable = false) {
    if (nullable && (value === null || value === undefined || value === '')) return null;
    if (typeof value !== 'number' || !Number.isFinite(value) || value < min || value > max) fail(label + ' liegt außerhalb des erlaubten Bereichs.');
    return Object.is(value, -0) ? 0 : value;
  }
  function identifier(value, label, fallback = uuid()) {
    const result = text(value, label, 160, true, fallback);
    if (!/^[A-Za-z0-9_.:-]+$/.test(result)) fail(label + ' enthält unzulässige Zeichen.');
    return result;
  }
  function list(value, label, max = 100, fallback = []) {
    if (value === undefined) value = fallback;
    if (!Array.isArray(value) || value.length > max) fail(label + ' ist keine gültige Liste.');
    return value;
  }
  function strings(value, label, max = 100, length = 2000) {
    return list(value, label, max).map((v) => text(v, label, length));
  }
  function uuid() {
    const crypto = globalThis.crypto;
    if (crypto && crypto.randomUUID) return crypto.randomUUID();
    if (crypto && crypto.getRandomValues) {
      const a = crypto.getRandomValues(new Uint8Array(16));
      a[6] = (a[6] & 15) | 64; a[8] = (a[8] & 63) | 128;
      return Array.from(a, (b) => b.toString(16).padStart(2, '0')).join('');
    }
    return 'id-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 14);
  }
  function localDate(value = new Date()) {
    const parts = new Intl.DateTimeFormat('en-CA', {timeZone: 'Europe/Vienna', year: 'numeric', month: '2-digit', day: '2-digit'}).formatToParts(new Date(value));
    const get = (type) => parts.find((p) => p.type === type).value;
    return get('year') + '-' + get('month') + '-' + get('day');
  }
  function localTime(value = new Date()) {
    return new Intl.DateTimeFormat('en-GB', {timeZone: 'Europe/Vienna', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'}).format(new Date(value));
  }
  function validDate(value) {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const d = new Date(value + 'T12:00:00Z');
    return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value && value >= '1900-01-01' && value <= '2200-12-31';
  }
  function date(value) {
    if (!validDate(value)) fail('Ungültiges Kalenderdatum.');
    return value;
  }
  function time(value) {
    if (typeof value !== 'string' || !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value)) fail('Ungültige Uhrzeit.');
    return value;
  }
  function timestamp(value, fallback) {
    value = value === undefined ? fallback : value;
    if (typeof value !== 'string' || value.length > 40 || Number.isNaN(new Date(value).getTime())) fail('Ungültiger Zeitstempel.');
    return value;
  }
  function shiftDate(value, days) {
    date(value); num(days, 'Tagesabstand', -100000, 100000);
    if (!Number.isInteger(days)) fail('Der Tagesabstand muss ganzzahlig sein.');
    const d = new Date(value + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + days);
    return d.toISOString().slice(0, 10);
  }
  function dateRange(start, end) {
    date(start); date(end);
    const length = Math.round((new Date(end + 'T12:00:00Z') - new Date(start + 'T12:00:00Z')) / 86400000) + 1;
    if (length < 1 || length > 3660) fail('Der Zeitraum muss zwischen 1 und 3660 Tagen liegen.');
    return Array.from({length}, (_, i) => shiftDate(start, i));
  }
  function source(value) {
    if (typeof value === 'string') value = {name: value};
    const x = plain(value || {}, 'Quelle');
    const url = text(x.url, 'Quellenadresse', 2000);
    if (url && !/^https?:\/\/[^\s]+$/i.test(url)) fail('Quellenadressen müssen mit https:// oder http:// beginnen.');
    return {
      name: text(x.name, 'Quellenname', 500), url,
      reference: text(x.reference, 'Quellenkennung', 1000),
      basis: text(x.basis, 'Berechnungsgrundlage', 2000),
      retrievedAt: text(x.retrievedAt, 'Quellendatum', 80),
      version: text(x.version, 'Quellenversion', 200)
    };
  }
  function normalizeNutrients(input) {
    const values = plain(input || {}, 'Nährwerte'), nutrients = {};
    for (const n of NUTRIENTS) nutrients[n] = num(values[n], n, 0, n === 'kcal' ? 100000 : 10000, true);
    return nutrients;
  }
  function normalizeQuantity(input, label, positive = false) {
    const x = plain(input, label);
    if (!['g', 'ml', 'portion'].includes(x.unit)) fail(label + ': Bitte Gramm, Milliliter oder Portionen wählen.');
    const quantity = num(x.quantity, label, 0, 10000);
    if (positive && quantity === 0) fail(label + ' muss größer als null sein.');
    return {quantity, unit: x.unit};
  }
  function normalizeBasis(input) {
    const x = plain(input, 'Nährwertbasis');
    return {...normalizeQuantity(x, 'Bezugsmenge', true), nutrients: normalizeNutrients(x.nutrients),
      preparation: text(x.preparation, 'Zubereitungszustand', 1000), rawText: text(x.rawText, 'Originaltext der Nährwerttabelle', 20000)};
  }
  function normalizeItem(input) {
    const x = plain(input, 'Lebensmittel');
    let nutrients = normalizeNutrients(x.nutrients), grams = num(x.grams, 'Gramm', 0, 10000, true);
    let nutritionBasis = null, consumedQuantity = null;
    if (x.nutritionBasis !== undefined && x.nutritionBasis !== null) {
      nutritionBasis = normalizeBasis(x.nutritionBasis);
      consumedQuantity = normalizeQuantity(x.consumedQuantity, 'Verzehrte Menge');
      if (nutritionBasis.unit !== consumedQuantity.unit) fail('Bezugsmenge und verzehrte Menge müssen dieselbe Einheit verwenden. Gramm und Milliliter werden nicht automatisch umgerechnet.');
      nutrients = normalizeNutrients(Object.fromEntries(NUTRIENTS.map(n => [n, nutritionBasis.nutrients[n] === null ? null : round(nutritionBasis.nutrients[n] * consumedQuantity.quantity / nutritionBasis.quantity)])));
      grams = consumedQuantity.unit === 'g' ? consumedQuantity.quantity : null;
    } else if (x.consumedQuantity !== undefined && x.consumedQuantity !== null) {
      fail('Für die verzehrte Menge fehlt die ursprüngliche Nährwertbasis.');
    }
    const result = {
      id: identifier(x.id, 'Lebensmittel-ID'),
      name: text(x.name, 'Lebensmittelname', 200, true),
      grams, nutrients,
      source: source(x.source), assumptions: strings(x.assumptions, 'Annahmen', 50),
      notes: text(x.notes, 'Lebensmittelnotiz', 4000),
      estimated: x.estimated === undefined ? true : bool(x.estimated, 'Schätzung'),
      catalogId: text(x.catalogId, 'Lebensmittelkennung', 200), nutritionBasis, consumedQuantity,
      labelPhoto: normalizePhoto(x.labelPhoto)
    };
    return result;
  }
  function nutritionItem(input) { safeData(input); return normalizeItem(input); }
  function rescaleItem(input, newQuantity) {
    const item = nutritionItem(input);
    if (!item.nutritionBasis) fail('Für eine neue Portionsberechnung fehlt die ursprüngliche Nährwertbasis.');
    const consumedQuantity = typeof newQuantity === 'number' ? {quantity: newQuantity, unit: item.nutritionBasis.unit} : newQuantity;
    safeData(consumedQuantity);
    return normalizeItem({...item, consumedQuantity});
  }
  function bool(value, label) {
    if (typeof value !== 'boolean') fail(label + ' muss Ja oder Nein sein.');
    return value;
  }
  function normalizePhoto(photo) {
    if (photo === undefined || photo === null || photo === '') return null;
    if (typeof photo !== 'string' || photo.length > MAX_PHOTO_LENGTH || !/^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/.test(photo)) fail('Das gespeicherte Foto ist ungültig oder zu groß.');
    return photo;
  }
  function normalizeEntry(input, includeHistory = true) {
    const x = plain(input, 'Mahlzeit');
    const created = timestamp(x.createdAt, now());
    const category = x.category === undefined ? 'Snack' : x.category;
    if (!CATEGORIES.includes(category)) fail('Unbekannte Mahlzeitenkategorie.');
    const kind = x.source === undefined ? 'manual' : x.source;
    if (!SOURCES.includes(kind)) fail('Unbekannte Herkunft der Mahlzeit.');
    const items = list(x.items, 'Lebensmittel', 60).map(normalizeItem);
    if (!items.length) fail('Bitte mindestens ein Lebensmittel eintragen.');
    unique(items, 'Lebensmittel');
    const result = {
      id: identifier(x.id, 'Mahlzeiten-ID'),
      date: date(x.date === undefined ? localDate() : x.date),
      time: x.time === undefined || x.time === '' ? '' : time(x.time),
      category, title: text(x.title, 'Bezeichnung', 200, true), source: kind,
      example: kind === 'example' || (x.example === undefined ? false : bool(x.example, 'Beispielkennzeichnung')),
      items, portionFactor: num(x.portionFactor === undefined ? 1 : x.portionFactor, 'Gegessener Anteil', 0.05, 5),
      notes: text(x.notes, 'Notiz', 20000), assumptions: strings(x.assumptions, 'Annahmen'),
      photo: normalizePhoto(x.photo), createdAt: created, updatedAt: timestamp(x.updatedAt, created),
      originId: text(x.originId, 'Ursprungskennung', 160),
      originAnalysisId: text(x.originAnalysisId, 'Ursprüngliche Analysekennung', 160),
      analysisId: text(x.analysisId, 'Analysekennung', 160),
      analysisProvider: text(x.analysisProvider, 'Analysedienst', 300),
      uncertainty: text(x.uncertainty, 'Unsicherheit', 2000),
      question: text(x.question, 'Rückfrage', 2000),
      corrections: strings(x.corrections, 'Korrekturen', 1000, 4000),
      history: []
    };
    if (includeHistory) {
      result.history = list(x.history, 'Änderungsverlauf', 2000).map((h) => {
        plain(h, 'Änderung');
        return {changedAt: timestamp(h.changedAt, created), reason: text(h.reason, 'Änderungsgrund', 2000), snapshot: normalizeEntry(h.snapshot, false)};
      });
    }
    return result;
  }
  function validateEntry(input) { safeData(input); return normalizeEntry(input); }
  function createEntry(input) { return validateEntry(input); }
  function unique(values, label) {
    const ids = new Set();
    for (const value of values) {
      if (ids.has(value.id)) fail('Doppelte Kennung: ' + label + '.');
      ids.add(value.id);
    }
  }
  function normalizeProfile(input) {
    const x = plain(input || {}, 'Profil');
    const goalHistory = list(x.goalHistory, 'Kalorienziel-Verlauf', 2000).map(g => {
      plain(g, 'Kalorienziel');
      return {effectiveFrom: date(g.effectiveFrom), kcal: num(g.kcal, 'Kalorienziel', 1, 15000, true)};
    }).sort((a, b) => a.effectiveFrom.localeCompare(b.effectiveFrom));
    if (new Set(goalHistory.map(g => g.effectiveFrom)).size !== goalHistory.length) fail('Für einen Tag darf nur ein Kalorienziel gelten.');
    return {
      name: text(x.name, 'Name', 160),
      heightCm: num(x.heightCm, 'Körpergröße', 30, 260, true),
      birthYear: num(x.birthYear, 'Geburtsjahr', 1900, 2200, true),
      weightGoalKg: num(x.weightGoalKg, 'Zielgewicht', 15, 500, true),
      kcalGoal: num(x.kcalGoal, 'Kalorienziel', 1, 15000, true),
      proteinGoal: num(x.proteinGoal, 'Eiweißziel', 0, 1000, true),
      fatGoal: num(x.fatGoal, 'Fettziel', 0, 1000, true),
      carbsGoal: num(x.carbsGoal, 'Kohlenhydratziel', 0, 2000, true),
      goalHistory,
      legacyKcalGoal: num(x.legacyKcalGoal, 'Früheres undatiertes Kalorienziel', 1, 15000, true),
      focus: ['nutrition', 'weight'].includes(x.focus) ? x.focus : 'nutrition',
      notes: text(x.notes, 'Profilnotiz', 10000)
    };
  }
  function normalizeWeight(input) {
    const x = plain(input, 'Gewicht');
    const weightSource = source(x.source || {name: 'Manuell'});
    return {
      id: identifier(x.id, 'Gewichtskennung'),
      date: date(x.date === undefined ? localDate() : x.date),
      time: time(x.time === undefined ? localTime() : x.time),
      kg: num(x.kg, 'Gewicht', 15, 500),
      notes: text(x.notes, 'Gewichtsnotiz', 5000),
      source: weightSource,
      example: weightSource.name === 'example' || (x.example === undefined ? false : bool(x.example, 'Beispielkennzeichnung')),
      externalId: text(x.externalId, 'Externe Kennung', 250),
      createdAt: timestamp(x.createdAt, now()),
      updatedAt: timestamp(x.updatedAt, now())
    };
  }
  function emptyState() {
    const stamp = now();
    return {schema: SCHEMA, dataset: 'personal', revision: 0, createdAt: stamp, updatedAt: stamp,
      profile: normalizeProfile({kcalGoal: DEFAULT_KCAL_GOAL, goalHistory: [{effectiveFrom: GOAL_START, kcal: DEFAULT_KCAL_GOAL}]}), entries: [], templates: [], weights: [], days: {},
      preferences: {storePhotos: true, autoLockMinutes: 10},
      trackingStartDate: TRACKING_START, testData: emptyTestData(),
      measurements: []};
  }
  function validateState(input) {
    safeData(input); const x = plain(input, 'Datenbestand');
    if (![SCHEMA, 'fittool-state-v2', 'fittool-state-v1'].includes(x.schema)) fail('Unbekannte Datenversion. Bitte FiTTool aktualisieren, um diese Daten zu öffnen.');
    const createdAt = timestamp(x.createdAt, now());
    const entries = list(x.entries, 'Mahlzeiten', 10000).map((e) => normalizeEntry(e));
    const templates = list(x.templates, 'Vorlagen', 1000).map((e) => normalizeEntry(e));
    const weights = list(x.weights, 'Gewichte', 50000).map(normalizeWeight);
    unique(entries, 'Mahlzeiten'); unique(templates, 'Vorlagen'); unique(weights, 'Gewichte');
    const days = {};
    for (const [key, val] of Object.entries(plain(x.days || {}, 'Tagesstatus'))) {
      date(key); plain(val, 'Tagesstatus');
      days[key] = {complete: bool(val.complete, 'Vollständiger Tag'), updatedAt: timestamp(val.updatedAt, createdAt)};
    }
    const prefs = plain(x.preferences || {}, 'Einstellungen');
    const result = {
      schema: SCHEMA, dataset: x.dataset === undefined ? 'personal' : x.dataset, revision: num(x.revision === undefined ? 0 : x.revision, 'Datenversion', 0, Number.MAX_SAFE_INTEGER),
      createdAt, updatedAt: timestamp(x.updatedAt, createdAt), profile: normalizeProfile(x.profile),
      entries, templates, weights, days,
      preferences: {storePhotos: prefs.storePhotos === undefined ? true : bool(prefs.storePhotos, 'Fotos speichern'), autoLockMinutes: num(prefs.autoLockMinutes === undefined ? 10 : prefs.autoLockMinutes, 'Automatische Sperre', 1, 120)},
      measurements: list(x.measurements, 'Weitere Messwerte', 50000).map((m) => {
        plain(m, 'Messwert');
        return {id: identifier(m.id, 'Messwertkennung', ''), type: text(m.type, 'Messwertart', 200, true), value: num(m.value, 'Messwert', -1e9, 1e9, true), unit: text(m.unit, 'Einheit', 80), timestamp: timestamp(m.timestamp, createdAt), timezone: text(m.timezone, 'Zeitzone', 100, false, 'Europe/Vienna'), source: source(m.source), externalId: text(m.externalId, 'Externe Kennung', 250), notes: text(m.notes, 'Messwertnotiz', 10000)};
      })
    };
    if (!['personal', 'example'].includes(result.dataset)) fail('Unbekannter Datenbereich.');
    if (x.schema !== SCHEMA && result.dataset === 'personal') {
      // The requested 2,000 kcal target starts on the release date. Keep the old
      // undated value for reference, but do not assign it invented past dates.
      const previous = result.profile.kcalGoal;
      if (result.profile.legacyKcalGoal === null) result.profile.legacyKcalGoal = previous;
      result.profile.goalHistory = result.profile.goalHistory.filter(g => g.effectiveFrom !== GOAL_START);
      result.profile.goalHistory.push({effectiveFrom: GOAL_START, kcal: DEFAULT_KCAL_GOAL});
      result.profile.goalHistory.sort((a, b) => a.effectiveFrom.localeCompare(b.effectiveFrom));
      result.profile.kcalGoal = DEFAULT_KCAL_GOAL;
    }
    if (result.dataset === 'personal' && (result.entries.some((e) => e.example) || result.templates.some((e) => e.example) || result.weights.some((w) => w.example))) fail('Beispieldaten dürfen nicht in ein persönliches Tagebuch übernommen werden.');
    if (!Number.isInteger(result.revision)) fail('Ungültige Versionsnummer.');
    if (result.profile.birthYear !== null && !Number.isInteger(result.profile.birthYear)) fail('Das Geburtsjahr muss eine ganze Zahl sein.');
    unique(result.measurements, 'Messwerte');
    result.trackingStartDate = date(x.trackingStartDate === undefined ? TRACKING_START : x.trackingStartDate);
    result.testData = normalizeTestData(x.testData, createdAt, result.dataset);
    return result;
  }
  function goalForDate(state, day) {
    date(day);
    const history = normalizeProfile(state.profile).goalHistory;
    const applicable = history.filter(g => g.effectiveFrom <= day);
    return applicable.length ? applicable[applicable.length - 1].kcal : null;
  }
  function setGoal(state, kcal, effectiveFrom = localDate()) {
    date(effectiveFrom); num(kcal, 'Kalorienziel', 1, 15000, true);
    const next = changed(state);
    next.profile.goalHistory = next.profile.goalHistory.filter(g => g.effectiveFrom !== effectiveFrom);
    next.profile.goalHistory.push({effectiveFrom, kcal: kcal === undefined || kcal === '' ? null : kcal});
    next.profile.goalHistory.sort((a, b) => a.effectiveFrom.localeCompare(b.effectiveFrom));
    next.profile.kcalGoal = goalForDate(next, localDate());
    return validateState(next);
  }
  function updateProfile(state, patch, options = {}) {
    safeData(patch); plain(patch, 'Profiländerung');
    const next = changed(state);
    const hasGoal = Object.prototype.hasOwnProperty.call(patch, 'kcalGoal');
    const requestedGoal = hasGoal ? num(patch.kcalGoal, 'Kalorienziel', 1, 15000, true) : next.profile.kcalGoal;
    const oldGoal = next.profile.kcalGoal;
    next.profile = normalizeProfile({...next.profile, ...patch, goalHistory: next.profile.goalHistory, legacyKcalGoal: next.profile.legacyKcalGoal});
    if (hasGoal && (requestedGoal !== oldGoal || options.effectiveFrom !== undefined)) {
      return setGoal(next, requestedGoal, options.effectiveFrom || localDate());
    }
    return validateState(next);
  }
  function emptyTestData() { return {entries: [], templates: [], weights: [], days: {}, measurements: []}; }
  function normalizeTestData(value, stamp, dataset) {
    const x = plain(value === undefined ? emptyTestData() : value, 'Testdaten');
    const out = emptyTestData();
    out.entries = list(x.entries, 'Testmahlzeiten', 10000).map(e => normalizeEntry(e));
    out.templates = list(x.templates, 'Testvorlagen', 1000).map(e => normalizeEntry(e));
    out.weights = list(x.weights, 'Testgewichte', 50000).map(normalizeWeight);
    for (const [key, val] of Object.entries(plain(x.days || {}, 'Testtage'))) {
      date(key); plain(val, 'Testtag'); out.days[key] = {complete: bool(val.complete, 'Vollständiger Testtag'), updatedAt: timestamp(val.updatedAt, stamp)};
    }
    out.measurements = list(x.measurements, 'Testmesswerte', 50000).map(m => {
      plain(m, 'Testmesswert');
      return {id: identifier(m.id, 'Messwertkennung', ''), type: text(m.type, 'Messwertart', 200, true), value: num(m.value, 'Messwert', -1e9, 1e9, true), unit: text(m.unit, 'Einheit', 80), timestamp: timestamp(m.timestamp, stamp), timezone: text(m.timezone, 'Zeitzone', 100, false, 'Europe/Vienna'), source: source(m.source), externalId: text(m.externalId, 'Externe Kennung', 250), notes: text(m.notes, 'Messwertnotiz', 10000)};
    });
    for (const key of ['entries', 'templates', 'weights', 'measurements']) unique(out[key], 'Testdaten');
    if (dataset === 'personal' && [...out.entries, ...out.templates, ...out.weights].some(e => e.example)) fail('Fiktive Beispieldaten gehören nicht in persönliche Testdaten.');
    return out;
  }
  const RECORD_KEYS = ['entries', 'templates', 'weights', 'days', 'measurements'];
  function recommendedWorkspace(day = localDate(), start = TRACKING_START) { date(day); date(start); return day < start ? 'test' : 'tracking'; }
  function beforeStart(record, start, key) { return (key === 'measurements' ? localDate(record.timestamp) : record.date) < start; }
  function legacyTestData(state) {
    const s = validateState(state), out = emptyTestData();
    for (const key of RECORD_KEYS) {
      out[key] = key === 'days' ? Object.fromEntries(Object.entries(s.days).filter(([d]) => d < s.trackingStartDate)) : s[key].filter(e => beforeStart(e, s.trackingStartDate, key));
    }
    return out;
  }
  function workspaceState(state, workspace) {
    if (!['test', 'tracking'].includes(workspace)) fail('Unbekannter Arbeitsbereich.');
    const next = validateState(state);
    for (const key of RECORD_KEYS) {
      if (workspace === 'test') next[key] = clone(next.testData[key]);
      else if (key === 'days') next.days = Object.fromEntries(Object.entries(next.days).filter(([d]) => d >= next.trackingStartDate));
      else next[key] = next[key].filter(e => !beforeStart(e, next.trackingStartDate, key));
    }
    next.testData = emptyTestData();
    return next;
  }
  function mergeWorkspace(state, edited, workspace) {
    if (!['test', 'tracking'].includes(workspace)) fail('Unbekannter Arbeitsbereich.');
    const next = validateState(state), view = validateState(edited), legacy = legacyTestData(next);
    if (next.dataset !== view.dataset) fail('Die Datenbereiche passen nicht zusammen.');
    for (const key of RECORD_KEYS) {
      if (workspace === 'test') next.testData[key] = clone(view[key]);
      else if (key === 'days') {
        if (Object.keys(view.days).some(d => d < next.trackingStartDate)) fail('Tage vor dem Trackingstart können nicht eingetragen werden.');
        next.days = {...legacy.days, ...view.days};
      } else {
        if (view[key].some(e => beforeStart(e, next.trackingStartDate, key))) fail('Einträge vor dem Trackingstart können nicht eingetragen werden.');
        next[key] = [...legacy[key], ...view[key]];
      }
    }
    next.profile = view.profile; next.preferences = view.preferences;
    next.revision = Math.max(next.revision, view.revision) + 1; next.updatedAt = now();
    return validateState(next);
  }
  function recordSummary(data) {
    const photos = new Set();
    const addPhotos = entry => {
      if (entry.photo) photos.add(entry.photo);
      for (const item of entry.items || []) if (item.labelPhoto) photos.add(item.labelPhoto);
    };
    for (const e of [...data.entries, ...data.templates]) {
      addPhotos(e);
      for (const h of e.history || []) addPhotos(h.snapshot);
    }
    return {entries: data.entries.length, templates: data.templates.length, weights: data.weights.length, measurements: data.measurements.length, days: Object.keys(data.days).length, photos: photos.size, total: data.entries.length + data.templates.length + data.weights.length + data.measurements.length + Object.keys(data.days).length};
  }
  function testDataSummary(state) { return recordSummary(validateState(state).testData); }
  function legacyTestSummary(state) { return recordSummary(legacyTestData(state)); }
  function clearTestData(state) { const next = changed(state); next.testData = emptyTestData(); return next; }
  function moveLegacyToTest(state) {
    const next = changed(state), legacy = legacyTestData(next);
    for (const key of RECORD_KEYS) {
      if (key === 'days') {
        next.testData.days = {...next.testData.days, ...legacy.days};
        next.days = Object.fromEntries(Object.entries(next.days).filter(([d]) => d >= next.trackingStartDate));
      } else {
        next.testData[key] = [...next.testData[key], ...legacy[key]];
        next[key] = next[key].filter(e => !beforeStart(e, next.trackingStartDate, key));
      }
    }
    for (const e of next.testData.entries) if (next.testData.days[e.date]) next.testData.days[e.date].complete = false;
    return validateState(next);
  }
  function parseAnalysis(value) {
    if (typeof value !== 'string' || value.length > 500000) fail('Bitte einen gültigen FiTTool-Ergebnistext einfügen.');
    let raw = value.trim();
    if (raw.startsWith('```')) {
      const match = raw.match(/^```(?:json)?\s*\n([\s\S]*?)\n?```$/i);
      if (!match) fail('Der Ergebnis-Codeblock ist unvollständig.');
      raw = match[1];
    }
    let data;
    try { data = JSON.parse(raw); } catch (_) { fail('Der Text ist kein gültiges JSON-Ergebnis. Es wurde nichts übernommen.'); }
    safeData(data); plain(data, 'Analyse');
    if (data.schema !== ANALYSIS_SCHEMA) fail('Das Ergebnis hat nicht das FiTTool-Analyseformat.');
    const items = list(data.items, 'Erkannte Lebensmittel', 60).map(normalizeItem);
    if (!items.length) fail('Das Analyseergebnis enthält keine Lebensmittel.');
    unique(items, 'Erkannte Lebensmittel');
    return {schema: ANALYSIS_SCHEMA, title: text(data.title, 'Bezeichnung', 200, true), items,
      assumptions: strings(data.assumptions, 'Annahmen'), notes: text(data.notes, 'Notiz', 20000),
      uncertainty: text(data.uncertainty, 'Unsicherheit', 2000),
      question: text(data.question, 'Rückfrage', 2000),
      analysisId: text(data.analysisId, 'Analysekennung', 160, false, uuid()),
      analysisProvider: text(data.analysisProvider, 'Analysedienst', 300, false, 'ChatGPT – manuell übernommen')};
  }
  // Only short data fields are allowed in a link. No profile, actions, photos or URLs.
  // #fit1=date[THH:MM]~F/M/A/S/G~id~title~item[~item…]~rounded total
  function parseMealLink(hash) {
    const invalid = () => fail('Der FiTTool-Link ist ungültig oder unvollständig. Bitte den ganzen Link aus dem Chat kopieren.');
    if (typeof hash !== 'string' || hash.length > 12000 || !hash.startsWith('#fit1=')) invalid();
    const fields = hash.slice(6).split('~');
    if (fields.length < 6 || fields.length > 35) invalid();
    const [when, code, analysisId, title, ...rows] = fields;
    const category = CATEGORIES['FMASG'.indexOf(code)];
    if (code.length !== 1 || !category || !/^[a-zA-Z0-9_-]{6,100}$/.test(analysisId)) invalid();
    const stamp = when.match(/^(\d{4}-\d{2}-\d{2})(?:T(\d{2}:\d{2}))?$/);
    if (!stamp || !validDate(stamp[1])) invalid();
    const total = rows.pop();
    if (!/^\d{1,6}$/.test(total)) invalid();
    function decode(s) {
      let value;
      try { value = decodeURIComponent(s.replace(/\+/g,' ')); } catch (_) { invalid(); }
      if (/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/.test(value)) invalid();
      return value.trim();
    }
    function amount(s) {
      if (!/^\d{1,6}(?:\.\d{1,6})?$/.test(s)) invalid();
      return Number(s);
    }
    const items = rows.map(row => {
      const [label, portion, ...values] = row.split(',');
      const parts = /^(\d+(?:\.\d+)?)(g|ml|p)$/.exec(portion || '');
      if (!parts || !values.length || values.length > NUTRIENTS.length + 2) invalid();
      const quantity = amount(parts[1]), unit = parts[2] === 'p' ? 'portion' : parts[2];
      if (!quantity || quantity > 10000) invalid();
      const nutrients = Object.fromEntries(NUTRIENTS.map((key,i) => [key,
        i > 0 && (values[i] === undefined || values[i] === '-') ? null : amount(values[i])]));
      const sourceName = decode(values[NUTRIENTS.length] || '') || 'Schätzung aus dem Chat';
      const note = decode(values[NUTRIENTS.length+1] || '');
      return {name:decode(label), estimated:true, nutrients,
        consumedQuantity:{unit,quantity}, nutritionBasis:{unit,quantity,nutrients,preparation:'Verzehrfertig'},
        source:{name:sourceName,basis:'Geschätzte Werte für die angegebene Portion'},
        assumptions:note ? [note] : []};
    });
    const analysis = parseAnalysis(JSON.stringify({schema:ANALYSIS_SCHEMA, title:decode(title), analysisId,
      analysisProvider:'Chat · Übernahmelink', items, assumptions:items.flatMap(item=>item.assumptions)}));
    if (Math.round(itemsTotals(analysis.items).kcal) !== Number(total)) invalid();
    return {date:stamp[1], time:stamp[2] ? time(stamp[2]) : '', category, analysis};
  }
  function rawItemsTotals(items, factor) {
    const out = {known: {}, completeness: {}};
    for (const nutrient of NUTRIENTS) {
      const values = items.map((item) => item.nutrients[nutrient]);
      const knownCount = values.filter((v) => v !== null).length;
      const known = round(values.reduce((sum, value) => sum + (value === null ? 0 : value), 0) * factor);
      const complete = items.length > 0 && knownCount === items.length;
      out[nutrient] = complete ? known : null;
      out.known[nutrient] = known;
      out.completeness[nutrient] = {knownCount, totalCount: items.length, complete};
    }
    out.grams = items.length && items.every((i) => i.grams !== null) ? round(items.reduce((s, i) => s + i.grams, 0) * factor) : null;
    return out;
  }
  function itemsTotals(items, factor = 1) {
    num(factor, 'Portionsfaktor', 0.05, 5);
    return rawItemsTotals(list(items, 'Lebensmittel', 100000).map(normalizeItem), factor);
  }
  function entryTotals(entry) {
    const x = normalizeEntry(entry, false);
    return rawItemsTotals(x.items, x.portionFactor);
  }
  function combinedTotals(entries) {
    const items = entries.flatMap((e) => e.items.map((i) => ({...i, grams: i.grams === null ? null : i.grams * e.portionFactor, nutrients: Object.fromEntries(NUTRIENTS.map((n) => [n, i.nutrients[n] === null ? null : i.nutrients[n] * e.portionFactor]))})));
    return rawItemsTotals(items, 1);
  }
  function daySummary(state, day, options = {}) {
    date(day);
    const today = date(options.today || localDate());
    const entries = state.entries.filter((entry) => entry.date === day).sort((a, b) => (a.time || '99:99').localeCompare(b.time || '99:99'));
    const totals = combinedTotals(entries);
    const confirmed = !!(state.days[day] && state.days[day].complete) && entries.length > 0 && totals.kcal !== null && day <= today;
    return {date: day, entries, entryCount: entries.length, confirmed, status: entries.length ? (confirmed ? 'complete' : 'partial') : 'empty', totals};
  }
  function periodSummary(state, start, end, options = {}) {
    const days = dateRange(start, end).map((d) => daySummary(state, d, options));
    const included = days.filter((d) => d.entryCount > 0 && (!options.completeOnly || d.confirmed));
    const averages = {};
    const averageCounts = {};
    for (const n of NUTRIENTS) {
      const eligible = included.filter((d) => d.totals[n] !== null);
      averageCounts[n] = eligible.length;
      averages[n] = eligible.length ? round(eligible.reduce((sum, d) => sum + d.totals[n], 0) / eligible.length) : null;
    }
    return {start, end, days, dayCount: days.length, recordedDays: days.filter((d) => d.entryCount).length, completeDays: days.filter((d) => d.confirmed).length, includedDays: included.length, completeOnly: !!options.completeOnly, averages, averageCounts, totals: combinedTotals(included.flatMap((d) => d.entries))};
  }
  function weekStart(day) {
    date(day);
    const weekday = new Date(day + 'T12:00:00Z').getUTCDay();
    return shiftDate(day, -((weekday + 6) % 7));
  }
  function weekSummary(state, anchor = localDate(), options = {}) {
    const start = weekStart(anchor), end = shiftDate(start, 6);
    const today = date(options.today || localDate());
    const earliestDate = date(options.earliestDate || '1900-01-01');
    const days = dateRange(start, end).map(day => {
      const beforeStart = day < earliestDate, future = day > today;
      return {...daySummary(state, day, {today}), goal: goalForDate(state, day), eligible: !beforeStart && !future, beforeStart, future};
    });
    const eligible = days.filter(d => d.eligible), complete = eligible.filter(d => d.confirmed);
    const averages = {}, averageCounts = {};
    for (const n of NUTRIENTS) {
      const known = complete.filter(d => d.totals[n] !== null);
      averageCounts[n] = known.length;
      averages[n] = known.length ? round(known.reduce((sum, d) => sum + d.totals[n], 0) / known.length) : null;
    }
    const goalDays = eligible.filter(d => d.goal !== null);
    return {start, end, days, dayCount: 7, eligibleDays: eligible.length, recordedDays: eligible.filter(d => d.entryCount).length,
      completeDays: complete.length, includedDays: complete.length, completeOnly: true, averages, averageCounts,
      totals: combinedTotals(eligible.flatMap(d => d.entries)), goalTotal: goalDays.length ? goalDays.reduce((sum, d) => sum + d.goal, 0) : null, goalDays: goalDays.length};
  }
  function changed(state) {
    const result = validateState(state); result.revision += 1; result.updatedAt = now(); return result;
  }
  function invalidate(state, day) {
    if (state.days[day]) state.days[day] = {...state.days[day], complete: false, updatedAt: now()};
  }
  function upsertEntry(state, input, reason = 'Mahlzeit bearbeitet') {
    const next = changed(state), entry = validateEntry(input);
    const index = next.entries.findIndex((e) => e.id === entry.id);
    if (index >= 0) {
      const old = next.entries[index];
      const oldSnapshot = {...old, history: []};
      entry.createdAt = old.createdAt;
      entry.history = [...old.history, {changedAt: now(), reason: text(reason, 'Änderungsgrund', 2000), snapshot: oldSnapshot}];
      if (entry.history.length > 2000) fail('Der Änderungsverlauf dieser Mahlzeit ist voll. Bitte eine neue Mahlzeit anlegen.');
      invalidate(next, old.date); next.entries[index] = entry;
    } else next.entries.push(entry);
    entry.updatedAt = now(); invalidate(next, entry.date);
    return next;
  }
  function deleteEntry(state, id) {
    const next = changed(state), old = next.entries.find((e) => e.id === id);
    if (!old) fail('Diese Mahlzeit wurde nicht gefunden.');
    next.entries = next.entries.filter((e) => e.id !== id); invalidate(next, old.date); return next;
  }
  function setDayComplete(state, day, complete, options = {}) {
    date(day); bool(complete, 'Tagesstatus');
    if (complete && !state.entries.some((e) => e.date === day)) fail('Für einen vollständigen Tag muss mindestens eine Mahlzeit dokumentiert sein.');
    if (complete && day > date(options.today || localDate())) fail('Ein zukünftiger Tag kann noch nicht vollständig erfasst sein.');
    if (complete && daySummary(state, day, options).totals.kcal === null) fail('Für einen vollständigen Tag fehlen noch Kalorienwerte. Bitte offene Fotos oder Lebensmittel zuerst auswerten.');
    const next = changed(state); next.days[day] = {complete, updatedAt: now()}; return next;
  }
  function reuseEntry(input, options = {}) {
    const entry = validateEntry(input), stamp = now();
    entry.originId = entry.id; entry.id = uuid(); entry.date = options.date || localDate(); entry.time = options.time || localTime();
    if (options.title !== undefined) entry.title = options.title;
    entry.createdAt = stamp; entry.updatedAt = stamp; entry.history = []; entry.source = 'template';
    entry.originAnalysisId = entry.analysisId || entry.originAnalysisId;
    entry.analysisId = ''; entry.photo = null;
    return validateEntry(entry);
  }
  function saveTemplate(state, entry, title) {
    const next = changed(state); const template = reuseEntry(entry, {title: title || entry.title});
    template.photo = null; next.templates.push(template); return next;
  }
  function templateEntry(template, options = {}) { return reuseEntry(template, options); }
  function deleteTemplate(state, id) {
    const next = changed(state); next.templates = next.templates.filter((e) => e.id !== id); return next;
  }
  function addWeight(state, input) {
    safeData(input); const next = changed(state), weight = normalizeWeight(input);
    const index = next.weights.findIndex((w) => w.id === weight.id);
    if (index < 0) next.weights.push(weight); else {weight.createdAt = next.weights[index].createdAt; next.weights[index] = weight;}
    return next;
  }
  function deleteWeight(state, id) {
    const next = changed(state); next.weights = next.weights.filter((w) => w.id !== id); return next;
  }
  function weightSeries(state, start, end) {
    const dates = dateRange(start, end);
    const all = [...state.weights].sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
    return dates.map((day) => {
      const values = all.filter((w) => w.date === day);
      const start7 = shiftDate(day, -6);
      const daily = [];
      for (const day7 of dateRange(start7, day)) {
        const samples = all.filter((w) => w.date === day7);
        if (samples.length) daily.push(samples[samples.length - 1].kg);
      }
      const measured = values.length ? values[values.length - 1].kg : null;
      return {date: day, kg: measured, measurements: values, trend: measured !== null && daily.length >= 2 ? round(daily.reduce((s, kg) => s + kg, 0) / daily.length) : null, trendCount: measured === null ? 0 : daily.length, trendStart: start7, trendEnd: day};
    });
  }
  return Object.freeze({TRACKING_START, GOAL_START, DEFAULT_KCAL_GOAL, emptyTestData, recommendedWorkspace, workspaceState, mergeWorkspace, testDataSummary, legacyTestSummary, clearTestData, moveLegacyToTest, SCHEMA, ANALYSIS_SCHEMA, NUTRIENTS, CATEGORIES, SOURCES, MAX_PHOTO_LENGTH, uuid, localDate, localTime, validDate, shiftDate, dateRange, emptyState, validateState, nutritionItem, rescaleItem, createEntry, validateEntry, parseAnalysis, parseMealLink, itemsTotals, entryTotals, daySummary, periodSummary, weekStart, weekSummary, goalForDate, setGoal, updateProfile, upsertEntry, deleteEntry, setDayComplete, reuseEntry, saveTemplate, templateEntry, deleteTemplate, addWeight, deleteWeight, weightSeries, clone});
});


