(function (root, factory) {
  'use strict';
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.FitIntake = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const KEYS = ['kcal', 'protein', 'fat', 'carbs', 'fiber', 'sugar', 'saturatedFat', 'salt'];
  const unknown = () => Object.fromEntries(KEYS.map(k => [k, null]));
  const copy = x => JSON.parse(JSON.stringify(x));
  const rounded = n => Math.round((n + Number.EPSILON) * 1e6) / 1e6;
  const finite = n => typeof n === 'number' && Number.isFinite(n) && n >= 0;
  const normalized = s => String(s || '').toLocaleLowerCase('de-AT').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ß/g, 'ss').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
  function number(s) {
    let value = String(s).replace(/\s/g, '');
    if (/^\d{1,3}(?:\.\d{3})+(?:,\d+)?$/.test(value)) value = value.replace(/\./g, '');
    value = value.replace(',', '.');
    const n = Number(value);
    return value !== '' && Number.isFinite(n) && n >= 0 ? n : null;
  }
  function inputText(text, max) {
    if (typeof text !== 'string' || text.length > max) throw new TypeError('Der Text fehlt oder ist zu lang. Bitte in kleinere Abschnitte aufteilen.');
    return text.replace(/\r/g, '').replace(/\u00a0/g, ' ').trim();
  }
  function nutrientsOf(values) { return Object.fromEntries(KEYS.map(k => [k, finite(values?.[k]) ? values[k] : null])); }
  function basisOf(food) {
    if (food?.nutritionBasis && finite(food.nutritionBasis.quantity) && food.nutritionBasis.quantity > 0 && ['g', 'ml', 'portion'].includes(food.nutritionBasis.unit)) return copy(food.nutritionBasis);
    if (food?.per100) return {quantity: 100, unit: 'g', nutrients: nutrientsOf(food.per100), preparation: food.preparation || '', rawText: ''};
    if (finite(food?.grams) && food.grams > 0 && food?.nutrients) return {quantity: food.grams, unit: 'g', nutrients: nutrientsOf(food.nutrients), preparation: '', rawText: ''};
    return null;
  }
  function catalogRows(catalog) {
    const options = Array.isArray(catalog) ? {foods: catalog} : (catalog || {});
    const rows = [];
    const seen = new Set();
    for (const [foods, own] of [[options.ownItems || [], true], [options.foods || [], false]]) {
      for (const food of foods) {
        if (!food || typeof food.name !== 'string') continue;
        const basis = basisOf(food);
        const key = normalized(food.name) + '\n' + JSON.stringify(basis);
        if (seen.has(key)) continue;
        seen.add(key);
        rows.push({food, basis, own, name: normalized(food.name)});
      }
    }
    return rows;
  }
  const commonAliases = {
    'usda-171284': ['joghurt', 'naturjoghurt'],
    'usda-172217': ['milch', 'vollmilch'],
    'usda-173944': ['banane', 'bananen'],
    'usda-171688': ['apfel', 'apfel mit schale', 'aepfel'],
    'usda-173904': ['haferflocken'],
    'usda-168878': ['reis']
  };
  function matchRows(name, rows) {
    const q = normalized(name).replace(/^(?:von|etwa|ca|ungefahr)\s+/, '');
    if (!q) return [];
    const words = q.split(' ').filter(w => !['mit', 'und', 'eine', 'einen', 'ein'].includes(w));
    const result = [];
    for (const row of rows) {
      let score = 0;
      const aliases = commonAliases[row.food.id] || [];
      if (row.name === q) score = 100;
      else if (normalized(row.food.name.split(',')[0]) === q || aliases.includes(q)) score = 85;
      else if (words.length && words.every(w => row.name.split(' ').some(part => part === w || (w.length >= 4 && (part.startsWith(w) || w.startsWith(part)))))) score = 65;
      // Cooking state changes the nutritional basis and must never be silently swapped.
      if (/\b(?:trocken|ungekocht|roh)\b/.test(q) && /\b(?:gekocht|gegart)\b/.test(row.name)) score = 0;
      if (/\b(?:gekocht|gegart)\b/.test(q) && /\btrocken\b/.test(row.name)) score = 0;
      if (score) result.push({...row, score: score + (row.own && score >= 85 ? 10 : 0)});
    }
    result.sort((a, b) => b.score - a.score);
    return result.filter(r => r.score === result[0]?.score);
  }
  function splitMeal(text) {
    // Decimal commas stay within a quantity; separator commas never occur between digits.
    return text.replace(/(\d),(?=\d)/g, '$1\uE000').split(/\n|;|\s+und\s+|\s*\+\s*|,/i).map(s => s.replace(/\uE000/g, ',').trim()).filter(Boolean);
  }
  function parseAmount(raw) {
    let text = raw.trim().replace(/^(?:ca\.?|etwa|ungefähr)\s+/i, '');
    const quantityWords = {ein: 1, eine: 1, einen: 1, einer: 1, eins: 1, zwei: 2, drei: 3, vier: 4, fünf: 5, sechs: 6, halb: .5, halbe: .5, halben: .5};
    const first = text.match(/^([\p{L}]+)\s+/u);
    if (first && quantityWords[first[1].toLowerCase()] !== undefined) text = quantityWords[first[1].toLowerCase()] + ' ' + text.slice(first[0].length);
    const numeric = text.match(/^(\d+(?:[.,]\d+)?)\s*(kg|gramm|gr\.?|g|milliliter|ml|liter|l|stück(?:e)?|st\.?|portion(?:en)?|scheibe(?:n)?)?(?=\s|[a-zäöüß]|$)\s*/i);
    if (!numeric) return {name: raw.trim(), quantity: null, unit: null, explicit: false, raw};
    let quantity = number(numeric[1]);
    const u = (numeric[2] || '').toLowerCase().replace(/\.$/, '');
    let unit = /^(?:kg|gramm|gr|g)$/.test(u) ? 'g' : /^(?:ml|milliliter|liter|l)$/.test(u) ? 'ml' : /^portion/.test(u) ? 'portion' : /^scheibe/.test(u) ? 'slice' : 'piece';
    if (u === 'kg' || u === 'l' || u === 'liter') quantity *= 1000;
    return {name: text.slice(numeric[0].length).trim(), quantity, unit, explicit: true, raw};
  }
  function resolvedQuantity(amount, row) {
    const basis = row.basis;
    if (!basis) return {value: null, estimated: false, warning: 'Für dieses Lebensmittel fehlen Bezugsnährwerte.'};
    if (amount.quantity !== null && amount.unit === basis.unit) return {value: amount.quantity, estimated: false};
    if (amount.unit === 'ml' || amount.unit === 'g') return {value: null, estimated: false, warning: 'Gramm und Milliliter können ohne bekannte Umrechnung nicht verbunden werden.'};
    const portion = row.food.portionGrams || (row.own && row.food.consumedQuantity?.unit === 'g' ? row.food.consumedQuantity.quantity : null);
    if (basis.unit === 'g' && finite(portion) && portion > 0) {
      const label = normalized(row.food.portionLabel || '');
      let usable = amount.unit === 'portion' || amount.quantity === null;
      if (amount.unit === 'slice') usable = /\bscheibe\b/.test(label);
      if (amount.unit === 'piece') usable = /\b(?:banane|apfel|ei|tomate)\b/.test(label) && !/\b(?:halb|halbe|portion|handvoll)\b/.test(label);
      if (usable) return {value: portion * (amount.quantity ?? 1), estimated: true, warning: 'Portionsgewicht als Vorschlag übernommen; bitte die tatsächlich gegessene Menge prüfen.'};
    }
    if (basis.unit === 'portion' && (amount.unit === 'portion' || amount.quantity === null)) return {value: amount.quantity ?? 1, estimated: amount.quantity === null};
    return {value: null, estimated: false, warning: 'Bitte das Gewicht beziehungsweise eine bekannte Portionsgröße ergänzen.'};
  }
  function parseMealText(text, catalog) {
    const raw = inputText(text, 12000), fragments = splitMeal(raw);
    if (fragments.length > 60) throw new TypeError('Bitte höchstens 60 Bestandteile auf einmal erfassen.');
    const rows = catalogRows(catalog), warnings = [], unmatched = [];
    const items = fragments.map(fragment => {
      const amount = parseAmount(fragment), matches = matchRows(amount.name, rows);
      const row = matches.length === 1 ? matches[0] : null;
      const name = (row?.food.name || amount.name || fragment).slice(0, 200);
      const result = {name, grams: amount.unit === 'g' ? amount.quantity : null, nutrients: unknown(), source: {name: 'Schriftliche Angabe', basis: ''}, assumptions: [], notes: 'Eingabe: ' + fragment, estimated: true, catalogId: '', review: {raw: fragment, matched: !!row, quantityEstimated: false, needsReview: true, matches: matches.map(r => ({id: r.food.id || r.food.catalogId || '', name: r.food.name}))}};
      if (!row) {
        unmatched.push(fragment);
        warnings.push(matches.length > 1 ? '„' + name + '“: Mehrere passende Lebensmittel. Bitte das richtige auswählen.' : '„' + name + '“: Kein eindeutiger lokaler Nährwert gefunden. Bitte ergänzen.');
        result.assumptions.push(matches.length > 1 ? 'Lebensmittelzuordnung noch offen.' : 'Nährwerte noch offen.');
        return result;
      }
      const quantity = resolvedQuantity(amount, row);
      result.source = copy(row.food.source || {name: 'Eigenes Lebensmittel'});
      result.catalogId = row.own ? (row.food.catalogId || '') : (row.food.catalogId || row.food.id || '');
      result.assumptions = [...(row.food.assumptions || [])];
      if (row.basis?.preparation && !result.assumptions.includes(row.basis.preparation)) result.assumptions.push(row.basis.preparation);
      if (quantity.warning) { result.assumptions.push(quantity.warning); warnings.push(name + ': ' + quantity.warning); }
      result.review.quantityEstimated = quantity.estimated;
      result.estimated = quantity.estimated || row.food.estimated !== false || !row.own;
      if (quantity.value !== null) {
        result.nutritionBasis = copy(row.basis);
        result.nutritionBasis.nutrients = nutrientsOf(row.basis.nutrients);
        result.consumedQuantity = {quantity: quantity.value, unit: row.basis.unit};
        result.grams = row.basis.unit === 'g' ? quantity.value : null;
        result.nutrients = Object.fromEntries(KEYS.map(k => [k, row.basis.nutrients[k] == null ? null : rounded(row.basis.nutrients[k] * quantity.value / row.basis.quantity)]));
      }
      return result;
    });
    return {items, warnings: [...new Set(warnings)], unmatched};
  }
  function parseLabelText(text) {
    let raw = inputText(text, 30000);
    const warnings = [], nutrients = unknown();
    if (!raw) return {basis: null, quantity: null, unit: null, nutrients, warnings: ['Bitte Text aus der Nährwerttabelle einfügen.'], ambiguous: false, recognizedCount: 0};
    raw = raw.split('\n').map(line => line.replace(/\*?\s*(?:Referenzmenge|Referenzzufuhr|Reference intake|Durchschnittlicher Erwachsener|Average adult).*$/i, '')).filter(line => !/^\s*\*/.test(line)).join('\n');
    let ambiguous = false;
    const basisCandidates = [];
    const basisRegex = /(?:\b(?:pro|je|per)\s*|\/\s*)(\d+(?:[.,]\d+)?)\s*(g|ml)\b/gi;
    for (const m of raw.matchAll(basisRegex)) basisCandidates.push({quantity: number(m[1]), unit: m[2].toLowerCase()});
    const portionRegex = /\b(?:pro|je|per)\s+(?:portion|serving)(?:\s*\(?\s*(\d+(?:[.,]\d+)?)\s*(g|ml)\s*\)?)?/gi;
    for (const m of raw.matchAll(portionRegex)) basisCandidates.push(m[1] ? {quantity: number(m[1]), unit: m[2].toLowerCase()} : {quantity: 1, unit: 'portion'});
    const uniqueBasis = [...new Map(basisCandidates.map(b => [b.quantity + b.unit, b])).values()];
    let basis = uniqueBasis.length === 1 && uniqueBasis[0].quantity > 0 ? uniqueBasis[0] : null;
    if (uniqueBasis.length > 1) { ambiguous = true; warnings.push('Mehrere Bezugsgrößen erkannt. Bitte nur eine Tabellenspalte übernehmen und ihre Bezugsmenge wählen.'); }
    if (!uniqueBasis.length) warnings.push('Bezugsmenge nicht erkannt. Bitte prüfen: je 100 g, je 100 ml oder je Portion.');
    const cleaned = raw.replace(basisRegex, '').replace(portionRegex, '').replace(/\d+(?:[.,]\d+)?\s*%/g, '');
    const labelPattern = /\b(?:davon\s+)?(?:gesättigte\s+fettsäuren|gesaettigte\s+fettsaeuren|saturated\s+fat|kohlenhydrate|carbohydrates?|ballaststoffe|eiweiß|eiweiss|proteine?|protein|fibre|fiber|zucker|sugars?|salz|salt|fett|fat|brennwert|energie|energy)(?=\s|:|\d|$)/gi;
    const labels = [...cleaned.matchAll(labelPattern)];
    const seen = new Set();
    function keyFor(label) {
      const n = normalized(label);
      if (/gesattigt|gesaettigt|saturated/.test(n)) return 'saturatedFat';
      if (/kohlenhydrat|carbohydrat/.test(n)) return 'carbs';
      if (/ballast|fib[er]/.test(n)) return 'fiber';
      if (/eiweiss|protein/.test(n)) return 'protein';
      if (/zucker|sugar/.test(n)) return 'sugar';
      if (/salz|salt/.test(n)) return 'salt';
      if (/fett|fat/.test(n)) return 'fat';
      return 'kcal';
    }
    function energy(segment) {
      const kcal = [...segment.matchAll(/([<>≤≥]?\s*\d+(?:[.,]\d+)?)\s*kcal\b/gi)];
      const kj = [...segment.matchAll(/([<>≤≥]?\s*\d+(?:[.,]\d+)?)\s*kj\b/gi)];
      if (kcal.length > 1 || kj.length > 1) { ambiguous = true; return null; }
      const m = kcal[0] || kj[0];
      if (!m || /[<>≤≥]/.test(m[1])) return null;
      const value = number(m[1]);
      if (!kcal[0] && kj[0]) { warnings.push('Energie aus kJ in kcal umgerechnet; bitte den Etikettwert prüfen.'); return value === null ? null : rounded(value / 4.184); }
      return value;
    }
    for (let i = 0; i < labels.length; i++) {
      const label = labels[i], key = keyFor(label[0]);
      const segment = cleaned.slice(label.index + label[0].length, labels[i + 1]?.index ?? cleaned.length);
      if (seen.has(key)) { ambiguous = true; continue; }
      seen.add(key);
      if (key === 'kcal') { nutrients.kcal = energy(segment); continue; }
      const values = [...segment.matchAll(/([<>≤≥]?\s*\d+(?:[.,]\d+)?)\s*(mg|g)?\b/gi)];
      if (values.length > 1) { ambiguous = true; continue; }
      if (!values.length) continue;
      if (/[<>≤≥]/.test(values[0][1])) { warnings.push(label[0] + ': Grenzwert statt exakter Angabe; bitte manuell prüfen.'); continue; }
      let n = number(values[0][1]);
      if ((values[0][2] || '').toLowerCase() === 'mg' && n !== null) n /= 1000;
      nutrients[key] = n === null ? null : rounded(n);
    }
    if (!seen.has('kcal')) nutrients.kcal = energy(cleaned);
    if (ambiguous) {
      basis = null;
      for (const key of KEYS) nutrients[key] = null;
      warnings.push('Die Tabelle enthält mehrere oder uneindeutige Wertspalten. Es wurden keine Nährwerte automatisch ausgewählt. Bitte eine einzelne Spalte einfügen oder die Werte manuell eintragen.');
    }
    return {basis, quantity: basis?.quantity ?? null, unit: basis?.unit ?? null, nutrients, warnings: [...new Set(warnings)], ambiguous, recognizedCount: KEYS.filter(k => nutrients[k] !== null).length};
  }
  return Object.freeze({parseMealText, parseLabelText});
});
