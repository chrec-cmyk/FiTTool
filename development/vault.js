(function (root, factory) {
  'use strict';
  const core = typeof module === 'object' && module.exports ? require('./core.js') : root.FitCore;
  const api = factory(core);
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.FitVault = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (Core) {
  'use strict';
  const STORAGE_KEY = 'fittool.v1.vault';
  const ITERATIONS = 600000;
  const LOCAL_FORMAT = 'fittool-vault-v1';
  const BACKUP_FORMAT = 'fittool-backup-v1';
  const MAX_ENVELOPE_LENGTH = 60_000_000;
  const fail = (message) => { throw new Error(message); };
  function cryptoApi() {
    if (globalThis.crypto && globalThis.crypto.subtle) return globalThis.crypto;
    if (typeof require === 'function') {
      try { return require('node:crypto').webcrypto; } catch (_) { /* browser */ }
    }
    fail('Die Verschlüsselung ist in diesem Browser nicht verfügbar. Bitte FiTTool über seine HTTPS-Adresse in einem aktuellen Safari, Chrome oder Edge öffnen.');
  }
  function available() { try { return !!cryptoApi().subtle; } catch (_) { return false; } }
  function b64(bytes) {
    if (typeof Buffer !== 'undefined') return Buffer.from(bytes).toString('base64');
    let binary = '';
    for (let i = 0; i < bytes.length; i += 8192) binary += String.fromCharCode.apply(null, bytes.subarray(i, i + 8192));
    return btoa(binary);
  }
  function unb64(value, label) {
    if (typeof value !== 'string' || value.length > MAX_ENVELOPE_LENGTH || value.length % 4 !== 0 || !/^[A-Za-z0-9+/]*={0,2}$/.test(value)) fail(label + ' ist ungültig.');
    try {
      if (typeof Buffer !== 'undefined') return new Uint8Array(Buffer.from(value, 'base64'));
      const binary = atob(value);
      return Uint8Array.from(binary, (c) => c.charCodeAt(0));
    } catch (_) { fail(label + ' ist ungültig.'); }
  }
  function checkPassword(password, newPassword = false) {
    if (typeof password !== 'string' || password.length > 1024 || password.length < (newPassword ? 10 : 1)) fail(newPassword ? 'Bitte ein Passwort mit mindestens 10 Zeichen wählen.' : 'Bitte das Passwort eingeben.');
  }
  const encode = (value) => new TextEncoder().encode(value);
  function parseEnvelope(input, expectedFormat) {
    if (typeof input !== 'string' || input.length > MAX_ENVELOPE_LENGTH) fail('Die verschlüsselte Datei ist ungültig oder zu groß.');
    let e;
    try { e = JSON.parse(input); } catch (_) { fail('Diese Datei ist keine gültige verschlüsselte FiTTool-Sicherung.'); }
    if (!e || typeof e !== 'object' || Array.isArray(e)) fail('Ungültiges Sicherungsformat.');
    for (const key of Object.keys(e)) {
      if (!['format', 'version', 'cipher', 'kdf', 'iterations', 'salt', 'iv', 'createdAt', 'data'].includes(key)) fail('Unbekannte Felder in der verschlüsselten Datei.');
    }
    if (e.format !== expectedFormat || e.version !== 1 || e.cipher !== 'AES-GCM-256' || e.kdf !== 'PBKDF2-SHA256') fail('Diese verschlüsselte Dateiversion wird nicht unterstützt.');
    if (!Number.isInteger(e.iterations) || e.iterations < 310000 || e.iterations > 1000000) fail('Die Passwortverschlüsselung hat nicht unterstützte Einstellungen.');
    if (typeof e.createdAt !== 'string' || e.createdAt.length > 40 || Number.isNaN(new Date(e.createdAt).getTime())) fail('Das Sicherungsdatum ist ungültig.');
    const salt = unb64(e.salt, 'Verschlüsselungskennung');
    const iv = unb64(e.iv, 'Verschlüsselungskennung');
    const data = unb64(e.data, 'Verschlüsselte Daten');
    if (salt.length !== 16 || iv.length !== 12 || data.length < 16) fail('Die verschlüsselte Datei ist unvollständig.');
    return {envelope: e, salt, iv, data};
  }
  function authenticatedHeader(e) {
    return encode(JSON.stringify({format: e.format, version: e.version, cipher: e.cipher, kdf: e.kdf, iterations: e.iterations, salt: e.salt, iv: e.iv, createdAt: e.createdAt}));
  }
  async function derive(password, salt, iterations) {
    const crypto = cryptoApi();
    const base = await crypto.subtle.importKey('raw', encode(password), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey({name: 'PBKDF2', salt, iterations, hash: 'SHA-256'}, base, {name: 'AES-GCM', length: 256}, false, ['encrypt', 'decrypt']);
  }
  async function seal(state, key, salt, format, iterations = ITERATIONS) {
    const checked = Core.validateState(state);
    const crypto = cryptoApi();
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const e = {format, version: 1, cipher: 'AES-GCM-256', kdf: 'PBKDF2-SHA256', iterations, salt: b64(salt), iv: b64(iv), createdAt: new Date().toISOString()};
    const encrypted = await crypto.subtle.encrypt({name: 'AES-GCM', iv, additionalData: authenticatedHeader(e), tagLength: 128}, key, encode(JSON.stringify(checked)));
    e.data = b64(new Uint8Array(encrypted));
    return {text: JSON.stringify(e), state: checked};
  }
  async function unseal(parsed, key) {
    let decrypted;
    try {
      decrypted = await cryptoApi().subtle.decrypt({name: 'AES-GCM', iv: parsed.iv, additionalData: authenticatedHeader(parsed.envelope), tagLength: 128}, key, parsed.data);
    } catch (_) { fail('Das Passwort stimmt nicht oder die verschlüsselte Datei wurde beschädigt. Es wurde nichts verändert.'); }
    let state;
    try { state = JSON.parse(new TextDecoder('utf-8', {fatal: true}).decode(decrypted)); }
    catch (_) { fail('Die entschlüsselten Daten sind ungültig. Es wurde nichts verändert.'); }
    return Core.validateState(state);
  }
  async function exportBackup(state, password) {
    checkPassword(password, true);
    const checked = Core.validateState(state);
    const salt = cryptoApi().getRandomValues(new Uint8Array(16));
    const key = await derive(password, salt, ITERATIONS);
    return (await seal(checked, key, salt, BACKUP_FORMAT)).text;
  }
  async function importBackup(text, password) {
    checkPassword(password);
    const parsed = parseEnvelope(text, BACKUP_FORMAT);
    const key = await derive(password, parsed.salt, parsed.envelope.iterations);
    return unseal(parsed, key);
  }
  function inspectBackup(text) {
    const {envelope} = parseEnvelope(text, BACKUP_FORMAT);
    return {format: envelope.format, version: envelope.version, encrypted: true, createdAt: envelope.createdAt, cipher: envelope.cipher};
  }
  class Vault {
    constructor(storage, key = STORAGE_KEY) {
      this.storage = storage || null;
      if (storage === undefined) {
        try { this.storage = globalThis.localStorage || null; } catch (_) { this.storage = null; }
      }
      this.storageKey = key;
      this._key = null; this._salt = null; this._expected = null; this._iterations = ITERATIONS; this._revision = 0; this._busy = false; this._generation = 0;
    }
    get isUnlocked() { return this._key !== null; }
    _read() {
      if (!this.storage || typeof this.storage.getItem !== 'function') fail('Der lokale Browser-Speicher ist nicht verfügbar. Persönliche Einträge können hier nicht dauerhaft gespeichert werden.');
      try { return this.storage.getItem(this.storageKey); }
      catch (_) { fail('Der Browser blockiert den lokalen Speicher. Bitte die Datei im normalen Browserfenster öffnen.'); }
    }
    exists() { return this._read() !== null; }
    changedExternally() { return this.isUnlocked && this._read() !== this._expected; }
    _write(text) {
      try { this.storage.setItem(this.storageKey, text); }
      catch (_) { fail('Speichern fehlgeschlagen: Der Browser-Speicher ist voll oder gesperrt. Der zuvor gespeicherte Stand bleibt erhalten. Bitte eine Sicherung exportieren und Fotos verkleinern.'); }
      if (this._read() !== text) fail('Der neue Stand konnte nicht zuverlässig gespeichert werden. Bitte eine Sicherung exportieren.');
    }
    async _operation(operation) {
      if (this._busy) fail('Eine Speicheraktion läuft bereits. Bitte kurz warten.');
      this._busy = true;
      try { return await operation(); } finally { this._busy = false; }
    }
    async create(password, state = Core.emptyState()) {
      return this._operation(async () => {
        checkPassword(password, true);
        if (this._read() !== null) fail('Ein persönliches Tagebuch ist bereits vorhanden. Bitte entsperren oder eine Sicherung bewusst wiederherstellen.');
        const generation = this._generation;
        const checked = Core.validateState(state), salt = cryptoApi().getRandomValues(new Uint8Array(16));
        const key = await derive(password, salt, ITERATIONS);
        const sealed = await seal(checked, key, salt, LOCAL_FORMAT);
        if (generation !== this._generation) fail('Das Tagebuch wurde inzwischen gesperrt. Bitte erneut entsperren.');
        if (this._read() !== null) fail('In einem anderen Fenster wurde bereits ein Tagebuch angelegt. Bitte neu öffnen.');
        this._write(sealed.text);
        this._key = key; this._salt = salt; this._expected = sealed.text; this._revision = sealed.state.revision; this._iterations = ITERATIONS;
        return sealed.state;
      });
    }
    async unlock(password) {
      return this._operation(async () => {
        checkPassword(password); const raw = this._read();
        if (!raw) fail('Es ist noch kein persönliches Tagebuch gespeichert.');
        const generation = this._generation;
        const parsed = parseEnvelope(raw, LOCAL_FORMAT);
        const key = await derive(password, parsed.salt, parsed.envelope.iterations);
        const state = await unseal(parsed, key);
        if (generation !== this._generation) fail('Das Tagebuch wurde inzwischen gesperrt. Bitte erneut entsperren.');
        if (this._read() !== raw) fail('Die Daten haben sich in einem anderen Fenster geändert. Bitte nochmals entsperren.');
        this._key = key; this._salt = parsed.salt; this._iterations = parsed.envelope.iterations; this._expected = raw; this._revision = state.revision;
        return state;
      });
    }
    async save(state) {
      return this._operation(async () => {
        if (!this.isUnlocked) fail('Das Tagebuch ist gesperrt. Bitte zuerst entsperren.');
        if (this._read() !== this._expected) fail('Das Tagebuch wurde in einem anderen Fenster verändert. Bitte hier sperren und erneut entsperren, bevor du weiterarbeitest.');
        const generation = this._generation;
        const checked = Core.validateState(state);
        checked.revision = Math.max(checked.revision, this._revision) + 1; checked.updatedAt = new Date().toISOString();
        const sealed = await seal(checked, this._key, this._salt, LOCAL_FORMAT, this._iterations);
        if (generation !== this._generation || !this.isUnlocked) fail('Das Tagebuch wurde inzwischen gesperrt. Bitte erneut entsperren.');
        if (this._read() !== this._expected) fail('Das Tagebuch wurde in einem anderen Fenster verändert. Es wurde nichts überschrieben. Bitte erneut entsperren.');
        this._write(sealed.text);
        this._expected = sealed.text; this._revision = sealed.state.revision;
        return sealed.state;
      });
    }
    lock() {
      this._generation += 1;
      this._key = null; this._salt = null; this._expected = null; this._revision = 0;
    }
    async exportBackup(state, password) {
      const generation = this._generation;
      const result = await exportBackup(state, password);
      if (generation !== this._generation) fail('Das Tagebuch wurde inzwischen gesperrt. Die Sicherung wurde abgebrochen.');
      return result;
    }
    async importBackup(text, password) {
      const generation = this._generation;
      const result = await importBackup(text, password);
      if (generation !== this._generation) fail('Das Tagebuch wurde inzwischen gesperrt. Die Wiederherstellung wurde abgebrochen.');
      return result;
    }
    inspectBackup(text) { return inspectBackup(text); }
  }
  return Object.freeze({Vault, available, exportBackup, importBackup, inspectBackup, STORAGE_KEY, ITERATIONS, LOCAL_FORMAT, BACKUP_FORMAT});
});


/* Offline food reference subset. USDA FoodData Central SR Legacy (April 2018), CC0.
 * Retrieved 2026-12-13. See docs/Quellen.md and docs/Naehrwert_Rohbeleg.json.
 * Grams are editable portion suggestions; calories/macros are reference values.
 * Available carbohydrate = total carbohydrate - fibre (FAO difference method).
 * Salt equivalent = sodium in mg * 2.5 / 1000. No network calls. */
