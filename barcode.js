/* FiTTool 0.5 – local barcode decoding and read-only product lookup.
 * Barcode photos stay on the device. Only the product number is sent to Open Food Facts.
 * Quagga2 (MIT) is loaded from a pinned CDN on browsers without BarcodeDetector.
 */
(function (root) {
  'use strict';
  const LIBRARY = 'https://cdn.jsdelivr.net/npm/@ericblade/quagga2@1.14.1/dist/quagga.min.js';
  const KEYS = {
    kcal: 'energy-kcal', protein: 'proteins', fat: 'fat', carbs: 'carbohydrates',
    fiber: 'fiber', sugar: 'sugars', saturatedFat: 'saturated-fat', salt: 'salt'
  };
  let quaggaPromise = null;

  function normalizeCode(input) {
    const code = String(input == null ? '' : input).replace(/[\s-]/g, '');
    if (!/^(?:[0-9]{8}|[0-9]{12}|[0-9]{13})$/.test(code))
      throw new Error('Bitte einen EAN-8-, UPC-A- oder EAN-13-Barcode mit 8, 12 oder 13 Ziffern eingeben.');
    const digits = code.length === 12 ? '0' + code : code;
    let checksum = 0;
    for (let i = 0; i < digits.length; i++)
      checksum += Number(digits[i]) * (digits.length === 8 ? (i % 2 ? 1 : 3) : (i % 2 ? 3 : 1));
    if (checksum % 10 !== 0) throw new Error('Die Prüfziffer des Barcodes stimmt nicht. Bitte die Nummer auf der Verpackung kontrollieren.');
    return code;
  }
  function sameCode(a, b) {
    const one = normalizeCode(a), two = normalizeCode(b);
    return (one.length === 12 ? '0' + one : one) === (two.length === 12 ? '0' + two : two);
  }
  function nutritionValue(value) {
    if (typeof value !== 'number' && typeof value !== 'string') return null;
    if (String(value).trim() === '') return null;
    const n = Number(String(value).replace(',', '.'));
    return Number.isFinite(n) && n >= 0 && n <= 100000 ? n : null;
  }
  function parseProduct(payload, requestedCode) {
    const code = normalizeCode(requestedCode);
    if (!payload || Number(payload.status) !== 1 || !payload.product) return null;
    const p = payload.product;
    if (p.code && !sameCode(p.code, code)) throw new Error('Die Datenbank hat einen anderen Barcode zurückgegeben. Bitte erneut prüfen.');
    const n = p.nutriments || {};
    const nutrients = {};
    for (const [key, remote] of Object.entries(KEYS))
      nutrients[key] = nutritionValue(n[remote + '_100g']);
    if (nutrients.kcal === null) {
      const kj = nutritionValue(n['energy-kj_100g']) ?? nutritionValue(n.energy_100g);
      if (kj !== null) nutrients.kcal = kj / 4.184;
    }
    const identity = x => typeof x === 'string' ? x.trim().slice(0, 180) : '';
    const name = identity(p.product_name_de) || identity(p.product_name) || 'Lebensmittel (' + code + ')';
    const brand = identity(p.brands);
    const packaging = identity(p.quantity);
    const unitHint = String(p.product_quantity_unit || '').toLowerCase();
    const nutritionHint = String(p.nutrition_data_per || '').toLowerCase();
    const fluid = unitHint === 'ml' || unitHint === 'l' ||
      (unitHint !== 'g' && unitHint !== 'kg' && /(?:^|\s)[\d.,]+\s*(?:ml|l)\b/i.test(packaging)) ||
      nutritionHint === '100ml';
    const unit = fluid ? 'ml' : 'g';
    const hasNutrients = Object.values(nutrients).some(x => x !== null);
    return {code, name, brand, packaging, unit, nutrients, hasNutrients,
      retrievedAt: new Date().toISOString(),
      sourceURL: 'https://world.openfoodfacts.org/product/' + encodeURIComponent(code),
      warnings: [
        !hasNutrients ? 'Für dieses Produkt fehlen Nährwertangaben. Bitte vom Etikett ergänzen.' : '',
        'Daten von Nutzern eingetragen: Produkt, Einheit und Nährwerte bitte mit der Verpackung vergleichen.'
      ].filter(Boolean)};
  }
  async function lookup(code, signal) {
    const validated = normalizeCode(code);
    const fields = 'code,product_name,product_name_de,brands,quantity,product_quantity_unit,nutrition_data_per,nutriments,serving_size';
    const url = 'https://world.openfoodfacts.org/api/v2/product/' + encodeURIComponent(validated) +
      '.json?fields=' + encodeURIComponent(fields);
    const controller = new AbortController();
    const onAbort = () => controller.abort();
    if (signal) {
      if (signal.aborted) controller.abort();
      else signal.addEventListener('abort', onAbort, {once:true});
    }
    const timer = setTimeout(() => controller.abort(), 12000);
    try {
      const response = await fetch(url, {method:'GET', mode:'cors', cache:'no-store',
        credentials:'omit', referrerPolicy:'no-referrer',
        headers:{'Accept':'application/json'}, signal:controller.signal});
      if (!response.ok) throw new Error(response.status === 429 ? 'Open Food Facts erhält gerade zu viele Anfragen. Bitte später nochmals probieren.' : 'Produktdaten konnten nicht geladen werden (HTTP ' + response.status + ').');
      const body = await response.text();
      if (body.length > 200000) throw new Error('Die Produktantwort ist unerwartet groß.');
      return parseProduct(JSON.parse(body), validated);
    } catch (error) {
      if (controller.signal.aborted) throw new Error('Die Produktsuche wurde abgebrochen oder hat zu lange gedauert. Du kannst die Nährwerte manuell erfassen.');
      if (error instanceof SyntaxError) throw new Error('Die Produktdaten sind ungültig. Bitte die Werte manuell eingeben.');
      throw error instanceof TypeError ? new Error('Open Food Facts ist gerade nicht erreichbar. Prüfe deine Internetverbindung oder verwende die manuelle Eingabe.') : error;
    } finally {
      clearTimeout(timer);
      if (signal) signal.removeEventListener('abort', onAbort);
    }
  }
  function loadQuagga() {
    if (root.Quagga && typeof root.Quagga.decodeSingle === 'function') return Promise.resolve(root.Quagga);
    if (quaggaPromise) return quaggaPromise;
    quaggaPromise = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      const timer = setTimeout(() => {s.remove();reject(new Error('Der Barcode-Leser ist derzeit nicht verfügbar. Bitte die Ziffern eingeben.'));}, 15000);
      s.src = LIBRARY; s.async = true; s.referrerPolicy = 'no-referrer';
      s.onload = () => {clearTimeout(timer);root.Quagga?.decodeSingle ? resolve(root.Quagga) : reject(new Error('Der Barcode-Leser konnte nicht gestartet werden.'));};
      s.onerror = () => {clearTimeout(timer);reject(new Error('Der Barcode-Leser konnte nicht geladen werden. Internet prüfen oder Barcode eintippen.'));};
      document.head.appendChild(s);
    }).catch(error => {quaggaPromise = null;throw error;});
    return quaggaPromise;
  }
  async function tryNative(file) {
    if (typeof root.BarcodeDetector !== 'function') return null;
    try {
      const formats = await root.BarcodeDetector.getSupportedFormats();
      const usable = ['ean_13','ean_8','upc_a'].filter(f => formats.includes(f));
      if (!usable.length) return null;
      const detector = new root.BarcodeDetector({formats:usable});
      const image = await createImageBitmap(file);
      try {
        const results = await detector.detect(image);
        for (const found of results) {
          try {return normalizeCode(found.rawValue);} catch (_) { /* invalid candidate */ }
        }
      } finally {image.close?.();}
    } catch (_) { /* use Quagga2 when native detector is unavailable */ }
    return null;
  }
  async function scanPhoto(file) {
    if (!(file instanceof Blob) || file.size < 1 || file.size > 20 * 1024 * 1024)
      throw new Error('Bitte ein Barcodefoto mit maximal 20 MB auswählen.');
    if (file.type && !/^image\/(?:jpeg|png|webp|heic|heif)$/.test(file.type))
      throw new Error('Bitte JPEG, PNG oder WebP wählen. Falls HEIC nicht gelesen wird, das Foto als JPEG aufnehmen.');
    const native = await tryNative(file);
    if (native) return native;
    const quagga = await loadQuagga();
    const src = URL.createObjectURL(file);
    try {
      return await new Promise((resolve, reject) => {
        let settled = false;
        const timer = setTimeout(() => finish(null, new Error('Die Bilderkennung hat zu lange gedauert. Bitte den Barcode erneut fotografieren oder die Ziffern eingeben.')), 20000);
        function finish(code, error) {
          if (settled) return;settled = true;clearTimeout(timer);
          if (error) reject(error);else resolve(code);
        }
        try {
          quagga.decodeSingle({
            src, numOfWorkers:0, locate:true,
            inputStream:{size:1600, singleChannel:false},
            locator:{patchSize:'medium',halfSample:true},
            decoder:{readers:['ean_reader','ean_8_reader','upc_reader']}
          }, result => {
            const found = result?.codeResult?.code;
            if (!found) return finish(null, new Error('Kein gut lesbarer Barcode erkannt. Bitte näher, gerade und bei gutem Licht fotografieren oder die Nummer eintippen.'));
            try {finish(normalizeCode(found));}
            catch (err) {finish(null,err);}
          });
        } catch (error) {finish(null,new Error('Das Barcodefoto konnte nicht verarbeitet werden. Bitte eine andere Aufnahme verwenden.'));}
      });
    } finally {URL.revokeObjectURL(src);}
  }
  root.FitBarcode = Object.freeze({normalizeCode,sameCode,parseProduct,lookup,scanPhoto});
})(typeof window !== 'undefined' ? window : globalThis);
