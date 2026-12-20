(function (root, factory) {
  'use strict';
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.FitCore = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const SCHEMA = 'fittool-state-v1';
  const ANALYSIS_SCHEMA = 'fittool-analysis-v1';
  const NUTRIENTS = Object.freeze(['kcal', 'protein', 'fat', 'carbs', 'fiber', 'sugar', 'saturatedFat', 'salt']);
  const CATEGORIES = Object.freeze(['Frühstück', 'Mittagessen', 'Abendessen', 'Snack', 'Getränk']);
  const SOURCES = Object.freeze(['manual', 'chat-photo', 'catalog', 'example', 'template']);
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
  function normalizeItem(input) {
    const x = plain(input, 'Lebensmittel');
    const values = plain(x.nutrients || {}, 'Nährwerte');
    const nutrients = {};
    for (const n of NUTRIENTS) nutrients[n] = num(values[n], n, 0, n === 'kcal' ? 100000 : 10000, true);
    const result = {
      id: identifier(x.id, 'Lebensmittel-ID'),
      name: text(x.name, 'Lebensmittelname', 200, true),
      grams: num(x.grams, 'Gramm', 0, 10000, true), nutrients,
      source: source(x.source), assumptions: strings(x.assumptions, 'Annahmen', 50),
      notes: text(x.notes, 'Lebensmittelnotiz', 4000),
      estimated: x.estimated === undefined ? true : bool(x.estimated, 'Schätzung'),
      catalogId: text(x.catalogId, 'Lebensmittelkennung', 200)
    };
    return result;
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
      time: time(x.time === undefined ? localTime() : x.time),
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
    return {
      name: text(x.name, 'Name', 160),
      heightCm: num(x.heightCm, 'Körpergröße', 30, 260, true),
      birthYear: num(x.birthYear, 'Geburtsjahr', 1900, 2200, true),
      weightGoalKg: num(x.weightGoalKg, 'Zielgewicht', 15, 500, true),
      kcalGoal: num(x.kcalGoal, 'Kalorienziel', 1, 15000, true),
      proteinGoal: num(x.proteinGoal, 'Eiweißziel', 0, 1000, true),
      fatGoal: num(x.fatGoal, 'Fettziel', 0, 1000, true),
      carbsGoal: num(x.carbsGoal, 'Kohlenhydratziel', 0, 2000, true),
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
      profile: normalizeProfile({}), entries: [], templates: [], weights: [], days: {},
      preferences: {storePhotos: true, autoLockMinutes: 10},
      measurements: []};
  }
  function validateState(input) {
    safeData(input); const x = plain(input, 'Datenbestand');
    if (x.schema !== SCHEMA) fail('Unbekannte Datenversion. Diese Sicherung kann nicht mit dieser Demo gelesen werden.');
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
    if (result.dataset === 'personal' && (result.entries.some((e) => e.example) || result.templates.some((e) => e.example) || result.weights.some((w) => w.example))) fail('Beispieldaten dürfen nicht in ein persönliches Tagebuch übernommen werden.');
    if (!Number.isInteger(result.revision)) fail('Ungültige Versionsnummer.');
    if (result.profile.birthYear !== null && !Number.isInteger(result.profile.birthYear)) fail('Das Geburtsjahr muss eine ganze Zahl sein.');
    unique(result.measurements, 'Messwerte');
    return result;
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
  function daySummary(state, day) {
    date(day);
    const entries = state.entries.filter((entry) => entry.date === day).sort((a, b) => a.time.localeCompare(b.time));
    const confirmed = !!(state.days[day] && state.days[day].complete) && entries.length > 0;
    return {date: day, entries, entryCount: entries.length, confirmed, status: entries.length ? (confirmed ? 'complete' : 'partial') : 'empty', totals: combinedTotals(entries)};
  }
  function periodSummary(state, start, end, options = {}) {
    const days = dateRange(start, end).map((d) => daySummary(state, d));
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
  function setDayComplete(state, day, complete) {
    date(day); bool(complete, 'Tagesstatus');
    if (complete && !state.entries.some((e) => e.date === day)) fail('Für einen vollständigen Tag muss mindestens eine Mahlzeit dokumentiert sein.');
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
  return Object.freeze({SCHEMA, ANALYSIS_SCHEMA, NUTRIENTS, CATEGORIES, SOURCES, MAX_PHOTO_LENGTH, uuid, localDate, localTime, validDate, shiftDate, dateRange, emptyState, validateState, createEntry, validateEntry, parseAnalysis, itemsTotals, entryTotals, daySummary, periodSummary, upsertEntry, deleteEntry, setDayComplete, reuseEntry, saveTemplate, templateEntry, deleteTemplate, addWeight, deleteWeight, weightSeries, clone});
});